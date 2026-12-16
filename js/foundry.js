// Moonskai / factory rendering. Geometry stays in the factory layer.
// A low resolution, unlit proxy scene supplies the floor with moving reflections.
// A roller indexes the module under the vertical press, holds, then backs out.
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
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  for(const [i,{a,b,c,lower,upper,tool,product,travel}] of cells.entries()){
    const l=a.distanceTo(b),r=b.distanceTo(c),joint=b.clone(),tip=c.clone(),cart=c.clone();
    const start=Math.atan2(b.y-a.y,b.x-a.x),end=Math.atan2(c.y-b.y,c.x-b.x);
    cells[i].step=time=>{
      const t=(time+i*1.37)%6;
      const feed=1-smooth(t/1.45)+smooth((t-4.45)/1.55);
      const down=smooth((t-1.55)/1.03)-smooth((t-3.25)/1.02);
      cart.x=c.x+feed*travel;
      tip.x=c.x-.52*(1-down);
      tip.y=c.y+.42*(1-down);
      const dx=tip.x-a.x,dy=tip.y-a.y,d=Math.hypot(dx,dy);
      const angle=Math.atan2(dy,dx)+Math.acos(Math.max(-1,Math.min(1,(d*d+l*l-r*r)/(2*d*l))));
      joint.set(a.x+l*Math.cos(angle),a.y+l*Math.sin(angle),a.z);
      pose(lower,angle-start,a,a);
      pose(upper,Math.atan2(tip.y-joint.y,tip.x-joint.x)-end,b,joint);
      pose(tool,0,c,tip);
      pose(product,0,c,cart);
    };
  }
  root.userData.cycleFactory=(eye,time,power)=>{
    let active=false;
    for(const cell of cells)if(eye.distanceToSquared(cell.a)<65*65){
      active=true;
      if(power||!moving.visible)cell.step(time);
    }
    moving.visible=active;
  };
}
function createFoundry(T,root,renderer,scene){
  const V=T.Vector3, matrix=new T.Matrix4(), eye=new V(), forward=new V();
  const proxies=new T.Scene(), glass=new T.Group(), batches=[], halos=[], tracks=[];
  proxies.background=new T.Color(0x121d2a);
  glass.scale.y=-1;glass.position.y=-.07;proxies.add(glass);
  const lean=matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency<=4;
  const target=new T.WebGLRenderTarget(lean?256:448,lean?144:252,{stencilBuffer:false});
  const grid={value:1}, field={value:null};
  const unit=new T.BoxGeometry(),plane=new T.PlaneGeometry();
  const silhouette=new T.MeshBasicMaterial({color:0xffffff});
  const fixtures=[], glints=[], panels=[];
  let playerRig,mirrorRig;
  let chamfer,shadow,original,guard,guardEcho,portrait,bodyView,patrol,arc,arcMat;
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
        float shine=(.06+.22*fresnel)*(1.-.65*factoryRough);
        outgoingLight*=vec3(.36,.47,.58)*(.22+footprint*1.48);
        outgoingLight+=footprint*vec3(.045,.065,.085);
        outgoingLight=mix(outgoingLight,mirror*(.58+.42*mgePower),shine);
        outgoingLight+=factoryLightColor*factoryReflection*mgePower*.42;
        `);
    };
    mat.customProgramCacheKey=()=> 'mge-floor-r01';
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
      skin(0,-50+s*.421,.578,-56,1.27,.91,s*Math.PI/2);
      skin(1,-55+s*.411,.94,-41,1.27,1.49,s*Math.PI/2);
      for(const z of [-.39,.39])box(s5Dark,-50,1.175,-56+z,.79,.048,.108);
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
    // MGE-R04.W: Exterior glazing only.
    for(const q of sectors){
      const display=panel(q),blue=q.id==='Q1'||q.id==='Q3',accent=blue?ice:amber;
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
            bar(hot,u,6.31,0,.18,.08,6.56);
            if(Math.abs(u)===19)for(let k=0;k<6;k++){
              let v=-9+k*3;
              span(pos(u-.43,6.48,v),pos(u-.43,5.88,v+1.5),.046,s5Dark);
              span(pos(u-.43,5.88,v+1.5),pos(u-.43,6.48,v+3),.046,s5Dark);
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
          if(dx!==-24){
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
          // Socket reduces the apparent gap between the rotor and its bed.
          const cx=x+w*.11,cz=z-d*.12;
          for(const s of [-1,1]){
            box(arsFrame,cx+s*.78,1.44,cz,.28,.41,1.04);
            box(s5Bright,cx+s*.78,1.53,cz,.3,.055,1.11);
            for(let j=0;j<8;j++){
              const a=j*Math.PI*.25;
              batch(pipeX,arsWorn,cx+s*.917,1.835+Math.sin(a)*.376,cz+Math.cos(a)*.376,.062,.067,.067);
            }
          }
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
        fixtures.push([x,0,z,'#f2b17a',9]);
        if(dx===24)glints.push(new V(x+.6,2.14,z-.3));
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
    glimmer.scale.set(2.4,2.4,1);arc.add(glimmer);
    const contact=atlas(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      for(const [t,a] of [[0,1],[.35,.98],[.54,.77],[.78,.23],[1,0]])g.addColorStop(t,'rgba(0,0,0,'+a+')');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    shadow=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,color:0});
    shadow.opacity=.96;
    obstacle('guard-station',-40,-55,.64,.64);
    arsGroundShade(-40,-55,1.52,1.12);
    const sheet=new T.TextureLoader().load('images/07_character_references/moonskai-shift.png',()=>{
      guard.visible=true;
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
      root.add(playerRig,mirrorRig);
    }).catch(e=>console.warn('Player photo fallback',e));
    const actionMap=new T.TextureLoader().load('images/07_character_references/player-action.png');
    actionMap.colorSpace=T.SRGBColorSpace;
    bodyView=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:actionMap,alphaTest:.45,toneMapped:false}));
    bodyView.frustumCulled=false;bodyView.visible=false;root.add(bodyView);
    guard=character(1);guard.position.set(-40,-.085,-55);
    guardEcho=guard.clone();glass.add(guardEcho);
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

  function reflectPlayer(camera,virtual,mirror,gait,room){
    (room||root).userData.updateFixtureViews?.(virtual);
    if(room)room.add(portrait);
    const body=portrait;
    body.visible=guard.visible;
    body.position.copy(city.walkPos);
    body.position.y=mirror.floorY;
    camera.getWorldDirection(forward);
    faceObserver(body,virtual.position,
      Math.atan2(forward.x,forward.z));

    if(mirrorRig){
      body.visible=false;
      if(mirrorRig.parent!==(room||root))(room||root).add(mirrorRig);
      mirrorRig.position.copy(body.position);
      mirrorRig.userData.pose(gait,city.yaw,deck.crouch);
      mirrorRig.visible=guard.visible;
    }
    let headY;
    if(body.visible){
      const col=Math.abs(body.userData.key||0);
      const bounds=portraitBounds(body)[col];
      const [feet,head]=bounds;
      const scale=1/Math.max(.5,head-feet);

      body.scale.set(.98*scale,1.98*scale,1);
      body.position.y=mirror.floorY-feet*body.scale.y;
      posePortrait(body,bounds,gait);

      headY=body.position.y+head*body.scale.y;
    }else if(mirrorRig?.visible){
      headY=mirror.floorY+mirrorRig.geometry.boundingBox.max.y-(deck.crouch?.39:0);
    }
    if(headY!==undefined){
      if(!mirror.physical&&new URLSearchParams(location.search).get('mirror')!=='physical'){
        const distance=Math.max(.08,camera.position.x-mirror.x);
        const coverage=T.MathUtils.clamp(.52+1.62/distance,.82,2.85);
        const height=(headY-mirror.floorY)*.5/coverage;
        const width=height*mirror.width/mirror.height;
        // Keep the face inside the visible aperture even above a tall sink.
        const framing=T.MathUtils.smoothstep(distance,1.05,3.5);
        const close=T.MathUtils.clamp((camera.position.y+.36-mirror.y)/mirror.height,-.08,.34);
        const cy=(headY+camera.position.y)*.5-height*T.MathUtils.lerp(close,.44,framing);
        const cz=camera.position.z+
          (mirror.z-camera.position.z)*width/mirror.width;
        const k=virtual.near/distance;

        virtual.projectionMatrix.makePerspective(
          (cz-width*.5-camera.position.z)*k,
          (cz+width*.5-camera.position.z)*k,
          (cy+height*.5-camera.position.y)*k,
          (cy-height*.5-camera.position.y)*k,
          virtual.near,virtual.far
        );
        virtual.projectionMatrixInverse
          .copy(virtual.projectionMatrix).invert();
      }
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
        for(const spread of [2,1,.5,.25]){
          c.fillStyle='rgba(1,5,12,.28)';
          c.fillRect(b.minX-spread,b.minZ-spread,b.maxX-b.minX+2*spread,b.maxZ-b.minZ+2*spread);
        }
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
  function detailRover(rover,head){
    const deck=assembly(rover),sensor=assembly(head);
    const black=0x121c24,paint=0xd2dbdb,trim=0xff9b2b,edge=0x80909c;
    const led=rover.children.find(o=>o.material?.isMeshBasicMaterial)?.material;
    const red=head.children[2];
    // Keep the existing articulated scanner and lamp, replace the flat hull.
    for(const child of [...rover.children])if(child!==head&&!child.material?.isMeshBasicMaterial)rover.remove(child);
    for(const child of [...head.children])if(child!==red)head.remove(child);
    deck.box(black,0,.38,0,1.27,.41,1.84,.12);
    deck.box(paint,0,.693,0,1.52,.48,1.88,.115);
    deck.box(black,0,.91,-.04,1.3,.15,1.47,.055);
    deck.box(edge,0,.986,-.04,1.13,.055,1.34);
    deck.add(new T.CylinderGeometry(.27,.34,.15,24),black,0,1.063,-.12);
    deck.add(new T.CylinderGeometry(.275,.275,.04,24),trim,0,1.105,-.12);
    for(const s of [-1,1]){
      deck.box(black,s*.412,1.017,.26,.23,.024,.54);
      for(let j=0;j<8;j++)deck.box(edge,s*.412,1.035,.04+j*.062,.21,.022,.031,.005,-.28);
      deck.box(trim,s*.423,1.019,-.39,.053,.014,.34,.005);
    }
    deck.box(black,.4,1.19,-.56,.034,.49,.034);
    const tire=new T.TorusGeometry(.213,.099,8,24),hub=new T.CylinderGeometry(.163,.163,.24,18);
    const bolt=new T.CylinderGeometry(.016,.016,.02,6);
    for(const s of [-1,1]){
      deck.box(black,0,.53,s*.933,1.32,.19,.15,.042);
      deck.box(black,0,.74,s*.942,1.14,.14,.045);
      deck.box(black,s*.76,.705,0,.035,.25,1.32);
      deck.box(trim,s*.784,.785,0,.02,.039,1.25);
      for(let j=-3;j<=3;j++)deck.box(edge,s*.786,.666,j*.068,.025,.122,.026,.004,-.33);
      for(const z of [-.572,.572]){
        deck.add(tire,black,.745*s,.31,z,0,Math.PI/2);
        deck.add(hub,edge,.751*s,.31,z,0,0,Math.PI/2);
        deck.box(paint,s*.729,.65,z,.39,.135,.79,.061);
        deck.box(black,s*.739,.587,z,.38,.057,.74);
        deck.add(new T.CylinderGeometry(.112,.112,.023,16),black,.878*s,.31,z,0,0,Math.PI/2);
        deck.add(new T.CylinderGeometry(.059,.059,.028,8),trim,.894*s,.31,z,0,0,Math.PI/2);
        for(let i=0;i<6;i++)deck.add(bolt,paint,.885*s,.31+Math.cos(i*1.047)*.133,z+Math.sin(i*1.047)*.133,0,0,Math.PI/2);
        for(let j=0;j<14;j++){
          const a=j*Math.PI/7;
          deck.box(0x29343d,.744*s,.31+Math.cos(a)*.306,z+Math.sin(a)*.306,.226,.025,.067,.006,a);
        }
      }
      if(led){const strip=new T.Mesh(chamfer(1.02,.044,.02,.005),led);strip.position.set(0,.75,s*.969);rover.add(strip)}
    }
    sensor.box(paint,0,.038,0,.82,.34,.6,.09);
    sensor.box(black,0,.028,.285,.715,.22,.08,.038);
    sensor.box(trim,0,.164,0,.835,.036,.43);
    red.position.z=.331;
    deck.done();sensor.done();
    const decal=atlas(512,128,(c,w,h)=>{
      c.fillStyle='#13202d';c.fillRect(0,0,w,h);c.fillStyle='#e9f5ff';c.font='900 78px Arial';c.fillText('MSK  07',28,94);
      c.fillStyle='#ff932e';c.fillRect(406,12,28,104);c.fillRect(449,12,28,104);
    });
    const badge=new T.MeshBasicMaterial({map:decal});
    for(const s of [-1,1]){
      const panel=new T.Mesh(plane,badge);panel.position.set(.777*s,.736,.425);panel.scale.set(.38,.095,1);panel.rotation.y=s*Math.PI/2;rover.add(panel);
    }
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
    faceObserver(guard,eye,-Math.PI/2);
    guardEcho.visible=guard.visible;guardEcho.rotation.copy(guard.rotation);
    grid.value=renderer.toneMappingExposure<.8 ? .23 : 1;
    root.userData.cycleFactory?.(eye,t,grid.value>.5);
    if(eye.distanceToSquared(prev)>3.24||forward.dot(dir)<.995||camera.projectionMatrix.elements[0]!==zoom)compact(camera);
    let i=proxyCount;
    for(const {pos,w,h,d,color,s} of tracks){
      s.position.set(pos.x,.042,pos.z);
      matrix.makeScale(w,h,d).setPosition(pos.x,h*.55,pos.z);
      original.setMatrixAt(i,matrix);original.setColorAt(i++,color);
    }
    original.count=i;original.instanceMatrix.needsUpdate=true;original.instanceColor.needsUpdate=true;
    const active=eye.x>0?1:0;
    arc.position.copy(glints[active]);
    arc.visible=grid.value>.5&&eye.distanceToSquared(arc.position)<2304&&t%3.2<1.26;
    if(arc.visible){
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
        virtual=>reflectPlayer(camera,virtual,{physical:true,floorY:0},mgeGait,room),
        ()=>{hideReflection();room?.userData.updateFixtureViews?.(camera)});
    }finally{if(playerRig)playerRig.visible=!!rigVisible;if(bodyView)bodyView.visible=visible}
  }
  return {hideSurfaces:surfaces.hide,get stalls(){return root.userData.stalls},mountMirror,showBody,hideBody,construct,polish,track,finish,detailRover,prepare,reflectPlayer,hideReflection,renderMirrors,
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
        glow+=clamp(c-.52,0.,4.);
      }
      gl_FragColor=vec4(glow*.1,exp(-.57*occ));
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
      c+=(a.rgb+b.rgb)*.049;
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
