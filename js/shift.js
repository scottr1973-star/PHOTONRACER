// Shared interactions and campaign state for the original Cascade and annex.
const shift=(()=>{
  const saveKey='photon.cascade.v1',factorySites=[
    ['wing','Office corridor',117.9,-55],['tools','Parts locker',-95,-97.99],
    ['bench','Service bench',-87.6,-92],['cargo','Inspect consignment',108,113],
    ['tech','Talk to Luis',-43,-46],['security','Talk to security',-40,-55]
  ].map(([key,name,x,z])=>({key,name,x,z}));
  const el=id=>document.getElementById(id);
  const pos=()=>city.walkPos;
  const distance=(a,b=pos())=>Math.hypot(a.x-b.x,a.z-b.z);
  const current=()=>activeMode?.story&&cityReady()&&city.walking&&!city.mapOpen;
  let state,zone,ui,modal,prompt,status,tools,worker,busy=false,generation=0,clock=0,feedback='',until=0;
  const hash=(seed,key)=>Array.from(key).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,seed);
  function campaign(seed){
    const pick=(id,list)=>list[hash(seed,id)%list.length];
    return {seed,hp:100,med:0,cells:6,charge:3,flags:{},floor:'factory',
      loot:{[pick('G:records',['desk','records','meeting'])]:'dispatch log',
        [pick('B:parts',['parts','fan','heat'])]:'regulator',
        [pick('L:data',['archive','cad','scope'])]:'signal trace',
        aid:'medical kit',cargo:'cargo manifest',tools:'repair kit'},
      encounters:Object.fromEntries(['B','L'].map(id=>[id,{side:pick(id+':aisle',[-1,1]),hp:id==='B'?2:3}]))};
  }
  function install(part,solid,sign,label,dark,steel,yellow,cool,cargoUnit,worn,wallFace,brand){
    const box=(id,x,y,z,w,h,d,m)=>{solid(id,x,z,w,d);part(x,y,z,w,h,d,m)};
    // A short airlock at the eastern perimeter, inside the original bounds.
    part(118.38,1.55,-55,.2,3.1,3.8,dark);
    for(const s of [-1,1]){
      part(118.18,1.5,-55+s*1.74,.25,3,.16,cool);
      part(118.24,1.42,-55+s*.8,.18,2.84,1.55,steel);
    }
    sign(label('OFFICES  /  01','RECEPTION   •   LIFTS','#89ffed'),118.04,3.38,-55,4,.74,-Math.PI/2);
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
    ui.innerHTML='<div id="shiftTools"><button data-act="journal">Journal · I</button><button data-act="equip">Equip · H</button><button data-act="reload">Charge · R</button><button data-act="pulse">Pulse</button></div><div id="mission"></div><button id="context"></button><section id="dialogue" hidden></section>';
    cityHost.append(ui);modal=el('dialogue');prompt=el('context');status=el('mission');tools=el('shiftTools');
    prompt.onclick=use;
    tools.onclick=e=>command(e.target.dataset.act);
    window.addEventListener('keydown',e=>{
      if(!current()||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
      const cmd={KeyI:'journal',KeyH:'equip',KeyR:'reload',Space:'pulse',Escape:'close'}[e.code];
      if(cmd){e.preventDefault();e.stopImmediatePropagation();command(cmd)}
    },true);
    canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0&&current()&&state.flags.equipped)command('pulse')});
  }
  function reset(){
    generation++;busy=false;zone?.dispose();zone=null;clock=until=0;
    state=campaign(crypto.getRandomValues(new Uint32Array(1))[0]);
    modal.classList.remove('cabin');worker=factoryActors.find(a=>a.kind==='human').mesh;
    close();sync();
  }
  function sync(){
    const away=!!zone;
    cityHost.classList.toggle('inWing',away);
    el('shift').hidden=away;prompt.hidden=true;
    for(const b of tools.children)b.hidden=b.dataset.act!=='journal'&&!state.flags.emitter;
    el('walkerStatus').querySelector('strong').textContent=state.flags.equipped?'PHOTON  '+state.charge+' / '+state.cells:'ON FOOT / UNARMED';
    status.textContent='';
  }
  function save(){
    try{localStorage.setItem(saveKey,JSON.stringify({state,position:[pos().x,pos().z,city.yaw],story:cascade.snapshot()}))}
    catch{note('Storage unavailable • current session only')}
  }
  function note(text){feedback=text;until=clock+3}
  function close(){modal.hidden=true;modal.replaceChildren();resetDriveInput()}
  function dialog(title,line,choices=[],lock=false){
    close();prompt.hidden=true;modal.hidden=false;
    const h=document.createElement('strong'),p=document.createElement('p');h.textContent=title;p.textContent=line;modal.append(h,p);
    if(!lock)choices.push(['Back',close]);
    for(const [text,fn] of choices){
      const b=document.createElement('button');b.textContent=text;b.onclick=()=>{close();fn()};modal.append(b);
    }
  }
  function enter(x,z,yaw){
    pos().set(x,0,z);city.yaw=yaw;city.pitch=0;mgeResetGait();updateCityCamera();sync();
  }
  async function travel(id,core,restore=null){
    if(busy||!Object.hasOwn(wingKit.titles,id)&&id!=='factory')return;
    busy=true;const ticket=++generation;
    const target=restore?.state||state;
    prompt.hidden=true;
    const name=wingKit.titles[id]||'01  •  Factory';
    modal.classList.toggle('cabin',core!=='door');
    dialog(core==='door'?'Staff corridor':core==='P'?'Passenger lift':'Freight lift','Doors closed   /   Preparing '+name,[],true);
    cascade.cue(360);
    let next,timer;
    try{
      if(id!=='factory')next=wingKit.build(id,target.encounters[id]||{});
      await Promise.race([Promise.all([next?.ready,new Promise(r=>setTimeout(r,850))]),new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('Floor load timed out')),18000))]);
      if(ticket!==generation){next?.dispose();return}
      if(restore){cascade.restore(restore.story);state=target;state.cool=0}
      if(target.encounters[id])target.encounters[id].next=0;
      zone?.dispose();zone=next||null;state.floor=id;
      if(!zone){const p=restore?.position||[116,-55,-Math.PI/2];enter(...p)}
      else if(core==='door'&&id==='G')enter(-12.6,.2,2.35);
      else enter(core==='P'?13:-13,0,core==='P'?-Math.PI/2:Math.PI/2);
      close();save();cascade.cue(820);note(name);
    }catch(error){
      next?.dispose();console.error(error);
      if(ticket===generation)dialog('Doors reopened','Unable to load '+name+'. Your previous floor is still available.');
    }finally{clearTimeout(timer);if(ticket===generation){busy=false;modal.classList.remove('cabin')}}
  }
  function clear(a,b,pad=.35){
    return !zone.solids.some(o=>segmentHitsObstacle(a,b,o,pad));
  }
  function nearest(){
    let best=null,r=2.55;
    for(const site of zone?.sites||factorySites){
      const d=distance(site);
      if(d>=r||site.key==='tech'&&['choice','tools'].includes(cascade.snapshot().phase))continue;
      const t=Math.max(0,1-.65/d),p=pos(),end={x:p.x+(site.x-p.x)*t,z:p.z+(site.z-p.z)*t};
      if(zone?!clear(p,end,.02):!cityStaticClear(p,end,.02))continue;
      best=site;r=d;
    }
    return best;
  }
  function objective(){
    const f=state.flags;
    if(!f.pass)return '01  /  Ask reception for access';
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
    const {key:k,name}=site,f=state.flags;
    const say=line=>dialog(name,line);
    const mark=(key,line)=>{f[key]=true;save();say(line)};
    const offer=(line,text,fn)=>dialog(name,line,[[text,fn]]);
    if(k==='wing'||k==='back'){travel(zone?'factory':'G','door');return true}
    if(k==='F'||k==='P'){
      dialog(name,'Choose destination',Object.entries(wingKit.titles).filter(([id])=>id!==state.floor).map(([id,title])=>[title,()=>f.pass||id==='G'?travel(id,k):say('Check in at reception first.')]));
    }else if(k==='host'){
      if(f.pass)say(f.safe?'Everyone from my desk is accounted for.':'A mechanic is still down in emergency stores.');
      else if(!['return','done'].includes(cascade.snapshot().phase))say('Dispatch needs the Q1 rover reset. Return through the staff corridor by the freight lift.');
      else dialog('Mara  /  Reception','The city exchange is down. Can you check on our people below?',[
        ['I’ll look for them',()=>{f.volunteer=true;mark('pass','Service pass issued. Find emergency stores on B1.')}],
        ['Just the access pass',()=>mark('pass','Pass issued. Restore pumps before the backup supply.') ]
      ]);
    }else if(k==='guard'||k==='security'){
      if(!f.pass)say('See Mara at reception after the Q1 emergency.');
      else if(f.emitter)say('Break contact around a corner to recover. The central aisle is exposed.');
      else offer('Intruders entered the service levels. Take a photon field emitter or keep out of sight.','Accept emitter',()=>{f.equipped=true;sync();mark('emitter','Aim with the crosshair. Click or tap Pulse. R restores charge.')});
    }else if(k==='tech')say(cascade.snapshot().priority==='worker'?'Thanks for getting me down. Prepare a bypass at the workshop bench with the repair kit.':cascade.snapshot().priority==='relay'?'The line has power. My lift still needs a backup cell.':'Morning. Dispatch wants that field kit checked.');
    else if(k==='bench')f['repair kit']?mark('bypass','Service module prepared. You can bypass the pump fault.'):say('Check the blue lockers for a repair kit.');
    else if(k==='pump')mark('pump','Drainage restored. The UPS can come back online.');
    else if(k==='ups'){
      if(!f.pump&&!f.bypass)say('Drainage fault. Visit pumps or use a prepared service module.');
      else if(!f.regulator)say('Search thermal, ventilation or mechanical for a regulator.');
      else {f.pump=true;mark('power','Backup online. Research systems restored.')}
    }else if(k==='shelter'){
      if(f.safe)say('I got the evacuation signal. Thanks for coming back.');
      else if(!state.med)say('I need a medical kit from the staff lounge.');
      else offer('A mechanic needs help.','Give medical kit',()=>{state.med--;state.cells+=3;mark('safe','Mechanic safe. Three spare photon cells recovered.')});
    }else if(k==='scientist')f.power?mark('science','I released the prototype lock. Find a signal trace and bring both to communications.'):say('Research systems are offline. Restore backup power on B1.');
    else if(k==='sample')f.science?mark('sample','Prototype recovered.'):say('Materials authorization required.');
    else if(k==='signal')f.sample&&f['signal trace']?mark('signal',f['cargo manifest']?'Dispatch linked. The last shipment arrived before the city outage.':'Dispatch linked. The outage began beyond the waterfront. Check bay 04.'):say(objective());
    else if(k==='street')say('Visitor entrance closed by city order. Use the staff corridor.');
    else{
      const item=state.loot[k];
      if(!item||f[item])say(f['dispatch log']?'Dispatch reports a regional outage. No further supplies.':'Nothing else here.');
      else offer('Found '+item+'.','Take '+item,()=>{if(item==='medical kit')state.med++;mark(item,item==='cargo manifest'?'Route 04 • Waterfront exchange, last departure 07:15.':item+' collected.')});
    }
    return true;
  }
  function command(cmd){
    if(!current()||busy)return;
    if(!state.hp)return;
    if(cmd==='close'||cmd==='journal'&&!modal.hidden){close();return}
    if(!modal.hidden)return;
    const f=state.flags;
    if(cmd==='journal'){
      let last;try{last=JSON.parse(localStorage.getItem(saveKey))}catch{}
      const choices=[['Save checkpoint',()=>{note('Checkpoint saved');save()}]];
      if(last?.state&&last.story)choices.push(['Resume '+last.state.seed,()=>travel(last.state.floor,'door',last)]);
      if(state.med&&state.hp<100)choices.push(['Use medical kit',()=>{state.hp=Math.min(100,state.hp+55);state.med--;save()}]);
      dialog('Shift '+state.seed+'   /   '+state.hp+' HP',objective()+'\nQ1 workshop −94, −90  •  Q4 bay 04 at 108, 104\nOffices via Q2 east wall at 118, −55. Both lifts serve all floors.\n'+Object.keys(f).join(' · ')+'\nMedical kits '+state.med,choices);
    }else if(f.emitter){
      const enemy=zone?.enemy,enc=state.encounters[state.floor];
      if(cmd==='equip'){f.equipped=!f.equipped;sync()}
      if(!f.equipped)return;
      if(cmd==='reload'){
        const count=Math.min(3-state.charge,state.cells);
        state.cells-=count;state.charge+=count;sync();note(count?'Charged':'No transfer');save();
      }
      if(cmd==='pulse'&&clock>=(state.cool||0)){
        if(!state.charge){note('Charge • R');return}
        state.charge--;state.cool=clock+.23;sync();cascade.cue(1040);
        const aim=new THREE.Vector3();camera.getWorldDirection(aim);
        const ray=new THREE.Ray(camera.position,aim);
        if(enemy&&enc.hp&&clear(pos(),enemy.position,.02)&&[.4,.95,1.5].some(y=>ray.distanceToPoint(enemy.position.clone().setY(y))<.49)){
          enc.hp--;enc.next=clock+1.45;enemy.visible=!!enc.hp;
          enemy.material.color.setHex(0xff7060);note(enc.hp?'Contact':'Aisle clear');
          if(!enc.hp)state.cells+=3;
        }else note('Pulse discharged');
        save();
      }
    }
  }
  function tick(dt){
    if(!current()){prompt.hidden=true;if(!zone)worker.userData.animate(camera.position,clock);return}
    if(!modal.hidden)return;
    clock+=dt;
    const site=nearest();
    prompt.hidden=!site;
    if(site)cityText(prompt,'E  /  '+site.name);
    if(!zone){
      worker.userData.animate(pos(),clock,false,site?.key==='tech');
    }else{
      const enemy=zone.enemy,e=state.encounters[state.floor];
      let moving=false;
      if(enemy){
        enemy.visible=e.hp>0;
        const p=enemy.position,d=distance(p);
        if(enemy.visible&&d<12&&clear(p,pos(),.03)){
          if(!e.next){e.next=clock+2.6;note('Intruder  /  Move behind cover')}
          enemy.material.color.lerp(new THREE.Color(0xffffff),Math.min(1,dt*5));
          if(d>2.1){
            const to=p.clone().lerp(pos(),dt*1.42/d);
            if(clear(p,to,.29)){p.copy(to);moving=true}
          }
          if(clock>=e.next){
            e.next=clock+2.6;state.hp=Math.max(0,state.hp-(state.floor==='L'?24:17));cascade.cue(95);note('Hit  /  '+state.hp+' HP');
            if(!state.hp)dialog('Signal lost','Recover at the passenger lift.',[['Recover',()=>{state.hp=100;state.charge=3;travel(state.floor,'P')}]],true);
          }else if(clock>=until)note('Intruder  /  Move behind cover');
        }else e.next=0;
      }
      for(const m of zone.people)m.userData.animate(pos(),clock,m===enemy&&moving,m!==enemy&&!!site);
      renderer.toneMappingExposure=state.floor==='B'&&!state.flags.power?.79:1.14;
      cityText(el('citySector'),wingKit.titles[state.floor]);
      cityText(el('walkerRange'),state.hp+' HP  •  '+state.med+' KIT');
    }
    let message='';
    if(zone)message=objective();
    else if(['return','done'].includes(cascade.snapshot().phase)){
      const angle=Math.atan2(118-pos().x,-55-pos().z)-city.yaw;
      const arrow=['↑','↖','←','↙','↓','↘','→','↗'][((Math.round(angle*4/Math.PI)%8)+8)%8];
      message=arrow+'  Q2 offices  •  '+Math.round(distance(factorySites[0]))+' u  /  M map';
    }
    cityText(status,clock<until?feedback:message);
  }
  return {install,reset,clear,tick,use,travel,campaign,get zone(){return zone},get blocked(){return busy||!!modal&&!modal.hidden}};
})();
