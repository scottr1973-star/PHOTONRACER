// The Last Ordinary Shift. Scene objects live for the lifetime of the factory.
// Resetting the shift only changes their state.
const cascade=(()=>{
  let walkOff=0,phase,elapsed,priority,lamps,beacon,panel,action,heading,brief,guide,lift;
  const sites={};
  let relayFaces=[];
  let scissor;
  const armPose=new THREE.Object3D();
  function setPlatform(y){
    lift.position.y=y;
    // Pins slide along the tracks. Steel links retain their length throughout travel.
    const rise=y-.30, angle=Math.asin(rise/1.34);
    let i=0;
    for(const side of [-1,1])for(const dir of [-1,1]){
      armPose.position.set(-43,.155+rise/2,-46+side*(.54+.043*dir));
      armPose.rotation.z=dir*angle;
      armPose.updateMatrix();scissor.setMatrixAt(i++,armPose.matrix);
    }
    scissor.instanceMatrix.needsUpdate=true;
  }
  const kit={x:-50,z:-56},relay={x:-55,z:-41};
  const locked=()=>['tools','choice','rover'].includes(phase);
  function install(group,part,solid,sign,label,dark,edge,yellow,cool,warm,fixtures,faceMaterial){
    // Shared factory texture cache. Both cabinet faces use the same state pair.
    relayFaces=[];
    const relayArt=['off','on'].map(state=>faceMaterial('images/06_props/controls/motor-'+state+'.png',true));
    const warning=faceMaterial('images/04_signage/warnings/v03_high_voltage.png',true);
    const relayGeo=new THREE.PlaneGeometry(.69,.86);
    lamps=[cool,warm];
    beacon=new THREE.PointLight(0xff4015,0,24,2);
    beacon.position.set(-49,3.8,-51);group.add(beacon);
    for(const [p,name,h] of [[kit,'FIELD KIT',1.12],[relay,'AUX POWER',2.05]]){
      const {x,z}=p;
      solid(name,x,z,.84,1.52);
      if(p===kit){
        factoryView.serviceChest(x,z,yellow);
        for(const side of [-1,1])sign(label(name,'MOONSKAI LABS','#ffca56'),x,.67,z+side*.739,.51,.16,side>0?0:Math.PI);
        continue;
      }
      part(x,.08,z,.84,.16,1.52,dark);
      part(x,h/2+.08,z,.75,h-.12,1.45,yellow);
      part(x,h,z,.82,.09,1.52,edge);
      for(const side of [-1,1]){
        part(x+side*.38,h*.51,z,.055,h*.8,1.28,dark);
        if(p===relay)sign(label(name,'M/L   •   PRODUCTION 01','#ffca56'),x+side*.437,h*.82,z,1.16,.29,side*Math.PI/2);
        for(const dz of [-.66,.66])part(x+side*.38,h/2,z+dz,.07,h,.07,edge,.012);
      }
      for(const side of [-1,1]){
        const angle=side*Math.PI/2;
        const mesh=new THREE.Mesh(relayGeo,relayArt[1]);
        mesh.position.set(x+side*.45,1.11,z);mesh.rotation.y=angle;
        mesh.name='Q1 auxiliary switch station';group.add(mesh);relayFaces.push({mesh,relayArt});
        sign(warning,x+side*.429,.44,z,.41,.19,angle);
        for(const dz of [-.46,.46]){
          part(x+side*.427,.93,z+dz,.035,1.34,.044,edge,.012);
          for(const y of [.44,1.37])part(x+side*.433,y,z+dz,.049,.049,.086,dark,.01);
        }
      }
    }
    // The platform and the technician descend together when the cell is fitted.
    solid('service lift',-43,-46,1.6,1.6);
    part(-43,.08,-46,1.6,.16,1.6,dark);
    for(const dz of [-.69,.69])part(-42.34,1.16,-46+dz,.13,2.32,.13,edge);
    lift=new THREE.Group();lift.name='Q1 / Maintenance platform';group.add(lift);
    scissor=new THREE.InstancedMesh(new THREE.BoxGeometry(1.34,.105,.071),yellow,4);
    scissor.name='Q1 / Lift linkage';
    scissor.boundingSphere=new THREE.Sphere(new THREE.Vector3(-43,.83,-46),1.38);
    group.add(scissor);
    for(const dz of [-.54,.54])part(-43,.155,-46+dz,1.48,.081,.19,edge);
    const cube=new THREE.BoxGeometry();
    function rail(x,y,z,w,h,d,material){
      const mesh=new THREE.Mesh(cube,material);
      mesh.position.set(x,y,z);mesh.scale.set(w,h,d);lift.add(mesh);
    }
    rail(0,-.075,0,1.55,.15,1.55,yellow);
    rail(0,-.009,0,1.47,.026,1.47,dark);
    rail(.52,.87,-.69,.19,.24,.16,dark);
    for(const dz of [-.7,.7]){
      for(const dx of [-.69,.5])rail(dx,.52,dz,.06,1.04,.06,edge);
      for(const y of [.53,1.04])rail(-.09,y,dz,1.28,.06,.06,yellow);
    }
    const marker=new THREE.BoxGeometry(.24,.24,.24);
    const frame=new THREE.EdgesGeometry(marker);
    const gold=new THREE.LineBasicMaterial({color:0xffe7a0,toneMapped:false});
    const shell=new THREE.MeshStandardMaterial({color:0x65431b,metalness:.66,roughness:.25,emissive:0x703207});
    const core=new THREE.MeshBasicMaterial({color:0xffbd49,toneMapped:false});
    const inset=new THREE.BoxGeometry(.112,.112,.112);
    for(const [id,name] of Object.entries({kit:'Take field kit',worker:'Help technician',relay:'Restore power',rover:'Reset rover',ship:'Board ship'})){
      const mesh=new THREE.Mesh(marker,shell);
      mesh.add(new THREE.LineSegments(frame,gold));
      for(const axis of ['x','y','z']){
        const bar=new THREE.Mesh(inset,core);bar.scale[axis]=2.19;mesh.add(bar);
      }
      mesh.rotation.x=.48;mesh.rotation.z=.24;
      mesh.visible=false;group.add(mesh);sites[id]={mesh,name};
    }
    panel=document.createElement('section');
    panel.id='shift';
    panel.innerHTML='<strong></strong><div></div><small></small><button type="button" class="btn"></button>';
    [heading,brief,guide,action]=panel.children;
    action.onclick=use;
    cityActions.append(panel);
  }
  function cue(freq){
    if(!audioCtx||!master||audioCtx.state!=='running')return;
    if(freq===1040||freq<220)return; // Pulse, impacts and crash have dedicated recordings.
    const click=audioCtx.createBuffer(1,Math.ceil(audioCtx.sampleRate*.066),audioCtx.sampleRate);
    const samples=click.getChannelData(0);
    let previous=0;
    for(let i=0;i<samples.length;i++){
      const t=i/audioCtx.sampleRate;
      previous=previous*.63+Math.random()*.74-.37;
      samples[i]=previous*(Math.exp(-t*174)+.45*Math.exp(-Math.abs(t-.026)*275));
    }
    const source=audioCtx.createBufferSource(),gain=audioCtx.createGain();
    source.buffer=click;gain.gain.value=.21;source.connect(gain).connect(master);source.start();
  }
  function show(next,title,line,ids){
    phase=next;
    heading.textContent='CASCADE  /  '+title;brief.textContent=line;
    for(const [id,s] of Object.entries(sites))s.mesh.visible=ids.includes(id);
    action.hidden=true;guide.textContent='';
    if(next!=='shift')cue(next==='tools'?130:740);
  }
  function reset(){
    elapsed=0;priority=null;walkOff=0;
    sites.kit.p=kit;sites.relay.p=relay;
    sites.worker.p=factoryActors.find(a=>a.kind==='human').pos;
    sites.worker.p.set(-43,1.48,-46);lift.position.set(-43,1.48,-46);
    setPlatform(1.48);
    sites.rover.p=factoryActors.find(a=>a.kind==='robot').pos;
    sites.ship.p=player.pos;
    city.walkPos.set(-56,0,-56);city.yaw=Math.PI/2;city.pitch=0;
    citySetWalking(true);cityTell('');
    btnRestart.textContent='Restart Shift';
    show('shift','Q1  •  DAY SHIFT','Dispatch  /  Check the field kit before the line starts.',['kit']);
    update(0);
  }
  function nearest(){
    const p=city.walking?city.walkPos:player.pos;
    let near=null;
    for(const [id,s] of Object.entries(sites)){
      if(!s.mesh.visible)continue;
      const dx=s.p.x-p.x,dz=s.p.z-p.z,d=Math.hypot(dx,dz);
      if(!near||near.d>d)near={id,s,d,dx,dz};
    }
    return near;
  }
  function reachable(n){
    if(!cityReady()||!city.walking||city.mapOpen||!n||phase==='shift')return false;
    const radius=n.id==='ship'?5:n.id==='rover'?3.7:2.85;
    if(n.d>radius)return false;
    // Finish the visibility check at the cabinet face, outside its solid bounds.
    const t=Math.max(0,1-.92/n.d),a=city.walkPos;
    return cityStaticClear(a,{x:a.x+n.dx*t,z:a.z+n.dz*t},.01);
  }
  function use(){
    const n=nearest();if(!reachable(n))return;
    if(n.id==='kit'){
      show('choice','ONE BACKUP CELL','Use it on the technician’s lift or the power cabinet. The other system will stay offline.',['worker','relay']);
    }else if(n.id==='worker'||n.id==='relay'){
      priority=n.id;
      if(priority==='worker')shiftAudio.playAt('hydraulic_retract',lift.position,camera,.58,.81);
      show('rover','PATROL LOCKDOWN',priority==='worker'
        ?'Technician  /  I’m clear. Lights are out. Reset the stalled rover with my badge.'
        :'Lights restored. The lift is stranded. Dispatch  /  Clear the rover fault at the patrol unit.',['rover']);
    }else if(n.id==='rover'){
      show('return','PATROL RESUMED','Dispatch  /  Truck through the main entrance. Visit the Q2 lobby or board your ship.',['ship']);
    }else cityAccessShip();
    update(0);
  }
  function update(dt){
    elapsed+=dt;
    if(phase==='shift'&&elapsed>=3)show('tools','GRID FAILURE','Technician  /  My lift’s stuck. Grab the backup cell from the field kit!',['kit']);
    if(phase==='return'&&!city.walking)show('done','SHIFT COMPLETE',priority==='worker'
      ?'Technician safe  •  Emergency power only. Explore the factory by ship or on foot.'
      :'Power restored  •  Lift awaiting rescue. Explore the factory by ship or on foot.',[]);
    const outage=phase!=='shift'&&priority!=='relay';
    for(const {mesh,relayArt} of relayFaces)mesh.material=relayArt[outage?0:1];
    const pulse=.5+.5*Math.sin(elapsed*4);
    renderer.toneMappingExposure=outage ? .55+.055*pulse : 1.06;
    lamps[0].emissiveIntensity=outage ? .04 : 2.1;
    lamps[1].emissiveIntensity=outage ? .15 : 1.85;
    beacon.intensity=outage?55+140*pulse:0;
    if(priority==='worker'&&lift.position.y>.31)setPlatform(Math.max(.31,lift.position.y-dt*.86));
    if(priority==='worker'&&lift.position.y<=.31){
      const previous=walkOff;
      walkOff=Math.min(3.15,walkOff+dt*1.24);
      if(previous<1.25&&walkOff>=1.25)shift.speak('Luis','Thanks for getting me down. I owe you one. Check the workshop for a repair kit.');
    }
    sites.worker.p.set(-43-walkOff,Math.max(0,lift.position.y-Math.max(0,walkOff-.59)*.68),-46+Math.max(0,walkOff-1.45)*.54);
    for(const s of Object.values(sites))if(s.mesh.visible){
      s.mesh.position.set(s.p.x,2.65+pulse*.18+(s===sites.worker?lift.position.y:0),s.p.z);
      s.mesh.rotation.y=elapsed*1.6;
    }
    const n=nearest();
    action.hidden=!reachable(n);
    if(!n)return;
    if(!action.hidden)cityText(action,(n.id==='ship'?'F':'E')+'  /  '+n.s.name);
    const angle=Math.atan2(n.dx,n.dz)-city.yaw;
    const arrow=['↑','↖','←','↙','↓','↘','→','↗'][((Math.round(angle*4/Math.PI)%8)+8)%8];
    cityText(guide,city.walking?arrow+'  '+n.s.name+'  ·  '+Math.ceil(n.d)+' u':'Stop and exit to interact');
  }
  function drawMap(ctx,X,Z){
    ctx.save();ctx.fillStyle='#ffc452';ctx.strokeStyle='#16110a';ctx.lineWidth=2;
    for(const s of Object.values(sites))if(s.mesh.visible){
      const x=X(s.p.x),y=Z(s.p.z);
      ctx.beginPath();ctx.moveTo(x,y-7);ctx.lineTo(x+6,y);ctx.lineTo(x,y+7);ctx.lineTo(x-6,y);ctx.closePath();ctx.fill();ctx.stroke();
    }
    ctx.restore();
  }
  function restore(data){
    reset();
    priority=data.priority;
    if(data.phase!=='shift'){
      show(data.phase,'DISPATCH',data.line,data.ids);
      if(priority==='worker'){setPlatform(.31);walkOff=3.15}
      update(0);
    }
  }
  function snapshot(){
    return {phase,priority,line:brief.textContent,ids:Object.keys(sites).filter(id=>sites[id].mesh.visible)};
  }
  return {get walkingOff(){return walkOff>0&&walkOff<3.15},install,reset,update,use,locked,drawMap,cue,restore,snapshot};
})();
