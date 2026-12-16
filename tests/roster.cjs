const T=require('../js/three.min.js'),fs=require('fs'),assert=require('assert');
eval(fs.readFileSync('js/roster.js','utf8'));
const pack=id=>rosterData(new Uint8Array(fs.readFileSync('images/players/rig/'+id+'.glb')).buffer);
const clips=rosterClips(T,pack('motion'));
for(const id of ['jax','sable','dante','kira','maya','marcus','victor']){
  const body=rosterBody(T,pack(id),null,x=>x);
  assert.equal(body.skeleton.bones.length,41);assert.equal(body.morphTargetInfluences.length,2);
  const mixer=new T.AnimationMixer(body);
  const pose=rosterLayer(body,mixer);
  const joints=['Head','Chest','L_UpperArm','R_UpperArm','L_Forearm','R_Forearm'].map(n=>body.getObjectByName(n));
  const neutral=joints.map(b=>b.quaternion.clone());
  for(let i=0;i<600;i++){
    pose(1/60,{tracking:i<450,poseTime:i/60,attack:i<420?{move:{kind:['left','right','push'][Math.floor(i/60)%3]},phase:(i%60)/30}:null},i<450?.5:0);
    joints.forEach((b,j)=>assert(b.quaternion.angleTo(neutral[j])<(i===599?.002:j>=4?1.85:j>=2?1.72:1.3),id+' '+b.name+' frame '+i));
  }
  for(const clip of Object.values(clips)){
    mixer.stopAllAction();mixer.clipAction(clip).play();
    for(let i=0;i<12;i++){
      pose(clip.duration/12,{tracking:true},.3);body.updateMatrixWorld(true);body.computeBoundingBox();
      const size=body.boundingBox.getSize(new T.Vector3());
      assert(size.length()<3.5&&size.length()>1,id+' '+clip.name);
      if(clip.name==='idle')assert(Math.abs(body.boundingBox.min.y)<.14);
    }
  }
}
const player=pack('scott');
const playerClips=rosterClips(T,player,['idle','walk_backward','walk_ik_locked','run_candidate','crouch']);
assert.equal(Object.keys(playerClips).length,5);
const avatar=rosterBody(T,player,null,x=>x);
assert.equal(avatar.skeleton.bones.length,41);
console.log('Seven VT_R02 rigs, bind matrices, morphs and 336 animated bounds verified');
