const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const storage=new Map();
const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
const {supplyExchange:shop,checkpointDB:db}=vm.runInNewContext(
  ['exchange','checkpoints'].map(n=>fs.readFileSync('js/'+n+'.js','utf8')).join('\n')+
  '\n({supplyExchange,checkpointDB})',{localStorage});
(async()=>{
  const state={flags:{badge:true},hp:42,med:0,cells:0};
  shop.init(state);
  assert(!shop.change(state,'med','sell'));
  assert(shop.change(state,'parts','buy'));
  assert(shop.change(state,'parts','buy'));
  assert(shop.change(state,'parts','trade'));
  assert(shop.change(state,'med','store'));
  assert(!shop.change(state,'med','use'));
  assert(shop.change(state,'med','take'));
  assert(shop.change(state,'med','use'));
  assert.equal(state.hp,97);
  assert.equal(state.credits,41);
  assert(!shop.change(state,'badge','sell'));
  const data={state,story:{phase:'done'}};
  assert.equal(await db.write(data),'Local backup');
  state.credits=1;
  assert.equal(await db.write(data,'A'),null);
  assert.equal((await db.read()).auto.state.credits,41);
  console.log('Exchange, locker, protected credentials and unavailable IndexedDB fallback passed');
})().catch(e=>{console.error(e);process.exitCode=1});
