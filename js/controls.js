// Visual Team interactive controls 01–03. Dimensions in imported texture pixels.
// Each surface belongs to its floor. Upload a new texture only on a state change.
function controlKit({T,asset,own,pending,face,surface}){
  const maps=new Map();
  function texture(key){
    if(!maps.has(key))maps.set(key,asset('images/06_props/controls/'+key+'.png'));
    return maps.get(key);
  }
  function device(x,y,z,height,angle,w,h){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const map=own(new T.CanvasTexture(canvas));map.colorSpace=T.SRGBColorSpace;
    const mat=surface(0xffffff,map,.12);
    mat.roughness=.39;mat.alphaTest=.46;mat.emissiveMap=map;
    mat.emissive.setHex(0x454545);
    face(x,y,z,height*w/h,height,mat,angle);
    return {canvas,ctx:canvas.getContext('2d'),upload(){map.needsUpdate=true}};
  }
  function paint(ctx,x,y,text,size,color='#83fff5'){
    ctx.save();ctx.font='bold '+size+'px monospace';ctx.fillStyle=color;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor=color;ctx.shadowBlur=6;
    ctx.fillText(text,x,y);ctx.restore();
  }
  // The source masks encode intensity as luminance, not transparency.
  function light(ctx,key,sx,sy,w,h,x,y,color){
    const mask=document.createElement('canvas');mask.width=w;mask.height=h;
    const g=mask.getContext('2d');
    g.drawImage(texture(key).image,sx,sy,w,h,0,0,w,h);
    g.globalCompositeOperation='multiply';g.fillStyle=color;g.fillRect(0,0,w,h);
    ctx.save();ctx.globalCompositeOperation='screen';ctx.drawImage(mask,x,y);ctx.restore();
  }
  function lift(at,angle,id,freight){
    const stops=freight?['L','G','B']:['L','G','A','B'];
    const code={L:'02',G:'01',A:'00',B:'B1'};
    const h=215+stops.length*90+302;
    const [x,z]=at(.76,2.64),[cx,cz]=at(1.31,-.23);
    const cabin=device(x,1.52,z,1.12,angle,430,h);
    const landing=device(cx,1.36,cz,.55,angle,236,512);
    const keys=['cabin','call','up_button','down_button','floor_2','door_open','door_close'];
    keys.forEach(texture);
    let ready=false,powered=true;
    function render(selected=id,pressed=''){
      if(!ready)return;
      const g=cabin.ctx,base=texture('cabin').image;
      g.clearRect(0,0,430,h);
      g.drawImage(base,145,0,430,215,0,0,430,215);
      paint(g,215,165,powered?code[selected]:'– –',64,powered?'#83fff5':'#ffb072');
      for(const [i,key] of stops.entries()){
        const y=215+i*90;
        // Reuse the actual metal bezels, removing unused floors from this car.
        g.drawImage(base,145,({L:400,G:486,A:310,B:568})[key],430,90,0,y,430,90);
        if(key==='A'){
          g.save();g.beginPath();g.arc(215,y+45,29,0,Math.PI*2);g.clip();
          g.drawImage(base,335,429,8,31,185,y+15,60,60);g.restore();
          paint(g,215,y+46,'00',31,'#ededeb');
        }
        if(powered&&selected===key)light(g,'floor_2',315,397,92,92,169,y-1,'#1eeeff');
      }
      const bottom=h-302;
      g.drawImage(base,145,658,430,302,0,bottom,430,302);
      if(pressed)light(g,pressed,145,658,430,116,0,bottom,'#69fff2');
      paint(g,176,bottom+154,'●',32,powered?'#70ffac':'#ff784d');
      const c=landing.ctx;c.clearRect(0,0,236,512);
      c.drawImage(texture('call').image,87,0,236,512,0,0,236,512);
      paint(c,118,258,powered?code[id]:'OFF',21,powered?'#84f8ff':'#ff7345');
      if(powered&&(pressed==='door_open'||selected!==id)){
        const up=selected===id?id!=='L':stops.indexOf(selected)<stops.indexOf(id);
        light(c,up?'up_button':'down_button',87,0,236,512,0,0,'#39eeff');
      }
      cabin.upload();landing.upload();
    }
    pending.push(Promise.all(pending.slice()).then(()=>{ready=true;render()}));
    return {render,stops,canvas:cabin.canvas,power(on){if(on!==powered){powered=on;render()}}};
  }
  const refresh=[];
  function mount(key,x,y,z,height,angle,read){
    const reader=key==='badge'||key==='fingerprint',motor=key==='motor';
    const [w,h]=reader?(key==='badge'?[307,384]:[256,384]):motor?[410,512]:[288,384];
    const panel=device(x,y,z,height,angle,w,h);
    if(motor){texture('motor-off');texture('motor-on')}else texture(key);
    let last;
    function update(){
      const on=!!read();if(last===on)return;
      const image=texture(motor?'motor-'+(on?'on':'off'):key).image;
      if(!image)return; // The floor can open while the panel art is streaming.
      last=on;const g=panel.ctx;
      g.clearRect(0,0,w,h);
      g.drawImage(image,0,0,w,h);
      const color=on?'#75ffc1':'#ffad62';
      if(key==='badge')paint(g,154,130,on?'ACCESS':'BADGE',28,color);
      if(key==='fingerprint')paint(g,128,101,on?'READY':'LOCKED',22,color);
      if(key==='fan')paint(g,144,77,on?'RUN':'IDLE',20,color);
      panel.upload();
    }
    pending.push(Promise.all(pending.slice()).then(update));
    refresh.push(update);
  }
  return {lift,mount,update(){for(const fn of refresh)fn()}};
}

// A magnified view of the same cabin texture. Physical switches and the
// directory share one callback per stop for touch, pointer and keyboard users.
function showLiftControls(modal,car,current,titles,choose,doors,leave){
  modal.classList.add('liftPanel');
  modal.replaceChildren();
  const plate=document.createElement('div'),list=document.createElement('div');
  plate.className='plate';list.className='directory';
  const {canvas,stops}=car.panel;
  plate.append(canvas);modal.append(plate,list);
  const heading=document.createElement('strong');
  heading.textContent=car.key==='F'?'Freight lift':'Passenger lift';list.append(heading);
  function button(text,fn,parent){
    const b=document.createElement('button');b.type='button';
    b.textContent=text;b.setAttribute('aria-label',text);b.onclick=fn;
    parent.append(b);return b;
  }
  function hit(x,y,w,text,fn){
    const b=button(text,fn,plate);
    b.style.cssText='left:'+x+'%;top:'+100*y/canvas.height+'%;width:'+w+'%;height:'+9000/canvas.height+'%';
    b.tabIndex=-1;return b;
  }
  for(const [i,key] of stops.entries()){
    const fn=()=>choose(key),text=titles[key];
    for(const b of [hit(28,215+i*90,44,text,fn),button(text,fn,list)]){
      if(key===current){b.disabled=true;b.setAttribute('aria-current','true')}
    }
  }
  const y=canvas.height-296;
  for(const open of [true,false]){
    const fn=()=>doors(open),text=open?'Open doors':'Close doors';
    hit(open?8:52,y,40,text,fn);
  }
  button(car.open?'Close doors':'Open doors',()=>doors(!car.open),list);
  button('Back',leave,list);
}
