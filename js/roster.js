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
  // Eye midpoint, chin, half face width (1120px atlas), jaw lift and taper.
  const [x,y,chin,width,lift,taper]=({
    jax:[81,93,142,28,.011,.05],sable:[242,107,154,27,.019,.16],
    dante:[431,85,144,31,.006,0],kira:[561,93,139,27,.017,.14],
    maya:[742,94,142,29,.016,.12],marcus:[916,86,137,29,.012,.06],
    victor:[1040,91,140,29,.009,.04]
  })[id];
  // Loaded packs can be mounted more than once. Keep the source buffers immutable.
  const g=body.geometry,uv=g.attributes.uv.clone();
  g.setAttribute('uv',uv);
  const pos=g.attributes.position.clone(),normals=g.attributes.normal.clone();
  g.setAttribute('position',pos);g.setAttribute('normal',normals);
  const a=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  const smooth=T.MathUtils.smoothstep;
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)/height,v=1-pos.getY(i)/height,z=pos.getZ(i)/height;
    const s=uv.getX(i),t=uv.getY(i);
    const joint=g.attributes.skinIndex.getX(i);
    // The posed photos include hands at both hip edges and on the thigh tiles.
    // Narrow only the front fabric UV islands, preserving the moving fingers.
    if(joint===0||joint===19||joint===37){
      const center=s>.75?.807:.557;
      if(Math.abs(s-center)<.056&&t>.32&&t<.56){
        const crop=.53*smooth(t,.355,.412)*(1-smooth(t,.53,.56));
        uv.setX(i,s+(center-s)*crop);
      }
    }
    if(joint===6||joint===24){
      const cap=smooth(1-v,.73,.81);
      pos.setXYZ(i,(u-Math.sign(u)*.012*cap)*height,(1-v+.019*cap)*height,z*height*(1+.14*cap));
    }
    // The shirt tile includes a strip of the original jaw above the collar.
    if(s>.5&&s<.75&&t<.04&&v<.17){
      const collar=1-smooth(v,.134,.16);
      const throat=(1-smooth(Math.abs(u),.021,.046))*smooth(z,.002,.022);
      pos.setXYZ(i,u*height*(1-.22*collar),(1-v-.005*collar*throat)*height,
        height*(z-.009*collar*throat));
      uv.setY(i,.029+t*.4);
      a.setXYZ(i,(x+u*435)/1120,1-(chin+11+smooth(v,.135,.16)*12)/210,collar*throat);
      continue;
    }
    if(s>.75&&t>.375&&t<.5&&v<.16){
      a.setXYZ(i,(x+u*435)/1120,1-(chin+6+smooth(v,.11,.16)*12)/210,1);
      continue;
    }
    if(s>.5||t>.5||v>.15)continue;
    // Retain ears and sideburns, skipping the duplicate eye near each temple.
    if(s<.25&&v>.035){
      const edge=Math.min(s,.25-s);
      const strip=.002+edge*.32;
      const blend=smooth(v,.035,.06)*(1-smooth(v,.085,.11));
      uv.setX(i,s+((s<.125?strip:.25-strip)-s)*blend);
    }
    const jaw=smooth(v,.09,.143),front=smooth(z,-.025,.025);
    const cheek=smooth(Math.abs(u),.005,.025);
    const px=u*(1-taper*jaw-.055*smooth(Math.abs(u),.03,.049)),py=v-lift*jaw*.64;
    // Limit the nose ridge to the bridge and bring the chin forward of the throat.
    const pz=z-front*cheek*.014*Math.exp(-(((v-.083)/.014)**2))+front*jaw*(.002+.005*smooth(v,.13,.143));
    pos.setXYZ(i,px*height,(1-py)*height,pz*height);
    const alpha=Math.max(smooth(z,.023,.054),jaw*smooth(z,.01,.022)*(1-smooth(Math.abs(u),.014,.03)))*smooth(v,.012,.041);
    const soft=new T.Vector3(px,(.071-py)*.85,pz-.006).normalize();
    const n=new T.Vector3().fromBufferAttribute(normals,i).lerp(soft,alpha*.82).normalize();
    normals.setXYZ(i,n.x,n.y,n.z);
    const limit=width*(.94-.42*jaw);
    const tx=T.MathUtils.clamp(u*(730-160*smooth(Math.abs(u),.028,.052)),-limit,limit);
    a.setXYZ(i,(x+tx)/1120,1-(y+(v-.067)*(chin-y)/.073)/210,alpha);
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
// Anchor the fictional pulse projector to the animated palm.
function fitProjector(T,body,u,own){
  const prop=new T.Group();
  body.getObjectByName('R_Hand').add(prop);
  const shell=own(new T.MeshStandardMaterial({color:0x354559,roughness:.34,metalness:.52}));
  const rim=own(new T.MeshStandardMaterial({color:0x98aaba,roughness:.33,metalness:.46}));
  const glow=own(new T.MeshBasicMaterial({color:0xff6939,toneMapped:false}));
  const cube=own(new T.BoxGeometry());
  function panel(y,z,w,h,d,mat){
    const mesh=new T.Mesh(cube,mat);
    mesh.position.set(0,y,z);mesh.scale.set(w,h,d);prop.add(mesh);
    return mesh;
  }
  panel(-.122,.053,.077,.262,.091,shell);
  panel(-.127,.102,.059,.215,.014,rim);
  panel(-.151,.058,.081,.127,.018,glow);
  panel(-.256,.052,.084,.027,.091,rim);
  u.tip=panel(-.274,.053,.054,.018,.056,glow);
  const flare=new T.Mesh(own(new T.OctahedronGeometry(.08)),glow);
  prop.add(flare);flare.position.set(0,-.31,.05);
  return dt=>{
    u.flash=Math.max(0,(u.flash||0)-dt);
    prop.visible=!u.fall;
    flare.visible=u.flash>0;
    flare.scale.set(1,2.2,1).multiplyScalar(u.flash/.12);
    glow.color.setHex(u.flash?0xfff5b2:u.charge?0xff6725:0x872113);
  };
}
// Derive shoulder motion from the sampled stride so it follows clip crossfades.
function settleStride(chest,left,right,elbowL,elbowR,weight){
  const swing=(left.rotation.x-right.rotation.x)*.5*weight;
  chest.rotateY(-swing*.16);
  for(const arm of [left,right]){
    arm.rotateY(-swing*.12);
    arm.rotateZ((arm===left?1:-1)*Math.abs(swing)*.11);
  }
  elbowL.rotateX(-Math.max(0,-swing)*.23);
  elbowR.rotateX(-Math.max(0,swing)*.23);
}
// AnimationMixer skips unchanged tracks. Remove last frame's additive pose
// before sampling, even when standing still or between two clips.
function rosterLayer(body,mix){
  const bones=['Chest','Head','L_UpperArm','R_UpperArm','L_Forearm','R_Forearm','L_Clavicle','R_Clavicle'].map(n=>body.getObjectByName(n));
  const base=bones.map(b=>b.quaternion.clone());
  const fingers=body.skeleton.bones.filter(b=>/Finger/.test(b.name));
  const rest=fingers.map(b=>b.quaternion.clone());
  let guard=0,brace=0,aim=0;
  return (dt,u,shock)=>{
    bones.forEach((b,i)=>b.quaternion.copy(base[i]));
    mix.update(dt);
    bones.forEach((b,i)=>base[i].copy(b.quaternion));
    const blend=1-Math.exp(-dt*15);
    guard+=(Number(!!u.tracking)-guard)*blend;
    aim+=(Number(!!u.armed&&!u.attack&&!u.fall&&(u.tracking||u.exiting))-aim)*blend;
    brace+=(Math.min(1,shock*5)-brace)*blend;
    if(!u.fall)settleStride(bones[0],bones[2],bones[3],bones[4],bones[5],1-guard);
    // The source clips leave fingers straight. Curl both joints from rest.
    fingers.forEach((b,i)=>{
      const tip=b.name.endsWith('_2');
      b.quaternion.copy(rest[i]);
      b.rotateX(-(tip?.24:.16)-guard*(tip?.96:1.03));
    });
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
      bones[6+i].rotateY(-side*(.22*reach-.09*tuck));
      bones[6+i].rotateZ(side*(.064*guard+.06*reach));
      // Match the angle at contact, then let the elbow bend on return.
      const raise=guard*(.49+i*.09+.04*Math.sin((u.poseTime||0)*3+i))+(1-guard)*brace*.36;
      const bend=guard*1.53+(1-guard)*brace*.76;
      // Fade out the clip's elbow flexion as the guard takes over.
      const arm=bones[2+i],elbow=bones[4+i];
      arm.rotation.z=arm.rotation.z*(1-reach)+side*(kind==='right'?.32:.09)*Math.sin(Math.PI*reach);
      arm.rotation.x=(arm.rotation.x*(1-.74*guard)-raise)*(1-reach)-1.49*reach+.17*tuck;
      bones[2+i].rotateY(-side*(.13*guard*(1-reach)+(kind==='push'?.09:.054)*reach));
      bones[2+i].rotateZ(side*(.08*guard+.11*tuck));
      elbow.rotation.x=(elbow.rotation.x*(1-guard)-bend)*(1-reach)-.16*reach-.16*tuck;
      bones[4+i].rotateY(-side*.31*guard*(1-reach));
      if(aim>.001){
        const recoil=(u.flash||0)*1.8;
        arm.rotation.x+=( (i?-1.31-recoil:-.55)-arm.rotation.x)*aim;
        arm.rotation.z*=1-aim;
        arm.rotation.y+=( (i?.23:-.16)-arm.rotation.y)*aim;
        elbow.rotation.x+=((i?-.34:-1.4)-elbow.rotation.x)*aim;
        elbow.rotation.y*=1-aim;
      }
    }
  };
}
// Blend the guard first. Extension comes from the elbow and shoulder together.
function playerUpperBody(joints,gait,move){
  const [chest,l,r,le,re,spine,head,lc,rc]=joints;
  const phase=gait.phase,run=gait.run||0,t=1-(gait.strike||0);
  const smooth=x=>x*x*(3-2*x);
  const ramp=(a,b)=>smooth(Math.max(0,Math.min(1,(t-a)/(b-a))));
  const ready=ramp(0,.19)*(1-ramp(.64,1));
  const drive=ramp(.14,.38)*(1-ramp(.42,.74));
  const turn=(gait.hand==='left'?-1:1)*(.36*drive-.09*(ready-drive));
  const swing=(l.rotation.x-r.rotation.x)*.5*move*(1-ready);
  settleStride(chest,l,r,le,re,move*(1-ready));
  const roll=Math.sin(phase+.4)*.039*move;
  spine.rotateZ(roll);spine.rotateX(.08*move*run+.065*drive);
  chest.rotateZ(-roll*.55);chest.rotateY(turn-.19*swing);
  head.rotateZ(-roll*.42);head.rotateY(-turn*.8+swing*.23);
  head.rotateX(-.06*move*run-.072*drive);
  for(const side of [1,-1]){
    const arm=side===1?l:r,elbow=side===1?le:re,clavicle=side===1?lc:rc;
    const reach=(side===1)===(gait.hand==='left')?drive:0;
    clavicle.rotateY(-side*.19*reach-swing*.19);
    clavicle.rotateZ(side*(.082*ready+.045*reach));
    arm.rotation.x=arm.rotation.x*(1-ready)-.51*ready-1.0*reach;
    arm.rotation.z=arm.rotation.z*(1-ready)+side*.11*(ready-reach);
    elbow.rotation.x=elbow.rotation.x*(1-ready)-1.55*ready+1.38*reach;
    elbow.rotateY(-side*.16*(ready-reach));
  }
  for(let i=9;i<joints.length;i++)joints[i].rotateX(-.22-.99*ready);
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
    const joints=['Chest','L_UpperArm','R_UpperArm','L_Forearm','R_Forearm','Spine','Head','L_Clavicle','R_Clavicle'].map(n=>body.getObjectByName(n));
    joints.push(...body.skeleton.bones.filter(b=>/Finger/.test(b.name)));
    const base=joints.map(b=>b.quaternion.clone());
    body.geometry.computeBoundingBox();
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
      playerUpperBody(joints,gait,move);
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
    const updateProjector=u.armed?fitProjector(T,body,u,own):null;
    let last,prior,pace=0,x=m.position.x,z=m.position.z,angle;
    m.material.visible=false;m.add(body);u.rig=id;
    u.animate=(eye,time,walking,talking)=>{
      const dt=Math.min(.1,Math.max(0,time-(last??time-.016)));last=time;
      const dx=m.position.x-x,dz=m.position.z-z;x=m.position.x;z=m.position.z;
      const speed=walking?Math.hypot(dx,dz)/Math.max(.001,dt):0;
      const face=Math.atan2(eye.x-x,eye.z-z);
      const target=u.attack?.yaw??u.charge?.yaw??(speed>.05&&!u.sideStep&&!u.tracking?Math.atan2(dx,dz):face);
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
      pose(dt,u,shock);updateProjector?.(dt);
      body.morphTargetInfluences[0]=Math.max(0,1-Math.abs((time+id.length*.73)%4.1-2)*13);
      body.morphTargetInfluences[1]=talking?.25+.21*Math.sin(time*19):Math.min(.35,shock);
      body.material.color.copy(m.material.color);
    };
  }
  return (m,id)=>pending.push(mount(m,id).catch(error=>console.warn('Keeping photographic actor',id,error)));
}
