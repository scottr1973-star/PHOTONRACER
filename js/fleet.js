// R01 equipment shares the floor's collision query and the player's checkpoint.
function dockFleet({T,scene,own,asset,surface,metal,dark,hazard,flags,site,baseClear}){
  const data=flags.yard??={};
  const vehicles=[],v=new T.Vector3(),dir=new T.Vector3();
  const cube=own(new T.BoxGeometry()),pad=own(new T.PlaneGeometry());
  const steel=surface(0xc4cfe2,asset('images/01_materials/cascade/51.jpg',3,1),.24);
  const wear=surface(0xd4a079,asset('images/01_materials/cascade/43.jpg',3,1),.18);
  const warning=surface(0xe5e4db,asset('images/01_materials/cascade/35.jpg',2,1));
  const shadow=own(new T.MeshBasicMaterial({color:0x040912,transparent:true,opacity:.45,depthWrite:false}));
  const make=(parent,geo,mat,x,y,z,w,h,d)=>{
    const m=new T.Mesh(geo,mat);m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;
  };
  let active=null,speed=0,look=0;
  const pallet=data.pallet??={x:136,z:258};
  const skid=new T.Group();scene.add(skid);
  for(const x of [-.54,0,.54])make(skid,cube,metal,x,.13,0,.12,.17,1.18);
  make(skid,cube,dark,0,.26,0,1.31,.1,1.2);
  make(skid,cube,steel,0,.81,0,1.2,1.05,1.04);
  for(const x of [-.38,.38])make(skid,cube,warning,x,.82,0,.084,1.09,1.075);
  for(const [key,title,x,z,yaw] of [
    ['fork','Forklift',136,261,Math.PI],['cyan','Photon Racer',123,456,Math.PI],
    ['pink','Service racer',222.5,48,0],['yard','Dock racer',139,249,-Math.PI/2]]){
    const d=data[key]??={x,z,yaw,damage:0},fork=key==='fork';
    const group=new T.Group();scene.add(group);
    const art=own(new T.MeshBasicMaterial({map:fork?asset('images/06_props/interiors/yard-forklift.png'):null,
      alphaTest:.38,side:T.DoubleSide,toneMapped:false}));
    if(key==='pink')art.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\nfloat a=max(0.,min(diffuseColor.g,diffuseColor.b)-diffuseColor.r);diffuseColor.rgb+=a*vec3(1.,-.94,-.17);');
    };
    const plane=make(group,fork?own(pad.clone()):pad,art,0,fork?1.96:.71,0,5.2,5.2,1);
    plane.userData.transport=true;
    make(group,pad,shadow,0,.07,0,1.86,3.15,1).rotation.x=-Math.PI/2;
    const scuff=make(group,pad,own(new T.MeshBasicMaterial({map:asset('images/03_decals/weathering/paint_chip_blue.png'),
      color:0x6d767c,transparent:true,depthWrite:false})),0,0,0,.55,.26,1);
    scuff.userData.transport=true;
    const button=site('board-'+key,'Drive '+title,d.x,d.z);
    vehicles.push({key,title,d,group,button,plane,scuff,art,fork,dir:new T.Vector3(),radius:fork?1.18:1.39});
  }
  // Pier 2 gantry. A moving carriage carries a single suspended load across the rails.
  const crane=data.crane??={t:0,out:false};
  const rail=new T.Group();scene.add(rail);
  make(rail,cube,dark,0,22.45,0,4,.57,26.5);
  const freight=new T.Group();rail.add(freight);
  make(freight,cube,wear,0,1.57,0,11.8,3.12,4.7);
  make(freight,cube,hazard,0,3.32,0,11.87,.35,4.81);
  const cables=[];
  for(const s of [-1,1])for(const t of [-1,1]){
    cables.push(make(rail,cube,metal,s*5.65,11,t*2.15,.076,1,.076));
    make(freight,cube,dark,s*5.83,1.6,t*2.28,.16,3.16,.16);
  }
  const control=site('gantry','Operate pier 2 crane',454.4,228.2);
  const cache=site('gantryCache','Inspect freight cache',462,240);
  const crate=make(scene,cube,steel,462,.49,240,1.18,.91,.86);
  function blocked(a,b,r,x,z,w,d){
    return segmentHitsObstacle(a,b,{minX:x-w,maxX:x+w,minZ:z-d,maxZ:z+d},r);
  }
  function clear(a,b,r=.35,skip=active){
    if(!baseClear(a,b,r))return false;
    if(freight.position.y<2.8&&blocked(a,b,r,rail.position.x,240,5.9,2.35))return false;
    if(!pallet.up&&blocked(a,b,r,pallet.x,pallet.z,.65,.6))return false;
    return !vehicles.some(o=>o!==skip&&blocked(a,b,r,o.d.x,o.d.z,.87,.87));
  }
  function draw(dt){
    const p=city.walkPos;
    const next=T.MathUtils.clamp(crane.t+dt*(crane.out?.17:-.17),0,1);
    const tx=462+19*T.MathUtils.smoothstep(next,.22,.78),ty=8*T.MathUtils.smoothstep(Math.min(next,1-next),0,.24);
    if(ty>2.8||!([p,...vehicles.map(o=>o.d),pallet].some(o=>Math.abs(o.x-tx)<7.5&&Math.abs(o.z-240)<4))){
      crane.t=next;rail.position.set(tx,0,240);freight.position.y=ty;
      for(const cable of cables){cable.scale.y=18.8-ty;cable.position.y=12.85+ty*.5}
    }
    crate.visible=crane.t>.66&&!crane.taken;cache.disabled=!crate.visible;
    for(const o of vehicles){
      const {group,art,plane,d,fork,button}=o;
      button.x=d.x;button.z=d.z;group.position.set(d.x,0,d.z);group.rotation.y=d.yaw;
      const dx=camera.position.x-d.x,dz=camera.position.z-d.z;
      group.visible=dx*dx+dz*dz<105*105;
      if(!group.visible)continue;
      plane.rotation.y=Math.atan2(dx,dz)-d.yaw;
      if(fork){
        const frame=(8+Math.round(plane.rotation.y*4/Math.PI))%8;
        if(frame!==o.frame){
          const uv=plane.geometry.attributes.uv;
          for(let j=0;j<4;j++)uv.setXY(j,(frame%4+j%2)/4,1-(Math.floor(frame/4)+(j<2?0:1))/2);
          uv.needsUpdate=true;o.frame=frame;
        }
      }else{
        o.dir.set(Math.sin(d.yaw),0,Math.cos(d.yaw));
        const [name,flip,width]=hcpsSelectView(dx,dz,o.dir);
        const image=hcpsLoadImage(hcpsShipRoot+name+'.png');
        if(!image.ready){plane.visible=false;continue}
        plane.visible=true;
        if(!art.map)art.needsUpdate=true;
        art.map=flip?image.mirror:image.texture;plane.scale.set(width,width/image.aspect,1);
        plane.position.y=.16+width/image.aspect*.5;
      }
      o.scuff.visible=d.damage>0;
      if(d.damage){
        o.scuff.rotation.copy(plane.rotation);
        o.scuff.position.set(.31,fork?.75:.48,.024).applyQuaternion(plane.quaternion);
        o.scuff.scale.set(.45+d.damage*.004,.17+d.damage*.002,1);
      }
      art.color.setScalar(1-d.damage*.004);
    }
    skid.position.set(pallet.x,pallet.up?.53:0,pallet.z);
  }
  function board(key){
    active=vehicles.find(o=>o.key===key);if(!active)return;
    const d=active.d;
    speed=look=0;data.active=key;city.walkPos.set(d.x,0,d.z);city.yaw=d.yaw;city.pitch=-.13;
    deck.crouch=false;
  }
  function leave(){
    if(Math.abs(speed)>.4)return 'Brake before stepping out';
    for(const a of [1,-1,2,0]){
      const yaw=active.d.yaw+Math.PI*a/2;
      v.set(active.d.x+2.5*Math.sin(yaw),0,active.d.z+2.5*Math.cos(yaw));
      if(!clear(city.walkPos,v,.36))continue;
      city.walkPos.copy(v);active=null;delete data.active;speed=0;city.pitch=0;return 'On foot';
    }
    return 'Move to an open space';
  }
  function lift(){
    const d=active.d;
    if(Math.abs(speed)>.5)return 'Stop before handling freight';
    if(!pallet.up&&Math.hypot(pallet.x-d.x-2.35*Math.sin(d.yaw),pallet.z-d.z-2.35*Math.cos(d.yaw))>1.32)return 'Face the pallet at 136, 258';
    pallet.up=!pallet.up;return pallet.up?'Pallet raised':'Pallet lowered';
  }
  function drive(dt,held,move,stick){
    const {d,fork,radius}=active;
    const input=move.y+Number(held('KeyW')||held('ArrowUp'))-Number(held('KeyS')||held('ArrowDown'));
    const turn=move.x+Number(held('KeyD')||held('ArrowRight')||deck.held('right'))-Number(held('KeyA')||held('ArrowLeft')||deck.held('left'));
    const brake=deck.held('run')||held('ShiftLeft');
    const pace=fork?4.6:17*(1-d.damage*.005);
    speed=T.MathUtils.damp(speed,brake?0:T.MathUtils.clamp(input,-.5,1)*pace,brake?15:4,dt);
    const yaw=d.yaw-T.MathUtils.clamp(turn,-1,1)*dt*1.65;
    look-=stick.x*dt*1.9;
    city.pitch=T.MathUtils.clamp(city.pitch+stick.y*dt*1.29,-.69,.33);
    dir.set(Math.sin(yaw),0,Math.cos(yaw));v.copy(city.walkPos).addScaledVector(dir,speed*dt);
    const load={x:v.x+dir.x*2.35,z:v.z+dir.z*2.35};
    if(clear(city.walkPos,v,radius)&&(!fork||!pallet.up||clear(pallet,load,.76))){
      if(Math.abs(speed)>2){
        const zone=shift.zone;
        for(const m of zone.people){
          if(!m.visible||Math.hypot(m.position.x-v.x,m.position.z-v.z)>radius+.23)continue;
          const contact=zone.threats?.find(o=>o.enemy===m);
          if(contact){
            if(!contact.e.hp)continue;
            contact.e.hp=Math.max(0,contact.e.hp-Math.ceil(Math.abs(speed)/4));
            if(!contact.e.hp)m.userData.fall=.55;
          }else{
            const key=m.userData.route?.key;if(!key)continue;
            const hurt=flags.yardInjuries??={};
            hurt[key]=Math.min(100,(hurt[key]||0)+Math.round(Math.abs(speed)*5));
          }
          m.userData.flinch=1;speed=0;shiftAudio.play('vehicle_collision_metal',.26);shift.save();break;
        }
      }
      d.yaw=yaw;d.x=v.x;d.z=v.z;city.walkPos.copy(v);
      if(fork&&pallet.up)Object.assign(pallet,load);
    }else{
      if(Math.abs(speed)>3){
        d.damage=Math.min(100,d.damage+Math.round(speed*speed*.085));
        const ray=new T.Ray(city.walkPos.clone().setY(1),dir.clone().multiplyScalar(Math.sign(speed)));
        shiftImpacts.hit(ray,shift.read(),()=>{},radius+1.1);
        shiftAudio.play('vehicle_collision_metal',.38);shift.save();
      }
      speed=0;
    }
    city.yaw=d.yaw+look;
  }
  function chase(){
    const p=city.walkPos;
    dir.set(Math.sin(city.yaw),0,Math.cos(city.yaw));
    if(deck.held('attackRight'))dir.negate();
    for(const dist of [6.2,4,2.6,1.5,0]){
      v.copy(p).addScaledVector(dir,-dist);
      if(dist&& !clear(p,v,.24))continue;
      camera.position.copy(v);camera.position.y=2.58+dist*.18;
      camera.lookAt(v.copy(p).addScaledVector(dir,3.9).setY(1.45+city.pitch*6));
      break;
    }
  }
  const canBoard=button=>clear(city.walkPos,button,.05,vehicles.find(o=>o.button===button));
  const resume=()=>{if(data.active)board(data.active)};
  draw(0);
  return {center(){look=0;city.pitch=-.13},draw,clear,canBoard,resume,board,leave,lift,drive,chase,crane,get active(){return active},get speed(){return speed}};
}
