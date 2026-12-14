// The same entrance hall is rebuilt from the saved shift on each visit.
function buildLobby({T,scene,part,asset,own,surface,glow,photo,metal,dark,white,black,tube,face,label,site,actor,flags,panel,floor,quad}){
  const breach=flags.breach,pi=Math.PI;
  const gold=glow(0xffda98),ice=glow(0x97fcf2),red=glow(0xff5534);
  const paint=asset('images/01_materials/office-surfaces.png',.486,.486);
  paint.offset.set(.007,.007);
  const plaster=surface(0xefe3d6,paint);
  const oakMap=asset('images/01_materials/office-surfaces.png',.49,.49);
  oakMap.offset.set(.005,.505);
  const oak=surface(0xb17f56,oakMap),bronze=surface(0x986e44,null,.55);
  const slats=asset('images/01_materials/office-surfaces.png',.489,.489);
  slats.offset.set(.505,.005);
  const rib=surface(0xbe916a,slats);
  const glass=glow(0xb2cfd6,asset('images/02_facades/storefronts/v03_glass_lobby.png'));
  const emblem=glow(0xffffff,asset('images/07_decals/moonskai_labs/corporate_emblems/official_emblem_octagonal_alpha.png'));
  emblem.alphaTest=.45;
  floor.map=photo('floors/concrete_clean_fine_aggregate_v05b04',5,4);floor.roughness=.24;floor.metalness=.18;floor.color.setHex(0xd1c7b9);
  scene.fog=new T.FogExp2(0xb5c1c6,.009);
  part(0,-.1,0,32,.2,24,floor);part(0,6.6,0,32,.22,24,plaster);
  for(let x=-14;x<=14;x+=2)part(x,.003,0,.012,.005,24,bronze);
  for(let z=-10;z<=10;z+=2)part(0,.003,z,32,.005,.012,bronze);
  for(const s of [-1,1]){
    part(s*16,3.25,0,.28,6.5,24,plaster,true);
    part(0,3.25,s*12,32,6.5,.24,plaster,true);
    for(const x of [2.6,9,14]){
      part(s*x,6.35,0,.7,.28,24,oak);
      part(s*x,6.19,0,.1,.065,23.6,gold);
    }
    for(const z of [-9,-3,3,9]){
      part(s*15.7,3.1,z,.35,6.2,1.62,rib);
      part(s*15.49,3,z,.08,5.6,.066,gold);
    }
    for(const z of [-7,6]){
      part(s*10.6,3.22,z,.9,6.44,.9,rib,true);
      part(s*10.6,.23,z,1,.46,1,bronze);
      part(s*10.6,5.98,z,1.08,.12,1.08,gold);
    }
    // A freestanding, solid desk with a photographic fascia and real worktop.
    const x=s*5.85;
    part(x,.49,-3.45,3.94,.98,1.03,oak,true);
    part(x,1.02,-3.45,4.12,.095,1.08,plaster);
    part(x,.14,-2.91,4,.045,.06,gold);
    panel('reception',x-.91,.01,-2.86,2.16);
    panel('reception',x+1.15,.01,-2.86,2.03);
    part(x,2.14,-6.14,5.5,4.28,.45,rib,true);
    part(x,4.1,-5.88,5.53,.075,.08,gold);
    label(s<0?'Reception  /  Check in':'Security  /  Assistance',x,3.6,-5.86,4.9);
    const k=s<0?'welcome':'watch';
    const npc=actor(s<0?1:4,x,-4.54);
    npc.userData.stress=breach?(s<0?1:.55):0;
    npc.userData.route={key:k,x,z:-4.54,span:.48};
    site(k,s<0?'Register at reception':'Speak to Security',x,-2.73);
    panel('trees',s*8.98,.02,-2.92,1.85);
    part(s*8.98,.18,-3.04,1.45,.36,.46,dark,true);
    const seatX=breach&&s===1?4.3:6.25,seatZ=breach&&s===1?3.7:5.65;
    part(seatX*s,.32,seatZ,2.05,.64,.69,oak,true);
    panel('sofa',seatX*s,.01,seatZ-.37,2.19,pi);
    panel('sofa',seatX*s,.01,seatZ+.37,2.19);
    for(const z of [-1.4,7.3]){
      const lamp=new T.PointLight(s<0?0xffc994:0xb4e7ff,39,11);
      lamp.position.set(s*5.9,4.6,z);scene.add(lamp);
    }
    face(s*8.82,2.28,-11.83,13.86,4.56,glass);
    for(let i=2;i<=15;i+=2)part(s*i,2.28,-11.71,.115,4.56,.17,dark);
    part(s*1.95,2.29,-11.48,.24,4.58,.41,breach?red:metal);
    panel('trees',s*11.8,.01,-10.92,2.8);
    part(s*11.8,.3,-11,2.18,.6,.54,dark,true);
  }
  part(0,5.5,-11.61,31.8,1.96,.45,dark);
  part(0,4.49,-11.32,31.8,.075,.13,breach?red:ice);
  face(0,5.52,-11.31,1.82,1.82,emblem);
  label('Moonskai Labs',-5.3,5.5,-11.32,7.8);
  label('Public entrance',5.3,5.5,-11.32,7.8);
  face(-5.85,2.59,-5.87,1.39,1.39,emblem);
  for(const x of [4.85,6.85]){
    part(x,2.29,-5.84,1.93,1.3,.12,black);
    face(x,2.29,-5.75,1.82,1.17,x<6?glass:glow(0x95ccd8,asset('images/02_facades/industrial/v03_office_wide.png')));
  }
  for(const [x,key,name] of [[-11,'P','Public lift'],[-5,'admin','Administration'],[0,'production','Factory corridor'],[6,'wash','Restrooms'],[12,'exit','Emergency exit']]){
    panel('doubleDoor',x,1.35,11.78,3.1,pi);
    label(name,x,3.09,11.71,3.85,pi);site(key,name,x,11.44);
    if(key==='exit'||key==='wash'||key==='P')panel(key==='wash'?'restroom':key==='P'?'elevator':'exit',x,3.88,11.72,1.45,pi);
  }
  for(const [s,k,title] of [[1,'aidCase','First aid'],[-1,'demo','Autonomous systems']]){
    const a=-s*pi/2;
    part(15.35*s,1.4,0,.85,2.8,3.76,dark,true);
    label(title,14.87*s,3.2,0,4,a);
    panel(s===1?'firstAid':'robot',s*14.86,s===1?1.74:0,0,2.28,a);
    site(k,title,s*14.7,0);
  }
  const moving=[];
  if(!breach){
    face(0,2.2,-11.74,3.93,4.42,glass);
    for(const x of [-.18,.18])part(x,1.42,-11.52,.065,1.05,.08,metal);
    site('entry','Visitor entrance',0,-11.25);
  }else{
    const truck=glow(0xffffff,asset('images/06_props/interiors/delivery-damage.png'));
    truck.alphaTest=.45;
    part(0,1.94,-10.18,2.73,3.23,3.32,dark,true);
    face(0,1.89,-8.47,3.79,3.79,truck);
    for(const s of [-1,1]){
      part(s*1.12,.5,-9.43,.54,1,1.58,black);
      const rail=new T.Mesh(own(new T.BoxGeometry(.14,.12,4.11)),metal);
      rail.position.set(s*2.28,.08,-9.22);rail.rotation.y=s*.27;scene.add(rail);
    }
    const shards=own(new T.CircleGeometry(.5,3));
    const fragments=own(new T.MeshStandardMaterial({color:0xa2c4d1,metalness:.61,roughness:.17,transparent:true,opacity:.64}));
    for(let i=0;i<145;i++){
      const t=i*2.39996,d=.47+4*(i%23)/23;
      const w=.032+.18*(i%7)/7;
      part(Math.sin(t)*d,.016+i%5*.004,-8.54+Math.abs(Math.cos(t))*d,w,w*.66,1,i%7?fragments:metal,false,shards,-pi/2);
    }
    const alert=new T.PointLight(0xff491e,35,9);alert.position.set(1.98,2.7,-7.45);scene.add(alert);
    let t=0;moving.push(dt=>{t+=dt;alert.intensity=34+22*Math.sin(t*3)});
    site('entry','Inspect damaged truck',0,-8.32);
    const injured=actor(2,2.32,-5.54);
    injured.userData.injured=true;injured.userData.stress=1;
    injured.userData.key='injured';
    moving.push(dt=>{
      if(!flags.aided)return;
      injured.userData.relief=.58;injured.userData.injured=false;injured.userData.stress=.38;
      injured.userData.evacuating=true;
      injured.rotation.z=0;
      injured.position.x=Math.min(7.8,injured.position.x+dt*(.94+.28*Math.sin(t*5)));
      injured.position.z=-5.54;
      injured.visible=injured.position.x<7.8;
    });
    if(flags.aided)injured.position.x=10;
    site('injured','Check on employee',2.32,-5.54);
  }
  return {moving};
}
