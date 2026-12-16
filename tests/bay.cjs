const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const T=require('../js/three.min.js'),assets=new Set();
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
const city={walkPos:new T.Vector3(),yaw:0};
const world={THREE:T,vehicleReflectionTarget:{texture:null},document:{createElement:()=>({getContext:()=>ctx})},camera:{position:new T.Vector3()},city,console};
T.TextureLoader.prototype.loadAsync=async path=>{assets.add(path);return new T.Texture()};
const index=fs.readFileSync('index.html','utf8');
const source=['fixtures','quay','port','wa01-r02','bay','bay-jobs','controls','wing','lines','soundscape','crew'].map(n=>fs.readFileSync('js/'+n+'.js','utf8')).join('\n');
const collision=index.slice(index.indexOf('function segmentHitsObstacle('),index.indexOf('function sweptHitsObstacle('));
const {wingKit,shiftAudio,shiftLines,bayPlan,crewStep}=vm.runInNewContext(source+'\n'+collision+'\n({wingKit,shiftAudio,shiftLines,bayPlan,crewStep})',world);
(async()=>{
  const f={},zone=wingKit.build('R02',{},f);
  await zone.ready;
  const {bay,clear}=zone,p=city.walkPos;
  p.set(185,0,400);city.yaw=Math.PI/2;
  for(let i=0;i<1000;i++)bay.drive(.05,key=>key==='KeyW'||key==='ShiftLeft');
  assert(p.x>1035&&p.x<1038);assert.equal(bay.near().key,'dock1');
  assert(!clear(p,{x:460,z:201},.35));
  for(const [i,b] of bayPlan.buildings.entries()){
    const id=i+2;
    bay.moor(id,false,(x,z)=>p.set(x,0,z));
    const [x,z,X,Z]=b.bounds;
    const queue=[[p.x,p.z]],seen=new Set([p.x+','+p.z]),targets=b.interiors[0].rooms.map(r=>r.interaction_anchor);
    for(let j=0;j<queue.length;j++){
      const [a,c]=queue[j];
      for(let k=targets.length-1;k>=0;k--)if(Math.hypot(a-targets[k][0],c-targets[k][1])<2.1)targets.splice(k,1);
      for(const [u,v] of [[a+1,c],[a-1,c],[a,c+1],[a,c-1]]){
        const key=u+','+v;
        if(seen.has(key)||u<x-5||u>X+5||v<Math.min(p.z,z)-2||v>Math.max(p.z,Z)+2)continue;
        if(clear({x:a,z:c},{x:u,z:v},.35)){queue.push([u,v]);seen.add(key)}
      }
    }
    assert.equal(targets.length,0,b.name+' interactive rooms');
    assert(!clear(p,{x:600,z:400},.35));
    bay.moor(id,true,(x,z)=>p.set(x,0,z));assert(clear(p,p,.35));
    console.log(b.name,seen.size,'reachable coordinates');
  }
  zone.dispose();
  const stub={solids:[{minX:-.1,maxX:.1,minZ:-3,maxZ:3}]};
  const m={position:new T.Vector3(-3,0,0),userData:{}},goal={x:3,z:0};
  const free=(a,b,pad)=>!world.segmentHitsObstacle(a,b,stub.solids[0],pad);
  for(let i=0;i<200;i++){
    const prev=m.position.clone();
    crewStep(stub,m,goal,2,.05,i*.05,free,.25);
    assert(free(prev,m.position,.245));
  }
  assert(m.position.distanceTo(new T.Vector3(3,0,0))<.3);
  assets.add('images/06_props/interiors/launch-helm.png');
  for(const name of shiftAudio.paths.values())assets.add('audio/'+name+'.wav');
  for(const [id] of shiftLines)assets.add('audio/12_dialogue/'+id+'.wav');
  const tracked=new Set(require('node:child_process').execFileSync('git',['ls-files'],{encoding:'utf8'}).split(/\r?\n/));
  for(const path of assets){
    assert(fs.existsSync(path),path);
    if(process.argv.includes('--tracked'))assert(tracked.has(path),path);
  }
  console.log('Navigation, crew detour and',assets.size,'runtime resources passed');
})().catch(e=>{console.error(e);process.exitCode=1});
