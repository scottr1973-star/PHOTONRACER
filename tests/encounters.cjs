const fs=require('fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {pursue,advanceEncounter,hostilePulse}=vm.runInNewContext(fs.readFileSync('js/crew.js','utf8')+'\n({pursue,advanceEncounter,hostilePulse})');
const yes=()=>true,eye={x:0,z:0},speeds=new Set();
for(const rig of ['jax','sable','dante','kira']){
  const m={position:{x:0,z:8},userData:{rig}},u=m.userData,e={hp:3,next:1};
  const seen=new Set();
  for(let i=0;i<1000;i++){
    const now=i/30;
    const result=pursue({},eye,now,1/30,yes,yes,yes,m);
    if(i===0)speeds.add(m.position.z.toFixed(4));
    const hit=advanceEncounter(m,eye,now,result.visible,e);
    if(u.attack)seen.add(u.attack.move.kind);
    if(hit){
      assert(Math.hypot(m.position.x,m.position.z)<1.5);
      assert.equal(advanceEncounter(m,eye,now,true,e),0);
    }
    e.hits=(e.hits||0)+Number(hit>0);
  }
  assert.equal(seen.size,3);assert(e.hits>=6);
}
assert.equal(speeds.size,4);
for(const reason of ['wall','step away','flinch','sidestep']){
  const m={position:{x:0,z:1},userData:{}},e={next:1,hp:3};
  assert.equal(advanceEncounter(m,eye,1,true,e),0);
  if(reason==='flinch')m.userData.flinch=1;
  const p=reason==='step away'?{x:0,z:-2}:reason==='sidestep'?{x:1,z:1}:eye;
  assert.equal(advanceEncounter(m,p,1.32,reason!=='wall',e),0);
  assert.equal(advanceEncounter(m,eye,1.4,true,e),0);
}
for(const reason of ['hit','cover','dodge','flinch','close','exit','hidden']){
  const u={armed:true},m={position:{x:0,z:6},userData:u},e={hp:2,next:1};
  assert.equal(hostilePulse(m,eye,1,true,e,yes),0);
  assert(u.charge);
  u.flinch=reason==='flinch'?1:0;u.exiting=reason==='exit';
  const end=reason==='dodge'?{x:2,z:0}:reason==='close'?{x:0,z:5}:eye;
  const damage=hostilePulse(m,end,1.53,reason!=='hidden',e,()=>reason!=='cover');
  assert.equal(damage>0,reason==='hit',reason);
  assert.equal(!!u.shot,['hit','dodge'].includes(reason));
  assert(!u.charge);
  assert.equal(hostilePulse(m,end,1.54,true,e,yes),0);
}
console.log('Four approach speeds, three animations, single contact, recovery and misses passed');
