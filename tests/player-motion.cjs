const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const T=require('../js/three.min.js');
const {registerPlayerFrame,firstPersonReach}=vm.runInNewContext(fs.readFileSync('js/player-motion.js','utf8')+'\n({registerPlayerFrame,firstPersonReach})');
const body=new T.Mesh(new T.PlaneGeometry(1,1)),glove={style:{}};
const keys=new Set();
for(const crouch of [false,true])for(const run of [0,1])for(let i=0;i<=120;i++){
  const gait={phase:i*.11,weight:i===0?0:1,run,strike:i<60?0:1-(i-60)/60};
  registerPlayerFrame(body,gait,crouch);
  const {uv,position}=body.geometry.attributes;
  assert(uv.array.every(x=>x>=0&&x<=1));
  assert.equal(position.getY(2),0);assert.equal(position.getY(3),0);
  assert(position.getY(0)>1.6&&position.getY(0)<2);
  keys.add(body.userData.actionKey>>1);
  firstPersonReach(glove,gait,false);
  if(i===82){assert.equal(body.userData.actionKey>>1,7);assert.equal(glove.style.opacity,'1')}
  if(i===120)assert.equal(glove.style.opacity,'0');
  firstPersonReach(glove,gait,true);assert.equal(glove.style.opacity,'0');
}
assert.equal(keys.size,12);
for(const hand of ['left','right']){
  const gait={hand,strike:.65,phase:0};
  firstPersonReach(glove,gait,false);registerPlayerFrame(body,gait,false);
  assert.equal(glove.style.transform.includes('scaleX(-1)'),hand==='left');
  assert.equal(body.userData.actionKey%2,Number(hand==='left'));
}
console.log('12 registered player poses, floor alignment and first-person reach passed');
