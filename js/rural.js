// WA-01 / R03. Keep room identities and discoveries stable across visits.
const ruralJobs={
  'R-B01-L0-R1':['Trade at the general store',1],
  'R-B02-L0-R2':['Ask about the generator',0],
  'R-B03-L0-R1':['Check on the clinic',7],
  'R-B03-L0-R2':['Deliver the sealed case'],
  'R-B03-L0-R3':['Check the medicine fridge'],
  'R-B03-L0-R4':['Read the shift ledger'],
  'R-B04-L0-R2':['Read county notices',4],
  'R-B05-L0-R2':['Check the pantry'],
  'R-B06-L0-R3':['Inspect sealed carton'],
  'R-B07-L0-R2':['Salvage parts'],
  'R-B08-L0-R3':['Deliver drinking water',6],
  'R-B09-L0-R1':['Check workshop records'],
  'R-B10-L0-R1':['Check on a neighbor',5],
  'R-B11-L0-R2':['Check supply drop']
};
function ruralGuide(zone,f,p){
  const key=f.ruralGoal||'R-B03-L0-R1',target=zone.aims[key];
  if(!target)return 'County Road • Journal for local map';
  const angle=Math.atan2(target.x-p.x,target.z-p.z)-city.yaw;
  return ['↑','↖','←','↙','↓','↘','→','↗'][Math.round(angle*4/Math.PI)&7]+'  '+target.name+'  ·  '+Math.round(Math.hypot(target.x-p.x,target.z-p.z))+' m';
}
function ruralUse(k,s,dialog,save,travel,trade,enter,speak){
  const f=s.flags;
  const say=line=>dialog('County Road',line);
  function collect(id,line,reward){
    if(f[id])return say('Already collected on this shift.');
    f[id]=true;reward();save();say(line);
  }
  switch(k){
    case 'county':return dialog('Industrial park','Return to the west entrance?',[['Travel to R01',()=>travel('R01','country')]]);
    case 'busSouth':case 'busTown':{
      const town=k==='busSouth';
      return dialog('County shuttle',town?'Next stop • Clinic and general store':'Next stop • Industrial park junction',
        [['Ride shuttle',()=>{enter(503,town?401:766,town?Math.PI:0);save()}]]);
    }
    case 'R-B01-L0-R1':return trade();
    case 'R-B02-L0-R2':return say(f.clinicPower?'The clinic lights are back. Good work.':'The clinic needs two spare parts. Check the mill or look in the tool room at the barn.');
    case 'R-B03-L0-R1':
      if(f.clinicPower){
        const done=f.clinicDelivered;
        const line=done?'You made it. The night crew can take over from here.':'We have power. Can you bring the sealed case to treatment?';
        speak('Nurse Elena',line);
        if(f.clinicSigned)return say('Elena has signed the night shift report. The clinic is running again.');
        if(done)return dialog('Elena • Night shift',line,[['Sign delivery receipt',()=>collect('clinicSigned','Received 45 credits and a medical kit.',()=>{s.credits+=45;s.med++;f.ruralGoal='R-B08-L0-R3'})]]);
        const next=f.clinicCase?2:f.clinicLedger?3:4;
        return dialog('Elena • Night shift',line,[['Mark '+['','','treatment','medical store','staff room'][next],()=>{f.ruralGoal='R-B03-L0-R'+next;save()}]]);
      }
      speak('Nurse Elena','The lights went out. We need two spare parts for the backup unit.');
      if(s.parts<2)return dialog('Clinic • Backup power','The medicine fridge is warming up. Can you bring two spare parts? The barn and salvage mill both have stock.',[['Mark barn',()=>{f.ruralGoal='R-B06-L0-R3';save()}]]);
      return dialog('Clinic • Restore power','Use two spare parts to restore refrigeration?',[['Restore power',()=>{s.parts-=2;s.med++;s.credits+=35;f.clinicPower=true;f.ruralGoal='R-B03-L0-R4';save();say('The compressor hums back to life. Received a kit and 35 credits. Check the staff room ledger for the night shift.')} ]]);
    case 'R-B03-L0-R4':
      if(!f.clinicPower)return say('The staff terminal has no power. Check with Elena in Reception.');
      if(f.clinicLedger)return say('Night shift • Sealed case 04 goes to Treatment.');
      return collect('clinicLedger','Case 04 is waiting in the medical store. Its order number matches the shipment at the isolated workshop.',()=>{f.ruralGoal='R-B03-L0-R3'});
    case 'R-B03-L0-R3':
      if(!f.clinicLedger)return say('The collection record is in the staff room. Check it before taking a case.');
      if(f.clinicCase||f.clinicDelivered)return say('Case 04 has been checked out.');
      return dialog('Medical store','Case 04 • Reserved for the night shift.',[['Collect sealed case',()=>collect('clinicCase','Take the case across the hall to Treatment.',()=>{f.ruralGoal='R-B03-L0-R2'})]]);
    case 'R-B03-L0-R2':
      if(f.clinicDelivered)return say('Case received. The receipt is at Reception.');
      if(!f.clinicCase)return say('Delivery station • Waiting for case 04 from the medical store.');
      return dialog('Treatment','Leave case 04 at the handover station?', [['Deliver case',()=>collect('clinicDelivered','Delivery recorded. Return to Elena at Reception.',()=>{delete f.clinicCase;f.ruralGoal='R-B03-L0-R1'})]]);
    case 'R-B04-L0-R2':return say('The city approach is closed. County Road south still leads back to the industrial park.');
    case 'R-B06-L0-R3':return f.barnBox?say('The carton is empty.'):dialog('Sealed shipment','A clinic label is visible under the farm delivery sticker.',[['Open with box cutter',()=>collect('barnBox','Two spare parts recovered. The label lists the isolated workshop.',()=>{s.parts+=2;f.ruralGoal='R-B03-L0-R1'})]]);
    case 'R-B07-L0-R2':return collect('millParts','Recovered two spare parts.',()=>s.parts+=2);
    case 'R-B05-L0-R2':return collect('pantry','Packed two bottles of water for the community hall.',()=>s.water+=2);
    case 'R-B08-L0-R3':
      speak('Organizer',f.hallAid?'Thanks again. Everyone has enough water for tonight.':s.water<2?'We need two bottles of water. Check the farmhouse kitchen or general store.':'Can you leave two bottles for the families staying here?');
      if(f.hallAid)return say('Thanks again. Everyone has enough water for tonight.');
      if(s.water<2)return say('We need two bottles of water. Check the farmhouse kitchen or general store.');
      return dialog('Community hall','Leave two bottles for displaced families?',[['Donate water',()=>{s.water-=2;s.credits+=18;f.hallAid=true;save();speak('Organizer','Thanks again. Everyone has enough water for tonight.');say('Relief delivery completed. Received 18 credits.')} ]]);
    case 'R-B09-L0-R1':return collect('workshopLog','The clinic shipment passed through here under a second order number. The same number appears on a waterfront invoice.',()=>s.credits+=10);
    case 'R-B10-L0-R1':return say(f.hallAid?'My family got the water. Thank you.':'They moved my family to the community hall on the west road.');
    case 'R-B11-L0-R2':return collect('homeDrop','Recovered a spare medical kit.',()=>s.med++);
  }
}
function ruralMap(zone,p,f){
  const c=document.createElement('canvas');c.width=900;c.height=720;c.style.cssText='width:100%;max-height:42vh;object-fit:contain;display:block';
  const g=c.getContext('2d');g.scale(.9,.9);g.fillStyle='#112e2b';g.fillRect(0,0,1000,800);
  for(const road of ruralPlan.roads){
    const [[x,z],[X,Z]]=road.centerline;
    g.strokeStyle='#507279';g.lineWidth=road.width_m;g.beginPath();g.moveTo(x,z);g.lineTo(X,Z);g.stroke();
  }
  g.textAlign='center';g.font='bold 17px system-ui';
  for(const b of ruralPlan.buildings){
    const [x,z,X,Z]=b.bounds;
    g.fillStyle='#264853';g.fillRect(x,z,X-x,Z-z);g.fillStyle='white';g.fillText(b.name,(x+X)/2,(z+Z)/2,X-x);
    g.fillRect(b.entrance[0]-5,b.entrance[1]-5,10,10);
  }
  for(const [point,color] of [[zone.aims[f.ruralGoal||'R-B03-L0-R1'],'#ffc659'],[p,'#71fffa']]){
    if(!point)continue;
    g.fillStyle=color;g.beginPath();g.arc(point.x,point.z,10,0,2*Math.PI);g.fill();
  }
  g.fillStyle='white';g.fillText('↓ Industrial park',598,788);
  return c;
}
