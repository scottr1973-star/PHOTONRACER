// One registered, opaque pose per draw. The same simulation clock drives both views.
function playerPose(gait,crouch){
  const step=gait.phase/(2*Math.PI)%1;
  const t=1-(gait.strike||0);
  if(t<1){
    const frame=t<.10?5:t<.24?6:t<.49?7:t<.65?6:5;
    return [frame,gait.hand==='left'];
  }
  if(gait.weight<.14)return [crouch?9:4,false];
  const half=step>=.5;
  const beat=Math.floor((step*8)%4);
  if(crouch)return [beat===1||beat===2?10:8,half];
  // A lifted sole alternates with the opposite heel landing. Reuse the
  // matching reverse poses on the second half of the cycle.
  return [[3,0,gait.run>.46?11:1,2][beat],beat===0?!half:half];
}
function registerPlayerFrame(figure,gait,crouch){
  const [id,flip]=playerPose(gait,crouch);
  const key=id*2+Number(flip);
  if(figure.userData.actionKey===key)return;
  figure.userData.actionKey=key;
  const uv=figure.geometry.attributes.uv;
  const sole=[506,506,506,506,507,507,510,508,493,495,497,501][id];
  const center=[130,131,130,130,130,129,127,123,132,130,131,135][id];
  const w=254/268,h=(sole-1)/268;
  const pos=figure.geometry.attributes.position;
  for(let j=0;j<4;j++){
    const right=j%2===1;
    uv.setXY(j,((id%4)*256+(right!==flip?255:1))/1024,1-(Math.floor(id/4)*512+(j<2?1:sole))/1536);
    pos.setXY(j,(right?.5:-.5)*w+(128-center)*(flip?-1:1)/268,j<2?h:0);
  }
  uv.needsUpdate=pos.needsUpdate=true;
}
function punchPose(gait,side){
  const t=1-(gait.strike||0);
  const ramp=(a,b)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)};
  const guard=ramp(0,.13)*(1-ramp(.72,1));
  const active=(side<0?'left':'right')===gait.hand;
  const reach=active?ramp(.13,.38)*(1-ramp(.42,.76)):0;
  const brace=active?0:ramp(.13,.38)*(1-ramp(.42,.76));
  return {guard,reach,x:side*(.188-.147*reach-.008*brace),
    y:-.151-.27*(1-guard)+.121*reach+.012*brace,z:-.384-.39*reach};
}

// One decoded Blender mesh per item, shared between both views and mirrors.
const shiftMeshes=new Map();
function handPart(T,parent,name){
  if(typeof fetch==='undefined')return;
  if(!shiftMeshes.has(name)){
    const path='images/06_props/shift-'+name+'.glb';
    shiftMeshes.set(name,fetch(path).then(r=>{
      if(!r.ok)throw Error(path);
      return r.arrayBuffer();
    }).then(bytes=>{
      const geometry=foundryPropGeometry(T,bytes);
      const cloth=name==='glove'||name==='sleeve';
      const material=new T.MeshStandardMaterial({vertexColors:true,roughness:cloth?.76:.34,
        metalness:cloth?.025:.27,envMapIntensity:.85});
      material.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 localPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nlocalPos=position;');
        shader.fragmentShader='varying vec3 localPos;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          vec3 cell=floor(localPos*1650.);
          float grain=fract(52.982*fract(dot(cell,vec3(.0671,.00583,.071))))-.5;
          float weave=sin(1830.*(localPos.x+localPos.y))*sin(1940.*(localPos.z-localPos.y));
          float fade=1.-smoothstep(.0009,.003,length(fwidth(localPos)));
          diffuseColor.rgb*=1.+fade*(grain*.27+weave*.09);
          roughnessFactor+=fade*grain*.14;`);
      };
      const mesh=new T.Mesh(geometry,material);mesh.name='Blender / '+name;
      return mesh;
    }));
  }
  shiftMeshes.get(name).then(mesh=>parent.add(mesh.clone())).catch(e=>console.warn('Hand asset unavailable',e));
}
function shiftBlade(T,parent){
  const root=new T.Group(),cutter=new T.Group(),knife=new T.Group(),swing=new T.Group(),edge=new T.Group();
  parent.add(root);root.add(cutter,knife);knife.add(swing,edge);root.visible=false;
  handPart(T,cutter,'cutter');handPart(T,edge,'edge');
  for(const [p,s] of [[knife,-1],[swing,1]]){
    const half=new T.Group();half.position.x=.011*s;p.add(half);
    handPart(T,half,'handle');
  }
  return (id,t=0)=>{
    root.visible=!!id;cutter.visible=id==='cutter';knife.visible=id==='butterfly';
    const f=t*t*(3-2*t);
    swing.rotation.z=(1-f)*Math.PI*2;
    edge.rotation.z=(1-f)*Math.PI;
    root.rotation.z=-.12;
    root.position.x=.013;
  };
}
function createPunchView(T,assembly,renderer){
  const scene=new T.Scene(),view=new T.PerspectiveCamera(58,1,.027,2);
  const key=new T.DirectionalLight(0xffebd7,2.35);
  key.position.set(-2,2,4);
  const rim=new T.DirectionalLight(0xb3defa,2.1);rim.position.set(1,2,-3);
  scene.add(key,rim,new T.HemisphereLight(0xc8e0fd,0x48505b,1.6));
  const arms=[-1,1].map(side=>{
    const fist=new T.Group(),forearm=new T.Group();
    handPart(T,fist,'glove');handPart(T,forearm,'sleeve');
    fist.scale.set(side*.89,.89,.89);forearm.scale.set(.84,.84,1);scene.add(fist,forearm);
    return {side,fist,forearm};
  });
  const grip=new T.Group();grip.position.set(-.133,-.015,-.035);grip.rotation.set(0,-.38,1.58,'ZXY');arms[1].fist.add(grip);
  const blade=shiftBlade(T,grip);
  const elbow=new T.Vector3(),wrist=new T.Vector3();
  return (camera,gait)=>{
    if(!gait.strike&&!gait.blade)return;
    blade(gait.blade,gait.open);
    if(view.aspect!==camera.aspect){view.aspect=camera.aspect;view.updateProjectionMatrix()}
    for(const {side,fist,forearm} of arms){
      const {x,y,z,reach}=punchPose(gait,side);
      const width=Math.min(1,view.aspect*1.14);
      fist.position.set(x*width,y,z);
      fist.rotation.set(.67-.45*reach,side*.24,-side*.14*(1-reach),'YXZ');
      fist.visible=forearm.visible=!gait.blade||side===1;
      if(gait.blade){
        const t=1-(gait.strike||0),ease=T.MathUtils.smoothstep;
        const swing=ease(t,.16,.54),back=ease(t,.54,1);
        const draw=ease(t,0,.16)*(1-swing);
        const arc=Math.sin(Math.PI*swing),cut=swing*(1-back);
        const flip=gait.blade==='butterfly'?Math.sin(Math.PI*gait.open):0;
        const bob=(gait.weight||0)*.008*Math.sin(gait.phase*2);
        fist.position.set((.172+.068*draw-.317*cut)*width,-.129+bob+.065*draw+.046*arc-.051*back*(1-back)+.036*flip,
          -.377-.105*cut-.127*arc-.07*flip);
        fist.rotation.set(-.14-.19*arc-.17*cut,.39+.4*cut,-.75-.61*draw+1.05*cut-.7*flip);
      }
      wrist.set(0,0,.05).applyQuaternion(fist.quaternion).add(fist.position);
      elbow.set(side*.214*width,-.385+.195*reach,-.192-.151*reach);
      if(gait.blade)elbow.set(.31*width,-.327,-.15);
      forearm.position.copy(wrist);
      forearm.lookAt(elbow);
    }
    const clear=renderer.autoClear,stats=renderer.info.autoReset;
    try{
      renderer.autoClear=false;renderer.info.autoReset=false;
      renderer.clearDepth();renderer.render(scene,view);
    }finally{renderer.autoClear=clear;renderer.info.autoReset=stats}
  };
}
function firstPersonReach(node,gait,hide){
  const t=1-gait.strike;
  if(hide||t>=1||t<0){if(node.style.opacity!=='0')node.style.opacity='0';return}
  const ease=v=>v*v*(3-2*v);
  const reach=t<.14?0:t<.38?ease((t-.14)/.24):t<.42?1:1-ease(Math.min(1,(t-.42)/.39));
  const guard=ease(Math.min(1,t/.11,(1-t)/.23));
  node.style.left=gait.hand==='left'?'calc(50% - 26vh)':'calc(50% - 20vh)';
  node.style.transformOrigin=gait.hand==='left'?'55% 12%':'45% 12%';
  node.style.opacity=String(guard);
  node.style.transform=(gait.hand==='left'?'scaleX(-1) ':'')+'translate('+((1-reach)*40)+'%,'+((1-reach)*27+12*(1-guard))+'%) rotate('+(-36+23*reach)+'deg) scale('+(1.52-.48*reach)+')';
}
