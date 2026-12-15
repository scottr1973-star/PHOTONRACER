// Shared, zone-owned office surfaces. One atlas and one light field with no shadow pass.
function officeKit({T,scene,asset,own,surface,part,solids,face,tube}){
  const atlas=asset('images/01_materials/office-surfaces.png');
  function finish(kind,color,roughness){
    const mat=surface(color,atlas,0);
    mat.roughness=roughness;mat.envMapIntensity=.31;
    mat.customProgramCacheKey=()=> 'office-'+kind;
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 vRoom;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 vPiece=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          vPiece=instanceMatrix*vPiece;
        #endif
        vRoom=(modelMatrix*vPiece).xyz;
        #include <project_vertex>
      `);
      const uv={
        wall:'vec2(.004,.004)+.492*vMapUv',
        carpet:'vec2(.504,.504)+.492*fract(vMapUv*vec2(12.,9.))',
        slats:'vec2(.504,.004)+.492*vMapUv',
        wood:'vec2(.004,.504)+.492*vMapUv',
        top:'vec2(.004,.504)+.492*clamp(vec2((p.z-5.08)/5.4,p.x*.42+.5),0.,1.)'
      }[kind];
      shader.fragmentShader='varying vec3 vRoom;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 p=vRoom;
        float x=mod(p.x+5.,10.)-5., z=abs(p.z);
        float side=5.-abs(x);
        vec2 texel=${uv};
        diffuseColor*=texture2D(map,texel);
        // Wall wash, indirect shadow in corners and narrow pools of light from the sconces.
        float edge=min(side,min(abs(z-3.),max(0.,12.-z)));
        float low=smoothstep(.0,.98,p.y),high=smoothstep(0.,.72,4.-p.y);
        float strip=exp(-5.*abs(p.y-3.3));
        float bulb=exp(-3.*pow(abs(mod(z-3.2,4.4)-2.2),2.))*exp(-1.45*abs(p.y-2.15));
        float day=smoothstep(4.8,6.2,z)*(1.-smoothstep(9.2,10.6,z));
        float sunRay=day*(.55+.45*smoothstep(-.75,.75,sin(17.*(p.x+.21*p.z+1.38*p.y))));
        ${kind==='wall'||kind==='slats'?`
          diffuseColor.rgb*=.41+.42*high*low;
          diffuseColor.rgb+=vec3(.74,.41,.16)*(strip*.3+bulb*.36);
          diffuseColor.rgb*=.63+.37*smoothstep(0.,.92,min(abs(z-3.),12.-z));
        `:kind==='carpet'?`
          diffuseColor.rgb*=.51+.41*smoothstep(.0,.87,edge);
          diffuseColor.rgb+=vec3(.12,.128,.146)*sunRay*exp(-.49*abs(x-3.6));
        `:kind==='top'?`
          float across=1.-smoothstep(.5,1.28,abs(p.x));
          diffuseColor.rgb*=.76+.33*across+.19*day;
          diffuseColor.rgb+=vec3(.093,.089,.084)*sunRay*exp(-.84*abs(x-1.));
        `:''}
      `);
      if(kind==='top')shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eye=normalize(cameraPosition-p);
        vec3 reflection=reflect(-eye,vec3(0,1,0));
        vec2 hit=p.xz+reflection.xz*(2.48/max(.06,reflection.y));
        float bar=exp(-1.55*hit.x*hit.x)*exp(-.52*pow(max(0.,abs(hit.y-7.8)-1.82),2.));
        outgoingLight+=vec3(1.,.86,.66)*bar*.17;
        outgoingLight+=vec3(.08,.096,.12)*pow(1.-max(0.,eye.y),3.)*day;
        #include <opaque_fragment>
      `);
    };
    return mat;
  }
  const wall=finish('wall',0xfaf7ee,.92),carpet=finish('carpet',0xbbc8d9,.98);
  const wood=finish('wood',0xffffff,.46),slats=finish('slats',0xe9e6dc,.81);
  const top=finish('top',0xffecdb,.33);
  const leather=surface(0x262522,null,.04),brass=surface(0xc69651,null,.68);
  const linen=surface(0xf9f6e9,null,0),coffee=surface(0x271508,null,0),paper=surface(0xdce5e8,null,0);
  const lamp=own(new T.MeshBasicMaterial({color:0xffe8bf,toneMapped:false}));
  const {chair,shadow,update}=officeSeating({T,scene,asset,own,part,solids});
  function accents(c,s,i){
    for(const q of [-1,1]){
      const x=c+q*4.83;
      part(x,.09,s*7.51,.16,.18,8.74,wood);
      part(x,3.49,s*7.51,.21,.33,8.74,wood);
      part(x-q*.08,3.31,s*7.51,.07,.038,8.64,lamp);
      if(i===0&&q===-1)continue;
      for(const z of [4.27,10.69]){
        part(x,1.76,z*s,.126,3.13,1.41,slats);
        part(x-q*.1,2.11,z*s,.13,.79,.19,brass);
        part(x-q*.19,2.11,z*s,.09,.69,.145,lamp);
      }
    }
  }
  function boardroom(){
    // Bevel the tabletop in actual world units. Keep a continuous grain over rounded corners.
    const shape=new T.Shape(),w=1.04,l=2.57,r=.295;
    shape.moveTo(-w+r,-l);shape.lineTo(w-r,-l);shape.quadraticCurveTo(w,-l,w,-l+r);
    shape.lineTo(w,l-r);shape.quadraticCurveTo(w,l,w-r,l);shape.lineTo(-w+r,l);
    shape.quadraticCurveTo(-w,l,-w,l-r);shape.lineTo(-w,-l+r);shape.quadraticCurveTo(-w,-l,-w+r,-l);
    const slab=own(new T.ExtrudeGeometry(shape,{depth:.053,bevelEnabled:true,bevelThickness:.016,bevelSize:.016,bevelSegments:4,curveSegments:10}));
    slab.rotateX(-Math.PI/2);
    part(0,.725,7.78,1,1,1,top,false,slab);
    solids.push({softFootprint:true,minX:-1.06,maxX:1.06,minZ:5.19,maxZ:10.37});
    shadow(0,.012,7.78,3.4,7.42);
    for(const z of [6.16,9.4]){
      part(0,.36,z,1.39,.69,.48,wood);
      part(0,.064,z,1.56,.078,.58,leather);
      part(0,.117,z,1.41,.018,.51,brass);
      shadow(0,.02,z,2.54,1.47);
    }
    part(0,.675,7.78,1.72,.085,4.47,leather);
    part(0,.798,7.78,.145,.009,3.77,brass);
    part(0,.804,7.78,.128,.008,3.75,leather);
    for(const z of [6.56,8.99]){
      part(0,.817,z,.26,.024,.53,leather);
      for(const side of [-1,1])part(side*.087,.831,z,.013,.005,.39,brass);
    }
    const handle=own(new T.TorusGeometry(.036,.009,8,16));
    for(const [x,z] of [[.64,5.98],[-.64,8.52],[.64,9.41]]){
      shadow(x,.797,z,.75,.94);
      part(x,.806,z,.42,.018,.58,leather);
      part(x,.819,z,.31,.012,.41,paper);
      for(let j=0;j<7;j++)part(x+.09-j*.032,.826,z,.004,.0015,.255-j%3*.042,leather);
      part(x,.83,z+.231,.25,.011,.012,brass);
      const u=x*.61,v=z-.35;
      shadow(u,.797,v,.26,.26);
      part(u,.86,v,.109,.124,.109,linen,false,tube);
      part(u,.923,v,.096,.003,.096,coffee,false,tube);
      part(u+.052,.857,v,1,1,1,linen,false,handle);
    }
    for(const x of [-1.51,1.51])for(const z of [5.97,7.17,8.37,9.57])chair(x,z,-Math.sign(x)*Math.PI/2);
    for(const side of [-1,1]){
      part(side*3.2,.09,3.17,3.35,.18,.1,wood);
      part(side*3.2,3.5,3.19,3.35,.32,.13,wood);
      part(side*1.57,1.5,3.18,.18,3,.13,wood);
    }
    part(0,3.41,3.17,3.26,1.18,.1,slats);
    // Warm pools around the display and a suspended light above the table.
    part(0,1.97,11.74,8.96,3.76,.22,slats);
    part(0,2.12,11.53,4.9,2.52,.17,leather);
    for(const x of [-1.68,1.68])part(x,3.54,7.8,.019,.89,.019,leather);
    part(0,3.04,7.8,3.78,.108,.23,leather);
    part(0,2.98,7.8,3.64,.026,.185,lamp);
    part(0,.39,11.24,5.74,.73,.64,wood,true);
    part(0,.77,11.24,5.79,.053,.67,leather);
    for(const x of [-1.85,-.94,0,.94,1.85])part(x,.39,10.916,.018,.64,.017,leather);
  }
  return {wall,wood,carpet,chair,shadow,accents,boardroom,update};
}

function officeSeating({T,scene,asset,own,part,solids}){
  const chairMap=asset('images/06_props/interiors/executive-chair.png');
  const fabric=own(new T.MeshBasicMaterial({map:chairMap,alphaTest:.55,toneMapped:false}));
  const shadows=document.createElement('canvas');shadows.width=shadows.height=128;
  const ctx=shadows.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'#080603da');grad.addColorStop(.48,'#0806038a');grad.addColorStop(1,'#08060300');
  ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
  const shade=own(new T.MeshBasicMaterial({map:own(new T.CanvasTexture(shadows)),transparent:true,depthWrite:false}));
  const quad=own(new T.PlaneGeometry());
  function shadow(x,y,z,w,d){part(x,y,z,w,d,1,shade,false,quad,-Math.PI/2)}
  const chairs=[];
  function chair(x,z,heading){
    const geo=own(new T.PlaneGeometry(1.36,1.36)),m=new T.Mesh(geo,fabric);
    m.position.set(x,.647,z);scene.add(m);
    solids.push({softFootprint:true,minX:x-.33,maxX:x+.33,minZ:z-.33,maxZ:z+.33});
    shadow(x,.017,z,1.67,1.43);shadow(x,.019,z-.02,1.05,.86);
    let last=-99;
    chairs.push(()=>{
      const view=Math.atan2(camera.position.x-x,camera.position.z-z);
      m.rotation.y=view;
      const delta=Math.atan2(Math.sin(heading-view),Math.cos(heading-view));
      const k=Math.round(delta*4/Math.PI);
      if(k===last)return;
      last=k;
      const frame=Math.abs(k),uv=geo.attributes.uv;
      for(let j=0;j<4;j++){
        const u=(j%2)^(k<0?1:0);
        uv.setXY(j,(frame%3+.006+.988*u)/3,1-(Math.floor(frame/3)+.006+(j<2?0:.988))/2);
      }
      uv.needsUpdate=true;
    });
  }
  return {chair,shadow,update(){for(const orient of chairs)orient()}};
}
