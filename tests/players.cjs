const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const store=new Map([['photon.cascade.v1',JSON.stringify({state:{hp:65},story:{phase:'shift'}})]]);
function start(){
  return vm.runInNewContext(fs.readFileSync('js/checkpoints.js','utf8')+';checkpointDB',{
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},crypto:require('crypto').webcrypto
  });
}
(async()=>{
  let db=start();
  assert.equal((await db.read()).auto.state.hp,65);
  const p=await db.create(' Morgan ');
  await assert.rejects(db.create('morgan'));
  db.choose(p);
  assert.equal((await db.read()).auto,undefined);
  const save=hp=>db.write({state:{hp},story:{phase:'shift'}});
  assert.equal(await save(90),'Local backup');
  db.choose(p,true);
  assert.equal((await db.read()).auto,undefined);
  await save(70);
  db=start();
  assert.equal(db.selected(),p.id);
  const [first,second]=await db.profiles();
  for(const [profile,free,hp] of [[second,true,70],[second,false,90],[first,false,65]]){
    db.choose(profile,free);
    assert.equal((await db.read()).auto.state.hp,hp);
  }
  console.log('Player and mode separation, legacy saves and fallback passed');
})().catch(e=>{console.error(e);process.exitCode=1});
