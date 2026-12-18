// Share one decoder across panels. Keep a branded still if playback is unavailable.
function campaignScreens({T,part,face,label,asset,glow,own,dark},panels,clip){
  const poster=asset('images/08_posters/screens/editor.jpg');
  const editor=glow(0xffffff,poster);
  const music=glow(0xffffff,asset('images/08_posters/moonskai_labs/pronome/pronome_campaign_clean.png'));
  for(const [x,y,z,yaw,wide] of panels){
    const nx=Math.sin(yaw),nz=Math.cos(yaw),w=wide?6.4:2.4;
    part(x,y,z,Math.abs(nz)*w+.22,4.24,Math.abs(nx)*w+.22,dark);
    face(x+nx*.13,y+.19,z+nz*.13,w,3.6,wide?editor:music,yaw);
    label('moonskailabs.com',x+nx*.15,y-1.84,z+nz*.15,w,yaw);
  }
  if(!T.VideoTexture||typeof document==='undefined')return;
  const video=document.createElement('video');
  if(!video.play)return;
  video.muted=true;video.playsInline=true;video.loop=true;video.preload='none';
  video.src='images/08_posters/screens/'+clip+'.mp4';
  const texture=own(new T.VideoTexture(video));texture.colorSpace=T.SRGBColorSpace;
  video.onplaying=()=>{editor.map=texture;editor.needsUpdate=true};
  video.onerror=()=>{editor.map=poster;editor.needsUpdate=true};
  own({dispose(){video.onplaying=video.onerror=null;video.pause();video.removeAttribute('src');video.load()}});
  let active=false;
  return ()=>{
    const next=!document.hidden&&panels.some(([x,y,z,yaw,wide])=>wide&&Math.hypot(city.walkPos.x-x,city.walkPos.z-z)<34);
    if(next===active)return;
    active=next;
    if(active)video.play().catch(()=>{});else video.pause();
  };
}
function cityFinish(T,asset,surface,id,u,v){
  const tile=kind=>asset('images/01_materials/city/'+id+'_'+kind+'.jpg',u,v);
  const mat=surface(0xffffff,tile('albedo'),id==='08'?.04:.33);
  mat.normalMap=tile('normal');mat.roughnessMap=tile('roughness');
  mat.normalMap.colorSpace=mat.roughnessMap.colorSpace=T.NoColorSpace;
  mat.normalScale.set(.42,.42);mat.roughness=.94;
  return mat;
}
// One shared photographic atlas, with independent UV bounds per component.
function finishGeometry(g,x,y,r,b){
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(x+(r-x)*uv.getX(i))/1254,1-(b-(b-y)*uv.getY(i))/1254);
  return g;
}
// Shared floor kit. Only the active annex is resident. The original factory stays parked.
const wingKit=(()=>{
  const titles={A:'00  •  Public lobby',G:'01  •  Visitor services',L:'02  •  Research',B:'B1  •  Plant services'};
  const rooms={
    G:['Reception','Security','Records / HR','Administration','Conference','Staff lounge'],
    L:['Materials','Prototypes','Electronics','Engineering','Research office','Communications'],
    B:['Thermal plant','UPS control','Pump room','Mechanical','Ventilation','Emergency stores']
  };
  const atlas='images/07_character_references/shift-staff.png';
  // Two-link inverse kinematics in the direction of travel. The planted
  // ankle moves back by exactly the distance covered by the pelvis.
  function stepPose(cycle,stride,run){
    const u=cycle%1,stance=.56,span=stride*stance;
    const t=Math.max(0,(u-stance)/(1-stance));
    const ankle=u<stance?span*.5-u*stride:span*(t*t*(3-2*t)-.5)
      -stride*(1-stance)*t*(1-t)*(1-2*t); // match ground velocity at lift and contact
    const lift=(.113+.058*run)*Math.sin(Math.PI*t)**2*(1.15-.30*t);
    const hip=Math.sqrt(.83**2-(span*.5)**2)+.028*Math.sin(2*Math.PI*u)**2;
    const rise=hip-lift,d=Math.hypot(ankle,rise);
    const bend=Math.sqrt(Math.max(0,.42**2-d*d/4))/d;
    return {ankle,lift,knee:ankle*.5+rise*bend,kneeY:hip-rise*.5+ankle*bend};
  }
  function person(parent,col,x,z,texture){
    const t=texture||new THREE.TextureLoader().load(atlas);
    t.colorSpace=THREE.SRGBColorSpace;
    const g=new THREE.PlaneGeometry(.71,1.88,21,44),uv=g.attributes.uv;
    g.translate(0,.91,0);
    for(let i=0;i<uv.count;i++)uv.setX(i,(uv.getX(i)+col)/4);
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,alphaTest:.48,toneMapped:false}));
    m.position.set(x,0,z);parent.add(m);
    const pos=g.attributes.position;
    // Split the center seam below the hips so the two shins do not stretch
    // one another. Both halves still render in the same draw call.
    const indices=[];
    for(let i=0;i<g.index.count;i+=3){
      const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2);
      if(Math.min(a%22,b%22,c%22)===10&&pos.getY(a)<.79)continue;
      indices.push(a,b,c);
    }
    g.setIndex(indices);
    for(let i=0;i<pos.count;i++)if(i%22===10||i%22===11){
      pos.setX(i,0);uv.setX(i,(col+.5)/4);
    }
    const base=pos.array.slice();
    if(col>=8){
      const center=[209,574,945,1317][col-8],top=[36,29,41,16][col-8];
      for(let i=0;i<uv.count;i++)uv.setXY(i,(center+(uv.getX(i)*4-col-.5)*368)/1536,
        1-(top+(1-uv.getY(i))*(1010-top))/1024);
    }
    const security=col===4;
    if(security){
      // Center the shirt badge and boots on the existing staff rig.
      for(let i=0;i<uv.count;i++)uv.setXY(i,(169+(uv.getX(i)*4-col-.5)*222)/1254,1-(646+(1-uv.getY(i))*579)/1254);
    }
    const locks=[{},{}];
    const ramp=(a,b,v)=>THREE.MathUtils.smoothstep(v,a,b);
    const skin=Array.from({length:pos.count},(_,i)=>{
      const x=base[i*3],y=base[i*3+1],side=i%22<11?-1:1;
      const hand=Math.abs(x)>=.20&&y>=.63&&y<=1.01;
      const arm=hand?1:ramp(.145,.22,Math.abs(x))*ramp(.53,.66,y)*(1-ramp(1.37,1.53,y));
      return {x,y,side,arm,hand,shin:THREE.MathUtils.clamp((y-.085)/.4,0,1),
        thigh:THREE.MathUtils.clamp((y-.485)/.42,0,1),
        upper:1-ramp(1.18,1.5,y),lower:1-ramp(.92,1.18,y),palm:1-ramp(.78,.93,y),
        hips:ramp(.1,.88,y),torso:ramp(.48,1.58,y),neck:ramp(1.5,1.67,y)};
    });
    let attention=0;
    let px=x,pz=z,phase=.28,weight=0,last=0,dx=0,dz=1,run=0,stress=0;
    m.userData.col=col;
    m.userData.animate=(eye,time,walking=false,talking=false)=>{
      const yaw=m.rotation.y=Math.atan2(eye.x-m.position.x,eye.z-m.position.z);
      const dt=Math.min(.1,Math.max(0,time-last)),mx=m.position.x-px,mz=m.position.z-pz;
      const distance=Math.hypot(mx,mz),active=walking&&distance>.00001&&distance<.6;
      px=m.position.x;pz=m.position.z;last=time;
      const blend=1-Math.exp(-dt*15);
      weight+=((active?1:0)-weight)*blend;
      attention+=((talking?1:0)-attention)*blend;
      stress+=((m.userData.stress||0)-stress)*blend;
      const shuffle=m.userData.sideStep;
      if(!active&&weight<.001)phase=.28;
      if(active){
        dx=mx/distance;dz=mz/distance;
        run+=(THREE.MathUtils.clamp((distance/Math.max(.01,dt)-1.5)/1.8,0,1)-run)*blend;
        phase=(phase+distance/(shuffle?.54:1.26+.32*run))%1;
      }
      if(Math.hypot(eye.x-px,eye.z-pz)>45)return;
      const stride=shuffle?.54:1.26+.32*run;
      const left=stepPose(phase,stride,run),right=stepPose(phase+.5,stride,run);
      if(shuffle){
        // Short lateral steps flex forward at the knee, never across the other leg.
        for(const leg of [left,right]){
          leg.knee=leg.ankle*.49;
          leg.kneeY=.4+leg.lift*.25;
          leg.lift*=.49;
        }
      }
      const sin=Math.sin(yaw),cos=Math.cos(yaw);
      const lateral=dx*cos-dz*sin,depth=dx*sin+dz*cos;
      // Load the support hip through mid-stance. Limit lateral motion at speed.
      const sway=-(.022-.009*run)*Math.sin((phase-.025)*2*Math.PI)*weight;
      const rise=(.031+.013*run)*weight*Math.sin((phase-.037)*2*Math.PI)**2;
      const breath=Math.sin(time*(2.2+stress*2)+col)*(.003+.006*stress);
      const flinch=m.userData.flinch||0,injured=m.userData.injured?1:0;
      const duck=stress*(.036+.004*Math.sin(time*2.4+col))+.145*injured+.09*flinch;
      const gaze=attention*.07+(1-attention)*(.022+.049*stress)*Math.sin(time*2.3+col);
      const tilt=injured*.14+attention*.048*Math.sin(time*4.7)+flinch*.1;
      const twist=weight*.112*Math.cos((phase-.036)*Math.PI*2)+gaze*.3;
      // Cache the shoe center in world space until toe-off, independent of camera yaw.
      for(let j=0;j<2;j++){
        const leg=j?right:left,side=j?1:-1;
        const contact=(phase+j*.5)%1<.56;
        leg.spread=shuffle?side*.063*weight:0;
        const shoe=base[(j?16:5)*3]+leg.spread;
        const ax=px+dx*leg.ankle*weight+shoe*cos,az=pz+dz*leg.ankle*weight-shoe*sin;
        const lock=locks[j];
        if(!active||!contact||!lock.down||Math.hypot(lock.x-px,lock.z-pz)>.68){
          lock.x=ax;lock.z=az;
        }
        lock.down=active&&contact;
        // Release the accumulated stance correction gradually through toe-off.
        // A turn or change in stride must not snap the airborne foot sideways.
        if(lock.down){
          lock.cx=lock.x-ax;lock.cz=lock.z-az;
        }else{
          const fade=Math.exp(-dt*(active?22:16));
          lock.cx=(lock.cx||0)*fade;lock.cz=(lock.cz||0)*fade;
        }
        leg.correctX=lock.cx*cos-lock.cz*sin+leg.spread;
        leg.correctZ=lock.cx*sin+lock.cz*cos;
        const gesture=attention*(.5+.5*Math.sin(time*4+side))*(side>0?1:.34);
        const brace=stress*(side>0?.53:.31)+injured*.27;
        // Oppose actual foot travel, including a shorter swing on side steps.
        const swing=-leg.ankle*weight*(.87+.13*run);
        leg.armX=(shuffle?.085:.31)*lateral*Math.sin(swing);
        const shoulder=swing*depth+brace*.26+gesture*.14;
        const forearm=shoulder+(.2+.27*run)*weight+gesture*.38+brace*.54
          +side*.055*weight*Math.sin(phase*Math.PI*2);
        leg.elbowZ=.31*Math.sin(shoulder);
        leg.elbowY=.31*(1-Math.cos(shoulder));
        leg.wristZ=.29*Math.sin(forearm);
        leg.wristY=.29*(1-Math.cos(forearm));
        leg.palm=gesture*.04+brace*.07;
      }
      for(let i=0;i<pos.count;i++){
        const {x,y,side,shin,thigh,arm,upper,lower,palm,hips,torso,neck}=skin[i];
        const leg=side<0?left:right;
        // A common translation preserves the entire palm through the swing.
        if(skin[i].hand){
          pos.setXYZ(i,x+leg.armX+sway+flinch*.08+injured*.078-side*(leg.palm+.018),
            y+rise+breath-duck+leg.elbowY+leg.wristY+leg.palm*.28,
            leg.elbowZ+leg.wristZ+leg.palm+duck*.84+.064*weight-side*.23*twist);
          continue;
        }
        const travel=weight*(1-arm)*(1-thigh)*(leg.ankle*(1-shin)+leg.knee*shin);
        const lift=weight*(1-arm)*(1-thigh)*(leg.lift*(1-shin)+(leg.kneeY-.4)*shin);
        const support=(1-arm)*(1-thigh)*(1-shin);
        const chest=torso*(duck*.84+.064*weight-x*twist);
        const nod=neck*(y-1.56);
        pos.setXYZ(i,x+lateral*travel+support*leg.correctX+hips*sway+torso*(flinch*.08+injured*.078)
          +arm*leg.armX*(upper+lower)*.5+nod*tilt+neck*gaze*.055-side*arm*(leg.palm*lower+.018*palm),
          y+lift+torso*breath+hips*(rise-duck)+arm*(leg.elbowY*upper+leg.wristY*lower+leg.palm*palm*.28)
          +neck*(-tilt*x+.009*attention*Math.sin(time*6.6)),
          depth*travel+support*leg.correctZ+chest+neck*(-gaze*x+.046*injured)
          +(shuffle?.098*weight*shin*(1-thigh)*(1-arm):0)
          +arm*(leg.elbowZ*upper+leg.wristZ*lower+leg.palm*palm)+.09*injured*(1-thigh)*shin);
      }
      pos.needsUpdate=true;
    };
    return m;
  }
  function build(id,state,flags={}){
    const T=THREE, scene=new T.Scene(), solids=[],sites=[],people=[],pending=[],owned=new Set(),textures=new Map();
    const basement=id==='B', lab=id==='L',accent=basement?0xffaf44:lab?0x47dbea:0x97dac8;
    let disposed=false;
    const own=obj=>{
      if(disposed)obj.dispose();
      else owned.add(obj);
      return obj;
    };
    const loader=new T.TextureLoader();
    function asset(path,u=1,v=1){
      const key=[path,u,v].join('|');
      if(!textures.has(key)){
        const t=own(new T.Texture());
        t.userData.sourcePath=path;
        t.userData.glass=/glass|window|office_warm|office_wide/i.test(path);
        pending.push(loader.loadAsync(path).then(src=>{
          if(disposed){src.dispose();return}
          t.image=src.image;t.needsUpdate=true;src.dispose();
          if(t.image&&t.userData.relief){t.userData.relief(t.image);delete t.userData.relief}
        }));
        t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(u,v);
        t.anisotropy=4;textures.set(key,t);
      }
      return textures.get(key);
    }
    const surface=(color,map,metalness=.08)=>own(new T.MeshStandardMaterial({color,map:map||null,metalness,roughness:.54}));
    const glow=(color,map)=>own(new T.MeshBasicMaterial({color,map:map||null,toneMapped:false}));
    const photo=(path,u,v)=>asset('images/01_materials/v05_photoreal/'+path+'_diffuse_candidate.png',u,v);
    // Keep each data texture linear and share it across all instances of a finish.
    function finishDetail(mat,kind,strength,u,v){
      const file='images/01_materials/v10_pbr/'+kind+'/'+kind+'_';
      mat.normalMap=asset(file+'normal.png',u,v);
      mat.roughnessMap=asset(file+'roughness.png',u,v);
      mat.normalMap.colorSpace=mat.roughnessMap.colorSpace=T.NoColorSpace;
      mat.normalScale.set(strength,strength);
    }
    const cube=own(new T.BoxGeometry()),quad=own(new T.PlaneGeometry()),tube=own(new T.CylinderGeometry(.5,.5,1,16));
    const bevels=new Map();
    const office=id==="G"?officeKit({T,scene,asset,own,surface,part,solids,face,tube}):null;
    const wall=office?.wall||surface(basement?0x958e81:0xe4eeee,photo('walls/'+(basement?'concrete_block_wall':'brushed_steel_panel_clean'),3,1));
    const metal=surface(0xb8c2c8,photo('walls/brushed_steel_panel_clean'),.42);
    const dark=surface(0x253445,metal.map,.26),trim=surface(basement?0x976034:lab?0x38698c:0x286362,photo('walls/brushed_steel_panel_aged',2,1),.28),black=surface(0x242d36,metal.map,.16);
    const floor=office?.carpet||surface(0xb9c3cc,photo('floors/'+(basement?'concrete_oil_stained':lab?'epoxy_speckled':'concrete_clean'),8,6));
    const ceiling=office?surface(0xdedbd2):surface(0x8a9399,photo('ceilings/painted_ceiling_panels',8,6));
    const neon=glow(accent),white=glow(0xfff9e7);

    const batches=new Map(),unit=new T.Object3D();
    const controls=controlKit({T,asset,own,pending,face,surface});
    // Local coordinates: u runs across the opening, d points into the car.
    function buildLift(key){
      const freight=key==='F',side=freight?-1:1;
      const angle=-side*Math.PI/2;
      const at=(u,d)=>[side*(16+d),side*u];
      function block(u,y,d,w,h,l,mat,solid=false){
        const [x,z]=at(u,d);
        part(x,y,z,l,h,w,mat,solid);
      }
      block(0,-.05,1.4,3.2,.11,3,metal);
      block(0,2.86,1.4,3.2,.12,3,dark);
      block(0,2.78,1.4,1.82,.04,1.14,white);
      block(0,1.4,2.85,3.2,2.8,.14,metal,true);
      block(-.55,1,2.72,1.85,.08,.09,dark);
      block(1.31,1,2.72,.34,.08,.09,dark);
      block(0,.018,0,2.2,.03,.32,dark);
      // Use the supplied closed frames as split sliding leaves, never looping in place.
      const map=asset(freight?'images/06_props/interiors/freight-lift.gif':'images/06_props/interiors/office-lift.gif');
      const edge=freight?39/380:21/362;
      const skin=surface(0xffffff,map,.23),leaves=[];
      for(const s of [-1,1]){
        block(s*1.58,1.4,1.4,.15,2.8,2.9,metal,true);
        block(s*1.51,1,1.42,.09,.08,2.42,dark);
        block(s*1.34,1.4,.18,.58,2.8,.12,dark,true);
        block(s*1.1,1.4,-.16,.12,2.8,.12,metal);
        const geo=own(new T.PlaneGeometry(1.06,2.79)),uv=geo.attributes.uv;
        for(let i=0;i<4;i++)uv.setXY(i,(s<0?edge:.5)+uv.getX(i)*(.5-edge),.02+uv.getY(i)*(freight?.852:.895));
        const leaf=new T.Mesh(geo,skin);
        leaf.rotation.y=angle;scene.add(leaf);leaves.push(leaf);
        const inside=new T.Mesh(geo,skin);inside.rotation.y=Math.PI;leaf.add(inside);
      }
      block(0,2.92,-.16,2.32,.24,.1,dark);
      block(1.31,1.36,-.16,.22,.5,.115,dark);
      block(.76,1.52,2.71,.49,.96,.12,dark);
      for(const delta of [-.077,.077]){
        block(.76+delta,.49,2.69,.042,.98,.045,metal);
        for(const y of [.23,.86])block(.76+delta,y,2.68,.06,.05,.064,dark);
      }
      const panel=controls.lift(at,angle,id,freight);
      const [x,z]=at(0,-.25);
      label(titles[id].split(' ')[0],x,2.91,z,.96,angle);
      const gate={minX:x-.04,maxX:x+.04,minZ:z-1.06,maxZ:z+1.06};
      const depth=p=>side*p.x-16;
      const near=p=>Math.abs(p.z)<1.65&&depth(p)>-2.85;
      function set(t){
        const i=solids.indexOf(gate);
        if(t<1&&i<0)solids.push(gate);
        if(t===1&&i>=0)solids.splice(i,1);
        leaves.forEach((m,j)=>{const [x,z]=at((j?1:-1)*(.53+t*1.05),0);m.position.set(x,1.4,z)});
      }
      set(0);
      return {key,panel,depth,near,set,exit:[...at(0,1.48),angle],open:false};
    }
    const lifts=Object.hasOwn(titles,id)?{P:buildLift('P')}:{};
    if(lifts.P&&id!=='A')lifts.F=buildLift('F');

    // Rounded edge bands catch room lights. Share one geometry for compact
    // fittings and another for long horizontal/vertical rails.
    function edgeProfile(axis){
      if(bevels.has(axis))return bevels.get(axis);
      const g=own(new T.BoxGeometry(1,1,1,3,3,3));
      const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
      const vec=new T.Vector3();
      for(let i=0;i<p.count;i++){
        vec.fromBufferAttribute(p,i);
        let edges=0;
        for(const k of ['x','y','z'])if(Math.abs(vec[k])>.4)edges++;
        for(const k of ['x','y','z']){
          const r=axis===k?.007:.055,outer=Math.abs(vec[k])>.4;
          vec[k]=Math.sign(vec[k])*(.5-r+(outer?r/Math.sqrt(edges):0));
        }
        p.setXYZ(i,vec.x,vec.y,vec.z);
        const a=n.getX(i),b=n.getY(i),c=n.getZ(i);
        uv.setXY(i,.5+(a?-a*vec.z:vec.x),.5+(b?-b*vec.z:vec.y));
        vec.set(...['x','y','z'].map(k=>Math.abs(vec[k])>.5-(axis===k?.007:.055)+.001?Math.sign(vec[k]):0)).normalize();
        n.setXYZ(i,vec.x,vec.y,vec.z);
      }
      bevels.set(axis,g);return g;
    }
    function part(x,y,z,w,h,d,mat,solid=false,geo=cube,rx=0,ry=0){
      if(geo===cube&&mat.isMeshStandardMaterial&&Math.min(w,h,d)>.055&&Math.max(w,h,d)<4.5&&
        (mat===metal||mat===trim||mat===dark||mat===office?.wood||mat===black)){
        const max=Math.max(w,h,d);
        geo=edgeProfile(max<2*Math.min(w,h,d)?'':max===w?'x':max===h?'y':'z');
      }
      unit.position.set(x,y,z);unit.scale.set(w,h,d);unit.rotation.set(rx,ry,0);unit.updateMatrix();
      if(!batches.has(mat))batches.set(mat,new Map());
      const batch=batches.get(mat);
      if(!batch.has(geo))batch.set(geo,[]);
      batch.get(geo).push(unit.matrix.clone());
      if(solid)solids.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
    }
    // Desktop peripherals use a shared top view with a shallow physical edge.
    let keys;
    function keyboard(x,y,z,angle=0){
      if(!keys){
        const map=asset('images/06_props/interiors/workstation-input.png');
        const mat=surface(0xffffff,map,.08);mat.alphaTest=.46;
        keys={mat,geo:new Map()};
      }
      if(!keys.geo.has(angle))keys.geo.set(angle,own(new T.PlaneGeometry(.81,.244).rotateX(-Math.PI/2).rotateY(angle)));
      const vertical=Math.abs(Math.sin(angle))>.5;
      part(x-.052*Math.cos(angle),y+.014,z+.052*Math.sin(angle),vertical?.194:.69,.025,vertical?.69:.194,black);
      part(x,y+.028,z,1,1,1,keys.mat,false,keys.geo.get(angle));
    }
    function face(x,y,z,w,h,mat,angle=0){
      if(mat.map?.userData.glass&&w>=2&&typeof registerPane==='function')registerPane(scene,x,y,z,w,h,angle);
      const m=new T.Mesh(quad,mat);m.position.set(x,y,z);m.scale.set(w,h,1);m.rotation.y=angle;scene.add(m);
    }
    function label(text,x,y,z,w,angle=0){
      const c=document.createElement('canvas');c.width=768;c.height=104;
      const g=c.getContext('2d'),enamel=g.createLinearGradient(0,0,0,104);
      for(const [stop,color] of [[0,'#9baab3'],[.035,'#313c44'],[.08,'#0a1118'],[.11,'#273844'],[.57,'#101d26'],[.9,'#0b141b'],[.94,'#5a6971'],[1,'#070d11']])enamel.addColorStop(stop,color);
      g.fillStyle=enamel;g.fillRect(0,0,768,104);
      for(const x of [27,745]){
        g.fillStyle='#020a10';g.beginPath();g.arc(x,53,7,0,Math.PI*2);g.fill();
        g.fillStyle='#83909b';g.beginPath();g.arc(x,51,5,0,Math.PI*2);g.fill();
        g.fillStyle='#182028';g.fillRect(x-4,50,8,2);
      }
      g.fillStyle='#'+accent.toString(16).padStart(6,'0');g.fillRect(0,0,12,104);
      g.font='bold 53px system-ui';g.textAlign='center';g.shadowColor='#000';g.shadowBlur=5;g.shadowOffsetY=3;
      g.fillText(text.includes('.com')?text:text.toUpperCase(),384,71,685);
      const t=own(new T.CanvasTexture(c));t.colorSpace=T.SRGBColorSpace;
      face(x,y,z,w,w*.135,glow(0xffffff,t),angle);
    }
    const staff=asset(atlas);
    const fixtures=createFixtureLibrary(T,scene,(file)=>asset('images/06_props/interiors/'+file+'.png'),own);
    function panel(...args){
      const m=fixtures.panel(...args);own(m.geometry);own(m.material);
      if(['doubleDoor','door','window'].includes(args[0])&&typeof registerPane==='function')
        registerPane(scene,m.position.x,m.position.y,m.position.z,m.scale.x*.94,m.scale.y*.95,m.rotation.y,args[0]!=='window');
      if(id==='R01'||id==='R02'||id==='R03'){
        // Batch identical sheet crops, including their cardinal orientation.
        m.updateMatrix();scene.remove(m);
        if(!batches.has(m.material))batches.set(m.material,new Map());
        const group=batches.get(m.material);
        if(!group.has(m.geometry))group.set(m.geometry,[]);
        group.get(m.geometry).push(m.matrix.clone());
      }
    }
    function actor(col,x,z){
      if(col===7){const nurse=clinicNurse(T,scene,asset,own,x,z,flags);people.push(nurse);return nurse}
      if(col>=5&&col<8){const visitor=neighborActor(T,scene,asset,own,x,z,col);people.push(visitor);return visitor}
      const m=person(scene,col,x,z,col>=8?asset('images/07_character_references/cascade-team.png'):col===4?asset("images/07_character_references/moonskai-shift.png"):staff);own(m.geometry);own(m.material);people.push(m);return m;
    }
    const site=(key,name,x,z)=>{const item={key,name,x,z};sites.push(item);return item};
    scene.environment=vehicleReflectionTarget.texture;
    scene.background=new T.Color(0x192635);scene.fog=new T.FogExp2(0x273a46,.023);
    const interior=['A','B','L','WC','G','ST'].includes(id);
    scene.add(new T.HemisphereLight(0xe7f2ff,0x948578,office?1.24:basement?1.12:interior?1.45:1.85));
    const sun=new T.DirectionalLight(0xfff1dc,office?.92:interior?1.7:1.45);
    sun.position.set(-4,7,interior?-4:3);scene.add(sun);
    let decor;
    if(id==='ST')decor=buildSteam({T,scene,own,asset,part,surface,photo,metal,dark,glow,site,panel,label,flags,quad});
    else if(id==='WC'){
      wall.map=asset('images/01_materials/v05_photoreal/walls/ceramic_utility_wall_tiles_basecolor.png',3,1);
      floor.map=photo('floors/epoxy_speckled',4,4);
      const glazed=surface(0xb1c5c2,asset('images/01_materials/v10_pbr/emerald_glazed_tile/emerald_glazed_tile_basecolor.png',4,1));
      for(const s of [-1,1]){
        part(s*4.39,.69,0,.07,1.38,10,glazed);
        part(0,.69,s*4.89,9,1.38,.07,glazed);
      }
      part(0,-.1,0,9,.2,10,floor);part(0,3.55,0,9,.15,10,ceiling);
      for(const s of [-1,1]){
        part(s*4.5,1.75,0,.16,3.5,10,wall,true);
        part(0,1.75,s*5,9,3.5,.16,wall,true);
        part(s*1.47,3.39,0,.55,.08,6,white);
      }
      const wash=fixtures.washstation(-4.39,0,1.17,3.68,.7);
      own(wash.geometry);own(wash.material);
      solids.push({minX:-4.45,maxX:-3.62,minZ:-.68,maxZ:3.02});
      if(typeof factoryView!=='undefined')factoryView.mountMirror(scene,wash);
      scene.userData.stalls=[];
      for(const x of [-2,0,2]){
        const unit=fixtures.toilet(x,0,-4.23,false);
        own(unit.geometry);own(unit.material);
        solids.push({minX:x-.32,maxX:x+.32,minZ:-4.9,maxZ:-3.73});
        part(x+1,1.15,-3.63,.1,2.2,2.47,trim,true);
        part(x-.575,1.15,-2.40,.75,2.2,.10,trim,true);
        const door=privacyDoor(T,scene,x+.375,-2.40,1.15,2.25,trim,metal,own);
        scene.userData.stalls.push(door);solids.push(door.block);
      }
      part(-3,1.15,-3.63,.1,2.2,2.47,trim,true);
      panel('door',0,1.25,4.82,1.38,Math.PI);
      label('Lobby',0,2.82,4.81,2,Math.PI);site('foyer','Return to lobby',0,4.68);
      decor={moving:[()=>scene.userData.updateFixtureViews(camera)]};
    }else if(id==='A'){
      decor=buildLobby({state,solids,keyboard,controls,T,scene,people,part,asset,own,surface,glow,photo,metal,dark,white,black,tube,face,label,site,actor,flags,panel,floor,quad});
    }else if(id==='R01'||id==='R02'||id==='R03'){
      decor=buildPort({keyboard,controls,id,panel,T,scene,part,asset,own,surface,glow,photo,metal,dark,black,white,tube,face,label,site,actor,flags,solids,quad});
    }else if(id==='W'){
      decor=buildQuay({controls,panel,T,scene,part,asset,own,surface,glow,photo,metal,dark,trim,black,white,tube,face,label,site,actor,flags,solids});
      sites.push(decor.control);
    }else{
    part(0,-.09,0,32,.18,24,floor);part(0,4.1,0,32,.2,24,ceiling);
    for(const s of [-1,1]){
      {
        for(const side of [-1,1])part(s*16,2,side*6.53,.22,4,10.94,wall,true);
        part(s*16,3.4,0,.22,1.2,2.12,wall);
      }part(0,2,s*12,32,4,.22,wall,true);
      part(0,.01,s*2.55,31,.015,.08,trim);
      for(const x of [-5,5])part(x,2,s*7.5,.18,4,9,wall,true);
      for(const x of [-13.75,-5,5,13.75]){
        const w=Math.abs(x)>10?4.5:7;
        part(x,2,s*3,w,4,.22,wall,true);part(x,.16,s*2.85,w,.32,.12,office?.wood||metal);
        part(x,1.12,s*2.86,w,.17,.09,trim);
        part(x,.035,s*2.836,w,.065,.135,dark);
        part(x,.326,s*2.846,w,.017,.13,metal);
        part(x,1.21,s*2.855,w,.014,.103,metal);
        part(x,1.025,s*2.865,w,.02,.079,dark);
        part(x,3.91,s*2.845,w,.17,.14,office?.wood||dark);
        part(x,3.814,s*2.84,w,.022,.13,metal);
      }
      const freight=s<0,a=-s*Math.PI/2;
      panel('elevator',s*15.63,1.62,2.25,1.04,a);
      for(const side of [-1,1]){
        part(s*15.69,1.46,side*1.5,.24,2.92,.14,freight?trim:dark);
        part(s*15.54,1.5,side*1.5,.04,2.25,.045,neon);
      }
      label(freight?'F  /  Freight':'P  /  Passenger',s*15.63,3.17,0,3,a);
      site(freight?'F':'P',freight?'Freight lift':'Passenger lift',s*15.4,0);
    }
    const corporate=glow(0xffffff,asset('images/04_signage/moonskai_labs/corporate_signage/branded_industrial_complex_clean.png'));
    const seating=office||(lab?officeSeating({T,scene,asset,own,part,solids}):null);
    decor=equipRooms({keyboard,seating,controls,office,T,id,scene,part,asset,own,surface,glow,photo,metal,dark,trim,black,white,neon,tube,face,label,panel,corporate,site,actor,flags});
    for(let i=0;i<6;i++){
      const s=i<3?-1:1,x=(i%3-1)*10,a=s<0?0:Math.PI;
      part(x,3.42,s*3,3,1.16,.23,dark);
      label(rooms[id][i],x,3.37,s*2.86,3.35,a);
      for(const side of [-1,1]){
        part(x+side*1.51,1.42,s*3,.12,2.84,.33,office?.wood||metal);
        part(x+side*1.51,2.54,s*2.81,.07,.52,.06,neon);
      }
      for(const z of (office&&i===4?[]:[0,6,10])){
        if(z===0&&s>0)continue;
        part(x,3.9,s*z,4,.18,.69,dark);part(x,3.79,s*z,3.8,.05,.55,white);
      }
      decor.room(i,x,s,a,rooms[id][i]);
      if(id==='G'&&i===2)panel('server',x+3.81,0,s*10.97,1.07,a);
      if(id==='L'&&i===1)panel('robot',x,.04,s*9.8,2.28,a);
      if(id==='L'&&i===5)for(const dx of [-3,3])panel('server',x+dx,.02,s*4.74,1.33,a);
    }
    if(seating){decor.moving.push(seating.update);seating.update()}
    if(office){
      panel('doubleDoor',-13,1.23,2.8,2.78,Math.PI);
      label('Lobby  /  Staff corridor',-13,2.74,2.79,2.38,Math.PI);
      site('back','Return to lobby',-13,2.49);
      panel('doubleDoor',-15.82,1.3,-7,2.94,Math.PI/2);
      label('Public lobby  /  00',-15.76,2.88,-7,2.85,Math.PI/2);
      site('street','Main entrance',-15.5,-7);
    }
    }
    if(basement)steamDoors(id,{panel,part,metal,dark,label,site});
    if(lifts.P){
      // The landing stays on the corridor side of the service door.
      const lobby=id==='A',x=lobby?-15.78:6.7,z=lobby?6.4:2.72,a=lobby?Math.PI/2:Math.PI;
      panel('serviceDoor',x,1.24,z,1.44,a);
      panel('stairs',x,2.88,z,1.73,a);
      site('stairs','Stairwell',x+(lobby?.16:0),z-(lobby?0:.16));
    }
    // Only materials actually used in the active zone incur texture uploads.
    for(const mat of batches.keys()){
      const path=mat.map?.userData.sourcePath||'';
      if(!mat.isMeshStandardMaterial||mat.normalMap)continue;
      if(path.includes('emerald_glazed_tile'))finishDetail(mat,'emerald_glazed_tile',.34,4,1);
      else if(/corrugated_galvanized|cascade\/(51|32)\.jpg/.test(path))finishDetail(mat,'brushed_titanium',.11,2,1);
      else if(/brushed_steel|galvanized_zinc/.test(path))finishDetail(mat,'brushed_titanium',.14,2,1);
      else if(/floors\/(concrete|epoxy|asphalt)|asphalt_wet|poured_concrete|concrete_block/.test(path)){
        const large=id==='R01'||id==='R03';
        finishDetail(mat,'weathered_concrete',path.includes('epoxy')?.085:.21,large?48:id==='ST'?2:6,large?48:id==='ST'?3:4);
      }
    }
    for(const [mat,groups] of batches)for(const [geo,poses] of groups){
      const m=new T.InstancedMesh(geo,mat,poses.length);poses.forEach((p,i)=>m.setMatrixAt(i,p));scene.add(own(m));
    }
    // Only bake a contact map for zones that actually use this floor.
    if(batches.has(floor)){
    const ao=document.createElement('canvas');ao.width=1024;ao.height=768;
    const ctx=ao.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1024,768);
    ctx.translate(512,384);
    if(id==='WC')ctx.scale(1024/9,768/10);
    else ctx.scale(32,32);
    for(const o of solids){
      if(o.softFootprint)continue;
      const w=o.maxX-o.minX,d=o.maxZ-o.minZ;
      ctx.shadowColor='#0007';ctx.shadowBlur=id==='WC'?42:20;ctx.fillStyle='#343434';
      ctx.fillRect(o.minX,o.minZ,w,d);
      ctx.shadowColor='#000b';ctx.shadowBlur=id==='WC'?12:5;
      ctx.fillRect(o.minX,o.minZ,w,d);
    }
    floor.aoMap=own(new T.CanvasTexture(ao));floor.aoMapIntensity=.92;
    }
    const enemy=!basement&&!lab?null:actor(3,state.side*5,0);
    if(typeof wingRoster==='function'&&people.length){
      const mount=wingRoster(T,own,pending,asset);
      if(enemy){enemy.userData.armed=true;mount(enemy,lab?'kira':'dante')}
      for(const [i,{enemy:m}] of (decor.threats||[]).entries()){
        m.userData.armed=true;mount(m,['jax','sable','dante'][i%3]);
      }
      for(const m of people){
        const key=m.userData.route?.key||m.userData.key;
        if(key==='welcome'||key==='host')mount(m,'kira');
        if(key==='watch'||key==='guard')mount(m,'marcus');
        if(key==='evacWest'||key==='scope')mount(m,'maya');
        if(key==='evacEast')mount(m,'victor');
      }
    }
    if(people.length&&id!=='R02'){
      const c=document.createElement('canvas');c.width=c.height=64;
      const g=c.getContext('2d'),shade=g.createRadialGradient(32,32,0,32,32,32);
      shade.addColorStop(0,'#02060bc9');shade.addColorStop(.45,'#02060b62');shade.addColorStop(1,'#02060b00');
      g.fillStyle=shade;g.fillRect(0,0,64,64);
      const mat=own(new T.MeshBasicMaterial({map:own(new T.CanvasTexture(c)),transparent:true,depthWrite:false}));
      const shadows=own(new T.InstancedMesh(quad,mat,people.length));shadows.frustumCulled=false;
      scene.add(shadows);
      const update=()=>{
        let count=0;
        for(const m of people){
          if(!m.visible)continue;
          unit.position.set(m.position.x,id==='R01'||id==='R03'?.065:.027,m.position.z);
          unit.rotation.set(-Math.PI/2,0,m.rotation.y);unit.scale.set(1.17,.69,1);unit.updateMatrix();
          shadows.setMatrixAt(count++,unit.matrix);
        }
        shadows.count=count;shadows.instanceMatrix.needsUpdate=true;
      };
      decor.moving.push(update);update();
    }
    // One clock drives the sky, sunlight, atmospheric haze and surface fill.
    // Keep interior illumination independent of the exterior at night.
    if(scene.userData.daySky){
      const lights=scene.children.filter(o=>o.isHemisphereLight||o.isDirectionalLight).map(o=>[o,o.intensity]);
      const dusk=new T.Color(0x0c1832),haze=scene.fog.color.clone();
      const buildings=id==='R01'?portPlan.buildings:id==='R03'?ruralPlan.buildings:[];
      const updateDay=()=>{
        const h=flags.solar??7,p=city.walkPos;
        const daylight=T.MathUtils.smoothstep(Math.min(h-5.5,20-h),0,2.5);
        scene.userData.daylight=daylight;
        const indoors=id==='A'?T.MathUtils.smoothstep(p.z,-14,-9):buildings.some(({bounds:[x,z,X,Z]})=>p.x>x&&p.x<X&&p.z>z&&p.z<Z)?1:0;
        const fill=Math.max(daylight,indoors*.83);
        scene.userData.daySky.material.color.setRGB(.028+.97*daylight,.047+.94*daylight,.112+.87*daylight);
        scene.fog.color.copy(dusk).lerp(haze,daylight);
        for(const [lamp,n] of lights)lamp.intensity=n*(lamp.isHemisphereLight?.136+.864*fill:fill);
      };
      updateDay();decor.moving.push(updateDay);
    }
    // Collision, lifts and interactions are built synchronously. Slow image
    // and costume requests must not bounce the player back to the last room.
    const ready=Promise.all(pending);
    const enterable=ready.catch(error=>console.warn('Floor artwork unavailable',error));
    return {scene,controls,lifts,sites,people,solids,enemy,fleet:decor.fleet,threats:decor.threats,bay:decor.bay,clear:decor.clear,aims:decor.aims,moving:decor.moving,ready,enterable,dispose(){
      disposed=true;scene.userData.mirror?.dispose();owned.forEach(o=>o.dispose());owned.clear();scene.clear();
    }};
  }
  return {build,person,stepPose,titles,rooms};
})();
