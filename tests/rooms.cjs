// Build each zone with the real Three.js geometry and a headless texture loader.
// This checks layout and dependencies. Rendered materials require the browser test.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const T=require('../js/three.min.js');
const gradient=()=>({addColorStop(){}});
const ctx=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient},{get:(o,k)=>o[k]||(()=>{})});
const world={THREE:T,vehicleReflectionTarget:{texture:null},document:{createElement:()=>({getContext:()=>ctx})},
  camera:{position:new T.Vector3()},city:{walkPos:new T.Vector3()},console};
const assets=new Set();
T.TextureLoader.prototype.loadAsync=async path=>{
  assert(fs.existsSync(path),path);assets.add(path);return new T.Texture();
};
const source=['fixtures','office','quay','rooms','wing'].map(n=>fs.readFileSync('js/'+n+'.js','utf8')).join('\n');
const kit=vm.runInNewContext(source+'\nwingKit',world);
(async()=>{
  for(const id of ['G','L','B','W']){
    const zone=kit.build(id,{side:1},{});
    await zone.ready;
    const missing=new Set(zone.sites.map(s=>s.key));
    const queue=[[0,0]],seen=new Set(['0,0']);
    for(let head=0;head<queue.length;head++){
      const [x,z]=queue[head];
      for(const site of zone.sites)if(Math.hypot(site.x-x,site.z-z)<2.3)missing.delete(site.key);
      for(const [a,b] of [[x-0.5,z],[x+0.5,z],[x,z-.5],[x,z+.5]]){
        const key=a+','+b;
        if(seen.has(key)||Math.abs(a)>=32||Math.abs(b)>=23)continue;
        if(zone.solids.some(o=>a>=o.minX-.35&&a<=o.maxX+.35&&b>=o.minZ-.35&&b<=o.maxZ+.35))continue;
        seen.add(key);queue.push([a,b]);
      }
    }
    assert.deepEqual([...missing],[],id+' interaction approach');
    console.log(id,zone.sites.length,'sites',seen.size,'accessible grid points');
    zone.dispose();
  }
  console.log(assets.size,'asset paths resolved');
  if(process.argv.includes('--tracked')){
    const git=require('node:child_process').execFileSync('git',['ls-files'],{encoding:'utf8'});
    const tracked=new Set(git.split(/\r?\n/));
    for(const path of assets)assert(tracked.has(path),path);
  }
})().catch(error=>{console.error(error);process.exitCode=1});
