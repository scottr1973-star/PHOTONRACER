// The ray and luminous volume share one endpoint, including near walls.
function photonReach(origin,dir,actors,clear,limit=91){
  const end=origin.clone();
  let target=null;
  for(const a of actors){
    if(a.kind!=='robot'||a.mesh?.visible===false)continue;
    const x=a.pos.x-origin.x,z=a.pos.z-origin.z,t=x*dir.x+z*dir.z;
    const chord=(a.radius+.065)**2-(x*dir.z-z*dir.x)**2;
    if(t<0||chord<0)continue;
    const front=Math.max(0,t-Math.sqrt(chord));
    if(front<limit){limit=front;target=a}
  }
  const at=d=>end.copy(origin).addScaledVector(dir,d);
  let hit=!!target;
  if(!clear(origin,at(limit),.065)){
    let lo=0;hit=true;target=null;
    for(let i=0;i<12;i++){
      const mid=(lo+limit)/2;
      if(clear(origin,at(mid),.065))lo=mid;else limit=mid;
    }
    limit=lo;
  }
  return {end:at(limit),distance:limit,target,hit};
}
function createPhotonBeam(T,scene){
  const root=new T.Group(),strand=new T.Group(),flare=new T.Group();
  root.add(strand,flare);root.visible=false;scene.add(root);
  const tube=new T.CylinderGeometry(1,1,1,12,1,true).rotateX(Math.PI/2);
  const orb=new T.SphereGeometry(1,10,7);
  for(const [r,color,opacity] of [[.047,0xe3ffff,1],[.099,0x00eeff,.74],[.16,0x00caff,.28],[.27,0x009aff,.1]]){
    const mat=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
    const core=new T.Mesh(tube,mat);core.scale.set(r,r,1);strand.add(core);
    const glow=new T.Mesh(orb,mat);glow.scale.setScalar(r*2.2);flare.add(glow);
    const emitter=glow.clone();emitter.scale.multiplyScalar(.72);root.add(emitter);
  }
  const start=new T.Vector3();
  return {stop(){root.visible=false},fire(ship,actors,clear,now){
    const trace=photonReach(ship.pos,ship.dir,actors,clear);
    const nose=Math.min(1.85,trace.distance);
    start.copy(ship.pos).addScaledVector(ship.dir,nose);start.y=1;
    root.position.copy(start);root.visible=true;trace.end.y=1;
    const length=trace.distance-nose;
    if(length>.001)root.lookAt(trace.end);
    const pulse=1+.082*Math.sin(now*.055);
    strand.scale.set(pulse,pulse,length);strand.position.z=length/2;
    flare.visible=trace.hit;flare.position.z=length;flare.scale.setScalar(pulse);
    if(trace.target)trace.target.wait=Math.max(4,trace.target.wait||0);
    return trace.target;
  }};
}
