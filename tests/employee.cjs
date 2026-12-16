// Regression coverage for player choices that share a checkpoint.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const {employeeKit,lobbyInteraction}=vm.runInNewContext(fs.readFileSync('js/employee.js','utf8')+'\n({employeeKit,lobbyInteraction})');
const f={},state={flags:f,hp:40,med:0};
let buttons,travelled;
function choose(title){
  const option=buttons.find(([name])=>name.startsWith(title));
  assert(option,title);option[1]();
}
const dialog=(name,text,choices=[])=>{buttons=choices};
const save=()=>JSON.parse(JSON.stringify(state));
const visit=k=>{
  buttons=[];
  assert(lobbyInteraction({k,f,state,save,dialog,say:()=>{},speak:()=>{},
    mark:key=>f[key]=true,travel:id=>travelled=id,offer:(line,title,fn)=>buttons=[[title,fn]]}));
};
visit('admin');assert.equal(travelled,undefined);
visit('watch');assert.equal(buttons.length,0);
visit('welcome');choose('Collect');visit('admin');assert.equal(travelled,'G');
visit('production');assert.equal(travelled,'factory');
visit('exit');assert.equal(travelled,'R01');
f.breach=true;
visit('exit');assert.equal(travelled,'A');
visit('watch');choose('Collect');
visit('injured');assert.equal(f.aided,undefined);
visit('aidCase');choose('Take');visit('aidCase');assert.equal(buttons.length,0);
visit('injured');choose('Use');visit('injured');assert.equal(buttons.length,0);
assert.equal(state.med,1);visit('watch');choose('Accept');
employeeKit.open({state,dialog,save,report(){}});
choose('Protective');choose('Wear');assert(save().flags.armored);
choose('Protective');choose('Remove');assert(!f.armored);
choose('First aid');choose('Treat');
assert.equal(state.hp,95);assert.equal(state.med,0);
assert(!buttons.some(([title])=>title.startsWith('Photon emitter')));
f.emitter=true;state.charge=2;state.cells=6;
let changes=0;
employeeKit.open({state,dialog,save,sync(){changes++}});
choose('Photon emitter');assert(save().flags.equipped);
choose('Fists');assert(!save().flags.equipped);assert.equal(changes,2);
choose('Cyan');assert.equal(save().emitterStyle,'cyan');assert(f.equipped);
choose('Fists');assert(!f.equipped);
visit('calibrate');assert.equal(buttons.length,0);
f['repair kit']=true;visit('calibrate');choose('Install');
visit('calibrate');assert.equal(buttons.length,0);assert.equal(state.med,1);
visit('vehicleQA');assert(save().flags.inspected);
assert(f.badge&&f.radio&&f.aided&&f.pass);
console.log('Lobby access, rescue, medical supplies, vest, robot and QA choices passed.');
