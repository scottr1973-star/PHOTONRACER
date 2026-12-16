// WA-01. Compile the district directly from the supplied region data.
function buildPort({keyboard,controls,id,panel,T,scene,part,asset,own,surface,glow,photo,metal,dark,black,white,tube,face,label,site,actor,flags,solids,quad}){
  const rural=id==='R03',bay=id==='R02',plan=rural?ruralPlan:bay?bayPlan:portPlan, amber=glow(0xffbd54),ice=glow(0x7aeaff);
  const hazard=surface(0xffaf3b,photo('machinery/crane_safety_yellow_chipped_v05b04'),.17);
  const concrete=surface(0xb7b4b0,photo('walls/concrete_slab_panels',3,1));
  const brick=surface(0xb69984,photo('walls/industrial_brick_aged',3,2));
  const tin=surface(0x9ba8b4,photo('walls/corrugated_galvanized_wall',4,1),.22);
  const pavement=!bay&&surface(0xa4adba,photo('floors/asphalt_weathered',52,52));
  const wet=asset('images/01_materials/asphalt_wet.png');
  const street=surface(0x788690,wet,.085);street.roughness=.62;
  const water=!rural&&harborSurface(T,surface,asset,bay?135:18,bay?135:86);
  const glass=glow(0xb9cbde,asset('images/02_facades/industrial/v03_office_warm.png'));
  const shutter=id==='R01'&&typeof cityFinish==='function'?cityFinish(T,asset,surface,'21',1,1):surface(0xd7e2ef,asset('images/02_facades/industrial/v03_loading_bay.png'));
  const finish=(n,u=1,v=1)=>asset('images/01_materials/cascade/'+n+'.jpg',u,v);
  const gritty=id==='R01'?finish(21,3,1):asset('images/01_materials/corrugated_steel_rust.png',2,1);
  const containers=[0xba522d,0x307e84,0x475b91,0xe79e43].map((c,i)=>id==='R01'?
    surface([0xe7af9c,0xc4ddff,0x8c979c,0xffdc99][i],i===1?gritty:finish([43,21,51,17][i],3,1),.22):surface(c,gritty));
  const veneer=asset('images/01_materials/office-surfaces.png',.487,.487);
  veneer.offset.set(.006,.506);
  const timber=surface(0xb18d69,veneer);
  const dome=harborSky(T,scene,own,asset,glow);
  const launch=!rural&&harborLaunch(T,scene,own,asset,glow);
  if(launch){launch.position.set(548,-.67,240);launch.rotation.y=-Math.PI/2;}
  let harborTime=0;
  scene.background=new T.Color(0xe99c79);scene.fog=new T.FogExp2(0xa89491,.0062);
  const sun=new T.DirectionalLight(0xffac72,2.35);sun.position.set(3,1,-1);scene.add(sun);
  const ground=(x,z,w,d,m,h=0)=>part(x,h-.08,z,w,.16,d,m);
  const box=(x,z,w,d,h,m)=>part(x,h/2,z,w,h,d,m,true);
  const edge=(x,z,w,d)=>solids.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
  const lights=[],holds=[],threats=[];
  const lampImage=asset('images/06_props/street_equipment/v03_white_streetlight.png',.52,.145);
  lampImage.offset.set(.43,.837);
  const lampShade=surface(0xd8dcde,lampImage,.34);lampShade.alphaTest=.43;lampShade.side=T.DoubleSide;
  const pole=surface(0x9ca6af,finish(51),.48),grill=surface(0xa0abb8,finish(32),.25);
  const mast=own(new T.CylinderGeometry(.34,.53,1,12));
  const lampGlass=surface(0xc6d5e1,metal.map,.31);
  lampGlass.roughness=.24;
  let clinicLight;
  if(rural){
    scene.fog=new T.FogExp2(0xc8aa8c,.0048);
    const grass=asset('images/01_materials/v06_environmental/grass/grass_dense_green_appearance.png',128,101);
    ground(500,400,1000,800,surface(0x88966c,grass));
    for(const z of [0,800])box(500,z,1000,.45,1.18,timber);
    for(const x of [0,1000])box(x,400,.45,800,1.18,timber);
    // Crossed alpha-cutout foliage, two shared batches for the entire district.
    let seed=317;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    const leaves=['conifer_tree/conifer_tree_01','leafy_shrub/leafy_shrub_01'].map(path=>{
      const mat=surface(0xe6e5cf,asset('images/06_props/vegetation/'+path+'.png'));
      mat.alphaTest=.52;mat.side=T.DoubleSide;return mat;
    });
    function plant(x,z,size,i=0){
      const m=leaves[i];
      part(x,size*.49,z,size*(i?1.7:.73),size,1,m,false,quad);
      part(x,size*.49,z,1,size,size*(i?1.7:.73),m,false,treeSide);
    }
    const treeSide=own(new T.PlaneGeometry().rotateY(Math.PI/2));
    for(const a of plan.areas){
      if(a.id==='A03')continue;
      const [x,z,X,Z]=a.bounds;
      for(let i=0;i<85;i++)plant(x+random()*(X-x),z+random()*(Z-z),a.id==='A01'||a.id==='A04'?1.1+random():7+random()*12,a.id==='A01'||a.id==='A04'?1:0);
    }
    for(let i=0;i<58;i++)for(const x of [488,512])plant(x,18+i*13.5,6+random()*7);
    for(const b of plan.buildings){
      const [x,z,X,Z]=b.bounds,[ex,ez]=b.entrance;
      if(ex!==x&&ex!==X)for(let k=x+3;k<X-1;k+=5)if(Math.abs(k-ex)>6)plant(k,ez+(ez===z?-2:2),1.35,1);
      ground(ex,ez,12,10,concrete,.029);
    }
    for(const [key,z,title] of [['busSouth',766,'Shuttle to town'],['busTown',401,'Shuttle to south gate']]){
      part(506,1.6,z,.13,3.2,.13,metal,true);part(506,2.62,z,4,1.1,.1,dark);
      for(const sign of [-1,1])label(title,506,2.62,z+sign*.08,3.92,sign>0?0:Math.PI);
      site(key,title,505,z);
    }
    label('Industrial park  /  R01',500,2.5,798,9,Math.PI);
    part(500,2.5,798.1,10,1.45,.12,dark);
    for(const x of [495,505])part(x,1.26,798,.14,2.52,.14,metal,true);
    site('county','Return to industrial park',500,798);
    clinicLight=glow(flags.clinicPower?0x56ffd4:0xff8151);
    part(592.5,3.58,382.28,4.2,.16,.2,clinicLight);
    panel('firstAid',595.6,2.16,382.23,1.25,0);
    panel('firstAid',589.4,2.16,382.23,1.25,0);
    part(598,3,382.25,2.25,.58,.16,white);part(598,3,382.25,.58,2.25,.16,white);
  }
  if(!bay){
  if(!rural){
  ground(240,240,480,480,pavement);
  ground(600,240,240,1150,water,-.68);
  // Gate 01, the highway and the rural link need clear pavement under their signs.
  for(const [z,x] of [[0,360],[480,120]]){
    box((x-6)/2,z,x-6,.6,1.28,concrete);
    box((486+x)/2,z,474-x,.6,1.28,concrete);
    ground(x,z?494:-14,12,28,street,.016);
    edge(x,z,12.1,.2);
  }
  box(0,37,.5,74,1.12,concrete);box(0,283,.5,394,1.12,concrete);
  ground(-14,80,28,12,street,.016);edge(0,80,.2,12.1);
  if(typeof campaignScreens==='function'){
    const step=campaignScreens({T,part,face,label,asset,glow,own,dark},
      [[130,4.9,470,Math.PI,true],[110,4.9,470,Math.PI,false]],'editor');
    if(step)holds.push(step);
    for(const x of [110,130])box(x,470,.48,.48,3,metal);
  }
  // Keep all three pier approaches open by constructing
  // only the four sections between piers below.
  const piers=plan.areas.filter(a=>a.id.startsWith('P'));
  let cursor=0;
  for(const {bounds:[x,z,X,Z]} of piers){
    box(480,(cursor+z)/2,.4,z-cursor,1.12,concrete);cursor=Z;
    ground((x+X)/2,(z+Z)/2,X-x,Z-z,concrete,.03);
    for(const k of [z,Z])box((x+X)/2,k,X-x,.18,1.06,dark);
    // Keep a solid edge for collision while leaving the launch visible through the rails.
    edge(X,(z+Z)/2,.18,Z-z);
    for(let k=z;k<=Z;k+=2)part(X,.55,k,.12,1.1,.12,metal);
    for(const h of [.49,1.06])part(X,h,(z+Z)/2,.11,.09,Z-z,hazard);
    for(let u=485;u<X;u+=9)for(const k of [z+1,Z-1])part(u,.48,k,.47,.96,.47,hazard,false,tube);
  }
  box(480,(cursor+480)/2,.4,480-cursor,1.12,concrete);
  }
  for(const road of plan.roads){
    const [[x,z],[X,Z]]=road.centerline,v=x===X,w=road.width_m,len=Math.hypot(X-x,Z-z);
    for(let t=0;t<len;t+=10){
      const d=Math.min(10,len-t),u=Math.min(x,X)+(v?0:t+d/2),k=Math.min(z,Z)+(v?t+d/2:0);
      ground(u,k,v?w:d,v?d:w,rural?pavement:street,v?.017:.024);
      ground(u,k,v?.12:4,v?4:.12,hazard,v?.036:.042);
      if(t%40===0){
        for(const s of [-1,1]){
          const px=u+(v?s*(w/2-.47):0),pz=k+(v?0:s*(w/2-.47));
          if(v&&[80,240,400].some(n=>Math.abs(n-pz)<11)||!v&&[120,360,440].some(n=>Math.abs(n-px)<11))continue;
          lights.push([px,pz,s===1]);
          part(px,3.7,pz,.204,7.4,.204,pole,true,mast);
          part(px,.11,pz,.56,.2,.56,concrete);
          part(px,.214,pz,.47,.035,.47,dark);
          part(px,1.33,pz,.296,.15,.296,grill,false,tube);
          part(px,6.98,pz,.22,.43,.22,dark,false,tube);
          for(const dx of [-.18,.18])for(const dz of [-.18,.18])
            part(px+dx,.249,pz+dz,.056,.056,.056,metal,false,tube);
          for(const y of [.24,1.25,7.06])part(px,y,pz,.39,.087,.39,metal,false,tube);
          part(px,7.51,pz,1.21,.115,.58,grill);
          part(px,7.56,pz,1.08,.062,.51,pole);
          part(px,7.272,pz,1.46,.055,.745,lampGlass);
          for(const side of [-1,1]){
            part(px+.693*side,7.236,pz,.057,.067,.71,dark);
            part(px,7.225,pz+.338*side,1.34,.061,.038,dark);
          }
          for(const face of [-1,1])part(px,7.4,pz+.38*face,1.49,.42,1,lampShade,false,quad);
          part(px,7.38,pz,1.44,.22,.73,black);
          for(const dx of [-.33,.33])part(px+dx,7.222,pz,.631,.059,.618,s===1?ice:amber);
          part(px,.68,pz,.36,1.31,.36,hazard,false,tube);
        }
      }
    }
  }
  }
  const aims={},actors={};
  function anchor(key,title,x,z,col){
    site(key,title,x,z);aims[key]={x,z,name:title};
    if(col!==undefined){
      const m=actor(col,x,z);actors[key]=m;
      m.userData.route={x,z,key,span:col>=5?0:.66};
    }else if(!key.startsWith('R-B03-')){
      box(x,z,.92,.72,1.18,dark);part(x,1.23,z,1,.11,.82,amber);
    }
  }
  const jobs=rural?ruralJobs:bay?bayJobs:{
    'I-B02-L0-R4':['Meet freight dispatch',10],
    'I-B05-L0-R2':['Inspect manifest'],
    'I-B06-L0-R1':['Check harbor status',0],
    'I-B07-L0-R2':['Collect emergency supplies'],
    'I-B08-L0-R2':['Talk to medic',2],
    'I-B03-L0-R2':['Find missing worker',0],
    'I-B04-L0-R1':['Speak to mechanic',11],
    'I-B01-L0-R1':['Check visitor log'],
    'I-B09-L0-R1':['Read customs bulletin']
  };
  // All four clinic bays share a single photographic atlas. Use geometry UVs
  // so the texture is decoded once and the walls retain parallax at doorways.
  const clinicPanels=new Map();
  let clinicFinish,fridgeFinish;
  function clinicPanel(n,x,z,width,yaw){
    if(!clinicFinish){
      const map=asset('images/06_props/interiors/clinic-bays.png');
      clinicFinish=glow(0xf2f7fa,map);
      fridgeFinish=glow(0xffffff,map);
    }
    const key=n+':'+yaw;
    if(!clinicPanels.has(key)){
      const g=own(new T.PlaneGeometry().rotateY(yaw)),uv=g.attributes.uv;
      for(let j=0;j<4;j++)uv.setXY(j,((n%2)+(j%2?.997:.003))*.5,1-((n>>1)+(j<2?.003:.997))*.5);
      clinicPanels.set(key,g);
    }
    part(x,1.44,z,width,2.8,width,n===1?fridgeFinish:clinicFinish,false,clinicPanels.get(key));
  }
  function clinicBay(room){
    const [x,z]=room.interaction_anchor,n=Number(room.id.slice(-1))-1;
    const side=n%2?1:-1,yaw=side*Math.PI/2;
    const back=x-1.18*side;
    const module=[0,2,1,3][n];
    const wing=n===1?0:3;
    // Set the first bay behind the nurse, with room to approach from either side.
    part(back,1.52,z,.62,3,9.2,timber,true);
    for(const i of [-1,0,1]){
      const v=z+3*i;
      clinicPanel(i===0?module:i===1?wing:2,back+.32*side,v,2.96,yaw);
      part(back+.34*side,1.44,v-1.49,.09,2.82,.05,metal);
    }
    part(back,3.09,z,1.46,.19,9.5,dark);
    part(back+.6*side,2.96,z,.13,.055,8.95,white);
    part(back+.38*side,.095,z,.18,.11,9.14,metal);
    part(back+.47*side,2.85,z,.08,.065,2.9,clinicLight);
    label(['Reception  /  Elena','Treatment  /  04','Medical store','Staff  /  Records'][n],back+.74*side,3.12,z,3.4,yaw);
    lights.push([x+side,z,n===1||n===2]);
    for(const end of [-1,1]){
      const v=z+end*4.57;
      part(back+.46*side,1.48,v,1.48,2.9,.12,timber,true);
      part(back+1.21*side,1.48,v,.045,2.9,.15,metal);
      if(n===0)panel('trees',x+.4*side,.05,v,.99,yaw);
    }
    if(n===0||n===3){
      const u=x+.62*side,v=z+(n===0?1.32:0);
      part(u,.52,v,.82,.93,2.08,timber,true);
      part(u,1.01,v,.93,.07,2.22,metal);
      panel('reception',u+.43*side,.04,v,1.76,yaw);
    }
    if(n===1)panel('firstAid',back+.75*side,3.08,z-2.7,.54,yaw);
  }
  // Both broad faces of a cabinet share the appropriate photographic bay.
  // Batch by atlas cell and orientation so identical furniture stays instanced.
  const fronts=new Map();
  function furnishingFront(kind,u,v,w,d,h){
    if(!fronts.has(kind)){
      const rack=kind==='equipment cabinet',files=kind==='filing cabinet';
      const map=rack?asset('images/06_props/interiors/plant-kit.png'):asset('images/06_props/interiors/facility-bays.png');
      const mat=surface(0xffffff,map,.18);mat.alphaTest=.46;
      const col=rack?4:3,index=rack?8:files?2:3;
      const planes=[];
      for(let j=0;j<4;j++){
        const g=own(new T.PlaneGeometry()),uv=g.attributes.uv;
        for(let k=0;k<4;k++)uv.setXY(k,(index%col+(k%2?.984:.016))/col,1-(Math.floor(index/col)+(k<2?.016:.984))/4);
        planes.push(g.rotateY(j*Math.PI/2));
      }
      fronts.set(kind,{mat,planes});
    }
    const {mat,planes}=fronts.get(kind);
    const side=d>w;
    for(const s of [-1,1]){
      part(u+(side?s*(w/2+.008):0),h*.5,v+(side?0:s*(d/2+.008)),
        side?1:w,h,side?d:1,mat,false,planes[(side?1:0)+(s<0?2:0)]);
    }
  }
  function furnish(p){
    const [x,z,X,Z]=p.bounds,w=X-x,d=Z-z,u=(X+x)/2,v=(Z+z)/2,h=p.height_m;
    if(p.name==='parking bay'){ground(u,v,w,d,street,.049);return}
    edge(u,v,w,d);
    const shelf=/rack|shelf/.test(p.name);
    const art=shelf?'palletRack':/workbench/.test(p.name)?'testBench':/tool chest/.test(p.name)?'toolChest':
      /seating|sofa/.test(p.name)?'sofa':/counter/.test(p.name)?'reception':null;
    if(art){
      const width=Math.min(Math.max(w,d),art==='sofa'?2.3:art==='reception'?2.16:2.68);
      const height=width*({sofa:.35,reception:.43,palletRack:.98,toolChest:.85,testBench:.54})[art];
      part(u,.05+height/2,v,w*.93,height,d*.93,art==='sofa'||art==='reception'?timber:dark);
      for(const s of [-1,1]){
        const vertical=w<d;
        panel(art,u+(vertical?s*w*.5:0),.054,v+(vertical?0:s*d*.5),width,vertical?s*Math.PI/2:s>0?0:Math.PI);
      }
      if(shelf){
        for(const s of [-1,1]){
          for(const t of [-1,1]){
            part(u+s*(w/2-.06),height*.51,v+t*(d/2-.06),.105,height+.14,.12,metal);
            part(u+s*(w/2-.06),.16,v+t*(d/2-.06),.16,.28,.16,hazard);
          }
          for(const y of [.12,.51,.98])part(u,y*height,v+s*d*.505,w,.068,.06,hazard);
          part(u+s*(w/2-.09),height*.52,v,.057,Math.hypot(height*.88,d*.8),.056,metal,false,undefined,s*Math.atan2(d*.8,height*.88));
        }
      }
      if(p.name==='desk or counter'){
        const side=w<d,top=height+.096;
        part(u,top-.023,v,w+.048,.046,d+.048,timber);
        part(u,top-.051,v,w+.018,.01,d+.018,metal);
        keyboard(u+(side?.165:0),top,v+(side?0:.165),side?Math.PI/2:0);
        const mx=u-(side?.157:0),mz=v-(side?0:.157);
        part(mx,top+.017,mz,side?.215:.36,.034,side?.36:.215,dark);
        part(mx,top+.167,mz,.066,.31,.066,metal);
        part(mx,top+.413,mz,side?.06:.815,.48,side?.815:.06,black);
        face(mx+(side?.033:0),top+.413,mz+(side?0:.033),.782,.439,
          glow(0xdbeeff,asset('images/04_signage/terminals/v03_public_terminal.png')),side?Math.PI/2:0);
      }
      return;
    }
    if(shelf||/table|desk|bench|counter/.test(p.name)){
      const n=shelf?3:1;
      for(const a of [-1,1])for(const b of [-1,1])part(u+a*(w/2-.07),h/2,v+b*(d/2-.07),.09,h,.09,shelf?hazard:dark);
      for(let k=1;k<=n;k++){
        part(u,k*h/n-.05,v,w,.1,d,shelf?metal:timber);
        if(k<n)part(u,(k+.42)*h/n,v,.83*w,h/n*.72,d*.8,containers[k]);
      }
      if(p.name==='work table')keyboard(u,h,v,w<d?Math.PI/2:0);
    }else{
      const soft=/seating|cot|bed/.test(p.name);
      part(u,h*.5,v,w,h,d,soft?containers[1]:/crate/.test(p.name)?timber:metal);
      if(/cabinet/.test(p.name))furnishingFront(p.name,u,v,w,d,h);
      else part(u,h*.88,v,w+.02,.08,d+.02,soft?white:dark);
    }
  }
  let service,stockScreen,stockPanel;
  if(id==='R01'){
    stockScreen=glow(0xffffff,asset('images/06_props/interiors/finish-kit.png'));
    stockPanel=finishGeometry(own(new T.PlaneGeometry().rotateY(Math.PI)),5,744,622,1138);
  }
  function serviceHall(){
    const kit=asset('images/06_props/interiors/finish-kit.png');
    const cabinetry=surface(0xffffff,kit,.23),display=glow(0xffffff,kit);
    const tools=finishGeometry(own(new T.PlaneGeometry()),631,631,1250,1250);
    const monitor=finishGeometry(own(new T.PlaneGeometry()),5,744,622,1138);
    const blue=surface(0x235881,metal.map,.24);
    const porcelain=surface(0xe8f2ff,photo('walls/concrete_slab_panels',8,1),.12);
    part(218.5,2.8,40.17,46.6,5.55,.04,porcelain);
    part(218.5,3.42,40.21,46.6,.46,.045,blue);
    part(218.5,3.68,40.22,46.6,.045,.045,white);
    for(const x of [202,214,230,236]){
      label(x<210?'Diagnostic equipment':x<220?'Inspection':'Service tools',x,3.41,40.25,3.14);
      for(const dx of [-1.47,1.47]){
        part(x+dx,1.49,40.64,2.92,2.91,.85,dark,true);
        part(x+dx,1.49,41.078,2.92,2.91,1,cabinetry,false,tools);
        part(x+dx,1.003,41.18,2.93,.083,.38,metal);
        part(x+dx,2.15,41.09,2.84,.033,.07,white);
      }
    }
    label('MOONSKAI LABS   /   moonskailabs.com',222.5,3.41,40.25,5.84);
    for(const x of [208,222.5]){
      part(x,2,40.285,4.14,2.42,.108,dark);
      part(x,2,40.346,4,2.32,1,display,false,monitor);
    }
    for(const x of [207.7,231.2]){
      for(const side of [-1,1]){
        const u=x+side*1.69;
        part(u,1.93,51,.45,3.8,.63,blue,true);
        part(u,.15,51,.68,.23,.86,metal);
        part(u,1.94,51.32,.19,3.18,.04,metal);
        part(u,3.64,51.35,.37,.083,.055,ice);
        part(x+side*.92,.124,51,.53,.18,6.32,dark,true);
        part(x+side*.92,.22,51,.49,.023,6.24,metal);
        part(x+side*1.31,.16,51,.86,.16,.49,blue);
        part(x+side*2.64,.046,51,.081,.012,15,white);
        part(x+side*2.64,5.18,51,.21,.055,15,white);
        part(x,5.18,51+side*7.5,5.48,.055,.21,white);
      }
      part(x,3.93,51,3.82,.26,.49,blue);
      part(x,3.78,51,3.21,.056,.29,white);
      part(x+2.5,1.36,51,.9,.61,.1,dark);
      part(x+2.5,1.36,51.06,.882,.57,1,display,false,monitor);
      part(x+2.1,1.36,51,.57,.083,.08,metal);
    }
    for(const side of [-1,1]){
      const x=side<0?195.21:241.79;
      if(side>0){
        part(x,2.81,51,.083,5.49,4,porcelain);
        part(x-.06,3.42,51,.061,.46,4,blue);
      }
      for(const z of [44.64,57.36]){
        part(x,2.81,z,.083,5.49,8.8,porcelain);
        part(x+side*-.06,3.42,z,.061,.46,8.8,blue);
      }
    }
    const door=surface(0xe1ebfa,asset('images/06_props/interiors/facility-atlas.png'),.31);
    door.side=T.DoubleSide;
    const panels=Array.from({length:8},(_,i)=>{
      const geo=own(new T.PlaneGeometry(7.36,.569)),uv=geo.attributes.uv;
      for(let j=0;j<uv.count;j++)uv.setXY(j,(989+217*uv.getX(j))/1536,1-(677-25.7*(i+uv.getY(j)))/1024);
      const m=new T.Mesh(geo,door);scene.add(m);return m;
    });
    for(const s of [-1,1]){
      part(222.5+s*3.62,2.28,61.84,.137,4.55,.15,metal);
      part(222.5+s*3.62,4.57,59.49,.137,.16,4.88,metal);
      part(222.5+s*3.28,.046,55,.106,.016,16,blue);
      controls.mount('motor',226.84,1.36,62+s*.17,.62,s>0?0:Math.PI,()=>flags.bayOpen);
      site('serviceBay','Operate bay door',226.84,62+s*.49);
      label('01    /    Vehicle service',222.5,5.12,62+s*.23,6.8,s>0?0:Math.PI);
    }
    let rise=flags.bayOpen?4.65:0;
    const block={minX:218.8,maxX:226.2,minZ:61.89,maxZ:62.11};
    function step(dt){
      if(!flags.bayOpen&&rise>0&&Math.abs(city.walkPos.z-62)<.9&&Math.abs(city.walkPos.x-222.5)<4.08)flags.bayOpen=true;
      rise=Math.max(0,Math.min(4.65,rise+dt*(flags.bayOpen?2:-2)));
      panels.forEach((m,i)=>{
        const d=rise+(i+.5)*.5625-4.21,a=Math.max(0,Math.min(Math.PI/2,d/.31));
        m.position.set(222.5,4.21+Math.min(0,d)+.31*Math.sin(a),61.99-.31*(1-Math.cos(a))-Math.max(0,d-.31*Math.PI/2));
        m.rotation.x=-a;
      });
    }
    step(0);
    return {step,blocked:(a,b,pad)=>rise<2.05&&segmentHitsObstacle(a,b,block,pad)};
  }
  for(const [index,b] of plan.buildings.entries()){
    const shop=id==='R01'&&b.id==='I-B04';
    if(shop)service=serviceHall();
    const [x,z,X,Z]=b.bounds,[ex,ez]=b.entrance,east=['E','W'].includes(b.entrance_side),sign=['N','W'].includes(b.entrance_side)?-1:1;
    const warehouse=rural?[5,6].includes(index):!bay&&(index===1||index===2),h=warehouse?9:5.6;
    const f=b.interiors[0], [cx,cz,cX,cZ]=f.corridor;
    const width=east?cZ-cz:cX-cx;
    const shell=rural?([4,9,10].includes(index)?timber:index===5?containers[0]:[1,6,8].includes(index)?tin:[0,7].includes(index)?brick:concrete):bay?(index?brick:tin):warehouse?tin:index%2?brick:concrete;
    if(warehouse&&!rural){
      const slab=surface(0xa8adb1,photo('floors/concrete_clean_fine_aggregate_v05b04',Math.round((X-x)/6),20),.08);
      ground((x+X)/2,(z+Z)/2,X-x,Z-z,slab,.035);
    }else if(shop){
      const epoxy=surface(0xcad5e2,photo('floors/epoxy_speckled',20,9),.14);epoxy.roughness=.25;
      ground((x+X)/2,(z+Z)/2,X-x,Z-z,epoxy,.035);
    }else if(rural){
      const finish=surface(index===2?0xc4d8d5:0xc1b098,
        photo(index===2?'floors/epoxy_speckled':'floors/concrete_clean',Math.ceil((X-x)/5),Math.ceil((Z-z)/5)));
      ground((x+X)/2,(z+Z)/2,X-x,Z-z,finish,.035);
    }else ground((x+X)/2,(z+Z)/2,X-x,Z-z,concrete,.035);
    part((x+X)/2,h+.16,(z+Z)/2,X-x+.8,.32,Z-z+.8,dark);
    function wall(vertical,at,start,end,material,gaps=[]){
      function segment(lo,hi){
        if(hi-lo<.001)return;
        const mid=(lo+hi)/2;
        edge(vertical?at:mid,vertical?mid:at,vertical?.28:hi-lo,vertical?hi-lo:.28);
        for(let u=lo;u<hi-.001;u+=12){
          const span=Math.min(hi-u,12),m=u+span/2;
          part(vertical?at:m,h/2,vertical?m:at,vertical?.28:span,h,vertical?span:.28,material);
          part(vertical?at:m,.38,vertical?m:at,vertical?.35:span,.76,vertical?span:.35,dark);
        }
      }
      let from=start;
      for(const [c,w] of gaps.sort((a,b)=>a[0]-b[0])){
        segment(from,c-w/2);from=c+w/2;
        const rise=warehouse?4.8:shop&&w>6?4.55:3.24;
        part(vertical?at:c,(rise+h)/2,vertical?c:at,vertical?.32:w,h-rise,vertical?w:.32,dark);
        for(const s of [-1,1])part(vertical?at:c+s*w/2,rise/2,vertical?c+s*w/2:at,.23,rise,.23,hazard);
      }
      segment(from,end);
    }
    for(const k of [x,X])wall(true,k,z,Z,shell,east&&k===ex?[[ez,width]]:[]);
    for(const k of [z,Z]){
      const gaps=!east&&k===ez?[[ex,width]]:[];
      if(shop&&k===Z)gaps.push([222.5,7.4]);
      wall(false,k,x,X,shop?tin:shell,gaps);
    }
    for(const k of east?[cz,cZ]:[cx,cX]){
      const cuts=f.rooms.filter(r=>r.door[east?1:0]===k).map(r=>[r.door[east?0:1],r.door_width]);
      wall(!east,k,east?x:z,east?X:Z,concrete,cuts);
    }
    // The two cross walls stop at the spine so all four doors remain reachable.
    if(east){wall(true,(x+X)/2,z,cz,concrete);wall(true,(x+X)/2,cZ,Z,concrete)}
    else{wall(false,(z+Z)/2,x,cx,concrete);wall(false,(z+Z)/2,cX,X,concrete)}
    const yaw=east?sign*Math.PI/2:sign===1?0:Math.PI;
    label(b.id+'  /  '+b.name,ex+(east?sign*.23:0),warehouse?6.1:4.26,ez+(east?0:sign*.23),warehouse?14:9,yaw);
    lights.push([ex,ez,index%2===0]);
    for(const s of [-1,1]){
      const dx=east?0:s*(width/2+.22),dz=east?s*(width/2+.22):0;
      part(ex+dx,1.67,ez+dz,.41,3.32,.41,index%2?amber:ice);
    }
    for(let t=(east?z:x)+5;t<(east?Z:X)-3;t+=10){
      if(shop&&Math.abs(t-222.5)<9)continue;
      if(Math.abs(t-(east?ez:ex))<width/2+4)continue;
      face(east?ex+sign*.18:t,warehouse?3.01:2.62,east?t:ez+sign*.18,8.22,warehouse?5.93:2.7,warehouse?shutter:glass,yaw);
      part(east?ex+sign*.44:t,warehouse?6.16:4.1,east?t:ez+sign*.44,east?.82:8.52,.15,east?8.52:.82,dark);
    }
    for(const room of f.rooms){
      const [dx,dz]=room.door;
      const toward=east?Math.sign((cz+cZ)/2-dz):Math.sign((cx+cX)/2-dx);
      label(room.name,dx+(east?0:toward*.22),warehouse?5.24:3.62,dz+(east?toward*.22:0),3.38,east?(toward>0?0:Math.PI):toward*Math.PI/2);
      const clinical=rural&&index===2;
      if(clinical)clinicBay(room);
      if(warehouse&&!rural){
        // Leave both the longitudinal picking aisle and the cross aisle open.
        const [left,back,right,front]=room.bounds,mid=(front+back)/2;
        // Keep the cross aisle clear. Stock the inside picking faces according
        // to the receiving department, with a marked service stock point.
        const kitKey='stock-'+room.id,stockX=left+6,stockZ=mid+5;
        const stock=site(kitKey,'Inspect service stock',stockX,stockZ-.95);
        stock.goods=['cells','parts','water','med'][Number(room.id.slice(-1))-1];
        part(stockX,.49,stockZ,3.28,.94,1.16,dark,true);
        part(stockX,.99,stockZ,3.41,.064,1.22,metal);
        part(stockX,.81,stockZ-.59,3.19,.11,.04,hazard);
        for(const side of [-1,1]){
          const mx=stockX+side*.95;
          part(mx,1.38,stockZ+.15,1.32,.75,.084,dark);
          part(mx,1.38,stockZ+.096,1.29,.724,1,stockScreen,false,stockPanel);
          keyboard(mx,1.023,stockZ-.29,Math.PI);
        }
        label('Moonskai Labs   /   '+stock.goods,stockX,.53,stockZ-.62,3.1,Math.PI);
        for(const s of [-1,1]){
          ground((left+right)/2,mid+s*3.42,right-left-.8,.112,hazard,.05);
          for(let u=left+6;u<right-4;u+=12){
            if(s>0)part(u,8.44,mid,.29,.47,front-back,metal);
            if(s>0)part(u,8.17,mid,.49,.075,front-back,dark);
            for(const depth of [9,21]){
              const v=mid+s*depth;
              edge(u,v,8.19,1.56);
              part(u,2.85,v,8.12,5.59,1.42,dark);
              for(const side of [-1,1]){
                for(const dx of [-2.69,0,2.69])for(const level of [0,1]){
                  const angle=side>0?0:Math.PI;
                  if(!level&&depth===9&&dx===0&&s!==side){
                    if(index===1){
                      for(const k of [-.67,.67])panel('server',u+k,.12,v+side*.755,1.33,angle);
                    }else panel('robot',u,.12,v+side*.755,2.41,angle);
                  }else panel('palletRack',u+dx,.052+level*2.84,v+side*.755,2.69,angle);
                }
                for(const level of [.15,2.88,5.7])part(u,level,v+side*.79,8.15,.096,.084,hazard);
                for(const dx of [-4.04,-1.345,1.345,4.04])part(u+dx,2.91,v+side*.78,.088,5.75,.088,metal);
                for(const angle of [-.46,.46])for(const level of [1.48,4.26])
                  part(u+side*4.09,level,v,.06,3.04,.084,metal,false,undefined,angle);
              }
            }
          }
        }
      }
      for(const p of room.props){
        if(shop&&room.name==='Service bay')continue;
        if(clinical&&p.name==='medical cabinet'){
          const [a,b,c,d]=p.bounds,u=(a+c)/2,v=(b+d)/2;
          part(u,1.44,v,c-a,2.8,d-b,metal,true);
          clinicPanel(1,u,d+.015,c-a,0);clinicPanel(3,u,b-.015,c-a,Math.PI);
        }else furnish(p);
      }
      const [l,t,r,bottom]=room.bounds;
      for(let u=l+4;u<r;u+=12)for(let v=t+4;v<bottom;v+=12){
        part(u,h-.16,v,3.6,.22,.65,dark);part(u,h-.31,v,3.34,.06,.54,white);
      }
      const job=jobs[room.id];
      if(job)anchor(room.id,job[0],...room.interaction_anchor,job[1]);
    }
  }
  if(id==='R01')steamDoors(id,{panel,part,metal,dark,label,site});
  if(bay)return buildBay({T,scene,part,own,asset,flags,solids,aims,actors,site,launch,dome,water,ground,glow,surface,metal,dark,white,tube,quad,concrete,hazard,timber,containers,ice,amber,label});
  if(rural){
    aims.county={x:500,z:798,name:'Industrial park'};
    aims.busSouth={x:505,z:766,name:'County shuttle'};
    aims.busTown={x:505,z:401,name:'Town shuttle'};
  }else{
  const steelDeck=surface(0xaeb7bd,finish(45,6,2),.34),warning=surface(0xe5d8bd,finish(35,4,1));
  // The first row has operable end shutters. Its exterior dimensions and stack
  // spacing stay aligned with the adjoining sealed freight.
  const contents=['parts','empty','water','med','intruder','cells','parts','empty','water'];
  for(let i=0;i<9;i++)for(let k=0;k<9;k++){
    const x=151+i*21,z=269+13*k;
    for(let level=0;level<1+(i+k)%3;level++){
      const y=1.6+level*3.2;
      if(i===0&&level===0){
        const key='cargo'+k,kind=contents[k],skin=containers[k%4];
        const hold=(flags.cargo??={})[key]??={hp:kind==='intruder'?2:0};
        for(const s of [-1,1])part(x,y,z+s*2.31,12,3.2,.14,skin,true);
        part(x+5.92,y,z,.16,3.2,4.68,skin,true);
        part(x,.065,z,12,.13,4.62,steelDeck);
        part(x,3.13,z,12,.14,4.62,skin);
        part(x-6,3,z,.14,.29,4.66,warning);
        const lid=new T.Mesh(own(new T.BoxGeometry(.12,1,4.54)),surface(0xf1f1f1,finish(51),.35));
        scene.add(lid);
        const block={minX:x-6.04,maxX:x-5.9,minZ:z-2.29,maxZ:z+2.29};
        solids.push(block);
        const button=site(key,'Open freight '+(k+1),x-6.52,z);
        controls.mount('motor',x-6.09,1.42,z+1.82,.59,-Math.PI/2,()=>hold.open);
        hold.next=0;
        let height=hold.open?2.72:0;
        let guard,goods;
        if(kind==='intruder'){
          guard=actor(3,hold.x??x,hold.z??z);guard.userData.outdoor=true;
          threats.push({enemy:guard,e:hold});
        }else if(kind!=='empty'){
          goods=new T.Mesh(own(new T.BoxGeometry(1.47,1.12,1.34)),timber);
          goods.position.set(x-3,.7,z);scene.add(goods);
          part(x-3,.2,z,1.62,.16,1.44,metal,true);
        }
        const refresh=dt=>{
          height=Math.min(2.72,height+(hold.open?dt*2.1:0));
          lid.position.set(x-5.99,1.52+height/2,z);lid.scale.y=2.91-height;
          block.maxZ=height<2.12?z+2.29:z-2.27;
          if(goods)goods.visible=!hold.taken;
          button.ready=height>=2.12;
          if(guard){guard.userData.exiting=height<2.12;guard.visible=height>=2.12&&(hold.hp>0||guard.userData.fall>0)}
          button.name=!hold.open?'Open freight '+(k+1):hold.taken?'Freight cleared':'Inspect freight '+(k+1);
        };
        refresh(0);holds.push(refresh);button.freight={hold,kind};
        continue;
      }
      part(x,y,z,12,3.2,4.75,containers[(i*7+k+level)%4],level===0);
      for(const dy of [-1.49,1.49])part(x,y+dy,z,12.08,.15,4.81,dark);
      for(const dx of [-5.9,5.9])part(x+dx,y,z,.22,3.2,4.84,dark);
    }
  }
  for(let i=0;i<10;i++){
    const z=267+i*12;
    for(const x of [34,79]){
      part(x,2.1,z,18,3.21,4,tin,true);part(x,.66,z,17,.44,3.9,dark);
      for(const s of [-1,1])part(x+s*6,.55,z,1.96,1.1,4.11,black);
    }
  }
  for(const z of [80,240,400]){
    for(const dz of [-13,13]){
      for(const x of [453,476])box(x,z+dz,1.1,1.1,24,hazard);
      part(479,23,z+dz,60,1.69,1.45,hazard);
      if(z!==240)for(const x of [484,496])part(x,18.3,z+dz,.14,8,.14,dark);
    }
    if(z===240&&typeof dockFleet==='function'){
      controls.mount('motor',453.57,1.48,227,.73,Math.PI/2,()=>flags.yard?.crane?.out);
      label('Pier 02  /  Gantry',453.62,2.45,227,2.89,Math.PI/2);
      continue;
    }
    part(490,14.24,z,13,.87,27,black);
    part(490,13.78,z,13,.16,27,hazard);
  }
  for(const g of plan.gateways){
    const [x,z]=g.trigger;
    const yaw=g.id==='G01'?Math.PI:g.id==='G02'?Math.PI/2:g.id==='G04'?-Math.PI/2:0;
    const h=g.id==='G04'?5.4:3.6,sn=Math.sin(yaw),cs=Math.cos(yaw);
    label(g.name,x+sn*.25,h,z+cs*.25,9,yaw);
    part(x,h,z,Math.abs(cs)*10+.3,1.54,Math.abs(sn)*10+.3,dark);
    for(const side of [-4.84,4.84]){
      part(x+side*cs,h/2,z+side*sn,.21,h,.21,metal);
      part(x+side*cs,h-.9,z+side*sn,.31,.21,.31,amber);
    }
    site(g.id,g.name,x+1.2*Math.sin(yaw),z+1.2*Math.cos(yaw));
  }
  anchor('A02','Inspect container seal',182,275);
  anchor('A03','Check trailer log',57,302);
  anchor('P02','Check in with pilot',510,240,0);
  }
  // One shared decal for the entire yard, independent of the number of lamps.
  const bake=document.createElement('canvas');bake.width=bake.height=1536;
  const ctx=bake.getContext('2d');ctx.scale(rural?1.536:3.2,rural?1.92:3.2);
  ctx.shadowColor='rgba(5,11,24,.72)';ctx.shadowBlur=6;
  ctx.fillStyle='rgba(6,12,26,.68)';
  for(const a of solids){
    const w=a.maxX-a.minX,d=a.maxZ-a.minZ;
    if(w>300||d>300)continue;
    const cast=w>8&&d>3?3.6:.55;
    ctx.fillRect(a.minX-cast,a.minZ,w+cast,d+cast*.36);
  }
  ctx.shadowBlur=0;ctx.shadowColor='transparent';
  for(const [x,z,cool] of lights){
    const tint=cool?'113,213,255':'255,173,72';
    const g=ctx.createRadialGradient(x,z,0,x,z,9);
    g.addColorStop(0,'rgba('+tint+',.54)');g.addColorStop(.48,'rgba('+tint+',.17)');
    g.addColorStop(1,'rgba('+tint+',0)');ctx.fillStyle=g;ctx.fillRect(x-9,z-9,18,18);
  }
  const lightmap=own(new T.CanvasTexture(bake));lightmap.colorSpace=T.SRGBColorSpace;
  const overlay=glow(0xffffff,lightmap);overlay.transparent=true;overlay.depthWrite=false;overlay.fog=false;
  part(rural?500:240,.057,rural?400:240,rural?1000:480,rural?800:480,1,overlay,false,quad,-Math.PI/2);
  // Index solids once instead of testing every prop on every walking substep.
  const cells=new Map();
  function visit(lo,hi,fn){
    for(let x=Math.floor(lo.x/12);x<=Math.floor(hi.x/12);x++)
      for(let z=Math.floor(lo.z/12);z<=Math.floor(hi.z/12);z++)if(fn(x*256+z))return true;
    return false;
  }
  for(const o of solids)visit({x:o.minX,z:o.minZ},{x:o.maxX,z:o.maxZ},key=>{
    if(!cells.has(key))cells.set(key,[]);cells.get(key).push(o);
  });
  function clear(a,b,pad){
    if(service?.blocked(a,b,pad))return false;
    return !visit({x:Math.min(a.x,b.x)-pad,z:Math.min(a.z,b.z)-pad},
      {x:Math.max(a.x,b.x)+pad,z:Math.max(a.z,b.z)+pad},
      k=>cells.get(k)?.some(o=>segmentHitsObstacle(a,b,o,pad)));
  }
  const moving=[dt=>{
    service?.step(dt);for(const step of holds)step(dt);
    overlay.opacity=1-.47*(scene.userData.daylight??1);
    if(rural){
      clinicLight.color.setHex(flags.clinicPower?0x56ffd4:0xff8151);
      fridgeFinish.color.setHex(flags.clinicPower?0xffffff:0x736963);
    }
    else {
    water.map.offset.x+=dt*.008;
    harborTime+=dt;
    launch.position.y=-.67+.075*Math.sin(harborTime*1.47);
    launch.rotation.z=.016*Math.cos(harborTime);
    launch.rotation.y=-Math.PI/2+.6*Math.atan2(city.walkPos.z-240,548-city.walkPos.x);
    }
    dome.position.set(city.walkPos.x,1.7,city.walkPos.z);
    for(const [key,m] of Object.entries(actors)){
      m.visible=city.walkPos.distanceTo(m.position)<72;
      if(key==='I-B03-L0-R2'&&flags.crewSafe)m.visible=false;
    }
  }];
  const fleet=id==='R01'&&typeof dockFleet==='function'?
    dockFleet({T,scene,own,asset,surface,metal,dark,hazard,flags,site,baseClear:clear}):null;
  if(fleet)moving.push(fleet.draw);
  return {moving,clear:fleet?.clear||clear,aims,threats,fleet};
}
