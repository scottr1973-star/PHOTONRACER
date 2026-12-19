// Shared interactions and campaign state for the original Cascade and annex.
const shift=(()=>{
  const factorySites=[
    ['calibrate','Service robot cradle',116.85,-76],['vehicleQA','Inspect vehicle',116.85,-69],
    ['wing','Public lobby',117.9,-55],['tools','Parts locker',-95,-97.99],
    ['bench','Service bench',-87.6,-92],['cargo','Inspect consignment',108,113],
    ['tech','Talk to Luis',-43,-46],['security','Talk to security',-40,-55],['north','Gate 01 • Waterfront',60,-117.8]
  ].map(([key,name,x,z])=>({key,name,x,z}));
  const factoryByKey=Object.fromEntries(factorySites.map(s=>[s.key,s]));
  const el=id=>document.getElementById(id);
  const pos=()=>city.walkPos;
  const distance=(a,b=pos())=>Math.hypot(a.x-b.x,a.z-b.z);
  const current=()=>activeMode?.story&&cityReady()&&city.walking&&!city.mapOpen;
  let state,zone,ui,modal,prompt,status,tools,worker,busy=false,generation=0,clock=0,feedback='',until=0;
  const hash=(seed,key)=>Array.from(key).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,seed);
  function gateDrive(){
    if(!activeMode.story||!cityReady()||city.walking||zone||busy||!state||Math.hypot(player.pos.x-60,player.pos.z+118)>9)return false;
    if(!['return','done'].includes(cascade.snapshot().phase)){cityTell('Reset the Q1 rover first.');return true}
    if(player.speed>.3){cityTell('Stop at Gate 01 to enter the industrial park.');return true}
    citySetWalking(true);city.walkPos.set(60,0,-115);
    travel('R01','personal');return true;
  }
  function campaign(seed){
    const pick=(id,list)=>list[hash(seed,id)%list.length];
    return {seed,hp:100,med:0,cells:6,charge:3,flags:{},floor:'factory',
      loot:{[pick('G:records',['desk','records','meeting'])]:'dispatch log',
        [pick('B:parts',['parts','fan','heat'])]:'regulator',
        [pick('L:data',['archive','cad','scope'])]:'signal trace',
        aid:'medical kit',cargo:'cargo manifest',tools:'repair kit'},
      encounters:Object.fromEntries(['B','L'].map(id=>[id,{side:pick(id+':aisle',[-1,1]),hp:id==='B'?2:3}]))};
  }
  let voiced=true,voiceClip,talker,spokenAt=0;
  function quiet(){
    if(voiceClip){voiceClip.pause();voiceClip=null}
    window.speechSynthesis?.cancel();
  }
  function converse(){
    if(talker&&(zone?.people.includes(talker)||!zone)){
      const elapsed=performance.now()*.001-spokenAt;
      talker.userData.animate(pos(),clock+elapsed,false,elapsed<4.5);
    }
  }
  function speak(who,line){
    if(state)state.lastMessage=who+' • '+line;
    note(who+'  /  '+line);until=clock+5;
    if(!voiced||document.hidden)return;
    quiet();spokenAt=performance.now()*.001;
    const matches=row=>row[1]===who&&row[2]===line;
    const recorded=recordedShiftLines.find(matches);
    const clip=recorded||shiftLines.find(matches);
    if(clip){
      const audio=voiceClip=new Audio('audio/12_dialogue/'+(recorded?'recorded/':'')+clip[0]+'.wav');
      if(!zone&&who==='Security'&&factoryView?.officer){
        const duty=factoryView.officer.userData;
        audio.addEventListener('playing',()=>{
          if(audio===voiceClip)duty.talkingUntil=performance.now()/1000+(audio.duration||3)-audio.currentTime;
        });
        audio.addEventListener('pause',()=>{if(audio===voiceClip)duty.talkingUntil=0});
      }
      audio.addEventListener('loadedmetadata',()=>{
        if(audio===voiceClip&&Number.isFinite(audio.duration))until=Math.max(until,clock+audio.duration);
      },{once:true});
      audio.volume=.72;audio.play().catch(()=>{if(audio===voiceClip)synthesize(who,line)});
    }else synthesize(who,line);
  }
  function synthesize(who,line){
    if(!window.speechSynthesis)return;
    const voice=new SpeechSynthesisUtterance(line);voice.lang='en-US';voice.rate=.99;
    voice.pitch=who==='Luis'?.88:1.04;voice.volume=.8;
    // Prefer the cast voice, then any installed English voice or the device default.
    const local=speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.startsWith('en'));
    const preferred=voiceCast[who];
    const male=['Mechanic','Luis','Security','Scott','Employee'].includes(who);
    const match=local.find(v=>preferred&&v.name.includes(preferred))||
      (male?local.find(v=>/\b(David|Mark|Guy|Daniel|Alex|Aaron|Fred|James|Thomas|Jack)\b/i.test(v.name)):local.find(v=>v.default)||local[0]);
    if(male&&!match)return;
    if(match)voice.voice=match;
    if(speechSynthesis.paused)speechSynthesis.resume();
    speechSynthesis.cancel();speechSynthesis.speak(voice);
  }
  function sound(name,volume){shiftAudio.play(name,volume)}
  function soundCrash(){
    if(state.floor==='A')sound('lobby_truck_crash',.62);
    else{
      sound('vehicle_collision_metal',.33);sound('glass_panel_break',.22);
      shiftAudio.play('steel_beam_impact',.34,.65);
    }
  }
  function install(part,solid,sign,label,dark,steel,yellow,cool,cargoUnit,worn,wallFace,brand,fixtures){
    const box=(id,x,y,z,w,h,d,m)=>{solid(id,x,z,w,d);part(x,y,z,w,h,d,m)};
    // A short airlock at the eastern perimeter, inside the original bounds.
    part(118.38,1.55,-55,.2,3.1,3.8,dark);
    for(const s of [-1,1]){
      part(118.18,1.5,-55+s*1.74,.25,3,.16,cool);
      part(118.24,1.42,-55+s*.8,.18,2.84,1.55,steel);
    }
    fixtures.panel('doubleDoor',118.046,1.42,-55,3.16,-Math.PI/2);
    sign(label('MAIN LOBBY  /  00','RECEPTION   •   LIFTS','#89ffed'),118.04,3.38,-55,4,.74,-Math.PI/2);
    // Preserve the original assembly aisles. Use the eastern wall for final inspection.
    for(const [z,title] of [[-82,'01  /  Components'],[-76,'02  /  Robotics'],[-69,'03  /  Vehicle QA']]){
      box('inspection '+z,117.82,.14,z,1.24,.28,4.9,dark);
      part(117.14,.235,z,.08,.06,4.93,cool);
      sign(label(title,'Q2   •   ASSEMBLY','#a5fff1'),116.98,3.86,z,4.1,.68,-Math.PI/2);
      if(z===-69)wallFace('images/vehicles_and_ships/cyan/PR_SHIP_01_cyan_left_side_nose_left.png',117.07,1.59,z,4.96,2.62,-Math.PI/2,true);
      else fixtures.panel(z===-82?'testBench':'robot',117.09,.29,z,z===-82?2.9:2.69,-Math.PI/2);
    }
    factoryView.serviceChest(-90.12,-98.94,yellow,-Math.PI/2);
    solid('maintenance tools',-90.12,-98.94,1.56,.86);
    // Second work surface, rolling parts chest and vise.
    box('service bench',-87.45,.49,-92,1.3,.98,4,dark);
    part(-87.45,1,-92,1.45,.09,4.12,steel);
    for(let i=0;i<5;i++){
      part(-88.13,.18+i*.16,-92,.08,.14,3.75,yellow);
      part(-88.19,.21+i*.16,-92,.07,.035,1.22,steel);
    }
    for(const dz of [0,.32])part(-87.6,1.23,-93.35+dz,.5,.36,.14,dark);
    for(let i=0;i<4;i++)part(-87.4,1.15,-91.8+i*.36,.58,.2,.29,steel);
    sign(label('SERVICE','MODULE BENCH','#ffc252'),-86.59,2.12,-92,2.8,.65,-Math.PI/2);
    // Walk-in freight body in the fourth existing loading bay.
    for(const s of [-1,1]){
      box('bay4 side',108+s*1.92,1.62,110,.14,3.24,13,steel);
      for(let z=104;z<116;z+=1.5)part(108+s*1.81,1.57,z,.09,3.14,.09,dark);
      for(let z=106;z<=114;z+=4){
        const x=108+s*1.32;
        solid('bay4 pallet',x,z,.94,2.1);
        part(x,.13,z,.94,.11,2.1,worn);
        cargoUnit(x,.19,z,.89,z===110?1.73:1.22,2,z===106?1:z===110?3:2);
        if(z!==110)for(const dz of [-.62,.62])part(x,1.41,z+dz,.89,.045,.075,yellow);
        for(const h of [.2,2.5])part(108+s*1.78,h,z,.07,.09,4,worn);
      }
    }
    part(108,.035,110,3.74,.07,13,steel);
    part(108,3.25,110,4,.15,13,dark);
    box('bay4 bulkhead',108,1.6,116.5,3.9,3.2,.15,dark);
    for(const z of [105,109,113])part(108,3.13,z,.4,.07,2,cool);
    sign(label('BAY 04','CARGO RECORDS','#ffc252'),108,2.2,116.37,2.85,.66,Math.PI);
    sign(label('04  /  FREIGHT','INSPECTION','#ffc252'),108,3.28,103.4,3.8,.56,Math.PI);
    part(108.85,1.25,114,.05,.66,.46,yellow);
    sign(label('MANIFEST  04','WATERFRONT   /   07:15','#ffcc7b'),108.81,1.25,114,.66,.35,-Math.PI/2);
    wallFace(brand+'department_signage/branded_shipping_weathered.png',108,1.3,116.39,3,.74,Math.PI);
    for(const side of [-1,1]){
      part(108+side*1.96,1.62,103.45,.18,3.26,.17,worn);
      for(let i=0;i<9;i++)part(108+side*1.96,.21+i*.35,103.35,.16,.15,.04,yellow);
    }
    if(ui)return;
    ui=document.createElement('div');ui.id='campaign';
    ui.innerHTML='<img id="workGlove" alt="" src="images/06_props/interiors/extended-glove.png"><div id="shiftTools"><button data-act="strike">Strike · J</button><button data-act="view">View · V</button><button data-act="journal">Journal · I</button><button data-act="equip">Equip · H</button><button data-act="reload">Charge · R</button><button data-act="pulse">Pulse</button></div><div id="mission"></div><button id="context"></button><section id="dialogue" hidden></section>';
    cityHost.append(ui);modal=el('dialogue');prompt=el('context');status=el('mission');tools=el('shiftTools');
    prompt.onclick=use;
    watch=document.createElement('button');watch.id='storyWatch';watch.type='button';
    watch.title='Calendar and regional reports';watch.onclick=openCalendar;cityHost.append(watch);
    document.addEventListener('visibilitychange',()=>{lastFrame=null});
    tools.onclick=e=>command(e.target.dataset.act);
    window.addEventListener('keydown',e=>{
      if(!current()||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.code==='KeyB'&&!modal.hidden&&!e.target?.matches?.('input,textarea,[contenteditable]')){
        const back=[...modal.querySelectorAll('button')].find(b=>b.textContent==='Back');
        if(back){e.preventDefault();e.stopImmediatePropagation();back.click()}
        return;
      }
      const cmd={Digit1:'fists',Digit2:'cutter',Digit3:'butterfly',Digit4:'photon',KeyJ:"strike",KeyV:"view",KeyI:'journal',KeyH:'equip',KeyR:'reload',Space:'pulse',Escape:'close'}[e.code];
      if(cmd){e.preventDefault();e.stopImmediatePropagation();command(cmd)}
    },true);
    canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0&&current())command(state.flags.equipped?'pulse':'strike')});
  }
  let watch,lastFrame=null,minute=-1;
  function openCalendar(){
    if(!started||paused||busy||!modal.hidden||!state.hp)return;
    talker=null;storyTime.open(state,modal,dialog,close);
  }
  function advanceTime(now){
    const elapsed=lastFrame===null?0:(now-lastFrame)/1000;
    lastFrame=null;
    if(!state||paused||busy||city.mapOpen||document.hidden||!modal.hidden||!state.hp)return;
    lastFrame=now;
    const changed=storyTime.advance(state,elapsed);
    const next=Math.floor(state.calendar.seconds/60);
    if(minute!==next){
      minute=next;watch.textContent=storyTime.label(state);
      state.flags.hour=Math.floor(next/60)%24;
      state.flags.solar=(next%1440)/60;

    }
    if(!state.flags.breach&&state.calendar.seconds>=7.25*3600){
      state.flags.breach=true;state.flags.impactTime=state.calendar.seconds;storyTime.breach(state);soundCrash();
      if(state.floor==='A'){
        const p=pos();
        const safe=Math.abs(p.x)<2.3&&p.z< -7.5?[0,-5,Math.PI]:[p.x,p.z,city.yaw];
        travel('A','door',{state,position:safe,story:cascade.snapshot()});
      }else{note('Emergency at the public entrance. Check the lobby.');save()}
    }
    if(changed){note(watch.textContent+' · New day');save()}
  }
  function reset(){
    quiet();shiftAudio.stop();talker=null;Object.assign(mgeGait,{open:0,closing:null,blade:null});
    generation++;busy=false;zone?.dispose();zone=null;clock=until=0;
    shiftImpacts.mount(scene);
    state=campaign(crypto.getRandomValues(new Uint32Array(1))[0]);
    storyTime.init(state);lastFrame=null;minute=-1;watch.textContent=storyTime.label(state);
    window.speechSynthesis?.cancel();window.speechSynthesis?.getVoices();
    modal.classList.remove('cabin');worker=factoryActors.find(a=>a.kind==='human').mesh;
    for(const [m] of staff())if(m.userData.casualty){
      Object.assign(m.userData,{casualty:false,fall:0});m.visible=true;m.rotation.x=0;
    }
    factoryView.hideBody();supplyExchange.init(state);close();sync();
  }
  function sync(){
    const away=!!zone,afloat=!!zone?.bay?.afloat;
    cityHost.classList.toggle('atHelm',afloat);
    cityHost.classList.toggle('yardCab',!!zone?.fleet?.active);
    document.querySelector('[data-walk="ShiftLeft"]').textContent=afloat?'FAST':'RUN';
    cityHost.classList.toggle('inWing',away);
    el('shift').hidden=away;prompt.hidden=true;
    for(const b of tools.children){
      const action=b.dataset.act;
      b.hidden=action==='journal'?false:afloat?true:action==='view'?false:action==='strike'?!!state.flags.equipped:
        action==='equip'?false:!state.flags.equipped;
      if(action==='equip')b.textContent='Weapons · H';
    }
    el('walkerStatus').querySelector('strong').textContent=state.flags.equipped?'PHOTON  '+state.charge+' / '+state.cells:weaponName(state.flags);
    status.textContent='';
  }
  function followCamera(look){
    factoryView.hideBody();
    if(zone?.fleet?.active)return zone.fleet.chase();
    if(!state||city.mapOpen||!city.walking)return;
    if(!state.third||zone?.bay?.afloat)return;
    const p=pos(),eye=camera.position,s=Math.sin(city.yaw),c=Math.cos(city.yaw);
    for(const dist of [2.8,2,1.35]){
      const b=p.clone().set(p.x-s*dist-c*.65,0,p.z-c*dist+s*.65);
      if(!(zone?clear(p,b,.24):cityStaticClear(p,b,.24)))continue;
      eye.copy(b);eye.y=Math.max(.5,(deck.crouch?1.54:1.96)-look.y*dist);
      camera.lookAt(p.clone().setY(deck.crouch?1.04:1.31).addScaledVector(look,7));
      factoryView.showBody(zone?.scene||scene,eye,p,city.yaw,mgeGait);
      return;
    }
    // A blocked chase camera falls back to the eyes for this frame.
  }
  async function save(slot='auto'){
    if(!state?.hp)return null;
    const result=await checkpointDB.write({state,position:[pos().x,pos().z,city.yaw],story:cascade.snapshot(),
      ship:{position:player.pos.toArray(),dir:player.dir.toArray(),aboard:!city.walking}},slot);
    if(!result)note('Unable to save • check browser storage');
    return result;
  }
  async function slots(){
    const token=generation;
    dialog('Checkpoints','Reading local saves…');
    const records=await checkpointDB.read();
    if(token!==generation||modal.hidden||modal.firstChild?.textContent!=='Checkpoints')return;
    const choices=[];
    for(const key of ['auto','A','B','C']){
      const row=records[key];
      if(row?.state&&row.story&&row.position?.length===3)choices.push(['Load '+key+' · '+row.state.floor+' · '+(row.savedAt?new Date(row.savedAt).toLocaleString():'Legacy'),()=>travel(row.state.floor,'door',row)]);
      if(key==='auto')continue;
      const write=async()=>{const result=await save(key);if(result)note('Saved '+key+' • '+result)};
      choices.push(['Save '+key,()=>row?dialog('Replace save '+key+'?','This replaces the previous checkpoint in this slot.',[['Replace',write]]):write()]);
    }
    dialog('Checkpoints • '+checkpointDB.name,'Saved on this device. Loading replaces this player’s autosave.',choices);
  }
  function note(text){feedback=text;until=clock+3}
  function close(){modal.classList.remove('inTransit','liftPanel','storyCalendar');cityHost.classList.remove('shiftDialog');modal.hidden=true;modal.replaceChildren();resetDriveInput()}
  function dialog(title,line,choices=[],lock=false){
    close();cityHost.classList.add('shiftDialog');prompt.hidden=true;modal.hidden=false;
    const h=document.createElement('strong'),p=document.createElement('p');h.textContent=title;p.textContent=line;modal.append(h,p);
    if(talker&&talker.userData.col<5&&performance.now()*.001-spokenAt<.6){
      const face=document.createElement('span');face.className='expression';
      face.style.backgroundPosition=(talker.userData.col*100/3)+'% '+(/thank|safe/i.test(line)?100:talker.userData.stress||/danger|help|hurt/i.test(line)?200/3:100/3)+'%';
      if(talker.userData.rig){
        const [x,y]=({jax:[81,93],sable:[242,107],dante:[431,85],kira:[561,93],maya:[742,94],marcus:[916,86],victor:[1040,91]})[talker.userData.rig];
        face.style.backgroundImage='url("images/players/rig/portraits.png")';
        face.style.backgroundSize='1400% auto';face.style.backgroundPosition=((x-40)/1040*100)+'% '+((y-40)/130*100)+'%';
      }else if(talker.userData.col===4){
        face.style.backgroundImage='url("images/07_character_references/moonskai-shift.png")';
        face.style.backgroundSize='860% 860%';face.style.backgroundPosition='8.7% 58%';
      }
      modal.prepend(face);
    }
    if(!lock)choices.push(['Back',close]);
    for(const [text,fn,art] of choices){
      const b=document.createElement('button');b.textContent=text;
      if(art){
        const img=document.createElement('img');if(art.startsWith('field/'))fieldArt.apply(img,art.slice(6,-4));
        else img.src='images/06_props/'+art;
        img.alt='';
        b.prepend(img);b.classList.add('packItem','loadout');b.setAttribute('aria-pressed',String(text.endsWith('• active')));
      }
      if(text==='Back')b.title='Back (B)';
      b.onclick=()=>{cascade.cue(540);close();fn()};modal.append(b);
    }
  }
  function enter(x,z,yaw){
    resetDriveInput();
    pos().set(x,0,z);city.yaw=yaw;city.pitch=0;mgeResetGait();updateCityCamera();sync();
  }
  function liftPower(){
    const {phase,priority}=cascade.snapshot();
    // A service card enables the lift's emergency supply independently
    // of the workshop relay. It does not restore power to the whole plant.
    return !!(state.flags.pass||state.flags.power||phase==='shift'||priority==='relay');
  }
  function permitted(id){
    return state.flags.pass||id==='A'||(id==='G'&&(state.flags.badge||state.floor!=='A'));
  }
  async function slide(lift,open,ticket){
    sound('freight_elevator_door');
    const start=performance.now();
    while(ticket===generation){
      const t=Math.min(1,(performance.now()-start)/780),ease=t*t*(3-2*t);
      lift.set(open?ease:1-ease);
      if(t===1){lift.open=open;return}
      await new Promise(requestAnimationFrame);
    }
  }
  async function callLift(lift,open=true){
    lift.panel.render(state.floor,open?'door_open':'door_close');
    const ticket=generation;
    busy=true;resetDriveInput();prompt.hidden=true;
    try{if(open!==lift.open)await slide(lift,open,ticket);else sound("terminal_power_on");if(generation===ticket)lift.panel.render()}
    finally{if(ticket===generation)busy=false}
  }
  async function travel(id,core,restore=null){
    if(busy||id!=='ST'&&id!=='R03'&&id!=='R02'&&id!=='WC'&&id!=='R01'&&id!=='W'&&!Object.hasOwn(wingKit.titles,id)&&id!=='factory')return;
    shiftAudio.stop();talker=null;
    busy=true;const ticket=++generation;
    const target=restore?.state||state;
    prompt.hidden=true;
    if(['return','done'].includes(restore?.story?.phase??cascade.snapshot().phase))target.flags.breach=true;
    storyTime.init(target);
    const streetExit=core==='egress'||core==='eastReturn';
    const passage=core?.startsWith('steam')&&steamRoutes.find(r=>r.key===core);
    const name=id==='ST'?'Steam tunnels':id==='R03'?'R03 • Rural outskirts':id==='R02'?'R02 • Bay and islands':id==='WC'?'Visitor washroom':id==='R01'?'R01 • Waterfront Industrial Park':id==='W'?'Waterfront • North Quay':wingKit.titles[id]||'01  •  Factory';
    const source=zone?.lifts[core];
    const car=source&&source.depth(pos())>.65?source:null;
    if(car){
      car.panel.render(id,'door_close');
      if(car.open)await slide(car,false,ticket);
      if(ticket!==generation)return;
    }
    modal.classList.toggle('cabin',!streetExit&&!passage&&core!=='admin'&&core!=='public'&&core!=='door'&&core!=='stairs'&&!car);
    if(streetExit)dialog('Emergency exit',core==='egress'?'Leaving by the east doors':'Returning to the foyer',[],true);
    else if(passage)dialog('Steam tunnels',(id==='ST'?'Descending from ':'Ascending to ')+passage.name,[],true);
    else if(core==='stairs')dialog('Stairs',wingKit.titles[state.floor]+'   →   '+name,[],true);
    else dialog(core==='public'?'Public road':core==='country'?'County Road':core==='boat'?'Boarding harbor launch':core==='north'?'Gate 01':['admin','door'].includes(core)?'Staff corridor':core==='P'?'Passenger lift':'Freight lift',(core==='country'||core==='public'?'Traveling to ':'Doors closed   /   Preparing ')+name,[],true);
    if(car){
      modal.classList.add('inTransit');
      modal.firstChild.textContent=core==='P'?'Passenger lift':'Freight lift';
      modal.lastChild.textContent=wingKit.titles[state.floor]+'   →   '+wingKit.titles[id];
    }
    if(streetExit||passage||core==='stairs')sound('steel_step_01',.13);
    else if(core==='public')sound('steel_step_01',.12);
    else {cascade.cue(360);sound(core==='boat'?'marine_thruster_start':core==='north'?'industrial_gate_open':['admin','door'].includes(core)?'terminal_power_on':'service_elevator_start')}
    let next,timer;
    try{
      if(id==='A'&&target.flags.breach){
        const age=Math.max(0,(target.calendar.seconds-(target.flags.impactTime??-10000))/storyTime.rate);
        const event=target.encounters.A??={elapsed:Math.min(9,age),team:[{hp:2},{hp:2},{hp:2}]};
        event.elapsed=Math.max(event.elapsed,Math.min(9,age));
        for(const e of event.team)e.next=0;
      }
      if(id==='A'&&(core==='egress'||core==='public'||restore?.position?.[1]<-12))target.flags.approach=true;
      if(id!=='factory')next=wingKit.build(id,target.encounters[id]||{},target.flags);
      const artwork=next?.enterable?Promise.race([next.enterable,new Promise(done=>timer=setTimeout(done,6000))]):next?.ready;
      await Promise.all([artwork,new Promise(done=>setTimeout(done,car?2200:850))]);
      if(ticket!==generation){next?.dispose();return}
      if(restore){
        if(!zone)for(const [m] of staff())if(m.userData.casualty){
          m.userData.casualty=false;m.userData.fall=0;m.visible=true;m.rotation.x=0;
        }
        cascade.restore(restore.story);state=target;minute=-1;lastFrame=null;watch.textContent=storyTime.label(state);state.cool=0;supplyExchange.init(state);if(restore.ship){player.pos.fromArray(restore.ship.position);player.dir.fromArray(restore.ship.dir);player.speed=city.throttle=0}}
      if(target.encounters[id]&&id!=='A')target.encounters[id].next=0;
      zone?.dispose();zone=next||null;state.floor=id;
      shiftImpacts.mount(zone?.scene||scene,state.damage?.[id]);
      if(!zone){const p=restore?.position||(core==='north'?[60,-115,0]:[116,-55,-Math.PI/2]);enter(...p)}
      else if(restore?.position){
        // Saves from the old rear lift would otherwise open behind a solid wall.
        const [x,z]=restore.position;
        if(id==='A'&&z>11.45&&Math.abs(x+11)<2)enter(13,0,-Math.PI/2);
        else if(id==='A'&&state.flags.breach&&Math.abs(x)<1.75&&z< -11.45&&z> -16.3)enter(2.36,z,restore.position[2]);
        else if(id==='A'&&zone.solids.some(o=>x>=o.minX-.35&&x<=o.maxX+.35&&z>=o.minZ-.35&&z<=o.maxZ+.35)){
          // Old lobby saves may now fall inside a counter or waiting seat.
          enter(0,2,Math.PI);
        }else enter(...restore.position);
        for(const lift of Object.values(zone.lifts))if(lift.near(pos())&&lift.depth(pos())>-.7){lift.set(1);lift.open=true}
      }
      else if(passage)enter(...steamLanding(passage,id==='ST'));
      else if(car&&zone.lifts[core]){
        enter(...zone.lifts[core].exit);
        close();cascade.cue(820);
        await slide(zone.lifts[core],true,ticket);
        if(ticket!==generation)return;
      }
      else if(core==='stairs'){
        const landing=zone.sites.find(site=>site.key==='stairs');
        if(id==='A')enter(landing.x+1.14,landing.z,Math.PI/2);
        else enter(landing.x,landing.z-1.14,Math.PI);
        sound('steel_step_02',.13);
      }
      else if(id==='WC')enter(0,1.9,Math.PI);
      else if(id==='A'&&core==='admin')enter(-13,-5,Math.PI/2);
      else if(id==='A'&&core==='eastReturn')enter(13.45,-6.4,-Math.PI/2);
      else if(id==='A'&&streetExit)enter(11.5,-14.7,-Math.PI/2);
      else if(id==='A'&&core==='public')enter(0,-53,0);
      else if(id==='A')enter(...(core==='wash'?[13,6.4,-Math.PI/2]:core==='P'?[13,0,-Math.PI/2]:[0,8.7,Math.PI]));
      else if(id==='R02'){state.flags.island=0;enter(185,400,Math.atan2(305,-125))}
      else if(core==='boat'&&id==='W')enter(12,-15,Math.PI);
      else if(core==='boat'&&id==='R01')enter(532,240,Math.PI/2);
      else if(id==='R03')enter(500,772,Math.PI);
      else if(id==='R01'&&core==='country')enter(24,80,Math.PI/2);
      else if(id==='R01')enter(120,456,Math.PI);
      else if(id==='W')enter(0,18,Math.PI);
      else if(core==='door'&&id==='G')enter(-12.6,.2,2.35);
      else enter(core==='P'?13:-13,0,core==='P'?-Math.PI/2:Math.PI/2);
      if(zone?.fleet){if(core==='personal')zone.fleet.board('cyan');else zone.fleet.resume();sync()}
      if(!car&&(core==='P'||core==='F'))sound('freight_elevator_door');
      if(!zone&&core==='driveIn'){
        player.pos.set(60,ARENA.y,-114);player.dir.set(0,0,1);citySetWalking(false);
      }else if(!zone&&restore?.ship?.aboard)citySetWalking(false);
      close();save();cascade.cue(820);note(name);if(id==='W'||id==='R01'||id==='R02')sound('harbor_water_swell');if(id==='B')sound('boiler_room');
      return true;
    }catch(error){
      if(car&&ticket===generation&&zone?.lifts[core]===car){car.set(1);car.open=true;car.panel.render()}
      next?.dispose();console.error(error);
      if(ticket===generation)dialog('Doors reopened','Unable to load '+name+'. Your previous floor is still available.');
    }finally{clearTimeout(timer);if(ticket===generation){busy=false;modal.classList.remove('cabin')}}
  }
  function clear(a,b,pad=.35){
    if(!zone)return cityStaticClear(a,b,pad)&&cityShipClear(a,b,player,pad)&&cityShipClear(a,b,ai,pad);
    if(zone.clear)return zone.clear(a,b,pad);
    return !zone.solids.some(o=>segmentHitsObstacle(a,b,o,pad));
  }
  function walkCrew(a,dt){
    if(!state)return;
    if(a.mesh.userData.casualty)return;
    a.mesh.visible=state.crew?.[a.id]!==0;
    if(!a.mesh.visible)return;
    a.cool=Math.max(0,a.cool-dt);a.phase+=dt;
    const near=city.walking&&distance(a.pos)<2.4;
    const b=a.pos.clone(),pace=dt*(state.flags.breach?1.65:1.08);
    if(!a.destination||a.pos.distanceToSquared(a.destination)<.09){
      a.stop=((a.stop||0)+1)%5;
      const [dx,dz]=[[0,0],[1.5,4.8],[-1.25,2.3],[.85,-3.7],[-1,-5.5]][a.stop];
      a.destination=a.pos.clone().set(a.x+dx,0,a.z+dz);
      a.pause=.7+Math.abs(Math.sin(a.phase+a.x))*2.8;
    }
    a.pause=Math.max(0,(a.pause||0)-dt);
    b.lerp(a.destination,Math.min(1,pace/Math.max(.001,b.distanceTo(a.destination))));
    let moving=false;
    if(!near&&!a.cool&&!a.pause){
      if(Math.abs(b.z-a.z)>6||!cityStaticClear(a.pos,b,a.radius)||!factoryActorClear(a.pos,b,a.radius,a)||
        !cityShipClear(a.pos,b,player,a.radius)||!cityShipClear(a.pos,b,ai,a.radius))a.destination=null;
      else {a.pos.copy(b);moving=true}
    }
    a.mesh.userData.flinch=Math.min(1,a.cool);
    a.mesh.userData.stress=state.flags.breach?.68:0;
    a.mesh.userData.animate(near?pos():camera.position,a.phase,moving,false);
  }
  function contact(a,b,speed){
    const person=factoryActors.find(n=>n.kind==='crew'&&n.mesh.visible&&!factoryCircleClear(a,b,n.pos,n.radius+2.05));
    if(!person)return false;
    if(!person.cool&&Math.abs(speed)>2){
      const crew=state.crew??={};
      const hp=crew[person.id]=Math.max(0,(crew[person.id]??100)-Math.round(Math.abs(speed)*5));
      person.cool=1.2;person.mesh.visible=hp>0;
      shiftImpacts.wound(person.pos);sound('vehicle_collision_metal',.3);
      cityTell(hp?'Worker injured • dismount to assist':'Worker killed');save();
    }
    return true;
  }
  function stalls(){return (zone?zone.scene.userData.stalls:factoryView.stalls)||[]}
  function nearest(){
    if(zone?.fleet?.active)return {key:'park',name:'Exit '+zone.fleet.active.title};
    if(zone?.bay?.afloat)return zone.bay.near();
    const lift=zone&&(zone.lifts.P?.near(pos())?zone.lifts.P:zone.lifts.F?.near(pos())?zone.lifts.F:null);
    if(lift)return {key:lift.key,name:lift.depth(pos())>.65?'Select floor':!lift.open?(lift.key==='P'?'Call passenger lift':'Call freight lift'):'Walk into lift'};
    for(const door of stalls()){
      if(Math.abs(pos().x-door.x)<.78&&Math.abs(pos().z-door.z)<1.48)
        return {door,name:door.open?'Close stall door':'Open stall door'};
    }
    let best=null,r=2.55;
    if(!zone){factoryByKey.tech.x=worker.position.x;factoryByKey.tech.z=worker.position.z}
    for(const site of zone?.sites||factorySites){
      if(site.disabled||state.casualties?.[state.floor]?.[site.key]?.hp===0)continue;
      const d=distance(site);
      if(site.key.startsWith('board-')){
        if(d<2.54&&zone.fleet?.canBoard(site))return site;
        continue;
      }
      if(site.key==='shelter'&&state.flags.evacuated)continue;
      if(site.key==='injured'&&state.flags.aided)continue;
      if(d>=r||site.key==='tech'&&['choice','tools'].includes(cascade.snapshot().phase))continue;
      const t=Math.max(0,1-.65/d),p=pos(),end={x:p.x+(site.x-p.x)*t,z:p.z+(site.z-p.z)*t};
      if(zone?!clear(p,end,.02):!cityStaticClear(p,end,.02))continue;
      best=site;r=d;
    }
    if(!zone)for(const a of factoryActors){
      if(a.kind!=='crew'||!a.mesh.visible||a.mesh.userData.casualty)continue;
      const d=distance(a.pos);
      if(d<r&&cityStaticClear(pos(),a.pos,.03)){best={key:a.id,name:'Talk to worker',crew:a};r=d}
    }
    return best;
  }
  function objective(){
    const f=state.flags;
    if(zone?.bay)return bayGuide(zone,f,pos()).text;
    if(state.floor==='ST'){
      const {x,z}=pos();
      if(Math.max(Math.abs(x),Math.abs(z))<3)return 'West B  /  North garage  /  East A  /  South B1';
      return steamRoutes.find(r=>r.dx*x+r.dz*z===Math.max(Math.abs(x),Math.abs(z))).name+'  /  '+Math.round(26-Math.max(Math.abs(x),Math.abs(z)))+' m';
    }
    if(state.floor==='WC')return 'Return through the rear door';
    if(state.floor==='A')return !f.pass?'Service key card  /  Security at east desk':!f.breach?'Public lift  /  East wall':!f.radio?'Security  /  East desk':!f.aided&&!f.caseOpen?'First aid  /  East wall':!f.aided?'Assist employee beside Security':'Public lift  /  East wall';
    if(state.floor==='R03')return ruralGuide(zone,f,pos());
    if(state.floor==='R01')return portObjective(zone,f,pos()).text;
    if(state.floor==='W')return !f.job?'Meet dispatch by the gate':!f.seal?'Enter warehouse 01 • Recover seal':!f.sent?'Dispatch the forklift outside warehouse 01':!f.delivered?'Keep the forklift lane clear':!f.pilot?'Meet pilot by the water':'Freight secured • Return via Gate 01';
    if(state.floor==='B'&&f.escort)return liftPower()?'Escort mechanic to east passenger lift':'Restore the UPS for evacuation';
    if(!f.pass)return 'Service key card  /  Security or Administration';
    if(!f.pump&&!f.bypass)return 'B1  /  Clear pump fault';
    if(!f.power)return 'B1  /  Find regulator and restart UPS';
    if(!f.science)return '02  /  Meet the materials scientist';
    if(!f.sample)return '02  /  Recover prototype';
    if(!f['signal trace'])return '02  /  Search research desks for trace';
    return f.signal?'Network online  /  Waterfront silent':'02  /  Link communications';
  }
  function use(){
    if(!current()||busy||!modal.hidden)return true;
    const site=nearest();if(!site)return !!zone;
    if(site.door){
      const d=site.door;
      if(d.open&&pos().z>d.z-.58&&pos().z<d.z+.48){note('Step clear of the doorway');return true}
      d.open=!d.open;return true;
    }
    const {key:k,name}=site,f=state.flags;
    talker=zone?.people.find(m=>(m.userData.route?.key||m.userData.key)===k);spokenAt=performance.now()*.001;
    if(site.crew){
      talker=site.crew.mesh;
      const hurt=(state.crew?.[k]??100)<100;
      const choices=hurt&&state.med?[['Give first aid',()=>{state.med--;state.crew[k]=100;save();speak(site.crew.mesh.userData.col===1?'Crew member':'Mechanic','Thank you. I can walk again.')}]]:[];
      if(!hurt)choices.push(['Trade supplies',()=>supplyExchange.show(state,dialog,()=>{sync();save()})]);
      const female=site.crew.mesh.userData.rig?site.crew.mesh.userData.rig==='maya':site.crew.mesh.userData.col===1;
      const greeting=hurt?(female?'That hurt. Can you help me?':'I’m hurt. Can you grab the first aid for me?'):
        'Do you need anything for your shift?';
      speak(female?'Crew member':'Mechanic',greeting);
      dialog('Production crew',greeting,choices);return true;
    }
    const say=line=>dialog(name,line);
    const mark=(key,line)=>{
      if(key==='pass')f.badge=true;
      f[key]=true;zone?.controls.update();save();note(line);
    };
    const offer=(line,text,fn)=>dialog(name,line,[[text,fn]]);
    if(zone?.bay){bayUse({k,f,state,zone,dialog,say,offer,speak,enter,save,travel,sound});return true}
    if(k.startsWith('steam')){
      const route=steamRoutes.find(r=>r.key===k);
      if(route){travel(state.floor==='ST'?route.level:'ST',k);return true}
    }
    if(f.yardInjuries?.[k]){
      if(state.med)offer('This employee needs help.','Use first aid',()=>{
        state.med--;delete f.yardInjuries[k];save();note('First aid given');
      });
      else say('The employee needs a first aid kit.');
      return true;
    }
    if(k==='park'&&zone.fleet.active.key==='cyan'&&Math.hypot(pos().x-120,pos().z-477)<10&&Math.abs(zone.fleet.speed)<.5){
      dialog('Gate 01','Return to the factory in the cyan racer?',[
        ['Return to plant',()=>{zone.fleet.leave();delete f.yard.active;travel('factory','driveIn')}],
        ['Park here',()=>{note(zone.fleet.leave());sync();save()}]]);
      return true;
    }
    if(k==='park'||k.startsWith('board-')){
      if(k==='park')note(zone.fleet.leave());else {zone.fleet.board(k.slice(6));note(zone.fleet.active.title+' • Brake before exiting')}
      resetDriveInput();mgeResetGait();sync();updateCityCamera();save();return true;
    }
    if(k==='gantry'){
      const crane=zone.fleet.crane;
      crane.out=!crane.out;sound('freight_elevator_door');note(crane.out?'Moving freight to pier':'Returning freight');save();return true;
    }
    if(k==='gantryCache'){
      const crane=zone.fleet.crane;
      if(!crane.taken){crane.taken=true;state.parts+=3;state.med++;save();note('Freight cache • 3 parts and first aid')}
      return true;
    }
    if(k==='publicRoad'){travel('R01','public');return true}
    if(k==='response'){
      say(f.day<2?'The entrance is damaged. Use the open lane beside the truck.':
        f.aided?'The injured employee received help. Security is checking the entrance.':'Security needs a welfare check inside the foyer.');
      return true;
    }
    if(k==='evacWest'||k==='evacEast'){
      const line=!f.breach?'Visitor check-in is at the west desk.':f.aided?'Thanks for helping. We’re staying clear of the entrance.':
        k==='evacWest'?'The truck came right through the glass! Check on the employee by Security.':'The first aid kit is beside the public lift.';
      speak(k==='evacWest'?'Crew member':'Mechanic',line);say(line);return true;
    }
    if(k==='truckCargo'){
      if(!f.truckOpen){f.truckOpen=true;sound('freight_elevator_door');save();return true}
      if(f.truckClaimed){say('The equipment case is empty.');return true}
      if(site.name!=='Collect field emitter')return true;
      f.truckClaimed=f.emitter=f.equipped=true;state.charge=3;state.cells+=6;sync();save();
      note('Field emitter equipped • Hold Fire');return true;
    }
    if(site.goods){
      const day=f.day||1,claims=f.stockDays??={};
      if(claims[k]===day){say('Stock collected for this shift.');return true}
      const count=site.goods==='cells'?4:site.goods==='med'?1:2;
      claims[k]=day;state[site.goods]+=count;sync();save();sound('discovery_confirmed');
      note('Collected '+count+' '+site.goods);return true;
    }
    if(site.freight){
      const {hold,kind}=site.freight;
      if(!hold.open){hold.open=true;sound('freight_elevator_door');save();return true}
      if(!site.ready)return true;
      if(hold.taken||kind==='empty'||kind==='intruder'){note(hold.hp?'Intruder in freight bay':'Empty container');return true}
      const count=kind==='cells'?4:kind==='med'?1:2;
      state[kind]+=count;hold.taken=true;sound('discovery_confirmed');sync();save();note('Recovered '+count+' '+kind);return true;
    }
    if(k==='vending'){
      const vend=op=>{
        if(!supplyExchange.change(state,'water',op)){note(op==='buy'?'Insufficient credits':'Check health and water supply');return}
        cascade.cue(760);sync();save();note(op==='buy'?'Water dispensed • Added to supplies':'Water used');
      };
      dialog('Drinking water',state.credits+' credits  /  '+state.water+' in supplies  /  '+state.hp+' HP',
        [['Buy water • 6 credits',()=>vend('buy')],['Drink from supplies',()=>vend('use')]]);
      return true;
    }
    if(k==='serviceBay'){
      if(f.bayOpen&&Math.abs(pos().z-62)<.95&&Math.abs(pos().x-222.5)<4.05){note('Step clear of the door');return true}
      f.bayOpen=!f.bayOpen;sound('freight_elevator_door');save();note(f.bayOpen?'Service bay opening':'Service bay closing');return true;
    }
    if(lobbyInteraction({k,f,state,sound,say,offer,mark,travel,dialog,speak,save}))return true;
    if(state.floor==='R03'){
      ruralUse(k,state,dialog,save,travel,()=>supplyExchange.show(state,dialog,()=>{sync();save()}),enter,speak);
      return true;
    }
    if(state.floor==='R01'){
      if(k==='G02'){travel('R03','country');return true}
      if(k==='G01'){
        if(f.breach||f.approach)dialog('Gate 01','Return to Moonskai Labs.',[['Public entrance',()=>travel('A','public')],['North gate',()=>travel('factory','north')]]);
        else travel('factory','north');
        return true;
      }
      if(k==='G04'){
        if(f.pilot||f['I-M2']===3)dialog('Harbor launch','Take the helm or use the local crossing.',[['Pilot the bay',()=>travel('R02','boat')],['Board for North Quay',()=>travel('W','boat')]]);
        else say('Launch suspended. Complete Clear the dock in the Journal to open this crossing.');
        return true;
      }
      if(k.startsWith('G0')){say('Route closed. Use the southern gate to return to Moonskai Labs.');return true}
      const task=portTask(f);
      if(task&&task.entry[0]===k){
        const {id,n,step,entry}=task;
        f[id]=step+1;
        if(id==='I-M3'&&step===2)f.crewSafe=true;
        if(f[id]===portJobs[n].length&&n!==1)state.med++;
        save();dialog(portPlan.missions[n].title,entry[2]);
      }else if(k==='I-B04-L0-R1'){
        const line='Head east to Quay Avenue for dock control and marine supplies. The road west is closed.';
        speak('Quay mechanic',line);say(line);
      }
      else if(k==='I-B01-L0-R1')say('All arrivals are routed through Gate Road. Press I for the district map and job list.');
      else if(k==='I-B09-L0-R1')say('Rural and highway connections suspended. The return gate remains open.');
      else say(task?'Current assignment • '+task.entry[1]+'. Select a different job in the journal.':'All dock assignments complete.');
      return true;
    }
    if(k==='north'||k==='inland'){
      if(k==='north'&&!['return','done'].includes(cascade.snapshot().phase))say('Reset the Q1 rover before leaving the plant.');
      else if(k==='north')dialog('Gate 01  /  Waterfront','Choose a district. Both routes return to the factory.',[
        ['Bay patrol • Pilot launch',()=>travel('R02','boat')],
        ['Industrial park • WA-01',()=>travel('R01','north')],
        ['Continue in cyan racer',()=>travel('R01','personal')],
        ['North Quay • relief shipment',()=>travel('W','north')]
      ]);
      else travel('factory','north');
      return true;
    }
    if(k==='dispatch'&&f.job)say(objective());
    else if(k==='dispatch'){
      speak('Dispatch','We need the seal from warehouse one. Follow the yellow lane to the water.');
      offer('The relief shipment is stranded. Check warehouse 01, west of the yellow lane.','Accept recovery',()=>mark('job','Find the yellow priority crate inside warehouse 01.'))
    }else if(k==='dispatchBox'){
      if(f.job)mark('seal','Seal recovered. Dispatch the forklift by the warehouse entrance.');
      else say('Dock supervisor authorization needed. Check the factory gate.');
    }else if(k==='truck'){
      if(!f.seal)say('Find the priority seal in warehouse 01 first.');
      else if(f.sent)say(f.delivered?'Shipment delivered.':'Delivery in progress. Keep the lane clear.');
      else mark('sent','Cargo assigned. Step clear of the yellow lane.');
    }else if(k==='pilot'){
      if(f.pilot||(!f.delivered&&f['I-M2']===3))dialog('Harbor launch','Choose a route.',[['Pilot the bay',()=>travel('R02','boat')],['Board for Industrial park',()=>travel('R01','boat')]]);
      else {
        const line=f.delivered?(f.signal?'We received your network signal. Relief cargo secured. Speak to me again to board.':'Cargo secured. Speak to me again to board the harbor launch.'):'Dispatch needs the relief cargo first. Check in with the supervisor at Gate 01.';
        if(f.delivered)mark('pilot',line);else say(line);
        speak('Pilot',line);
      }
    }else if(k==='wing'||k==='back'){travel('A',state.floor==='G'?'admin':'door');return true}
    else if(k==='stairs'){
      const order=['B','A','G','L'],i=order.indexOf(state.floor);
      const choices=[1,-1].filter(step=>order[i+step]).map(step=>{
        const id=order[i+step];
        return [(step>0?'Up   ·   ':'Down   ·   ')+wingKit.titles[id],()=>{
          if(permitted(id))travel(id,'stairs');
          else say(id==='G'?'Collect your badge at reception.':'Service access requires a pass.');
        }];
      });
      dialog('Stairwell',wingKit.titles[state.floor],choices);
    }
    else if(k==='F'||k==='P'){
      const car=zone.lifts[k];
      if(!liftPower()&&car.depth(pos())<=.65){
        sound('warning_alert',.17);
        say('Lift power offline. Collect a service key card from Security for emergency power, or use the stairs.');
        return true;
      }
      if(car.depth(pos())<=.65){
        if(!car.open)callLift(car);else note('Step inside the lift');
        return true;
      }
      sound('terminal_power_on',.19);
      dialog(name,'',[],true);
      showLiftControls(modal,car,state.floor,wingKit.titles,id=>{
        close();
        if(!liftPower()){say('Lift offline. Open the doors and use the stairs.');return}
        if(permitted(id)){
          sound('discovery_confirmed',.18);travel(id,k);
        }else{
          sound('warning_alert',.2);
          say(id==='G'?'Collect your badge at reception.':'Service access requires a pass.');
        }
      },open=>{close();callLift(car,open)},close);
      return true;
    }else if(k==='host'){
      if(f.pass){
        speak('Mara','Welcome back. How are things downstairs?');
        say(f.safe?'Everyone from my desk is accounted for.':'A mechanic is still down in emergency stores.');
      }else{
        const line=f.breach?'The city exchange is down. Can you check on our people below?':'Your shift is registered. Do you need a service pass for the lift?';
        if(f.breach)speak('Mara',line);
        dialog('Mara  /  Administration',line,[
          ...(f.breach?[['I’ll look for them',()=>{f.volunteer=true;mark('pass','Service key card issued. Find emergency stores on B1.');speak('Scott','I’ll look for them.')}]]:[]),
          ['Collect service key card',()=>{mark('pass','Service lifts unlocked.');speak('Scott','May I have the access pass, please?')}]
        ]);
      }
    }else if(k==='guard'||k==='security'){
      if(!f.pass){
        offer('Your service key card is ready. It opens the service lifts.','Collect service key card',()=>{
          mark('pass','Service lifts unlocked.');speak('Scott','May I have the access pass, please?');
        });
        return true;
      }
      const line=f.emitter?'Keep moving. I’ll stay by the radio.':'Intruders entered the service levels. Take a photon field emitter or keep out of sight.';
      speak('Security',line);
      if(f.emitter)say(line);
      else offer(line,'Ask for a photon emitter',()=>{f.equipped=true;sync();mark('emitter','Aim with the crosshair. Click or tap Pulse. R restores charge.');speak('Scott','Do you have a photon emitter?')});
    }else if(k==='tech'){
      talker=worker;
      const priority=cascade.snapshot().priority;
      const line=priority==='worker'?'Thanks for getting me down. I owe you one. Check the workshop for a repair kit.':priority==='relay'?'The line has power. My lift still needs a backup cell.':'Morning. Dispatch wants that field kit checked.';
      speak('Luis',line);say(line);
    }
    else if(k==='bench'&&f.bypass&&!f.shipBoost){
      if(state.parts<3)say('Ship boost upgrade requires three parts.');
      else offer('Fit a 2.1× boost module to your ship for three parts?','Install',()=>{state.parts-=3;mark('shipBoost','Boost module fitted.')});
    }
    else if(k==='bench')f['repair kit']?mark('bypass','Service module prepared. You can bypass the pump fault.'):say('Check the blue lockers for a repair kit.');
    else if(k==='pump'){if(!f.pump)sound('valve_pressure_relief');mark('pump','Drainage restored. The UPS can come back online.')}
    else if(k==='ups'){
      if(!f.pump&&!f.bypass)say('Drainage fault. Visit pumps or use a prepared service module.');
      else if(!f.regulator)say('Search thermal, ventilation or mechanical for a regulator.');
      else {f.pump=true;mark('power','Backup online. Research systems restored.')}
    }else if(k==='shelter'){
      if(f.escort){
        const line='Lead me to the passenger lift at the east end of the corridor.';
        speak('Mechanic',line);say(line);
      }
      else if(f.safe)say('I got the evacuation signal. Thanks for coming back.');
      else if(!state.med)say('I need a medical kit from the staff lounge.');
      else offer('A mechanic needs help.','Give medical kit',()=>{
        state.med--;state.cells+=3;f.escort=true;
        speak('Mechanic','I can walk. Lead me to the passenger lift.');
        mark('safe','Mechanic treated. Lead him to the passenger lift for evacuation.');
      });
    }else if(k==='scientist'){
      const line=f.power?'I released the prototype lock. Find a signal trace and bring both to communications.':'Research systems are offline. Restore backup power on B1.';
      speak('Dr. Lin',line);if(f.power)mark('science',line);else say(line);
    }
    else if(k==='sample')f.science?mark('sample','Prototype recovered.'):say('Materials authorization required.');
    else if(k==='signal')f.sample&&f['signal trace']?mark('signal',f['cargo manifest']?'Dispatch linked. The last shipment arrived before the city outage.':'Dispatch linked. The outage began beyond the waterfront. Check bay 04.'):say(objective());
    else if(k==='street')travel('A','admin');
    else{
      if(k==='tools'&&f['repair kit']&&!f.optics){
        offer('AR glasses in the locker. Equip from your personal device.','Collect glasses',()=>mark('optics','AR glasses collected.'));return;
      }
      const item=state.loot[k];
      if(!item||f[item])say(f['dispatch log']?'Dispatch reports a regional outage. No further supplies.':'Nothing else here.');
      else offer('Found '+item+'.','Take '+item,()=>{if(item==='medical kit')state.med++;mark(item,item==='cargo manifest'?'Route 04 • Waterfront exchange, last departure 07:15.':item+' collected.')});
    }
    return true;
  }
  function opponents(){
    if(!zone)return breachTeam?.patrol.threats.filter(({enemy})=>enemy.visible)||[];
    if(zone?.threats)return zone.threats;
    return zone?.enemy?[{enemy:zone.enemy,e:state.encounters[state.floor]}]:[];
  }
  function defeatMessage(){
    const remaining=zone?opponents().some(o=>o.e.hp):state.encounters.factory?.team.some(e=>e?.hp);
    return remaining?'One intruder down':'Area clear';
  }
  function staff(){
    if(!zone)return [[worker,'tech'],[factoryView.officer,'security'],
      ...factoryActors.filter(a=>a.kind==='crew').map(a=>[a.mesh,a.id])].filter(([m])=>m);
    const threats=opponents();
    return zone.people.map((m,i)=>[m,m.userData.route?.key||m.userData.key||'person-'+i])
      .filter(([m])=>!threats.some(o=>o.enemy===m)&&!m.userData.armed);
  }
  function updateStaff(dt){
    const records=state.casualties?.[state.floor];
    if(!records)return;
    for(const [m,key] of staff()){
      const e=records[key];if(!e)continue;
      const u=m.userData;
      u.flinch=Math.max(0,(u.flinch||0)-dt*3);
      if(e.hp)continue;
      u.casualty=true;
      e.remain=Math.max(0,e.remain-dt);
      m.visible=e.remain>0;
      m.position.set(e.x,0,e.z);
      if(!m.visible)continue;
      u.fall=Math.max(.0001,e.remain-64.45);
      if(u.rig)u.animate(pos(),clock,false,false);
      else m.rotation.x=-Math.PI/2*(1-u.fall/.55);
    }
  }
  function targetEnemy(test){
    const floor=state.casualties?.[state.floor]||{};
    const crew=[];
    for(const [enemy,key] of staff()){
      if(!enemy.visible||floor[key]?.hp===0||!test(enemy))continue;
      const e=floor[key]||{hp:3,staff:true,key};
      crew.push({enemy,e});
    }
    return opponents().filter(({enemy,e})=>e.hp&&enemy.visible&&test(enemy))
      .concat(crew).sort((a,b)=>distance(a.enemy.position)-distance(b.enemy.position))[0]||{};
  }
  function damagePerson(enemy,e,damage){
    if(e.staff){
      const records=state.casualties??={};
      (records[state.floor]??={})[e.key]=e;
    }
    shiftImpacts.wound(enemy.position);
    enemy.userData.flinch=1;e.next=clock+1.4;
    e.hp=Math.max(0,e.hp-damage);
    if(e.hp)return 'Contact';
    sound('09_body_fall_thud',.36);
    e.remain=65;enemy.userData.fall=.55;
    if(e.staff){
      e.x=enemy.position.x;e.z=enemy.position.z;
      enemy.userData.casualty=true;
      return 'Employee down';
    }
    state.parts++;state.cells+=3;return defeatMessage();
  }
  function weaponName(f){
    return f.equipped?'Photon':f.blade==='butterfly'?'Butterfly knife':f.blade==='cutter'?'Box cutter':'Fists';
  }
  function chooseWeapon(id){
    const f=state.flags;
    if(id==='photon'&&!f.emitter){note('Collect a photon emitter first');return}
    if(id==='equip'){
      dialog('Weapons',weaponName(f)+' equipped',[
        ['1   Fists',()=>chooseWeapon('fists')],['2   Box cutter',()=>chooseWeapon('cutter')],
        ['3   Butterfly knife',()=>chooseWeapon('butterfly')],
        ...(f.emitter?[['4   Photon emitter',()=>chooseWeapon('photon')]]:[])]);
      return;
    }
    if(mgeGait.strike>0||mgeGait.closing)return;
    if(f.blade==='butterfly'&&id!=='butterfly'&&!f.equipped&&mgeGait.open>0){
      mgeGait.closing=id;return;
    }
    f.equipped=id==='photon';
    f.blade=id==='cutter'||id==='butterfly'?id:null;
    mgeGait.blade=f.blade;
    sync();note(weaponName(f));save();
  }
  function command(cmd,hand){
    if(!current()||busy)return;
    if(!state.hp)return;
    if(cmd==='close'||cmd==='journal'&&!modal.hidden){if(state.hp)close();return}
    if(!modal.hidden)return;
    const f=state.flags;
    if(zone?.fleet?.active&&['strike','pulse','equip','view','liftLoad'].includes(cmd)){
      if(cmd==='view'){zone.fleet.view();updateCityCamera()}
      else if(zone.fleet.active.fork&&cmd!=='equip'){note(zone.fleet.lift());save()}
      return;
    }
    if(['fists','cutter','butterfly','photon','equip'].includes(cmd)){
      if(!zone?.bay?.afloat&&!zone?.fleet?.active)chooseWeapon(cmd);
      return;
    }
    if((cmd==='strike'||cmd==='pulse')&&(mgeGait.closing||f.blade==='butterfly'&&!f.equipped&&mgeGait.open<1))return;
    if(cmd==='strike'&&!f.equipped&&!zone?.bay?.afloat&&clock>=(state.cool||0)){
      state.cool=clock+.5;
      mgeGait.hand=f.blade?'right':hand==='left'||hand==='right'?hand:mgeGait.hand==='right'?'left':'right';
      mgeGait.strike=1;mgeGait.guardTime=.85;sound('06_swing_whoosh_punch',.27);return;
    }
    if(cmd==='strikeContact'&&!f.equipped&&!zone?.bay?.afloat){

      const {enemy,e:enc}=targetEnemy(m=>clear(pos(),m.position,.04)&&
        Math.cos(Math.atan2(m.position.x-pos().x,m.position.z-pos().z)-city.yaw)>.56);
      if(enemy&&enc?.hp&&distance(enemy.position)<=1.48&&clear(pos(),enemy.position,.04)){
        const angle=Math.atan2(enemy.position.x-pos().x,enemy.position.z-pos().z)-city.yaw;
        if(Math.cos(angle)>.56){
          sound(mgeGait.hand==='left'?'01_punch_jab_light':'02_punch_hook_heavy',.46);
          note(damagePerson(enemy,enc,f.blade?2:1));save();return;
        }
      }
      note('Strike • No contact');return;
    }
    if(cmd==='view'&&!zone?.bay?.afloat){state.third=!state.third;sync();updateCityCamera();return}
    if(cmd==='supplies'){talker=null;supplyExchange.show(state,dialog,()=>{sync();save()});return}
    if(cmd==='deviceMap'||cmd==='deviceSupplies'){
      const heading=cmd==='deviceMap'?'Map':'Supplies';
      const task=zone?objective():el('shift').querySelector('div').textContent;
      const mapAction=()=>command('localMap');
      const primary=[['Local map',mapAction,'case/03_map.png'],['Photon City region',()=>command('regionMap'),'case/03_map.png'],['Supplies & locker',()=>command('supplies')]];
      if(cmd==='deviceSupplies')primary.reverse();
      talker=null;
      const actions=[...primary,['Inventory',()=>employeeKit.open({state,dialog,save,sync,chooseWeapon,report:()=>speak('Dispatch',objective())})]];
      actions.push(['Health & equipment',()=>dialog('Health & equipment',state.hp+' HP • '+state.med+' kits • '+(f.armored?'Vest equipped':'No vest')+'\n'+(f.equipped?'Photon '+state.charge+' / '+state.cells:weaponName(f))+(f.optics?f.ar?' • AR active':' • AR available':''))],
        ['Calendar',openCalendar],['Missions',()=>dialog('Current mission',task)],['Journal',()=>command('journal')],
        ['Communications',()=>dialog('Communications',state.lastMessage||(f.radio?'Radio online':'No incoming transmissions'))]);
      if(!zone)actions.push(['Board ship',cityAccessShip]);
      actions.unshift(['Weapons • '+weaponName(f),()=>command('equip')]);
      if(f.equipped)actions.push(['Recharge',()=>command('reload')]);
      if(f.optics)actions.push([f.ar?'Remove AR glasses':'Wear AR glasses',()=>{f.ar=!f.ar;save()}]);
      if(zone)actions.push(['Local destinations',()=>command('destinations')]);
      const detail=cmd==='deviceMap'?task:state.parts+' parts • '+state.water+' water • '+state.credits+' credits';
      actions.push(['Music & area radios',()=>facilityRadio.menu(state,dialog,save)]);
      dialog('Personal device  /  '+heading,state.hp+' HP   /   '+state.med+' kits   /   '+(f.armored?'Vest equipped':'No vest')+'\n'+detail,actions);return;
    }
    if(cmd==='localMap'||cmd==='regionMap'){
      const regional=cmd==='regionMap';
      if(!regional&&!zone){cityToggleMap();return}
      const choices=[[regional?'Local map':'Photon City region',()=>command(regional?'localMap':'regionMap')]];
      if(!regional&&zone)choices.push(['Set destination',()=>command('destinations')]);
      dialog(regional?'Photon City  /  Regional links':'Local map  /  '+state.floor,
        regional?'Cyan marks your area. Routes are schematic.':'Cyan marks your position.',choices);
      modal.insertBefore(runnerChart(zone,state,pos(),regional),modal.children[2]);return;
    }
    if(cmd==='destinations'&&zone){
      const choices=zone.sites.filter(site=>site.name&&Number.isFinite(site.x)).map(site=>[(zone.sites.indexOf(site)+1)+'   '+site.name+' • '+Math.round(distance(site))+' u',()=>{
        state.pin={floor:state.floor,x:site.x,z:site.z,name:site.name};save();
      }]);
      choices.push(['Clear marker',()=>{delete state.pin;save()}]);
      dialog('Local destinations','Select a bearing. Follow doorways around walls.',choices);return;
    }
    if(cmd==='journal'){
      talker=null;

      const choices=[[voiced?'Mute voices':'Enable voices',()=>{voiced=!voiced;if(!voiced)quiet();else speak('Luis','Radio check.')}],['Save checkpoint',async()=>{const result=await save();if(result)note('Saved • '+result)}]];
      choices.push(['Look sensitivity • '+Math.round(analog.sensitivity*100)+'%',()=>{
        dialog('Right joystick','Applies on foot and in the ship.',[.65,1,1.4].map((v,i)=>
          [['Precision','Balanced','Fast'][i]+' • '+Math.round(v*100)+'%',()=>analog.tune(v)]));
      }]);
      choices.push(['Music & area radios',()=>facilityRadio.menu(state,dialog,save)],['Photon City region',()=>command('regionMap')]);
      choices.push([shiftAudio.enabled?'Mute effects':'Enable effects',()=>shiftAudio.toggle()]);
      choices.unshift(['Supplies & locker',()=>supplyExchange.show(state,dialog,()=>{sync();save()})],['Save slots',slots]);
      choices.unshift(['Inventory',()=>employeeKit.open({state,dialog,save,sync,chooseWeapon,report:()=>speak('Dispatch',f.signal?'Network restored. Gate 01 is open.':f.power?'Check in with Dr. Lin on 02.':'Plant services requests help on B1. Check the pumps and UPS.')})]);

      if(state.med&&state.hp<100)choices.push(['Use medical kit',()=>{state.hp=Math.min(100,state.hp+55);state.med--;save()}]);
      if(zone?.bay){
        const line=(f.beacon?'Beacon lit':'Restore the beacon')+'  /  '+(f.landed?'Passenger ashore':f.rescued?'Passenger aboard':f.salvage?'Find Nina':'Recover drifting cargo');
        dialog('R02  /  Bay and islands',line+'\nW/S throttle • A/D turn • E dock or board • Return west for factory connections.',choices);
        modal.insertBefore(bayChart(zone,f,pos()),modal.children[2]);return;
      }
      if(state.floor==='R03'){
        for(const [key,target] of Object.entries(zone.aims))choices.push(['Mark • '+target.name,()=>{f.ruralGoal=key;save()}]);
        dialog('R03   /   County Road','Cyan • you   Gold • destination   White • entrance\nChoose a marker below. A shuttle runs between the junction and town.',choices);
        modal.insertBefore(ruralMap(zone,pos(),f),modal.children[2]);return;
      }
      if(state.floor==='R01'){
        choices.unshift(['Rural road • directions',()=>dialog('West gate / G02','Follow Gate Road north to z 80. Turn west to x 1 for the rural outskirts.')]);
        const task=portTask(f);
        for(const [i,m] of portPlan.missions.entries()){
          if((f[m.id]||0)<portJobs[i].length)choices.push([m.title,()=>{f.portJob=i;save();note(objective())}]);
        }
        dialog('R01   /   Industrial park',task?task.entry[1]+'  •  '+objective()+'\nCyan • you    Gold • objective    White • doors':'All assignments completed. Return through Gate 01.',choices);
        modal.insertBefore(portMap(zone,f,pos()),modal.children[2]);return;
      }
      dialog('Shift '+state.seed+'   /   '+state.hp+' HP',objective()+'\nLobby 118, −55  •  Q2 robotics 117, −76\nQ1 workshop −94, −90  •  Q4 bay 04 at 108, 104\nNorth Exit at 60, −118 leads to the waterfront.\n'+Object.keys(f).join(' · ')+'\nMedical kits '+state.med,choices);
    }else if(f.emitter&&!zone?.bay?.afloat){

      if(!f.equipped)return;
      if(cmd==='reload'){
        const count=Math.min(3-state.charge,state.cells);
        if(count)sound('08_magazine_reload_click_rack',.28);
        state.cells-=count;state.charge+=count;sync();note(count?'Charged':'No transfer');save();
      }
      if(cmd==='pulse'&&clock>=(state.cool||0)){
        if(!state.charge&&state.cells>0){state.charge=Math.min(3,state.cells);state.cells-=state.charge}
        if(!state.charge){note('Charge • R');return}

        mgeGait.lastPulse=performance.now();state.charge--;state.cool=clock+.23;sync();cascade.cue(1040);
        const aim=new THREE.Vector3();camera.getWorldDirection(aim);
        const endpoint=camera.position.clone().addScaledVector(aim,55);
        shiftAudio.play('photon_pulse',.49);
        const ray=new THREE.Ray(camera.position,aim);
        const blocker=shiftImpacts.surface(ray,55);
        const {enemy,e:enc}=targetEnemy(m=>camera.position.distanceTo(m.position.clone().setY(1.15))<Math.min(55,blocker?.distance??55)+.16&&clear(pos(),m.position,.02)&&[.4,.95,1.5].some(y=>ray.distanceToPoint(m.position.clone().setY(y))<.49));
        if(enemy){
          ray.closestPointToPoint(enemy.position.clone().setY(1.15),endpoint);
          note(damagePerson(enemy,enc,enc.staff?3:1));
        }else note(shiftImpacts.hit(ray,state,sound,55,endpoint,blocker||null)||'Pulse discharged');
        shiftImpacts.pulse(ray,state.emitterStyle,endpoint);
        save();
      }
    }
  }
  const white={r:1,g:1,b:1};
  function tick(dt){
    if(!current()){shiftImpacts.tick(dt);shiftAudio.stop();prompt.hidden=true;if(!zone&&!worker.userData.casualty)worker.userData.animate(camera.position,clock);return}
    if(busy||!modal.hidden)return;
    if(zone)for(const lift of Object.values(zone.lifts))if(lift.open&&lift.depth(pos())<-3.3){
      lift.open=false;lift.set(0);
    }
    for(const door of stalls()){
      if(!door.open&&Math.abs(pos().x-door.x)<.93&&pos().z>door.z-.55&&pos().z<door.z+.45)door.open=true;
      door.update(dt);
    }
    const hand=mgeGait;
    hand.blade=state.flags.equipped?null:state.flags.blade;
    hand.open=hand.blade==='butterfly'?Math.min(1,Math.max(0,(hand.open||0)+(hand.closing?-1:1)*dt*2.6)):0;
    if(hand.closing&&!hand.open){const id=hand.closing;hand.closing=null;chooseWeapon(id)}
    const previousStrike=mgeGait.strike||0;
    mgeGait.strike=Math.max(0,previousStrike-dt*2);
    mgeGait.guardTime=Math.max(0,(mgeGait.guardTime||0)-dt);
    mgeGait.guard=Math.min(1,(mgeGait.guard||0)+dt*14,mgeGait.guardTime*3.5);
    if(previousStrike>.62&&mgeGait.strike<=.62)command('strikeContact');
    firstPersonReach(el('workGlove'),mgeGait,!!factoryView.renderPunch||state.third||state.flags.equipped||zone?.fleet?.active||zone?.bay?.afloat);
    clock+=dt;updateStaff(dt);shiftImpacts.tick(dt);shiftAudio.tick(state.floor,zone?.bay,pos());
    const site=nearest();
    prompt.hidden=!site;
    if(site)cityText(prompt,'E  /  '+site.name);
    if(!zone){
      if(!state.flags.breach&&['return','done'].includes(cascade.snapshot().phase)){
        state.flags.breach=true;state.flags.impactTime=state.calendar.seconds;storyTime.breach(state);save();cascade.cue(214);soundCrash();
        speak('Security','A truck hit the public entrance. We have injured staff. Get to the Q2 lobby.');
      }
      if(!worker.userData.casualty)worker.userData.animate(pos(),clock,cascade.walkingOff,site?.key==='tech'||cascade.walkingOff);
      breachTeam?.step(state,pos(),clock,dt);
    }
    {
      const incident=state.floor==='A'&&state.encounters.A;
      if(incident&&!incident.warned&&incident.elapsed<1){
        incident.warned=true;speak('Security','Get away from the glass! Move to the sides!');
      }
      for(const {enemy,e} of opponents()){
        if(!state.hp)break;
        if(enemy.userData.exiting)continue;
        if(zone&&e.remain)e.remain=Math.max(0,e.remain-dt);
        if(!e.hp&&e.remain&&!enemy.userData.fall)enemy.userData.fall=.55;
        if(enemy.userData.fall>0){
          enemy.userData.fall=Math.max(e.remain?.0001:0,enemy.userData.fall-dt);
          enemy.rotation.z=1.5*(1-enemy.userData.fall/.55);
        }
        enemy.visible=e.hp>0||enemy.userData.fall>0;
        const chase=e.hp>0&&pursue(zone||breachTeam.patrol,pos(),clock,dt,clear,speak,note,enemy);
        enemy.userData.pursuing=!!chase.walking;
        if(state.floor==='A'||enemy.userData.outdoor){e.x=enemy.position.x;e.z=enemy.position.z}
        enemy.userData.flinch=Math.max(0,(enemy.userData.flinch||0)-dt*4);
        enemy.material.color.lerp(white,Math.min(1,dt*5));
        if(chase.visible){
          if(!e.next){e.next=clock+1.3+(incident&&e===incident.team[1]?1.3:0);sound('warning_alert',.19);note(state.flags.equipped?'Intruder • Hold Fire for continuous pulse':'Intruder • Strike at close range or retreat')}
          const ranged=hostilePulse(enemy,pos(),clock,true,e,clear);
          const u=enemy.userData;
          if(u.shot){
            shiftImpacts.incoming(enemy,u.shot);
            shiftAudio.playAt('photon_pulse',enemy.position,camera,.37,.91);
            u.shot=null;
          }
          const impact=ranged||advanceEncounter(enemy,pos(),clock,true,e);
          if(impact){
            if(!ranged)sound(impact<1?'01_punch_jab_light':'02_punch_hook_heavy',.39);
            state.hp=Math.max(0,state.hp-Math.round(impact*(state.floor==='L'?24:17)*(state.flags.armored?.6:1)));cascade.cue(95);note('Hit  /  '+state.hp+' HP');
            if(!state.hp){
              const place=zone?'the passenger lift':'factory Security';
              dialog('Knocked out • 0 HP','Recover at '+place+' with full health and keep your progress. '+(state.flags.emitter?'Use Pulse or move out of sight.':'Get a photon emitter from Security.'),[['Recover',()=>{
                state.hp=100;state.charge=3;
                if(zone)travel(state.floor,'P');
                else{enter(-40,-53.5,Math.PI);save()}
              }]],true);
            }
          }else if(clock>=until&&!enemy.userData.attack)note('Intruder  /  Keep your distance');
        }else {e.next=0;enemy.userData.attack=null;enemy.userData.charge=null}
        if(!zone)enemy.userData.animate(pos(),clock,!!chase.walking||enemy.userData.patrolling,false);
      }
    }
    if(zone){
      if(zone.lifts.P){
        const powered=liftPower();
        zone.lifts.P.panel.power(powered);zone.lifts.F?.panel.power(powered);
      }
      zone.controls.update();
      for(const animate of zone.moving)animate(dt);
      for(const m of zone.people){
        if(m.userData.casualty)continue;
        const route=m.userData.route,talking=route&&route.key===site?.key;
        m.userData.sideStep=!!route&&route.span<=1.1&&!(route.key==='shelter'&&state.flags.escort);
        let walking=m.userData.pursuing||m.userData.evacuating;
        if(route&&state.floor==='R01'){
          m.userData.injured=!!state.flags.yardInjuries?.[route.key];
          m.userData.flinch=Math.max(0,(m.userData.flinch||0)-dt*3);
        }
        if(route?.key==='shelter'&&state.flags.escort){
          walking=crewStep(zone,m,pos(),3.3,dt,clock,clear,1.36);
          if(liftPower()&&distance(m.position,{x:15.4,z:0})<3.7&&distance({x:15.4,z:0})<3){
            state.flags.escort=false;state.flags.evacuated=true;
            state.med++;sound('freight_elevator_door');speak('Mechanic','Thanks. I can get upstairs from here.');save();
          }
        }else if(route?.key==='shelter'&&state.flags.evacuated){m.visible=false;continue}
        else if(route&&!talking&&!m.userData.injured){
          const alerted=state.flags.breach&&state.floor==='A';
          const target=alerted?route.x+route.span*(route.key==='watch'?-1:1)*(state.flags.aided?.32:.97):
            route.x+route.span*(route.sign||1);
          if(!alerted&&Math.abs(target-m.position.x)<.01){
            route.sign=-(route.sign||1);route.rest=clock+1.25+Math.abs(route.x%1)*1.6;route.speed=0;
          }
          if(alerted||clock>=(route.rest||0)){
            const delta=target-m.position.x;
            const desired=Math.min(m.userData.sideStep?(alerted?.73:.58):1.18,Math.sqrt(5*Math.abs(delta)));
            route.speed=Math.min(desired,(route.speed||0)+dt*3.6);
            const dx=Math.sign(delta)*Math.min(Math.abs(delta),route.speed*dt);
            m.position.x+=dx;walking=Math.abs(dx)>.00001;
          }
        }
        if(route&&state.flags.breach&&state.floor==='A'&&state.flags.aided){m.userData.stress=.3;m.userData.relief=.27}
        m.userData.animate(camera.position,clock,walking,!!talking);
      }
      renderer.toneMappingExposure=state.floor==='B'&&!state.flags.power?.79:1.14;
      if(zone.bay?.afloat)cityText(el('walkerStatus').querySelector('strong'),'LAUNCH  /  '+Math.round(zone.bay.speed*1.944)+' KT');
      cityText(el('citySector'),state.floor==='ST'?'B1  /  Steam tunnels':zone.bay?'R02  /  Bay and islands':state.floor==='R03'?'R03  /  County Road':state.floor==='R01'?'R01  /  Industrial park':state.floor==='W'?'Waterfront  /  North Quay':wingKit.titles[state.floor]);
      cityText(el('walkerRange'),zone.bay?.afloat?'W/S throttle • A/D steer • I chart':['R01','R03'].includes(state.floor)?'I  /  Map and jobs':state.hp+' HP  •  '+state.med+' KIT');
    }
    let message='';
    if(zone)message=objective();
    else if(['return','done'].includes(cascade.snapshot().phase)){
      const angle=Math.atan2(118-pos().x,-55-pos().z)-city.yaw;
      const arrow=['↑','↖','←','↙','↓','↘','→','↗'][((Math.round(angle*4/Math.PI)%8)+8)%8];
      message=state.flags.signal?'Gate 01 • Waterfront  /  60, −118':arrow+'  Q2 lobby  •  '+Math.round(distance(factoryByKey.wing))+' u  /  M map';
    }
    cityText(status,clock<until?feedback:message);
  }
  return {gateDrive,advanceTime,command,read:()=>state,goal:()=>objective(),contact,walkCrew,followCamera,install,reset,quiet,converse,clear,tick,use,travel,campaign,speak,save,get zone(){return zone},get loading(){return busy},get blocked(){return busy||!!modal&&!modal.hidden}};
})();
