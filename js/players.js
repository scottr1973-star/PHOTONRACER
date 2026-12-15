// Profiles are local to this browser. The story and free drive never share a slot.
function installPlayers(){
  const byId=id=>document.getElementById(id);
  const overlay=byId('startOverlay'),card=byId('players'),picker=byId('playerName');
  const msg=byId('playerInfo'),games=byId('savedGames'),form=byId('newPlayer');
  let profiles=[],token=0,ready=false;
  function back(){
    token++;card.hidden=true;byId('titleScene').hidden=false;
    byId('launchModes').querySelector('button').focus();
  }
  async function refresh(id){
    const request=++token;
    games.replaceChildren();msg.textContent='Checking saves…';
    profiles=await checkpointDB.profiles();
    if(request!==token)return;
    picker.replaceChildren(...profiles.map(p=>new Option(p.name,p.id)));
    picker.value=profiles.some(p=>p.id===id)?id:profiles[0].id;
    const free=modeSelect.value==='city';
    checkpointDB.choose(profiles.find(p=>p.id===picker.value),free);
    const records=await checkpointDB.read();
    if(request!==token)return;
    const entries=Object.entries(records).filter(([,row])=>row?.story&&row.state?.hp&&row.position?.length===3);
    msg.textContent=entries.length?'Saved on this device. Choose a game to continue.':'No saves yet for this player in this mode.';
    function add(label,row){
      const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=label;
      b.onclick=async()=>{
        if(started||request!==token)return;
        if(row&&row!==records.auto&&records.auto&&!confirm('Load this slot and replace this player’s autosave?'))return;
        if(!row&&records.auto&&!confirm('Start over and replace this player’s autosave? Manual slots will stay intact.'))return;
        token++;
        beginGameOnce();
        if(row){
          if(!await shift.travel(row.state.floor,'door',row)){
            alert('Unable to restore this save. Returning to the game menu.');
            location.reload();return;
          }
        }else await shift.save();
        ready=true;
      };
      games.append(b);
    }
    for(const [key,row] of entries){
      const when=row.savedAt?new Date(row.savedAt).toLocaleString():'Earlier save';
      add((key==='auto'?'Continue':'Slot '+key)+' · '+row.state.floor+' · '+when,row);
    }
    add('New game');
  }
  function open(){
    if(!modeRegistry.get(modeSelect.value)?.city)return beginGameOnce();
    byId('titleScene').hidden=overlay.querySelector('.launchCard').hidden=true;
    card.hidden=false;
    byId('playerTitle').textContent=modeSelect.value==='city'?'Factory Free Drive':'Cascade';
    refresh(checkpointDB.selected());
  }
  picker.onchange=()=>refresh(picker.value);
  byId('backToGames').onclick=back;
  card.addEventListener('keydown',e=>{if(e.key==='Escape')back()});
  form.onsubmit=async e=>{
    e.preventDefault();
    const field=byId('newName'),submit=form.querySelector('button');
    if(submit.disabled)return;
    submit.disabled=true;
    try{
      const player=await checkpointDB.create(field.value);field.value='';
      if(!started&&!card.hidden)await refresh(player.id);
    }catch(err){msg.textContent=err.message}
    finally{submit.disabled=false}
  };
  const canSave=()=>ready&&started&&activeMode.city&&!shift.loading&&shift.read()?.hp>0;
  const autosave=()=>{if(canSave())shift.save()};
  window.setInterval(()=>{if(!paused&&!document.hidden)autosave()},30000);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)autosave()});
  window.addEventListener('pagehide',autosave);
  const status=byId('playerStatus');
  byId('saveNow').onclick=async()=>{
    if(!canSave()){status.textContent='Finish loading or recover before saving.';return}
    const result=await shift.save();
    status.textContent=result?checkpointDB.name+' • Saved to '+result:'Save failed. Check browser storage.';
  };
  byId('changePlayer').onclick=async()=>{
    if(activeMode.city){
      if(!canSave()||!await shift.save()){
        status.textContent='Could not save. Resume before changing players.';return;
      }
    }
    ready=false;location.reload();
  };
  function pause(){
    byId('saveNow').hidden=!activeMode.city;
    byId('changePlayer').textContent=activeMode.city?'Save & change player':'Game menu';
    status.textContent=activeMode.city?checkpointDB.name+'  /  '+(activeMode.free?'Free drive':'Cascade'):'';
  }
  return {open,pause};
}
