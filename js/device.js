// Maps are built from the same obstacles and workstations as the current floor.
function runnerChart(zone,state,point,regional){
  if(!regional){
    if(state.floor==='R01')return portMap(zone,state.flags,point);
    if(state.floor==='R02')return bayChart(zone,state.flags,point);
    if(state.floor==='R03')return ruralMap(zone,point,state.flags);
  }
  const map=document.createElement('canvas'),g=map.getContext('2d');
  map.width=720;map.height=360;map.style.cssText='width:100%;max-height:46vh;object-fit:contain;display:block;margin:6px auto';
  g.fillStyle='#081e2b';g.fillRect(0,0,720,360);
  g.fillStyle='#123040';
  for(let x=0;x<720;x+=24)g.fillRect(x,0,1,360);
  for(let y=0;y<360;y+=24)g.fillRect(0,y,720,1);
  if(regional){
    const nodes=[['R03','County Road',126,93],['R01','Industrial Park',360,93],['R02','Bay & islands',598,93],
      ['ST','Steam tunnels',126,264],['A','Moonskai Labs',360,264],['W','North Quay',598,264]];
    const here=nodes.some(n=>n[0]===state.floor)?state.floor:'A';
    g.strokeStyle='#789aae';g.lineWidth=5;
    for(const [a,b] of [[0,1],[1,2],[2,5],[1,5],[1,4],[4,3],[1,3],[4,5]]){
      g.beginPath();g.moveTo(nodes[a][2],nodes[a][3]);g.lineTo(nodes[b][2],nodes[b][3]);g.stroke();
    }
    for(const [key,name,x,y] of nodes){
      g.fillStyle=here===key?'#73fbff':'#18415a';g.fillRect(x-98,y-32,196,64);
      g.fillStyle=here===key?'#031c26':'#ecfaff';g.textAlign='center';g.font='bold 21px system-ui';
      g.fillText(name,x,y+7,182);
    }
    return map;
  }
  const solids=zone.solids,sites=zone.sites;
  const xs=solids.flatMap(o=>[o.minX,o.maxX]),zs=solids.flatMap(o=>[o.minZ,o.maxZ]);
  const x=Math.min(...xs),z=Math.min(...zs),w=Math.max(...xs)-x,h=Math.max(...zs)-z;
  const scale=Math.min(670/w,318/h),X=u=>360+(u-x-w/2)*scale,Y=v=>180+(v-z-h/2)*scale;
  g.fillStyle='#83a0ac';
  for(const o of solids)g.fillRect(X(o.minX),Y(o.minZ),Math.max(2,(o.maxX-o.minX)*scale),Math.max(2,(o.maxZ-o.minZ)*scale));
  g.font='bold 16px system-ui';g.fillStyle='#ffd474';
  sites.forEach((s,i)=>{g.beginPath();g.arc(X(s.x),Y(s.z),4,0,Math.PI*2);g.fill();g.fillText(i+1,X(s.x)+5,Y(s.z)-3)});
  g.translate(X(point.x),Y(point.z));g.rotate(-city.yaw);g.fillStyle='#34ffff';
  g.beginPath();g.moveTo(0,12);g.lineTo(-8,-9);g.lineTo(0,-6);g.lineTo(8,-9);g.fill();
  return map;
}

const facilityRadio=(()=>{
  const tracks=['ambient/emerald_night','cinematic_orchestral/civilization_rebuilds','country_americana/the_last_service_road',
    'drum_and_bass/velocity_break','dub_reggae/harbor_after_dark','electric_blues/blue_shift','funk/dockside_groove',
    'heavy_metal/alloy_rebellion','hip_hop/after_the_signal','industrial_rock/steel_horizon','jazz_fusion/midnight_circuit',
    'synthwave/neon_overdrive','techno/assembly_line','trance/ion_highway'];
  const names=tracks.map(path=>path.split('/')[1].replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase()));
  let player,playing=-1,retry=false;
  function stop(){player?.pause();playing=-1;retry=false}
  function tune(i,volume){
    if(i<0){if(playing>=0)stop();return}
    if(!player){player=new Audio();player.loop=true}
    if(player.volume!==volume)player.volume=volume;
    if(playing===i)return;
    playing=i;player.src='audio/13_music/'+tracks[i]+'.mp3';
    player.play().catch(()=>{if(playing===i)retry=true});
  }
  window.addEventListener('pointerdown',()=>{if(retry&&playing>=0){retry=false;player.play().catch(()=>retry=true)}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  function tick(state,p){
    if(!state||document.hidden||paused||!started||!activeMode.story)return stop();
    const setting=state.radioStation??-2;
    if(setting!==-2)return tune(setting,.22);
    const shop=state.floor==='R01'&&p.x>195&&p.x<242&&p.z>40&&p.z<62;
    const lounge=state.floor==='G'&&Math.abs(p.x-10)<4.8&&p.z>3;
    tune(shop?5:lounge?10:-1,shop?.15:.095);
  }
  function menu(state,dialog,save){
    const choose=i=>()=>{state.radioStation=i;stop();if(i>=0)tune(i,.22);save()};
    dialog('Moonskai FM',playing<0?'Choose a soundtrack or listen to nearby radios.':'Playing  /  '+names[playing],
      [['Area radios',choose(-2)],['Off',choose(-1)],...names.map((n,i)=>[n,choose(i)])]);
  }
  return {stop,tick,menu};
})();
