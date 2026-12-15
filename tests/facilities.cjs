const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const T=require('../js/three.min.js');
const source=fs.readFileSync('index.html','utf8');
const collision=source.slice(source.indexOf('function segmentHitsObstacle('),source.indexOf('function sweptHitsObstacle('));
const {privacyDoor,segmentHitsObstacle,voiceCast,shiftLines}=vm.runInNewContext(
  ['fixtures','lines'].map(file=>fs.readFileSync('js/'+file+'.js','utf8')).join('\n')+
  '\n'+collision+'\n({privacyDoor,segmentHitsObstacle,voiceCast,shiftLines})');
for(const width of [1.15,1.20]){
  const parent=new T.Group(),mat=new T.MeshBasicMaterial();
  const d=privacyDoor(T,parent,0,0,width,2.05,mat,mat);
  const a={x:0,z:1},b={x:0,z:-1};
  for(let i=0;i<6;i++){
    assert(segmentHitsObstacle(a,b,d.block,.35));
    d.open=true;d.update(.1);assert(segmentHitsObstacle(a,b,d.block,.35));
    d.update(.4);assert(!segmentHitsObstacle(a,b,d.block,.35));
    assert(!segmentHitsObstacle(b,a,d.block,.35));
    d.open=false;d.update(.5);
    assert(segmentHitsObstacle(b,a,d.block,.35));
  }
}
const female=new Set(['Nurse Elena','Organizer','Mara','Dispatch','Reception','Nina','Crew member']);
const seen=new Set();
for(const [id,who,line] of shiftLines){
  assert.equal(voiceCast[who],female.has(who)?'Zira':'David');
  assert(!seen.has(id));seen.add(id);
  const data=fs.readFileSync('audio/12_dialogue/'+id+'.wav');
  assert(data.length>2000&&data.toString('ascii',0,4)==='RIFF');
  assert.equal(shiftLines.filter(r=>r[1]===who&&r[2]===line).length,1);
}
assert.notDeepEqual(fs.readFileSync('audio/12_dialogue/worker.wav'),fs.readFileSync('audio/12_dialogue/worker2.wav'));
console.log('12 two-way stall cycles and',seen.size,'cast assignments passed');
