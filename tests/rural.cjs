const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const use=vm.runInNewContext(fs.readFileSync('js/rural.js','utf8')+'\nruralUse');
let s={flags:{},credits:0,water:0,parts:0,med:0},saved,choice;
const speech=[];
function visit(id){
  choice=null;
  use('R-B'+id,s,(_,text,actions)=>{choice=actions?.[0][1]},()=>saved=JSON.stringify(s),
    null,null,null,(who,line)=>{assert(['Nurse Elena','Organizer'].includes(who));speech.push(line)});
  choice?.();
}
visit('08-L0-R3');
assert.equal(s.water,0);
visit('05-L0-R2');
visit('08-L0-R3');
assert.equal(s.water,0);
assert.equal(s.credits,18);
assert.equal(new Set(speech).size,3);
visit('06-L0-R3');
assert.equal(s.parts,2);
visit('03-L0-R1');
assert.equal(s.med,1);
assert.equal(s.parts,0);
assert.equal(s.credits,53);
s=JSON.parse(saved);
for(const id of ['05-L0-R2','08-L0-R3','06-L0-R3','03-L0-R1'])visit(id);
assert.equal(JSON.stringify(s),saved);
visit('03-L0-R2');visit('03-L0-R3');
assert(!s.flags.clinicDelivered&&!s.flags.clinicCase);
visit('03-L0-R4');visit('03-L0-R3');
s=JSON.parse(saved);assert(s.flags.clinicCase);
visit('03-L0-R2');assert(!s.flags.clinicCase&&s.flags.clinicDelivered);
visit('03-L0-R1');assert.equal(s.credits,98);assert.equal(s.med,2);
s=JSON.parse(saved);
for(const room of [1,2,3,4])visit('03-L0-R'+room);
assert.equal(s.credits,98);assert.equal(s.med,2);assert(!s.flags.clinicCase);
console.log('Rural relief, clinic and one-time supply rewards passed');
