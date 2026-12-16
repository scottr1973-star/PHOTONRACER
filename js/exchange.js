// Only replaceable goods can enter the exchange. Mission inventory stays separate.
const supplyExchange=(()=>{
  const goods={med:['First aid kit',18,10],cells:['Photon cell',5,3],parts:['Spare parts',12,7],water:['Drinking water',6,3]};
  function init(s){
    s.credits??=65;s.parts??=0;s.water??=1;
    s.locker??={med:0,cells:0,water:0,parts:0};
  }
  function quote(s,id){
    const item=goods[id];
    if(!item||s.floor!=='R03')return item;
    const day=s.flags.day||1;
    let cost=item[1];
    if(day>=8&&day<34&&['med','water'].includes(id))cost+=id==='med'?4:2;
    if(day>=34&&['parts','water'].includes(id))cost-=id==='parts'?2:1;
    if(day>=76&&id==='med'&&s.flags.clinicSigned)cost-=3;
    return [item[0],cost,item[2]];
  }
  function change(s,id,op){
    init(s);
    const item=quote(s,id);if(!item)return false;
    if(op==='buy'&&s.credits>=item[1]){s.credits-=item[1];s[id]++}
    else if(op==='sell'&&s[id]>0){s.credits+=item[2];s[id]--}
    else if(op==='store'&&s[id]>0){s.locker[id]++;s[id]--}
    else if(op==='take'&&s.locker[id]>0){s.locker[id]--;s[id]++}
    else if(op==='trade'&&id==='parts'&&s.parts>=2){s.parts-=2;s.med++}
    else if(op==='trade'&&id==='med'&&s.med>0){s.med--;s.cells+=3}
    else if(op==='use'&&s[id]>0){
      if((id==='med'||id==='water')&&s.hp<100)s.hp=Math.min(100,s.hp+(id==='med'?55:10));
      else if(id==='cells'&&s.flags.emitter&&s.charge<3)s.charge++;
      else if(id==='parts'&&!s.flags['repair kit'])s.flags['repair kit']=true;
      else return false;
      s[id]--;
    }else return false;
    return true;
  }
  function show(s,dialog,commit,selected,receipt=''){
    init(s);
    const options=[],balance=s.credits+' credits';
    if(!selected){
      const order=s.packOrder??'type',items=Object.keys(goods);
      if(order==='name')items.sort((a,b)=>goods[a][0].localeCompare(goods[b][0]));
      if(order==='quantity')items.sort((a,b)=>s[b]-s[a]);
      const art={med:'01_medical',cells:'05_power_cell',parts:'06_wrench'};
      const icons={water:'\u{1F4A7}',parts:'\u2699',med:'\u271A',cells:'\u03DF'};
      for(const id of items)options.push([(art[id]?'':icons[id])+'  '+goods[id][0]+'   \u00d7'+s[id]+'   /   '+s.locker[id],()=>show(s,dialog,commit,id),art[id]?'case/'+art[id]+'.png':null]);
      if(typeof shift!=='undefined'){
        options.push(['Local map',()=>shift.command('localMap'),'case/03_map.png'],
          ['Photon City region',()=>shift.command('regionMap'),'case/03_map.png']);
      }
      options.push(['Sort / '+order,()=>{s.packOrder={type:'quantity',quantity:'name',name:'type'}[order];commit();show(s,dialog,commit)}]);
      dialog('Field case   /   '+balance,'Carried / Locker   /   '+s.hp+' HP   /   '+s.charge+' / 3 charge',options);
      if(typeof document!=='undefined'){
        const buttons=document.querySelectorAll('#dialogue button');
        items.forEach((id,i)=>{if(buttons[i])buttons[i].classList.add('packItem',id)});
      }
      return;
    }
    const id=selected,[name,buy,sell]=quote(s,id);
    const offer=(label,op)=>{
      const preview={...s,flags:{...s.flags},locker:{...s.locker}};
      if(change(preview,id,op))options.push([label,()=>{
        if(!change(s,id,op))return;
        commit();show(s,dialog,commit,id,label+' ✓');
      }]);
    };
    offer('Buy · '+buy,'buy');offer('Sell · '+sell,'sell');
    offer('Store one','store');offer('Take one','take');
    offer({med:'Heal 55 HP',cells:'Restore one charge',water:'Drink · 10 HP',parts:'Make repair kit'}[id],'use');
    if(id==='parts')offer('Trade 2 parts for 1 kit','trade');
    if(id==='med')offer('Trade 1 kit for 3 cells','trade');
    options.push(['All supplies',()=>show(s,dialog,commit)]);
    dialog(name+'   •   '+balance,'Carried '+s[id]+'   /   Locker '+s.locker[id]+'   •   '+s.hp+' HP\nBuy '+buy+' credits   •   Sell '+sell+' credits\n'+receipt,options);
  }
  return {init,change,show};
})();
