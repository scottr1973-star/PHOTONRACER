const assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync('index.html','utf8').split('function updateCity(dt){')[1];
const input=source.match(/const held=key=>[^;]+;/)[0];
const bind=Function('annex','keys','city','deck',input+'return held');
const keys=new Set(),city={walkPointers:new Map()},deck={held:k=>Number(k==='left'||k==='run')};
for(const zone of [false,null,{}, {bay:{afloat:false}}, {bay:{afloat:true}}]){
  const held=bind(zone,keys,city,deck);
  for(const k of ['KeyA','KeyD','KeyW','KeyS','ArrowUp','ArrowDown','ShiftLeft']){
    assert(Number.isFinite(Number(held(k))));
    assert.equal(!!held(k),!!zone?.bay?.afloat&&['KeyA','ShiftLeft'].includes(k));
    keys.add(k);assert(held(k));keys.clear();
  }
}
console.log('Finite runner, ship and helm axes across factory and regional transitions passed');
