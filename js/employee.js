// Sample the supplied white-backed first-person sheets once on demand.
// Keep the original photos intact. Only edge-connected white is transparent.
const fieldArt=(()=>{
  const cache=new Map();
  function texture(key){
    if(!cache.has(key)){
      const source=new Image();
      source.src='images/06_props/field/'+key+'.jpg';
      cache.set(key,source.decode().then(()=>{
        const c=document.createElement('canvas'),w=c.width=680,h=c.height=396;
        const g=c.getContext('2d');
        g.drawImage(source,source.width*.31,source.height*.39,source.width*.69,source.height*.61,0,0,w,h);
        const pixels=g.getImageData(0,0,w,h),p=pixels.data;
        const q=new Uint32Array(w*h);
        let a=0,b=0;
        function visit(i){
          const n=i*4;
          if(!p[n+3]||Math.min(p[n],p[n+1],p[n+2])<219)return;
          p[n+3]=0;q[b++]=i;
        }
        // Separate sleeves can enclose a second background region at the bottom.
        for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x)}
        for(let y=1;y<h-1;y++){visit(y*w);visit(y*w+w-1)}
        while(a<b){
          const i=q[a++];
          if(i%w)visit(i-1);
          if(i%w<w-1)visit(i+1);
          if(i>=w)visit(i-w);
          if(i<w*(h-1))visit(i+w);
        }
        g.putImageData(pixels,0,0);
        return c.toDataURL('image/png');
      }));
    }
    return cache.get(key);
  }
  function apply(img,key){
    if(img.dataset.field===key)return;
    img.dataset.field=key;
    if(!key){img.src='images/06_props/interiors/field-emitter.png';return}
    texture(key).then(url=>{if(img.dataset.field===key)img.src=url}).catch(()=>{cache.delete(key);delete img.dataset.field});
  }
  return {apply};
})();
// Stable item identifiers are stored in the same save as the campaign.
const employeeKit=(()=>{
  const catalog={
    cutter:['Box cutter','Issued at the start of every shift. Opens sealed supply cartons.'],
    badge:['Employee badge','Registered at the main desk. Opens Administration.'],
    pass:['Service key card','Unlocks the lift and enables emergency lift power. Grants access to research and plant services.'],
    radio:['Staff radio','Receive the latest report from dispatch.'],
    vest:['Protective vest','Reduces the damage taken in service areas by 40%.'],
    'repair kit':['Repair kit','Service the Q2 robot cradle or prepare a bypass in the Q1 workshop.'],
    'cargo manifest':['Cargo manifest','Bay 04 • Waterfront exchange • 07:15'],
    'dispatch log':['Dispatch log','The exchange failed before the main entrance was hit.'],
    regulator:['Regulator','Bring to UPS control on B1.'],
    sample:['Prototype','Recovered from the upper laboratory. Deliver to communications.'],
    'signal trace':['Signal trace','Recovered records for the communications terminal.'],
    med:['First aid','One kit restores up to 55 HP or helps an injured coworker.']
  };
  function open({state,dialog,save,report,chooseWeapon,sync=()=>{}}){
    const f=state.flags;
    const actions=[];
    function loadout(label,equipped,image,style=""){
      const active=(equipped||!f.blade)&&!!f.equipped===equipped&&(!equipped||(state.emitterStyle||"")===style);
      actions.push([label+(active?' • active':''),()=>{
        if(equipped)state.emitterStyle=style;
        if(chooseWeapon)return chooseWeapon(equipped?'photon':'fists');
        f.equipped=equipped;f.blade=null;sync();save();
      },image]);
    }
    loadout('Fists',false,'field/glove.jpg');
    if(chooseWeapon){
      for(const [id,title] of [['cutter','Box cutter'],['butterfly','Butterfly knife']])
        actions.push([title+(!f.equipped&&f.blade===id?' • active':''),()=>chooseWeapon(id)]);
    }
    if(f.emitter)loadout('Photon emitter  '+state.charge+' / '+state.cells,true,'interiors/field-emitter.png');
    if(f.emitter)for(const style of ['cyan','violet','amber']){
      loadout(style[0].toUpperCase()+style.slice(1)+'  /  Photon',true,'field/'+style+'.jpg',style);
    }
    if(f.optics)actions.push([f.ar?'Remove AR glasses':'Wear AR glasses',()=>{f.ar=!f.ar;sync();save()}]);
    for(const [id,[title,detail]] of Object.entries(catalog)){
      if(id==='cutter'&&chooseWeapon)continue;
      if(id!=='cutter'&&(id==='med'?!state.med:!f[id]))continue;
      const inspect=()=>{
        const options=[];
        function change(label,apply){options.push([label,()=>{apply();sync();save();show()}])}
        if(id==='vest')change(f.armored?'Remove vest':'Wear vest',()=>f.armored=!f.armored);
        if(id==='radio')options.push(['Receive report',report]);
        if(id==='med'&&state.hp<100)change('Treat injuries',()=>{state.med--;state.hp=Math.min(100,state.hp+55)});
        options.push(['Inventory',show]);dialog(title,detail,options);
      };
      actions.push([title+(id==='med'?' × '+state.med:id==='vest'&&f.armored?' • worn':''),inspect,id==='cutter'?'field/carton.jpg':({med:'case/01_medical.png',badge:'case/07_keycard.png',pass:'case/07_keycard.png',radio:'case/09_radio.png','repair kit':'case/06_wrench.png'})[id]]);
    }
    function show(){open({state,dialog,save,report,chooseWeapon,sync})}
    dialog('Equipment   /   '+state.hp+' HP',(f.equipped?'Fire • Photon pulse':'Fire • Unarmed strike')+'\nSelect gear to equip or inspect. Use Interact at sealed cartons.',actions);
  }
  return {open};
})();

function lobbyInteraction({k,f,state,sound,say,offer,mark,travel,dialog,speak,save}){
  switch(k){
    case 'production':travel('factory','door');break;
    case 'exit':travel('A','egress');break;
    case 'eastReturn':travel('A','eastReturn');break;
    case 'admin':if(f.badge||f.pass)travel('G','door');else say('Register at the left desk for an employee badge.');break;
    case 'wash':travel('WC','door');break;
    case 'foyer':travel('A','wash');break;
    case 'welcome':{
      const line=f.breach?(f.aided?'They got him out of the glass. Thank you. Mara’s in Administration.':'I was talking to him and then… glass everywhere. He’s by the security desk. Please, go check on him. Mara’s in Administration.'):'Welcome to Moonskai Labs. We have a prototype demonstration today. Your shift starts in Q1.';
      if(f.breach&&f.receptionBriefed){
        if(!f.badge)offer('Your badge is ready.','Collect employee badge',()=>mark('badge','Administration is on the west wall.'));
        else say(f.aided?'Thank you for helping.':'The first-aid cabinet is on the east wall.');
        break;
      }
      if(f.breach){f.receptionBriefed=true;save()}
      speak('Reception',line);
      if(!f.badge)offer(line,'Collect employee badge',()=>mark('badge','Administration is on the west wall, across from the emergency exit.'));
      else say(line);break;
    }
    case 'watch':
      speak('Security',!f.breach?'Visitor checks are running normally. The new service robot is on display by the west wall.':!f.radio?'Dispatch, come in… I can’t get through. Someone’s hurt beside my desk. Take this radio and vest.':f.aided?'Thank you for helping.':'An employee is hurt beside the security desk. Use a first-aid kit.');
      if(!f.pass){
        const kit=f.breach&&!f.radio;
        offer(kit?'Take the radio, vest and service key card. Please help the employee beside my desk.':'Your service key card is ready for collection.',
          kit?'Collect equipment and service key card':'Collect service key card',()=>{
            if(kit)f.radio=f.vest=true;
            mark('pass','Service lifts unlocked.');say(kit?'First aid is on the east wall.':'Show your key card at the service lift.');
          });
      }
      else if(!f.breach)say('Visitor checks are running normally. The new service robot is on display by the west wall.');
      else if(!f.radio)offer('Dispatch, come in… I can’t get through. Someone’s hurt beside my desk. Take this radio and vest.','Collect equipment',()=>{
        f.radio=f.vest=true;save();say('Open Journal → Inventory to wear the vest or check the radio. First aid is on the east wall.');
      });
      else say(f.aided?'The emergency stores on B1 still have a missing mechanic.':'An employee is hurt beside the security desk. Use a first-aid kit.');
      break;
    case 'entry':
      if(f.breach)mark('truckLog','The truck belongs to a missing freight crew. Its paperwork lists prototype controllers bound for the waterfront.');
      else say('Main entrance • Visitor arrivals open. Use the rear corridor to reach production.');
      break;
    case 'injured':
      if(!f.aided)speak('Employee',state.med?'You found a kit. Can you stay with me a second? My hands won’t stop shaking.':'Wait… don’t pull me up. I can’t put weight on my ankle. There’s a first-aid cabinet on the wall.');
      if(f.aided)say('The employee has checked in with Security.');
      else if(!state.med)say('Wait… don’t pull me up. I can’t put weight on my ankle. There’s a first-aid cabinet on the east wall.');
      else offer('You found a kit. Can you stay with me a second? My hands won’t stop shaking.','Use one medical kit',()=>{state.med--;mark('aided','Return to the security desk for service access.');speak('Employee','Thank you. I’ll check with Security.')});
      break;
    case 'aidCase':
      if(f.caseOpen)say('The cabinet is empty.');
      else offer('Two sealed first-aid kits.','Take both kits',()=>{state.med+=2;mark('caseOpen','Two kits added to your inventory.')});
      break;
    case 'demo':say('Service robotics • The calibration line is on the Q2 east wall. Maintenance carries the repair kits.');break;
    case 'calibrate':
      if(f.calibrated)say('Service unit online. The vehicle inspection report is available at the next station.');
      else if(!f['repair kit'])say('Sensor fault. Retrieve the repair kit at the Q1 parts locker (−95, −98).');
      else offer('The cradle reports an offline sensor.','Install sensor module',()=>{state.med++;sound?.('robot_scan');mark('calibrated','Service unit online. Retrieved one emergency kit. Check the vehicle station at 117, −69.')});
      break;
    case 'vehicleQA':
      if(!f.calibrated)say('Waiting for the calibration report from the robotics cradle at 117, −76.');
      else mark('inspected','Chassis and energy systems passed. The shipping order lists the waterfront as its destination.');
      break;
    default:return false;
  }
  return true;
}
