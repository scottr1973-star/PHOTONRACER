// Bay and islands, WA-01 R02. The launch and pedestrian share world coordinates.
const bayJobs={
  'B-B01-L0-R1':['Beacon controls'],'B-B01-L0-R2':['Battery rack'],
  'B-B01-L0-R3':['Keeper’s tools'],'B-B01-L0-R4':['Station log'],
  'B-B02-L0-R1':['Talk to Nina',1],'B-B02-L0-R2':['Medical supplies'],
  'B-B02-L0-R3':['Call the harbor',0],'B-B02-L0-R4':['Inspect relief stores']
};
const bayDocks=[
  {name:'West harbor',x:160,z:400,dx:-1,dz:0},
  {name:'City berth',x:1040,z:400,dx:1,dz:0},
  {name:'Beacon dock',x:490,z:275,dx:0,dz:-1},
  {name:'Shelter dock',x:790,z:540,dx:0,dz:1}
];
function buildBay({T,scene,part,own,asset,flags:f,solids,aims,actors,site,launch,dome,water,ground,glow,surface,metal,dark,white,tube,quad,concrete,hazard,timber,containers,ice,amber,label}){
  const pi=Math.PI,land=bayPlan.areas.filter(a=>a.kind!=='water');
  const env='images/01_materials/v06_environmental/';
  // Shoreline haze and glancing highlights without a second scene render.
  const bayShader=water.onBeforeCompile;
  water.customProgramCacheKey=()=> 'bay_glare_1';
  water.onBeforeCompile=shader=>{
    bayShader(shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 viewDir=normalize(vViewPosition);
      float haze=1.-smoothstep(.004,.07,abs(dot(normal,viewDir)));
      vec3 horizon=mix(vec3(.16,.15,.19),vec3(.66,.30,.15),wave.r*1.7);
      outgoingLight=mix(outgoingLight,horizon,haze*.68);
      #include <opaque_fragment>
    `);
  };
  const grass=surface(0x949b71,asset(env+'grass/grass_dense_green_appearance.png',19,18));
  const rock=surface(0x9a8d84,asset(env+'rock/granite_cliff_lichen_appearance.png',2,1));
  const sand=surface(0xe6c8ab,asset(env+'terrain/coastal_sand_shells_appearance.png',2,12));
  const oxide=surface(0xba4432,asset('images/01_materials/corrugated_steel_rust.png',3,1));
  const stone=own(new T.DodecahedronGeometry(.5,0));
  const red=glow(0xff522a);
  const shore=[];
  let time=0,speed=0;
  const p=city.walkPos;
  scene.fog=new T.FogExp2(0x786477,.00088);
  dome.scale.setScalar(3);dome.rotation.y=.46;
  ground(600,400,2300,2300,water,-1.04);
  const plants=['conifer_tree_01','conifer_tree_02','leafy_shrub_01','wild_grass_weeds_01'].map(file=>{
    const m=surface(0xc1b494,asset('images/06_props/vegetation/'+file.slice(0,-3)+'/'+file+'.png'));
    m.alphaTest=.52;m.side=T.DoubleSide;return m;
  });
  const cross=own(new T.PlaneGeometry().rotateY(pi/2));
  const blob=document.createElement('canvas');blob.width=blob.height=96;
  const ctx=blob.getContext('2d'),shade=ctx.createRadialGradient(48,48,0,48,48,48);
  shade.addColorStop(0,'#090709dc');shade.addColorStop(1,'#09070900');
  ctx.fillStyle=shade;ctx.fillRect(0,0,96,96);
  const shadow=glow(0xffffff,own(new T.CanvasTexture(blob)));shadow.transparent=true;shadow.depthWrite=false;
  function foot(x,z,w,d){part(x,.062,z,w,d,1,shadow,false,quad,-pi/2)}
  let seed=4731;
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  for(const {id,bounds:[x,z,X,Z]} of land){
    const w=X-x,d=Z-z,u=x+w/2,v=z+d/2,dock=id[0]==='P',island=id==='A03'||id==='A04';
    part(u,-1,v,w,2,d,island?grass:dock?timber:concrete);
    if(dock){
      const vertical=w<d;
      for(let n=1;n<(vertical?d:w);n+=2){
        part(vertical?u:x+n,.012,vertical?z+n:v,vertical?w:.032,.016,vertical?.032:d,dark);
        if(n%8===1)for(const s of [-1,1]){
          const a=vertical?u+s*(w/2-.4):x+n,b=vertical?z+n:v+s*(d/2-.4);
          part(a,0,b,.62,2.6,.62,dark,true,tube);part(a,1.32,b,.65,.15,.65,amber,false,tube);
        }
      }
      continue;
    }
    if(!island){
      for(let i=0;i<11;i++){
        const height=7+random()**2*(x?40:19),a=u+random()*30-15,b=z+11+20*i;
        part(a,height/2,b,34,height,19,containers[i%4],true);
        for(let j=3;j<height;j+=5)part(a,j,b,34.2,.63,18,random()>.6?amber:dark);
      }
      continue;
    }
    const north=id==='A03',path=north?490:800;
    ground(path,north?210:589,7,north?50:18,sand,.019);
    if(!north)ground(795,583,15,6,sand,.025);
    for(let i=0;i<112;i++){
      const side=i%4,t=random(),a=side<2?x+w*t:side===2?x:X,b=side>=2?z+d*t:side===0?z:Z;
      if(Math.abs(a-path)<29&&Math.abs(b-(north?Z:z))<10)continue;
      const size=3+random()*6;
      part(a,-.62,b,size,random()*4+2,size*.8,rock,false,stone,random()*pi);
      shore.push({minX:a-size*.43,maxX:a+size*.43,minZ:b-size*.37,maxZ:b+size*.37});
      const tx=a+(u-a)*(.08+random()*.15),tz=b+(v-b)*(.08+random()*.15);
      const type=i%5<2?i%2:i%2+2,h=type<2?8+random()*17:type===2?2.9:1.35;
      const m=plants[type],width=h*(type<2?.69:1.3);
      for(const plane of [quad,cross])part(tx,h*.463,tz,width,h,width,m,false,plane);
      if(type<2)solids.push({minX:tx-.32,maxX:tx+.32,minZ:tz-.32,maxZ:tz+.32});
      foot(tx,tz,width*1.25,width*.74);
    }
  }
  // Lantern and stepped masonry tower. One light and a rotating translucent beam.
  const tx=459,tz=211;
  for(let i=0;i<7;i++){
    const radius=6.7-i*.48;
    const taper=own(new T.CylinderGeometry(radius-.48,radius,6,32));
    part(tx,3+i*6,tz,1,1,1,i===2||i===5?oxide:concrete,false,taper);
  }
  solids.push({minX:tx-6.5,maxX:tx+6.5,minZ:tz-6.5,maxZ:tz+6.5});foot(tx,tz,24,21);
  for(const [y,w,h,m] of [[42,10,.9,dark],[43,8.2,1,oxide],[47,8,.62,dark],[48,5,1.8,oxide],[50,.34,4,metal]])
    part(tx,y,tz,w,h,w,m,false,tube);
  for(let i=0;i<16;i++){
    const x=Math.cos(i*pi/8),z=Math.sin(i*pi/8);
    part(tx+x*3.3,45,tz+z*3.3,.14,4,.14,dark);
    part(tx+x*4.83,43.2,tz+z*4.83,.09,1.8,.09,metal);
  }
  const rail=own(new T.TorusGeometry(4.83,.09,6,40));
  part(tx,44,tz,1,1,1,metal,false,rail,pi/2);
  const light=glow(0x373b47);part(tx,45,tz,6.5,3.25,6.5,light,false,tube);
  const beam=new T.Mesh(own(new T.ConeGeometry(11,180,16,1,true).translate(0,-90,0).rotateZ(pi/2)),
    own(new T.MeshBasicMaterial({color:0xffedb0,transparent:true,opacity:.095,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})));
  beam.position.set(tx,45,tz);scene.add(beam);
  for(const [i,d] of bayDocks.entries()){
    const x=d.x+d.dx*4,z=d.z+d.dz*4;
    for(const s of [-1,1])part(x+s*8*d.dz,3,z+s*8*d.dx,.24,6,.24,dark,true);
    part(x,5,z,d.dx?.37:16.4,2.3,d.dz?.37:16.4,dark);
    for(const s of [-1,1])label(d.name,x+s*d.dx*.21,5,z+s*d.dz*.21,14,Math.atan2(s*d.dx,s*d.dz));
    if(i>=2)site('launch'+i,'Board launch',x,z);
  }
  for(let x=226;x<=990;x+=84)for(const s of [-1,1]){
    const z=400+s*44;
    part(x,-.74,z,1.8,1.15,1.8,s>0?oxide:dark,false,tube);
    part(x,.54,z,.23,2.1,.23,metal);part(x,1.68,z,.42,.56,.42,s>0?red:ice,false,tube);
  }
  const cargo=new T.Group();scene.add(cargo);
  for(const [y,w,h,m] of [[.15,4,.61,dark],[1,3.1,1.53,hazard],[1.78,3.18,.13,white],[2.4,.18,1.28,metal],[3.14,.5,.35,amber]]){
    const mesh=new T.Mesh(own(new T.BoxGeometry(w,h,w)),m);mesh.position.y=y;cargo.add(mesh);
  }
  const pickup={x:600,z:530,name:'Drifting cargo',key:'salvage'};
  const limits=land.map(({bounds:[minX,minZ,maxX,maxZ]})=>({minX,minZ,maxX,maxZ}));
  const hits=(o,x,z,r)=>x>=o.minX-r&&x<=o.maxX+r&&z>=o.minZ-r&&z<=o.maxZ+r;
  function navigable(x,z){
    return x>6&&z>6&&x<1194&&z<794&&!limits.some(o=>hits(o,x,z,3))&&!shore.some(o=>hits(o,x,z,2));
  }
  function clear(a,b,pad){
    if(!f.island)return navigable(b.x,b.z);
    return limits.some(o=>hits(o,b.x,b.z,0))&&!shore.some(o=>hits(o,b.x,b.z,pad))&&
      !solids.some(o=>segmentHitsObstacle(a,b,o,pad));
  }
  const bay={
    get afloat(){return !f.island},get speed(){return speed},pickup,
    drive(dt,held,stick={x:0,y:0}){
      const turn=Number(held('ArrowLeft')||held('KeyA'))-Number(held('ArrowRight')||held('KeyD'));
      city.yaw+=Math.max(-1,Math.min(1,turn-stick.x))*dt*1.23;
      const throttle=Number(held('KeyW')||held('ArrowUp'))-Number(held('KeyS')||held('ArrowDown'));
      const power=Math.max(-1,Math.min(1,throttle+stick.y));
      const target=power<0?power*9:power*(held('ShiftLeft')||held('ShiftRight')?34:21);
      speed+=(target-speed)*(1-Math.exp(-dt*(power?1.55:3.7)));
      const n=Math.max(1,Math.ceil(Math.abs(speed*dt)));
      for(let i=0;i<n;i++){
        const x=p.x+Math.sin(city.yaw)*speed*dt/n,z=p.z+Math.cos(city.yaw)*speed*dt/n;
        if(!navigable(x,z)){speed=0;break}
        p.set(x,0,z);
      }
    },
    near(){
      if(!f.salvage&&Math.hypot(p.x-pickup.x,p.z-pickup.z)<15)return pickup;
      const i=bayDocks.findIndex(d=>Math.hypot(p.x-d.x,p.z-d.z)<24);
      return i<0?null:{...bayDocks[i],key:'dock'+i};
    },
    moor(i,boarding,enter){
      const d=bayDocks[i],offset=boarding?-12:8;
      f.island=boarding?0:i;speed=0;
      enter(d.x+d.dx*offset,d.z+d.dz*offset,Math.atan2(d.dx,d.dz)+(boarding?pi:0));
    }
  };
  function update(dt){
    time+=dt;
    water.map.offset.x+=dt*.013;water.map.offset.y+=dt*.004;
    scene.fog.density=f.day>=18&&f.day<=f.fogThrough?.0036:.00088;
    dome.position.copy(camera.position);
    pickup.x=600+Math.sin(time*.063)*28;pickup.z=530+Math.cos(time*.09)*10;
    cargo.visible=!f.salvage;cargo.position.set(pickup.x,-1+.13*Math.sin(time*1.6),pickup.z);cargo.rotation.z=Math.cos(time)*.062;
    launch.visible=!!f.island;
    if(f.island){
      const d=bayDocks[f.island];launch.position.set(d.x,-1+.08*Math.cos(time),d.z-d.dz*6);
      launch.rotation.y=d.dz>0?0:pi;
    }else camera.position.y+=.074*Math.sin(time*1.67)+.04*Math.sin(time*3);
    beam.visible=!!f.beacon;beam.rotation.y=time*.86;
    light.color.setHex(f.beacon?0xffedaa:0x373b47);
    for(const [key,m] of Object.entries(actors))m.visible=p.distanceTo(m.position)<70&&!(key==='B-B02-L0-R1'&&f.rescued);
  }
  return {bay,clear,aims,moving:[update]};
}
