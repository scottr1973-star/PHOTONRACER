// Moonskai / factory rendering. Geometry stays in the factory layer.
// A low resolution, unlit proxy scene supplies the floor with moving reflections.
// Each clamped jig defines its own contact locations in metres from the wrist datum.
function fabricationPath(cell,time,tip){
  const {c,targets,period,seam}=cell;
  const u=time/period,step=Math.floor(u),f=u-step;
  const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
  // Reverse the order on alternate passes so the wrist never flies across a row.
  const last=targets.length-1,index=i=>last-Math.abs((i%(2*last))-last);
  const from=targets[index(step)],to=targets[index(step+1)];
  const progress=seam?ease((f-.19)/.58):ease((f-.64)/.34);
  const seat=ease((f-.02)/.17)-ease((f-(seam?.78:.42))/.18);
  tip.set(c.x+from+(to-from)*progress,c.y+.29*(1-seat),c.z);
}
function assemblyCycle(T,root,cells,batches){
  const moving=new T.Group(), transform=new T.Matrix4(), tmp=new T.Matrix4();
  root.add(moving);
  for(const [geo,materials] of batches)for(const [mat,list] of materials){
    const mesh=new T.InstancedMesh(geo,mat,list.length);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    list.forEach((base,i)=>{
      mesh.setMatrixAt(i,base);
      base.motion.push({mesh,i,base});
      delete base.motion;
    });
    mesh.computeBoundingSphere();mesh.boundingSphere.radius+=2;
    moving.add(mesh);
  }
  function pose(parts,angle,p,q){
    const co=Math.cos(angle),si=Math.sin(angle);
    transform.makeRotationZ(angle).setPosition(q.x-p.x*co+p.y*si,q.y-p.x*si-p.y*co,0);
    for(const {mesh,i,base} of parts){
      mesh.setMatrixAt(i,tmp.multiplyMatrices(transform,base));
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  let previous=null,elapsed=0;
  for(const [i,{a,b,c,lower,upper,tool}] of cells.entries()){
    const l=a.distanceTo(b),r=b.distanceTo(c),joint=b.clone(),tip=c.clone();
    const start=Math.atan2(b.y-a.y,b.x-a.x),end=Math.atan2(c.y-b.y,c.x-b.x);
    cells[i].tip=tip;
    cells[i].step=time=>{
      fabricationPath(cells[i],time+i*.39,tip);
      const dx=tip.x-a.x,dy=tip.y-a.y,d=Math.hypot(dx,dy);
      const angle=Math.atan2(dy,dx)+Math.acos(Math.max(-1,Math.min(1,(d*d+l*l-r*r)/(2*d*l))));
      joint.set(a.x+l*Math.cos(angle),a.y+l*Math.sin(angle),a.z);
      pose(lower,angle-start,a,a);
      pose(upper,Math.atan2(tip.y-joint.y,tip.x-joint.x)-end,b,joint);
      pose(tool,0,c,tip);

    };
  }
  root.userData.cycleFactory=(eye,time,power)=>{
    if(power&&previous!=null)elapsed+=Math.max(0,Math.min(.12,time-previous));
    previous=time;
    root.userData.weld=null;
    let active=false;
    for(const cell of cells)if(eye.distanceToSquared(cell.a)<65*65){
      active=true;
      if(cell.last!==elapsed){cell.step(elapsed);cell.last=elapsed;}
      if(power&&cell.weld&&cell.tip.y<=cell.c.y+.001&&eye.distanceToSquared(cell.tip)<48**2)
        root.userData.weld=cell.tip;
    }
    moving.visible=active;
  };
}
// Blender supplies a single packed primitive, baked linear vertex color and
// metre-scale Y-up positions. The same accessor reader serves the character rigs.
function foundryPropGeometry(T,buffer){
  const {doc,data}=rosterData(buffer);
  const {attributes:a,indices,extensions}=doc.meshes[0].primitives[0];
  if(extensions?.KHR_draco_mesh_compression||a.COLOR_0==null||doc.meshes.length!==1)
    throw Error('Expected uncompressed single-mesh factory prop');
  const g=new T.BufferGeometry();
  for(const [name,k,n] of [['position','POSITION',3],['normal','NORMAL',3],['color','COLOR_0',4]]){
    const attr=doc.accessors[a[k]];
    if(attr.type!=='VEC'+n||attr.count!==doc.accessors[a.POSITION].count)throw Error('Factory attribute mismatch');
    g.setAttribute(name,new T.BufferAttribute(data(a[k]),n,!!attr.normalized));
  }
  g.setIndex(new T.BufferAttribute(data(indices),1));
  g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}
function createFoundry(T,root,renderer,scene){
  const V=T.Vector3, matrix=new T.Matrix4(), eye=new V(), forward=new V();
  const proxies=new T.Scene(), glass=new T.Group(), batches=[], halos=[], tracks=[];
  proxies.background=new T.Color(0x121d2a);
  glass.scale.y=-1;glass.position.y=-.07;proxies.add(glass);
  const lean=matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency<=4;
  const props=[],propAssets=new Map();
  function serviceChest(x,z,paint,yaw=0){
    const proxy=new T.Mesh(new T.BoxGeometry(.82,1.04,1.5),paint);
    proxy.position.set(x,.61,z);root.add(proxy);
    proxy.rotation.y=yaw;
    props.push({proxy,yaw,range:lean?12:24});
  }
  function compressor(x,z,paint){
    const proxy=new T.Mesh(new T.CylinderGeometry(.38,.38,2.27,12),paint);
    proxy.position.set(x,.65,z);proxy.rotation.x=Math.PI/2;root.add(proxy);
    props.push({proxy,range:lean?14:22,stem:'workshop-air',yaw:Math.PI/2});
  }
  function loadProp(stem){
    if(!propAssets.has(stem))propAssets.set(stem,fetch('images/06_props/'+stem+'.glb').then(r=>{
      if(!r.ok)throw Error(r.status);
      return r.arrayBuffer();
    }).then(buffer=>({
      g:foundryPropGeometry(T,buffer),
      mat:new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.32,envMapIntensity:.64})
    })));
    return propAssets.get(stem);
  }
  function updateProps(){
    for(const p of props){
      const d=eye.distanceToSquared((p.parent||p.proxy).position);
      const range=p.range+(p.mesh?.visible?2:0);
      if(!p.requested&&d<(range+5)**2){
        p.requested=true;
        const stem=p.stem||'field-kit';
        loadProp(stem).then(({g,mat})=>{
          const mesh=p.mesh=new T.Mesh(g,mat);
          mesh.name=p.stem||'Q1 / Field kit';mesh.visible=false;
          if(p.parent){p.parent.add(mesh);return}
          mesh.rotation.y=p.yaw||0;
          mesh.position.copy(p.proxy.position);mesh.position.y=-g.boundingBox.min.y;
          root.add(mesh);
        }).catch(e=>console.warn('Using factory proxy',p.stem,e));
      }
      if(p.mesh)p.mesh.visible=d<range*range;
      p.proxy.visible=!p.mesh?.visible&&d<85*85;
      if(p.glazing)p.glazing.visible=!!p.mesh?.visible;
    }
  }
  const target=new T.WebGLRenderTarget(lean?256:448,lean?144:252,{stencilBuffer:false});
  const grid={value:1}, field={value:null};
  const unit=new T.BoxGeometry(),plane=new T.PlaneGeometry();
  const silhouette=new T.MeshBasicMaterial({color:0xffffff});
  const fixtures=[], panels=[];
  let playerRig,mirrorRig;
  let chamfer,shadow,original,guard,guardEcho,officer,portrait,bodyView,patrol,arc,arcMat;
  let guardLoaded=false;
  function atlas(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    return tex;
  }
  function polish(mat){
    const old=mat.onBeforeCompile;
    mat.onBeforeCompile=shader=>{
      old(shader);
      Object.assign(shader.uniforms,{mgeMirror:{value:target.texture},mgeField:field,mgePower:grid});
      shader.vertexShader='varying vec4 mgeClip;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nmgeClip=gl_Position;');
      shader.fragmentShader='varying vec4 mgeClip;uniform sampler2D mgeField,mgeMirror;uniform float mgePower;\n'+shader.fragmentShader.replace(
        'outgoingLight+=factoryLightColor*factoryReflection;',`
        vec3 footprint=texture2D(mgeField,vFactoryFloorWorld.xz/240.+.5).rgb;
        vec2 coords=.5+.5*mgeClip.xy/mgeClip.w;
        vec2 ripple=vec2(normal.x,normal.y)*.018;
        vec2 screen=coords+ripple;
        float spread=.005+factoryRough*.008;
        vec3 mirror=texture2D(mgeMirror,screen).rgb*.4
          +texture2D(mgeMirror,screen+vec2(spread*.55,spread)).rgb*.3
          +texture2D(mgeMirror,screen-vec2(spread*.55,spread)).rgb*.3;
        float fresnel=pow(1.-clamp(factoryReflectRay.y,0.,1.),3.);
        float edge=min(min(screen.x,screen.y),min(1.-screen.x,1.-screen.y));
        float shine=(.035+.21*fresnel)*(1.-.7*factoryRough)*smoothstep(0.,.05,edge);
        outgoingLight*=vec3(.45,.5,.55)*(.19+footprint*1.53);
        outgoingLight+=footprint*vec3(.038,.05,.061);
        outgoingLight=mix(outgoingLight,mirror*(.58+.42*mgePower),shine);
        outgoingLight+=factoryLightColor*factoryReflection*mgePower*.42;
        // Broken daylight through the Q1 roof monitors and their steel mullions.
        vec2 bay=vFactoryFloorWorld.xz+vec2(60.);
        if(abs(bay.y)<11. && abs(bay.x)<48.){
          float lane=abs(bay.y);
          float u=bay.x+.31*bay.y;
          float cross=abs(mod(u+6.,12.)-6.);
          float frame=abs(mod(u+1.5,3.)-1.5);
          float pool=(1.-smoothstep(2.35,4.1,abs(bay.y-1.9)))
            *(1.-smoothstep(4.4,5.9,cross))*(.51+.49*smoothstep(.03,.32,frame));
          pool*=.48+.52*smoothstep(.02,.27,abs(mod(bay.y+.5,1.8)-.9));
          outgoingLight*=vec3(1.16,1.08,.98)+pool*vec3(1.15,.98,.73);
          // Saw cuts in the concrete, with a narrow worn lip. Fade the
          // subpixel joints before they can shimmer at grazing angles.
          vec2 joint=abs(mod(bay+3.,6.)-3.);
          float seam=min(joint.x,joint.y);
          float nearCut=1.-smoothstep(6.,17.,length(vViewPosition));
          float groove=1.-smoothstep(.008,.023,seam);
          float lip=1.-smoothstep(.018,.048,abs(seam-.035));
          outgoingLight*=1.+nearCut*(.12*lip-.54*groove);
          outgoingLight*=1.-.31*smoothstep(7.,10.5,lane);
          float paint=1.-smoothstep(.052,.082,abs(lane-6.83));
          float stripe=step(.5,fract((bay.x+lane)*1.38))*(1.-smoothstep(.12,.15,abs(lane-7.11)));
          float wear=clamp(.68+.7*(1.-factoryRough),.55,.91);
          outgoingLight=mix(outgoingLight,vec3(.58,.34,.045)*(.48+footprint.g),max(paint,stripe)*wear);
        }
        `);
    };
    mat.customProgramCacheKey=()=> 'mge-floor-r03';
  }

  // Repeated steel framing, monitor graphics and backlit clerestory tiles.
  function construct(api){
    const {sectors,batch,boxGeo,pipeX,pipeZ,cylinder,obstacle,sign,markGeo,industrialChamfer,
      arsGroundShade,beam,arsFrame,arsWorn,arsYellow,s5Flange,s5Dark,s5DuctMetal,
      s5Bright,s5Span,s5StationSpec,arsGrain,tread,stainless,story}=api;
    const box=(mat,x,y,z,w,h,d)=>batch(boxGeo,mat,x,y,z,w,h,d);
    const inox=new T.MeshStandardMaterial({color:0xecf5ff,metalness:.81,roughness:.26,map:stainless,
      normalMap:arsGrain,normalScale:new T.Vector2(.16,.16),envMap:root.userData.s5ReflectionTarget.texture,envMapIntensity:1.55});
    const plate=tread.clone();
    plate.color.setScalar(2.4);plate.envMap=inox.envMap;plate.envMapIntensity=1.6;
    for(const tex of [plate.map,plate.normalMap,plate.roughnessMap,stainless]){
      tex.anisotropy=Math.max(1,Math.min(
      new URLSearchParams(location.search).get('mgefilter')==='16'?16:8,
      renderer.capabilities.getMaxAnisotropy()
    ));
    }
    // Convert the unit plane to physical UVs for each panel dimension.
    // All plates continue to share the same three maps and shader.
    const sheets=new Map();
    function treadSheet(x,y,z,w,h,angle,flat=false){
      const key=[w,h,flat].join('/');
      if(!sheets.has(key)){
        const g=(flat?markGeo:plane).clone(),uv=g.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/2.6,uv.getY(i)*h/.585);
        sheets.set(key,g);
      }
      batch(sheets.get(key),plate,x,y,z,w,flat?1:h,flat?h:1,angle);
    }
    chamfer=industrialChamfer;
    scene.fog=new T.FogExp2(0x376079,.0125);
    scene.background=new T.Color(0x376079);
    const steel=new T.MeshStandardMaterial({color:0x73889a,metalness:.66,roughness:.38,map:arsWorn.map});
    const ochre=new T.MeshStandardMaterial({color:0xffe9be,metalness:.38,roughness:.38,map:arsYellow.map});
    const wear=new T.TextureLoader().load('images/01_materials/v10_pbr/brushed_titanium/brushed_titanium_roughness.png');
    wear.wrapS=wear.wrapT=T.RepeatWrapping;
    // One repeatable mask of flaked enamel. Small satellites break up each
    // patch and a second channel exposes the steel inside the primer.
    const chips=atlas(512,512,(c,w,h)=>{
      let seed=8417;
      const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      c.fillStyle='#000';c.fillRect(0,0,w,h);
      for(let k=0;k<570;k++){
        const x=rng()*w,y=rng()*h,r=1+Math.pow(rng(),3)*5;
        c.save();c.translate(x,y);c.rotate(rng()*Math.PI);
        for(let j=0;j<10;j++){
          const u=(rng()-.5)*r*3,v=(rng()-.5)*r*1.7,s=(.12+rng()*.55)*r;
          c.fillStyle='#f00';c.fillRect(u,v,s*1.82,s*1.38);
          c.fillStyle=rng()>.45?'#ff0':'#ff7e00';c.fillRect(u+.45,v+.4,s*1.37,s*.91);
        }
        c.restore();
      }
    });
    chips.colorSpace=T.NoColorSpace;chips.wrapS=chips.wrapT=T.RepeatWrapping;
    for(const mat of [steel,ochre,arsFrame,arsWorn,s5DuctMetal,s5Bright,arsYellow,s5Flange]){
      mat.onBeforeCompile=shader=>{
        shader.uniforms.wearField={value:wear};
        const painted=mat===ochre||mat===arsYellow;
        if(painted)shader.uniforms.paintMask={value:chips};
        shader.vertexShader='varying vec3 plantPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          #include <project_vertex>
          #ifdef USE_INSTANCING
            plantPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
          #else
            plantPos=(modelMatrix*vec4(transformed,1.)).xyz;
          #endif
        `);
        shader.fragmentShader='varying vec3 plantPos;uniform sampler2D wearField,paintMask;\n'+shader.fragmentShader
          .replace('#include <roughnessmap_fragment>',`
            #include <roughnessmap_fragment>
            vec2 brushed=vec2(plantPos.x+plantPos.z*.73,plantPos.y+plantPos.z*.19);
            float wearValue=texture2D(wearField,brushed*.66).r;
            roughnessFactor=clamp(roughnessFactor+.43*(wearValue-.4),.16,.83);
            diffuseColor.rgb*=.76+.53*wearValue;
            ${painted?`
              // Pigment wears through first along exposed edges and corners.
              vec2 rim=min(vMapUv,1.-vMapUv);
              float lip=1.-smoothstep(.004,.085,min(rim.x,rim.y));
              vec2 grain=vec2(plantPos.x+.81*plantPos.z,plantPos.y-.49*plantPos.z);
              vec2 flakes=texture2D(paintMask,grain*.8).rg;
              vec2 flecks=texture2D(paintMask,grain.yx*1.77).rg;
              vec2 loss=max(flakes*(.62+lip*.38),flecks*lip);
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.066,.052,.042),loss.r);
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.48,.48,.47),loss.g);
              roughnessFactor=mix(roughnessFactor,.53,loss.r);
            `:''}
          `)
          .replace('#include <opaque_fragment>',`
            vec3 Nw=inverseTransformDirection(normal,viewMatrix);
            float sky=smoothstep(-.78,.92,Nw.y);
            float edge=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
            float base=smoothstep(.0,1.1,plantPos.y);
            vec2 aisle=abs(mod(plantPos.xz,24.)-12.);
            float pool=smoothstep(6.,13.,length(aisle));
            outgoingLight*=mix(.46,1.28,sky)*mix(.56,1.,base)*(.83+.37*pool);
            outgoingLight+=vec3(.12,.22,.29)*edge*(.28+.72*sky);
            #include <opaque_fragment>
          `);
      };
      mat.customProgramCacheKey=()=> mat===ochre||mat===arsYellow?'mge-chips-v1':'mge-brushed-v1';
    }
    const ice=new T.MeshBasicMaterial({color:0x69ebff,toneMapped:false});
    const amber=new T.MeshBasicMaterial({color:0xff882c,toneMapped:false});
    const white=new T.MeshBasicMaterial({color:0xe1faff,toneMapped:false});
    // One shared image, four inset UV regions. Picking a tile changes UV
    // coordinates on a reusable primitive, without cloning its texture.
    const finishMap=new T.TextureLoader().load('images/01_materials/moonskai-service.png');
    finishMap.colorSpace=T.SRGBColorSpace;finishMap.anisotropy=4;
    const finish=new T.MeshStandardMaterial({map:finishMap,metalness:.37,roughness:.45,
      normalMap:arsGrain,normalScale:new T.Vector2(.086,.086),envMapIntensity:1.2});
    const skins=[plane,plane,plane,cylinder].map((base,k)=>{
      const g=base.clone(),a=g.attributes.uv;
      for(let i=0;i<a.count;i++)a.setXY(i,(k%2)*.5+.006+a.getX(i)*.488,
        (k<2?.5:0)+.006+a.getY(i)*.488);
      return g;
    });
    const skin=(k,x,y,z,w,h,angle)=>batch(skins[k],finish,x,y,z,w,h,1,angle);
    if(story)for(const s of [-1,1]){
      skin(1,-55+s*.411,.94,-41,1.27,1.49,s*Math.PI/2);
    }
    const glow=atlas(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      for(const [t,a] of [[0,1],[.12,.56],[.35,.16],[.68,.035],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    const halo=new T.MeshBasicMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,
      opacity:.88,depthWrite:false,toneMapped:false});
    halo.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
      mvPosition.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
      gl_Position=projectionMatrix*mvPosition;
    `)};
    const flare=(x,y,z,w,h,color)=>halos.push({x,y,z,w,h,color});
    const wallMap=new T.TextureLoader().load('images/01_materials/moonskai-gallery.png');
    wallMap.colorSpace=T.SRGBColorSpace;
    wallMap.anisotropy=Math.max(1,Math.min(
      new URLSearchParams(location.search).get('mgefilter')==='16'?16:8,
      renderer.capabilities.getMaxAnisotropy()
    ));
    const windowMat=new T.MeshBasicMaterial({map:wallMap,color:0xe2efff,side:T.DoubleSide});
    windowMat.color.multiplyScalar(1.65);windowMat.userData.reflect=true;
    const panel=(q)=>new T.MeshBasicMaterial({map:atlas(1024,256,(c,w,h)=>{
      if(story&&q.id==='Q1'){
        // Painted bridge girder. Keep the sector code readable from both aisles.
        const g=c.createLinearGradient(0,0,0,h);
        for(const [y,color] of [[0,'#202025'],[.22,'#525251'],[.84,'#424245'],[1,'#24252a']])
          g.addColorStop(y,color);
        c.fillStyle=g;c.fillRect(0,0,w,h);
        c.fillStyle='#e2dbca';c.font='900 110px Arial';
        c.textAlign='center';c.fillText('Q1  PRODUCTION',512,164,940);
        c.fillStyle='#393632';
        for(let i=0;i<1600;i++)c.fillRect((i*397)%1021,(i*i*17+i*13)%253,1+i%4,1+i%2);
        for(const x of [15,1009])for(const y of [18,128,238]){
          c.fillStyle='#202023';c.fillRect(x-5,y-4,10,12);
          c.fillStyle='#878582';c.fillRect(x-4,y-5,8,6);
        }
        return;
      }
      c.fillStyle='#091622';c.fillRect(0,0,w,h);
      c.fillStyle=q.color;c.fillRect(8,8,245,240);c.fillRect(268,232,746,9);
      c.font='900 157px Arial';c.fillStyle='#06151c';c.fillText(q.id,22,181,214);
      c.fillStyle='#f1fbff';c.font='900 94px Arial';c.fillText(q.name,290,183,684);
      c.fillStyle=q.color;c.font='bold 38px Arial';c.fillText('M O O N S K A I     /     L A B S',294,71);
      for(let i=0;i<5;i++)c.fillRect(860+i*26,37,14,35);
    }),toneMapped:false});
    const lane=new T.MeshBasicMaterial({map:atlas(512,256,(c,w,h)=>{
      c.fillStyle='#bed4d8';c.font='900 88px Arial';c.fillText('M / L',15,109);
      c.font='bold 42px Arial';c.fillText('TRANSIT',17,181);
      for(let k=0;k<2;k++){
        c.beginPath();let x=260+k*100;
        c.moveTo(x,36);c.lineTo(x+66,36);c.lineTo(x+124,128);c.lineTo(x+66,220);c.lineTo(x,220);c.lineTo(x+58,128);c.fill();
      }
    }),transparent:true,opacity:.58,depthWrite:false});
    const tube=new T.CylinderGeometry(.5,.5,1,8);
    const span=(a,b,r,mat)=>s5Span(tube,mat,new V(...a),new V(...b),r,r);
    // Q1 crane runway. Hang the acoustic baffles above the cross aisles,
    // leaving the transfer opening and existing maintenance route unobstructed.
    if(story){
      root.userData.moduleLine=createModuleLine(T,root,{box,batch,pipeZ,cylinder,steel,dark:s5Dark,
        edge:s5Bright,beam,paint:ochre,light:white,assembly,obstacle,shade:arsGroundShade,sign,
        label:api.signMaterial,shellAsset:()=>loadProp('patrol-07'),lean});
      const green=new T.MeshBasicMaterial({color:0x66efb0,toneMapped:false});
      const skylight=new T.MeshBasicMaterial({color:0xd5e4ea,toneMapped:false});
      const meshGuard=lean?null:new T.MeshStandardMaterial({
        map:atlas(256,64,(c,w,h)=>{
          c.fillStyle='#91897a';
          for(let x=0;x<w;x+=8)c.fillRect(x,0,1,h);
          for(let y=0;y<h;y+=8)c.fillRect(0,y,w,1);
        }),side:T.DoubleSide,alphaTest:.42,roughness:.73,metalness:.38
      });
      for(let x=-102;x<=-18;x+=12){
        // Translucent roof panels sit above the lower truss chord.
        box(skylight,x,10.86,-60,11.52,.045,5.41);
        for(const dz of [-2.73,-.91,.91,2.73])
          box(steel,x,10.77,-60+dz,12,.17,.119);
        for(const dx of [-6,-3,0,3]){
          box(beam,x+dx,10.74,-60,.135,.23,5.62);
          box(s5Bright,x+dx,10.62,-60,.206,.033,5.62);
        }
        for(const side of [-1,1]){
          const z=-60+side*9.82;
          box(steel,x,6.22,z,12,.32,1.42);
          for(const y of [6.82,7.38])box(ochre,x,y,z-side*.67,12,.062,.06);
          for(const dx of [-6,-3,0,3])box(ochre,x+dx,6.87,z-side*.67,.062,1.09,.062);
          // Suspend the gallery from the roof instead of terminating braces in air.
          const inner=z-side*.67;
          box(beam,x,10.03,z+side*.47,12,.39,.33);
          box(ochre,x,6.45,inner,12,.15,.071);
          box(s5Flange,x,6.08,inner,12,.09,.18);
          if(meshGuard)for(const dx of [-4.5,-1.5,1.5,4.5])
            batch(plane,meshGuard,x+dx,6.92,inner,2.94,.87,1);
          for(const dx of [-4.5,1.5]){
            const post=x+dx,outer=z+side*.47;
            box(beam,post,8.03,outer,.19,4.03,.22);
            box(steel,post,10.87,outer,.16,1.34,.18);
            box(steel,post,5.98,z,.22,.17,1.58);
            span([post,7.95,outer],[post,6.16,inner],.115,steel);
            box(s5Flange,post,9.8,outer,.45,.12,.47);
            box(ochre,post,6.04,inner,.26,.22,.21);
          }
          // Galvanized supply trunks pass above the bridge and below the truss.
          const duct=-60+side*7.77;
          batch(pipeX,s5DuctMetal,x,8.51,duct,12,.68,.68);
          for(const dx of [-6,-3,0,3]){
            batch(pipeX,arsWorn,x+dx,8.51,duct,.092,.74,.74);
            if(lean||dx%6)continue;
            box(steel,x+dx,8.13,duct,.13,.07,.98);
            for(const k of [-1,1])box(steel,x+dx,9.14,duct+k*.434,.048,2.04,.048);
            box(beam,x+dx,10.11,duct,.16,.16,1.17);
            box(steel,x+dx,10.82,duct,.124,1.43,.124);
          }
          if(!lean){
            box(steel,x,8.43,duct,1.62,.76,.82);
            box(s5Dark,x,8.39,duct-side*.42,1.42,.52,.058);
            for(let j=0;j<5;j++)box(s5Bright,x,8.18+j*.103,duct-side*.47,1.38,.035,.084);
          }
        }
      }
      // Keep the central transfer lane free between the two turbine banks.
      for(const z of [20,38,84,102]){
        for(const side of [-1,1]){
          const x=-51+side*20;
          for(const y of [7.25,8.36]){
            batch(pipeZ,s5DuctMetal,x,y,z,.79,.79,18);
            for(const dz of [-8,-4,0,4,8])batch(pipeZ,arsFrame,x,y,z+dz,.929,.929,.21);
          }
          for(const dz of [-7,7]){
            box(beam,x,9.11,z+dz,.21,4.1,.22);
            box(beam,x-side*2,7,z+dz,5,.19,.24);
            span([x,9,z+dz],[x-side*2,7,z+dz],.178,s5Flange);
          }
          const run=-51+side*8;
          box(steel,run,8.84,z,.431,.33,17.8);
          for(const dz of [-5,0,5]){
            box(green,run,8.639,z+dz,.214,.078,4.52);
            flare(run,8.6,z+dz,5,2,0x48ef9c);
            fixtures.push([run,0,z+dz,'#389571',8]);
          }
          box(green,-51+side*15.39,.022,z,.093,.024,11);
        }
        box(beam,-51,9.21,z,41,.31,.28);
        for(let i=0;i<16;i++){
          const x=-71+i*2.5;
          span([x,i%2?11.22:9.21,z],[x+2.5,i%2?9.21:11.22,z],.205,arsWorn);
        }
      }
      const powerSign=api.signMaterial('Q3    POWER SYSTEMS','MOONSKAI LABS   /   GENERATION HALL','#6fefb9');
      sign(powerSign,-45,6.04,1.21,13.3,2.74,0);
      for(const side of [-1,1]){
        const z=-60+side*10.57;
        // Flanged stanchions land on concrete curbs. The inspection windows
        // between them stay open to the line and the rover's patrol lane.
        const posts=side<0?[-45,-40,-34,-26,-20,-11,-5]:[-45,-41,-30,-23,-18,-11,-5];
        for(const x of posts){
          obstacle('runway-foot-'+side+'-'+x,x,z,.89,.93);
          arsGroundShade(x,z,2.45,2.3);
          box(beam,x,5.65,z,.32,11.22,.65);
          for(const dx of [-.218,.218])box(arsWorn,x+dx,5.65,z,.114,11.24,.83);
          box(steel,x,.624,z,.851,1.25,.889);
          box(s5Flange,x,1.29,z,.856,.094,.894);
          box(ochre,x,1.13,z,.86,.117,.905);
          for(const end of [-1,1]){
            skin(2,x,.392,z+end*.454,.783,.199,end>0?0:Math.PI);
            for(const y of [.18,.94])for(const dx of [-.324,.324])
              batch(pipeZ,s5Dark,x+dx,y,z+end*.452,.058,.058,.031);
          }
          span([x,7.65,z],[x,9.065,z-side*1.55],.259,arsWorn);
        }
        for(let i=1;i<posts.length;i++){
          const a=posts[i-1],b=posts[i],x=(a+b)/2,w=b-a-.55;
          // Cross aisles remain open at the ends and beside the maintenance lift.
          if(b<=-40||a===-18||a===-20||side>0&&b===-30)continue;
          obstacle('runway-curb-'+side+'-'+i,x,z,w+.12,.59);
          box(steel,x,.383,z,w,.766,.574);
          box(s5Flange,x,.787,z,w,.065,.609);
          box(ochre,x,.672,z,w,.072,.586);
          for(const end of [-1,1]){
            if(side>0||a>-26){
              box(arsWorn,x,1.169,z+end*.12,w,.741,.16);
              box(ochre,x,1.56,z+end*.12,w,.067,.18);
            }
            for(let k=0;k<3;k++)skin(2,x+(k-1)*w/3,.299,z+end*.293,w/3,.142,end>0?0:Math.PI);
          }
          if(side<0&&a<=-26)continue;
          box(arsWorn,x,3.02,z,w,2.93,.2);
          for(let k=.14;k<w;k+=.286)box(steel,a+.27+k,3.05,z,.072,2.85,.276);
          box(s5Dark,x,3.69,z,w,.22,.44);
          box(ice,x,3.675,z-side*.235,w*.89,.085,.064);
        }
        for(const x of [-43,-31,-19,-7]){
          box(steel,x,7.94,z,11.98,7.04,.21);
          for(let i=0;i<24;i++)box(arsWorn,x-5.75+i*.5,8.62,z,.114,5.69,.34);
          for(const y of [4.44,5.75,9.7])box(s5Dark,x,y,z,12,.25,.58);
          // Two steel chevrons tie each wall bay to the overhead runway.
          // Hardware and lamp housings use the existing instanced batches.
          for(const dx of [-3,3]){
            const face=z-side*.39;
            for(const sign of [-1,1]){
              const foot=x+dx+sign*2.77;
              span([foot,5.88,face],[x+dx,9.54,face],.19,arsWorn);
              span([foot,5.88,face-side*.11],[x+dx,9.54,face-side*.11],.072,s5Flange);
            }
            box(beam,x+dx,9.46,face-side*.14,.86,.55,.11);
            for(const u of [-.28,.28])for(const y of [9.36,9.58])
              batch(pipeZ,s5Flange,x+dx+u,y,face-side*.215,.072,.072,.043);
            box(s5Dark,x+dx,5.78,face,4.35,.26,.54);
            box(steel,x+dx,5.91,face,4.54,.075,.64);
            box(ice,x+dx,5.646,face,3.94,.058,.4);
            for(const u of [-2.04,2.04])
              box(ochre,x+dx+u,5.755,face,.103,.26,.569);
          }
          box(ochre,x,4.62,z,11.94,.104,.28);
          box(ice,x,5.56,z,9.65,.092,.31);
          box(s5Bright,x,5.49,z,9.81,.043,.42);
          for(const dz of [-.39,.39]){
            box(beam,x-5.8,7.94,z+dz,.37,7.07,.36);
            box(s5Flange,x-5.8,7.94,z+dz*1.49,.59,7.07,.064);
          }
          if(side<0){
            box(beam,x,9.08,-60,.29,.28,21);
            for(const y of [8.93,9.23])box(s5Flange,x,y,-60,.51,.062,21.2);
            for(const dz of [-5.2,5.2]){
              for(const u of [-1.54,1.54])box(steel,x,8.63,-60+dz+u,.055,.59,.055);
              box(s5Dark,x,8.31,-60+dz,.68,.19,3.92);
              for(const u of [-.15,.15])box(ice,x+u,8.212,-60+dz,.188,.054,3.65);
            }
            box(beam,x,11.24,-60,.29,.28,21);
            for(let k=0;k<10;k++){
              const a=-70.5+2.1*k;
              span([x,k%2?11.24:9.08,a],[x,k%2?9.08:11.24,a+2.1],.225,arsWorn);
            }
          }
        }
        // Recessed electrical cabinets and cable trays on the transfer wall.
        for(const offset of [13,23,33,43]){
          const b=-60+side*offset;
          box(arsWorn,-.83,4.5,b,.32,2.45,9.94);
          for(const dz of [-4.74,4.74]){
            box(beam,-.99,5.73,b+dz,.5,11.4,.48);
            box(ochre,-1.26,.93,b+dz,.08,1.73,.54);
          }
          for(const y of [6.28,6.68,7.08])batch(pipeZ,s5DuctMetal,-1.16,y,b,.31,.31,10);
          for(const dz of [-3,-1,1,3]){
            box(steel,-.85,1.42,b+dz,.34,2.84,1.95);
            box(arsWorn,-1.04,1.52,b+dz,.07,2.54,1.81);
            box(s5Dark,-1.09,2.13,b+dz,.05,.55,1.31);
            box(ice,-1.13,2.18,b+dz,.035,.09,.61);
          }
          box(white,-1.19,3.19,b,.21,.095,7.83);
          fixtures.push([-2,0,b,'#8caeba',6]);
        }
      }
    }
    // MGE-R04.W: Exterior glazing only.
    for(const q of sectors){
      const display=panel(q),blue=q.id==='Q1'||q.id==='Q3',accent=story&&q.id==='Q3'?new T.MeshBasicMaterial({color:0x63efac,toneMapped:false}):blue?ice:amber;
      for(let axis=0;axis<2;axis++){
        const pos=(u,y,v)=>axis?[q.cx+v,y,q.cz+u]:[q.cx+u,y,q.cz+v];
        const bar=(m,u,y,v,w,h,d)=>box(m,...pos(u,y,v),axis?d:w,h,axis?w:d);
        const face=(m,u,y,v,w,h,dir)=>sign(m,...pos(u,y,v),w,h,(axis?Math.PI/2:0)+(dir<0?Math.PI:0));
        for(const side of [-1,1]){
          if((axis?q.cx:q.cz)*side>0)
          for(const t of [-50,-33,-16.6,16.6,33,50]){
            const v=side*58.55;
            face(windowMat,t,5.28,v,16.65,10.54,-side);
            registerPane(root,...pos(t,5.28,v),16.65,10.54,(axis?Math.PI/2:0)+(side>0?Math.PI:0));
            bar(steel,t,5.1,v-side*.1,16.6,.28,.28);
            bar(inox,t,5.24,v-side*.25,16.6,.049,.068);
            bar(inox,t,4.94,v-side*.25,16.6,.035,.056);
            bar(s5Flange,t,10.58,v,16.6,.25,.5);
            for(const dx of [-8.28,8.28])bar(beam,t+dx,7.1,v,.28,6.93,.5);
            flare(...pos(t,8,v-side*.45),18,8,0x739abc);
            fixtures.push([...pos(t,0,v-side*2),'#d9d2b4',10]);
          }
          // Suspended portal crane with paired service rails and a cable festoon.
          for(const u of [side*19,side*43]){
            const hot=axis?amber:ice;
            bar(steel,u,7.41,0,1.35,1.25,22);
            bar(ochre,u,7.42,0,1.41,.78,21.9);
            bar(s5Bright,u,6.79,0,1.6,.08,22);
            bar(s5Dark,u,6.6,0,.65,.3,20);
            for(const s of [-1,1]){
              bar(steel,u,8,s*10,.68,4.7,.66);
              bar(s5Dark,u,6.51,s*8.1,1.65,1.55,1.25);
              bar(hot,u,5.76,s*8.1,1.69,.16,1.3);
              flare(...pos(u,5.66,s*8.1),5.8,2.8,axis?0xff7826:0x43dcff);
              bar(white,u,6.39,s*5,.28,.086,3.9);
            const sideAngle=axis?0:Math.PI/2;
              for(const f of [-1,1]){
                const a=sideAngle+(f<0?Math.PI:0);
                for(const v of [5.24,9.03])skin(2,...pos(u+f*.716,7.42,s*v),3.74,.82,a);
                skin(1,...pos(u+f*.836,6.53,s*8.1),1.19,1.23,a);
              }
              span(pos(u,6.2,s*10),pos(u,8.54,s*7.6),.21,s5Flange);
            }
            const angle=axis?0:Math.PI/2;
            for(const f of [-1,1])sign(display,...pos(u+f*.75,7.27,0),6.52,1.63,angle+(f<0?Math.PI:0));
            bar(s5Dark,u,7.25,0,1.46,1.8,6.68);
            if(story&&q.id==='Q1'){
              for(const f of [-1,1]){
                for(const y of [6.44,8.1])bar(s5Flange,u+f*.77,y,0,.21,.104,6.84);
                for(const end of [-1,1])skin(2,...pos(u+f*.883,6.46,end*2.55),1.42,.17,angle+(f<0?Math.PI:0));
              }
            }else bar(hot,u,6.31,0,.18,.08,6.56);
            if(story&&q.id==='Q1'){
              // Bridge stiffeners, underslung trolley and twin reeved cables.
              // Park the hook over the machine side, clear of the centre lane.
              const v=side*(Math.abs(u)===19?5.3:-4.6);
              for(const f of [-1,1]){
                for(const y of [6.87,7.94])bar(s5Flange,u+f*.72,y,0,.13,.115,22);
                for(const end of [-1,1])for(const z of [3.39,7.18,10.88]){
                  bar(steel,u+f*.748,7.41,end*z,.15,1.04,.125);
                  if(!lean)for(const y of [7.02,7.8])bar(inox,u+f*.837,y,end*z,.04,.072,.072);
                }
                bar(steel,u+f*.51,6.45,v,.22,.51,1.48);
                bar(ochre,u+f*.63,6.45,v,.049,.29,1.33);
                for(const offset of [-.36,.36])
                  span(pos(u+f*.28,6.08,v+offset),pos(u+f*.105,4.68,v+offset*.38),.035,s5Dark);
              }
              bar(s5Dark,u,6.13,v,1.36,.23,1.52);
              bar(s5Flange,u,5.96,v,.95,.17,1.19);
              bar(ochre,u,4.56,v,.39,.38,.64);
              for(const dz of [-.22,0,.22])bar(s5Dark,u,4.56,v+dz,.41,.39,.069);
              const hook=[[0,4.4],[0,4.19],[-.14,4.06],[-.11,3.92],[.04,3.87],[.17,3.98],[.17,4.09]];
              for(let i=1;i<hook.length;i++){
                const point=([dv,y])=>pos(u,y,v+dv);
                span(point(hook[i-1]),point(hook[i]),.082,s5Flange);
              }
            }
            if(Math.abs(u)===19)for(let k=0;k<6;k++){
              let v=-9+k*3;
              const n=story&&q.id==='Q1'&&!lean?8:2;
              const cable=t=>pos(u-.43,6.48-2.4*t*(1-t),v+3*t);
              for(let i=0;i<n;i++)span(cable(i/n),cable((i+1)/n),.046,s5Dark);
            }
          }
          for(const t of [-36,-12,12,36]){
            bar(steel,t,8.63,side*10,24,.34,.42);
            bar(accent,t,8.4,side*10,21,.058,.08);
            bar(s5Dark,t,.002,side*7.52,23.94,.015,.72);
            treadSheet(...pos(t,.019,side*7.52),23.92,.62,axis?Math.PI/2:0,true);
            for(const f of [-1,1])bar(inox,t,.018,side*7.52+f*.32,23.94,.024,.051);
            for(const offset of [-8,0,8]){
              bar(accent,t+offset,.032,side*7.52,2.7,.012,.102);
              fixtures.push([...pos(t+offset,0,side*7.52),blue?'#0086a4':'#ad5314',3]);
            }
          }
          for(const t of [14,34])batch(markGeo,lane,...pos(side*t,.012,side*3.6),3,1,1.5,(axis?-Math.PI/2:0)+(side<0?Math.PI:0));
        }
      }
    }
    // Service racks beside the main assembly lines. All posts and vessels
    // live inside a single, solid plinth. Keep the two central aisles free.
    for(const q of sectors.slice(0,2)){
      for(const side of [-1,1])for(const i of [-1,1]){
        const x=q.cx+side*16,z=q.cz+i*21;
        obstacle('plant-'+q.id+'-'+side+'-'+i,x,z,4,6);
        box(steel,x,.18,z,4,.36,6);box(ochre,x,.38,z,4.02,.08,6.02);
        arsGroundShade(x,z,6.6,9);
        for(const t of [-1.58,0,1.58]){
          const a=x+side*.65,b=z+t;
          batch(skins[3],finish,a,2.25,b,1.46,3.6,1.46,side*Math.PI/2+t*.36);
          for(const y of [.56,1,3.5,4.05]){
            batch(cylinder,steel,a,y,b,1.53,.14,1.53);
            batch(cylinder,s5Bright,a,y+.085,b,1.54,.035,1.54);
          }
          batch(cylinder,ochre,a,3.15,b,1.47,.34,1.47);
          batch(cylinder,s5Flange,a,4.22,b,.86,.28,.86);
          batch(cylinder,steel,a,6.8,b,.35,4.98,.35);
          for(const y of [4.56,5.82,7.9])batch(cylinder,arsWorn,a,y,b,.53,.14,.53);
          box(s5Dark,a-side*.73,2.04,b,.12,1.56,.28);
          box(ice,a-side*.80,2.17,b,.024,1.12,.065);
        }
        for(const j of [-1,1]){
          const a=x-side*1.75,b=z+j*2.73;
          box(beam,a,4.92,b,.32,9.4,.32);
          box(ochre,a,.91,b,.46,1.1,.46);
          box(s5Dark,a,2.9,b,.43,2.8,.43);
          box(white,a-side*.23,2.9,b,.055,2.26,.16);
          flare(a-side*.29,2.9,b,2.2,5,0x7ce7ff);
          span([a,4,b],[a,6,b-j*2],.18,arsWorn);
        }
        for(const y of [4.8,5.98,7.75]){
          box(steel,x-side*1.75,y,z,.38,.26,6);
          batch(pipeZ,ochre,x-side*1.42,y+.25,z,.26,.26,6);
        }
        fixtures.push([x-side*2,0,z,'#438cac',7]);
      }
      for(const [dx,dz,w,d] of s5StationSpec){
        const x=q.cx+dx,z=q.cz+dz;
        treadSheet(x,.527,z,w*.94-.05,d*.94-.05,0,true);
        for(const s of [-1,1]){
          const a=s>0?0:Math.PI;
          treadSheet(x,.219,z+s*(d/2+.006),w-.12,.306,a);
          treadSheet(x+s*(w/2+.006),.219,z,d-.12,.306,s*Math.PI/2);
          for(const y of [.063,.402]){
            box(inox,x,y,z+s*d*.5,w,.044,.06);
            box(inox,x+s*w*.5,y,z,.06,.044,d);
          }
          if(dx!==-24||q.id==="Q2"){
            const rail=x+s*w*.435;
            box(inox,rail,1.704,z,.09,.028,d*.86);
            box(ochre,rail,.86,z,.08,.16,d*.862);
            for(const end of [-1,1]){
              const post=z+end*d*.425;
              box(ochre,rail,1.135,post,.094,1.26,.094);
              box(inox,rail,.58,post,.21,.12,.21);
              box(inox,rail,1.77,post,.13,.142,.149);
              for(const y of [.86,1.77]){
                batch(pipeX,s5Dark,rail+s*.068,y,post,.016,.058,.058);
                batch(pipeX,inox,rail+s*.083,y,post,.02,.036,.036);
              }
            }
          }
        }
        if(dx===24||dx===-20){
          box(steel,x, .804,z,w*.64,.60,d*.54);
          for(const s of [-1,1])for(let n=-2;n<=2;n++){
            skin(1,x+n*w*.126,.814,z+s*(d*.27+.006),w*.12,.56,s>0?0:Math.PI);
          }
        }
        for(const s of [-1,1]){
          // Overhead service drops directly above the existing equipment.
          box(steel,x+s*w*.41,5.92,z-d*.39,.18,6.7,.21);
          box(amber,x+s*w*.41,3.88,z-d*.39,.24,.34,.25);
          batch(cylinder,s5DuctMetal,x+s*w*.34,6.47,z-d*.39,.17,5.7,.17);
          box(ice,x,.34,z+s*d*.504,w*.78,.055,.04);
        }
        box(steel,x,4.5,z-d*.39,w*.91,.46,.45);
        box(white,x,4.23,z-d*.39,w*.76,.07,.34);
        flare(x,4.12,z-d*.39,w,2.4,0x98cfff);
        fixtures.push([x,0,z,q.id==='Q2'?'#d894c3':'#a6d7e8',9]);
      }
    }
    for(const q of sectors)for(const dx of [-36,-12,12,36])for(const dz of [-36,-12,12,36]){
      const x=q.cx+dx,z=q.cz+dz;
      fixtures.push([x,0,z,'#678b9b',14]);
      flare(x,9.26,z,11,3,0x87cfff);
    }
    const lights=new T.InstancedMesh(plane,halo,halos.length);
    halos.forEach(({x,y,z,w,h,color},i)=>{
      lights.setMatrixAt(i,matrix.makeScale(w,h,1).setPosition(x,y,z));lights.setColorAt(i,new T.Color(color));
    });
    root.add(lights);
    // Short intermittent sprays from the two active assembly cells.
    const sparks=new T.BufferGeometry(),p=new Float32Array(3*56);
    sparks.setAttribute('position',new T.BufferAttribute(p,3));
    arcMat=new T.PointsMaterial({color:0xffcd72,size:.046,map:glow,blending:T.AdditiveBlending,
      transparent:true,depthWrite:false,toneMapped:false});
    arc=new T.Points(sparks,arcMat);arc.frustumCulled=false;root.add(arc);
    const glimmer=new T.Sprite(new T.SpriteMaterial({map:glow,color:0x94eaff,
      blending:T.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false}));
    glimmer.scale.set(.87,.87,1);arc.add(glimmer);
    const contact=atlas(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      for(const [t,a] of [[0,1],[.35,.98],[.54,.77],[.78,.23],[1,0]])g.addColorStop(t,'rgba(0,0,0,'+a+')');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    shadow=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,color:0});
    shadow.opacity=.56;
    obstacle('guard-station',-40,-55,.64,.64);
    arsGroundShade(-40,-55,1.52,1.12);
    const sheet=new T.TextureLoader().load('images/07_character_references/moonskai-shift.png',()=>{
      guardLoaded=true;
    });
    sheet.colorSpace=T.SRGBColorSpace;
    function character(row){
      const geo=row===0
        ?new T.PlaneGeometry(1,1,32,48)
        :new T.PlaneGeometry(1,1);
      geo.translate(0,.5,0);
      const figure=new T.Mesh(geo,new T.MeshBasicMaterial({map:sheet,alphaTest:.46,toneMapped:false}));
      figure.userData.row=row;figure.visible=false;figure.scale.set(.98,1.98,1);
      if(row===0){
        figure.userData.baseUV=geo.attributes.uv.array.slice();
        figure.userData.basePosition=
          geo.attributes.position.array.slice();
        figure.frustumCulled=false;
      }
      root.add(figure);return figure;
    }
    portrait=character(0);
    loadShiftPlayer(T).then(make=>{
      playerRig=make();mirrorRig=make();
      const pool=new T.Mesh(plane,shadow);
      pool.rotation.x=-Math.PI/2;pool.scale.set(1.15,.87,1);
      pool.position.y=.037;pool.raycast=()=>{};playerRig.add(pool);
      root.add(playerRig,mirrorRig);
    }).catch(e=>console.warn('Player photo fallback',e));
    const actionMap=new T.TextureLoader().load('images/07_character_references/player-action.png');
    actionMap.colorSpace=T.SRGBColorSpace;
    bodyView=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:actionMap,alphaTest:.45,toneMapped:false}));
    bodyView.frustumCulled=false;bodyView.visible=false;root.add(bodyView);
    guard=character(1);guard.position.set(-40,-.085,-55);
    guardEcho=guard.clone();glass.add(guardEcho);
    if(story){
      officer=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({visible:false}));
      officer.name='Q1 / Security duty';
      officer.position.set(-40,0,-55);
      officer.userData.fitEquipment=fitSecurity;
      officer.userData.postHeading=-Math.PI/2;
      root.add(officer);
    }
  }

  // Vertical image planes share an atlas. Their UVs, not the texture, change
  // with the observer's bearing. The first-person body is mirror-only.
  function faceObserver(actor,observer,heading){
    const angle=Math.atan2(observer.x-actor.position.x,observer.z-actor.position.z);
    actor.rotation.y=angle;
    const d=Math.atan2(Math.sin(angle-heading),Math.cos(angle-heading));
    actor.userData.viewAngle=d;
    const col=Math.min(3,Math.round(Math.abs(d)*4/Math.PI));
    const key=d<0?-col:col;
    if(actor.userData.key===key)return;
    actor.userData.key=key;
    const uv=actor.geometry.attributes.uv;
    const base=actor.userData.baseUV;
    if(base){
      for(let j=0;j<uv.count;j++){
        const x=base[j*2];
        const y=base[j*2+1];
        const u=.015+.97*(key<0?1-x:x);
        uv.setXY(j,(col+u)/4,
          1-(actor.userData.row+.01+.98*(1-y))/2);
      }
    }else{
      for(let j=0;j<4;j++){
        const u=(j%2===1)!==(key<0) ? .985 : .015;
        uv.setXY(j,(col+u)/4,
          1-(actor.userData.row+(j<2 ? .01 : .99))/2);
      }
    }
    uv.needsUpdate=true;
  }
  function portraitBounds(body){
    if(body.userData.alphaBounds)return body.userData.alphaBounds;
    const result=Array.from({length:4},()=>[0,1,0,.32]);
    try{
      const im=body.material.map.image;
      const c=document.createElement('canvas');
      c.width=im.width;c.height=im.height;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(im,0,0);
      const w=c.width,h=c.height;
      const p=ctx.getImageData(0,0,w,h).data;
      const y0=.005*h,y1=.495*h;
      for(let col=0;col<4;col++){
        const l=Math.ceil((col+.015)*w/4);
        const r=Math.floor((col+.985)*w/4);
        let first=-1,last=-1,minX=r,maxX=l;
        for(let y=Math.ceil(y0);y<Math.floor(y1);y++){
          let solid=0;
          for(let x=l;x<r;x++){
            if(p[(y*w+x)*4+3]>=118){
              solid++;
              minX=Math.min(minX,x);
              maxX=Math.max(maxX,x);
            }
          }
          if(solid>=Math.max(2,(r-l)*.01)){
            if(first<0)first=y;
            last=y;
          }
        }
        if(first>=0&&last-first>(y1-y0)*.5){
          result[col]=[
            T.MathUtils.clamp((y1-last-1)/(y1-y0),0,1),
            T.MathUtils.clamp((y1-first)/(y1-y0),0,1),
            ((minX+maxX+1)*.5-l)/(r-l)-.5,
            Math.max(.12,(maxX-minX+1)/(2*(r-l)))
          ];
        }
      }
    }catch(error){
      console.warn('Portrait bounds fallback',error);
    }
    body.userData.alphaBounds=result;
    return result;
  }

  // MGE-R04.A: Grounded character with shared projection.
  // MGE-R04.B: Photographic mesh locomotion prototype.
  // Pose and directional image selection are independent.
  function posePortrait(body,bounds,gait){
    const attr=body.geometry.attributes.position;
    const base=body.userData.basePosition;
    if(!base)return;

    const amount=gait?gait.weight:0;

    const strike=Math.sin(Math.PI*(gait?.strike||0));
    if(amount<=.0001&&strike<=.0001){
      if(body.userData.poseActive){
        attr.array.set(base);
        attr.needsUpdate=true;
        body.userData.poseActive=false;
      }
      return;
    }

    body.userData.poseActive=true;

    const [feet,head,center,halfWidth]=bounds;
    const cx=body.userData.key<0?-center:center;
    const angle=body.userData.viewAngle||0;
    const run=gait.run;
    const phase=gait.phase;

    const sx=body.scale.x;
    const sy=body.scale.y;
    const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);

    // MGE-R04.C:
    // Independent alternating stance and swing.
    // No simultaneous foot lift or whole-body hopping.

    const cycleSin=Math.sin(phase);
    const cycleCos=Math.cos(phase);
    const legs=[wingKit.stepPose(phase/(2*Math.PI),1.24+.26*run,run),
      wingKit.stepPose(phase/(2*Math.PI)+.5,1.24+.26*run,run)];

    for(let j=0;j<attr.count;j++){
      const k=j*3;
      const x=base[k],y=base[k+1];

      const height=T.MathUtils.clamp(
        (y-feet)/Math.max(.5,head-feet),0,1
      );

      const nx=(x-cx)/Math.max(.12,halfWidth);
      const side=nx<0?-1:1;


      // Smooth deformation near the body centerline.
      const lateral=smooth(0,.18,Math.abs(nx));

      // Anatomical weighting.
      const arm=smooth(.38,.78,Math.abs(nx))*
        smooth(.32,.44,height)*
        (1-smooth(.70,.82,height));

      const leg=(1-smooth(.43,.57,height))*
        (1-arm)*lateral;

      // One leg supports while the other advances.
      const joint=legs[side===1?1:0];
      const shin=smooth(.05,.27,height);
      const legTravel=leg*(joint.ankle*(1-shin)+joint.knee*shin);

      const footWeight=1-smooth(.10,.43,height);

      const footLift=leg*((1-shin)*joint.lift+shin*(joint.kneeY-.4));

      // Opposite arm movement and independent elbow flex.
      const armForward=-joint.ankle/.35;
      const armFlex=Math.max(0,armForward);

      const armTravel=arm*armForward*
        (.18+.09*run);

      const elbow=arm*armFlex*armFlex*
        (.052+.025*run);

      const shoulders=smooth(.46,.76,height)*(1-smooth(.82,.94,height));
      const punch=side<0?arm*strike:0;
      const travel=amount*(legTravel+armTravel+shoulders*nx*cycleSin*.023)+punch*.43;

      // Small lateral swing-foot clearance.
      const clearance=side*leg*footWeight*
        joint.lift*.14*amount;

      const localX=x+amount*.012*cycleCos*smooth(.18,.49,height)*(1-smooth(.62,.93,height))/sx-Math.sin(angle)*travel/sx+
        clearance/sx;

      // Stable torso and head.
      const localY=y+(amount*(footLift+elbow)+punch*.29)/sy;

      const localZ=base[k+2]+Math.cos(angle)*travel;

      attr.setXYZ(j,localX,localY,localZ);
    }

    attr.needsUpdate=true;
  }

  function reflectPlayer(camera,virtual,floorY,gait,room){
    const parent=room||root;
    parent.userData.updateFixtureViews?.(virtual);
    const body=portrait;
    body.visible=false;
    if(mirrorRig){
      if(mirrorRig.parent!==parent)parent.add(mirrorRig);
      mirrorRig.position.copy(city.walkPos);
      mirrorRig.position.y=floorY;
      mirrorRig.userData.pose(gait,city.yaw,deck.crouch);
    }else if(body.material.map.image){
      if(body.parent!==parent)parent.add(body);
      body.visible=true;
      body.position.copy(city.walkPos);
      body.position.y=floorY;
      faceObserver(body,virtual.position,city.yaw);
      const col=Math.abs(body.userData.key||0);
      const bounds=portraitBounds(body)[col];
      const [feet,head]=bounds;
      const scale=1/Math.max(.5,head-feet);

      body.scale.set(.98*scale,1.98*scale,1);
      body.position.y=floorY-feet*body.scale.y;
      posePortrait(body,bounds,gait);
    }

    if(room)return;
    // Reflect only the enclosed room and the short approach behind it.
    for(const {mesh,records} of batches){
      let count=0;
      for(const rec of records){
        if(Math.abs(rec.c.x-camera.position.x)>12+rec.r||
           Math.abs(rec.c.z-camera.position.z)>15+rec.r)continue;
        mesh.setMatrixAt(count,rec.a);records[count].last=rec.i;
        if(rec.color)mesh.setColorAt(count,rec.color);
        count++;
      }
      mesh.visible=count>0;mesh.count=count;mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
    prev.set(999,999,999);
  }
  function hideReflection(){if(mirrorRig){mirrorRig.visible=false;if(mirrorRig.parent!==root)root.add(mirrorRig)}
    portrait.visible=false;if(portrait.parent!==root)root.add(portrait)}
  function hideBody(){if(playerRig)playerRig.visible=false;if(bodyView)bodyView.visible=false}
  function showBody(parent,eye,position,heading,gait){
    if(playerRig){
      if(playerRig.parent!==parent)parent.add(playerRig);
      playerRig.position.copy(position);
      playerRig.userData.pose(gait,heading,deck.crouch);
      return;
    }
    if(!bodyView?.material.map.image)return;
    if(bodyView.parent!==parent)parent.add(bodyView);
    bodyView.position.copy(position);
    bodyView.rotation.y=Math.atan2(eye.x-position.x,eye.z-position.z);
    registerPlayerFrame(bodyView,gait,deck.crouch);
    bodyView.visible=true;
    bodyView.userData.avatar=true;

  }

  // Compact distant instances without changing their order or gameplay bounds.
  function track(mesh,matrices){
    const geo=mesh.geometry,m=mesh.material;
    let echo;
    if(m.userData.reflect){
      echo=new T.InstancedMesh(geo,m,matrices.length);
      echo.instanceMatrix=mesh.instanceMatrix;echo.frustumCulled=false;
      glass.add(echo);
    }
    if(!geo.boundingSphere)geo.computeBoundingSphere();
    const r=geo.boundingSphere.radius;
    const records=matrices.map((a,i)=>{
      const e=a.elements,sz=r*a.getMaxScaleOnAxis();
      const c=geo.boundingSphere.center.clone().applyMatrix4(a);
      const radius=sz+Math.abs(c.y)*.005;
      const range=radius<.16?26:radius<.45?52:radius<1?82:206;
      const color=mesh.instanceColor?new T.Color().fromArray(mesh.instanceColor.array,i*3):null;
      // Only major shapes enter the reflection mesh, with unlit simplified materials.
      if(!echo&&c.y>.16&&c.y<11.25&&sz>.68&&m.color&&!m.transparent){
        if(!geo.boundingBox)geo.computeBoundingBox();
        const dims=geo.boundingBox.getSize(new V());
        const light=m.isMeshBasicMaterial||m.emissiveIntensity>1;
        if(light||Math.min(dims.x*Math.abs(e[0]),dims.y*Math.abs(e[5]),dims.z*Math.abs(e[10]))>.12||sz>2.4){
          const proxy=a.clone().scale(dims);
          proxy.setPosition(c);
          const tint=m.color.clone().multiplyScalar(light?1:.27);
          if(m.map&&light)tint.multiplyScalar(.26);
          if(m.emissiveIntensity>1)tint.setRGB(.78,.9,1);
          panels.push({proxy,tint,c,r:sz});
        }
      }
      return {a,c,r:radius,range,color,i};
    });
    batches.push({mesh,records,echo});
  }

  // One small lighting field for the whole site. All four floor materials
  // sample it at physical world coordinates, independently of tile rotation.
  function finish(obstacles,actors,player,ai){
    const platform=root.getObjectByName('Q1 / Maintenance platform');
    if(platform)fitLift(platform,actors.find(a=>a.kind==='human').mesh);
    if(root.userData.moduleLine)serviceWalkers(T,root,actors,assembly,shadow);
    const tex=atlas(1024,1024,(c,w,h)=>{
      c.translate(w/2,h/2);c.scale(w/240,h/240);
      c.fillStyle='#263240';c.fillRect(-120,-120,240,240);
      c.globalCompositeOperation='lighter';
      for(const [x,,z,color,r] of fixtures){
        const g=c.createRadialGradient(x,z,0,x,z,r);
        g.addColorStop(0,color);g.addColorStop(.52,color+'61');g.addColorStop(1,color+'00');
        c.fillStyle=g;c.fillRect(x-r,z-r,r*2,r*2);
      }
      c.globalCompositeOperation='source-over';
      for(const b of obstacles){
          // Bake the wide penumbra and tight base into the existing light field.
          c.shadowColor='rgba(0,2,7,.72)';
          c.shadowBlur=8;c.fillStyle='#080e15';
          c.fillRect(b.minX,b.minZ,b.maxX-b.minX,b.maxZ-b.minZ);
          c.shadowBlur=2;
          c.fillRect(b.minX,b.minZ,b.maxX-b.minX,b.maxZ-b.minZ);
      }
    });
    tex.flipY=false;tex.colorSpace=T.NoColorSpace;field.value=tex;
    original=new T.InstancedMesh(unit,silhouette,panels.length+24);
    original.frustumCulled=false;glass.add(original);
    patrol=actors.find(a=>a.kind==='robot');
    for(const [pos,w,h,d,color] of [[patrol.pos,1.7,.91,1.86,0x3f5665],[player.pos,2.7,.94,3.9,0x0aaaca],[ai.pos,2.7,.94,3.9,0xba356e]]){
      const s=new T.Mesh(plane,shadow);s.rotation.x=-Math.PI/2;s.scale.set(w*2.24,d*2.1,1);root.add(s);
      tracks.push({pos,w,h,d,color:new T.Color(color),s});
    }
  }
  // Merge small rigid parts once, so fasteners and trim don't add draw calls.
  function assembly(parent,metalness=.48,roughness=.39){
    const pos=[],norm=[],rgb=[],n=new V(),c=new T.Color(),tr=new T.Matrix4(),rot=new T.Euler();
    function add(g,color,x,y,z,rx=0,ry=0,rz=0){
      const {position,normal}=g.attributes;
      tr.makeRotationFromEuler(rot.set(rx,ry,rz)).setPosition(x,y,z);c.setHex(color);
      for(let j=0;j<(g.index?.count??position.count);j++){
        const i=g.index?g.index.getX(j):j;
        n.fromBufferAttribute(position,i).applyMatrix4(tr);pos.push(n.x,n.y,n.z);
        n.fromBufferAttribute(normal,i).transformDirection(tr);norm.push(n.x,n.y,n.z);const shade=.83+.17*n.y+.08*Math.min(1,pos[pos.length-2]);
        rgb.push(c.r*shade,c.g*shade,c.b*shade);
      }
    }
    function box(col,x,y,z,w,h,d,b=.012,...angles){add(chamfer(w,h,d,b),col,x,y,z,...angles)}
    function done(){
      const g=new T.BufferGeometry();
      for(const [k,data] of [['position',pos],['normal',norm],['color',rgb]])g.setAttribute(k,new T.Float32BufferAttribute(data,3));
      const m=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,envMapIntensity:1.4});
      const out=new T.Mesh(g,m);parent.add(out);return out;
    }
    return {add,box,done};
  }
  function fitLift(lift,worker){
    const steel=0x8896a1,paint=0xe5a124,rubber=0x18232c,kit=assembly(lift);
    const pin=new T.CylinderGeometry(.022,.022,.022,8);
    for(const side of [-1,1]){
      kit.box(steel,0,-.123,side*.777,1.51,.044,.018,.005);
      kit.box(rubber,0,.072,side*.703,1.46,.135,.033,.005);
      kit.box(steel,0,.14,side*.703,1.47,.015,.037,.004);
      for(const u of [-.69,.5]){
        kit.box(steel,u,.087,side*.701,.106,.169,.088,.007);
        kit.add(pin,rubber,u,.115,side*.749,Math.PI/2);
      }
      for(let i=-3;i<=3;i++){
        kit.box(rubber,i*.176,-.053,side*.777,.089,.094,.007,.002,0,0,-.49);
        kit.add(pin,steel,i*.176,-.119,side*.79,Math.PI/2);
      }
      for(let i=1;i<=5;i++)
        kit.box(steel,0,.006,side*.11*i,1.42,.006,.016,.002);
    }
    kit.box(paint,.484,.944,-.664,.313,.209,.215,.023);
    kit.box(rubber,.484,1.049,-.664,.279,.021,.187,.006);
    for(const [x,color] of [[.403,0xc22c18],[.484,0x58df9e],[.565,steel]]){
      kit.add(new T.CylinderGeometry(.036,.036,.021,16),steel,x,1.066,-.664);
      kit.add(new T.CylinderGeometry(.029,.029,x<.45?.048:.023,16),color,x,1.086,-.664);
    }
    kit.box(rubber,.49,.909,-.55,.184,.076,.018,.004);
    for(let k=-1;k<=1;k++)kit.box(0x8de9dd,.49+k*.05,.919,-.539,.034,.016,.005,.002);
    kit.done().name='Q1 / Maintenance lift controls';
    const pool=new T.Mesh(plane,shadow);
    pool.rotation.x=-Math.PI/2;pool.scale.set(1.05,.84,1);
    pool.position.y=.019;worker.add(pool);
  }
  // Diffuse bounce from the pale aisle floor. Keep this local to the two
  // speaking rigs so no additional realtime light is evaluated on the plant.
  function aisleBounce(body){
    const fabric=body.material,portrait=fabric.onBeforeCompile;
    fabric.customProgramCacheKey=()=>'q1-aisle-fill';
    fabric.onBeforeCompile=shader=>{
      portrait(shader);
      shader.uniforms.aislePower=grid;
      shader.fragmentShader='uniform float aislePower;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        vec3 localN=inverseTransformDirection(normal,viewMatrix);
        float wrap=.58-.33*localN.y;
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.48,.51,.55)*wrap*aislePower;
      `);
    };
  }
  function fitTechnician(body){
    aisleBounce(body);
    // VT_R02 head and chest sockets follow Luis off the lift.
    const cap=assembly(body.getObjectByName('Head'),.13,.46);
    const safety=0xf8ae28,strap=0x1c2833;
    cap.add(new T.SphereGeometry(1,28,12,0,Math.PI*2,0,Math.PI/2)
      .scale(.108,.113,.132),safety,0,.104,.002);
    cap.add(new T.CylinderGeometry(.112,.114,.014,32).scale(1,1,1.19),strap,0,.102,.002);
    cap.add(new T.CylinderGeometry(.115,.116,.009,32).scale(1,1,1.33),safety,0,.096,.021);
    cap.box(strap,0,.13,.133,.074,.046,.023,.008);
    cap.box(0xe0e8df,0,.13,.146,.054,.027,.005,.002);
    for(const s of [-1,1]){
      cap.box(strap,s*.097,.067,-.003,.033,.1,.024);
      cap.box(strap,s*.093,.029,-.003,.05,.091,.073,.022);
      cap.box(safety,s*.109,.031,-.003,.03,.078,.061,.014);
    }
    cap.done().name='Q1 / Luis / safety helmet';
    const radio=assembly(body.getObjectByName('Chest'),.23,.56);
    radio.box(strap,.096,.021,.139,.072,.115,.04,.009);
    radio.box(strap,.12,.106,.142,.01,.078,.011,.004);
    for(let k=0;k<5;k++)radio.box(0x525c61,.096,.007+k*.009,.16,.052,.004,.003,.001);
    radio.box(0x59e8b8,.111,.061,.161,.011,.006,.003,.001);
    radio.done().name='Q1 / Luis / radio';
    for(const side of ['L','R']){
      const cuff=assembly(body.getObjectByName(side+'_Hand'),.06,.74);
      cuff.add(new T.CylinderGeometry(.058,.049,.072,16).scale(1,1,.84),strap,0,.015,0);
      cuff.add(new T.CylinderGeometry(.057,.056,.009,16).scale(1,1,.85),safety,0,.038,0);
      cuff.box(0x39414a,0,.007,.039,.067,.029,.009,.004);
      cuff.done();
    }
    // Bind-space reflective tape deforms with the coveralls.
    const cloth=body.material,portraitShader=cloth.onBeforeCompile;
    cloth.customProgramCacheKey=()=>'q1-maintenance-1';
    cloth.onBeforeCompile=shader=>{
      portraitShader(shader);
      shader.vertexShader='varying vec3 workwear;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float j=skinIndex.x;
        bool glove=(j>=7. && j<=18.) || (j>=25. && j<=36.);
        workwear=vec3(position.xy,glove ? -1. : step(j,2.));`);
      shader.fragmentShader='varying vec3 workwear;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(workwear.z<-.8 && workwear.y<.97){
          diffuseColor.rgb=vec3(.017,.023,.029)+diffuseColor.rgb*.052;
        }
        if(workwear.z>.8 && workwear.y>1.022 && workwear.y<1.52){
          float band=min(abs(abs(workwear.x)-.101),abs(workwear.y-1.109));
          float fabric=clamp(.48+dot(diffuseColor.rgb,vec3(2.4)),.49,1.15);
          vec3 web=mix(vec3(.72,.78,.71),vec3(.94,.32,.018),smoothstep(.015,.018,band));
          diffuseColor.rgb=mix(web*fabric,diffuseColor.rgb,smoothstep(.036,.039,band));
        }`);
    };
  }
  // The intruders share one set of fitted meshes. Keep the stock side of
  // the chest clear and leave the face visible above the vest collar.
  const carrierParts=new Map();
  function fitIntruder(body,role){
    aisleBounce(body);
    body.userData.carbine=loadProp('aster-9').catch(()=>null);
    const shadeUniform=body.material.onBeforeCompile;
    body.material.customProgramCacheKey=()=>'factory-twill-v1';
    body.material.onBeforeCompile=shader=>{
      shadeUniform(shader);
      shader.vertexShader='varying vec3 garment;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ngarment=position;');
      shader.fragmentShader='varying vec3 garment;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float cloth=1.-smoothstep(1.47,1.59,garment.y);
        vec2 thread=vec2(garment.x+garment.z,garment.y);
        float weave=sin(dot(thread,vec2(1440.,710.)))*sin(dot(thread,vec2(620.,-1320.)));
        float weight=cloth*(1.-smoothstep(.001,.004,length(fwidth(garment))));
        diffuseColor.rgb*=1.+weave*.17*weight;
        roughnessFactor=mix(.57,.84,cloth)+weave*.09*weight;`);
    };
    const shell=role===0?0x464f50:role===1?0x605842:0x374653;
    const web=0x22282a,clip=0x85867a,pad=0x121719,tab=0xbf6232;
    function mount(bone,build){
      const parent=body.getObjectByName(bone),key=role+bone;
      if(carrierParts.has(key)){parent.add(carrierParts.get(key).clone());return}
      const kit=assembly(parent,.13,.61);
      build(kit);
      const mesh=kit.done();
      if(bone==='Chest'){mesh.position.z=.033;mesh.scale.x=1.17}
      mesh.name='Breach team / '+bone;
      carrierParts.set(key,mesh);
    }
    mount('Chest',k=>{
      k.box(web,0,-.022,.085,.348,.337,.145,.053);
      k.box(shell,0,-.023,.146,.292,.279,.064,.032);
      k.box(web,0,-.03,-.105,.33,.312,.112,.048);
      k.box(shell,0,-.041,-.163,.246,.279,.067,.033);
      k.box(pad,0,.069,.18,.177,.043,.007,.003);
      for(const s of [-1,1]){
        k.box(web,s*.121,.101,.072,.067,.17,.115,.024,0,0,s*.13);
        k.box(clip,s*.122,.09,.135,.054,.028,.011,.005);
        k.box(shell,s*.129,.107,-.068,.06,.129,.096,.019);
        k.box(pad,s*.158,-.093,0,.048,.142,.241,.016);
        for(let i=0;i<4;i++){
          k.box(web,s*.068,.023-i*.034,.179,.128,.02,.01,.003);
          k.box(web,s*.057,.041-i*.037,-.196,.105,.023,.009,.002);
        }
      }
      for(let i=-1;i<=1;i++){
        const x=.087*i;
        k.box(web,x,-.102,.194,.081,.119,.052,.009);
        k.box(shell,x,-.065,.218,.078,.047,.018,.006);
        k.box(pad,x,-.094,.229,.017,.05,.005,.002);
        k.add(new T.CylinderGeometry(.006,.006,.007,8),clip,x,-.104,.234,Math.PI/2);
        k.box(i===role-1?tab:clip,x*.36,.069,.185,.022,.014,.005,.002);
      }
      k.box(pad,.151,.061,.122,.047,.091,.063,.009);
      for(let i=0;i<5;i++)k.box(clip,.151,.044+i*.008,.156,.029,.003,.004,.001);
    });
    mount('Head',k=>{
      const cup=new T.CylinderGeometry(.034,.038,.026,16);
      for(const s of [-1,1]){
        k.add(cup,web,s*.092,.044,-.009,0,0,Math.PI/2);
        k.add(new T.CylinderGeometry(.025,.029,.014,16),shell,s*.108,.044,-.009,0,0,Math.PI/2);
        k.box(pad,s*.092,.083,-.014,.012,.064,.023,.004);
      }
      const wire=new T.CatmullRomCurve3([new V(.103,.042,0),new V(.101,.009,.048),new V(.073,-.006,.089),new V(.041,-.011,.112)]);
      k.add(new T.TubeGeometry(wire,10,.0028,5,false),pad,0,0,0);
      k.box(web,.038,-.011,.114,.024,.014,.014,.005);
    });
    // The jacket photos include stationary arms on both side seams.
    // Sample clean cloth inside each front/back island, including the hip seam.
    mount('Hips',k=>{
      for(const s of [-1,1]){
        k.box(web,s*.214,.014,-.018,.069,.14,.139,.018);
        k.box(shell,s*.246,.038,-.018,.023,.064,.135,.011);
        k.box(pad,s*.259,.009,-.018,.009,.069,.034,.003);
        k.box(clip,s*.265,-.013,-.018,.006,.018,.027,.002);
      }
    });
    mount('R_Thigh',k=>{
      for(const y of [-.139,-.248]){
        const strap=new T.CylinderGeometry(.126,.125,.033,20,1,true);
        strap.scale(.96,1,1.08);
        k.add(strap,web,-.004,y,0);
      }
      k.box(web,-.117,-.19,.007,.057,.187,.132,.017);
      k.box(shell,-.146,-.146,.007,.022,.067,.13,.009);
      k.box(pad,-.16,-.193,.007,.014,.106,.026,.005);
      k.box(clip,-.169,-.215,.007,.007,.026,.032,.003);
    });
    const {skinIndex,color,uv,position}=body.geometry.attributes;
    for(let i=0;i<color.count;i++){
      const j=skinIndex.getX(i),s=uv.getX(i),t=uv.getY(i);
      if(j<=2){
        const center=t<.375?(s<.75?.625:.875):(s<.625?.5625:.6875);
        const scale=t>=.375?.46:s<.75?.73:.43;
        uv.setX(i,center+(s-center)*scale);
      }else if((j===19||j===37)&&t<.55){
        const center=s<.625?.5625:s<.75?.6875:s<.875?.8125:.9375;
        uv.setX(i,center+(s-center)*.41);
      }
      if(j<=2||j===19||j===37){
        const seam=T.MathUtils.smoothstep(Math.abs(position.getX(i)),.173,.212);
        const shade=1-.72*seam;
        color.setXYZ(i,shade,shade,shade);
      }
      if((j>=8&&j<=18)||(j>=26&&j<=36))color.setXYZ(i,.055,.078,.106);
    }
  }
  function fitSecurity(body){
    aisleBounce(body);
    const gear=assembly(body.getObjectByName('Chest'),.12,.65);
    const cloth=0x25313f,web=0x121b26,clip=0x515d67;
    // Body armour, stitched webbing, chest camera and a shoulder microphone.
    gear.box(cloth,0,-.021,.106,.346,.322,.124,.048);
    gear.box(web,0,-.03,.166,.277,.234,.024,.017);
    for(const s of [-1,1]){
      gear.box(web,s*.124,.104,.102,.073,.17,.081,.019,0,0,s*.08);
      gear.box(clip,s*.124,.089,.145,.058,.024,.012,.004);
      for(let i=0;i<4;i++)gear.box(cloth,s*.069,-.127+i*.029,.18,.125,.017,.009,.003);
    }
    gear.box(web,0,.02,.193,.064,.082,.033,.008);
    for(const s of [-1,1]){
      // Flapped utility pouches with folded gussets, pull tabs and snaps.
      gear.box(web,.099*s,-.087,.198,.081,.125,.052,.012);
      gear.box(cloth,.099*s,-.052,.224,.082,.053,.014,.006);
      gear.box(web,.099*s,-.079,.232,.022,.056,.008,.003);
      gear.add(new T.CylinderGeometry(.006,.006,.004,8),clip,.099*s,-.075,.238,Math.PI/2);
      gear.box(clip,.134*s,.122,.126,.043,.009,.012,.002);
    }
    gear.add(new T.CylinderGeometry(.019,.019,.009,12),clip,0,.036,.214,Math.PI/2);
    gear.add(new T.CylinderGeometry(.013,.013,.012,12),0x071220,0,.036,.217,Math.PI/2);
    gear.box(0xdf6132,.014,-.004,.211,.007,.004,.003,.001);
    gear.box(web,-.128,.095,.164,.064,.083,.04,.012);
    for(let j=0;j<5;j++)gear.box(clip,-.128,.075+j*.009,.185,.042,.003,.003,.001);
    // Wrap the carrier and attached fittings around the ribcage.
    const carrier=gear.done().geometry;
    const p=carrier.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i);
      p.setXYZ(i,x*(1-.19*T.MathUtils.smoothstep(y,.044,.137)),y,
        p.getZ(i)-1.68*x*x-.018*T.MathUtils.smoothstep(y,.042,.145));
    }
    carrier.computeVertexNormals();
    const belt=assembly(body.getObjectByName('Hips'),.14,.56);
    for(const s of [-1,1]){
      belt.box(web,s*.133,.058,.128,.098,.111,.071,.013,0,s*.39);
      belt.box(cloth,s*.137,.081,.151,.096,.048,.037,.01,0,s*.39);
    }
    belt.box(clip,0,.057,.156,.098,.063,.029,.008);
    belt.box(web,0,.057,.172,.079,.043,.012,.005);
    belt.done();
    for(const side of ['L','R']){
      const cuff=assembly(body.getObjectByName(side+'_Hand'),.1,.68);
      cuff.add(new T.CylinderGeometry(.051,.044,.058,16).scale(1,1,.84),web,0,.006,0);
      cuff.box(cloth,0,.007,.037,.046,.023,.008,.003);
      cuff.done();
    }
    const {color,skinIndex,position}=body.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const j=skinIndex.getX(i);
      if(((j>=7&&j<=18)||(j>=25&&j<=36))&&position.getY(i)<.98)color.setXYZ(i,.09,.14,.21);
    }
  }
  function detailRover(rover,head){
    const black=0x11181e,rubber=0x20262a,paint=0xd7dee0,trim=0xf38122,edge=0x86949f;
    const led=rover.children.find(o=>o.material?.isMeshBasicMaterial)?.material;
    const red=head.children[2];
    rover.clear();rover.add(head);head.clear();head.add(red);
    head.position.set(0,1.356,-.12);
    const sensor=assembly(head);
    sensor.add(new T.CylinderGeometry(.146,.205,.12,20),black,0,-.08,0);
    sensor.add(new T.SphereGeometry(.162,20,14),paint,0,.052,0);
    sensor.add(new T.CylinderGeometry(.102,.118,.105,20),black,0,.054,.148,Math.PI/2);
    sensor.add(new T.CylinderGeometry(.068,.081,.026,20),0x26576b,0,.054,.212,Math.PI/2);
    sensor.add(new T.SphereGeometry(.049,16,10),0x081222,0,.054,.214);
    for(const s of [-1,1])sensor.add(new T.CylinderGeometry(.067,.067,.053,16),edge,.151*s,.04,0,0,0,Math.PI/2);
    red.scale.set(.026,.016,.01);red.position.set(.065,.017,.203);
    sensor.done();
    const frame=assembly(rover);
    frame.box(black,0,.505,0,.95,.458,1.8,.1);
    frame.box(paint,0,.894,0,1.07,.42,1.66,.133);
    frame.add(new T.CylinderGeometry(.25,.29,.15,16),black,0,1.155,-.12);
    const low=frame.done();
    // Follow the Blender cowl slopes. The laminated panes share one glossy draw.
    const panes=[];
    function pane(a,b,c,d){panes.push(...a,...b,...c,...a,...c,...d)}
    pane([-.288,.927,.802],[.288,.927,.802],[.229,1.10,.562],[-.229,1.10,.562]);
    pane([.248,.928,-.79],[-.248,.928,-.79],[-.222,1.093,-.614],[.222,1.093,-.614]);
    for(const s of [-1,1])for(const [a,b] of [[-.418,.033],[.122,.389]]){
      pane([s*.557,.914,-a],[s*.557,.914,-b],[s*.459,1.102,-b*.79],[s*.459,1.102,-a*.79]);
    }
    const windshield=new T.BufferGeometry();
    windshield.setAttribute('position',new T.Float32BufferAttribute(panes,3));
    windshield.computeVertexNormals();
    const glassCab=new T.Mesh(windshield,new T.MeshPhysicalMaterial({
      color:0x092234,metalness:.34,roughness:.175,clearcoat:1,envMapIntensity:1.18,side:T.DoubleSide
    }));
    glassCab.name='Patrol / laminated glazing';rover.add(glassCab);
    glassCab.visible=false;
    const strip=new T.Mesh(chamfer(.234,.014,.012,.003),led);
    strip.position.set(0,.741,1.011);rover.add(strip);
    const wheel=assembly(rover,.19,.65);
    // Axle along X. Use one indexed profile and one shared set of tread blocks.
    const profile=[[.17,-.123],[.27,-.143],[.331,-.133],[.365,-.101],[.374,-.071],
      [.374,.071],[.365,.101],[.331,.133],[.27,.143],[.17,.123]];
    wheel.add(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),32),rubber,0,0,0,0,0,-Math.PI/2);
    const block=new T.BoxGeometry(.143,.041,.076);
    for(let j=0;j<24;j++)for(const s of [-1,1]){
      const a=(j+s*.112)*Math.PI/12;
      wheel.add(block,0x303336,s*.069,.369*Math.cos(a),.369*Math.sin(a),a,s*.41,0);
      if(!(j%2))wheel.add(block,0x282b2e,s*.108,.332*Math.cos(a),.332*Math.sin(a),a,0,-s*.65);
    }
    for(const [radius,width,color,n] of [[.185,.247,edge,24],[.153,.261,black,24],[.08,.284,edge,12],[.049,.302,trim,8]]){
      wheel.add(new T.CylinderGeometry(radius,radius,width,n),color,0,0,0,0,0,Math.PI/2);
    }
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      wheel.add(new T.CylinderGeometry(.013,.013,.276,6),paint,0,Math.sin(a)*.115,Math.cos(a)*.115,0,0,Math.PI/2);
    }
    for(const s of [-1,1]){
      wheel.add(new T.TorusGeometry(.213,.009,6,32),0x3b4043,s*.137,0,0,0,Math.PI/2);
      wheel.add(new T.TorusGeometry(.169,.012,6,32),edge,s*.134,0,0,0,Math.PI/2);
      for(let i=0;i<8;i++){
        const a=(i+.5)*Math.PI/4;
        wheel.box(0x63717c,s*.136,.113*Math.cos(a),.113*Math.sin(a),.015,.087,.024,.003,a);
      }
    }
    const prototype=wheel.done();rover.remove(prototype);
    const tires=new T.InstancedMesh(prototype.geometry,prototype.material,4);
    rover.add(tires);
    let roll=0,steer=0;
    rover.userData.roll=(distance,turn=0)=>{
      roll=(roll+distance/.389)%(2*Math.PI);
      steer=(steer+turn*.753/.389)%(2*Math.PI);
      let i=0;
      for(const x of [-.753,.753]){
        matrix.makeRotationX(roll-Math.sign(x)*steer);
        for(const z of [-.575,.575])tires.setMatrixAt(i++,matrix.setPosition(x,.389,z));
      }
      tires.instanceMatrix.needsUpdate=true;
    };
    rover.userData.roll(0);
    props.push({proxy:low,glazing:glassCab,range:lean?13:28,stem:'patrol-07',parent:rover});
  }
  const frustum=new T.Frustum(),prev=new V(999,999,999),dir=new V();
  const sphere=new T.Sphere();
  let zoom=0;
  function visible(c,r,range){
    const dx=c.x-eye.x,dz=c.z-eye.z;
    if(dx*dx+dz*dz>(range+r)**2)return false;
    sphere.center.copy(c);sphere.radius=r+3+.13*Math.max(Math.abs(dx),Math.abs(dz));
    if(!frustum.intersectsSphere(sphere))return false;
    // A ray crossing either sector wall must pass a 16-unit doorway.
    // Enlarge by bounds and hysteresis to preserve the edges of the opening.
    if(eye.x*c.x<0&&Math.abs(Math.abs(eye.z-dz*eye.x/dx)-60)>9+sphere.radius*(1+Math.abs(dz/dx)))return false;
    if(eye.z*c.z<0&&Math.abs(Math.abs(eye.x-dx*eye.z/dz)-60)>9+sphere.radius*(1+Math.abs(dx/dz)))return false;
    return true;
  }
  let proxyCount=0;
  function compact(camera){
    prev.copy(eye);dir.copy(forward);zoom=camera.projectionMatrix.elements[0];
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const {mesh,records,echo} of batches){
      let count=0,changed=false;
      for(const rec of records){
        if(!visible(rec.c,rec.r,rec.range))continue;
        if(records[count].last!==rec.i){
          records[count].last=rec.i;mesh.setMatrixAt(count,rec.a);
          if(rec.color)mesh.setColorAt(count,rec.color);
          changed=true;
        }
        count++;
      }
      mesh.count=count;mesh.visible=count>0;
      if(echo)echo.count=count;
      if(changed){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
    }
    proxyCount=0;
    for(const p of panels)if(visible(p.c,p.r,70)){
      original.setMatrixAt(proxyCount,p.proxy);original.setColorAt(proxyCount++,p.tint);
    }
    original.instanceMatrix.needsUpdate=true;
    if(original.instanceColor)original.instanceColor.needsUpdate=true;
  }
  function prepare(camera,t){
    root.userData.updateFixtureViews(camera);
    camera.updateMatrixWorld();eye.copy(camera.position);camera.getWorldDirection(forward);
    updateProps();
    faceObserver(guard,eye,-Math.PI/2);
    const near=officer?.userData.rig&&eye.distanceToSquared(officer.position)<(officer.visible?24:20)**2;
    if(officer){
      if(!officer.userData.casualty)officer.visible=!!near;
      if(near&&!officer.userData.casualty)officer.userData.animate(eye,t,false,t<officer.userData.talkingUntil);
    }
    guard.visible=guardLoaded&&!near&&!officer?.userData.casualty;
    guardEcho.visible=guardLoaded&&!officer?.userData.casualty;guardEcho.rotation.copy(guard.rotation);
    grid.value=renderer.toneMappingExposure<.8 ? .23 : 1;
    for(const screen of root.userData.stationScreens||[])screen.color.setScalar(grid.value);
    root.userData.cycleFactory?.(eye,t,grid.value>.5);
    root.userData.moduleLine?.(eye,t,grid.value>.5);
    root.userData.cooling?.(eye,t,grid.value>.5);
    if(eye.distanceToSquared(prev)>3.24||forward.dot(dir)<.995||camera.projectionMatrix.elements[0]!==zoom)compact(camera);
    let i=proxyCount;
    for(const {pos,w,h,d,color,s} of tracks){
      s.position.set(pos.x,.042,pos.z);
      matrix.makeScale(w,h,d).setPosition(pos.x,h*.55,pos.z);
      original.setMatrixAt(i,matrix);original.setColorAt(i++,color);
    }
    original.count=i;original.instanceMatrix.needsUpdate=true;original.instanceColor.needsUpdate=true;
    const weld=root.userData.weld;
    arc.visible=!!weld;
    if(weld){
      arc.position.copy(weld);arc.position.y-=.55;
      const a=arc.geometry.attributes.position;
      for(let k=0;k<a.count;k++){
        const f=(t*1.73+k*.618)%1;
        a.setXYZ(k,Math.sin(41*k)*f*1.12,f*(1.2+Math.cos(k)*.7)-2.17*f*f,Math.cos(13*k)*f);
      }
      a.needsUpdate=true;arc.children[0].material.opacity=.72+Math.sin(t*54)*.27;
    }
    const previous=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(target);renderer.render(proxies,camera);
    }finally{renderer.setRenderTarget(previous)}
  }
  function mountMirror(room,wash){root.userData.mountMirror(0,-4.39,1.17,wash,3.42,room)}
  const surfaces=createSurfacePass(T,renderer,lean);
  target.addEventListener("dispose",surfaces.dispose);
  function renderMirrors(room){
    surfaces.hide();
    const visible=bodyView?.visible,rigVisible=playerRig?.visible;hideBody();
    try{
      if((!room||room.userData.mirror)&&root.userData.hcpsRenderMirrors?.(room))return;
      surfaces.render(room||root,room||scene,camera,
        virtual=>reflectPlayer(camera,virtual,0,mgeGait,room),
        ()=>{hideReflection();room?.userData.updateFixtureViews?.(camera)});
    }finally{if(playerRig)playerRig.visible=!!rigVisible;if(bodyView)bodyView.visible=visible}
  }
  let hands;
  function renderPunch(camera,gait){
    if(!gait.strike&&!gait.blade)return;
    hands??=createPunchView(T,assembly,renderer);
    hands(camera,gait);
  }
  return {serviceChest,compressor,fitIntruder,renderPunch,get muzzle(){return playerRig?.visible?playerRig.userData.muzzle:null},get officer(){return officer},hideSurfaces:surfaces.hide,get stalls(){return root.userData.stalls},mountMirror,showBody,hideBody,construct,polish,track,finish,fitTechnician,detailRover,prepare,reflectPlayer,hideReflection,renderMirrors,
    optics:factoryOptics(T,renderer,lean)};
}
// Depth-aware contact shading and light scatter. Factory only, no history buffers.
// Reconstruct view position from depth so the scene needs no normal prepass.
function factoryOptics(T,renderer,lean){
  if(!renderer.capabilities.isWebGL2||!renderer.extensions.has('EXT_color_buffer_float')||
     new URLSearchParams(location.search).get('optics')==='off')return null;
  const main=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
  const low=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
  const lens=new T.OrthographicCamera(-1,1,1,-1,0,1),geo=new T.PlaneGeometry(2,2);
  const u={lit:{value:main.texture},zData:{value:main.depthTexture},scatter:{value:low.texture},
    focal:{value:new T.Vector2()},planes:{value:new T.Vector2()},px:{value:new T.Vector2()}};
  const helpers=`
    varying vec2 uv0;
    uniform highp sampler2D lit,zData,scatter;
    uniform vec2 focal,planes,px;
    float zAt(vec2 uv){
      float d=texture2D(zData,uv).r;
      return planes.x/(1.-d*planes.y);
    }
    vec3 viewAt(vec2 uv){
      float z=zAt(uv);
      return vec3((2.*uv-1.)*focal*z,-z);
    }
    float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
  `;
  function pass(shader,toneMapped=false){
    const material=new T.ShaderMaterial({uniforms:u,toneMapped,precision:'highp',depthTest:false,depthWrite:false,
      vertexShader:'varying vec2 uv0;void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:helpers+shader});
    return new T.Mesh(geo,material);
  }
  const shade=pass(`
    void main(){
      vec3 P=viewAt(uv0);
      vec3 N=normalize(cross(dFdx(P),dFdy(P)));
      float radius=clamp(-.045*P.z,.26,1.55);
      float occ=0.;
      float angle=rand(gl_FragCoord.xy)*6.283;
      vec2 axis=vec2(cos(angle),sin(angle));
      vec3 glow=vec3(0.);
      for(int i=0;i<10;i++){
        float f=(float(i)+.6)/10.;
        axis=mat2(-.7374,.6755,-.6755,-.7374)*axis;
        vec2 offset=axis*f;
        if(-P.z<38.){
          vec3 ray=viewAt(uv0+offset*min(.115,radius/(-2.*P.z))/focal)-P;
          float d=length(ray);
          float horizon=max(0.,dot(N,ray)/max(d,.0001)-.09);
          occ+=horizon*(1.-smoothstep(.0,radius,d));
        }
        vec3 c=texture2D(lit,uv0+offset*px*19.).rgb;
        float brightness=max(c.r,max(c.g,c.b));
        glow+=min(c,vec3(4.))*smoothstep(.98,1.85,brightness);
      }
      gl_FragColor=vec4(glow*.1,max(.43,exp(-.66*occ)));
    }
  `);
  const grainMode=
    new URLSearchParams(location.search).get('mgegrain');

  const useGrain=
    grainMode==='on'||(!lean&&grainMode!=='off');

  const resolve=pass(`
    void main(){
      vec4 a=texture2D(scatter,uv0);
      vec4 b=texture2D(scatter,uv0+px*vec2(1.6,1.6))+
             texture2D(scatter,uv0+px*vec2(-1.6,1.6))+
             texture2D(scatter,uv0+px*vec2(1.6,-1.6))+
             texture2D(scatter,uv0-px*1.6);
      float ao=.38*a.a+.155*b.a;
      vec3 light=texture2D(lit,uv0).rgb;
      vec3 c=light*mix(ao,1.,smoothstep(.45,1.4,max(max(light.r,light.g),light.b)));
      c+=(a.rgb+b.rgb)*.034;
      vec2 v=uv0-.5;
      c*=1.12-.69*dot(v,v);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      ${useGrain?
        'gl_FragColor.rgb+=(rand(gl_FragCoord.xy)-.5)*.009;':
        ''}
    }
  `,true);
  let ok=true;
  return function render(scene,camera){
    if(!ok)return renderer.render(scene,camera);
    const {width:w,height:h}=renderer.domElement;
    const maxPixels=lean?880000:2200000;
    const k=Math.min(1,Math.sqrt(maxPixels/(w*h)));
    const W=Math.max(1,Math.round(w*k)),H=Math.max(1,Math.round(h*k));
    const old=renderer.getRenderTarget();
    try{
      if(main.width!==W||main.height!==H){
        const mobileAA=
          new URLSearchParams(location.search).get('mgeaa')==='2';
        main.samples=lean&&!mobileAA?0:
          Math.min(renderer.capabilities.maxSamples,2);
        main.setSize(W,H);low.setSize(Math.ceil(W/2),Math.ceil(H/2));
        u.px.value.set(1/W,1/H);
      }
      const e=camera.projectionMatrix.elements;
      u.focal.value.set(1/e[0],1/e[5]);u.planes.value.set(camera.near,1-camera.near/camera.far);
      renderer.setRenderTarget(main);renderer.render(scene,camera);
      renderer.setRenderTarget(low);renderer.render(shade,lens);
      renderer.setRenderTarget(old);renderer.render(resolve,lens);
    }catch(error){
      renderer.setRenderTarget(old);ok=false;
      console.warn('Factory optics disabled',error);renderer.render(scene,camera);
    }
  };
}
