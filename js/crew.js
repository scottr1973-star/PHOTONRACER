// Local navigation for the three original annex floors. Cache a half-metre
// occupancy grid per floor. Route only when a direct walk is obstructed.
function crewStep(zone,m,goal,speed,dt,clock,clear,stop){
  const p=m.position;
  if(Math.hypot(goal.x-p.x,goal.z-p.z)<=stop)return false;
  let next=goal;
  const mem=m.userData;
  if(!clear(p,goal,.27)){
    if(mem.outdoor)return false;
    if(!zone.aisles){
      const cells=new Int16Array(65*49);
      for(let i=0;i<cells.length;i++){
        const x=(i%65-32)/2,z=(Math.floor(i/65)-24)/2;
        if(zone.solids.some(o=>x>=o.minX-.29&&x<=o.maxX+.29&&z>=o.minZ-.29&&z<=o.maxZ+.29))cells[i]=-1;
      }
      zone.aisles=cells;
    }
    if(!mem.path||clock>=mem.replan){
      const index=q=>Math.round(q.x*2)+32+65*(Math.round(q.z*2)+24);
      const path=[],cells=zone.aisles.slice(),queue=[index(p)],end=index(goal);
      let best=queue[0],dist=Infinity;cells[best]=-2;
      for(let i=0;i<queue.length;i++){
        const k=queue[i];
        const d=(k%65-end%65)**2+(Math.floor(k/65)-Math.floor(end/65))**2;
        if(d<dist){best=k;dist=d}
        if(!d)break;
        for(const j of [k+1,k-1,k+65,k-65])if(cells[j]===0){cells[j]=k;queue.push(j)}
      }
      while(cells[best]>0){
        path.push({x:(best%65-32)/2,z:(Math.floor(best/65)-24)/2});best=cells[best];
      }
      mem.path=path;mem.replan=clock+.55;
    }
    next=mem.path.find(q=>clear(p,q,.265));
    if(!next)return false;
  }else mem.path=null;
  const d=Math.hypot(next.x-p.x,next.z-p.z);
  if(d<.001)return false;
  const step=Math.min(1,dt*speed/d);
  const to={x:p.x+(next.x-p.x)*step,z:p.z+(next.z-p.z)*step};
  if(!clear(p,to,.26))return false;
  p.x=to.x;p.z=to.z;return true;
}
function pursue(zone,eye,clock,dt,clear,speak,note,m=zone.enemy){
  const u=m.userData,p=m.position;
  const range=Math.hypot(p.x-eye.x,p.z-eye.z),visible=range<12&&clear(p,eye,.03);
  let goal,pace=1.15,stop=.28;
  if(visible){
    if(!u.tracking&&!(clock<u.quietUntil)){
      speak('Intruder','Hey! You there!');u.quietUntil=clock+15;
    }
    u.tracking=true;u.seen={x:eye.x,z:eye.z};u.until=clock+6;
    goal=eye;pace=range>5?3.45:2.48;stop=1.55;
    // Close from different sides. Break off the approach briefly after a hit.
    if(u.flinch>.35)return {visible,walking:false};
    if(range<4.5&&range>1.3){
      const side=Math.sin(clock*1.8+(u.rig?.length||0))>0?1:-1;
      const x=(p.x-eye.x)/range,z=(p.z-eye.z)/range;
      const offset={x:eye.x+1.51*x+side*z,z:eye.z+1.51*z-side*x};
      if(clear(p,offset,.3)){goal=offset;stop=.22;pace=1.89}
    }
  }else if(clock<u.until){
    goal=u.seen;pace=1.88;
    if(u.tracking&&Math.hypot(p.x-goal.x,p.z-goal.z)<.55){
      u.tracking=false;speak('Intruder','Where did they go?');
    }
  }else{
    u.tracking=false;
    if(u.outdoor)return {visible:false,walking:false};
    if(!u.patrol||Math.abs(p.x-u.patrol.x)<.34)u.patrol={x:p.x>0?-9:9,z:0};
    goal=u.patrol;
  }
  return {visible,walking:crewStep(zone,m,goal,pace,dt,clock,clear,stop)};
}
