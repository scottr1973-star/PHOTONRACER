// Reflect the entrance at reduced resolution. Other render passes (mirrors,
// probes) never recurse. Reproject the last capture between updates.
function rainStreet(T,scene,own,road){
  const capture=own(new T.WebGLRenderTarget(480,240));
  const mirror=new T.PerspectiveCamera(),project=new T.Matrix4(),forward=new T.Vector3();
  const clip=[new T.Plane(new T.Vector3(0,1,0),-.055)];
  const amount={value:0};
  let last=-Infinity;
  scene.onBeforeRender=(renderer,world,cam)=>{
    if(renderer.getRenderTarget()||!cam.isPerspectiveCamera)return;
    cam.getWorldDirection(forward);
    const eye=cam.position;
    amount.value=T.MathUtils.smoothstep(-eye.z,10,17)*(1-T.MathUtils.smoothstep(forward.y,.25,.7));
    const now=performance.now();
    if(!amount.value||now-last<65)return;
    last=now;
    mirror.position.copy(eye);mirror.position.y*=-1;
    forward.y*=-1;
    mirror.up.set(0,1,0).applyQuaternion(cam.quaternion);mirror.up.y*=-1;
    mirror.lookAt(forward.add(mirror.position));
    mirror.projectionMatrix.copy(cam.projectionMatrix);
    mirror.projectionMatrix.elements[0]*=.91;
    mirror.projectionMatrix.elements[5]*=.91;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    mirror.updateMatrixWorld();
    project.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const planes=renderer.clippingPlanes,clear=renderer.autoClear;
    road.visible=false;
    try{
      renderer.clippingPlanes=clip;renderer.autoClear=true;
      renderer.setRenderTarget(capture);renderer.render(scene,mirror);
    }finally{
      renderer.setRenderTarget(null);renderer.autoClear=clear;
      renderer.clippingPlanes=planes;road.visible=true;
    }
  };
  road.onBeforeCompile=shader=>{
    shader.uniforms.rainView={value:project};
    shader.uniforms.rainScene={value:capture.texture};
    shader.uniforms.rainAmount=amount;
    shader.vertexShader='varying vec3 roadPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 rp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        rp=instanceMatrix*rp;
      #endif
      roadPoint=(modelMatrix*rp).xyz;
    `);
    shader.fragmentShader=`
      varying vec3 roadPoint;
      uniform mat4 rainView;
      uniform sampler2D rainScene;
      uniform float rainAmount;
      float grain(vec2 v){
        vec3 p=fract(v.xyx*vec3(.1031,.103,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float patchNoise(vec2 v){
        vec2 a=floor(v),b=fract(v);
        b=b*b*(3.-2.*b);
        return mix(mix(grain(a),grain(a+vec2(1,0)),b.x),
          mix(grain(a+vec2(0,1)),grain(a+1.),b.x),b.y);
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=roadPoint.xz*vec2(.82,.4);
      float rain=.57*patchNoise(p)+.27*patchNoise(3.8*p)+.16*patchNoise(15.*p);
      float pool=smoothstep(.48,.61,rain);
      float shallow=1.-clamp(normalize(cameraPosition-roadPoint).y,0.,1.);
      vec4 projected=rainView*vec4(roadPoint,1.);
      vec2 uvRain=.5+.5*projected.xy/max(projected.w,.001);
      vec2 warp=texture2D(normalMap,vNormalMapUv).xy-.5;
      uvRain+=warp*mix(.089,.013,pool);
      vec2 edge=min(uvRain,1.-uvRain);
      float fade=smoothstep(.0,.04,min(edge.x,edge.y))*rainAmount;
      vec3 reflection=texture2D(rainScene,uvRain).rgb;
      float strength=(.06+.55*pool)*(.17+.72*shallow*shallow);
      outgoingLight=mix(outgoingLight*(1.-.23*pool),reflection,fade*strength);
      #include <opaque_fragment>
    `);
  };
}
// Sample individual upholstery panels from the production photograph. Each
// cushion has its own curved edges, a darker underside and a welt at its seam.
function loungeKit({T,part,own,asset,surface,metal,black,tube}){
  const sheet=asset('images/06_props/interiors/shift-props.png');
  const hide=surface(0xffffff,sheet,.035);hide.roughness=.47;
  const leaf=surface(0xc9e5aa,sheet,0);leaf.roughness=.93;leaf.side=T.DoubleSide;leaf.alphaTest=.48;
  const cache=new Map();
  function crop(g,[x,y,r,b]){
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(x+(r-x)*uv.getX(i))/1254,1-(b-(b-y)*uv.getY(i))/1254);
    return g;
  }
  function pad(w,h,d,r,rect){
    const key=[w,h,d,r,...rect].join('/');
    if(cache.has(key))return cache.get(key);
    const g=new T.BoxGeometry(w,h,d,10,8,8),p=g.attributes.position,n=g.attributes.normal;
    const v=new T.Vector3(),c=new T.Vector3(),limit=new T.Vector3(w/2-r,h/2-r,d/2-r);
    const min=limit.clone().negate();
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);c.copy(v).clamp(min,limit);v.sub(c).normalize();
      n.setXYZ(i,v.x,v.y,v.z);c.addScaledVector(v,r);p.setXYZ(i,c.x,c.y,c.z);
    }
    cache.set(key,own(crop(g,rect)));return g;
  }
  const box=(x,y,z,w,h,d,r,rect,tilt=0)=>part(x,y,z,1,1,1,hide,false,pad(w,h,d,r,rect),tilt);
  const seam=[57,274,354,298],side=[16,187,47,296],top=[57,225,202,264];
  function sofa(x,z){
    part(x,.206,z,2.04,.122,.84,black,true);
    box(x,.249,z,2.06,.16,.89,.046,seam);
    box(x,.6,z+.35,1.89,.72,.15,.054,[74,150,188,197]);
    for(const s of [-1,1]){
      for(const t of [-1,1])part(x+s*.905,.081,z+t*.338,.092,.165,.097,metal);
      box(x+s*.932,.496,z,.214,.649,.91,.059,side);
      box(x+s*.409,.425,z-.063,.812,.21,.77,.076,top);
      box(x+s*.409,.428,z-.063,.814,.018,.774,.008,seam);
      box(x+s*.932,.806,z,.221,.043,.898,.019,[62,222,201,247]);
      box(x+s*.409,.761,z+.223,.813,.501,.222,.083,s<0?[61,130,204,211]:[212,130,349,211],.105);
    }
  }
  const vessel=pad(1,1,1,.085,[891,287,1210,382]);
  const mulch=[0x392218,0x714532,0xa97147,0x503323].map(c=>surface(c));
  const chips=mulch.map((_,i)=>own(new T.DodecahedronGeometry(.5,0).scale(1,.37,.46).rotateY(i*.83)));
  const bark=own(crop(new T.CylinderGeometry(.38,.5,1,9),[967,225,977,268]));
  const crown=own(crop(new T.SphereGeometry(.5,14,9),[871,43,1047,186]));
  const sunLeaf=own(leaf.clone());sunLeaf.color.setHex(0xf4f7cb);
  const sprig=own(crop(new T.PlaneGeometry(),[849,16,1047,211]));
  function planter(x,z,w){
    const h=.31*w;
    part(x,h*.08,z,w*.91,h*.16,.28*w,black);
    part(x,h*.54,z,w,h*.87,.34*w,hide,true,vessel);
    part(x,h*.98,z,w*.95,.016,w*.30,mulch[0]);
    for(const s of [-1,1]){
      part(x,h,z+s*w*.155,w*.98,.04,w*.032,metal,false,vessel);
      part(x+s*w*.473,h,z,.034*w,.04,w*.284,metal,false,vessel);
    }
    for(let i=0;i<w*w*100;i++){
      const a=Math.sin(i*35.37+x)*42758,b=Math.sin(i*86.3+z)*21871;
      const size=.024+.044*(a-Math.floor(a));
      part(x+w*.87*((i*.618034)%1-.5),h*.98+.011,z+w*.239*(b-Math.floor(b)-.5),
        size,size,size,mulch[i%4],false,chips[Math.floor(i/4)%4],.3*Math.sin(i));
    }
    for(const s of [-1,1]){
      const cx=x+s*w*.236;
      part(cx,w*.463,z,w*.056,w*.35,w*.056,hide,false,bark);
      for(const tilt of [-.48,.48])part(cx,w*.55,z,w*.027,w*.27,w*.027,hide,false,bark,tilt);
      part(cx,w*.78,z,w*.51,w*.5,w*.48,leaf,false,crown);
      for(let j=0;j<7;j++){
        const a=j*2.4+s;
        part(cx+w*.144*Math.cos(a),w*(.76+.047*(j%3)),z+w*.143*Math.sin(a),
          w*(.29+.025*(j%3)),w*.33,w*.29,j%2?leaf:sunLeaf,false,crown);
      }
      // Project the photographed outer leaves through the solid canopy.
      for(let j=0;j<3;j++){
        const key='leaves'+j;
        if(!cache.has(key))cache.set(key,own(sprig.clone().rotateY(j*Math.PI/3)));
        part(cx,w*.795,z,w*.61,w*.605,w*.61,leaf,false,cache.get(key));
      }
    }
  }
  return {sofa,planter};
}
// The same entrance hall is rebuilt from the saved shift on each visit.
function buildLobby({state,solids,keyboard,controls,T,scene,people,part,asset,own,surface,glow,photo,metal,dark,white,black,tube,face,label,site,actor,flags,panel,floor,quad}){
  const lounge=loungeKit({T,part,own,asset,surface,metal,black,tube});
  const breach=flags.breach,pi=Math.PI;
  const finish=asset('images/06_props/interiors/finish-kit.png');
  const granite=surface(0xffffff,finish,.13);
  const screens=['public_terminal','district_map','security_live_feed'].map(name=>
    glow(0xffffff,asset('images/04_signage/terminals/v03_'+name+'.png')));
  granite.roughness=.24;
  const slab=finishGeometry(own(new T.BoxGeometry()),4,4,623,175);
  const veneer=finishGeometry(own(new T.BoxGeometry()),634,8,1247,620);

  const gold=glow(0xffda98),ice=glow(0x97fcf2),red=glow(0xff5534);
  const paint=asset('images/01_materials/office-surfaces.png',.486,.486);
  paint.offset.set(.007,.007);
  const plaster=surface(0xefe3d6,paint);
  const oakMap=asset('images/01_materials/office-surfaces.png',.49,.49);
  oakMap.offset.set(.005,.505);
  const oak=surface(0xb17f56,oakMap),bronze=cityFinish(T,asset,surface,'15',1,1);
  bronze.metalness=.46;bronze.roughness=.62;
  const slats=asset('images/01_materials/office-surfaces.png',.489,.489);
  slats.offset.set(.505,.005);
  const rib=surface(0xbe916a,slats);
  const fasciaMap=asset('images/06_props/interiors/shift-props.png',.319,.143);
  fasciaMap.offset.set(.341,.726);
  const fascia=surface(0xffffff,fasciaMap);
  const glass=glow(0xb2cfd6,asset('images/02_facades/storefronts/v03_glass_lobby.png'));
  const emblem=glow(0xffffff,asset('images/07_decals/moonskai_labs/corporate_emblems/official_emblem_octagonal_alpha.png'));
  emblem.alphaTest=.45;
  floor.map=photo('floors/concrete_clean_fine_aggregate_v05b04',5,4);floor.roughness=.24;floor.metalness=.18;floor.color.setHex(0xd1c7b9);
  scene.fog=new T.FogExp2(0xb5c1c6,.009);
  part(0,-.1,0,32,.2,24,floor);part(0,6.6,0,32,.22,24,plaster);
  for(let x=-14;x<=14;x+=2)part(x,.003,0,.012,.005,24,bronze);
  for(let z=-10;z<=10;z+=2)part(0,.003,z,32,.005,.012,bronze);
  for(const s of [-1,1]){
    if(s<0)part(-16,3.25,0,.28,6.5,24,plaster,true);
    else{
      for(const side of [-1,1])part(16,3.25,side*6.53,.28,6.5,10.94,plaster,true);
      part(16,4.65,0,.28,3.7,2.12,plaster);
    }
    if(s<0){
      if(!breach)part(0,3.25,-12,32,6.5,.24,plaster,true);
      else{
        for(const side of [-1,1])part(side*9.65,3.25,-12,12.7,6.5,.24,plaster,true);
        part(0,5.5,-12,6.6,2,.24,plaster);
      }
    }
    else part(0,3.25,12,32,6.5,.24,plaster,true);
    for(const x of [2.6,9,14]){
      part(s*x,6.35,0,.7,.28,24,oak);
      part(s*x,6.19,0,.1,.065,23.6,gold);
    }
    for(const z of [-9,3,9]){
      part(s*15.7,3.1,z,.35,6.2,1.62,rib);
      part(s*15.5,3,z,.064,5.72,.31,dark);
      for(const edge of [-1,1])part(s*15.46,3,z+edge*.098,.084,5.65,.085,bronze);
      part(s*15.465,3,z,.018,5.53,.024,gold);
      for(const y of [.17,6.02])part(s*15.67,y,z,.46,.24,1.69,bronze);
    }
    for(const z of [-7,6]){
      part(s*10.6,3.22,z,.9,6.44,.9,rib,true);
      part(s*10.6,.23,z,1,.46,1,bronze);
      part(s*10.6,5.98,z,1.08,.12,1.08,gold);
    }
    // Public approach is from -Z. Keep the middle clear from the entrance
    // to production and put both staff positions on the secure side.
    const x=s*6.15,deskZ=7.42,staffZ=deskZ+1.24;
    part(x,.49,deskZ,4.04,.98,1.03,granite,true,veneer);
    part(x,1.02,deskZ,4.16,.095,1.12,granite,false,slab);
    part(x,.14,deskZ-.55,4,.045,.06,gold);
    part(x,.965,deskZ-.537,4.03,.021,.048,bronze);
    part(x,.943,deskZ-.532,4.01,.017,.026,dark);
    part(x,.055,deskZ-.53,4.01,.095,.042,dark);
    for(const edge of [-1,1]){
      const workstation=x+edge*1.01;
      face(workstation,.51,deskZ-.53,2.02,.96,fascia,pi);
      keyboard(workstation,1.069,deskZ+.27);
      part(workstation,1.08,deskZ-.14,.38,.025,.235,metal);
      part(workstation,1.24,deskZ-.19,.09,.314,.046,metal);
      part(workstation,1.419,deskZ-.11,.765,.482,.052,black);
      face(workstation,1.419,deskZ-.082,.742,.445,screens[edge===s?1:s<0?0:2]);
      part(workstation,1.419,deskZ-.144,.684,.38,.022,dark);
      part(workstation,1.653,deskZ-.11,.755,.009,.054,metal);
      part(workstation,1.215,deskZ-.203,.039,.243,.023,black);
      part(workstation,1.087,deskZ-.14,.324,.009,.225,dark);
      for(const off of [-1,1])part(workstation+off*.34,1.42,deskZ-.144,.009,.38,.024,metal);
      for(let j=0;j<5;j++)part(workstation,1.542+j*.012,deskZ-.156,.46,.006,.006,black);
      part(workstation+.319,1.194,deskZ-.138,.029,.006,.005,ice);
      part(workstation,1.364,deskZ-.184,.188,.126,.062,metal);
    }
    // Short returns frame the staff workspace, with access on the outside.
    part(x-s*1.95,.49,deskZ+.99,.14,.98,1.05,oak,true);
    part(x-s*1.95,1.02,deskZ+.99,.22,.095,1.05,granite,false,slab);
    part(x-s*.38,1.25,deskZ-.41,.07,.41,.08,bronze);
    controls.mount('badge',x-s*.38,1.35,deskZ-.49,.41,pi,()=>s<0?flags.badge:flags.pass);
    const k=s<0?'welcome':'watch';
    const npc=actor(s<0?1:4,x,staffZ);
    npc.userData.stress=breach?(s<0?1:.55):0;
    npc.userData.route={key:k,x,z:staffZ,span:.48};
    site(k,s<0?'Register at reception':'Speak to Security',x,deskZ-.78);
    // Signs read from the front doors, with smaller directions for workers
    // entering from the factory. The shared wall is opaque across its width.
    part(x,3.98,7.52,4.85,.78,.17,dark);
    part(x,3.564,7.52,4.85,.048,.17,gold);
    for(const side of [-1,1])part(x+side*1.92,5.42,7.52,.052,2.16,.052,metal);
    label(s<0?'Reception  /  Check in':'Security  /  Assistance',x,3.98,7.42,4.78,pi);
    label(s<0?'Reception':'Security',x,3.98,7.62,4.78);
    lounge.planter(s*9.34,5.31,1.53);
    lounge.sofa(8.18*s,-1.16);
    lounge.planter(10.26*s,-1.13,1.19);
    for(const z of [-1.4,7.3]){
      const lamp=new T.PointLight(s<0?0xffc994:0xb4e7ff,39,11);
      lamp.position.set(s*5.9,4.6,z);scene.add(lamp);
    }
    face(s*(breach?9.65:8.82),2.28,-11.83,breach?12.66:13.86,4.56,glass);
    for(let i=breach?4:2;i<=15;i+=2)part(s*i,2.28,-11.71,.115,4.56,.17,dark);
    part(s*(breach?3.3:1.95),2.29,-11.48,.24,4.58,.41,breach?red:metal);
    lounge.planter(s*11.8,-10.92,2.2);
  }
  part(0,5.5,-11.61,31.8,1.96,.45,dark);
  part(0,4.49,-11.32,31.8,.075,.13,breach?red:ice);
  label('00   /   Visitor services',-5.3,5.5,-11.32,7.8);
  label('Public entrance',5.3,5.5,-11.32,7.8);
  // Solid factory partition with one controlled doorway.
  // The east shaft lines up with G, L and B. Only production shares the rear wall.
  panel('doubleDoor',0,1.35,11.78,3.1,pi);
  label('Factory corridor',0,3.12,11.7,3.9,pi);
  site('production','Factory corridor',0,11.44);
  for(const s of [-1,1]){
    part(s*8.6,2.37,11.8,11.6,4.74,.25,rib);
    face(s*6.15,2.82,11.64,1.42,1.42,emblem,pi);
    part(s*8.6,.16,11.55,11.6,.32,.12,bronze);
    part(s*8.6,4.55,11.55,11.6,.065,.12,gold);
  }
  for(const [s,z,key,name] of [[-1,-5,'admin','Administration'],[1,6.4,'wash','Restrooms'],[1,-6.4,'exit','Emergency exit'],[1,0,'P','Public lift']]){
    const a=-s*pi/2;
    if(key!=='P'){
      for(const edge of [-1,1])part(s*15.78,1.36,z+edge*1.56,.19,2.72,.087,metal);
      part(s*15.78,2.75,z,.19,.09,3.2,metal);
      part(s*15.78,.018,z,.46,.033,3.18,metal);
    }
    if(key!=='P')panel('doubleDoor',s*15.79,1.35,z,3.1,a);
    label(name,s*15.71,3.25,z,3.29,a);
    site(key,name,s*15.44,z);
    if(key==='admin')controls.mount('badge',s*15.74,1.39,z+1.86,.49,a,()=>flags.badge||flags.pass);
    else panel(key==='wash'?'restroom':key==='P'?'elevator':'exit',s*15.72,3.94,z,1.45,a);
  }
  for(const [s,k,title,z] of [[1,'aidCase','First aid',-3.2],[-1,'demo','Autonomous systems',0]]){
    const a=-s*pi/2;
    if(s===1){
      part(15.62,1.45,z,.44,1.28,1.21,metal,true);
      part(15.38,1.45,z,.066,1.19,1.13,plaster);
      panel('firstAid',15.336,1.55,z,.91,a);
      part(15.29,1.29,z+.47,.09,.31,.042,metal);
      for(const y of [1.11,1.84])part(15.34,y,z-.54,.047,.12,.052,dark);
      label('First aid',15.33,2.27,z,1.34,a);
    }else{
      part(15.35*s,1.4,z,.85,2.8,3.76,dark,true);
      label(title,14.87*s,3.2,z,4,a);
      panel('robot',s*14.86,0,z,2.28,a);
    }
    site(k,title,s*14.7,z);
  }
  const moving=[],threats=[];
  const elapsed=()=>breach?(state.elapsed??9):0;
  if(breach)moving.push(dt=>state.elapsed=Math.min(9,elapsed()+dt));
  for(const side of [-1,1]){
    const member=actor(side<0?10:11,side*4,-3);
    const spot=site(side<0?'evacWest':'evacEast','Talk to employee',side*4,-3);
    const staff=people.find(m=>m.userData.route?.key===(side<0?'welcome':'watch'));
    member.userData.key=spot.key;
    const respond=()=>{
      const age=elapsed(),distance=Math.max(0,age-(side<0?.65:1.12))*2.85;
      member.position.set(side*(4+Math.min(8.4,Math.max(0,distance-4.6))),0,-3+Math.min(4.6,distance));
      spot.x=member.position.x;spot.z=member.position.z;
      member.userData.evacuating=distance>0&&distance<13;
      member.userData.stress=breach?(flags.aided?.34:1):0;
      if(breach)member.userData.flinch=staff.userData.flinch=Math.max(0,1-age*1.35);
    };
    respond();moving.push(respond);
  }
  if(!breach){
    face(0,2.2,-11.74,3.93,4.42,glass);
    for(const x of [-.18,.18])part(x,1.42,-11.52,.065,1.05,.08,metal);
    site('entry','Visitor entrance',0,-11.25);
  }
  if(breach||flags.approach){
    // Public approach. Keep the footpath open on both sides of the truck.
    const sky=harborSky(T,scene,own,asset,glow);
    const streetFinish=(id,u=1,v=1)=>surface(0xffffff,asset('images/01_materials/cascade/'+id+'.jpg',u,v));
    const paving=streetFinish(67,8,2);
    const stalls=streetFinish(74,6,18);
    const offices=glow(0xffffff,asset('images/02_facades/industrial/v03_office_three_floor.png'));
    const bay=glow(0xffffff,asset('images/02_facades/industrial/v03_loading_bay.png'));
    const cutout=path=>{
      const mat=glow(0xffffff,asset('images/06_props/'+path+'.png'));
      mat.alphaTest=.38;mat.side=T.DoubleSide;return mat;
    };
    const tree=surface(0xd6e5cd,asset('images/06_props/vegetation/conifer_tree/conifer_tree_01.png'));
    tree.alphaTest=.43;tree.side=T.DoubleSide;
    const zinc=surface(0xc8d4dc,photo('metals/galvanized_zinc_spangle'),.42);
    const lampMap=asset('images/06_props/street_equipment/v03_white_streetlight.png',.52,.145);
    lampMap.offset.set(.43,.837);
    const lamp=glow(0xffffff,lampMap);lamp.alphaTest=.45;
    const cover=cityFinish(T,asset,surface,'08',1,5);
    rainStreet(T,scene,own,cover);

    const barrier=cutout('concrete_road_barrier');
    
    // Flush curb cut all the way to the broken doors. Keep both walks clear.
    for(const s of [-1,1])part(s*10.5,-.11,-16,11,.22,8,paving);
    part(0,-.1,-16,10,.2,8,cover);
    const stripe=surface(0xc6b888,null,0);
    const rubber=surface(0x17181a,null,0);
    rubber.transparent=true;rubber.opacity=.62;rubber.depthWrite=false;
    for(const side of [-1,1]){
      part(side*4.82,.003,-41.25,.105,.005,57.5,stripe);
      if(!breach)continue;
      // Twin tyre marks veer back into line with the stationary cab.
      for(let n=0;n<14;n++){
        const path=i=>side*.98+.65*(1-Math.cos(i*.18));
        const dx=path(n+1)-path(n);
        part((path(n)+path(n+1))/2,.008,-16.5-n,.235,.005,Math.hypot(1,dx)+.012,rubber,false,undefined,0,-Math.atan(dx));
      }
    }
    // The road texture already carries a dashed lane divider.
    for(let i=-5;i<=5;i++)part(i*.79,.006,-22,.42,.008,2.2,white);
    part(0,.006,-24.1,8.85,.008,.23,white);
    part(0,-.1,-41,10,.2,42,cover);
    part(0,4.64,-15.14,15,.25,6.5,metal);
    part(0,4.52,-18.36,15,.07,.06,ice);
    label('00    /    Public entrance',0,4.65,-18.44,7.8,pi);
    face(0,12,-12.19,32,13,offices,pi);
    // Shared soft contact and canopy shade, no dynamic shadow map.
    const tex=document.createElement('canvas');tex.width=tex.height=96;
    const ctx=tex.getContext('2d'),grad=ctx.createRadialGradient(48,48,0,48,48,48);
    grad.addColorStop(0,'rgba(4,10,16,.8)');grad.addColorStop(.6,'rgba(4,10,16,.44)');grad.addColorStop(1,'rgba(4,10,16,0)');
    ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
    const shade=own(new T.MeshBasicMaterial({map:own(new T.CanvasTexture(tex)),transparent:true,depthWrite:false}));
    const halo=document.createElement('canvas');halo.width=halo.height=96;
    const lightCtx=halo.getContext('2d'),fade=lightCtx.createRadialGradient(48,48,0,48,48,48);
    fade.addColorStop(0,'#ffffff');fade.addColorStop(.46,'#ffffff60');fade.addColorStop(1,'#ffffff00');
    lightCtx.fillStyle=fade;lightCtx.fillRect(0,0,96,96);
    const pool=own(new T.MeshBasicMaterial({map:own(new T.CanvasTexture(halo)),blending:T.AdditiveBlending,color:0xd5edff,transparent:true,opacity:.38,depthWrite:false}));
    function shadow(x,z,w,h,material=shade){
      const m=new T.Mesh(quad,material);m.rotation.x=-pi/2;m.scale.set(w,h,1);m.position.set(x,.012,z);scene.add(m);
    }
    shadow(0,-13,25,17);
    if(flags.breach)shadow(0,-12.5,4.8,10);
    for(const s of [-1,1]){
      face(s*9.65,2.77,-12.16,12.66,5.54,glass,pi);
      part(s*6.95,2.26,-17.74,.45,4.52,.45,metal,true);
      part(s*4,4.49,-15,.12,.05,5.6,gold);
      part(s*10.5,-.1,-41,11,.2,42,stalls);
      part(s*16.2,.21,-37,.42,.42,50,paving,true);
      part(s*16.95,4.8,-37,1.12,9.6,50,metal);
      for(let post=-12;post>=-62;post-=6.25)part(s*16.15,5.3,post,.42,10.6,.37,paving);
      for(const z of [-24.5,-49.5])face(s*16.3,5.35,z,25,10.7,offices,-s*pi/2);
      for(const z of [-19,-35,-51]){
        face(s*14,4,z,6,8,tree,-s*pi/3);
        part(s*14,.45,z,.61,.9,.61,dark,true);
        shadow(s*14,z,9,5);
        face(s*14,4,z,5.8,8,tree,s*pi/6);
        const x=s*5.52;
        part(x,2.72,z-2,.143,5.44,.143,zinc,true,tube);
        for(const [y,w,h] of [[.19,.42,.38],[.58,.26,.56],[.87,.3,.09],[5.37,.22,.25]])part(x,y,z-2,w,h,w,metal,false,tube);
        part(x-s*.67,5.39,z-2,1.34,.109,.12,zinc);
        part(x-s*1.45,5.38,z-2,1.12,.154,.49,dark);
        part(x-s*1.45,5.294,z-2,1.02,.022,.41,white);
        for(const sign of [-1,1])face(x-s*1.45,5.38,z-2+sign*.251,1.16,.33,lamp,sign===1?0:pi);
        shadow(x,z-2,2.6,1.5);
        shadow(s*3.67,z-2,9,11,pool);
        shadow(s*3.67,z-2,1.32,5,pool);
      }
      for(const sign of [-1,1])face(s*4.8,.56,-18.2+sign*.216,2.94,1.16,barrier,sign===1?0:pi);
      part(s*4.8,.43,-18.2,2.54,.84,.418,paving,true);
      shadow(s*4.8,-18.2,4,1.35);
      face(s*10.5,4,-62,12,8,bay);
      part(s*4.53,2.25,-57,.37,4.5,.37,metal,true);
    }
    // The north gate feeds the entrance directly. Parking bays flank the lanes.
    part(0,-.1,-66,10,.2,8,cover);
    for(const s of [-1,1]){
      part(s*5.22,.19,-66,.44,.38,8,paving,true);
      part(s*5.73,1.14,-66,.24,2.28,8,metal);
      for(let z=-23;z>-61;z-=5)part(s*10.6,.009,z,9.4,.016,.08,white);
    }
    for(const x of [-4.62,4.62])for(const z of [-25,-36,-51])
      part(x,.008,z,.68,.014,.72,streetFinish(10));
    part(2.34,.012,-31,1.16,.022,1.16,streetFinish(5));

    part(0,4.5,-57,9.4,.7,.49,dark);
    label('GATE 01    /    INDUSTRIAL PARK',0,4.5,-56.72,7.6);
    for(const s of [-1,1])part(s*10.6,.31,-62,10.8,.62,.42,metal,true);
    // The apron meets an east/west frontage road. Keep the full mouth of
    // the T junction open for the truck and close the walkable perimeter.
    const road=cityFinish(T,asset,surface,'08',1,14);
    part(0,-.1,-76,12,.2,144,road,false,undefined,0,pi/2);
    part(0,.004,-81.62,144,.008,.11,stripe);
    part(0,.004,-68.25,8,.008,.26,white);
    part(0,.085,-83.5,144,.17,3,paving);
    part(0,.39,-85,144,.78,.24,metal,true);
    for(const s of [-1,1]){
      part(s*38.5,.004,-70.36,67,.008,.11,stripe);
      part(s*38.5,.09,-66,67,.18,8,paving);
      part(s*38.5,1.4,-62,67,2.8,.4,metal,true);
      part(s*46,.42,-73.5,1,.84,23,paving,true);
      for(let i=0;i<4;i++){
        const x=s*(11+i*16);
        part(x,4.55,-89,15.8,9.1,6,metal);
        face(x,4.6,-85.95,15.75,9,i%2?offices:bay);
        part(x,3.42,-82.86,.17,6.84,.17,zinc,false,tube);
        part(x,6.76,-81.66,.13,.13,2.5,metal);
        part(x,6.67,-80.55,.66,.13,1.38,white);
        shadow(x,-80.44,8,9,pool);
        for(const h of [.39,.72])part(x,h,-84.76,15.96,.095,.11,zinc);
      }
      for(let x=5;x<45;x+=4)part(s*x,.58,-84.75,.1,1.16,.1,dark);
    }
    part(0,2.17,-84.51,9.15,1.46,.21,dark);
    for(const s of [-1,1])part(s*3.5,1.2,-84.6,.13,2.4,.12,zinc);
    label('←  Waterfront    /    Industrial park  →',0,2.17,-84.38,8.9);
    site('publicRoad','Follow frontage road to Gate 01',0,-72);
    // Return through the east passage even when the main doors are sealed.
    part(11.5,1.55,-12.27,3.56,3.1,.23,dark);
    panel('doubleDoor',11.5,1.37,-12.42,3.12,pi);
    label('East passage   /   Foyer',11.5,3.32,-12.48,3.75,pi);
    site('eastReturn','East passage to foyer',11.5,-12.86);
    if(!breach){
      face(0,2.2,-12.17,6.6,4.42,glass,pi);
      moving.push(()=>{cover.color.setScalar(.63);pool.opacity=.16});
      return {moving,threats};
    }
    const responder=actor(4,3.55,-15.3);
    responder.name='Entrance response';responder.visible=false;
    responder.userData.route={key:'response',x:3.55,z:-15.3,span:.67};
    site('response','Entrance status',3.55,-15.3);
    const beacon=new T.PointLight(0x468cff,0,10);beacon.position.set(4,2,-16);scene.add(beacon);
    let pulse=0;
    moving.push(dt=>{
      pulse+=dt;responder.visible=flags.day>=2;
      beacon.intensity=responder.visible&&!flags.aided?34+30*Math.sin(pulse*5):0;
      const light=.22+.78*Math.max(0,Math.sin(((flags.solar??8)-6)*pi/12));

      offices.color.setRGB(light,light,light+.09);
      cover.color.setScalar(.18+light*.48);stalls.color.copy(cover.color);pool.opacity=.39-.26*light;
    });
    const vehicle=new T.Group();scene.add(vehicle);
    const shellGeo=own(new T.BoxGeometry());
    function body(x,y,z,w,h,d,mat,solid,geo=shellGeo){
      const piece=new T.Mesh(geo,mat);piece.position.set(x,y,z);piece.scale.set(w,h,d);vehicle.add(piece);
      if(solid)solids.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
      return piece;
    }
    const impact=()=>vehicle.position.z=-3.46*Math.pow(Math.max(0,1-elapsed()/.48),2);
    impact();moving.push(impact);
    for(const [i,e] of (state.team||[]).entries()){
      const flank=i===2,side=i?1:-1,enemy=actor(3,e.x??(flank?-15.4:side*1.34),e.z??(flank?-5:-10));
      threats.push({enemy,e});
      const exit=()=>{
        if(e.x!=null||!e.hp){
          enemy.userData.exiting=false;
          if(!e.hp)enemy.userData.pursuing=false;
          enemy.visible=!!e.hp||enemy.userData.fall>0;return;
        }
        const t=elapsed()-(flank?4.8:.54+i*.82);
        enemy.visible=t>=0;enemy.userData.exiting=t<2.42;
        enemy.userData.pursuing=t>=0;
        enemy.position.set(side*(1.34+Math.min(1.04,Math.max(0,t)*2.2)),Math.max(0,.44-t),-9.9+Math.max(0,t-.45)*2.5);
        if(flank)enemy.position.set(-15.4+Math.max(0,t)*2,0,-5);
        if(!enemy.userData.exiting){e.x=enemy.position.x;e.z=enemy.position.z}
      };
      exit();moving.push(exit);
    }
    const truckArt='images/06_props/interiors/crash-truck/';
    const finish=(name,metalness=.28,flip=false)=>{
      const map=asset(truckArt+name+'.webp',flip?-1:1);
      if(flip)map.offset.x=1;
      return surface(0xffffff,map,metalness);
    };
    solids.push({minX:-1.365,maxX:1.365,minZ:-11.84,maxZ:-8.52});
    body(0,.69,-10.18,2.73,.73,3.32,dark);
    body(0,3.42,-10.18,2.73,.27,3.32,zinc);
    body(0,1.96,-9.02,2.72,2.65,.72,dark);
    body(0,1.96,-11.45,2.72,2.65,.78,dark);
    const smoked=surface(0x284656,null,.26);
    smoked.transparent=true;smoked.opacity=.76;smoked.roughness=.14;
    for(const s of [-1,1]){
      body(s*.69,1.24,-10.49,.75,.34,.81,black);
      body(s*.69,1.85,-10.86,.75,1.39,.2,black);
      // The steps sit aft of the tyre sweep, clear of the front hub.
      for(const y of [.46,.746]){
        body(s*1.33,y,-10.55,.39,.087,1.07,dark);
        body(s*1.34,y+.052,-10.55,.4,.019,1.02,zinc);
      }
      const hinge=new T.Group();vehicle.add(hinge);hinge.position.set(s*1.368,0,-11.06);
      const skin=(x,y,z,w,h,d,m)=>hinge.add(body(s*x,y,z,w,h,d,m));
      skin(0,1.58,.93,.103,1.29,1.84,zinc);
      skin(.08,2.02,1.54,.08,.083,.34,black);
      skin(.123,2.03,1.54,.04,.043,.25,zinc);
      skin(0,2.73,.93,.044,1.04,1.74,smoked);
      for(const y of [2.23,3.25])skin(0,y,.93,.12,.085,1.84,black);
      for(const z of [.06,1.8])skin(0,2.73,z,.11,1.06,.096,dark);
      skin(.21,2.35,1.72,.42,.064,.067,black);
      skin(.4,2.56,1.72,.22,.47,.114,dark);
      skin(.4,2.56,1.655,.18,.41,.016,metal);
      const doorFace=body(s*.068,2.245,.93,1.77,2.005,1,finish('cab-door',.24,s<0),false,quad);
      doorFace.rotation.y=s*pi/2;
      hinge.add(doorFace);
      const swing=()=>{
        const t=elapsed()-(s<0?.54:1.36);
        const f=Math.max(0,Math.min(1,(t+.12)*3,(2.1-t)*1.7));
        hinge.rotation.y=s*1.22*f*f*(3-2*f);
      };
      swing();moving.push(swing);
    }
    const fascia=own(new T.PlaneGeometry(1,1,16,20));
    const points=fascia.attributes.position;
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),y=points.getY(i);
      const shoulder=1-Math.pow(Math.abs(x)*2,2.4);
      const bow=.18*shoulder-.2*Math.max(0,y);
      const crushed=Math.exp(-((x+.19)**2*36+(y+.31)**2*65));
      points.setZ(i,bow-.085*crushed);
    }
    fascia.computeVertexNormals();
    body(0,1.935,-8.51,2.73,2.72,1,finish('cab-damage',.17),false,fascia);
    const cargo=finish('rollup-door');
    const shell=surface(0xc7cdd2,photo('walls/corrugated_galvanized_wall',2,1),.24);
    solids.push({minX:-1.355,maxX:1.355,minZ:-15.81,maxZ:-11.77});
    for(const s of [-1,1]){
      body(s*1.31,2.15,-13.79,.09,2.73,4.04,shell);
      const siding=body(s*1.358,2.15,-13.79,4.04,2.73,1,finish('cargo-side',.32,s<0),false,quad);
      siding.rotation.y=s*pi/2;
    }
    body(0,3.5,-13.79,2.71,.09,4.04,shell);
    body(0,.84,-13.79,2.71,.12,4.04,streetFinish(45,2,3));
    body(0,2.14,-11.87,2.6,2.66,.1,dark);
    const shutterTop=3.04,shutterHeight=2.18;
    const hatch=body(0,shutterTop-shutterHeight*.5,-15.93,1.94,shutterHeight,1,cargo,false,quad);
    hatch.rotation.y=pi;
    const rearTrim=(x,y,w,h,art,flip=false)=>{
      const trim=body(x,y,-15.97,w,h,1,finish(art,.29,flip),false,quad);
      trim.rotation.y=pi;
    };
    rearTrim(0,3.28,2.72,.47,'rear-header');
    rearTrim(1.17,1.94,.4,2.2,'rear-jamb');
    rearTrim(-1.17,1.94,.4,2.2,'rear-jamb',true);
    rearTrim(0,.64,2.72,.46,'rear-bumper');
    const tool=cityFinish(T,asset,surface,'04',1,1);
    body(0,1.07,-15.25,1.65,.36,.84,black);
    // A separate equipment cradle keeps the first-person gloves out of the truck.
    const pickup=new T.Group();vehicle.add(pickup);
    const ring=own(new T.CylinderGeometry(.5,.5,1,24).rotateZ(pi/2));
    const drum=(x,w,r,mat)=>pickup.add(body(x,1.435,-15.44,w,r,r,mat,false,ring));
    drum(0,1.34,.25,ice);
    for(const s of [-1,1]){
      drum(s*.46,.39,.32,tool);
      drum(s*.666,.045,.34,zinc);
      drum(s*.275,.05,.36,black);
      for(let i=0;i<5;i++)drum(s*(.39+i*.045),.014,.329,zinc);
      pickup.add(body(s*.49,1.265,-15.44,.11,.16,.39,dark));
      for(const y of [1.06,1.17])body(s*.57,y,-15.68,.3,.027,.035,zinc);
      body(s*.74,1.07,-15.68,.052,.34,.038,tool);
    }
    for(let i=-2;i<=2;i++)drum(i*.085,.025,.28,metal);
    for(const y of [1.32,1.55])pickup.add(body(0,y,-15.55,.55,.038,.047,zinc));
    body(0,3.42,-15.28,1.14,.047,.15,white);
    const cargoLight=new T.PointLight(0xd1edff,6,3.6);cargoLight.position.set(0,2.49,-15.7);vehicle.add(cargoLight);
    const tail=site('truckCargo','Open truck shutter',0,-16.47);
    let raised=flags.truckOpen?1:0;
    moving.push(dt=>{
      raised=Math.min(1,raised+(flags.truckOpen?dt*1.23:0));
      hatch.scale.y=shutterHeight-2.03*raised;
      hatch.position.y=shutterTop-hatch.scale.y*.5;
      cargo.map.repeat.y=hatch.scale.y/shutterHeight;
      pickup.visible=!flags.truckClaimed;
      tail.name=flags.truckClaimed?'Truck searched':raised>.85?'Collect field emitter':'Open truck shutter';
    });
    body(0,.61,-13.7,2.08,.35,4.22,dark);
    body(0,.49,-15.91,2.76,.17,.24,zinc);
    const wheel=commercialWheel(T,own);
    const wheels=own(new T.InstancedMesh(wheel.g,wheel.mat,6));
    wheels.name='Wreck / six road wheels';vehicle.add(wheels);
    const mount=new T.Object3D();
    let wheelIndex=0;
    const axle=own(new T.CylinderGeometry(.5,.5,1,12).rotateZ(pi/2));
    for(const z of [-14.82,-12.44,-9.42])body(0,.451,z,2.48,.16,.16,black,false,axle);
    for(const s of [-1,1]){
      body(s*1.31,2.12,-15.86,.116,2.81,.122,metal);
      body(s*.94,.69,-15.874,.47,.14,.069,red);
      body(s*1.21,3.46,-15.94,.117,.067,.04,gold);
      for(const z of [-14.82,-12.44,-9.42]){
        const front=z===-9.42,r=front?1:.92;
        mount.position.set(s*(front?1.267:1.247),.484*r,z);
        mount.rotation.y=(s<0?pi:0)+(front?.085:0);
        mount.scale.setScalar(r);mount.updateMatrix();
        wheels.setMatrixAt(wheelIndex++,mount.matrix);
        shadow(mount.position.x,z,1.18,1.55);
        body(s*1.305,.985*r,z,.34,.065,1.09,dark);
        body(s*1.257,.49,z-.526,.368,.68,.046,black);
      }
      body(s*1.17,.54,-11.38,.33,.42,.53,zinc);
    }
    shadow(0,-13,5.85,9.6);
    for(const s of [-1,1]){
      const rail=new T.Mesh(own(new T.BoxGeometry(.14,.12,4.11)),metal);
      rail.position.set(s*2.28,.08,-9.22);rail.rotation.y=s*.27;scene.add(rail);
    }
    const shards=own(new T.CircleGeometry(.5,3));
    const fragments=own(new T.MeshStandardMaterial({color:0xa2c4d1,metalness:.61,roughness:.17,transparent:true,opacity:.64}));
    for(let i=0;i<145;i++){
      const t=i*2.39996,d=.47+4*(i%23)/23;
      const w=.032+.18*(i%7)/7;
      part(Math.sin(t)*d,.016+i%5*.004,-8.54+Math.abs(Math.cos(t))*d,w,w*.66,1,i%7?fragments:metal,false,shards,-pi/2);
    }
    const alert=new T.PointLight(0xff632c,0,7);alert.position.set(0,1.7,-7.98);vehicle.add(alert);
    // The supplied front-view video is keyed into a looping flame atlas.
    // Mount the flames on the engine bay so the effect works from both sides.
    const flames=asset(truckArt+'flames.webp');
    const smoke=asset('images/11_effects/explosions/v04_smoke_plume.png');
    const plumes=Array.from({length:8},(_,i)=>{
      const haze=i>=4;
      const mat=own(new T.SpriteMaterial({map:haze?smoke:flames,transparent:true,depthWrite:false,
        toneMapped:false,color:haze?0x4a4745:0xffffff}));
      const sprite=new T.Sprite(mat);
      if(!haze){
        const cell=sprite.userData.cell={value:new T.Vector2()};
        mat.onBeforeCompile=shader=>{
          shader.uniforms.flameCell=cell;
          shader.fragmentShader='uniform vec2 flameCell;\n'+shader.fragmentShader.replace(
            '#include <map_fragment>',
            'diffuseColor *= texture2D(map,(flameCell+mix(vec2(.018,.014),vec2(.982,.986),vMapUv))/vec2(6.,4.));'
          );
        };
        sprite.center.set(.5,.08);
      }
      sprite.raycast=()=>{};vehicle.add(sprite);
      return sprite;
    });
    let t=0;
    moving.push(dt=>{
      t+=dt;
      const age=elapsed()-.28;
      const burst=age<0?0:Math.exp(-age*4.5);
      const flutter=.9+.12*Math.sin(t*13)+.07*Math.cos(t*23);
      alert.intensity=age<0?0:17*flutter+64*burst;
      plumes.forEach((p,i)=>{
        const haze=i>=4;
        p.visible=age>0;
        if(haze){
          const phase=(t*.31+i*.23)%1;
          const width=.65+phase*1.7;
          p.position.set((i%2?.46:-.49)+phase*.45,1.85+phase*2.1,-8.22-phase*.28);
          p.scale.set(width,width*1.16,1);
          p.material.rotation=.22*Math.sin(t*1.2+i);
          p.material.opacity=Math.sin(phase*pi)*.48*Math.min(1,age*1.5);
        }else{
          const frame=(Math.floor(Math.max(0,age)*(10+i))+i*7)%24;
          p.userData.cell.value.set(frame%6,3-Math.floor(frame/6));
          const width=(i===2?.55:i===3?.66:.86)*flutter+burst*.28;
          p.position.set(i===0?-.49:i===1?.58:i===3?.49:.11,i===2?.87:i===3?2.05:1.33,-8.27+i*.019);
          p.scale.set(width,width*1.52,1);
          p.material.opacity=.94;
        }
      });
    });
    site('entry','Inspect damaged truck',0,-8.32);
    const injured=clinicActor(T,scene,asset,own,flags,moving);
    people.push(injured);
    site('injured','Check on employee',injured.position.x,injured.position.z);
  }
  return {moving,threats};
}
