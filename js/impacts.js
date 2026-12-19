// Surface-local impact graphics. Shared across active scenes with a bounded history.
const shiftImpacts=(()=>{
  let root,quad,chip,group,particles=[],trail=[],materials=[],elapsed=0;
  const T=THREE;
  let light,flashTime=0;
  let weapon,beam,beamTime=0;
  const impact=new T.Vector3(),muzzle=new T.Vector3(),delta=new T.Vector3(),forward=new T.Vector3(0,0,1);
  function pulse(ray,style,end){
    if(!light)return;
    if(!beam){
      beam=new T.Group();beam.name='Photon / discharge';group.add(beam);
      const tube=new T.CylinderGeometry(1,1,1,10,1,true).rotateX(Math.PI/2);
      const orb=new T.SphereGeometry(1,12,8);
      for(const [r,opacity] of [[.009,1],[.024,.56],[.054,.18]]){
        const mat=new T.MeshBasicMaterial({transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
        mat.userData.opacity=opacity;
        for(const [g,z,size] of [[tube,.5,r],[orb,0,r*2],[orb,1,r*2.6]]){
          const m=new T.Mesh(g,mat);m.raycast=()=>{};m.position.z=z;
          m.scale.set(size,size,g===tube?1:size);beam.add(m);
        }
      }
    }
    beamTime=.16;
    if(end)impact.copy(end);else impact.copy(ray.origin).addScaledVector(ray.direction,55);
    for(const m of beam.children)m.material.color.setHex(m.material.userData.opacity===1?0xf3ffff:photonColor(style));
    light.position.copy(ray.origin).addScaledVector(ray.direction,.65);
    light.position.y-=.18;
    light.color.setHex(style==='violet'?0xc48aff:style==='amber'?0xffb046:0x70ebff);
    light.intensity=3.2;flashTime=.12;
  }
  function present(camera,active,first,tip,style,gait){
    if(weapon)weapon.root.visible=active&&first;
    if(beam)beam.visible=false;
    if(!active)return;
    const kick=Math.min(1,beamTime/.125)**2;
    if(first){
      if(!weapon){weapon=photonProjector(T,o=>o,true);group.add(weapon.root)}
      const m=weapon.root,sway=(gait.weight||0)*.008;
      m.visible=true;
      m.position.set(Math.min(.244,camera.aspect*.177)+sway*Math.sin(gait.phase),-.269+kick*.017+sway*Math.sin(gait.phase*2),-.471+kick*.033);
      m.position.applyQuaternion(camera.quaternion).add(camera.position);
      m.rotation.set(.072+kick*.066,.097,-.04,'YXZ');
      m.quaternion.premultiply(camera.quaternion);
      weapon.update(style,kick);tip=weapon.tip;
    }
    if(!tip||!beamTime)return;
    tip.getWorldPosition(muzzle);light.position.copy(muzzle);
    delta.subVectors(impact,muzzle);
    const len=delta.length();
    if(len<.02||(first&&delta.dot(camera.getWorldDirection(forward))<=0))return;
    light.position.addScaledVector(delta,.09/len);
    beam.visible=true;beam.position.copy(muzzle);beam.lookAt(impact);
    for(let i=0;i<beam.children.length;i++){
      const m=beam.children[i];
      m.position.z=i%3===0?len*.5:i%3===1?0:len;
      if(i%3===0)m.scale.z=len;
      m.material.opacity=m.material.userData.opacity*Math.min(1,beamTime*11);
    }
  }
  const traces=[];
  function incoming(enemy,target){
    let trace=traces.find(o=>!o.visible);
    if(!trace){
      if(traces.length>=6)trace=traces[0];
      else{
        trace=new T.Mesh(new T.CylinderGeometry(.012,.021,1,6),new T.MeshBasicMaterial({
          color:0xff6841,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false
        }));
        trace.raycast=()=>{};group.add(trace);traces.push(trace);
      }
    }
    const origin=enemy.userData.tip?.getWorldPosition(new T.Vector3())||enemy.position.clone().setY(1.4);
    const delta=new T.Vector3(target.x,1.19,target.z).sub(origin);
    trace.position.copy(origin).addScaledVector(delta,.5);
    trace.scale.y=delta.length();trace.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
    trace.visible=true;trace.material.opacity=1;
  }
  function pattern(kind){
    const c=document.createElement('canvas');c.width=c.height=256;
    const g=c.getContext('2d');g.translate(128,128);
    let seed=65;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    const glass=kind!==0;
    if(!glass){
      const soot=g.createRadialGradient(0,0,21,0,0,110);
      soot.addColorStop(0,'#171310dc');soot.addColorStop(.54,'#3b342b63');soot.addColorStop(1,'#332b2200');
      g.fillStyle=soot;g.fillRect(-128,-128,256,256);
      for(let i=0;i<260;i++){
        const r=34+rand()**2*75,w=1+rand()**3*8;
        g.rotate(2.4);g.fillStyle=rand()>.5?'#30272196':'#deceb38d';
        g.fillRect(r,0,w,w*.58);
      }
    }
    g.shadowColor='#081224';g.shadowBlur=2;
    for(let i=0;i<(glass?23:11);i++){
      g.rotate(.77+rand());g.beginPath();g.moveTo(0,0);
      const length=30+rand()*86;
      for(let x=9;x<length;x+=9)g.lineTo(x,rand()*11-5);
      g.lineWidth=glass?1.4:2.5;g.strokeStyle=glass?'#deffffea':'#221b17ab';g.stroke();
      if(glass){
        for(let n=1;n<=4;n++){
          const r=11*n+rand()*10;
          g.beginPath();g.moveTo(r,0);g.lineTo(r+rand()*12-6,r*.28);g.stroke();
        }
      }
    }
    g.beginPath();
    for(let i=0;i<31;i++){
      const r=(kind===1?13:49)*(.65+rand()*.53);
      g.lineTo(Math.sin(i*.21)*r,Math.cos(i*.21)*r);
    }
    g.closePath();g.fillStyle=glass?'#071525dc':'#2e201b';g.fill();
    g.strokeStyle=glass?'#b3efffee':'#aa9b82';g.lineWidth=glass?3:7;g.stroke();
    if(!glass){
      // Recessed core, sunlit lower lip and granular fractured aggregate.
      const rim=g.createLinearGradient(0,-56,0,50);
      rim.addColorStop(0,'#201d1c');rim.addColorStop(.55,'#6a6057');rim.addColorStop(1,'#ecdfc8');
      g.fillStyle=rim;g.fill();g.save();g.clip();
      for(let i=0;i<320;i++){
        g.fillStyle=rand()>.5?'#211d1899':'#fffbde66';
        g.fillRect(rand()*110-55,rand()*110-55,rand()*5,rand()*6);
      }
      const cavity=g.createRadialGradient(-2,-7,13,0,0,39);
      cavity.addColorStop(0,'#07080a');cavity.addColorStop(.6,'#100e0eee');cavity.addColorStop(1,'#17110c00');
      g.fillStyle=cavity;g.fillRect(-60,-60,120,120);g.restore();
    }
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide});
  }
  function stamp(data){
    const [kind,x,y,z,nx,ny,nz]=data;
    const mark=new T.Mesh(quad,materials[kind]);
    const n=new T.Vector3(nx,ny,nz);
    mark.position.set(x,y,z).addScaledVector(n,.009);
    mark.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);
    mark.rotateZ((x+z+y)*5);mark.scale.setScalar([.28,1.13,1.7][kind]);
    group.add(mark);trail.push(mark);
    if(trail.length>32)group.remove(trail.shift());
  }
  function mount(scene,records=[]){
    if(!quad){
      quad=new T.PlaneGeometry();chip=new T.OctahedronGeometry(.055);
      materials=[0,1,2].map(pattern);
      group=new T.Group();group.name='Local surface damage';
      light=new T.PointLight(0x70ebff,0,2.4);group.add(light);
      const bright=new T.MeshBasicMaterial({color:0xc2edff}),dust=new T.MeshBasicMaterial({color:0x98785d});
      for(let i=0;i<18;i++){
        const m=new T.Mesh(chip,bright);m.visible=false;group.add(m);
        particles.push({m,bright,dust,v:new T.Vector3()});
      }
    }
    for(const spot of stains)spot.visible=false;
    for(const mark of trail)group.remove(mark);
    for(const {m} of particles)m.visible=false;
    for(const line of traces)line.visible=false;
    flashTime=light.intensity=beamTime=0;
    if(weapon)weapon.root.visible=false;
    if(beam)beam.visible=false;
    trail=[];root=scene;root.add(group);elapsed=1;
    records.forEach(stamp);
  }
  // Draw the view model with its own depth buffer, keeping muzzle and beam
  // coordinates identical to the world camera even when touching a screen.
  let overlay;
  function drawView(renderer,camera,world){
    const m=weapon?.root;
    if(!m?.visible)return world();
    if(!overlay){
      overlay=new T.Scene();
      const key=new T.DirectionalLight(0xffebd4,2.1);
      key.position.set(-3,5,2);overlay.add(key,new T.HemisphereLight(0xc7def9,0x464851,1.4));
    }
    const clear=renderer.autoClear,stats=renderer.info.autoReset;
    overlay.environment=root.environment;
    overlay.add(m);
    try{
      world();renderer.autoClear=false;renderer.info.autoReset=false;
      renderer.clearDepth();renderer.render(overlay,camera);
    }finally{
      group.add(m);overlay.environment=null;renderer.autoClear=clear;renderer.info.autoReset=stats;
    }
  }
  function surface(ray,range){
    root.updateMatrixWorld(true);
    const caster=new T.Raycaster(ray.origin,ray.direction,.08,range);
    // Skip billboards and animated meshes before raycasting. Sprites
    // require a camera and should never receive a surface decal.
    const surfaces=[];
    root.traverseVisible(o=>{
      if(!o.isMesh||o.isSkinnedMesh||o.userData.transport)return;
      for(let p=o;p;p=p.parent)if(p===group||p.isSkinnedMesh||p.userData.avatar||p.userData.animate)return;
      surfaces.push(o);
    });
    const hits=caster.intersectObjects(surfaces,false);
    const target=hits.find(({object:o})=>o.visible&&o.isMesh&&!o.isSkinnedMesh&&!o.userData.transport&&!o.userData.avatar&&!o.userData.animate&&o.material.depthWrite!==false&&o.material.side!==T.BackSide);
    return target;
  }
  function hit(ray,state,sound,range=55,endpoint,target=surface(ray,range)){
    if(!target?.face)return false;
    const {object,point,face,instanceId}=target;
    if(endpoint)endpoint.copy(point);
    const world=object.matrixWorld.clone();
    if(instanceId!==undefined){const local=new T.Matrix4();object.getMatrixAt(instanceId,local);world.multiply(local)}
    const n=face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(world));
    if(n.dot(ray.direction)>0)n.negate();
    const glass=object.material.userData.glass||object.material.map?.userData.glass||/window|blinds/i.test(object.name);
    const logs=state.damage??={},records=logs[state.floor]??=[];
    const old=records.some(([k,x,y,z])=>k&&Math.hypot(point.x-x,point.y-y,point.z-z)<.56);
    const data=[glass?(old?2:1):0,...point.toArray(),...n.toArray()];
    records.push(data);if(records.length>32)records.shift();stamp(data);
    sound(glass?'glass_panel_break':object.material.metalness>.2?'steel_beam_impact':'concrete_scrape');
    elapsed=0;
    for(const {m,v,bright,dust} of particles){
      m.visible=true;m.material=glass?bright:dust;m.position.copy(point);
      m.scale.set(.28+Math.random(),.3+Math.random()*1.4,.17);
      v.set(Math.random()*3-1.5,Math.random()*3,Math.random()*3-1.5).addScaledVector(n,1.4);
    }
    return glass?'Glass fractured':'Surface chipped';
  }
  function tick(dt){
    beamTime=Math.max(0,beamTime-dt);
    if(beam&&!beamTime)beam.visible=false;
    for(const line of traces)if(line.visible){
      line.material.opacity=Math.max(0,line.material.opacity-dt*7);
      line.visible=line.material.opacity>0;
    }
    if(flashTime>0){flashTime=Math.max(0,flashTime-dt);light.intensity=3.2*(flashTime/.12)**2}
    for(const spot of stains)if(spot.visible&&(spot.life-=dt)<=0)spot.visible=false;
    if(elapsed>.8)return;
    elapsed+=dt;
    for(const {m,v} of particles){
      v.y-=9.8*dt;m.position.addScaledVector(v,dt);m.rotation.z+=dt*8;
      if(elapsed>.78||m.position.y<0)m.visible=false;
    }
  }
  let red,stainMat;
  const stains=[];
  function wound(point){
    red??=new T.MeshBasicMaterial({color:0xa2111c});
    if(!stainMat){
      const c=document.createElement('canvas');c.width=c.height=128;
      const g=c.getContext('2d');g.fillStyle='#650b14';
      for(let i=0;i<135;i++){
        const a=Math.random()*Math.PI*2,d=58*Math.random(),r=(1-d/64)*(2+Math.random()*11);
        g.beginPath();g.ellipse(64+Math.cos(a)*d,64+Math.sin(a)*d,r*1.25,r*.7,a,0,Math.PI*2);g.fill();
      }
      const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
      stainMat=new T.MeshBasicMaterial({map,transparent:true,opacity:.86,depthWrite:false});
    }
    let spot=stains.find(s=>!s.visible);
    if(!spot){
      if(stains.length===32)spot=stains.reduce((a,b)=>a.life<b.life?a:b);
      else{spot=new T.Mesh(quad,stainMat);group.add(spot);stains.push(spot)}
    }
    spot.visible=true;spot.life=67;
    spot.position.set(point.x+Math.random()*.5-.25,.029,point.z+Math.random()*.5-.25);
    spot.rotation.set(-Math.PI/2,0,Math.random()*6);
    spot.scale.set(.7+Math.random()*.4,.52,1);
    elapsed=0;
    for(const {m,v} of particles){
      m.visible=true;m.material=red;m.position.copy(point);m.position.y+=1.16;
      m.scale.set(.4,.55+Math.random(),.31);v.set(Math.random()*3-1.5,Math.random()*2,Math.random()*3-1.5);
    }
  }
  return {mount,hit,tick,wound,pulse,incoming,present,drawView,surface};
})();
