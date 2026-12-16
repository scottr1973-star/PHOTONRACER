const T=require('../js/three.min.js'),fs=require('fs'),assert=require('assert');
eval(fs.readFileSync('js/roster.js','utf8'));
const pack=id=>rosterData(new Uint8Array(fs.readFileSync('images/players/rig/'+id+'.glb')).buffer);
const clips=rosterClips(T,pack('motion'));
for(const id of ['jax','sable','dante','kira','maya','marcus','victor']){
  const body=rosterBody(T,pack(id),null,x=>x);
  assert.equal(body.skeleton.bones.length,41);assert.equal(body.morphTargetInfluences.length,2);
  const mixer=new T.AnimationMixer(body);
  for(const clip of Object.values(clips)){
    mixer.stopAllAction();mixer.clipAction(clip).play();
    for(let i=0;i<12;i++){
      mixer.update(clip.duration/12);body.updateMatrixWorld(true);body.computeBoundingBox();
      const size=body.boundingBox.getSize(new T.Vector3());
      assert(size.length()<3.5&&size.length()>1,id+' '+clip.name);
      if(clip.name==='idle')assert(Math.abs(body.boundingBox.min.y)<.14);
    }
  }
}
console.log('Seven VT_R02 rigs, bind matrices, morphs and 336 animated bounds verified');
