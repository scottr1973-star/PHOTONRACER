/* MOONSKAI GAME ENGINE
 * MGE-R02: Sample-based propulsion audio
 */

function createPhotonPropulsion(context,destination){
  'use strict';

  const base='audio/01_vehicles/photon_';
  const files={
    idle:'hover_idle',
    cruise:'cruise',
    high:'high_speed',
    boost:'boost_sustain',
    engage:'boost_engage',
    release:'boost_release'
  };

  const layers=['idle','cruise','high','boost'];
  const buffers=new Map();
  const voices=[];
  const controller=new AbortController();

  let disposed=false,ready=false,last=-Infinity;

  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

  function smooth(a,b,v){
    const t=clamp((v-a)/(b-a),0,1);
    return t*t*(3-2*t);
  }

  function prepare(input,loop){
    const fade=loop?Math.min(
      Math.floor(input.sampleRate*.075),
      Math.floor(input.length/4)
    ):0;

    const length=input.length-fade;
    if(length<1)throw Error('Empty audio buffer');

    const result=context.createBuffer(
      input.numberOfChannels,length,input.sampleRate
    );

    let peak=0,energy=0,count=0;

    for(let c=0;c<input.numberOfChannels;c++){
      const src=input.getChannelData(c);
      const dst=result.getChannelData(c);

      for(let i=0;i<length;i++){
        let v=src[i];

        if(i<fade){
          const t=i/Math.max(1,fade-1);
          v=src[length+i]*(1-t)+v*t;
        }

        dst[i]=v;
        peak=Math.max(peak,Math.abs(v));
        energy+=v*v;
        count++;
      }
    }

    const rms=Math.sqrt(energy/Math.max(1,count));

    const gain=Math.min(
      2,.14/Math.max(.001,rms),
      .8/Math.max(.001,peak)
    );

    for(let c=0;c<result.numberOfChannels;c++){
      const data=result.getChannelData(c);
      for(let i=0;i<data.length;i++)data[i]*=gain;
    }

    return result;
  }

  async function load(key,file){
    const response=await fetch(base+file+'.wav',{
      signal:controller.signal
    });

    if(!response.ok)throw Error(file+' '+response.status);

    const data=await response.arrayBuffer();
    if(disposed)return;

    const decoded=await context.decodeAudioData(data);
    if(disposed)return;

    buffers.set(key,prepare(decoded,layers.includes(key)));
  }

  function makeVoice(index){
    const output=context.createGain();
    const filter=context.createBiquadFilter();

    const pan=context.createStereoPanner
      ?context.createStereoPanner():null;

    output.gain.value=0;
    filter.type='lowpass';
    filter.frequency.value=9000;
    filter.Q.value=.15;

    const voice={
      output,filter,pan,
      layers:{},shots:new Set(),
      active:false,boosting:false
    };

    voices.push(voice);

    output.connect(filter);

    if(pan)filter.connect(pan).connect(destination);
    else filter.connect(destination);

    for(const name of layers){
      const source=context.createBufferSource();
      const gain=context.createGain();

      source.buffer=buffers.get(name);
      source.loop=true;
      gain.gain.value=0;

      voice.layers[name]={source,gain};

      source.connect(gain).connect(output);
      source.start(0,source.buffer.duration*(index?.23:0));
    }
  }

  function disconnect(node){
    try{node.disconnect();}catch(e){}
  }

  function stop(node){
    try{node.stop();}catch(e){}
  }

  function releaseShot(voice,shot,halt){
    voice.shots.delete(shot);
    shot.source.onended=null;
    if(halt)stop(shot.source);
    disconnect(shot.source);
    disconnect(shot.gain);
  }

  function stopShots(voice){
    for(const shot of [...voice.shots]){
      releaseShot(voice,shot,true);
    }
  }

  function playShot(voice,name){
    const source=context.createBufferSource();
    const gain=context.createGain();

    source.buffer=buffers.get(name);
    gain.gain.value=.42;

    source.connect(gain).connect(voice.output);

    const shot={source,gain};
    voice.shots.add(shot);

    source.onended=()=>releaseShot(voice,shot,false);

    try{source.start();}
    catch(e){releaseShot(voice,shot,false);}
  }

  function mute(voice,time){
    voice.output.gain.cancelScheduledValues(time);
    voice.output.gain.setValueAtTime(0,time);
    voice.active=false;
    voice.boosting=false;
    stopShots(voice);
  }

  function update(enabled,states){
    if(disposed||!ready||context.state!=='running')return;

    const time=context.currentTime;

    if(!enabled){
      for(const voice of voices)mute(voice,time);
      last=-Infinity;
      return;
    }

    if(time-last<1/30)return;
    last=time;

    const target=(param,v,tau=.09)=>
      param.setTargetAtTime(v,time,tau);

    voices.forEach((voice,i)=>{
      const state=states[i];

      if(!state||!state.active){
        if(voice.active)mute(voice,time);
        return;
      }

      voice.active=true;

      const speed=clamp(state.speed/26,0,2);
      const boost=clamp(state.boost,0,1);

      const idle=1-smooth(.025,.38,speed);
      const high=smooth(.78,1.65,speed);

      const weights={
        idle:idle*.70,
        cruise:(1-idle)*(1-high)*.78,
        high:high*.72,
        boost:boost*smooth(.10,.65,speed)*.42
      };

      const rates={
        idle:.86+Math.min(speed,1)*.19,
        cruise:.80+Math.min(speed,1.8)*.24,
        high:.85+speed*.17,
        boost:.90+boost*.20
      };

      for(const name of layers){
        const layer=voice.layers[name];
        target(layer.gain.gain,weights[name]);
        target(layer.source.playbackRate,rates[name],.13);
      }

      const volume=clamp(state.volume,0,1);

      target(voice.output.gain,volume,.08);

      target(
        voice.filter.frequency,
        1300+7700*Math.sqrt(volume),.16
      );

      if(voice.pan){
        target(voice.pan.pan,clamp(state.pan,-1,1));
      }

      const boosting=boost>.13&&speed>.18;

      if(boosting!==voice.boosting){
        if(volume>.04){
          playShot(voice,boosting?'engage':'release');
        }

        voice.boosting=boosting;
      }
    });
  }

  function dispose(){
    if(disposed)return;

    disposed=true;
    ready=false;
    controller.abort();

    for(const voice of voices){
      disconnect(voice.output);
      disconnect(voice.filter);
      if(voice.pan)disconnect(voice.pan);

      stopShots(voice);

      for(const layer of Object.values(voice.layers)){
        stop(layer.source);
        disconnect(layer.source);
        disconnect(layer.gain);
      }
    }

    voices.length=0;
    buffers.clear();
  }

  async function initialize(){
    try{
      await Promise.all(
        Object.entries(files).map(([k,f])=>load(k,f))
      );

      if(disposed||context.state==='closed')return;

      makeVoice(0);
      makeVoice(1);

      ready=true;
      console.info('MGE-R02 propulsion ready');

    }catch(error){
      if(!disposed){
        console.warn('MGE-R02 propulsion unavailable',error);
        dispose();
      }
    }
  }

  initialize();

  return {update,dispose};
}
