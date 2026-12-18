// One physical hull keeps the parked, driving and chase silhouettes registered.
function buildShip(colorHex,own=resource=>resource){
  const g = new THREE.Group();

  const armor=new THREE.MeshPhysicalMaterial({
    clearcoat:.52,clearcoatRoughness:.21,
    color:0x8c9da9, metalness:0.68, roughness:0.34,
    envMapIntensity:1.25
  });
  const titanium=new THREE.MeshStandardMaterial({
    color:0xc0cad2, metalness:0.72, roughness:0.28,
    envMapIntensity:1.3
  });
  const carbon=new THREE.MeshStandardMaterial({
    color:0x26303c, metalness:0.24, roughness:0.48,
    envMapIntensity:0.8
  });
  const glass=new THREE.MeshPhysicalMaterial({
    color:0x102635, metalness:0.38, roughness:0.17,
    clearcoat:1, clearcoatRoughness:0.08,
    envMapIntensity:1.15
  });
  const neon=new THREE.MeshBasicMaterial({color:colorHex,toneMapped:false});
  const core=new THREE.MeshBasicMaterial({
    color:new THREE.Color(colorHex).lerp(new THREE.Color(0xffffff),0.65)
  });
  const seam=new THREE.MeshStandardMaterial({
    color:0x080c12, roughness:0.7
  });

  g.userData.armor=armor;
  g.userData.armorColor=armor.color.clone();

  const exhaustMaterial=new THREE.ShaderMaterial({
    uniforms:{
      uTime:{value:0},
      uBoost:{value:0},
      uColor:{value:new THREE.Color(colorHex)}
    },
    vertexShader:`
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader:`
      uniform float uTime;
      uniform float uBoost;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main(){
        float fade=pow(max(0.0,1.0-vUv.y),1.8);
        float pulse=0.84+0.16*sin(vUv.y*24.0-uTime*25.0);
        vec3 hot=mix(uColor,vec3(1.0),0.55*fade);
        gl_FragColor=vec4(hot,fade*pulse*(0.36+0.32*uBoost));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent:true,
    depthWrite:false,
    blending:THREE.AdditiveBlending,
    side:THREE.DoubleSide
  });
  g.userData.exhaustMaterial=exhaustMaterial;
  g.userData.exhausts=[];

  function mesh(geometry, material, x=0, y=0, z=0){
    const obj = new THREE.Mesh(material===exhaustMaterial?own(geometry):geometry,own(material));
    obj.position.set(x,y,z);
    g.add(obj);
    return obj;
  }

  function box(w,h,d,x,y,z,material){
    return mesh(
      new THREE.BoxGeometry(w,h,d),
      material,x,y,z
    );
  }

  function loft(rings, material, smooth=false){
    const positions = [];
    const count = rings[0].length;

    function triangle(a,b,c){
      positions.push(...a,...b,...c);
    }

    for(let j=0;j<rings.length-1;j++){
      for(let i=0;i<count;i++){
        const k = (i+1)%count;
        triangle(rings[j][i],rings[j][k],rings[j+1][k]);
        triangle(rings[j][i],rings[j+1][k],rings[j+1][i]);
      }
    }

    for(let i=1;i<count-1;i++){
      triangle(rings[0][0],rings[0][i+1],rings[0][i]);
      const end = rings[rings.length-1];
      triangle(end[0],end[i],end[i+1]);
    }

    const geo = new THREE.BufferGeometry();

    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions,3)
    );

    geo.computeVertexNormals();
    if(smooth){
      const normals=geo.attributes.normal;
      const sums=new Map(),keys=[];
      const normal=new THREE.Vector3();
      for(let i=0;i<normals.count;i++){
        // Average along a panel, preserving creases across adjoining panels.
        const face=Math.floor(i/6);
        const key=positions.slice(i*3,i*3+3).join(',')+
          (smooth==='axial'?':'+(face<(rings.length-1)*count?face%count:'end'):'');
        keys.push(key);
        if(!sums.has(key))sums.set(key,new THREE.Vector3());
        sums.get(key).add(normal.fromBufferAttribute(normals,i));
      }
      for(const n of sums.values())n.normalize();
      keys.forEach((key,i)=>{
        const n=sums.get(key);
        normals.setXYZ(i,n.x,n.y,n.z);
      });
    }
    geo.computeBoundingSphere();

    return mesh(geo,material);
  }

  function section(z,w,b,t,x=0){
    const bevel=Math.min(.07,(t-b)*.38);
    return [
      [x-w*0.72,b,z],
      [x+w*0.72,b,z],
      [x+w,b+bevel,z],
      [x+w,t-bevel,z],
      [x+w*0.72,t,z],
      [x-w*0.72,t,z],
      [x-w,t-bevel,z],
      [x-w,b+bevel,z]
    ];
  }

  function canopy(z,width,bottom,top){
    const points=[];
    for(let i=0;i<=15;i++){
      const angle=i*Math.PI/15;
      points.push([width*Math.cos(angle),bottom+(top-bottom)*Math.sin(angle),z]);
    }
    return points;
  }

  function panel(points,thickness,material){
    const low = points.map(
      p=>[p[0],p[1]-thickness,p[2]]
    );

    const high = points.map(
      p=>[p[0],p[1],p[2]]
    );

    return loft([low,high],material);
  }

  function strip(points,width,material){
    for(let i=0;i<points.length-1;i++){
      const a = new THREE.Vector3(...points[i]);
      const b = new THREE.Vector3(...points[i+1]);
      const delta = b.clone().sub(a);

      const light = mesh(
        new THREE.BoxGeometry(
          width,width,delta.length()+0.012
        ),
        material
      );

      light.position.copy(a).add(b).multiplyScalar(0.5);

      light.quaternion.setFromUnitVectors(
        new THREE.Vector3(0,0,1),
        delta.normalize()
      );
    }
  }

  /* Low-profile structural underbody */

  loft([
    section(-1.66,0.09,0.11,0.26),
    section(-1.10,0.40,0.08,0.30),
    section(-0.10,0.62,0.06,0.34),
    section( 0.90,0.65,0.06,0.34),
    section( 1.46,0.48,0.10,0.29)
  ],carbon);

  /* Sculpted primary metallic chassis */

  loft(fair([
    [-1.72,.174,.175,.293],[-1.38,.27,.18,.37],[-.78,.44,.17,.49],
    [0,.59,.16,.55],[.74,.63,.16,.53],[1.35,.48,.18,.40]
  ],3).map(row=>section(...row)),armor,'axial');

  /* Raised armored nose */

  panel([
    [-0.168,0.30,-1.73],
    [ 0.168,0.30,-1.73],
    [ 0.30,0.48,-0.65],
    [-0.30,0.48,-0.65]
  ],0.045,titanium);

  // Cyan turntable (new assets, clip 12). Nose, windscreen, brow, roof,
  // rear glass and the two jet shoulders are measured in the same Z frame.
  // Sample a continuous curve instead of letting long flat facets catch the lights.
  function fair(rows,segments=4){
    const result=[];
    for(let i=0;i<rows.length-1;i++){
      const p=rows[Math.max(0,i-1)],a=rows[i],b=rows[i+1],q=rows[Math.min(rows.length-1,i+2)];
      for(let j=0;j<segments;j++){
        const t=j/segments;
        result.push(a.map((v,k)=>{
          const d=b[k]-v,prev=v-p[k],next=q[k]-b[k];
          const m=prev*d>0?2*prev*d/(prev+d):0;
          const n=next*d>0?2*next*d/(next+d):0;
          return v+d*t*t*(3-2*t)+t*(1-t)*((1-t)*m-t*n);
        }));
      }
    }
    result.push(rows[rows.length-1]);return result;
  }
  const hood=fair([
    [-1.3,.108,.36,.384],[-1.09,.202,.415,.493],[-.79,.272,.465,.637],
    [-.42,.327,.508,.782],[-.10,.365,.534,.883],[.21,.379,.55,.921],
    [.49,.37,.546,.9],[.73,.34,.513,.827],[.96,.296,.476,.704],
    [1.18,.24,.412,.554],[1.26,.197,.397,.462]
  ]);
  loft(hood.map(row=>canopy(...row)),glass,true);

  for(const s of [-1,1]){
    // Rolled glazing gasket and silver roof arch.
    const rail=(angle,lo,hi,width,mat)=>strip(hood.slice(lo,hi).filter((_,i)=>i%2===0)
      .map(([z,w,b,t])=>[s*w*Math.cos(angle),b+(t-b)*Math.sin(angle)+.006,z]),width,mat);
    rail(.28,0,41,.039,carbon);
    rail(.47,12,41,.024,titanium);
    rail(.18,8,25,.013,neon);

    // Sectioned pontoons wrap the motor housings. Each cross-section shares
    // its edges with the next so the top cannot cut through the side.
    const stations=fair([
      [-1.17,.26,.37,.154,.322],[-.79,.33,.636,.105,.378],
      [-.29,.39,.932,.084,.417],[.22,.41,1.108,.079,.44],
      [.65,.43,1.206,.073,.451],[1.03,.45,1.207,.082,.438],
      [1.34,.49,1.108,.102,.409],[1.48,.56,.888,.138,.366]
    ],3);
    function pod(z,a,b,y,h){
      const w=b-a;
      const ring=[[a,y],[a+w*.79,y],[b,y+(h-y)*.38],[b,h-Math.min(.059,(h-y)*.32)],
        [b-w*.12,h],[a,h+.042]].map(([x,v])=>[s*x,v,z]);
      return s>0?ring:ring.reverse();
    }
    loft(stations.map(row=>pod(...row)),carbon,'axial');
    loft(stations.map(([z,a,b,y,h])=>pod(z,a,b+.009,h-.062,h+.027)),armor,'axial');
    strip(stations.slice(6,19).map(([z,a,b,y,h])=>[s*(b+.009),h-.047,z]),.018,titanium);
    strip([[s*.179,.303,-1.624],[s*.306,.285,-1.19],[s*.6,.248,-.802],
      [s*.927,.235,-.29]],.024,neon);
    strip([[s*.178,.304,-1.624],[s*.263,.393,-1.22],[s*.428,.511,-.61],
      [s*.532,.558,.01],[s*.533,.563,.5],[s*.387,.506,.946]],.049,titanium);

    /* Recessed lateral intake housing */

    box(
      0.32,0.11,0.44,
      s*0.68,0.448,0.33,carbon
    );

    for(let i=0;i<5;i++){
      box(
        0.29,0.025,0.026,
        s*0.68,0.508,0.17+i*0.075,
        titanium
      );
    }

    /* Independent rear propulsion housing */

    const x = s*0.514;

    loft([
      section(0.42,0.16,0.13,0.38,x),
      section(0.82,0.25,0.10,0.47,x),
      section(1.30,0.345,0.048,0.579,x),
      section(1.58,0.323,0.058,0.536,x)
    ],armor);

    // Octagonal shoulders, cyan rings and a dark nozzle throat.
    const nozzle=(inner,outer,z,material)=>{
      const band=mesh(new THREE.RingGeometry(inner,outer,8,1,Math.PI/8),material,x,.29,z);
      band.scale.set(1.31,.98,1);
    };
    nozzle(.188,.247,1.588,carbon);
    nozzle(.159,.188,1.606,titanium);
    nozzle(.137,.159,1.622,neon);
    nozzle(0,.137,1.619,seam);
    for(const y of [.247,.29,.333])box(.163,.009,.013,x,y,1.63,core);

    const exhaustGeo=new THREE.CylinderGeometry(0.025,0.115,0.9,16,1,true);
    exhaustGeo.rotateX(Math.PI/2);
    exhaustGeo.translate(0,0,0.45);
    const plume=mesh(exhaustGeo,exhaustMaterial,x,0.28,1.64);
    g.userData.exhausts.push(plume);

    // Clip 12 only. One swept foil per side, with a flush tracer on its outer face.
    const foil=fair([
      [.43,.895,.59,1.254,.084],[.53,.945,.786,1.27,.069],
      [.73,1.057,1.074,1.431,.046],[.81,1.12,1.19,1.504,.022]
    ],3);
    const blade=loft(foil.map(([y,x,a,b,r])=>[
      [s*x,y,a],[s*(x+r),y,a+.076],[s*(x+r),y,b-.04],
      [s*x,y,b],[s*(x-r),y,b-.04],[s*(x-r),y,a+.076]
    ]).map(row=>s>0?row.reverse():row),carbon,'axial');
    (g.userData.fins??=[]).push([s,blade.geometry.attributes.position.count/3]);
    strip(foil.map(([y,x,a])=>[s*x,y,a]),.032,titanium);
    strip(foil.map(([y,x,a,b,r])=>[s*(x+r+.004),y,a+.103]),.021,neon);
    for(const z of [.742,.967]){
      box(.034,.084,.216,s*1.205,.321,z,seam);
      box(.025,.028,.188,s*1.216,.327,z,neon);
    }
    // Depth on the intake vanes keeps the glints moving as the eye passes.
    for(let i=0;i<7;i++){
      const z=-.785+i*.07;
      const x=s*(.646+i*.0417);
      strip([[x,.155,z],[x+s*.022,.265,z+.038]],.017,carbon);
    }
    strip([[s*.644,.153,-.785],[s*.925,.152,-.303]],.015,neon);
    // The pillar crosses the curved glass at a rake, rising toward the stern.
    if(s===1){
      const arch=[];
      for(let i=0;i<=15;i++){
        const a=Math.PI*i/15, y=Math.sin(a),z=.41+.162*y;
        const j=hood.findIndex(row=>row[0]>=z);
        const [prev,w,b,h]=hood[j-1],next=hood[j];
        const f=(z-prev)/(next[0]-prev);
        const rim=b+f*(next[2]-b),top=h+f*(next[3]-h);
        arch.push([(w+f*(next[1]-w))*Math.cos(a),rim+(top-rim)*y,z]);
      }
      strip(arch,.052,titanium);
    }

    /* Body panel seams */

    strip([
      [s*0.39,0.48,-0.48],
      [s*0.52,0.54,0.06],
      [s*0.56,0.54,0.43]
    ],0.013,seam);

    /* Underside anti-gravity emitters */

    box(
      0.32,0.07,0.85,
      s*0.48,0.045,0.42,carbon
    );

    box(
      0.22,0.025,0.68,
      s*0.48,0.001,0.42,neon
    );

  }

  /* Illuminated central nose detail */

  strip([
    [-0.17,0.297,-1.722],
    [0,0.302,-1.74],
    [0.17,0.297,-1.722]
  ],0.028,neon);

  /* Central rear structural assembly */

  box(0.32,0.19,0.24,0,0.25,1.35,carbon);

  for(let i=0;i<3;i++){
    box(
      0.22,0.018,0.025,
      0,0.229+i*0.049,1.478,neon
    );
  }

  batchRacerBody(g,own);

  /* Match the existing vehicle placement */

  g.position.set(0,0,0);

  return g;
}

function batchRacerBody(ship,own){
  const surfaces=new Map(),normalMatrix=new THREE.Matrix3(),vertex=new THREE.Vector3();
  const {exhausts}=ship.userData;
  for(const mesh of [...ship.children]){
    if(exhausts.includes(mesh))continue;
    mesh.updateMatrix();
    normalMatrix.getNormalMatrix(mesh.matrix);
    const {geometry,material}=mesh;
    if(!surfaces.has(material))surfaces.set(material,{positions:[],normals:[]});
    const {positions,normals}=surfaces.get(material);
    const attrs=geometry.attributes;
    const count=geometry.index?.count??attrs.position.count;
    for(let i=0;i<count;i++){
      const v=geometry.index?geometry.index.getX(i):i;
      vertex.fromBufferAttribute(attrs.position,v).applyMatrix4(mesh.matrix);
      positions.push(vertex.x,vertex.y,vertex.z);
      vertex.fromBufferAttribute(attrs.normal,v).applyNormalMatrix(normalMatrix);
      normals.push(vertex.x,vertex.y,vertex.z);
    }
    ship.remove(mesh);
    geometry.dispose();
  }
  for(const [material,{positions,normals}] of surfaces){
    const geo=own(new THREE.BufferGeometry());
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    material.side=THREE.DoubleSide;
    ship.add(new THREE.Mesh(geo,material));
  }
}

function animateRacerExhaust(ship,thrust,powered){
  const {exhaustMaterial,exhausts}=ship.userData;
  exhaustMaterial.uniforms.uTime.value=performance.now()*.001;
  exhaustMaterial.uniforms.uBoost.value=thrust;
  for(const plume of exhausts){
    plume.visible=powered;
    plume.scale.z=.65+thrust*.85;
  }
}
