// Shared floor kit. Only the active annex is resident. The original factory stays parked.
const wingKit=(()=>{
  const titles={A:'00  •  Public lobby',G:'01  •  Visitor services',L:'02  •  Research',B:'B1  •  Plant services'};
  const rooms={
    G:['Reception','Security','Records / HR','Administration','Conference','Staff lounge'],
    L:['Materials','Prototypes','Electronics','Engineering','Research office','Communications'],
    B:['Thermal plant','UPS control','Pump room','Mechanical','Ventilation','Emergency stores']
  };
  const atlas='images/07_character_references/shift-staff.png';
  function person(parent,col,x,z,texture){
    const t=texture||new THREE.TextureLoader().load(atlas);
    t.colorSpace=THREE.SRGBColorSpace;
    const g=new THREE.PlaneGeometry(.71,1.88,12,28),uv=g.attributes.uv;
    g.translate(0,.91,0);
    for(let i=0;i<uv.count;i++)uv.setX(i,(uv.getX(i)+col)/4);
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,alphaTest:.48,toneMapped:false}));
    m.position.set(x,0,z);parent.add(m);
    const pos=g.attributes.position,base=pos.array.slice();
    m.userData.animate=(eye,time,walking=false,talking=false)=>{
      m.rotation.y=Math.atan2(eye.x-m.position.x,eye.z-m.position.z);
      const swing=Math.sin(time*7.2);
      const gesture=talking?Math.sin(time*6.8):0;
      const flinch=m.userData.flinch||0;
      for(let i=0;i<pos.count;i++){
        const x=base[i*3],y=base[i*3+1],side=Math.sign(x);
        const leg=Math.max(0,.84-y),arm=Math.abs(x)>.215&&y>.72&&y<1.45;
        const hand=arm&&talking?.09*Math.sin(time*5)*(1.45-y):0;
        const stride=walking?side*swing:0;
        const lift=leg*.13*Math.max(0,stride);
        const reach=arm?Math.max(0,1.45-y):0;
        pos.setXYZ(i,x+side*hand+leg*stride*.067+gesture*.017*Math.max(y-1,0)+flinch*y*.07,
          y+(walking?lift+.016*Math.abs(swing):.003*y*Math.sin(time*2))+hand+gesture*.02*Math.max(0,y-1.39),
          stride*(leg*.28-reach*.19));
      }
      pos.needsUpdate=true;
    };
    return m;
  }
  function build(id,state,flags={}){
    const T=THREE, scene=new T.Scene(), solids=[],sites=[],people=[],pending=[],owned=new Set(),textures=new Map();
    const basement=id==='B', lab=id==='L',accent=basement?0xffaf44:lab?0x47dbea:0x97dac8;
    const own=obj=>(owned.add(obj),obj);
    const loader=new T.TextureLoader();
    function asset(path,u=1,v=1){
      const key=[path,u,v].join('|');
      if(!textures.has(key)){
        const t=own(new T.Texture());
        t.userData.glass=/glass|window|office_warm|office_wide/i.test(path);
        pending.push(loader.loadAsync(path).then(src=>{
          t.image=src.image;t.needsUpdate=true;src.dispose();
        }));
        t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(u,v);
        t.anisotropy=4;textures.set(key,t);
      }
      return textures.get(key);
    }
    const surface=(color,map,metalness=.08)=>own(new T.MeshStandardMaterial({color,map:map||null,metalness,roughness:.54}));
    const glow=(color,map)=>own(new T.MeshBasicMaterial({color,map:map||null,toneMapped:false}));
    const photo=(path,u,v)=>asset('images/01_materials/v05_photoreal/'+path+'_diffuse_candidate.png',u,v);
    const cube=own(new T.BoxGeometry()),quad=own(new T.PlaneGeometry()),tube=own(new T.CylinderGeometry(.5,.5,1,16));
    const office=id==="G"?officeKit({T,scene,asset,own,surface,part,solids,face,tube}):null;
    const wall=office?.wall||surface(basement?0x958e81:0xe4eeee,photo('walls/'+(basement?'concrete_block_wall':'brushed_steel_panel_clean'),3,1));
    const metal=surface(0xb8c2c8,photo('walls/brushed_steel_panel_clean'),.42);
    const dark=surface(0x253445,metal.map,.26),trim=surface(basement?0x976034:lab?0x38698c:0x286362,photo('walls/brushed_steel_panel_aged',2,1),.28),black=surface(0x111921);
    const floor=office?.carpet||surface(0xb9c3cc,photo('floors/'+(basement?'concrete_oil_stained':lab?'epoxy_speckled':'concrete_clean'),8,6));
    const ceiling=office?surface(0xdedbd2):surface(0x8a9399,photo('ceilings/painted_ceiling_panels',8,6));
    const neon=glow(accent),white=glow(0xfff9e7);

    const batches=new Map(),unit=new T.Object3D();
    function part(x,y,z,w,h,d,mat,solid=false,geo=cube,rx=0){
      unit.position.set(x,y,z);unit.scale.set(w,h,d);unit.rotation.set(rx,0,0);unit.updateMatrix();
      if(!batches.has(mat))batches.set(mat,new Map());
      const batch=batches.get(mat);
      if(!batch.has(geo))batch.set(geo,[]);
      batch.get(geo).push(unit.matrix.clone());
      if(solid)solids.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
    }
    function face(x,y,z,w,h,mat,angle=0){
      const m=new T.Mesh(quad,mat);m.position.set(x,y,z);m.scale.set(w,h,1);m.rotation.y=angle;scene.add(m);
    }
    function label(text,x,y,z,w,angle=0){
      const c=document.createElement('canvas');c.width=768;c.height=104;
      const g=c.getContext('2d');g.fillStyle='#11202c';g.fillRect(0,0,768,104);
      g.fillStyle='#'+accent.toString(16).padStart(6,'0');g.fillRect(0,0,12,104);
      g.font='bold 53px system-ui';g.textAlign='center';g.fillText(text.toUpperCase(),384,72,725);
      const t=own(new T.CanvasTexture(c));t.colorSpace=T.SRGBColorSpace;
      face(x,y,z,w,w*.135,glow(0xffffff,t),angle);
    }
    const staff=asset(atlas);
    const fixtures=createFixtureLibrary(T,scene,(file)=>asset('images/06_props/interiors/'+file+'.png'));
    function panel(...args){
      const m=fixtures.panel(...args);own(m.geometry);own(m.material);
      if(id==='R01'||id==='R02'){
        // Batch identical sheet crops, including their cardinal orientation.
        m.updateMatrix();scene.remove(m);
        if(!batches.has(m.material))batches.set(m.material,new Map());
        const group=batches.get(m.material);
        if(!group.has(m.geometry))group.set(m.geometry,[]);
        group.get(m.geometry).push(m.matrix.clone());
      }
    }
    function actor(col,x,z){
      const m=person(scene,col,x,z,staff);own(m.geometry);own(m.material);people.push(m);return m;
    }
    const site=(key,name,x,z)=>sites.push({key,name,x,z});
    scene.environment=vehicleReflectionTarget.texture;
    scene.background=new T.Color(0x192635);scene.fog=new T.FogExp2(0x273a46,.023);
    scene.add(new T.HemisphereLight(0xf8fcff,0x8e989e,office?1.36:basement?1.25:1.85));
    const sun=new T.DirectionalLight(0xfff5dd,office?.76:1.45);sun.position.set(-4,7,3);scene.add(sun);
    let decor;
    if(id==='WC'){
      wall.map=asset('images/01_materials/v05_photoreal/walls/ceramic_utility_wall_tiles_basecolor.png',3,1);
      floor.map=photo('floors/epoxy_speckled',4,4);
      const glazed=surface(0xb1c5c2,asset('images/01_materials/v10_pbr/emerald_glazed_tile/emerald_glazed_tile_basecolor.png',4,1));
      for(const s of [-1,1]){
        part(s*4.39,.69,0,.07,1.38,10,glazed);
        part(0,.69,s*4.89,9,1.38,.07,glazed);
      }
      part(0,-.1,0,9,.2,10,floor);part(0,3.55,0,9,.15,10,ceiling);
      for(const s of [-1,1]){
        part(s*4.5,1.75,0,.16,3.5,10,wall,true);
        part(0,1.75,s*5,9,3.5,.16,wall,true);
        part(s*1.47,3.39,0,.55,.08,6,white);
      }
      const wash=fixtures.washstation(-4.39,0,1.17,3.68,.7);
      own(wash.geometry);own(wash.material);
      solids.push({minX:-4.45,maxX:-3.62,minZ:-.68,maxZ:3.02});
      panel('window',-4.37,1.97,1.17,3.44,Math.PI/2);
      for(const x of [-2,0,2]){
        const unit=fixtures.toilet(x,0,-4.23,false);
        own(unit.geometry);own(unit.material);
        solids.push({minX:x-.32,maxX:x+.32,minZ:-4.9,maxZ:-3.73});
        part(x+1,1.15,-3.63,.1,2.2,2.47,trim,true);
      }
      part(-3,1.15,-3.63,.1,2.2,2.47,trim,true);
      panel('door',0,1.25,4.82,1.38,Math.PI);
      label('Lobby',0,2.82,4.81,2,Math.PI);site('foyer','Return to lobby',0,4.68);
      decor={moving:[()=>scene.userData.updateFixtureViews(camera)]};
    }else if(id==='A'){
      decor=buildLobby({T,scene,part,asset,own,surface,glow,photo,metal,dark,white,black,tube,face,label,site,actor,flags,panel,floor,quad});
    }else if(id==='R01'||id==='R02'){
      decor=buildPort({id,panel,T,scene,part,asset,own,surface,glow,photo,metal,dark,black,white,tube,face,label,site,actor,flags,solids,quad});
    }else if(id==='W'){
      decor=buildQuay({panel,T,scene,part,asset,own,surface,glow,photo,metal,dark,trim,black,white,tube,face,label,site,actor,flags,solids});
      sites.push(decor.control);
    }else{
    part(0,-.09,0,32,.18,24,floor);part(0,4.1,0,32,.2,24,ceiling);
    for(const s of [-1,1]){
      part(s*16,2,0,.22,4,24,wall,true);part(0,2,s*12,32,4,.22,wall,true);
      part(0,.01,s*2.55,31,.015,.08,trim);
      for(const x of [-5,5])part(x,2,s*7.5,.18,4,9,wall,true);
      for(const x of [-13.75,-5,5,13.75]){
        const w=Math.abs(x)>10?4.5:7;
        part(x,2,s*3,w,4,.22,wall,true);part(x,.16,s*2.85,w,.32,.12,office?.wood||metal);
        part(x,1.12,s*2.86,w,.17,.09,trim);
      }
      const freight=s<0,a=-s*Math.PI/2;
      panel('elevator',s*15.63,1.62,2.25,1.04,a);
      for(const side of [-1,1]){
        part(s*15.83,1.42,side*.71,.1,2.84,1.39,freight?dark:metal);
        part(s*15.69,1.46,side*1.5,.24,2.92,.14,freight?trim:dark);
        part(s*15.54,1.5,side*1.5,.04,2.25,.045,neon);
      }
      label(freight?'F  /  Freight':'P  /  Passenger',s*15.63,3.17,0,3,a);
      site(freight?'F':'P',freight?'Freight lift':'Passenger lift',s*15.4,0);
    }
    const corporate=glow(0xffffff,asset('images/04_signage/moonskai_labs/corporate_signage/branded_industrial_complex_clean.png'));
    decor=equipRooms({office,T,id,scene,part,asset,own,surface,glow,photo,metal,dark,trim,black,white,neon,tube,face,label,panel,corporate,site,actor,flags});
    for(let i=0;i<6;i++){
      const s=i<3?-1:1,x=(i%3-1)*10,a=s<0?0:Math.PI;
      part(x,3.42,s*3,3,1.16,.23,dark);
      label(rooms[id][i],x,3.37,s*2.86,3.35,a);
      for(const side of [-1,1]){
        part(x+side*1.51,1.42,s*3,.12,2.84,.33,office?.wood||metal);
        part(x+side*1.51,2.54,s*2.81,.07,.52,.06,neon);
      }
      for(const z of (office&&i===4?[]:[0,6,10])){
        if(z===0&&s>0)continue;
        part(x,3.9,s*z,4,.18,.69,dark);part(x,3.79,s*z,3.8,.05,.55,white);
      }
      decor.room(i,x,s,a,rooms[id][i]);
      if(id==='G'&&i===2)panel('server',x+3.81,0,s*10.97,1.07,a);
      if(id==='L'&&i===1)panel('robot',x,.04,s*9.8,2.28,a);
      if(id==='L'&&i===5)for(const dx of [-3,3])panel('server',x+dx,.02,s*4.74,1.33,a);
    }
    if(office){
      decor.moving.push(office.update);office.update();
      panel('doubleDoor',-13,1.23,2.8,2.78,Math.PI);
      label('Lobby  /  Staff corridor',-13,2.74,2.79,2.38,Math.PI);
      site('back','Return to lobby',-13,2.49);
      panel('doubleDoor',-15.82,1.3,-7,2.94,Math.PI/2);
      label('Public lobby  /  00',-15.76,2.88,-7,2.85,Math.PI/2);
      site('street','Main entrance',-15.5,-7);
    }
    }
    for(const [mat,groups] of batches)for(const [geo,poses] of groups){
      const m=new T.InstancedMesh(geo,mat,poses.length);poses.forEach((p,i)=>m.setMatrixAt(i,p));scene.add(own(m));
    }
    // One floor contact map for all of the static furniture.
    const ao=document.createElement('canvas');ao.width=1024;ao.height=768;
    const ctx=ao.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1024,768);
    ctx.translate(512,384);
    if(id==='WC')ctx.scale(1024/9,768/10);
    else ctx.scale(32,32);
    for(const o of solids){
      if(o.softFootprint)continue;
      ctx.shadowColor='#0009';ctx.shadowBlur=22;ctx.fillStyle='#292929';
      ctx.fillRect(o.minX,o.minZ,o.maxX-o.minX,o.maxZ-o.minZ);
    }
    floor.aoMap=own(new T.CanvasTexture(ao));floor.aoMapIntensity=1.12;
    const enemy=!basement&&!lab?null:actor(3,state.side*5,0);
    return {scene,sites,people,solids,enemy,bay:decor.bay,clear:decor.clear,aims:decor.aims,moving:decor.moving,ready:Promise.all(pending),dispose(){owned.forEach(o=>o.dispose());scene.clear()}};
  }
  return {build,person,titles,rooms};
})();
