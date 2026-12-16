// SB-01: public information only. No wall-clock timestamp enters a save.
const storyTime=(()=>{
  const reports=`F00|Day shift has started at Moonskai Labs.
F00/R01|Emergency crews are accounting for staff. Port shipments are delayed.
R05|Damage in the business district has closed several blocks.
R04/R05/R07|Temporary travel restrictions are disrupting public transport.
R01/R03|Operators report unscheduled movements by autonomous equipment.
R02/R08|Ferry delays are holding up parts deliveries.
R06|Local drivers are gathering to remember those lost this week.
R03|Small towns report shortages of basic supplies.
R01|Some dock work has resumed. Cargo counts disagree.
F00|A witness disputes the first report of the theft.
R05|Crews are stabilizing damaged blocks. Some streets have reopened.
R04|Neighborhood shops are coordinating mutual aid.
R06|Garages now advertise recovery equipment alongside racing services.
R08|Passenger traffic is returning. Several dockworkers have relocated.
F00|Investigators are comparing machine logs with staff records.
R03|Farm machines are running outside scheduled hours. Deliveries are late.
R05|Officials are debating emergency rules for photon technology.
R02|A station has lost power. Poor visibility is affecting the crossing.
R01|Recovery workshops are putting salvaged components to use.
R04|Infrastructure damage has changed access to residential streets.
R06|The regional Photon Racing series has begun.
F00|Moonskai Labs opposes using photon barriers to imprison people.
R07|A damaged connection has closed. A diversion remains open.
R05|Temporary offices have opened outside the damaged blocks.
R03|The clinic is under pressure. Residents disagree over outside assistance.
R08|Ownership of a recovered consignment is in dispute.
R01|A robot recovery center is seeking the supplies needed to open.
R04|Recovery varies sharply from one neighborhood to another.
R06|Racing groups are divided over commercial deliveries.
WORLD|First month review
F00|Researchers are comparing three patterns of machine behavior.
R05|Businesses are debating who will pay for rebuilding.
R02|An island relay is dropping transmissions.
R03|The community market has opened. Local supply prices have changed.
R07|Road maintenance has forced temporary diversions.
R04|Displaced employees are checking in with local employers.
R06|Independent racers are competing in teams.
R01|Local mediators are hearing disputes over recovered equipment.
F00|The theft inquiry is examining records from multiple purchasers.
R08|Restored terminals are adding passenger and freight services.
R05|Investigators disagree over preliminary findings from Day 003.
R03|Farms and workshops have requested help with autonomous machines.
R04|Residents are seeking support to convert a vacant shop into a resource center.
R02|An abandoned vessel has been spotted drifting in the bay.
WORLD|Midpoint review
F00|The line supervisor is checking power, staffing and supplies for a limited restart.
R01|Prototype components appear on a verified salvage inventory.
R06|Designers have announced a new competition barrier class.
R05|Inspectors are reviewing the fate of a damaged building.
R03|A resident reports a machine apparently protecting people.
R08|Transport operators are proposing a regular supply route.
R04|Residents and officers are discussing public safety.
R07|Crews are seeking supplies for temporary charging stations.
F00|Investigators are checking an employee account against surviving records.
R02|The island shelter needs support to remain open.
R01|A recovery business is looking for help moving heavy machinery.
R06|A sponsor is offering racers a nonexclusive series.
R05|Witnesses have clarified part of the district inquiry.
R03|Safe passage on the damaged rural road depends on repairs.
WORLD|Second month review
F00|Moonskai Labs is negotiating limited machine recovery contracts.
R04|Neighborhoods are revising their safety arrangements.
R01|A port workshop is assessing stock for replacement parts.
R05|Public meetings address rebuilding and alleged misconduct.
R08|Boat operators are expanding connections to the islands.
R03|Residents have organized a repair fair and vehicle competition.
R06|Clubs are reviewing their leadership.
F00|A recovered machine record helps distinguish two separate incidents.
R02|Marine infrastructure is undergoing maintenance.
R07|Freight traffic is recovering where road repairs are complete.
R04|Local residents are seeking help with personal concerns.
R05|Some shops have resumed normal hours. Other blocks remain damaged.
R01|Recovery crews dispute ownership and repair standards.
F00|The research inquiry is reviewing corroborating evidence.
R06|Regional championship qualifying has begun.
R03|Residents are reviewing the future of the clinic and community market.
R08|The marina is expanding boat services.
R02|A recovery team reports an unusual, apparently peaceful machine signal.
R07|Regional transport operators have agreed on new arrangements.
R05|New evidence is helping clarify the district inquiry.
F00|Management is reviewing production and the return of employees.
R04|Residents are taking stock of neighborhood reconstruction.
R06|Drivers are debating a permanent role for the racing network.
R01|A recovery exhibition features repaired machines.
R03|Neighboring towns report different needs and opportunities.
R08|Operators are considering additional regional travel services.
R02|Bay communities are reassessing safety and supplies.
R05|Public agencies are reviewing their emergency response.
WORLD|Three months of personal accounts
WORLD|Season review`.split('\n').map(line=>line.split('|'));
  const daySeconds=86400,rate=12,dayText=n=>String(n).padStart(3,'0');
  function publish(s,n){
    const c=s.calendar,f=s.flags;
    if(n>reports.length||c.history[n])return;
    const [region,base]=reports[n-1];
    let news=base;
    if(n===2)news+=f.aided?' The injured employee checked in with Security.':' Security is still seeking a welfare check in the foyer.';
    if(n===9&&f['I-M1']>=4)news+=' Your routing slip put the relief cargo back in transit.';
    if(n===18)f.fogThrough=19;
    if(n===25)news+=f.clinicPower?' The medicine fridge is running.':' The clinic still needs backup power.';
    if(n===27&&f.crewSafe)news='The machine recovery crew has returned to the industrial park.';
    if(n===46){
      f.lineRestarted=!!(f.power&&f.evacuated&&f.delivered);
      news=f.lineRestarted?'Limited production has resumed.':'Production is waiting for power, staff or freight.';
    }
    if(n===76)news+=f.clinicSigned?' The clinic has a signed supply receipt.':' Staff are still seeking deliveries.';
    if(region==='WORLD'||n===81)news+=' · '+[f.power?'Backup online':'Backup offline',f.aided?'Employee assisted':'No aid recorded',f.delivered?'Freight delivered':'Freight pending',f.clinicSigned?'Clinic supplied':'Clinic awaiting supplies'].join(' · ');
    c.history[n]={region,news};
  }
  function init(s){
    const c=s.calendar??={seconds:7*3600,history:{}};
    const day=s.flags.day=1+Math.floor(c.seconds/daySeconds);
    for(let n=1;n<=Math.min(90,day);n++)publish(s,n);
    if(s.flags.breach)breach(s);
    return c;
  }
  function breach(s){
    const entry=s.calendar.history[1];
    entry.news='A truck breached the public entrance. Security is accounting for staff.';
  }
  function advance(s,elapsed){
    const c=s.calendar||init(s);
    if(!Number.isFinite(elapsed)||elapsed<=0)return false;
    const before=s.flags.day;
    c.seconds+=elapsed*rate;
    const today=1+Math.floor(c.seconds/daySeconds);
    for(let n=before+1;n<=Math.min(today,90);n++)publish(s,n);
    s.flags.day=today;
    return before!==today;
  }
  function label(s){
    const minutes=Math.floor(s.calendar.seconds/60)%1440;
    return 'DAY '+dayText(s.flags.day)+'  ·  '+String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
  }
  function open(s,modal,dialog,close,selected=Math.min(90,s.flags.day)){
    const today=s.flags.day,entry=s.calendar.history[selected];
    dialog(label(s),'',[],true);
    modal.classList.add('storyCalendar');
    const nav=document.createElement('nav'),grid=document.createElement('div'),body=document.createElement('p');
    const button=(parent,text,fn,disabled=false)=>{
      const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;b.disabled=disabled;
      parent.append(b);return b;
    };
    const start=Math.floor((selected-1)/30)*30+1;
    const pick=n=>open(s,modal,dialog,close,n);
    button(nav,'‹',()=>pick(start-1),start===1);
    button(nav,dayText(start)+' – '+dayText(start+29),()=>pick(Math.min(today,90)));
    button(nav,'›',()=>pick(start+30),start===61);
    button(nav,'Close',close);
    modal.children[1].replaceWith(nav);
    for(let n=start;n<start+30;n++){
      const b=button(grid,n,()=>pick(n),n>today);
      b.setAttribute('aria-label','Day '+dayText(n));
      if(n===today)b.setAttribute('aria-current','date');
      if(n===selected)b.setAttribute('aria-pressed','true');
    }
    body.textContent=entry?'Day '+dayText(selected)+'  /  '+entry.region+' · '+entry.news:'Reports appear as each day begins.';
    modal.append(grid,body);
  }
  return {init,advance,label,open,breach,rate};
})();
