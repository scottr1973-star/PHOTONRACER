// The ray and luminous volume share one endpoint, including near walls.
function photonReach(origin,dir,actors,clear,limit=91){
  const end=origin.clone();
  let target=null;
  for(const a of actors){
    if(a.kind!=='robot'||a.mesh?.visible===false)continue;
    const x=a.pos.x-origin.x,z=a.pos.z-origin.z,t=x*dir.x+z*dir.z;
    const chord=(a.radius+.065)**2-(x*dir.z-z*dir.x)**2;
    if(t<0||chord<0)continue;
    const front=Math.max(0,t-Math.sqrt(chord));
    if(front<limit){limit=front;target=a}
  }
  const at=d=>end.copy(origin).addScaledVector(dir,d);
  let hit=!!target;
  if(!clear(origin,at(limit),.065)){
    let lo=0;hit=true;target=null;
    for(let i=0;i<12;i++){
      const mid=(lo+limit)/2;
      if(clear(origin,at(mid),.065))lo=mid;else limit=mid;
    }
    limit=lo;
  }
  return {end:at(limit),distance:limit,target,hit};
}
function createPhotonBeam(T,scene){
  const root=new T.Group(),strand=new T.Group(),flare=new T.Group();
  root.add(strand,flare);root.visible=false;scene.add(root);
  const tube=new T.CylinderGeometry(1,1,1,12,1,true).rotateX(Math.PI/2);
  const orb=new T.SphereGeometry(1,10,7);
  for(const [r,color,opacity] of [[.047,0xe3ffff,1],[.099,0x00eeff,.74],[.16,0x00caff,.28],[.27,0x009aff,.1]]){
    const mat=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
    const core=new T.Mesh(tube,mat);core.scale.set(r,r,1);strand.add(core);
    const glow=new T.Mesh(orb,mat);glow.scale.setScalar(r*2.2);flare.add(glow);
    const emitter=glow.clone();emitter.scale.multiplyScalar(.72);root.add(emitter);
  }
  const start=new T.Vector3();
  return {stop(){root.visible=false},fire(ship,actors,clear,now){
    const trace=photonReach(ship.pos,ship.dir,actors,clear);
    const nose=Math.min(1.85,trace.distance);
    start.copy(ship.pos).addScaledVector(ship.dir,nose);start.y=1;
    root.position.copy(start);root.visible=true;trace.end.y=1;
    const length=trace.distance-nose;
    if(length>.001)root.lookAt(trace.end);
    const pulse=1+.082*Math.sin(now*.055);
    strand.scale.set(pulse,pulse,length);strand.position.z=length/2;
    flare.visible=trace.hit;flare.position.z=length;flare.scale.setScalar(pulse);
    if(trace.target)trace.target.wait=Math.max(4,trace.target.wait||0);
    return trace.target;
  }};
}

// One local coordinate system for the pickup, camera and skinned hand.
// Grip at the origin, bore along -Z. Bake opaque trim into vertex colours.
function photonColor(style){
  return style==='violet'?0xb576ff:style==='amber'?0xffab35:0x22efff;
}
function photonProjector(T,own=o=>o,first=false,carbine=false){
  const root=new T.Group(),slide=new T.Group(),tip=new T.Group();
  root.name='Photon / P3 emitter';root.add(slide,tip);
  if(carbine)root.name='Intruder / induction carbine';
  tip.position.set(0,.07,carbine?-.557:-.434);
  const dark=0x111922,alloy=0x8698a6,white=0xb4c1ca,grip=0x252e37,trim=0x344856;
  const opaque=new T.MeshStandardMaterial({vertexColors:true,metalness:.52,roughness:.33,envMapIntensity:1.08});
  const luminous=new T.MeshBasicMaterial({color:photonColor(),toneMapped:false});
  const steel=own(opaque),lit=own(luminous);
  // A single opaque draw can carry different finishes on the grip, anodised
  // shell and machined rings. Grain stays in object space during recoil.
  steel.onBeforeCompile=shader=>{
    const vary='varying vec2 finish; varying vec3 localPoint;\n';
    shader.vertexShader=vary+'attribute vec2 surface;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfinish=surface;localPoint=position;');
    shader.fragmentShader=vary+shader.fragmentShader
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=finish.y;')
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float grain=fract(52.982*fract(dot(floor(localPoint*640.),vec3(.0671,.00583,.0312))))-.5;
        float nearDetail=1.-smoothstep(.001,.004,length(fwidth(localPoint)));
        roughnessFactor=finish.x+grain*.18*nearDetail;
        diffuseColor.rgb*=1.+grain*.19*nearDetail;`);
  };
  function batch(parent,material,build){
    const pos=[],norm=[],colors=[],surface=[],v=new T.Vector3(),c=new T.Color();
    function add(g,col,x,y,z,rx=0,ry=0,rz=0){
      g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z));
      const {position:p,normal:n}=g.attributes;c.setHex(col);
      for(let i=0;i<(g.index?.count??p.count);i++){
        const j=g.index?g.index.getX(i):i;
        v.fromBufferAttribute(p,j);pos.push(v.x,v.y,v.z);
        v.fromBufferAttribute(n,j);norm.push(v.x,v.y,v.z);
        const shade=.81+.19*v.y;
        colors.push(c.r*shade,c.g*shade,c.b*shade);
        if(material===steel){
          if(col===grip)surface.push(.78,.04);
          else if(col===alloy)surface.push(.24,.76);
          else if(col===white)surface.push(.36,.25);
          else surface.push(.45,.49);
        }
      }
      g.dispose();
    }
    function block(col,x,y,z,w,h,d,rx=0,rz=0){
      const k=Math.min(w*.18,h*.18,.012),a=w/2,b=h/2;
      const sh=new T.Shape();
      sh.moveTo(-a+k,-b);for(const [u,v] of [[a-k,-b],[a,-b+k],[a,b-k],[a-k,b],[-a+k,b],[-a,b-k],[-a,-b+k]])sh.lineTo(u,v);
      sh.closePath();
      const lip=material===steel&&k>.003?Math.min(.0018,d*.16,k*.35):0;
      add(new T.ExtrudeGeometry(sh,{depth:d-2*lip,bevelEnabled:!!lip,bevelSegments:1,bevelThickness:lip,bevelSize:lip})
        .translate(0,0,lip-d/2),col,x,y,z,rx,0,rz);
    }
    const drum=(col,z,r,h,x=0,y=.07)=>add(new T.CylinderGeometry(r,r,h,16),col,x,y,z,Math.PI/2);
    build(block,drum,add);
    const g=own(new T.BufferGeometry());
    if(surface.length)g.setAttribute('surface',new T.Float32BufferAttribute(surface,2));
    for(const [k,data] of [['position',pos],['normal',norm],['color',colors]])g.setAttribute(k,new T.Float32BufferAttribute(data,3));
    const m=new T.Mesh(g,material);m.raycast=()=>{};parent.add(m);
  }
  batch(root,steel,(box,ring,add)=>{
    box(grip,0,-.035,.006,.065,.184,.072,-.23);
    box(dark,0,-.117,.026,.079,.034,.086,-.23);
    box(dark,0,.047,-.082,.119,.109,.365);
    box(alloy,0,.015,-.096,.129,.023,.28);
    box(trim,0,-.014,-.207,.086,.054,.145);
    box(alloy,0,-.022,-.063,.013,.052,.014,-.18);
    for(let i=0;i<5;i++)box(trim,0,-.018-i*.018,.002+i*.004,.07,.006,.079,-.23);
    box(grip,0,-.053,-.094,.027,.018,.125);
    box(grip,0,-.024,-.149,.027,.08,.018,-.16);
    ring(dark,-.311,.062,.201);
    for(let i=0;i<5;i++)ring(i===4?alloy:trim,-.27-.021*i,.079,.011);
    ring(grip,-.388,.088,.066);ring(white,-.419,.078,.014);ring(dark,-.428,.059,.01);
    for(const s of [-1,1]){
      box(alloy,s*.065,.068,-.014,.009,.088,.149);
      box(trim,s*.073,.068,-.015,.011,.079,.139);
      box(0xe18b36,s*.081,.081,-.068,.006,.049,.014);
      box(dark,s*.08,.038,-.175,.008,.019,.151);
      for(let i=0;i<6;i++)box(alloy,s*.084,.039,-.119-i*.021,.005,.016,.009,-.32);
      for(const z of [-.242,-.112,.038]){
        add(new T.CylinderGeometry(.008,.008,.006,12),alloy,s*.081,.099,z,0,0,Math.PI/2);
        add(new T.CylinderGeometry(.004,.004,.007,6),dark,s*.081,.099,z,0,0,Math.PI/2);
      }
      box(white,s*.065,.069,-.181,.026,.102,.181);
      box(trim,s*.077,.066,-.179,.012,.051,.127);
      box(dark,s*.073,.07,-.316,.029,.042,.142);
      box(grip,s*.039,.148,.04,.019,.042,.036);
      for(let i=0;i<5;i++)box(dark,s*.08,.067,-.04+i*.017,.01,.059,.009,-.3);
    }
    box(dark,0,.137,.036,.089,.022,.059);
    box(alloy,0,.141,-.279,.011,.025,.033);
    if(carbine){
      // Skeleton stock, insulated cheek rest and vented emitter shroud.
      box(trim,0,.067,.193,.062,.043,.178);
      box(dark,0,.036,.198,.037,.025,.211,.29);
      box(grip,0,.092,.221,.074,.037,.109);
      box(grip,0,.035,.302,.084,.154,.032,-.09);
      for(let i=0;i<6;i++)box(trim,0,-.016+i*.02,.321,.072,.006,.006);
      ring(dark,-.473,.043,.112);
      ring(alloy,-.466,.052,.014);
      ring(trim,-.522,.057,.053);
      ring(dark,-.551,.048,.01);
      box(dark,0,-.052,-.201,.052,.103,.057,.18);
      for(let i=0;i<5;i++)box(trim,0,-.034-i*.016,-.202-i*.003,.06,.008,.062);
      for(const s of [-1,1]){
        box(trim,s*.042,.154,-.067,.012,.065,.049);
        for(let i=0;i<4;i++)box(grip,s*.049,.069,-.491-i*.012,.012,.036,.006);
      }
      box(dark,0,.187,-.067,.09,.013,.049);
    }
    if(first){
      box(grip,.003,-.045,.017,.12,.125,.126,-.23);
      for(let i=0;i<4;i++)box(dark,-.026,-.006-i*.027,-.039,.088,.026,.042,-.1);
      box(grip,-.054,-.022,.023,.045,.054,.11,-.33);
      add(new T.CylinderGeometry(.063,.092,.39,12),0x26313a,.048,-.153,.181,-2.13,0,.22);
      box(dark,.018,-.095,.09,.146,.12,.084,.48);
    }
  });
  batch(slide,steel,(box,ring)=>{
    box(trim,0,.103,-.074,.132,.052,.303);
    box(white,0,.122,-.147,.095,.025,.154);
    box(alloy,0,.075,.089,.117,.094,.028);
    box(trim,0,.075,.103,.107,.084,.009);
    box(dark,0,.082,.109,.078,.052,.006);
    ring(alloy,.114,.024,.005,0,.078);
    ring(dark,.118,.019,.005,0,.078);
    for(const s of [-1,1]){
      for(const y of [.046,.104]){
        ring(alloy,.11,.005,.005,s*.043,y);
        ring(dark,.113,.0026,.002,s*.043,y);
      }
      box(0xe18b36,s*.033,.078,.114,.006,.027,.004);
      box(alloy,s*.055,.13,-.116,.009,.006,.205);
    }
    for(let i=0;i<3;i++)box(dark,0,.041+i*.007,.109,.062,.004,.004);
    for(let i=0;i<5;i++)box(dark,0,.13,-.05+i*.019,.088,.011,.012);
  });
  batch(slide,lit,(box,ring)=>{
    ring(white,.121,.012,.002,0,.078);
    for(let i=-2;i<=2;i++)box(white,i*.01,.102,.114,.007,.004,.003);
  });
  batch(root,lit,(box,ring)=>{
    if(carbine){
      ring(white,-.556,.031,.002);
      ring(white,-.482,.044,.006);
      box(white,0,.16,-.09,.005,.005,.006);
    }
    ring(white,-.432,.041,.005);
    for(const s of [-1,1]){
      box(white,s*.084,.069,-.18,.004,.012,.109);
      box(white,s*.039,.15,.059,.009,.014,.004);
      box(white,s*.088,.072,-.318,.005,.009,.107);
    }
    box(white,0,.133,-.147,.009,.005,.126);
  });
  const hot=new T.Color(0xffffff);
  function installShell({g,mat}){
    // Keep the grip, bore and recoil frame in the original coordinate system.
    const casing=new T.Mesh(g,mat);
    casing.name='Aster 9 / baked housing';
    for(const child of root.children)if(child.isMesh)child.visible=false;
    slide.visible=false;
    root.add(casing);
    const aperture=new T.Mesh(own(new T.CircleGeometry(.027,20)),lit);
    aperture.rotation.y=Math.PI;aperture.position.copy(tip.position);
    root.add(aperture);
  }
  return {root,tip,slide,installShell,update(style,kick=0){
    slide.position.z=.043*kick;
    lit.color.setHex(photonColor(style)).lerp(hot,kick*.71);
  }};
}
