// A commercial wheel faces local +X. Turn one radial section and pack the
// repeated fasteners into the same indexed mesh. Share it across all axles.
function commercialWheel(T,own){
  const vertices=[],normals=[],colors=[],indices=[];
  const n=new T.Vector3(),p=new T.Vector3(),tint=new T.Color();
  function pack(g,color,x=0,y=0,z=0,angle=0){
    const offset=vertices.length/3,{position,normal}=g.attributes;
    const c=Math.cos(angle),s=Math.sin(angle);
    tint.setHex(color);
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i);n.fromBufferAttribute(normal,i);
      vertices.push(p.x+x,p.y*c-p.z*s+y,p.y*s+p.z*c+z);
      normals.push(n.x,n.y*c-n.z*s,n.y*s+n.z*c);
      colors.push(tint.r,tint.g,tint.b);
    }
    for(const i of g.index.array)indices.push(offset+i);
  }
  function turn(profile,color,count=32){
    const geo=new T.LatheGeometry(profile.map(([r,d])=>new T.Vector2(r,d)),count).rotateZ(-Math.PI/2);
    pack(geo,color);geo.dispose();
  }
  const tire=[[.255,-.17],[.37,-.19],[.446,-.175],[.477,-.148],[.486,-.122]];
  for(const d of [-.084,-.027,.027,.084])tire.push([.486,d-.008],[.472,d-.004],[.472,d+.004],[.486,d+.008]);
  tire.push([.486,.122],[.477,.148],[.455,.17],[.405,.187],[.357,.194],
    [.352,.19],[.348,.194],[.316,.19],[.294,.175],[.268,.173],[.255,.157],[.255,-.17]);
  turn(tire,0x262728,40);
  turn([[.262,-.17],[.278,-.165],[.284,.16],[.29,.177],[.284,.189],[.266,.19],
    [.257,.183],[.246,.144],[.231,.114],[.203,.106],[.16,.134],[.153,.15],[.106,.153],[0,.151]],0x97958e);
  turn([[.091,.15],[.105,.157],[.102,.178],[.082,.19],[.077,.209],[.068,.22],[0,.22]],0x52565a,20);
  const lug=new T.CylinderGeometry(.016,.018,.035,6).rotateZ(-Math.PI/2);
  const vent=new T.CylinderGeometry(.031,.036,.013,12).rotateZ(-Math.PI/2);
  const tread=new T.BoxGeometry(.074,.009,.013);
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,b=a+Math.PI/10;
    pack(lug,0xd1cabb,.164,.128*Math.cos(a),.128*Math.sin(a),a);
    pack(vent,0x181b1e,.117,.208*Math.cos(b),.208*Math.sin(b),b);
  }
  for(let i=0;i<40;i++){
    const a=i*Math.PI/20;
    pack(tread,0x171919,.107,.483*Math.cos(a),.483*Math.sin(a),a);
  }
  lug.dispose();vent.dispose();tread.dispose();
  const g=own(new T.BufferGeometry());
  for(const [key,array] of [['position',vertices],['normal',normals],['color',colors]])
    g.setAttribute(key,new T.Float32BufferAttribute(array,3));
  g.setIndex(indices);
  const mat=own(new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.06,envMapIntensity:.56}));
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\nroughnessFactor=mix(.81,.36,smoothstep(.07,.27,vColor.r));')
      .replace('#include <metalnessmap_fragment>',
      '#include <metalnessmap_fragment>\nmetalnessFactor=.68*smoothstep(.07,.27,vColor.r);');
  };
  return {g,mat};
}
// R01 equipment shares the floor's collision query and the player's checkpoint.
function dockFleet({T,scene,own,asset,surface,metal,dark,hazard,flags,site,baseClear}){
  const data=flags.yard??={};
  const vehicles=[],v=new T.Vector3(),dir=new T.Vector3();
  const cube=own(new T.BoxGeometry()),pad=own(new T.PlaneGeometry());
  const steel=surface(0xc4cfe2,asset('images/01_materials/cascade/51.jpg',3,1),.24);
  const wear=surface(0xd4a079,asset('images/01_materials/cascade/43.jpg',3,1),.18);
  const warning=surface(0xe5e4db,asset('images/01_materials/cascade/35.jpg',2,1));
  const shadowPixels=new Uint8Array(32*32*4);
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const radius=Math.hypot((x-15.5)/15.5,(y-15.5)/15.5);
    const i=(y*32+x)*4;
    shadowPixels[i+3]=Math.round(255*Math.max(0,1-radius*radius)**2);
  }
  const shadowMap=own(new T.DataTexture(shadowPixels,32,32));
  shadowMap.minFilter=shadowMap.magFilter=T.LinearFilter;
  shadowMap.needsUpdate=true;
  const shadow=own(new T.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:.54,depthWrite:false}));
  const make=(parent,geo,mat,x,y,z,w,h,d)=>{
    const m=new T.Mesh(geo,mat);m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;
  };
  let active=null,speed=0,look=0;
  const pallet=data.pallet??={x:136,z:258};
  let liftHeight=pallet.up?.53:0,cockpit=false;
  function buildLiftTruck(o){
    const {group}=o;
    group.name='Dock / counterbalance forklift';
    const carriage=new T.Group();group.add(carriage);
    const paint=surface(0xe8a32a,null,.28),trim=surface(0x26323b,null,.34);
    const chrome=surface(0xc3ced2,null,.73),seat=surface(0x202227);
    const bar=own(new T.CylinderGeometry(.5,.5,1,12));
    const batches=new Map(),unit=new T.Object3D();
    function block(mat,x,y,z,w,h,d,parent=group,geo=cube,tilt=0){
      const key=parent.id+'-'+mat.id+'-'+geo.id;
      if(!batches.has(key))batches.set(key,{parent,mat,geo,poses:[]});
      unit.position.set(x,y,z);unit.scale.set(w,h,d);unit.rotation.set(tilt,0,0);unit.updateMatrix();
      batches.get(key).poses.push(unit.matrix.clone());
    }
    block(trim,0,.39,-.12,1.26,.33,2.24);
    block(paint,0,.69,-.86,1.39,.62,.95);
    block(trim,0,.45,-1.36,1.38,.23,.12);
    block(paint,0,1.03,-.84,1.31,.15,.85);
    for(let i=0;i<5;i++)block(trim,0,.61+i*.065,-1.343,.82,.034,.04);
    block(seat,0,.88,-.27,.61,.19,.61);
    block(seat,0,1.17,-.55,.61,.63,.14,group,cube,-.13);
    block(trim,0,1.03,.48,1.21,.31,.36);
    block(paint,0,1.21,.51,1.24,.074,.38);
    block(trim,0,1.16,.25,.069,.41,.069,group,bar,-.61);
    const wheel=new T.Group();group.add(wheel);
    wheel.position.set(0,1.32,.165);wheel.rotation.x=-.97;
    make(wheel,own(new T.TorusGeometry(.183,.019,8,28)),seat,0,0,0,1,1,1);
    make(wheel,cube,trim,0,0,0,.357,.034,.036);
    make(wheel,cube,seat,0,0,0,.105,.08,.06);
    for(let i=0;i<3;i++){
      block(chrome,-.32-i*.065,1.29,.39,.019,.19,.019,group,bar);
      block(i?seat:paint,-.32-i*.065,1.397,.39,.044,.052,.044,group,bar);
    }
    for(const s of [-1,1]){
      block(paint,s*.603,.64,-.05,.143,.31,1.84);
      block(trim,s*.595,2.39,-.08,.09,.1,1.58);
      for(const z of [-.78,.63])block(trim,s*.595,1.56,z,.085,1.67,.085);
      block(trim,s*.521,1.49,1.04,.153,2.86,.22);
      block(chrome,s*.454,1.49,1.018,.042,2.74,.24);
      block(trim,s*.525,1.47,1.19,.121,2.78,.096);
      block(chrome,s*.385,1.52,1.055,.048,2.54,.048,group,bar);
      block(trim,s*.384,.72,1.06,.078,1.28,.078,group,bar);
      block(trim,s*.38,.139,2.012,.139,.079,1.41,carriage);
      block(trim,s*.38,.562,1.354,.142,.915,.112,carriage);
      block(paint,s*.54,.766,1.301,.065,1.117,.085,carriage);
      block(warning,s*.5,2.32,.713,.156,.115,.103);
    }
    for(let i=-3;i<=3;i++)block(trim,i*.17,2.392,-.08,.063,.056,1.5);
    for(const z of [-.815,.686])block(trim,0,2.39,z,1.28,.102,.11);
    for(const y of [.32,.89,1.31])block(y===1.31?paint:trim,0,y,1.277,1.15,.087,.1,carriage);
    for(let i=-2;i<=2;i++)block(trim,i*.18,.78,1.275,.028,.97,.028,carriage);
    block(trim,0,2.89,1.047,1.16,.102,.184);
    for(const {parent,geo,mat,poses} of batches.values()){
      const mesh=own(new T.InstancedMesh(geo,mat,poses.length));
      poses.forEach((m,i)=>mesh.setMatrixAt(i,m));parent.add(mesh);
    }
    const tire=commercialWheel(T,own),wheels=[];
    for(const side of [-1,1])for(const front of [true,false]){
      const r=front?.751:.636;
      const tyre=make(group,tire.g,tire.mat,side*.617,.05+.484*r,front?.694:-.889,r,r,r);
      tyre.rotation.order='YXZ';tyre.rotation.y=side<0?Math.PI:0;
      wheels.push({tyre,side,front,r});
    }
    group.traverse(m=>{if(m.isMesh)m.userData.transport=true});
    o.animate=dt=>{
      const steer=o===active?o.steer||0:0;
      wheel.rotation.z=T.MathUtils.damp(wheel.rotation.z,-steer*2.1,9,dt);
      for(const {tyre,side,front,r} of wheels){
        if(active===o)tyre.rotation.x+=side*speed*dt/(.484*r);
        if(!front)tyre.rotation.y=(side<0?Math.PI:0)-wheel.rotation.z*.22;
      }
      carriage.position.y=liftHeight;
      paint.color.setHex(0xe8a32a).multiplyScalar(1-o.d.damage*.004);
    };
  }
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
    make(group,pad,shadow,0,.07,0,2.68,4.06,1).rotation.x=-Math.PI/2;
    const button=site('board-'+key,'Drive '+title,d.x,d.z);
    const vehicle={key,title,d,group,button,fork,radius:fork?1.18:1.39};
    if(fork){
      buildLiftTruck(vehicle);
    }else{
      const ship=vehicle.ship=buildShip(key==='pink'?0xff3ad2:0x00f0ff,own);
      ship.rotation.y=Math.PI;
      ship.position.y=.17;
      ship.traverse(part=>{part.userData.transport=true});
      group.add(ship);
    }
    vehicles.push(vehicle);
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
    liftHeight=T.MathUtils.damp(liftHeight,pallet.up?.53:0,7,dt);
    const next=T.MathUtils.clamp(crane.t+dt*(crane.out?.17:-.17),0,1);
    const tx=462+19*T.MathUtils.smoothstep(next,.22,.78),ty=8*T.MathUtils.smoothstep(Math.min(next,1-next),0,.24);
    if(ty>2.8||!([p,...vehicles.map(o=>o.d),pallet].some(o=>Math.abs(o.x-tx)<7.5&&Math.abs(o.z-240)<4))){
      crane.t=next;rail.position.set(tx,0,240);freight.position.y=ty;
      for(const cable of cables){cable.scale.y=18.8-ty;cable.position.y=12.85+ty*.5}
    }
    crate.visible=crane.t>.66&&!crane.taken;cache.disabled=!crate.visible;
    for(const o of vehicles){
      const {group,d,fork,button,ship}=o;
      button.x=d.x;button.z=d.z;group.position.set(d.x,0,d.z);group.rotation.y=d.yaw;
      const dx=camera.position.x-d.x,dz=camera.position.z-d.z;
      group.visible=dx*dx+dz*dz<105*105;
      if(!group.visible)continue;
      if(fork){
        o.animate(dt);
      }else{
        ship.visible=o!==active||!cockpit;
        const thrust=o===active?Math.min(1,Math.abs(speed)/17):0;
        animateRacerExhaust(ship,thrust,thrust>.04);
        const {armor,armorColor}=ship.userData;
        armor.color.copy(armorColor).multiplyScalar(1-d.damage*.004);
      }
    }
    skid.position.set(pallet.x,liftHeight,pallet.z);
    skid.rotation.y=pallet.yaw||0;
  }
  function board(key){
    active=vehicles.find(o=>o.key===key);if(!active)return;
    const d=active.d;
    cockpit=!!active.fork;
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
    pallet.up=!pallet.up;
    if(pallet.up)Object.assign(pallet,{x:d.x+2.35*Math.sin(d.yaw),z:d.z+2.35*Math.cos(d.yaw),yaw:d.yaw});
    if(typeof shiftAudio!=='undefined')shiftAudio.play(pallet.up?'service_elevator_start':'metal_debris',.21);
    return pallet.up?'Pallet raised':'Pallet lowered';
  }
  function drive(dt,held,move,stick){
    const {d,fork,radius}=active;
    const input=move.y+Number(held('KeyW')||held('ArrowUp'))-Number(held('KeyS')||held('ArrowDown'));
    const turn=move.x+Number(held('KeyD')||held('ArrowRight')||deck.held('right'))-Number(held('KeyA')||held('ArrowLeft')||deck.held('left'));
    active.steer=T.MathUtils.clamp(turn,-1,1);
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
      if(fork&&pallet.up)Object.assign(pallet,load,{yaw});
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
    const rear=deck.held('attackRight');
    if(rear)dir.negate();
    if(active.fork||cockpit){
      const yaw=active.d.yaw,offset=active.fork?-.22:.22;
      camera.position.set(p.x+offset*Math.sin(yaw),active.fork?1.82:1.56,p.z+offset*Math.cos(yaw));
      camera.lookAt(v.copy(camera.position).addScaledVector(dir,1).setY(camera.position.y+Math.tan(city.pitch)));
      return;
    }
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
  return {get loaded(){return !!pallet.up},get cockpit(){return cockpit},
    view(){if(active&&!active.fork)cockpit=!cockpit},
    center(){look=0;city.pitch=-.13},draw,clear,canBoard,resume,board,leave,lift,drive,chase,crane,get active(){return active},get speed(){return speed}};
}
