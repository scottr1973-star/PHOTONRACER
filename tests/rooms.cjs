// Build each zone with the real Three.js geometry and a headless texture loader.
// This checks layout and dependencies. Rendered materials require the browser test.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const T=require('../js/three.min.js');
const gradient=()=>({addColorStop(){}});
const ctx=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient},{get:(o,k)=>o[k]||(()=>{})});
const world={THREE:T,hcpsSelectView:()=>['rear',false,2.44],hcpsShipRoot:'',hcpsLoadImage:()=>({ready:false}),vehicleReflectionTarget:{texture:null},document:{createElement:()=>({getContext:()=>ctx})},
  camera:{position:new T.Vector3()},city:{walkPos:new T.Vector3()},console};
const assets=new Set();
T.TextureLoader.prototype.loadAsync=async path=>{
  assert(fs.existsSync(path),path);assets.add(path);return new T.Texture();
};
const source=['directional','fixtures','lobby','office','quay','wa01-r03','rural','wa01-r01','port-missions','fleet','port','rooms','controls','steam','wing'].map(n=>fs.readFileSync('js/'+n+'.js','utf8')).join('\n');
const kit=vm.runInNewContext(source+'\nwingKit',world);
(async()=>{
  for(const id of ['A','breach','WC','G','L','B','ST','W']){
    const flags={breach:id==='breach'};
    const zone=kit.build(id==='breach'?'A':id,{side:1},flags);
    await zone.ready;
    if(id==='breach'){
      for(let z=-60;z<=-16.5;z+=.25){
        assert(!zone.solids.some(s=>s.minX<1.65&&s.maxX>-1.65&&s.minZ<=z&&s.maxZ>=z),'Truck approach obstructed at '+z);
      }
    }
    if(['A','breach','G','L','B'].includes(id)){
      const landing=zone.sites.find(site=>site.key==='stairs');
      assert(landing);
      assert(!zone.solids.some(o=>landing.x+(id==='A'||id==='breach'?1.14:0)>=o.minX-.35&&landing.x+(id==='A'||id==='breach'?1.14:0)<=o.maxX+.35&&
        landing.z-(flags.breach||id==='A'?0:1.14)>=o.minZ-.35&&landing.z-(flags.breach||id==='A'?0:1.14)<=o.maxZ+.35),'stair arrival clear');
      assert.equal(Object.keys(zone.lifts).length,['A','breach'].includes(id)?1:2);
      for(const lift of Object.values(zone.lifts)){
      assert.deepEqual([...lift.panel.stops],lift.key==='F'?['L','G','B']:['L','G','A','B']);
      lift.panel.power(false);lift.panel.power(true);
      for(const stop of lift.panel.stops)lift.panel.render(stop,'door_close');
      lift.panel.render(id==='breach'?'A':id,'door_open');
      const blocked=(x,z)=>zone.solids.some(o=>x>=o.minX-.35&&x<=o.maxX+.35&&z>=o.minZ-.35&&z<=o.maxZ+.35);
      const [x,z,yaw]=lift.exit;
      assert.equal(blocked(x,z),false);
      assert(lift.depth({x,z})>.65);
      for(const t of [0,.6,1,0]){
        lift.set(t);
        const path=Array.from({length:34},(_,i)=>blocked(x+Math.sin(yaw)*i/10,z+Math.cos(yaw)*i/10));
        assert.equal(path.some(Boolean),t!==1,id+' '+lift.key+' door collision');
      }
      }
    }
    if(id==='B'){
      // Intake clearance is measured on actual instanced duct geometry.
      let discharges=0;
      for(const m of zone.scene.children)if(m.isInstancedMesh&&m.geometry.type==='CylinderGeometry'){
        for(let i=0;i<m.count;i++){
          const matrix=new T.Matrix4();m.getMatrixAt(i,matrix);
          const p=new T.Vector3().setFromMatrixPosition(matrix);
          const dim=new T.Vector3().setFromMatrixScale(matrix);
          if(Math.abs(p.x)>4.15||p.z<3||dim.x<1)continue;
          assert(p.z-dim.y/2>10.8,'blower intake blocked');
          if(dim.y>1)discharges++;
        }
      }
      assert.equal(discharges,3);
      const wheel=zone.scene.getObjectByName('Drainage / handwheel');
      assert.equal(wheel.rotation.z,0);
      assert(wheel.children[0].material.map);
      flags.pump=true;
      zone.moving.forEach(fn=>fn(.25));
      const first=wheel.rotation.z;
      assert(first>0);
      zone.moving.forEach(fn=>fn(3));
      assert(wheel.rotation.z>first);
      const loaded=kit.build('B',{side:1},flags);
      await loaded.ready;
      assert.equal(loaded.scene.getObjectByName(wheel.name).rotation.z,wheel.rotation.z);
      loaded.dispose();
    }
    if(id==='L'){
      const unit=zone.scene.getObjectByName('Research / recoverable prototype');
      assert(unit.visible);
      const {geometry,material}=unit.children[0];
      assert(Array.from(geometry.attributes.uv.array).every(n=>Number.isFinite(n)&&n>=0&&n<=1));
      const off=material.emissiveIntensity;
      flags.power=true;zone.moving.forEach(fn=>fn(.016));
      assert(material.emissiveIntensity>off);
      flags.sample=true;zone.moving.forEach(fn=>fn(.016));
      assert(!unit.visible);
    }
    const missing=new Set(zone.sites.map(s=>s.key));
    const queue=[[0,0]],seen=new Set(['0,0']);
    for(let head=0;head<queue.length;head++){
      const [x,z]=queue[head];
      for(const site of zone.sites)if(Math.hypot(site.x-x,site.z-z)<2.3)missing.delete(site.key);
      for(const [a,b] of [[x-0.5,z],[x+0.5,z],[x,z-.5],[x,z+.5]]){
        const key=a+','+b;
        if(seen.has(key)||Math.abs(a)>=32||b>=(id==='ST'?28:23)||b<=(id==='breach'?-62:id==='ST'?-28:-23))continue;
        if(zone.solids.some(o=>a>=o.minX-.35&&a<=o.maxX+.35&&b>=o.minZ-.35&&b<=o.maxZ+.35))continue;
        seen.add(key);queue.push([a,b]);
      }
    }
    if(id==='A'||id==='breach'){
      const at=k=>zone.sites.find(s=>s.key===k);
      assert.deepEqual([...zone.sites].filter(s=>s.z>11).map(s=>s.key),['production']);
      assert(!zone.scene.children.some(m=>m.position.z>11&&m.material?.map?.userData.glass),'opaque factory partition');
      for(const k of ['welcome','watch']){
        const counter=at(k),staff=zone.people.find(m=>m.userData.route?.key===k);
        assert(counter.z>5&&staff.position.z>counter.z+1,'staff stand behind rear counter');
        const x=Math.round(counter.x*2)/2;
        for(let z=-7;z<=6;z+=.5)assert(seen.has(x+','+z),k+' approach from front');
      }
      for(let z=-6;z<=11;z+=.5)assert(seen.has('0,'+z),'central aisle');
    }
    if(id==='breach'){
      assert(seen.has('11.5,-14.5'),'emergency egress');
      assert(seen.has('0,-53')&&seen.has('-2.5,-12')&&seen.has('2.5,-12'));
      const guard=zone.scene.getObjectByName('Entrance response');
      zone.moving.forEach(fn=>fn(.016));assert(!guard.visible);
      flags.day=2;zone.moving.forEach(fn=>fn(.016));assert(guard.visible);
    }
    if(id==='ST'){
      assert.equal(zone.sites.length,4);
      const spans=[],straight=[];
      for(const m of zone.scene.children)if(m.isInstancedMesh&&m.geometry.name.startsWith('Steam ')){
        for(let i=0;i<m.count;i++){
          const matrix=new T.Matrix4();m.getMatrixAt(i,matrix);
          const p=new T.Vector3().setFromMatrixPosition(matrix);
          const material=m.material.map.userData.sourcePath;
          if(m.geometry.name==='Steam straight')straight.push({p,material});
          else spans.push({p,material,path:m.geometry.parameters.path});
        }
      }
      assert.equal(spans.length,12);assert.equal(straight.length,72);
      for(const {p,material,path} of spans){
        assert(path.getPoint(.5).y>=3,'headroom');
        for(const t of [0,1]){
          const end=path.getPoint(t).add(p);
          const dir=path.getTangent(t).multiplyScalar(t?3:-3);
          assert(straight.some(a=>a.material===material&&a.p.distanceTo(end.clone().add(dir))<.001),'unmatched pipe end');
        }
      }
      assert(!seen.has('2,8')&&!seen.has('-8,-2'),'pipe banks block movement');
      assert(seen.has('1,8')&&seen.has('-8,-1'),'walkway clear');
      for(const r of vm.runInNewContext('steamRoutes',world)){
        assert(seen.has([24*r.dx,24*r.dz].join(',')),r.key);
        assert(!seen.has([27*r.dx,27*r.dz].join(',')),r.key+' sealed');
      }
    }
    if(id==='B')assert(seen.has('-13,0.5'));
    assert.deepEqual([...missing],[],id+' interaction approach');
    console.log(id,zone.sites.length,'sites',seen.size,'accessible grid points');
    zone.dispose();
  }
  const incident={elapsed:0,team:[{hp:2},{hp:2}]};
  let hall=kit.build('A',incident,{breach:true});
  assert.deepEqual(Array.from(hall.threats,t=>t.enemy.visible),[false,false]);
  const occupants=hall.sites.filter(s=>s.key.startsWith('evac'));
  assert.equal(occupants.length,2);
  for(let i=1;i<=130;i++){
    hall.moving.forEach(fn=>fn(.05));
    if(i===20)assert.deepEqual(Array.from(hall.threats,t=>t.enemy.visible),[true,false]);
    for(const {x,z} of occupants)assert(!hall.solids.some(o=>x>o.minX-.25&&x<o.maxX+.25&&z>o.minZ-.25&&z<o.maxZ+.25));
  }
  assert(occupants.every(s=>Math.abs(s.x)>12));
  assert(incident.team.every(e=>e.z>-6));
  incident.team[0].hp=0;hall.dispose();
  hall=kit.build('A',incident,{breach:true});
  assert.deepEqual(Array.from(hall.threats,t=>t.enemy.visible),[false,true]);
  hall.dispose();
  const html=fs.readFileSync('index.html','utf8');
  vm.runInNewContext(html.slice(html.indexOf('function segmentHitsObstacle('),html.indexOf('function sweptHitsObstacle(')),world);
  const flags={};
  const port=kit.build('R01',{},flags);
  const freight=port.sites.filter(s=>s.freight);
  assert.equal(freight.length,9);
  const doorClear=s=>port.clear({x:s.x-1,z:s.z},{x:s.x+1.4,z:s.z},.35);
  assert(freight.every(s=>!doorClear(s)));
  freight.forEach(s=>s.freight.hold.open=true);
  port.moving.forEach(fn=>fn(1.6));
  assert(freight.every(doorClear));assert(port.threats[0].enemy.visible);
  const fleet=port.fleet;
  assert(fleet);
  world.shift={zone:port};world.deck={held:()=>0};fleet.board('fork');
  assert.equal(fleet.lift(),'Pallet raised');
  for(let i=0;i<36;i++)fleet.drive(.04,()=>false,{x:0,y:1},{x:0,y:0});
  for(let i=0;i<25;i++)fleet.drive(.04,()=>false,{x:0,y:0},{x:0,y:0});
  assert(flags.yard.pallet.z<255);assert.equal(fleet.lift(),'Pallet lowered');
  assert.equal(fleet.leave(),'On foot');assert(!flags.yard.active);
  fleet.crane.out=true;fleet.draw(6);assert.equal(fleet.crane.t,1);
  const lane=()=>port.clear({x:222.5,z:59},{x:222.5,z:66},1.2);
  assert(!lane());flags.bayOpen=true;
  const advance=()=>port.moving.forEach(fn=>fn(2.5));
  advance();assert(lane());
  flags.bayOpen=false;world.city.walkPos.set(222.5,0,62);advance();assert(lane());
  flags.bayOpen=false;world.city.walkPos.set(222.5,0,66);advance();assert(!lane());
  await port.ready;
  const {portPlan,portJobs}=vm.runInNewContext('({portPlan,portJobs})',world);
  const rooms=portPlan.buildings.flatMap(b=>b.interiors[0].rooms);
  assert.equal(rooms.length,36);
  for(const job of portJobs)for(const [key] of job)assert(port.aims[key],key);
  function flood(port,rooms,width,height,start){
  // Half-metre flood with a player radius, including all pier approaches.
  const grid=new Uint8Array(width*height),queue=new Int32Array(grid.length);
  for(const o of port.solids){
    const left=Math.max(0,Math.ceil(2*(o.minX-.35))),right=Math.floor(2*(o.maxX+.35));
    for(let z=Math.max(0,Math.ceil(2*(o.minZ-.35)));z<=2*(o.maxZ+.35);z++)
      grid.fill(1,z*width+left,z*width+right+1);
  }
  let tail=0;
  function visit(i){
    if(grid[i]===0){grid[i]=2;queue[tail++]=i}
  }
  visit(start);
  for(let i=0;i<tail;i++){
    const p=queue[i];
    visit(p+1);visit(p-1);visit(p-width);visit(p+width);
  }
  const targets=rooms.map(({id,interaction_anchor:[x,z]})=>({key:id,x,z}));
  for(const s of [...targets,...port.sites]){
    let reachable=false;
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)
      if(i*i+j*j<=16&&grid[(Math.round(s.z*2)+j)*width+Math.round(s.x*2)+i]===2)reachable=true;
    assert(reachable,s.key);
  }
  return {grid,tail};
  }
  const width=1281,{grid,tail}=flood(port,rooms,width,961,912*width+240);
  for(const route of vm.runInNewContext('steamRoutes',world).filter(r=>r.level==='R01')){
    const {x,z,key}=route;
    assert(port.sites.some(s=>s.key===key));
    assert.equal(grid[Math.round(2*(z-2.1))*width+2*x],2,key+' clear arrival');
  }
  const rural=kit.build('R03',{},{});await rural.ready;
  const country=vm.runInNewContext("ruralPlan",world);
  const areas=country.buildings.flatMap(b=>b.interiors[0].rooms);
  assert.equal(areas.length,44);
  const access=flood(rural,areas,2001,1601,1544*2001+1000);
  console.log('R03',areas.length,'rooms',rural.sites.length,'sites',access.tail,'accessible grid points');
  rural.dispose();
  const route=vm.runInNewContext('portRoute',world);
  let pos={x:120,z:456};
  for(const job of portJobs)for(const [key] of job){
    const goal=port.aims[key],path=route(port,pos,goal);
    assert(path.length>0,key+' route');
    pos=path.at(-1);
    assert(Math.hypot(pos.x-goal.x,pos.z-goal.z)<2.55,key);
  }
  assert(route(port,pos,{x:120,z:478}).length>0);
  assert.equal(grid[300*width+1000],0,'water must be inaccessible');
  console.log('R01',rooms.length,'rooms',port.sites.length,'sites',tail,'accessible grid points');
  port.dispose();
  console.log(assets.size,'asset paths resolved');
  if(process.argv.includes('--tracked')){
    const git=require('node:child_process').execFileSync('git',['ls-files'],{encoding:'utf8'});
    const tracked=new Set(git.split(/\r?\n/));
    for(const path of assets)assert(tracked.has(path),path);
  }
})().catch(error=>{console.error(error);process.exitCode=1});
