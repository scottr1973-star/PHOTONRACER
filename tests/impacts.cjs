const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const T=require('../js/three.min.js');
const gradient=()=>({addColorStop(){}});
const ctx=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient},{get:(o,k)=>o[k]||(()=>{})});
const fx=vm.runInNewContext(fs.readFileSync('js/impacts.js','utf8')+';shiftImpacts',{
  THREE:T,document:{createElement:()=>({getContext:()=>ctx})}
});
const scene=new T.Scene(),wall=new T.Mesh(new T.BoxGeometry(4,4,.2),new T.MeshStandardMaterial());
wall.position.z=-4;scene.add(wall);fx.mount(scene);
const state={floor:'A'},ray=new T.Ray(new T.Vector3(),new T.Vector3(0,0,-1));
const light=scene.getObjectByProperty('isPointLight',true);
fx.pulse(ray,'amber');
assert(light.intensity>0);fx.tick(.15);assert.equal(light.intensity,0);
for(let i=0;i<40;i++)assert.equal(fx.hit(ray,state,()=>{}),'Surface chipped');
assert.equal(state.damage.A.length,32);
assert(Math.abs(state.damage.A[0][3]+3.9)<1e-6);
wall.material.userData.glass=true;
for(const k of [1,2]){
  assert.equal(fx.hit(ray,state,()=>{}),'Glass fractured');
  assert.equal(state.damage.A.at(-1)[0],k);
}
fx.mount(scene,state.damage.A);
assert.equal(scene.getObjectByName('Local surface damage').children.filter(m=>m.isMesh&&m.visible).length,32);
console.log('Pulse decay, surface depth, repeated glass damage and re-entry verified');
