// A transaction writes a complete snapshot. Keep R09 localStorage as an offline fallback.
const checkpointDB=(()=>{
  const legacy='photon.cascade.v1';
  let opening;
  function open(){
    if(!opening)opening=new Promise((resolve,reject)=>{
      const request=indexedDB.open('moonskai.photon.cascade',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('checkpoints');
      request.onerror=request.onblocked=()=>reject(request.error||Error('Storage unavailable'));
      request.onsuccess=()=>{
        const db=request.result;
        db.onversionchange=()=>{db.close();opening=null};
        resolve(db);
      };
    }).catch(error=>{opening=null;throw error});
    return opening;
  }
  async function write(data,slot='auto'){
    const snapshot=JSON.parse(JSON.stringify({...data,savedAt:Date.now(),version:2}));
    let fallback=false;
    if(slot==='auto')try{localStorage.setItem(legacy,JSON.stringify(snapshot));fallback=true}catch{}
    try{
      const db=await open();
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('checkpoints','readwrite');
        tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
        tx.objectStore('checkpoints').put(snapshot,slot);
      });
      return 'IndexedDB';
    }catch{return fallback?'Local backup':null}
  }
  async function read(){
    const records={};
    try{
      const db=await open();
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('checkpoints','readonly');
        tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
        const cur=tx.objectStore('checkpoints').openCursor();
        cur.onsuccess=()=>{const c=cur.result;if(c){records[c.key]=c.value;c.continue()}};
      });
    }catch{}
    let old;
    try{old=JSON.parse(localStorage.getItem(legacy))}catch{}
    if(old?.state&&old.story&&(!records.auto||(old.savedAt||0)>records.auto.savedAt)){
      records.auto=old;
    }
    return records;
  }
  return {read,write};
})();
