const T=require('../js/three.min.js'),fs=require('fs'),assert=require('assert');
eval(fs.readFileSync('js/roster.js','utf8'));
const pack=id=>rosterData(new Uint8Array(fs.readFileSync('images/players/rig/'+id+'.glb')).buffer);
const clips=rosterClips(T,pack('motion'));
for(const id of ['jax','sable','dante','kira','maya','marcus','victor']){
  const model=pack(id),body=rosterBody(T,model,null,x=>x);
  const height=model.doc.accessors[3].max[1];
  const original=body.geometry.attributes.position;
  projectPortrait(T,body,id,height,null);
  const {portrait,position,uv}=body.geometry.attributes;
  assert(portrait.array.every(Number.isFinite));
  let jaw=0;
  for(let i=0;i<position.count;i++){
    const depth=1-original.getY(i)/height;
    const joint=body.geometry.attributes.skinIndex.getX(i);
    if([0,19,37].includes(joint)&&uv.getY(i)>.42&&uv.getY(i)<.526){
      const s=uv.getX(i),offset=Math.abs(s-(s>.75?.807:.557));
      assert(offset>.056||offset<.029,id+' trouser edge');
    }
    if(depth>.13&&depth<.145&&uv.getX(i)<.5&&original.getZ(i)>.024*height){
      assert(position.getY(i)>original.getY(i),id+' chin profile');
      if(Math.abs(original.getX(i))<.014*height)assert(portrait.getZ(i)>.9,id+' chin coverage');
      jaw++;
    }
    if(depth>.16)assert.equal(portrait.getZ(i),0);
  }
  assert(jaw>0,id+' jaw vertices');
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
  mixer.stopAllAction();
  for(const clip of [clips.walk_ik_locked,clips.run_candidate]){
    const act=mixer.clipAction(clip).reset().play();
    for(let i=0;i<120;i++){
      pose(1/60,{tracking:i>=30,attack:i>=60?{move:{kind:'left'},phase:(i-60)/30}:null},0);
      for(const elbow of joints.slice(4))assert(Math.abs(elbow.rotation.x)<1.78,id+' guard flexion');
      if(i===90){
        assert(Math.abs(joints[2].rotation.x+1.49)<.01);
        assert(Math.abs(joints[4].rotation.x+.16)<.01);
      }
    }
    act.stop();
  }
}
const player=pack('scott');
const playerClips=rosterClips(T,player,['idle','walk_backward','walk_ik_locked','run_candidate','crouch']);
assert.equal(Object.keys(playerClips).length,5);
const avatar=rosterBody(T,player,null,x=>x);
assert.equal(avatar.skeleton.bones.length,41);
for(const hand of ['left','right']){
  const sample=t=>{
    const body=rosterBody(T,player,null,x=>x);
    const joints=['Chest','L_UpperArm','R_UpperArm','L_Forearm','R_Forearm','Spine','Head','L_Clavicle','R_Clavicle'].map(n=>body.getObjectByName(n));
    playerUpperBody(joints,{phase:0,strike:1-t,hand},0);
    return body.getObjectByName(hand==='left'?'L_Hand':'R_Hand').getWorldPosition(new T.Vector3());
  };
  const guard=sample(.18),contact=sample(.38),recover=sample(.81);
  assert(Math.abs(contact.x)<.07&&contact.z-guard.z>.22);
  assert(Math.abs(contact.y-guard.y)<.17&&recover.z<guard.z);
}
console.log('Seven VT_R02 rigs, bind matrices, morphs and 336 animated bounds verified');
