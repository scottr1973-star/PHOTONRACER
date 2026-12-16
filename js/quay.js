// Shared animated surface. Reuse the same photo for the crossing ripples.
function harborSurface(T,surface,asset,u,v){
  const map=asset('images/01_materials/harbor-ripples.png',u,v);
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
  const water=surface(0xf4f8ff,map,.15);
  water.roughness=.47;water.envMapIntensity=.32;water.fog=false;
  water.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vMapUv;
      vec3 wave=texture2D(map,p).rgb;
      vec2 crossWave=p*vec2(-1.32,.73)+vec2(0.04*wave.b,.02*wave.g);
      diffuseColor.rgb*=mix(wave,texture2D(map,crossWave).rgb,.32);
    `);
  };
  return water;
}
function harborSky(T,scene,own,asset,glow){
  const map=asset('images/10_environment/skylines/harbor-dusk.png',2,1);
  map.wrapS=T.MirroredRepeatWrapping;map.wrapT=T.ClampToEdgeWrapping;
  const mat=glow(0xffffff,map);mat.side=T.BackSide;mat.fog=false;
  const shell=own(new T.SphereGeometry(610,96,48)),uv=shell.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const angle=(uv.getY(i)-.5)*Math.PI;
    uv.setY(i,.139+Math.min(.58,angle)*.96+Math.max(0,angle-.58)*.305);
  }
  const sky=new T.Mesh(shell,mat);sky.rotation.y=1.27;scene.add(sky);
  scene.userData.daySky=sky;
  return sky;
}
function harborLaunch(T,scene,own,asset,glow){
  const mat=glow(0xffffff,asset('images/06_props/interiors/harbor-pilot.png'));
  mat.side=T.DoubleSide;mat.alphaTest=.42;
  const boat=new T.Group(),plane=own(new T.PlaneGeometry(12,5.84));
  const hull=new T.Mesh(plane,mat);hull.position.y=2.65;boat.add(hull);
  scene.add(boat);return boat;
}
// Waterfront pilot. Yard coordinates and moving props belong to this scene only.
function buildQuay({controls,panel,T,scene,part,asset,own,surface,glow,photo,metal,dark,trim,black,white,tube,face,label,site,actor,flags,solids}){
  scene.background=new T.Color(0xf5cda5);scene.fog=new T.FogExp2(0xf6c199,.013);
  const sun=new T.DirectionalLight(0xffc783,2.1);sun.position.set(-25,14,-18);scene.add(sun);
  const asphalt=surface(0xcac5ba,photo('floors/asphalt_weathered',11,8));
  const yellow=surface(0xffb13d,photo('machinery/crane_safety_yellow_chipped_v05b04'),.28);
  const steel=surface(0x877e70,photo('walls/corrugated_galvanized_wall',4,2));
  const rust=asset('images/01_materials/corrugated_steel_rust.png',2,1);
  const skins=[0xad4927,0x236880,0x497164].map(c=>surface(c,rust));
  const stone=surface(0xaaaaa5,photo('walls/concrete_slab_panels',6,2));
  const ocean=harborSurface(T,surface,asset,20,8);
  const horizon=harborSky(T,scene,own,asset,glow);horizon.rotation.y=-.19;
  const door=glow(0xffffff,asset('images/02_facades/industrial/v03_loading_bay.png'));
  part(0,-.33,0,64,.66,46,asphalt);
  part(0,-1.26,-66,230,.1,90,ocean);
  const windowPanel=surface(0xc0d8e7,asset('images/02_facades/industrial/v03_office_wide.png'));
  const grille=surface(0xbbc1c6,asset('images/02_facades/industrial/v03_industrial_grille.png'));
  const stripes=surface(0xffffff,asset('images/03_decals/warnings/hazard_yellow_black.png'));
  const signs='images/04_signage/moonskai_labs/loading_dock_signage/';
  const shade=document.createElement('canvas');shade.width=shade.height=128;
  const sc=shade.getContext('2d'),g=sc.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#000d');g.addColorStop(.52,'#0009');g.addColorStop(1,'#0000');
  sc.fillStyle=g;sc.fillRect(0,0,128,128);
  const shadow=own(new T.MeshBasicMaterial({map:own(new T.CanvasTexture(shade)),transparent:true,depthWrite:false}));
  const footprint=new T.Mesh(own(new T.PlaneGeometry(5.9,3.7)),shadow);
  footprint.rotation.x=-Math.PI/2;scene.add(footprint);
  const pad=own(new T.PlaneGeometry(1.3,.73));
  for(let x=-18;x<=18;x+=36)for(const z of [-13,-19]){
    for(const y of [1.42,3.1,6.7,10.8])part(x,y,z,.81,.19,.81,dark);
  }
  part(0,3.6,23,64,7.2,1,steel,true);
  face(0,2.75,22.45,8,5.5,door,Math.PI);
  label('01   /   Factory',0,6.2,22.33,7,Math.PI);
  site('inland','Return to factory',0,21.9);
  for(const s of [-1,1]){
    part(s*32,1.8,0,.6,3.6,46,stone,true);
    part(s*4.5,.018,2,.12,.025,39,yellow);
    for(let z=-19;z<20;z+=6)part(s*24,2.1,z,1,4.2,5.98,steel,true);
    for(let z=-18;z<=18;z+=9){
      part(s*21,3.75,z,.28,7.5,.28,dark,true,tube);
      part(s*20.4,7.4,z,1.47,.18,.49,white);
    }
    const x=s*14;
    panel('palletRack',x,0,15.46,3.17,Math.PI);
    part(x,1.45,15.75,3,2.9,.5,dark,true);
    panel('toolChest',s*11.31,0,15.43,1.98,Math.PI);
    const inside=s*6.34,yaw=-s*Math.PI/2;
    const id=glow(0xffffff,asset(signs+'location_marker_bay_0'+(s<0?1:2)+'.png'));
    face(inside,2.43,12,3.36,1.13,id,yaw);
    for(const z of [-2,3,8,15]){
      part(inside,2.72,z,.43,5.53,.32,dark);
      part(inside,.72,z,.47,1.44,.4,yellow);
      part(inside-s*.13,4.73,z,.44,.17,.77,white);
    }
    for(const z of [.5,5.5]){
      face(inside,3.51,z,4.24,1.47,windowPanel,yaw);
      part(inside,2.72,z,.42,.13,4.47,metal);
      face(inside,1.32,z,2.33,1.31,grille,yaw);
    }
    part(inside,.29,6,.39,.58,20,stone);
    face(inside-s*.23,.3,11.55,5.67,.51,stripes,yaw);
    part(x,3.5,6,15,.38,20,steel);
    part(x,2.6,15.8,15,5.2,.4,stone,true);
    for(const q of [-1,1])part(x+q*7.32,2.65,6,.38,5.3,20,steel,true);
    part(x,5.42,6,15.32,.39,20.6,dark);
    part(x,4.52,-4,15,1.61,.33,steel);
    label(s<0?'01  /  Bonded freight':'02  /  Marine stores',x,4.52,-4.21,7,Math.PI);
    for(const q of [-1,1]){
      part(x+q*5.46,1.77,-4,3.56,3.54,.4,steel,true);
      for(const z of [1,7,12])part(x+q*4,1.24,z,4.8,2.48,3,skins[z%3],true);
    }
    for(const z of [-2,5,12])part(x,3.21,z,4,.12,.35,white);
    for(const z of [-11,-17]){
      part(s*25,1.48,z,10,2.96,3.08,skins[z===-11?0:1],true);
      for(let j=-4;j<=4;j++)part(s*25+j,1.48,z+1.57,.086,2.92,.09,dark);
      for(const y of [.12,2.84])part(s*25,y,z+1.61,10,.17,.18,dark);
      label('ML    /    '+(z===-11?'048':'021'),s*25,1.73,z+1.68,4.15);
    }
  }
  // Dockside travelling gantry and edge protection.
  for(const x of [-18,18]){
    for(const z of [-19,-13]){
      part(x,6.5,z,.71,13,.71,yellow,true);
      part(x,.55,z,1.46,1.1,1.4,dark,true);
    }
    part(x,12.66,-16,1.1,1.18,8,yellow);
  }
  for(const z of [-19,-13])part(0,12.91,z,43,1.29,.81,yellow);
  for(let x=-31;x<=31;x+=3.1)part(x,.58,-22,.12,1.16,.12,metal);
  for(const y of [.5,1.08])part(0,y,-22,64,.095,.095,yellow);
  solids.push({minX:-32,maxX:32,minZ:-23,maxZ:-22});
  for(const x of [-7,7])for(const z of [-19,-13])part(x,10.66,z,.056,4.2,.056,black);
  part(0,8.61,-16,14.4,.48,6.31,dark);
  for(const x of [-6,6])part(x,8.32,-16,.75,.25,6.54,yellow);
  const supervisor=actor(1,2.5,14);
  supervisor.userData.route={key:'dispatch',x:2.5,z:14,span:.73};
  site('dispatch','Talk to dock supervisor',2.5,14);
  const sailor=actor(0,12,-18);
  sailor.userData.route={key:'pilot',x:12,z:-18,span:.88};
  site('pilot','Talk to pilot',12,-18);
  site('dispatchBox','Recover freight seal',-14,11.7);
  part(-14,.75,12.65,2,1.5,1.54,yellow,true);
  label('04  /  Priority',-14,1.3,11.84,1.8,Math.PI);
  controls.mount('badge',-14,.78,11.83,.67,Math.PI,()=>flags.seal);
  // Eight bearings from the original forklift archive share one texture.
  const mat=surface(0xffffff,asset('images/06_props/interiors/yard-forklift.png'));mat.alphaTest=.45;
  const geo=own(new T.PlaneGeometry(5.2,5.2)),vehicle=new T.Mesh(geo,mat);
  scene.add(vehicle);
  const uv=geo.attributes.uv,truck={key:'truck',name:'Dispatch forklift',x:-8,z:-8};
  const obstacle={};solids.push(obstacle);
  let progress=flags.delivered?1:0,last=-1,time=0;
  const boat=harborLaunch(T,scene,own,asset,glow);
  for(const person of [supervisor,sailor]){
    const m=new T.Mesh(pad,shadow);m.rotation.x=-Math.PI/2;scene.add(m);person.userData.foot=m;
  }
  const load=new T.Group();scene.add(load);
  for(const [y,w,h,m] of [[.3,1.27,.16,metal],[.94,1.13,1.12,skins[2]],[1.54,1.19,.1,yellow]]){
    const p=new T.Mesh(own(new T.BoxGeometry(w,h,1.22)),m);p.position.y=y;load.add(p);
  }
  function update(dt){
    time+=dt;
    horizon.position.set(city.walkPos.x,1.65,city.walkPos.z);
    boat.position.set(12+Math.sin(time*.14)*.5,-1.15+.09*Math.cos(time*1.5),-30);
    boat.rotation.y=Math.atan2(city.walkPos.x-boat.position.x,city.walkPos.z-boat.position.z)*.67;
    boat.rotation.z=.025*Math.sin(time*.86);ocean.map.offset.x=time*.009;
    const next=flags.sent?Math.min(1,progress+dt*.16):progress;
    if(Math.hypot(city.walkPos.x-(-8+next*16),city.walkPos.z+8)>2.2)progress=next;
    if(progress===1&&!flags.delivered){flags.delivered=true;shift.speak('Dispatch','Cargo delivered. Meet the pilot by the water.');shift.save()}
    truck.x=-8+16*progress;
    Object.assign(obstacle,{minX:truck.x-1.63,maxX:truck.x+(flags.sent?2.5:1.63),minZ:-8.87,maxZ:-7.13});
    footprint.position.set(truck.x,.036,-8);
    for(const p of [supervisor,sailor])p.userData.foot.position.set(p.position.x,.037,p.position.z);
    load.position.set(truck.x+1.85,0,-8);load.visible=!!flags.sent;
    vehicle.position.set(truck.x,1.96,-8);
    vehicle.rotation.y=Math.atan2(city.walkPos.x-truck.x,city.walkPos.z+8);
    const frame=(8+Math.round((vehicle.rotation.y-Math.PI/2)*4/Math.PI))%8;
    if(frame!==last){
      for(let j=0;j<4;j++)uv.setXY(j,(frame%4+j%2)/4,1-(Math.floor(frame/4)+(j<2?0:1))/2);
      uv.needsUpdate=true;last=frame;
    }
  }
  update(0);
  // Interaction point follows the vehicle but stays outside its solid body.
  const control={key:'truck',name:'Dispatch forklift',get x(){return truck.x},z:-6.97};
  return {moving:[update],control};
}
