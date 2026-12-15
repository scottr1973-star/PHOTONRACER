const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const T=require('../js/three.min.js');
const {clinicActor,neighborActor,clinicNurse}=vm.runInNewContext(fs.readFileSync('js/directional.js','utf8')+'\n({clinicActor,neighborActor,clinicNurse})');
const scene=new T.Scene(),own=o=>o,asset=name=>({name}),flags={},moving=[];
const m=clinicActor(T,scene,asset,own,flags,moving),u=m.userData;
const eye={x:2.32,z:-3.3};
for(let i=0;i<120;i++){
  moving[0](1/60);u.animate(eye);
  assert.equal(u.index,0);assert.equal(m.position.x,2.32);
}
flags.aided=true;
const stages=new Set();
for(let i=0;i<300;i++){
  moving[0](1/60);u.animate(eye);
  stages.add(m.material.map.name.split('/').pop()+u.index);
  assert(m.geometry.attributes.uv.array.every(v=>v>=0&&v<=1));
  if(i===119){
    const pos=m.position.clone();
    u.animate({x:0,z:pos.z});assert(u.index>=12,'observer behind sees back');
    u.animate({x:8,z:pos.z});assert(u.index<4,'observer ahead sees front');
    assert(m.position.equals(pos));
  }
}
const restored=clinicActor(T,scene,asset,own,flags,[]);
assert(restored.position.distanceTo(m.position)<.00001);
assert(stages.size>=8);
const neighbor=neighborActor(T,scene,asset,own,0,0);
for(let i=0;i<60;i++)neighbor.userData.animate({x:0,z:4},i*.05,false,true);
assert.equal(neighbor.userData.index,1);
const organizer=neighborActor(T,scene,asset,own,0,0,6);
for(let i=0;i<64;i++){
  const a=i*Math.PI/32;
  organizer.userData.animate({x:Math.sin(a),z:Math.cos(a)},i*.05,false,false);
  assert.equal(organizer.position.y,.035);
  assert(organizer.userData.index>=0&&organizer.userData.index<16);
  if(i===32)assert.equal(organizer.userData.index,0);
}
const night={};
const nurse=clinicNurse(T,scene,asset,own,0,0,night);
nurse.userData.animate({x:-6,z:0},0,false,false);
assert.equal(nurse.userData.index,6);
nurse.userData.animate({x:6,z:0},.1,false,false);
assert.equal(nurse.userData.index,4);
for(const [time,key,expected] of [[1,'clinicPower',5],[2,'clinicDelivered',7]]){
  night[key]=true;
  nurse.userData.animate({x:-2,z:0},time,false,true);
  assert.equal(nurse.userData.index,expected);
  assert(nurse.geometry.attributes.uv.array.every(n=>n>=0&&n<=1));
}
console.log('Stable injury, recovery, heading, turntable and restored position passed',stages.size,'distinct frames');
