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
  // Keep both hand islands clear of the photographed cuff and atlas gutters.
  // The original hand tiles contain fragments of sleeves, background and hair.
  const uv=g.attributes.uv.clone(),joints=g.attributes.skinIndex;
  const handShape=g.attributes.position.clone();
  g.setAttribute('position',handShape);
  const tips=new Map();
  const contact=new T.BufferAttribute(new Uint8Array(uv.count*3),3,true);
  for(let i=0;i<uv.count;i++){
    const joint=joints.getX(i),s=uv.getX(i),t=uv.getY(i);
    let shade=1;
    if((joint>=8&&joint<=18)||(joint>=26&&joint<=36)){
      const palm=joint===8||joint===26;
      const along=T.MathUtils.clamp((t-(joint<26?.375:.8125))*8,0,1);
      // Sample a continuous patch of the actor's own cheek. Preserve the
      // knuckle gradients with a small baked occlusion term, even at low LOD.
      uv.setXY(i,.175+.18*(s-.875),.309+.042*along);
      shade=palm?.88+.12*along:.83+.17*along;
      if(!palm){
        const digit=(joint<26?joint-9:joint-27);
        const tip=digit%2===1;
        if(tip){
          if(!tips.has(joint))tips.set(joint,[]);
          tips.get(joint).push(i);
        }
        // Close the gaps between the palm and proximal phalanges.
        if(!tip)handShape.setY(i,handShape.getY(i)+.003);
        shade*=tip?.98:.91;
      }
    }else if(joint===3)shade=.69;
    else if(joint===21||joint===22||joint===39||joint===40){
      const center=s<.6875?.5625:.75;
      if(t>.79)uv.setXY(i,center+T.MathUtils.clamp((s-center)*.42,-.032,.032),Math.min(.916,t));
      shade=.8;
    }
    contact.setXYZ(i,shade,shade,shade);
  }
  // The source ends each finger in a flat triangle fan. Round its centre
  // and soften the rim without extra triangles, skin weights or draw calls.
  for(const ring of tips.values()){
    let x=0,y=0,z=0;
    for(const i of ring){x+=handShape.getX(i);y+=handShape.getY(i);z+=handShape.getZ(i)}
    x/=ring.length;y/=ring.length;z/=ring.length;
    for(const i of ring){
      const dx=handShape.getX(i)-x,dz=handShape.getZ(i)-z;
      const cap=Math.max(0,1-Math.hypot(dx,dz)/.006);
      handShape.setXYZ(i,x+dx*.91,y-.004*cap,z+dz*.91);
    }
  }
  g.setAttribute('uv',uv);g.setAttribute('color',contact);
  const mat=own(new T.MeshStandardMaterial({map,roughness:.7,envMapIntensity:.26,
    vertexColors:true,transparent:false,depthWrite:true}));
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
  const g=body.geometry,uv=g.attributes.uv;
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
    if(joint===2&&t<.062&&v<.19){
      const collar=1-smooth(v,.132,.175);
      const throat=(1-smooth(Math.abs(u),.021,.046))*smooth(z,.002,.022);
      // Pull the whole top ring inside the neck, including the back seam.
      pos.setXYZ(i,u*height*(1-.45*collar),(1-v-.007*collar)*height,
        height*(z*(1-.41*collar)-.002*collar));
      uv.setY(i,.023+t*.68);
      g.attributes.color.setXYZ(i,1-.36*collar,1-.36*collar,1-.36*collar);
      a.setXYZ(i,(x+u*420)/1120,1-(chin+10+smooth(v,.135,.16)*12)/210,throat*(1-smooth(v,.145,.16)));
      continue;
    }
    if((joint===3||joint===4)&&s>.75&&t>.375&&t<.5&&v<.16){
      const base=smooth(v,.12,.158);
      pos.setXYZ(i,u*height*(1+.13*base),(1-v-.009*base)*height,z*height);
      a.setXYZ(i,(x+u*385)/1120,1-(chin+5+base*11)/210,1);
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
    const side=Math.abs(u),cheek=smooth(side,0,.019);
    const px=u*(1-taper*jaw*.52-.075*smooth(side,.022,.049)),py=v-lift*jaw*.48;
    // Recess the orbits and sides of the nose, retaining the central bridge.
    const socket=Math.exp(-(((v-.067)/.009)**2+((side-.019)/.013)**2));
    const ridge=Math.exp(-(((v-.083)/.014)**2));
    const pz=z+front*(jaw*(.003+.008*smooth(v,.12,.143))-.005*socket
      -.015*cheek*ridge+.003*(1-cheek)*ridge);
    pos.setXYZ(i,px*height,(1-py)*height,pz*height);
    const alpha=Math.max(smooth(z,.023,.054),jaw*smooth(z,.01,.022)*(1-smooth(Math.abs(u),.014,.03)))*smooth(v,.012,.041);
    const soft=new T.Vector3(px,(.071-py)*.85,pz-.006).normalize();
    const n=new T.Vector3().fromBufferAttribute(normals,i).lerp(soft,alpha*.82).normalize();
    normals.setXYZ(i,n.x,n.y,n.z);
    // Use a monotonic projection. Hard clamps used to stretch a single
    // portrait column across the temples and fold it back onto the jaw.
    const tx=px*(width/.042)*(1-.09*smooth(side,.025,.048));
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
  const model=photonProjector(T,own,false,!u.player),prop=model.root;
  const palm=body.getObjectByName('R_Hand');
  palm.add(prop);
  body.userData.carbine?.then(asset=>{if(asset)model.installShell(asset)});
  let drop;
  prop.rotation.x=-Math.PI/2;
  u.tip=body.userData.muzzle=model.tip;
  return dt=>{
    u.flash=Math.max(0,(u.flash||0)-dt);
    if(u.fall&&u.armed&&body.parent){
      const carrier=body.parent;
      if(!drop){
        carrier.attach(prop);
        const p=prop.position.clone(),q=prop.quaternion.clone();
        const side=p.x>0?1:-1;
        const end=new T.Quaternion().setFromEuler(new T.Euler(0,side*.83,side*Math.PI/2,'YXZ'));
        drop={p,q,end,side,t:0};
        prop.visible=true;model.update('amber',0);
      }
      const t=drop.t=Math.min(.82,drop.t+dt);
      const {p,q,end,side}=drop;
      const impact=Math.sqrt(2*Math.max(0,p.y-.06)/9.81);
      const bounce=Math.max(0,t-impact);
      prop.position.set(p.x+side*.58*t,Math.max(.06,p.y-4.905*t*t)+Math.max(0,bounce*(.94-4.905*bounce)),p.z+.28*t);
      prop.quaternion.slerpQuaternions(q,end,Math.min(1,t/Math.max(.01,impact)));
      return;
    }
    if(drop){palm.add(prop);drop=null}
    prop.visible=!u.fall&&!u.attack&&u.equipped!==false;
    if(!prop.visible)return;
    const kick=Math.min(1,u.flash/.12);
    model.update(u.player?u.style:'amber',kick);
    if(u.player||u.armed){
      // Cancel wrist twist so the emitter points along the player's forward axis.
      const q=prop.quaternion;
      prop.parent.getWorldQuaternion(q).invert();
      q.multiply(body.getWorldQuaternion(q.clone()));
      prop.rotateY(Math.PI);prop.rotateX((u.player?.04:-.36*(1-(u.raise||0)))+kick*.102);
      prop.position.set(0,-.044,0);
    }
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
  const wrists=['L_Hand','R_Hand'].map(n=>body.getObjectByName(n));
  const wristRest=wrists.map(b=>b.quaternion.clone());
  const settled=bones.map(b=>b.quaternion.clone());
  for(let i=0;i<2;i++){
    const side=i?-1:1;
    settled[2+i].setFromEuler(bones[2+i].rotation.clone().set(-.045,0,side*(i?.24:.43)));
    settled[4+i].setFromEuler(bones[4+i].rotation.clone().set(-.07,0,-side*(i?.38:.11)));
  }
  let guard=0,brace=0,aim=0;
  return (dt,u,shock,idle=0)=>{
    bones.forEach((b,i)=>b.quaternion.copy(base[i]));
    if(u.fitEquipment&&!u.armed)wrists.forEach((b,i)=>b.quaternion.copy(wristRest[i]));
    mix.update(dt);
    bones.forEach((b,i)=>base[i].copy(b.quaternion));
    const blend=1-Math.exp(-dt*15);
    guard+=(Number(!!u.tracking)-guard)*blend;
    aim+=(Number(!!u.armed&&!u.attack&&!u.fall&&!!(u.tracking||u.exiting))-aim)*blend;
    brace+=(Math.min(1,shock*5)-brace)*blend;
    if(u.fall){
      // Release the two-handed guard as the shoulders reach the floor.
      const t=Math.min(1,Math.max(0,1-u.fall/.25));
      for(let i=2;i<bones.length;i++)bones[i].quaternion.slerp(settled[i],t*t*(3-2*t));
      fingers.forEach((b,i)=>{b.quaternion.copy(rest[i]);b.rotateX(-.25)});
      return;
    }
    if(!u.fall){
      settleStride(bones[0],bones[2],bones[3],bones[4],bones[5],1-guard);
      const breath=Math.sin((u.poseTime||0)*1.72+(u.rig?.length||0))*idle*(1-guard);
      bones[0].rotateX(-.009*breath);
      bones[1].rotateX(.006*breath);
    }
    // Rotate the palms inward on unarmed duty rigs, preserving the clip's wrist keys.
    if(u.fitEquipment&&!u.armed){
      wrists.forEach((b,i)=>{
        wristRest[i].copy(b.quaternion);
        b.rotateY((i?1:-1)*.94*(1-guard));
      });
    }
    // The source clips leave fingers straight. Curl both joints from rest.
    fingers.forEach((b,i)=>{
      const tip=b.name.endsWith('_2');
      b.quaternion.copy(rest[i]);
      const index=Number(b.name.at(-3)),grip=u.armed&&(b.name.startsWith('R_')||aim>.55);
      const relaxed=u.fitEquipment ? .21+.042*index : 0;
      const curl=grip?(index===1?.45:.87):relaxed+guard*(.83-relaxed);
      b.rotateX(-(.1+index*.048+curl)*(tip?.86:1));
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
    if(u.armed){
      const windup=Math.min(1,Math.max(0,(u.flash||0)/.12));
      const focus=u.charge?1:0;
      const scan=Math.sin((u.poseTime||0)*1.63)*.23;
      bones[0].rotateX(.09*aim-.14*windup);
      bones[0].rotateY(-.14*aim+.065*windup);
      bones[1].rotateY(.14*aim+scan*(1-aim));
      bones[1].rotateZ(-.085*aim);
      bones[1].rotateX(-.07*aim+.04*focus);
    }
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
      if(u.armed&&!u.attack&&!u.fall){
        u.raise=aim;
        aimPlayerArm(arm,elbow,side,(u.flash||0)/.12,1,true,aim);
      }
    }
  };
}
// Solve the wrist in avatar space. Bend toward a low elbow pole, then convert
// each direction back to the joint's parent so torso rotation cannot swing the fist wide.
function aimPlayerArm(arm,elbow,side,reach,weight,armed=false,carbineAim=null){
  let root=arm;
  while(root.parent&&root.isBone)root=root.parent;
  const hand=elbow.children.find(o=>o.name.endsWith('_Hand'));
  const v=arm.position.clone(),q=arm.quaternion.clone();
  const shoulder=root.worldToLocal(arm.getWorldPosition(v.clone()));
  const target=v.set(side*(.131-.091*reach),shoulder.y+.035,.29+.367*reach);
  if(armed)target.set(side>0?-.012:-.083,shoulder.y+(side>0?-.033:.025),.465-.053*reach+(side>0?.05:0));
  if(carbineAim!==null){
    const low=1-carbineAim;
    target.set(side>0?-.043:-.102,shoulder.y+(side>0?-.033-.275*low:.012-.20*low),
      (side>0?.545:.355)-.036*reach);
  }
  const upper=elbow.position.length(),lower=hand.position.length();
  const axis=target.sub(shoulder);
  const d=Math.min(axis.length(),upper+lower-.001);
  axis.normalize();
  const along=(d*d+upper*upper-lower*lower)/(2*d);
  const pole=v.clone().set(side*.14,-1,0);
  pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  const joint=shoulder.clone().addScaledVector(axis,along)
    .addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along)));
  const wrist=shoulder.clone().addScaledVector(axis,d);
  const base=arm.quaternion.clone();
  function aim(bone,end,point){
    const dir=bone.parent.worldToLocal(root.localToWorld(point)).sub(bone.position).normalize();
    const current=end.position.clone().normalize().applyQuaternion(bone.quaternion);
    bone.quaternion.premultiply(q.setFromUnitVectors(current,dir));
  }
  aim(arm,elbow,joint);
  const rest=elbow.quaternion.clone();
  aim(elbow,hand,wrist);
  arm.quaternion.slerp(base,1-weight);
  elbow.quaternion.slerp(rest,1-weight);
}
function playerUpperBody(joints,gait,move){
  const [chest,l,r,le,re,spine,head,lc,rc]=joints;
  const phase=gait.phase,run=gait.run||0,t=1-(gait.strike||0);
  const smooth=x=>x*x*(3-2*x);
  const ramp=(a,b)=>smooth(Math.max(0,Math.min(1,(t-a)/(b-a))));
  const ready=Math.max(gait.guard||0,ramp(0,.14)*(1-ramp(.66,.86)));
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
    if(ready>0)aimPlayerArm(arm,elbow,side,reach,ready);
  }
  for(let i=9;i<joints.length;i++)joints[i].rotateX(-.22-.99*ready);
}
// The player head and cap are fitted offline in Blender. Keep their baked normals.
function fitShiftPlayer(T,body){
  const g=body.geometry,{position:p,uv,skinIndex:j}=g.attributes;
  const smooth=T.MathUtils.smoothstep;
  const oldNormal=g.attributes.normal;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=Math.abs(x),id=j.getX(i);
    const s=uv.getX(i),t=uv.getY(i);
    // Seat the upper neck under the jaw and darken the contact line. The
    // original neck cylinder protruded through the beard below both ears.
    if(id===3||(id===4&&s>.75&&t<.5)){
      const seat=smooth(y,1.522,1.583);
      p.setXYZ(i,x*(1-.19*seat),y,z-.008*seat);
      const ao=.63-.35*seat;
      g.attributes.color.setXYZ(i,ao,ao,ao);
    }
    if(id===2){
      const collar=smooth(y,1.438,1.573);
      p.setXYZ(i,x*(1-.51*collar),y-.025*collar,z*(1-.48*collar));
    }
    if((id>=8&&id<=18)||(id>=26&&id<=36)){
      uv.setXY(i,.685+.022*Math.sin(s*62),.24+.04*Math.sin(t*72));
    }
    if(id===5||id===6||id===23||id===24||id===2){
      const cap=smooth(y,1.31,1.465)*smooth(side,.134,.202);
      const outer=smooth(side,.19,.271);
      p.setXYZ(i,x-Math.sign(x)*.034*cap,y+cap*(-.013-.021*outer),z*(1-.12*cap));
    }
  }
  g.setAttribute('normal',oldNormal.clone());
  g.computeVertexNormals();
  for(let i=0;i<p.count;i++)if(p.getY(i)<1.31||j.getX(i)===4)g.attributes.normal.copyAt(i,oldNormal,i);
  // Remove the photographed beard printed on the shirt tile under the jaw.
  body.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 jacket;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      jacket=vec3(position.xy,step(skinIndex.x,2.)*step(.01,position.z));`);
    shader.fragmentShader='varying vec3 jacket;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float width=.049+.034*smoothstep(1.385,1.5,jacket.y);
      float bib=jacket.z*(1.-smoothstep(width,width+.022,abs(jacket.x)))*smoothstep(1.32,1.418,jacket.y);
      float trim=smoothstep(.031,.042,abs(jacket.x));
      vec3 fabric=texture2D(map,vec2(.571+jacket.x*.21,.227+(1.46-jacket.y)*.38)).rgb;
      fabric=mix(fabric,vec3(.018,.022,.026),trim*.58);
      fabric*=.41+.59*(1.-smoothstep(1.46,1.54,jacket.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,fabric,bib);`);
  };
}
// Sample the same player pose for the chase camera and every mirror.
async function loadShiftPlayer(T){
  const response=await fetch('images/players/rig/scott.glb?v=184');
  if(!response.ok)throw Error('Player model unavailable');
  const pack=rosterData(await response.arrayBuffer());
  const url=URL.createObjectURL(pack.image());
  let map;
  try{map=await new T.TextureLoader().loadAsync(url)}finally{URL.revokeObjectURL(url)}
  map.flipY=false;map.colorSpace=T.SRGBColorSpace;
  const clips=rosterClips(T,pack,['idle','walk_backward','walk_ik_locked','run_candidate','crouch']);
  return function createAvatar(){
    const body=rosterBody(T,pack,map,v=>v);
    fitShiftPlayer(T,body);
    const weapon={player:true,equipped:false};
    const updateWeapon=fitProjector(T,body,weapon,v=>v);
    updateWeapon(0);
    const grip=new T.Group();grip.position.set(0,-.09,.053);grip.rotation.x=1.57;
    body.getObjectByName('R_Hand').add(grip);
    const blade=shiftBlade(T,grip);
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
      weapon.equipped=typeof shift!=='undefined'&&!!shift.read()?.flags.equipped;
      weapon.flash=Math.max(0,.12-(performance.now()-(gait.lastPulse??-1000))*.001);
      body.rotation.y=yaw;
      if(weapon.equipped){
        weapon.style=shift.read().emitterStyle;
        aimPlayerArm(joints[2],joints[4],-1,weapon.flash/.12,1,true);
        aimPlayerArm(joints[1],joints[3],1,weapon.flash/.12,1,true);
        for(let i=9;i<joints.length;i++)joints[i].rotateX(-.73);
      }
      blade(weapon.equipped?null:gait.blade,gait.open);
      if(gait.blade&&!weapon.equipped){
        joints[2].rotateY(.77*Math.sin((gait.strike||0)*Math.PI));
        for(let i=9;i<joints.length;i++)if(joints[i].name.startsWith('R_'))joints[i].rotateX(-.61);
      }
      updateWeapon(0);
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
  const textures=new Map();
  async function uniformMap(pack){
    const url=URL.createObjectURL(pack.image());
    try{
      const map=own(await new T.TextureLoader().loadAsync(url));
      map.flipY=false;map.colorSpace=T.SRGBColorSpace;
      return map;
    }finally{URL.revokeObjectURL(url)}
  }
  let bank;
  async function mount(m,id){
    const portraits=asset('images/players/rig/portraits.png');
    bank??=load('motion').then(pack=>rosterClips(T,pack));
    const [pack,clips]=await Promise.all([load(id),bank]);
    if(!textures.has(id))textures.set(id,uniformMap(pack));
    const map=await textures.get(id);
    const body=rosterBody(T,pack,map,own),mix=new T.AnimationMixer(body);
    projectPortrait(T,body,id,pack.doc.accessors[3].max[1],portraits);
    m.userData.fitEquipment?.(body);
    const u=m.userData;
    const actions=Object.fromEntries(Object.entries(clips).map(([k,c])=>[k,mix.clipAction(c)]));
    actions.natural_fall.setLoop(T.LoopOnce,1);
    actions.natural_fall.clampWhenFinished=true;
    const pose=rosterLayer(body,mix);
    const updateProjector=u.armed?fitProjector(T,body,u,own):null;
    let last,prior,pace=0,x=m.position.x,z=m.position.z,angle;
    m.material.visible=false;m.add(body);u.rig=id;
    u.animate=(eye,time,walking,talking)=>{
      const dt=Math.min(.1,Math.max(0,time-(last??time-.016)));last=time;
      const dx=m.position.x-x,dz=m.position.z-z;x=m.position.x;z=m.position.z;
      const speed=walking?Math.hypot(dx,dz)/Math.max(.001,dt):0;
      const face=Math.atan2(eye.x-x,eye.z-z);
      const watch=u.postHeading!=null&&!talking&&Math.hypot(eye.x-x,eye.z-z)>3.2?u.postHeading:face;
      const target=u.attack?.yaw??u.charge?.yaw??(speed>.05&&!u.sideStep&&!u.tracking?Math.atan2(dx,dz):watch);
      u.poseTime=time;
      angle??=target;
      if(!u.fall)angle+=Math.atan2(Math.sin(target-angle),Math.cos(target-angle))*(1-Math.exp(-dt*13));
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
      pose(dt,u,shock,actions.idle.getEffectiveWeight()*(act===actions.idle?1:0));updateProjector?.(dt);
      body.morphTargetInfluences[0]=u.fall?1:Math.max(0,1-Math.abs((time+id.length*.73)%4.1-2)*13);
      body.morphTargetInfluences[1]=talking?.25+.21*Math.sin(time*19):Math.min(.35,shock);
      body.material.color.copy(m.material.color);
    };
  }
  return (m,id)=>pending.push(mount(m,id).catch(error=>console.warn('Keeping photographic actor',id,error)));
}
