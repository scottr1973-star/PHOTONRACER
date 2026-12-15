// WA-01 surface coordinates and compressed underground distances, in metres.
// Facing vectors point from the junction toward each building's stair.
const steamRoutes=[
  {key:'steamPlant',name:'B1  /  Plant services',level:'B',x:-13,z:2.78,dx:0,dz:1,color:0xffad48},
  {key:'steamEast',name:'Warehouse A',level:'R01',x:261,z:219.65,dx:1,dz:0,color:0x70e0ff},
  {key:'steamWest',name:'Warehouse B',level:'R01',x:79,z:219.65,dx:-1,dz:0,color:0xb9ef76},
  {key:'steamNorth',name:'Repair garage',level:'R01',x:214,z:61.65,dx:0,dz:-1,color:0xff9067}
];
function steamLanding(route,inside){
  const {dx,dz,x,z}=route;
  return inside?[dx*24,dz*24,Math.atan2(-dx,-dz)]:[x,z-2.1,Math.PI];
}
function steamDoors(level,{panel,part,metal,dark,label,site}){
  for(const r of steamRoutes){
    if(level!==r.level)continue;
    const {x,z}=r;
    for(const side of [-1,1])part(x+side*.84,1.32,z,.105,2.64,.15,metal);
    part(x,2.67,z,1.79,.1,.15,dark);
    part(x,.024,z-.16,1.82,.048,.48,metal);
    panel('serviceDoor',x,1.31,z-.081,1.57,Math.PI);
    label('STEAM TUNNELS',x,2.86,z-.11,2.2,Math.PI);
    site(r.key,'Descend to steam tunnels',x,z-.38);
  }
}
function buildSteam({T,scene,own,part,surface,photo,metal,dark,glow,site,panel,label,flags}){
  scene.fog=new T.FogExp2(0x182531,.032);
  for(const l of scene.children){
    if(l.isHemisphereLight)l.intensity=.65;
    if(l.isDirectionalLight)l.intensity=.49;
  }
  const masonry=surface(0xb9af9d,photo('walls/industrial_brick_aged',2,1));
  const concrete=surface(0x929da1,photo('walls/poured_concrete_aged',2,1));
  const floor=surface(0x80909b,photo('floors/concrete_oil_stained',1,2),.19);
  floor.roughness=.32;
  const grate=surface(0xa6acb0,photo('industrial_grates/steel_floor_grate',1,4),.46);
  const iron=surface(0x827973,photo('metals/cast_iron_rough',2,1),.42);
  const supply=surface(0xf5aa88,photo('pipes/pipe_red_paint_worn',1,3),.22);
  const returnLine=surface(0xa0b4bc,photo('metals/galvanized_zinc_spangle',1,3),.46);
  const stripe=surface(0xffc678,photo('machinery/crane_safety_yellow_chipped_v05b04',1,2));
  const warm=glow(0xffd19b),cool=glow(0xc7f2ff);
  const moving=[];
  part(0,-.1,0,5,.2,5,floor);
  part(0,6.1,0,5,.2,5,concrete);
  const junction=new T.PointLight(0xffcca0,31,8);
  junction.position.y=3.38;scene.add(junction);
  // Bake broad pools and the shadows under the pipe racks once per repeated bay.
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=192;
  const g=canvas.getContext('2d');
  const light=g.createRadialGradient(64,96,3,64,96,112);
  light.addColorStop(0,'#ffffff');light.addColorStop(.6,'#b9b9b9');light.addColorStop(1,'#696969');
  g.fillStyle=light;g.fillRect(0,0,128,192);
  const sides=g.createLinearGradient(0,0,128,0);
  for(const [u,c] of [[0,'#000e'],[.22,'#0002'],[.5,'#0000'],[.78,'#0002'],[1,'#000e']])sides.addColorStop(u,c);
  g.fillStyle=sides;g.fillRect(0,0,128,192);
  const lightMap=own(new T.CanvasTexture(canvas));
  const deck=surface(0xb5bbc5,floor.map,.18);deck.aoMap=lightMap;deck.roughness=.34;
  const steam=document.createElement('canvas');steam.width=steam.height=64;
  const ctx=steam.getContext('2d'),blur=ctx.createRadialGradient(32,32,0,32,32,32);
  blur.addColorStop(0,'#e8faff82');blur.addColorStop(1,'#e8faff00');
  ctx.fillStyle=blur;ctx.fillRect(0,0,64,64);
  const vapor=own(new T.CanvasTexture(steam));
  // Alternate elevations keep the perpendicular mains clear of one another.
  const pipes=[[.91,.25,3.06,3.71],[1.82,.18,4.29,4.82],[2.59,.085,5.26,5.65]];
  const redBend=own(supply.clone());
  for(const sx of [-1,1])for(const sz of [-1,1]){
    part(sx*2.4,3,sz*2.4,.2,6,.2,iron,true);
    part(sx*2.21,.18,sz*2.21,.73,.36,.73,iron,true);
  }
  // Shared vertex illumination across the pipe bays avoids 16 point lights.
  supply.vertexColors=true;
  const mainReturn=own(returnLine.clone());mainReturn.vertexColors=true;
  for(const horizontal of [false,true]){
    // Rotate actual UVs with each module. No per-pipe draw calls.
    const turn=horizontal?Math.PI/2:0;
    for(const [y,radius,east,north] of pipes){
      const height=horizontal?east:north;
      const offset=y>2?1.64:1.91;
      const path=new T.Curve();
      path.getPoint=(t,p=new T.Vector3())=>{
        const d=17*t-8.5;
        const f=T.MathUtils.smoothstep(Math.abs(d),2.58,8.22);
        return p.set(horizontal?d:0,height+(y-height)*f,horizontal?0:d);
      };
      const span=own(new T.TubeGeometry(path,48,radius,18,false));
      span.name='Steam crossover';
      for(const sign of [-1,1])part(horizontal?0:offset*sign,0,horizontal?offset*sign:0,1,1,1,sign<0?redBend:returnLine,false,span);
    }
    const barrel=own(new T.CylinderGeometry(.5,.5,1,28).rotateX(Math.PI/2).rotateY(turn));
    const run=own(new T.CylinderGeometry(.5,.5,1,28,8,true));
    run.name='Steam straight';
    const p=run.attributes.position,colors=[];
    for(let i=0;i<p.count;i++){
      const pool=Math.cos(p.getY(i)*Math.PI)**2;
      const bounce=.57+.55*pool+Math.max(0,p.getZ(i))*.17;
      colors.push(bounce,bounce*.96,bounce*.94);
    }
    run.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    run.rotateX(Math.PI/2).rotateY(turn);
    const slab=own(new T.BoxGeometry().rotateY(turn));
    const arch=own(new T.CylinderGeometry(2.5,2.5,6,32,1,true,0,Math.PI).rotateX(Math.PI/2));
    // Cylinder starts at +Z. After tilting, the top half runs from +X to -X.
    arch.rotateZ(Math.PI/2);arch.rotateY(turn);
    concrete.side=T.DoubleSide;
    for(const r of steamRoutes.filter(r=>!!r.dx===horizontal)){
      const {dx,dz}=r,angle=Math.atan2(-dx,-dz);
      const accent=glow(r.color);
      const at=(u,d)=>[dx*d+dz*u,dz*d-dx*u];
      function block(u,y,d,w,h,l,m,solid=false){
        const [x,z]=at(u,d);part(x,y,z,horizontal?l:w,h,horizontal?w:l,m,solid);
      }
      function pipe(u,y,d,w,length,m,geo=barrel){
        const [x,z]=at(u,d);part(x,y,z,horizontal?length:w,w,horizontal?w:length,m,false,geo);
      }
      for(let i=0;i<4;i++){
        const d=5.5+6*i,[x,z]=at(0,d);
        part(x,-.1,z,horizontal?6:5,.2,horizontal?5:6,deck,false,slab);
        if(i===0){
          block(0,6.1,d,5,.2,6,concrete);
          block(0,4.53,8.49,5,3.06,.18,masonry);
          block(0,3.04,8.38,5,.17,.16,iron);
          for(const s of [-1,1]){
            block(s*1.5,5.22,5.55,.08,1.56,.08,metal);
            block(s*1.5,4.44,5.55,1.76,.11,.14,iron);
          }
          block(0,4.71,d,.16,2.6,.16,dark);
          block(0,3.35,d,1.28,.16,.55,iron);
          block(0,3.25,d,1.14,.045,.42,warm);
          for(const s of [-1,1]){
            block(s*2.59,4.22,d,.2,3.56,6,concrete);
            block(s*2.36,3,d,.17,6,.21,iron);
            block(s*2.36,1.53,8.41,.18,3.06,.18,iron);
          }
        }else{
          part(x,1.45,z,1,1,1,concrete,false,arch);
          block(0,3.82,d,.26,.27,.19,iron);
          block(0,3.72,d,1.13,.155,.52,iron);
          block(0,3.63,d,.96,.04,.39,i%2?cool:warm);
        }
        block(0,.008,d,.62,.016,6,grate);
        for(const s of [-1,1]){
          block(s*2.59,1.22,d,.2,2.44,6,masonry,true);
          block(s*2.07,.145,d,.87,.29,6,iron,true);
          block(s*1.26,.013,d,.067,.018,6,stripe);
          if(!i)continue;
          block(s*2.36,1.31,d-2.7,.16,2.62,.15,dark);
          for(const y of [.615,1.6,2.47])block(s*1.98,y,d-2.7,.98,.092,.16,iron);
          for(const [y,radius] of pipes){
            const u=s*(y>2?1.64:1.91);
            const side=horizontal?-dx*s:dz*s;
            pipe(u,y,d,radius*2,6,side>0?mainReturn:supply,run);
            if(i===1||i===3)pipe(u,y,d+(i===1?-2.96:2.85),radius*2+.13,.088,metal);
            pipe(u,y,d-2.68,radius*2+.1,.18,iron);
            for(const offset of [-.14,.14])pipe(u,y,d-2.68+offset,radius*2+.082,.067,metal);
            pipe(u,y,d+1.86,radius*2+.01,.087,stripe);
          }
          block(s*1.55,2.74,d,.08,.055,6,accent);
        }
      }
      const [x,z]=at(0,26.32);
      block(0,2,26.55,5,4,.24,masonry,true);
      panel('serviceDoor',x,1.29,z,1.52,angle);
      label(r.name,x,2.93,z,3.18,angle);
      site(r.key,'Ascend to '+r.name,dx*26,dz*26);
      const [sx,sz]=at(0,2.58);
      block(0,2.49,2.73,4.92,.48,.23,iron);
      block(0,2.23,2.73,4.92,.04,.23,accent);
      label(r.name,sx,2.49,sz,3.5,angle);
      const [bx,bz]=at(0,2.87);
      label('STEAM   /   JUNCTION',bx,2.49,bz,3.5,angle+Math.PI);
      const lamp=new T.PointLight(r.color,21,8);
      lamp.position.set(dx*23.5,2.99,dz*23.5);scene.add(lamp);
      moving.push(()=>{lamp.intensity=flags.power?38:21});
      let t=0;
      const wisps=Array.from({length:5},()=>{
        const sprite=new T.Sprite(own(new T.SpriteMaterial({map:vapor,transparent:true,depthWrite:false})));
        scene.add(sprite);return sprite;
      });
      moving.push(dt=>{
        t+=dt*.41;
        wisps.forEach((m,i)=>{
          const p=(t+i/5)%1,[x,z]=at(-1.65+.63*p,14.82+.18*Math.sin(p*6+i));
          m.position.set(x,1.03+1.73*p,z);m.scale.setScalar(.58+1.66*p);
          m.material.opacity=Math.sin(Math.PI*p)*.39;
        });
      });
    }
  }
  return {moving};
}
