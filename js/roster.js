// Bounded reader for the packed, single-mesh VT_R02 roster. The motion bank
// is shared while each character retains its own proportions and bind pose.
function rosterData(bytes){
  const header=new DataView(bytes),length=header.getUint32(12,true);
  if(header.getUint32(0,true)!==0x46546c67)throw Error('Expected VT_R02 GLB');
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)));
  const start=28+length;
  function data(i){
    const a=doc.accessors[i],view=doc.bufferViews[a.bufferView];
    const Type={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    if(view.byteStride||a.sparse||!Type)throw Error('Unsupported packed attribute');
    const n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
    return new Type(bytes,start+(view.byteOffset||0)+(a.byteOffset||0),a.count*n);
  }
  return {doc,data,image(){
    const img=doc.images[0],v=doc.bufferViews[img.bufferView];
    return new Blob([new Uint8Array(bytes,start+(v.byteOffset||0),v.byteLength)],{type:img.mimeType});
  }};
}
function rosterClips(T,{doc,data},names=['idle','walk_ik_locked','run_candidate','natural_fall']){
  const result={};
  for(const a of doc.animations){
    if(!names.includes(a.name))continue;
    const tracks=a.channels.map(({target,sampler})=>{
      const s=a.samplers[sampler],rotation=target.path==='rotation';
      const Track=rotation?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;
      return new Track(doc.nodes[target.node].name+(rotation?'.quaternion':'.position'),data(s.input),data(s.output));
    });
    result[a.name]=new T.AnimationClip(a.name,-1,tracks);
  }
  return result;
}
function rosterBody(T,{doc,data},map,own){
  const bones=doc.nodes.map(node=>{
    const o=new T.Bone();o.name=node.name;
    if(node.translation)o.position.fromArray(node.translation);
    if(node.rotation)o.quaternion.fromArray(node.rotation);
    if(node.scale)o.scale.fromArray(node.scale);
    return o;
  });
  doc.nodes.forEach((n,i)=>n.children?.forEach(child=>bones[i].add(bones[child])));
  const skin=doc.skins[0],inv=data(skin.inverseBindMatrices);
  const skeleton=own(new T.Skeleton(skin.joints.map(j=>bones[j]),skin.joints.map((_,i)=>new T.Matrix4().fromArray(inv,16*i))));
  const spec=doc.meshes[0].primitives[0],g=own(new T.BufferGeometry());
  for(const [key,name,n] of [['POSITION','position',3],['NORMAL','normal',3],['TEXCOORD_0','uv',2],['JOINTS_0','skinIndex',4],['WEIGHTS_0','skinWeight',4]]){
    const id=spec.attributes[key];
    g.setAttribute(name,new T.BufferAttribute(data(id),n,!!doc.accessors[id].normalized));
  }
  g.setIndex(new T.BufferAttribute(data(spec.indices),1));
  g.morphTargetsRelative=true;
  g.morphAttributes.position=spec.targets.map(t=>new T.BufferAttribute(data(t.POSITION),3));
  const mat=own(new T.MeshStandardMaterial({map,roughness:.78,envMapIntensity:.21}));
  const body=new T.SkinnedMesh(g,mat);body.add(bones[0]);body.bind(skeleton,new T.Matrix4());
  body.frustumCulled=false;return body;
}
// Use bind-space coordinates so expression morphs and head turns carry
// the supplied front portrait with the skin. Fade through the temples.
function projectPortrait(T,body,id,height,map){
  const [x,y]=({jax:[81,93],sable:[242,106],dante:[431,85],kira:[560,93],maya:[742,94],marcus:[916,85],victor:[1040,91]})[id];
  const pos=body.geometry.attributes.position;
  const a=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)/height,v=1-pos.getY(i)/height,z=pos.getZ(i)/height;
    const radius=Math.hypot(u/.043,(v-.083)/.064);
    const alpha=(1-T.MathUtils.smoothstep(radius,.64,1))*T.MathUtils.smoothstep(z,.022,.046);
    // The reduced head has abrupt normal changes across the cheek rings.
    if(v<.14&&z>.015){
      const normals=body.geometry.attributes.normal;
      const soft=new T.Vector3(u,(.071-v)*.7,z-.011).normalize();
      const n=new T.Vector3().fromBufferAttribute(normals,i).lerp(soft,alpha*.86).normalize();
      normals.setXYZ(i,n.x,n.y,n.z);
    }
    a.setXYZ(i,(x+u*721)/1120,1-(y+(v-.069)*730)/210,alpha);
  }
  body.geometry.setAttribute('portrait',a);
  body.material.onBeforeCompile=shader=>{
    shader.uniforms.facePage={value:map};
    shader.vertexShader='attribute vec3 portrait; varying vec3 vPortrait;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvPortrait=portrait;');
    shader.fragmentShader='uniform sampler2D facePage; varying vec3 vPortrait;\n'+shader.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb, texture2D(facePage,vPortrait.xy).rgb, vPortrait.z);');
  };
}
// AnimationMixer skips unchanged tracks. Remove last frame's additive pose
// before sampling, even when standing still or between two clips.
function rosterLayer(body,mix){
  const bones=['Chest','Head','L_UpperArm','R_UpperArm','L_Forearm','R_Forearm'].map(n=>body.getObjectByName(n));
  const base=bones.map(b=>b.quaternion.clone());
  let guard=0,brace=0;
  return (dt,u,shock)=>{
    bones.forEach((b,i)=>b.quaternion.copy(base[i]));
    mix.update(dt);
    bones.forEach((b,i)=>base[i].copy(b.quaternion));
    const blend=1-Math.exp(-dt*15);
    guard+=(Number(!!u.tracking)-guard)*blend;
    brace+=(Math.min(1,shock*5)-brace)*blend;
    const a=u.attack,t=a?.phase||0,kind=a?.move.kind;
    const ease=x=>x*x*(3-2*x);
    const wind=Math.sin(Math.PI*Math.min(1,t/.65));
    const extend=t<.4?0:t<1?ease((t-.4)/.6):1-ease(Math.min(1,t-1));
    const turn=(kind==='left'?-1:kind==='right'?1:0)*(.32*extend-.14*wind);
    bones[0].rotateX(shock+.12*extend);
    bones[0].rotateY(turn);
    bones[1].rotateX(-shock*.47-.06*extend);
    bones[1].rotateY(-turn*.7);
    for(let i=0;i<2;i++){
      const side=i===0?1:-1;
      const active=kind==='push'||kind===(i?'right':'left');
      const reach=active?extend:0;
      const tuck=active?wind:0;
      // Match the angle at contact, then let the elbow bend on return.
      const raise=guard*(.49+i*.09+.04*Math.sin((u.poseTime||0)*3+i))+(1-guard)*brace*.36;
      const bend=guard*1.53+(1-guard)*brace*.76;
      bones[2+i].rotateX(-raise+(raise-1.49)*reach+.17*tuck);
      bones[2+i].rotateY(-side*(.13*guard+(kind==='push'?.09:.32)*reach));
      bones[2+i].rotateZ(side*(.08*guard+.11*tuck));
      bones[4+i].rotateX(-bend+(bend-.16)*reach-.16*tuck);
      bones[4+i].rotateY(-side*.31*guard*(1-reach));
    }
  };
}
// Sample the same player pose for the chase camera and every mirror.
async function loadShiftPlayer(T){
  const response=await fetch('images/players/rig/scott.glb');
  if(!response.ok)throw Error('Player model unavailable');
  const pack=rosterData(await response.arrayBuffer());
  const url=URL.createObjectURL(pack.image());
  let map;
  try{map=await new T.TextureLoader().loadAsync(url)}finally{URL.revokeObjectURL(url)}
  map.flipY=false;map.colorSpace=T.SRGBColorSpace;
  const clips=rosterClips(T,pack,['idle','walk_backward','walk_ik_locked','run_candidate','crouch']);
  return function createAvatar(){
    const body=rosterBody(T,pack,map,v=>v);
    const mixer=new T.AnimationMixer(body);
    const actions=Object.entries(clips).map(([key,clip])=>[key,mixer.clipAction(clip).play(),clip.duration]);
    const joints=['Chest','L_UpperArm','R_UpperArm','L_Forearm','R_Forearm'].map(n=>body.getObjectByName(n));
    const base=joints.map(b=>b.quaternion.clone());
    body.userData.avatar=true;
    body.visible=false;
    body.userData.pose=(gait,yaw,crouch)=>{
      joints.forEach((b,i)=>b.quaternion.copy(base[i]));
      const reverse=gait.vx*Math.sin(yaw)+gait.vz*Math.cos(yaw)<-.15;
      const run=reverse?0:gait.run;
      const move=gait.weight;
      const weights={idle:1-move,walk_backward:reverse?move:0,walk_ik_locked:reverse?0:move*(1-run),run_candidate:move*run,crouch:0};
      const phase=gait.phase/(2*Math.PI);
      for(const [key,act,duration] of actions){
        const low=key==='crouch';
        act.setEffectiveWeight(crouch?(low?1-move*.32:weights[key]*.32):weights[key]);
        act.time=low?duration*.5:key==='idle'?(performance.now()*.001)%duration:phase*duration;
      }
      mixer.update(0);
      joints.forEach((b,i)=>base[i].copy(b.quaternion));
      const hit=Math.sin(Math.PI*(gait.strike||0)),left=gait.hand==='left';
      joints[0].rotateY((left?-1:1)*hit*.34);
      joints[left?1:2].rotateX(-1.51*hit);
      joints[left?3:4].rotateX(-.22*hit);
      body.rotation.y=yaw;
      body.visible=true;
    };
    return body;
  };
}
function wingRoster(T,own,pending,asset){
  const pool=new Map();
  function load(id){
    if(!pool.has(id))pool.set(id,fetch('images/players/rig/'+id+'.glb').then(r=>{
      if(!r.ok)throw Error(id+' not available');return r.arrayBuffer();
    }).then(rosterData));
    return pool.get(id);
  }
  let bank;
  async function mount(m,id){
    const portraits=asset('images/players/rig/portraits.png');
    bank??=load('motion').then(pack=>rosterClips(T,pack));
    const [pack,clips]=await Promise.all([load(id),bank]);
    const url=URL.createObjectURL(pack.image());
    let map;
    try{map=own(await new T.TextureLoader().loadAsync(url))}finally{URL.revokeObjectURL(url)}
    map.flipY=false;map.colorSpace=T.SRGBColorSpace;
    const body=rosterBody(T,pack,map,own),mix=new T.AnimationMixer(body);
    projectPortrait(T,body,id,pack.doc.accessors[3].max[1],portraits);
    const u=m.userData;
    const actions=Object.fromEntries(Object.entries(clips).map(([k,c])=>[k,mix.clipAction(c)]));
    const pose=rosterLayer(body,mix);
    let last,prior,pace=0,x=m.position.x,z=m.position.z,angle;
    m.material.visible=false;m.add(body);u.rig=id;
    u.animate=(eye,time,walking,talking)=>{
      const dt=Math.min(.1,Math.max(0,time-(last??time-.016)));last=time;
      const dx=m.position.x-x,dz=m.position.z-z;x=m.position.x;z=m.position.z;
      const speed=walking?Math.hypot(dx,dz)/Math.max(.001,dt):0;
      const face=Math.atan2(eye.x-x,eye.z-z);
      const target=u.attack?.yaw??(speed>.05&&!u.sideStep&&!u.tracking?Math.atan2(dx,dz):face);
      u.poseTime=time;
      angle??=target;
      angle+=Math.atan2(Math.sin(target-angle),Math.cos(target-angle))*(1-Math.exp(-dt*13));
      m.rotation.y=angle;
      pace+=((speed>0?Math.min(speed,5):0)-pace)*(1-Math.exp(-dt*18));
      const running=pace>(prior===actions.run_candidate?1.8:2.1);
      const act=u.fall>0?actions.natural_fall:running?actions.run_candidate:pace>.1?actions.walk_ik_locked:actions.idle;
      if(act!==prior){
        const phase=prior&&(prior===actions.walk_ik_locked||prior===actions.run_candidate)?prior.time/prior.getClip().duration:0;
        prior?.fadeOut(.14);act.reset().fadeIn(.14).play();
        if(act===actions.walk_ik_locked||act===actions.run_candidate)act.time=phase*act.getClip().duration;
        prior=act;
      }
      if(u.fall>0){m.rotation.z=0;act.timeScale=act.getClip().duration/.55}
      else act.timeScale=act===actions.idle?1:T.MathUtils.clamp(speed*act.getClip().duration/(running?2.27:1.37),.12,1.5);
      const shock=Math.min(.5,(u.flinch||0)*.32+(u.stress||0)*.18);
      pose(dt,u,shock);
      body.morphTargetInfluences[0]=Math.max(0,1-Math.abs((time+id.length*.73)%4.1-2)*13);
      body.morphTargetInfluences[1]=talking?.25+.21*Math.sin(time*19):Math.min(.35,shock);
      body.material.color.copy(m.material.color);
    };
  }
  return (m,id)=>pending.push(mount(m,id).catch(error=>console.warn('Keeping photographic actor',id,error)));
}
