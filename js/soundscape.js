// Shared decoded samples. A single ambient bed and motor follow the current region.
const shiftAudio=(()=>{
  const folders={
    '01_vehicles':'marine_electric_motor marine_thruster_start marine_thruster_stop',
    '03_impacts':'metal_debris concrete_scrape glass_panel_break steel_beam_impact vehicle_collision_metal',
    '06_machinery':'service_elevator_start valve_pressure_relief boiler_room transformer_hum',
    '07_interactions':'industrial_gate_open freight_elevator_door terminal_power_on',
    '08_robots':'robot_scan',
    '09_environment':'water_lapping harbor_water_swell waterfront_wind factory_room_tone underground_drainage',
    '11_interface':'radar_ping warning_alert discovery_confirmed'
  };
  const paths=new Map(),cache=new Map(),loops=new Map();
  for(const [folder,list] of Object.entries(folders))for(const file of list.split(' '))paths.set(file,folder+'/'+file);
  for(const kind of ['wood_dock','concrete','gravel','steel','wet_concrete'])for(let i=1;i<=3;i++){
    const file=kind+'_step_0'+i;paths.set(file,'05_footsteps/shoes/'+file);
  }
  let prev=null,walk=0,foot=0,enabled=true;
  const available=()=>enabled&&audioCtx?.state==='running'&&master&&!paused&&!document.hidden;
  function play(name,volume=.46,rate=1,slot=null){
    if(!available()||!paths.has(name))return;
    const ctx=audioCtx,entry={name,ctx,volume,rate};
    if(slot)loops.set(slot,entry);
    if(!cache.has(name))cache.set(name,fetch('audio/'+paths.get(name)+'.wav')
      .then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data))
      .catch(()=>{cache.delete(name);return null}));
    cache.get(name).then(buffer=>{
      if(slot&&loops.get(slot)!==entry)return;
      if(!buffer||!available()||ctx!==audioCtx){if(slot)loops.delete(slot);return}
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=buffer;source.loop=!!slot;source.playbackRate.value=entry.rate;
      gain.gain.value=entry.volume;source.connect(gain).connect(master);
      entry.source=source;entry.gain=gain;source.start();
    });
  }
  function loop(slot,name,volume,rate=1){
    const e=loops.get(slot);
    if(e&&(name!==e.name||audioCtx!==e.ctx||!available())){
      e.source?.stop();loops.delete(slot);
    }
    if(!available()||!name)return;
    if(!loops.has(slot))return play(name,volume,rate,slot);
    e.volume=volume;e.rate=rate;
    if(e.source){
      e.source.playbackRate.setTargetAtTime(rate,audioCtx.currentTime,.15);
      e.gain.gain.setTargetAtTime(volume,audioCtx.currentTime,.15);
    }
  }
  function stop(){
    for(const entry of loops.values())entry.source?.stop();
    loops.clear();prev=null;walk=0;
  }
  function tick(id,bay,p){
    if(!available()){if(loops.size)stop();return}
    const afloat=bay?.afloat;
    const bed={factory:'factory_room_tone',R01:'waterfront_wind',R02:'water_lapping',W:'water_lapping',ST:'boiler_room',B:'underground_drainage',L:'transformer_hum'}[id];
    loop('room',bed,.14);
    const speed=Math.abs(bay?.speed||0)/34;
    loop('motor',afloat?'marine_electric_motor':null,.09+speed*.27,.74+speed*.65);
    if(!prev||prev.id!==id){prev={id,x:p.x,z:p.z};walk=0}
    const delta=Math.hypot(p.x-prev.x,p.z-prev.z);prev.x=p.x;prev.z=p.z;
    if(!afloat&&delta<2.2){
      walk+=delta;
      // Two contacts per stride, matching the player pose cadence.
      const stride=2.8+(typeof mgeGait==='undefined'?0:mgeGait.run)*.7;
      if(walk>=stride){
        walk%=stride;
        const kind=bay?(p.z>235&&p.z<580?'wood_dock':'gravel'):(id==='B'||id==='ST')?'steel':id==='W'||id==='R01'?'wet_concrete':'concrete';
        const carpet=id==='G',tile=id==='A'||id==='WC';
        play(kind+'_step_0'+(1+foot++%3),(foot%2?.116:.101)*(carpet?.52:1),
          (carpet?.78:tile?1.07:.91)+Math.random()*.13);
      }
    }
  }
  return {paths,play,tick,stop,get enabled(){return enabled},toggle(){enabled=!enabled;if(!enabled)stop()}};
})();
