// A transaction writes a complete snapshot. Keep R09 localStorage as an offline fallback.
const checkpointDB=(()=>{
  const legacy='photon.cascade.v1';
  let opening;
  function open(){
    if(!opening)opening=new Promise((resolve,reject)=>{
      const request=indexedDB.open('moonskai.photon.cascade',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('checkpoints');
      request.onblocked=()=>reject(Error("Storage blocked"));
      request.onerror=()=>reject(request.error||Error('Storage unavailable'));
      request.onsuccess=()=>{
        const db=request.result;
        db.onversionchange=()=>{db.close();opening=null};
        resolve(db);
      };
    }).catch(error=>{opening=null;throw error});
    return opening;
  }
  const first={id:'default',name:'Player 1'};
  let player=first,drive=false;
  const prefix=()=> (player.id===first.id?'':'player/'+player.id+'/')+(drive?'drive/':'');
  const backup=p=>p?legacy+'.'+p:legacy;
  function choose(profile,free=false){
    player=profile;drive=free;
    try{localStorage.setItem(legacy+'.selected',player.id)}catch{}
  }
  function selected(){
    try{return localStorage.getItem(legacy+'.selected')||first.id}catch{return first.id}
  }
  async function put(key,value){
    const db=await open();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('checkpoints','readwrite');
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
      tx.objectStore('checkpoints').put(value,key);
    });
  }
  async function profiles(){
    const all=new Map([[first.id,first]]);
    try{for(const p of JSON.parse(localStorage.getItem(legacy+'.players')||'[]'))all.set(p.id,p)}catch{}
    try{
      const db=await open();
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('checkpoints','readonly');
        tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
        const req=tx.objectStore('checkpoints').openCursor(IDBKeyRange.bound('profile/','profile/\uffff'));
        req.onsuccess=()=>{const c=req.result;if(c){all.set(c.value.id,c.value);c.continue()}};
      });
    }catch{}
    return [...all.values()];
  }
  async function create(name){
    name=name.trim().replace(/\s+/g,' ');
    if(!name||name.length>24)throw Error('Enter a player name of up to 24 characters.');
    const list=await profiles();
    if(list.some(p=>p.name.toLowerCase()===name.toLowerCase()))throw Error('Choose that player above or use another name.');
    const profile={name,id:crypto.randomUUID()};
    let ok=false;
    try{await put('profile/'+profile.id,profile);ok=true}catch{}
    try{localStorage.setItem(legacy+'.players',JSON.stringify([...list,profile]));ok=true}catch{}
    if(!ok)throw Error('Cannot store a new player in this browser.');
    return profile;
  }
  async function write(data,slot='auto'){
    const p=prefix();
    const snapshot=JSON.parse(JSON.stringify({...data,savedAt:Date.now(),version:3,player:player.id}));
    let fallback=false;
    if(slot==='auto')try{localStorage.setItem(backup(p),JSON.stringify(snapshot));fallback=true}catch{}
    try{await put(p+slot,snapshot);return 'IndexedDB'}catch{return fallback?'Local backup':null}
  }
  async function read(){
    const p=prefix(),records={};
    try{
      const db=await open();
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('checkpoints','readonly');
        tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
        for(const key of ['auto','A','B','C']){
          const req=tx.objectStore('checkpoints').get(p+key);
          req.onsuccess=()=>{if(req.result)records[key]=req.result};
        }
      });
    }catch{}
    let old;
    try{old=JSON.parse(localStorage.getItem(backup(p)))}catch{}
    if(old?.state&&old.story&&(!records.auto||(old.savedAt||0)>records.auto.savedAt))records.auto=old;
    return records;
  }
  return {read,write,create,choose,profiles,selected,get name(){return player.name}};
})();
