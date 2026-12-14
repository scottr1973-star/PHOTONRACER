// Run from repository root with node tests/shift-seeds.cjs
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const assert=require('node:assert/strict');
const create=runInNewContext(readFileSync('js/shift.js','utf8')+'\nshift.campaign');
const groups={
  'dispatch log':['desk','records','meeting'],
  regulator:['heat','fan','parts'],
  'signal trace':['scope','cad','archive']
};
const options=new Map(Object.keys(groups).map(k=>[k,new Set()]));
for(let seed=0;seed<100;seed++){
  const state=create(seed);
  assert.deepEqual(create(seed),state);
  assert.equal(state.flags.emitter,undefined);
  for(const [item,list] of Object.entries(groups)){
    const slots=Object.keys(state.loot).filter(k=>state.loot[k]===item);
    assert.equal(slots.length,1);
    assert(list.includes(slots[0]));
    options.get(item).add(slots[0]);
  }
  for(const encounter of Object.values(state.encounters))assert([1,-1].includes(encounter.side));
  state.flags.regulator=true;
  assert.equal(JSON.parse(JSON.stringify(state)).flags.regulator,true);
}
for(const slots of options.values())assert.equal(slots.size,3);
console.log('100 seeds passed. All authored candidate slots used.');
