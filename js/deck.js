// Shared controls for Cascade and factory exploration. Arena keeps its own layout.
function mountDeck(){
  const el=id=>document.getElementById(id),root=document.createElement('div');
  root.id='deck';cityHost.append(root);
  const icons={
    left:'M12 4L4 12l8 8M21 4l-8 8 8 8',right:'M3 4l8 8-8 8M12 4l8 8-8 8',
    fire:'M12 1v6m0 10v6M1 12h6m10 0h6M12 3a9 9 0 1 0 .01 0M12 11v2',
    supplies:'M2 7l10-5 10 5v11l-10 5-10-5zM2 7l10 5 10-5M12 12v11',
    map:'M2 20L6 6l5 4 7-5 4 14-7 3-6-4zM9 18l2-8m4 12 2-11',
    run:'M16 4a2 2 0 1 1 .1 0M4 11l5-4 5 1-4 7 6 2-1 5M10 15l-4 4H1M14 8l4 4 4-1',
    crouch:'M15 5a2 2 0 1 1 .1 0M14 8l-6 6 8 1v6h5M9 14l-4 6H1M13 9l3 3h6',
    interact:'M7 13V5q1-2 2 0v6-9q2-2 3 0v9-8q2-2 3 0v9-6q2-1 3 0v10l-3 6H9l-7-9q0-3 5 0',
    view:'M2 5h14v14H2zM16 10l6-4v12l-6-4zM9 9a3 3 0 1 0 .01 0',
    trail:'M2 13l20-9M2 15l20-2M2 17l20 4',mode:'M4 10a8 8 0 0 1 15-2l2-5v6h-6M20 14a8 8 0 0 1-15 2l-2 5v-6h6',
    diagnostics:'M1 12h5l3-9 5 18 4-9h5',
    snapL:'M4 12a8 8 0 1 1 8 8M1 7l3 6 6-4',snapR:'M20 12a8 8 0 1 0-8 8M23 7l-3 6-6-4',
    missions:'M8 5H4v17h16V5h-4M9 2h6v5H9zM8 12h8M8 17h8',
    vehicle:'M2 17v-5l3-1 4-5h7l4 5 2 1v5H2M5 17v3m14-3v3M4 11h16M5 14h3m8 0h3',
    comms:'M12 6L6 22h12zM8 15l8 5M7 3Q1 8 7 13M17 3q6 5 0 10M4 1Q-3 8 4 15M20 1q7 7 0 14',
    journal:'M3 3h8v18H3zM13 3h8v18h-8zM5 7h4m6 0h4M5 11h4m6 0h4',
    radar:'M12 3a9 9 0 1 0 .01 0M12 7a5 5 0 1 0 .01 0M12 12L21 3',
    display:'M2 4h20v14H2zM7 21h10m-5-3v3',
    tuning:'M5 2v20M12 2v20M19 2v20M2 7h6m1 9h6m1-7h6',
    systems:'M2 18a10 10 0 1 1 20 0M12 15l6-8M5 12h2m5-8v3',
    options:'M12 5a7 7 0 1 0 .01 0M12 9a3 3 0 1 0 .01 0M12 0v5m0 14v5M0 12h5m14 0h5M3 3l4 4m10 10 4 4M3 21l4-4M17 7l4-4',
    exit:'M12 1v11M7 5a9 9 0 1 0 10 0',
    device:'M6 2H18V22H6zM10 18h4',
    board:'M13 3h8v18h-8M2 12h14m-6-6 6 6-6 6',
    boost:'M14 1L4 14h7l-1 9 10-14h-8z'
  };
  function button(key,label,icon=key){
    return '<button type="button" data-key="'+key+'">'+(icons[icon]?'<svg viewBox="0 0 24 24"><path d="'+icons[icon]+'"/></svg>':'')+'<span>'+label+'</span></button>';
  }
  const cluster=(side,items)=>'<div class="cluster '+side+'">'+items.map(a=>button(...a)).join('')+'</div>';
  const row=list=>list.map(k=>button(k,k)).join('');
  root.innerHTML='<div class="runner">'+cluster('west',[['left','Strafe Left'],['right','Strafe Right'],['attack','Fire','fire'],['supplies','Supplies']])+
    cluster('east',[['crouch','Crouch'],['run','Run'],['interact','Interact'],['attackRight','Fire','fire']])+
    '<div id="pocket">'+button('view','View')+'</div><output id="vitals"></output></div>'+
    '<div class="ship"><svg class="trim" viewBox="0 0 1000 540" preserveAspectRatio="none"><path d="M0 40L22 21H145L165 7H834L857 21H974L999 43V125L979 172V374L999 410V470L943 534H57L1 470V410L21 374V172L1 125Z"/><path d="M5 6L29 28H142L166 10H834L861 28H970L995 6M4 496L36 485H964L996 496M49 525H951"/><path d="M5 80V124L26 172V374L5 410V468L45 508M995 80V124L974 172V374L995 410V468L955 508M126 24L157 4H298M874 24L843 4H702M175 530H825"/></svg>'+
    cluster('west',[['mode','Trail Perm'],['trail','Trail Off'],['snapL','90° Left'],['snapR','90° Right']])+
    cluster('east',[['view','View'],['fire','Fire'],['exit','Exit Ship'],['boost','Boost']])+
    '<div id="readings"><output id="trailType"><span>Trail <b>Perm</b></span><i></i></output><output id="barrier"><span>Trail <b>Off</b></span><i></i></output><output id="velocity"><span>Speed</span><b></b></output><output id="boostGauge"><span>Boost</span><b></b></output></div>'+
    '<div id="console"><div>'+row(['radar','display','tuning'])+'</div><output id="screen"></output><div>'+row(['systems','options','diagnostics'])+'</div></div>'+
    '<nav>'+row(['vehicle','map','supplies','missions','comms','journal'])+'</nav></div>';
  // Reuse one curved metal bezel in all four orientations.
  const plate='<svg class="plate" viewBox="0 0 180 120" preserveAspectRatio="none" aria-hidden="true"><use href="#keyDie" fill="url(#graphite)" stroke="#020714" stroke-width="10"/><use href="#keyDie" fill="none" stroke="url(#alloy)" stroke-width="6"/><use href="#keyDie" stroke="#75faff" stroke-width="2" fill="none"/><path d="M13 70L43 14Q47 8 54 8H143Q151 8 161 25" fill="none" stroke="white" stroke-width="2.2"/><path d="M20 90L31 107Q36 112 46 112H113" stroke="#24eaff" stroke-width="2.5" fill="none"/></svg>';
  root.insertAdjacentHTML('afterbegin','<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="graphite" x2=".25" y2="1"><stop stop-color="#6488a0"/><stop offset=".18" stop-color="#213947"/><stop offset=".46" stop-color="#06131c"/><stop offset=".82" stop-color="#01050b"/><stop offset="1" stop-color="#125275"/></linearGradient><linearGradient id="alloy" x2=".84" y2=".7"><stop stop-color="#69e9ff"/><stop offset=".24" stop-color="#fff"/><stop offset=".55" stop-color="#30819e"/><stop offset=".77" stop-color="#dfffff"/><stop offset="1" stop-color="#17daff"/></linearGradient><path id="keyDie" d="M6 71L39 12Q43 4 55 4H145Q155 4 160 12L174 29Q128 60 119 112Q117 116 108 116H41Q30 116 25 108L7 86Q2 79 6 71Z"/></defs></svg>');
  for(const b of root.querySelectorAll('.cluster button'))b.insertAdjacentHTML('afterbegin',plate);
  const get=sel=>root.querySelector(sel);
  get('.runner .west').append(el('movePad'));get('.runner .east').append(el('lookPad'));
  get('.ship .west').append(el('drivePad'));
  const stick=document.createElement('div');stick.className='analogPad';stick.id='pilotPad';stick.innerHTML='<i></i>';
  stick.setAttribute('aria-label','Look horizontally and vertically');get('.ship .east').append(stick);
  const pointers=new Map(),pilot=analog.bind(stick,'pilot');
  let page='radar',nextFire=0,nextDraw=0;
  const data=()=>activeMode.story?shift.read():null;
  const limit=()=>data()?.flags.shipBoost?2.1:1.8;
  const ready=()=>cityReady()&&!city.mapOpen&&!(activeMode.story&&shift.blocked);
  const release=()=>{beam.stop();for(const b of pointers.values())b.classList.remove('down');pointers.clear()};
  const held=k=>Number([...pointers.values()].some(b=>b.dataset.key===k));
  function runnerAttack(key){
    const s=data();if(!s||shift.zone?.bay?.afloat)return;
    if(shift.zone?.fleet?.active){
      if(key==='attack')shift.command('liftLoad');
      return;
    }
    shift.command(s.flags.equipped?'pulse':'strike',key==='attack'?'left':'right');
  }
  root.addEventListener('pointerdown',e=>{
    const b=e.target.closest('button');
    if(!b||!ready()||!['left','right','boost','run','fire','attack','attackRight'].includes(b.dataset.key))return;
    b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,b);b.classList.add('down');
    if(['attack','attackRight'].includes(b.dataset.key))runnerAttack(b.dataset.key);
    if(b.dataset.key==='fire')pulse();
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(event,e=>{
    const b=pointers.get(e.pointerId);pointers.delete(e.pointerId);if(!held('fire'))beam.stop();if(b&&!held(b.dataset.key))b.classList.remove('down');
  });
  for(const event of ['blur','resize','pagehide'])window.addEventListener(event,release);
  document.addEventListener('visibilitychange',release);
  const beam=createPhotonBeam(THREE,scene);
  function pulse(){
    const now=performance.now();
    const target=beam.fire(player,factoryActors,cityStaticClear,now);
    if(now>=nextFire){
      nextFire=now+530;
      if(target)cityTell('Rover disabled for 4 s',550);
      if(activeMode.story)cascade.cue(target?152:680);
    }
  }
  function select(k){
    page=page===k?'radar':k;nextDraw=0;
    cityHost.classList.toggle('deckPage',page!=='radar');
  }
  root.addEventListener('click',e=>{
    const k=e.target.closest('button')?.dataset.key;if(!k||!ready())return;
    const s=data();
    if(city.walking&&s&&(k==='map'||k==='supplies'))return shift.command(k==='map'?'deviceMap':'deviceSupplies');
    if(k==='map')return cityToggleMap();
    if(k==='exit')return s&&shift.gateDrive()||cityAccessShip();
    if(city.walking){
      if(k==='crouch'&&s&&shift.zone?.fleet?.active)return shift.zone.fleet.center();
      if(k==='crouch'&&s&&shift.zone?.bay?.afloat)return shift.command('deviceMap');
      if(k==='crouch'){api.crouch=!api.crouch;get('[data-key=crouch]').classList.toggle('down',api.crouch);return}
      if(!s){if(k==='interact')cityAccessShip();return}
      if(k==='interact'){
        if(!shift.use()){
          if(city.walkPos.distanceTo(player.pos)<=5&&!document.querySelector('#shift button:not([hidden])'))cityAccessShip();
          else cascade.use();
        }
        return;
      }
      if(['attack','attackRight'].includes(k)&&e.detail===0)return runnerAttack(k);
      if(['view','device','supplies'].includes(k))shift.command(k);
      return;
    }
    switch(k){
      case 'fire':if(!e.detail){pulse();setTimeout(()=>{if(!held('fire'))beam.stop()},115)}return;
      case 'view':yaw=pitch=0;return el('btnView').click();
      case 'display':{
        const order=['radar','missions','navigation','comms','vehicle','supplies','journal','systems','diagnostics'];
        select(order[(order.indexOf(page)+1)%order.length]);return;
      }
      case 'snapL':return snapLeft.click();
      case 'snapR':return snapRight.click();
      case 'mode':return togglePlayerTrail();
      case 'trail':return cityToggleTrail();
      case 'options':return el('btnPause').click();
      case 'boost':case 'left':case 'right':return;
      default:select(k);
    }
  });
  function sync(){
    const now=performance.now(),s=data();
    if(now<nextDraw)return;nextDraw=now+90;
    root.classList.toggle('free',!s);
    if(city.walking){
      get('[data-key=crouch]').setAttribute('aria-pressed',String(api.crouch));
      const helm=cityHost.classList.contains('atHelm');
      const fleet=s&&shift.zone?.fleet,ride=fleet?.active;
      cityText(get('[data-key=crouch] span'),ride?'Center':helm?'Map':'Crouch');
      cityText(get('[data-key=attackRight] span'),ride?'Rear':'Fire');
      cityText(get('[data-key=run] span'),ride?'Brake':helm?'Fast':'Run');
      cityText(get('[data-key=interact] span'),ride?'Exit':'Interact');
      cityText(get('[data-key=attack] span'),ride?.fork?(fleet.loaded?'Lower':'Lift'):'Fire');
      cityHost.classList.toggle('liftCab',!!ride?.fork);
      cityText(get('[data-key=left] span'),helm||ride?'Turn Left':'Strafe Left');
      cityText(get('[data-key=right] span'),helm||ride?'Turn Right':'Strafe Right');
      if(!s)return;
      if(ride){
        const gear=Math.abs(fleet.speed)<.08?'N':fleet.speed<0?'R':'D';
        const status=ride.fork?'FORK  '+gear+'  /  '+(fleet.loaded?'LOADED':'EMPTY'):ride.title;
        cityText(el('vitals'),status+'  /  '+Math.round(Math.abs(fleet.speed)*3.6)+' km/h  /  '+(100-ride.d.damage)+'%');
        return;
      }
      const f=s.flags,p=s.pin?.floor===s.floor?s.pin:null;
      const bearing=p?Math.atan2(p.x-city.walkPos.x,p.z-city.walkPos.z)-city.yaw:0;
      const marker=p?'  '+['↑','↖','←','↙','↓','↘','→','↗'][Math.round(bearing*4/Math.PI)&7]+' '+p.name+' '+Math.round(Math.hypot(p.x-city.walkPos.x,p.z-city.walkPos.z))+' u':'';
      cityText(el('vitals'),s.hp+' HP  ·  '+(f.equipped?'PHOTON '+s.charge+'/'+s.cells:f.blade==='cutter'?'BOX CUTTER':f.blade==='butterfly'?'BUTTERFLY':'FISTS')+(f.armored?'  ·  VEST':'')+(f.ar?'  ·  AR '+Math.round(city.walkPos.x)+' / '+Math.round(city.walkPos.z):'')+marker);
      for(const key of ['attack','attackRight'])get('[data-key='+key+']').title=f.equipped?'Fire emitter':f.blade?'Slash':key==='attack'?'Left punch':'Right punch';
      return;
    }
    cityText(get('[data-key=exit] span'),s&&Math.hypot(player.pos.x-60,player.pos.z+118)<9?'Gate 01':'Exit Ship');
    const speed=api.speed.toFixed(1)+' u/s',power=player.boost.toFixed(2)+'× / '+limit()+'×';
    cityText(get('#velocity b'),speed);
    cityText(get('#boostGauge b'),player.boost.toFixed(2)+'×');
    el('boostGauge').title=power;
    el('boostGauge').style.setProperty('--lit',Math.min(100,(player.boost-1)*100/(limit()-1))+'%');
    el('velocity').style.setProperty('--lit',Math.min(100,api.speed*100/(26*limit()))+'%');
    const type=player.trailMode==='temporary'?'Trail Fade':'Trail Perm',barrier=city.trailEnabled?'Trail On':'Trail Off';
    cityText(get('#trailType b'),type.slice(6));cityText(get('#barrier b'),barrier.slice(6));
    el('barrier').classList.toggle('live',city.trailEnabled);
    cityText(get('[data-key=mode] span'),type);
    cityText(get('[data-key=trail] span'),barrier);
    const fire=get('[data-key=fire]');
    fire.disabled=false;
    fire.title='Hold for photon beam';
    if(page==='radar')return;
    const pages={vehicle:'DRIVE\n'+speed+'\n'+power,navigation:'POSITION\n'+Math.round(player.pos.x)+' / '+Math.round(player.pos.z)+'\n'+citySector().id,
      systems:'PHOTON BEAM\n'+(held('fire')?'Active':'Ready')+'\nThrottle '+Math.round(city.throttle*100)+'%',
      tuning:limit()>1.8?'BOOST\n2.1× installed':'BOOST\n1.8× standard\nQ1 service bench',
      supplies:s?s.med+' kits\n'+s.parts+' parts\n'+s.water+' water\n'+s.credits+' credits':'Free drive',
      missions:s?(document.querySelector('#shift div')?.textContent||shift.goal()):'Explore factory',
      diagnostics:'RENDER\n'+renderer.info.render.calls+' draws\n'+renderer.info.memory.textures+' textures',
      comms:s?.lastMessage||(s?.flags.radio?'Radio online':'No radio link'),
      journal:s?'Shift '+s.seed+'\n'+Object.keys(s.flags).filter(k=>s.flags[k]).slice(-3).join('\n'):'Factory exploration'};
    cityText(el('screen'),pages[page]||'');
  }
  let yaw=0,pitch=0;
  const api={sync,limit,pilot,release,held,crouch:false,speed:0,
    trigger(){
      if(!ready())return release();
      if(!city.walking&&held('fire'))pulse();
      if(city.walking&&!shift.zone?.fleet?.active&&(held('attack')||held('attackRight'))&&data()?.flags.equipped)shift.command('pulse');
    },
    pan(dt){yaw=(yaw-pilot.x*dt*1.9)%(2*Math.PI);pitch=Math.max(-1.1,Math.min(1.1,pitch+pilot.y*dt*1.29))},
    look(camera){camera.rotateOnWorldAxis(THREE.Object3D.DEFAULT_UP,yaw);camera.rotateX(pitch)},
    reset(){
    yaw=pitch=0;
    release();api.speed=0;api.crouch=false;get('[data-key=crouch]').classList.remove('down');select('radar');
  }};
  return api;
}
