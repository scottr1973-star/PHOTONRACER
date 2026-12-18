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

// Local -Z is forward. Mirror a single padded glove, with the thumb inboard.
// The elbow follows the same sight line at extension without stretching the sleeve.
function createPunchView(T,assembly,renderer){
  const scene=new T.Scene(),view=new T.PerspectiveCamera(58,1,.027,2);
  const key=new T.DirectionalLight(0xffebd7,2.25);
  key.position.set(-2,4,-1);scene.add(key,new T.HemisphereLight(0xc8e0fd,0x48505b,1.6));
  const glove=new T.Group(),kit=assembly(glove,.08,.65);
  const leather=0x20262b,palm=0x11151a,pad=0x414951,welt=0x727876;
  kit.box(leather,0,0,0,.126,.111,.136,.033);
  kit.box(palm,0,-.005,.055,.12,.112,.064,.024);
  kit.box(pad,0,.038,.019,.108,.049,.099,.019);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.032,z=-.061+.005*(i-1)**2;
    kit.box(palm,x,-.018,z,.032,.079,.063,.012);
    kit.box(leather,x,.027,z,.033,.063,.065,.014);
    kit.box(pad,x,.054,z+.004,.027,.019,.038,.008);
    kit.box(welt,x,.057,z+.029,.023,.003,.004,.001);
  }
  kit.box(leather,-.056,-.024,-.009,.055,.059,.112,.02,.19,-.43,.13);
  kit.box(palm,-.037,-.046,-.054,.076,.041,.049,.017);
  for(const x of [-.039,.039])kit.box(welt,x,.062,.017,.002,.002,.07,.001);
  kit.done();
  const sleeve=new T.Group(),arm=assembly(sleeve,.07,.79);
  const tube=(r0,r1,z,len,c)=>arm.add(new T.CylinderGeometry(r1,r0,len,16),c,0,0,z,Math.PI/2);
  tube(.056,.084,.174,.35,0x28353f);
  tube(.081,.096,.538,.405,0x222e3a);
  tube(.086,.086,.343,.04,palm);
  tube(.069,.072,.036,.072,palm);
  tube(.072,.073,.043,.046,leather);
  tube(.072,.073,.073,.008,welt);
  for(let i=0;i<4;i++)tube(.07+.003*i,.069+.003*i,.116+.048*i,.016,0x202d36);
  arm.box(pad,0,.064,.04,.074,.019,.042,.006);
  arm.box(palm,0,.075,.04,.052,.006,.027,.002);
  arm.box(0x4cc9d6,0,.079,.04,.039,.003,.008,.001);
  arm.done();
  const arms=[-1,1].map(side=>{
    const fist=glove.clone(),forearm=sleeve.clone();
    fist.scale.set(side*.89,.89,.89);forearm.scale.set(.84,.84,1);scene.add(fist,forearm);
    return {side,fist,forearm};
  });
  const elbow=new T.Vector3(),wrist=new T.Vector3();
  return (camera,gait)=>{
    if(!gait.strike)return;
    if(view.aspect!==camera.aspect){view.aspect=camera.aspect;view.updateProjectionMatrix()}
    for(const {side,fist,forearm} of arms){
      const {x,y,z,reach}=punchPose(gait,side);
      const width=Math.min(1,view.aspect*1.14);
      fist.position.set(x*width,y,z);
      fist.rotation.set(.67-.45*reach,side*.24,-side*.14*(1-reach),'YXZ');
      wrist.set(0,0,.05).applyQuaternion(fist.quaternion).add(fist.position);
      elbow.set(side*.214*width,-.385+.195*reach,-.192-.151*reach);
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
