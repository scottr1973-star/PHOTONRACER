// The journal, world markers and map share a single active objective.
const portJobs=[
  [['I-B02-L0-R4','Meet freight dispatch','A relief shipment disappeared. Check its manifest at Port Administration.'],
   ['I-B05-L0-R2','Read shipping manifest','Container 182 was moved into the southern stacks. Look for the seal.'],
   ['A02','Check the seal','The seal matches. Return the routing slip to the dispatcher.'],
   ['I-B02-L0-R4','Return the routing slip','The shipment is back on the relief route. Medical kit received.']],
  [['I-B06-L0-R1','Meet harbor dispatch','We need supplies from Marine Supply before the jetty can reopen.'],
   ['I-B07-L0-R2','Collect supplies','Take the safety supplies to the pilot on the passenger jetty.'],
   ['P02','Deliver supplies','The passenger jetty is ready. Board the launch for North Quay at the east end of this pier.']],
  [['I-B08-L0-R2','Meet the medic','A driver never checked in. Look for the log in trailer parking.'],
   ['A03','Read driver log','The driver went to Bulk Storage in Warehouse B.'],
   ['I-B03-L0-R2','Find the driver','I can make it to the station with your directions. Meet me at Treatment.'],
   ['I-B08-L0-R2','Confirm safe arrival','The driver checked in. Take this spare medical kit.']]
];
function portTask(f){
  for(let i=0;i<portJobs.length;i++){
    const n=(i+(f.portJob||0))%portJobs.length;
    const id=portPlan.missions[n].id,step=f[id]||0;
    if(step<portJobs[n].length)return {id,n,step,entry:portJobs[n][step]};
  }
  return null;
}
// Rebuild the distance field only when the destination changes. A half-metre grid
// resolves even the narrow office doors. Use actual collision for sight lines.
function portRoute(zone,p,target){
  const w=1121,size=w*961,index=(x,z)=>Math.round(z*2)*w+Math.round(x*2);
  if(!zone.navigation){
    const base=new Int8Array(size);
    for(const o of zone.solids){
      const x=Math.max(0,Math.ceil(o.minX*2-.71)),X=Math.floor(o.maxX*2+.71);
      for(let z=Math.max(0,Math.ceil(o.minZ*2-.71));z<=o.maxZ*2+.71;z++)
        base.fill(-1,z*w+x,z*w+X+1);
    }
    zone.navigation={base,field:new Int8Array(size),queue:new Int32Array(size)};
  }
  const nav=zone.navigation,{base,field,queue}=nav,goal=index(target.x,target.z);
  if(nav.goal!==goal){
    nav.goal=goal;nav.start=null;field.set(base);
    let tail=0;
    function add(i,from){
      if(field[i]===0){field[i]=from;queue[tail++]=i}
    }
    for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)add(goal+x+z*w,-2);
    for(let i=0;i<tail;i++){
      const k=queue[i];add(k-w,1);add(k+w,2);add(k+1,3);add(k-1,4);
    }
  }
  const start=index(p.x,p.z);
  if(start!==nav.start){
    nav.start=start;nav.path=[];
    let k=start;
    if(field[k]<=0){
      for(const d of [1,-1,w,-w,w+1,w-1,1-w,-1-w]){
        if(field[k+d]>0&&zone.clear(p,{x:(k+d)%w/2,z:Math.floor((k+d)/w)/2},.35)){k+=d;break}
      }
    }
    const step=[0,w,-w,-1,1];
    while(field[k]>0){
      k+=step[field[k]];nav.path.push({x:k%w/2,z:Math.floor(k/w)/2});
    }
  }
  return nav.path;
}
function portObjective(zone,f,p){
  const task=portTask(f),target=task?zone.aims[task.entry[0]]:{x:120,z:478};
  const within=(b,q)=>q.x>b[0]&&q.x<b[2]&&q.z>b[1]&&q.z<b[3];
  let waypoint=target;
  const here=portPlan.buildings.find(b=>within(b.bounds,p));
  const dest=portPlan.buildings.find(b=>within(b.bounds,target));
  if(here){
    const floor=here.interiors[0],room=floor.rooms.find(r=>within(r.bounds,p));
    const to=floor.rooms.find(r=>within(r.bounds,target));
    const door=room!==to?room||to:null;
    if(door){
      const [x,z]=door.door,[u,v]=door.interaction_anchor;
      const sign=door===room?-1:1;
      const dx=Math.sign(u-x)*sign,dz=Math.sign(v-z)*sign;
      const aligned=Math.abs((p.x-x)*dz-(p.z-z)*dx)<door.door_width*.32;
      waypoint={x:x+dx*(aligned?1:-1),z:z+dz*(aligned?1:-1),name:door===room?'Exit '+room.name:door.name};
    }else if(here!==dest)waypoint={x:here.entrance[0],z:here.entrance[1],name:'Exit building'};
  }else if(dest)waypoint={x:dest.entrance[0],z:dest.entrance[1],name:dest.name};
  const path=portRoute(zone,p,target);
  let next=waypoint;
  if(path.length>2){
    for(let i=Math.min(32,path.length-1);i>=0;i-=2){
      if(zone.clear(p,path[i],.35)){next=path[i];break}
    }
  }
  const dx=next.x-p.x,dz=next.z-p.z;
  const angle=Math.atan2(dx,dz)-city.yaw;
  const arrow=['↑','↖','←','↙','↓','↘','→','↗'][((Math.round(angle*4/Math.PI)%8)+8)%8];
  return {task,target,waypoint,path,text:arrow+'  '+(waypoint.name||'Return to factory')+'  ·  '+Math.ceil(Math.hypot(waypoint.x-p.x,waypoint.z-p.z))+' m'};
}
function portMap(zone,f,p){
  const map=document.createElement('canvas');map.width=960;map.height=720;
  map.style.cssText='width:100%;margin:6px 0;display:block';
  const g=map.getContext('2d');g.scale(1.5,1.5);
  function rect([x,z,X,Z],color){g.fillStyle=color;g.fillRect(x,z,X-x,Z-z)}
  rect(portPlan.bounds,'#263c45');
  for(const a of portPlan.areas)rect(a.bounds,a.kind==='water'?'#125273':'#596567');
  for(const r of portPlan.roads){
    g.strokeStyle='#151e29';g.lineWidth=r.width_m;g.beginPath();g.moveTo(...r.centerline[0]);g.lineTo(...r.centerline[1]);g.stroke();
  }
  const {target,path}=portObjective(zone,f,p);
  g.textAlign='center';g.font='bold 14px system-ui';
  for(const b of portPlan.buildings){
    const [x,z,X,Z]=b.bounds;
    rect(b.bounds,'#9aaea8');rect(b.interiors[0].corridor,'#537c7c');
    g.fillStyle='#0c2028';g.fillText(b.name,(x+X)/2,(z+Z)/2+5,X-x-4);
    g.fillStyle='#fff';g.fillRect(b.entrance[0]-4,b.entrance[1]-4,8,8);
  }
  for(const [x,z,t] of [[240,322,'Container stacks'],[59,322,'Trailers'],[120,473,'Factory'],[552,245,'Jetty']]){
    g.fillStyle='#fff';g.fillText(t,x,z);
  }
  g.beginPath();g.moveTo(p.x,p.z);
  for(const pt of path)g.lineTo(pt.x,pt.z);
  g.strokeStyle='#ffcf65';g.lineWidth=3;g.stroke();
  g.fillStyle='#ffc84e';g.beginPath();g.arc(target.x,target.z,7,0,Math.PI*2);g.fill();
  g.translate(p.x,p.z);g.rotate(-city.yaw);g.fillStyle='#48ffff';g.beginPath();g.moveTo(0,11);g.lineTo(-7,-8);g.lineTo(7,-8);g.fill();
  return map;
}
