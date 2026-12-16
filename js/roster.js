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
function rosterClips(T,{doc,data}){
  const result={};
  for(const a of doc.animations){
    if(!['idle','walk_ik_locked','run_candidate','natural_fall'].includes(a.name))continue;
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
    bones[0].rotateX(shock);
    bones[1].rotateX(-shock*.47);
    for(let i=0;i<2;i++){
      bones[2+i].rotateX(-guard*(.66+i*.14)-(1-guard)*brace*.36);
      bones[4+i].rotateX(-guard*1.24-(1-guard)*brace*.76);
    }
    if(u.strain>0){
      bones[0].rotateZ(.19*u.strain);
      bones[4].rotateX(.91*u.strain);
      u.strain=Math.max(0,u.strain-dt*3);
    }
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
    let last,prior,x=m.position.x,z=m.position.z,angle;
    m.material.visible=false;m.add(body);u.rig=id;
    u.animate=(eye,time,walking,talking)=>{
      const dt=Math.min(.1,Math.max(0,time-(last??time-.016)));last=time;
      const dx=m.position.x-x,dz=m.position.z-z;x=m.position.x;z=m.position.z;
      const speed=walking?Math.hypot(dx,dz)/Math.max(.001,dt):0;
      const face=Math.atan2(eye.x-x,eye.z-z);
      const target=speed>.05&&!u.sideStep&&!u.tracking?Math.atan2(dx,dz):face;
      angle??=target;
      angle+=Math.atan2(Math.sin(target-angle),Math.cos(target-angle))*(1-Math.exp(-dt*13));
      m.rotation.y=angle;
      const act=u.fall>0?actions.natural_fall:speed>2?actions.run_candidate:speed>.035?actions.walk_ik_locked:actions.idle;
      if(act!==prior){
        prior?.fadeOut(.14);act.reset().fadeIn(.14).play();prior=act;
      }
      if(u.fall>0){m.rotation.z=0;act.timeScale=act.getClip().duration/.55}
      else act.timeScale=speed>.035?T.MathUtils.clamp(speed/(speed>2?3.25:1.27),.48,1.4):1;
      const shock=Math.min(.5,(u.flinch||0)*.32+(u.stress||0)*.18);
      pose(dt,u,shock);
      body.morphTargetInfluences[0]=Math.max(0,1-Math.abs((time+id.length*.73)%4.1-2)*13);
      body.morphTargetInfluences[1]=talking?.25+.21*Math.sin(time*19):Math.min(.35,shock);
      body.material.color.copy(m.material.color);
    };
  }
  return (m,id)=>pending.push(mount(m,id).catch(error=>console.warn('Keeping photographic actor',id,error)));
}
