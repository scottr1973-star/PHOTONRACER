// Surface-local impact graphics. Shared across active scenes with a bounded history.
const shiftImpacts=(()=>{
  let root,quad,chip,group,particles=[],trail=[],materials=[],elapsed=0;
  const T=THREE;
  function pattern(kind){
    const c=document.createElement('canvas');c.width=c.height=256;
    const g=c.getContext('2d');g.translate(128,128);
    let seed=65;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    const glass=kind!==0;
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
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide});
  }
  function stamp(data){
    const [kind,x,y,z,nx,ny,nz]=data;
    const mark=new T.Mesh(quad,materials[kind]);
    const n=new T.Vector3(nx,ny,nz);
    mark.position.set(x,y,z).addScaledVector(n,.009);
    mark.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);
    mark.rotateZ((x+z+y)*5);mark.scale.setScalar([.59,1.13,1.7][kind]);
    group.add(mark);trail.push(mark);
    if(trail.length>32)group.remove(trail.shift());
  }
  function mount(scene,records=[]){
    if(!quad){
      quad=new T.PlaneGeometry();chip=new T.OctahedronGeometry(.055);
      materials=[0,1,2].map(pattern);
      group=new T.Group();group.name='Local surface damage';
      const bright=new T.MeshBasicMaterial({color:0xc2edff}),dust=new T.MeshBasicMaterial({color:0x98785d});
      for(let i=0;i<18;i++){
        const m=new T.Mesh(chip,bright);m.visible=false;group.add(m);
        particles.push({m,bright,dust,v:new T.Vector3()});
      }
    }
    for(const mark of trail)group.remove(mark);
    for(const {m} of particles)m.visible=false;
    trail=[];root=scene;root.add(group);elapsed=1;
    records.forEach(stamp);
  }
  function hit(ray,state,sound,range=55){
    root.updateMatrixWorld(true);
    const caster=new T.Raycaster(ray.origin,ray.direction,.08,range);
    // Skip billboards and animated meshes before raycasting. Sprites
    // require a camera and should never receive a surface decal.
    const surfaces=[];
    root.traverseVisible(o=>{
      if(o.isMesh&&!o.isSkinnedMesh&&o.parent!==group&&!o.userData.avatar&&!o.userData.animate&&!o.userData.transport)surfaces.push(o);
    });
    const hits=caster.intersectObjects(surfaces,false);
    const target=hits.find(({object:o})=>o.visible&&o.isMesh&&!o.isSkinnedMesh&&!o.userData.transport&&!o.userData.avatar&&!o.userData.animate&&o.material.depthWrite!==false&&o.material.side!==T.BackSide);
    if(!target?.face)return false;
    const {object,point,face,instanceId}=target;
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
    if(elapsed>.8)return;
    elapsed+=dt;
    for(const {m,v} of particles){
      v.y-=9.8*dt;m.position.addScaledVector(v,dt);m.rotation.z+=dt*8;
      if(elapsed>.78||m.position.y<0)m.visible=false;
    }
  }
  let red;
  function wound(point){
    red??=new T.MeshBasicMaterial({color:0x902128});
    elapsed=0;
    for(const {m,v} of particles){
      m.visible=true;m.material=red;m.position.copy(point);m.position.y+=1.16;
      m.scale.set(.34,.52,.25);v.set(Math.random()*2-1,Math.random(),Math.random()*2-1);
    }
  }
  return {mount,hit,tick,wound};
})();
