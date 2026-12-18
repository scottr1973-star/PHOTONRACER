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
  // Steer around nearby crew without invalidating the cached aisle route.
  // A consistent right-hand bias keeps approaching pairs from deadlocking.
  if(zone.people){
    const stride=d*step,dx=(next.x-p.x)/d,dz=(next.z-p.z)/d;
    for(const other of zone.people){
      if(other===m||!other.visible||other.userData?.fall)continue;
      const x=other.position.x-p.x,z=other.position.z-p.z;
      const ahead=dx*x+dz*z,side=dz*x-dx*z;
      if(ahead<0||ahead>1.32||Math.abs(side)>=.9)continue;
      const gap=Math.hypot(x,z);
      if(gap>=1.32)continue;
      const turn=(side>.04?-1:1)*Math.min(1,(1.32-gap)/.42);
      const slide=mem.slide??={x:0,z:0};
      const advance=Math.sqrt(1-turn*turn);
      slide.x=p.x+stride*(dx*advance+dz*turn);
      slide.z=p.z+stride*(dz*advance-dx*turn);
      if(clear(p,slide,.26)){to.x=slide.x;to.z=slide.z}
      else if(gap<.9+stride)return false;
      break;
    }
  }
  if(!clear(p,to,.26))return false;
  p.x=to.x;p.z=to.z;return true;
}
// Select a tempo at the start of each approach. Never change sides mid-step.
const encounterMoves=[
  {kind:'left',wind:.31,recover:.39,rest:.82,reach:1.41,scale:.78},
  {kind:'right',wind:.47,recover:.52,rest:.84,reach:1.47,scale:1},
  {kind:'push',wind:.6,recover:.59,rest:1.04,reach:1.37,scale:1.12}
];
function advanceEncounter(m,eye,clock,visible,enc){
  const u=m.userData,p=m.position;
  const dx=eye.x-p.x,dz=eye.z-p.z,d=Math.hypot(dx,dz);
  if(!visible||u.flinch>.35||u.exiting||!enc.hp){
    u.attack=null;
    return 0;
  }
  if(!u.attack&&clock>=enc.next&&d<=1.29){
    const index=u.sequence??0,move=encounterMoves[((u.style??0)+index)%3];
    u.sequence=index+1;
    u.attack={move,start:clock,x:dx/(d||1),z:dz/(d||1),yaw:Math.atan2(dx,dz),phase:0};
    enc.next=clock+move.wind+move.recover+move.rest;
  }
  const a=u.attack;
  if(!a)return 0;
  const elapsed=clock-a.start,{wind,recover,reach,scale}=a.move;
  a.phase=elapsed<wind?elapsed/wind:1+(elapsed-wind)/recover;
  if(a.phase>=2){u.attack=null;return 0}
  if(a.phase<1||a.spent)return 0;
  a.spent=true;
  // A missed animation stays missed, even if the player returns during recovery.
  return d<=reach&&dx*a.x+dz*a.z>=.65*d?scale:0;
}
// A visible charge locks onto the previous position. Moving during the
// tell, interrupting the actor or breaking sight cancels damage.
function hostilePulse(m,eye,clock,visible,enc,clear){
  const u=m.userData,p=m.position,d=Math.hypot(p.x-eye.x,p.z-eye.z);
  if(!u.armed||!enc.hp||!visible||u.exiting||u.flinch>.35||u.attack||d<1.7){
    u.charge=null;return 0;
  }
  if(!u.charge&&clock>=enc.next){
    u.charge={x:eye.x,z:eye.z,start:clock,yaw:Math.atan2(eye.x-p.x,eye.z-p.z)};
  }
  const target=u.charge;
  if(!target||clock-target.start<.52)return 0;
  u.charge=null;
  u.volley=(u.volley||0)+1;
  enc.next=clock+(u.volley%2?.55:1.9);
  if(!clear(p,target,.035))return 0;
  u.flash=.12;u.shot=target;
  return Math.hypot(eye.x-target.x,eye.z-target.z)<.59?.43:0;
}
function pursue(zone,eye,clock,dt,clear,speak,note,m=zone.enemy){
  const u=m.userData,p=m.position;
  const range=Math.hypot(p.x-eye.x,p.z-eye.z),visible=range<12&&clear(p,eye,.03);
  let goal,pace=1.15,stop=.28;
  if(visible){
    if(!u.tracking&&!(clock<u.quietUntil)){
      const female=u.rig==='sable'||u.rig==='kira';
      const alert=
        u.rig==='kira'?'Smart move would have been staying in the lobby.':
        u.rig==='dante'?'Hand over the key card and nobody gets hurt.':
        u.armed?(female?'Get that son of a bitch!':'Get that bastard!'):'Hey! You there!';
      speak('Intruder',alert);u.quietUntil=clock+15;
    }
    u.tracking=true;u.seen={x:eye.x,z:eye.z};u.until=clock+6;
    u.style??=({jax:0,sable:1,dante:2,kira:3})[u.rig]??0;
    if(u.flinch>.35||u.attack||u.charge)return {visible,walking:false};
    const style=(u.style+(u.sequence||0))%4;
    goal=eye;stop=1.1;
    if(u.armed&&range>2.5&&range<8&&(u.volley||0)<2){
      const sign=u.style%2?1:-1;
      const side={x:p.x+sign*(eye.z-p.z)/range,z:p.z-sign*(eye.x-p.x)/range};
      return {visible,walking:crewStep(zone,m,side,1.04,dt,clock,clear,.08)};
    }
    pace=[3.65,1.47,range>5?1.82:3.22,2.65][style];
    if(range<2)pace=Math.min(pace,1.53);
    if((style===1||style===3)&&range>2.1&&range<7){
      const side=style===1?-1:1;
      const x=(p.x-eye.x)/range,z=(p.z-eye.z)/range;
      const offset={x:eye.x+.75*x+side*z,z:eye.z+.75*z-side*x};
      if(clear(p,offset,.3)){goal=offset;stop=.16}
    }
  }else if(clock<u.until){
    goal=u.seen;pace=1.88;
    if(u.tracking&&Math.hypot(p.x-goal.x,p.z-goal.z)<.55){
      u.tracking=false;speak('Intruder',u.rig==='jax'?'Come on out, buddy. We just wanna talk.':'Where did they go?');
    }
  }else{
    u.tracking=false;
    if(u.outdoor)return {visible:false,walking:false};
    if(!u.patrol||Math.abs(p.x-u.patrol.x)<.34)u.patrol={x:p.x>0?-9:9,z:0};
    goal=u.patrol;
  }
  return {visible,walking:crewStep(zone,m,goal,pace,dt,clock,clear,stop)};
}


// Factory population is separate from the annex grid. Only materialize rigs
// inside the local visibility radius, and keep damage per actor in the save.
function factoryRaid(parent,mount,texture,fit){
  const posts=[
    [-20,-59,1,0],[-7,-54,1,0],[-44,-22,0,1],[32,-55,1,0],[74,-55,1,0],
    [108,-54,0,1],[-36,30,1,0],[54,54,0,1],[92,80,1,0],[-64,-80,0,1]
  ];
  const slots=[],patrol={people:[],threats:[]};
  let lastState;
  const open=(a,b,r)=>cityStaticClear(a,b,r)&&cityShipClear(a,b,player,r)&&cityShipClear(a,b,ai,r);
  function reset(){
    for(const m of patrol.people){
      m.visible=false;m.rotation.set(0,0,0);
      Object.assign(m.userData,{fall:0,attack:null,charge:null,until:0,tracking:false,flinch:0,flash:0,quietUntil:0,shot:null});
    }
    lastState=null;patrol.threats.length=0;
  }
  function step(state,eye,clock,dt){
    if(lastState!==state){reset();lastState=state}
    if(!state.flags.breach)return patrol;
    const saved=state.encounters.factory??={team:[]};
    for(const [i,[x,z,dx,dz]] of posts.entries()){
      let e=saved.team[i];
      if(!e){
        const p={x,z};
        for(let n=0;n<40;n++){
          p.x=x+Math.round(Math.cos(n*2.4)*n*.36);
          p.z=z+Math.round(Math.sin(n*2.4)*n*.36);
          if(open(p,p,.52)&&factoryActorClear(p,p,.48))break;
        }
        if(!open(p,p,.52)||!factoryActorClear(p,p,.48))continue;
        e=saved.team[i]={...p,hp:i%3?2:3,next:0,dir:1};
      }
      const d=Math.hypot(eye.x-e.x,eye.z-e.z);
      let m=slots[i];
      if(!e.hp&&e.remain)e.remain=Math.max(0,e.remain-dt);
      if(d>35||(!e.hp&&!e.remain)){
        if(m)m.visible=false;
        continue;
      }
      if(!m){
        m=wingKit.person(parent,i%2?0:2,e.x,e.z,texture);
        m.name='Factory / intruder '+(i+1);
        Object.assign(m.userData,{armed:true,outdoor:true,fitEquipment:body=>fit(body,i%3)});
        slots[i]=m;patrol.people.push(m);
        mount(m,['dante','jax','sable','kira'][i%4]);
      }
      if(!m.userData.rig){m.visible=false;continue}
      let item=patrol.threats.find(o=>o.enemy===m);
      if(!item){item={enemy:m,e};patrol.threats.push(item);e.next=0}
      m.userData.patrolling=false;
      m.visible=true;m.position.set(e.x,0,e.z);
      if(e.hp&&d>12&&!(m.userData.until>clock)){
        const step=e.dir*dt*1.24;
        const target={x:e.x+dx*step,z:e.z+dz*step};
        if((target.x-x)*dx*e.dir+(target.z-z)*dz*e.dir>6||!open(m.position,target,.35)||!factoryActorClear(m.position,target,.33)){
          e.dir*=-1;
        }else{
          m.position.set(target.x,0,target.z);
          m.userData.patrolling=true;
          e.x=target.x;e.z=target.z;
        }
      }
    }
    return patrol;
  }
  return {step,reset,patrol};
}
