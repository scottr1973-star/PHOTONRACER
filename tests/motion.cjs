const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const THREE=require('../js/three.min.js');
const kit=vm.runInNewContext(fs.readFileSync('js/wing.js','utf8')+'\nwingKit',{THREE});
let count=0,worst=0;
for(const fps of [24,30,60,90])for(const speed of [.86,1.18,2.32,3.3]){
  const p=kit.person(new THREE.Group(),0,0,0,new THREE.Texture());
  const attr=p.geometry.attributes.position;
  const eye=new THREE.Vector3(0,1.65,15);
  // The outer wrist-to-fingertip rectangle must not shear during a step.
  const palmPairs=[2,19].flatMap(i=>[[21*22+i,28*22+i],[21*22+i,28*22+i+(i===2?1:-1)]]);
  const length=([a,b])=>Math.hypot(attr.getX(a)-attr.getX(b),attr.getY(a)-attr.getY(b),attr.getZ(a)-attr.getZ(b));
  const original=palmPairs.map(length);
  let phase=.28,run=0,last=[null,null];
  for(let i=1;i<=fps*3;i++){
    const dt=1/fps;
    p.position.z+=speed*dt;
    p.userData.animate(eye,i*dt,true);
    palmPairs.forEach((pair,j)=>assert(Math.abs(length(pair)-original[j])<1e-6,'palm stretch'));
    run+=(THREE.MathUtils.clamp((speed-1.5)/1.8,0,1)-run)*(1-Math.exp(-dt*15));
    phase=(phase+dt*speed/(1.26+.32*run))%1;
    let grounded=0;
    for(const j of [0,1]){
      const index=44*22+(j?16:5);
      const world=p.position.z+attr.getZ(index);
      if((phase+j*.5)%1<.56){
        grounded++;
        assert(Math.abs(attr.getY(index)+.03)<1e-5);
        if(last[j]!=null)worst=Math.max(worst,Math.abs(world-last[j]));
        last[j]=world;
      }else last[j]=null;
    }
    assert(grounded>=1);
    count++;
  }
  for(let i=0;i<fps;i++)p.userData.animate(eye,3+(i+1)/fps,false);
  const rest=attr.array.slice();
  p.userData.injured=true;p.userData.stress=1;
  p.userData.animate(eye,4.1,false,true);
  for(const row of [3,12,19,23]){
    const i=(row*22+(row===3?10:18))*3;
    assert(Math.abs(attr.array[i+2]-rest[i+2])>.005);
  }
  assert(attr.array.every(Number.isFinite));
}
// Turn while walking, orbit the observer and check the actual mesh in world coordinates.
const actor=kit.person(new THREE.Group(),1,0,0,new THREE.Texture());
const attr=actor.geometry.attributes.position,feet=[null,null];
for(let i=1;i<=360;i++){
  const yaw=i*.018;
  actor.position.x+=.02*Math.sin(yaw);actor.position.z+=.02*Math.cos(yaw);
  const eye=actor.position.clone().add(new THREE.Vector3(5*Math.sin(i*.04),1.6,5*Math.cos(i*.04)));
  actor.userData.animate(eye,i/60,true);
  actor.updateMatrixWorld();
  for(const j of [0,1]){
    const shoe=new THREE.Vector3().fromBufferAttribute(attr,44*22+(j?16:5)).applyMatrix4(actor.matrixWorld);
    if((.28+i*.02/1.26+j*.5)%1<.56){
      if(feet[j])worst=Math.max(worst,shoe.distanceTo(feet[j]));
      feet[j]=shoe;
    }else feet[j]=null;
  }
  count++;
}
for(let i=0;i<120;i++)actor.userData.animate(new THREE.Vector3(0,1.6,4),6+i/60,true);
assert(Math.abs(attr.getZ(44*22+5))<.00001);
for(const fps of [24,30,60,90])for(const direction of [-1,1]){
  const worker=kit.person(new THREE.Group(),0,0,0,new THREE.Texture());
  worker.userData.sideStep=true;
  const v=worker.geometry.attributes.position;
  for(let i=0;i<3*fps;i++){
    worker.position.x+=direction*.58/fps;
    worker.userData.animate(new THREE.Vector3(0,1.58,5),(i+1)/fps,true);
    for(const row of [33,44]){
      const width=v.getX(row*22+16)-v.getX(row*22+5);
      assert(width>.105&&width<.79,'lateral knee and foot separation '+width);
    }
    count++;
  }
}
console.log(count,'poses, worst planted shoe drift per frame in meters:',worst);
assert(worst<.00001);
