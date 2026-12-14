function bayGuide(zone,f,p){
  let goal;
  if(f.island){
    const d=bayDocks[f.island],b=bayPlan.buildings[f.island-2];
    const key=f.island===2?(!f.checked?'B-B01-L0-R1':!f.fuse?'B-B01-L0-R2':!f.beacon?'B-B01-L0-R1':null):
      f.salvage&&!f.rescued?'B-B02-L0-R1':null;
    const a=zone.aims[key];
    const outside=f.island===2?p.z>b.entrance[1]:p.z<b.entrance[1];
    const rooms=b.interiors[0].rooms;
    const here=rooms.find(({bounds:[x,z,X,Z]})=>p.x>x&&p.x<X&&p.z>z&&p.z<Z);
    const dest=rooms.find(r=>r.id===key);
    const point=([x,z],name)=>({x,z,name});
    if(here&&here!==dest)goal=point(here.door,'Exit '+here.name);
    else if(outside&&a)goal=point(b.entrance,b.name);
    else if(!outside&&!a)goal=point(b.entrance,'Main exit');
    else if(dest&&here!==dest)goal=point(dest.door,dest.name);
    else goal=a||{x:d.x,z:d.z+d.dz*4,name:'Board launch'};
  }else goal=(!f.beacon?bayDocks[2]:!f.salvage?zone.bay.pickup:!f.rescued?bayDocks[3]:bayDocks[f.destination||0]);
  const x=goal.x-p.x,z=goal.z-p.z;
  const dir=['↑','↖','←','↙','↓','↘','→','↗'][((Math.round((Math.atan2(x,z)-city.yaw)*4/Math.PI)%8)+8)%8];
  return {goal,text:dir+'  '+goal.name+'  ·  '+Math.ceil(Math.hypot(x,z))+' m'};
}
function bayChart(zone,f,p){
  const c=document.createElement('canvas');c.width=900;c.height=600;c.style.cssText='width:100%;display:block;margin:6px 0';
  const g=c.getContext('2d');g.scale(.75,.75);g.fillStyle='#0c3545';g.fillRect(0,0,1200,800);
  for(const {kind,bounds:[x,z,X,Z]} of bayPlan.areas){
    if(kind==='water')continue;
    g.fillStyle=kind==='open'?'#577868':'#e4d2a6';g.fillRect(x,z,X-x,Z-z);
  }
  for(const r of bayPlan.roads){
    g.strokeStyle='#80d4da55';g.lineWidth=r.width_m;g.beginPath();
    for(const [x,z] of r.centerline)g.lineTo(x,z);
    g.stroke();
  }
  g.font='600 29px system-ui';g.textAlign='center';
  for(const d of [...bayDocks,...(f.salvage?[]:[zone.bay.pickup])]){
    g.fillStyle='#fff';g.fillText(d.name,d.x,d.z-32);
  }
  const {goal}=bayGuide(zone,f,p);
  g.fillStyle='#ffbb48';g.beginPath();g.arc(goal.x,goal.z,13,0,7);g.fill();
  g.translate(p.x,p.z);g.rotate(-city.yaw);g.fillStyle='#8cffff';g.beginPath();g.moveTo(0,22);g.lineTo(-14,-17);g.lineTo(14,-17);g.fill();
  return c;
}
function bayUse({k,f,state,zone,dialog,say,offer,speak,enter,save,travel,sound}){
  const finish=(key,line)=>{f[key]=true;save();say(line)};
  if(k.startsWith('launch')||k==='dock2'||k==='dock3'){
    const boarding=k.startsWith('launch');
    zone.bay.moor(Number(k.slice(-1)),boarding,enter);
    sound(boarding?'marine_thruster_start':'marine_thruster_stop');save();return;
  }
  if(k==='dock0'||k==='dock1'){
    const east=k==='dock1';
    const choices=[];
    if(f.rescued&&!f.landed)choices.push(['Disembark passenger',()=>{
      state.med++;f.destination=east?1:0;speak('Nina','Thank you. I was afraid nobody would come.');
      finish('landed','Nina is ashore at '+(east?'the city berth':'West Harbor')+'. Relief staff gave you a medical kit.');
    }]);
    if(!east)choices.push(['Return to Industrial park',()=>travel('R01','boat')],['Return to North Quay',()=>travel('W','boat')]);
    dialog(east?'City berth':'West Harbor',east?'Relief handoff open. City streets remain closed.':'Choose your connection.',choices);return;
  }
  switch(k){
    case 'salvage':sound('metal_debris');finish(k,'Inside the crate is a ferry log. A passenger named Nina reached Shelter Island. Check reception.');break;
    case 'B-B01-L0-R1':
      if(f.beacon)say('The channel light is back online.');
      else if(!f.fuse)finish('checked','The signal relay needs a replacement fuse. Check the battery room across the corridor.');
      else offer('A compatible fuse is in your pack.','Restore beacon',()=>{sound('radar_ping');speak('Keeper','The light is back! The channel is open.');finish('beacon','Light restored. Look for the orange crate south of the channel.');});
      break;
    case 'B-B01-L0-R2':
      if(f.fuse)say('The spare has already been collected.');
      else offer('Sealed spare compatible with the beacon relay.','Take fuse',()=>{f.checked=true;finish('fuse','Return to Control across the corridor.')});
      break;
    case 'B-B01-L0-R3':finish('repair kit','Service tools recovered. Use them on the factory floor.');break;
    case 'B-B01-L0-R4':finish('keeperLog','Last log • We lost the ferry in the squall. Look for a floating beacon near 600, 530.');break;
    case 'B-B02-L0-R1':
      if(f.rescued){say(f.landed?'Nina checked in safely.':'Nina is aboard the launch.');break}
      speak('Nina','The ferry left without me. Can you get me back to shore?');
      if(!f.salvage)say('Please find my ferry log. The crate drifted southwest of the channel.');
      else dialog('Nina  /  Shelter Island','Which shore can you take me to?',[0,1].map(i=>[bayDocks[i].name,()=>{
        f.destination=i;finish('rescued','Nina boarded the launch. Take her to '+bayDocks[i].name+'.');
      }]));
      break;
    case 'B-B02-L0-R2':if(f.islandAid)say('Cabinet emptied.');else{state.med++;finish('islandAid','Medical kit collected.')}break;
    case 'B-B02-L0-R3':speak('Harbor','Both shores are accepting passengers.');say('Follow the channel markers to either berth.');break;
    case 'B-B02-L0-R4':finish('islandLog','Supplies signed for at dawn. The last delivery came from Moonskai Labs.');break;
  }
}
