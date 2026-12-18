// Moonskai fixture library. Pixel rectangles refer to the original source sheets.
// One shared material per sheet. Only visible meshes need their GPU textures.
// Trace the alpha boundary once at load time, including holes between spokes.
// Both broad faces retain the original full resolution photograph.
function cutoutEdges(T,own,group,image,size,depth,material){
  const n=128,canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,0,0,n,n);
  const bytes=ctx.getImageData(0,0,n,n).data,positions=[],uv=[];
  const solid=(x,y)=>x>=0&&y>=0&&x<n&&y<n&&bytes[4*(y*n+x)+3]>=128;
  function edge(ax,ay,bx,by){
    const x=(ax/n-.5)*size,y=(.5-ay/n)*size,u=(bx/n-.5)*size,v=(.5-by/n)*size;
    positions.push(x,y,0,u,v,0,x,y,-depth,x,y,-depth,u,v,0,u,v,-depth);
    const a=(ax+ay)/n,b=(bx+by)/n;
    uv.push(a,0,b,0,a,.12,a,.12,b,0,b,.12);
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(solid(x,y)){
    if(!solid(x,y-1))edge(x,y,x+1,y);
    if(!solid(x+1,y))edge(x+1,y,x+1,y+1);
    if(!solid(x,y+1))edge(x+1,y+1,x,y+1);
    if(!solid(x-1,y))edge(x,y+1,x,y);
  }
  if(!positions.length)return;
  const geo=own(new T.BufferGeometry());
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  group.add(new T.Mesh(geo,material));
}

function createFixtureLibrary(T,root,resolveMap,own=o=>o){
  const materials=new Map(),templates=new Map(),views=[];
  const tiles={
    locker:[16,9,245,87],restroom:[259,9,455,86],showers:[471,9,669,86],
    exit:[684,10,875,86],stairs:[890,13,1027,85],elevator:[1040,10,1198,85],
    maintenance:[1212,10,1370,86],firstAid:[1389,10,1523,86],
    vent:[803,908,948,1006],fan:[978,902,1082,1007],
    window:[13,291,327,435],blinds:[691,292,954,435],
    door:[17,456,136,680],serviceDoor:[171,456,291,674],doubleDoor:[335,455,590,680]
  };
  // Each entry uses the object's contact line as its origin.
  const props={
    sofa:[7,124,408,341],reception:[421,94,834,348],trees:[842,5,1253,388],
    palletRack:[24,428,394,821],toolChest:[433,438,822,815],robot:[864,415,1227,819],
    pumpSkid:[2,894,399,1216],testBench:[419,844,832,1239],server:[951,838,1160,1244]
  };
  function material(file){
    if(!materials.has(file)){
      const map=resolveMap?resolveMap(file):new T.TextureLoader().load('images/06_props/interiors/'+file+'.png');
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      materials.set(file,new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,
        emissiveIntensity:.25,metalness:.27,roughness:.37,alphaTest:.54,side:T.DoubleSide}));
    }
    return materials.get(file);
  }
  function place(id,file,build,x,y,z,angle){
    if(!templates.has(id))templates.set(id,build());
    const obj=new T.Mesh(templates.get(id),material(file));
    obj.name='Fixture / '+id;obj.rotation.y=angle;obj.position.set(x,y,z);root.add(obj);
    return obj;
  }
  function panel(key,x,y,z,w,angle=0){
    const prop=props[key], [l,t,r,b]=prop||tiles[key];
    const width=prop?1254:1536,height=prop?1254:1024;
    if(prop)y+=w*(b-t)/(r-l)/2;
    const obj=place(key,prop?'shift-props':'facility-atlas',()=>{
      const g=new T.PlaneGeometry(),uv=g.attributes.uv;
      for(let j=0;j<4;j++)uv.setXY(j,(j%2?r:l)/width,1-(j<2?t:b)/height);
      return g;
    },x,y,z,angle);
    obj.scale.set(w,w*(b-t)/(r-l),1);
    return obj;
  }
  function eyewash(x,y,z){
    // Original Gemini (73) includes transparent padding and corner artifacts.
    place('eyewash','emergency-eyewash',()=>{
      const g=new T.PlaneGeometry(.9,.93),uv=g.attributes.uv;
      for(let j=0;j<4;j++)uv.setXY(j,j%2?.86:.255,j<2?.74:.13);
      return g;
    },x,y,z,Math.PI/2);
  }
  // Pixel bounds ordered front, three-quarter, side, back, overhead.
  const porcelain=[[54,7,312,506],[426,6,742,507],[1141,6,1517,496],[54,520,304,1008],[816,514,1084,1003]];
  const steel=[[43,7,333,510],[385,8,765,494],[1157,7,1534,501],[43,522,324,1008],[418,520,709,1014]];
  function toilet(x,y,z,metal){
    const file=metal?'stainless-fixture':'porcelain-fixture';
    const obj=place(file,file,()=>new T.PlaneGeometry(),x,y+(metal ? .64 : .553),z,0);
    // Each stall can show a different angle while sharing the source texture.
    obj.geometry=obj.geometry.clone();
    views.push({obj,rects:metal?steel:porcelain});
    return obj;
  }
  root.userData.updateFixtureViews=camera=>{
    for(const entry of views){
      const {obj,rects}=entry,dx=camera.position.x-obj.position.x,dz=camera.position.z-obj.position.z;
      const distance=Math.hypot(dx,dz);
      obj.visible=distance<17;
      if(!obj.visible)continue;
      const yaw=Math.atan2(dx,dz),a=Math.abs(yaw);
      const elevation=Math.atan2(camera.position.y-obj.position.y,distance);
      const view=elevation>.84?4:a>2.42?3:a>1.06?2:a>.39?1:0;
      const flip=(view===1||view===2)&&dx>0;
      const key=2*view+Number(flip);
      if(key!==entry.key){
        const [l,t,r,b]=rects[view],uv=obj.geometry.attributes.uv;
        for(let i=0;i<4;i++)uv.setXY(i,((i%2===1)!==flip?r:l)/1536,1-(i<2?t:b)/1024);
        uv.needsUpdate=true;entry.key=key;
        obj.scale.set(1.09*(r-l)/(b-t),1.09,1);
      }
      obj.rotation.set(view===4?-1.26:-Math.min(.38,Math.max(0,elevation-.24)),view===4?0:yaw,0,'YXZ');
    }
  };
  // Work in metres, independent of the counter's nonuniform scale. All three
  // mixers share one mesh, one material and one instance buffer.
  function mixerGeometry(){
    const xyz=[],normal=[],color=[];
    const metal=0xdce5ea,seal=0x20292f,brushed=0x909da3;
    function add(g,finish,x,y,z,rx=0){
      const c=new T.Color(finish);
      g.rotateX(rx);g.translate(x,y,z);
      const {position:p,normal:n}=g.attributes;
      for(let k=0;k<(g.index?.count??p.count);k++){
        const i=g.index?g.index.getX(k):k;
        xyz.push(p.getX(i),p.getY(i),p.getZ(i));
        normal.push(n.getX(i),n.getY(i),n.getZ(i));
        color.push(c.r,c.g,c.b);
      }
      g.dispose();
    }
    const ring=(r,h,y,z,finish)=>add(new T.CylinderGeometry(r,r,h,24),finish,0,y,z);
    ring(.057,.006,.913,0,seal);
    ring(.055,.009,.92,0,metal);
    add(new T.LatheGeometry([[.053,.924],[.052,.928],[.04,.933],[.034,.954],[.031,1.018],
      [.027,1.056],[.024,1.065]].map(([r,h])=>new T.Vector2(r,h)),24),metal,0,0,0);
    const curve=new T.CatmullRomCurve3([[0,1.046,0],[0,1.109,.006],[0,1.161,.046],
      [0,1.18,.11],[0,1.173,.176],[0,1.145,.218],[0,1.104,.231]].map(p=>new T.Vector3(...p)));
    add(new T.TubeGeometry(curve,22,.024,16,false),metal,0,0,0);
    ring(.025,.021,1.102,.231,brushed);
    ring(.024,.004,1.09,.231,seal);
    ring(.025,.011,1.083,.231,metal);
    ring(.019,.002,1.077,.231,seal);
    add(new T.SphereGeometry(1,14,8).scale(.013,.022,.005),seal,0,.984,.031);
    add(new T.SphereGeometry(.004,10,6),0x619da4,0,.992,.036);
    const g=new T.BufferGeometry();
    for(const [key,data] of [['position',xyz],['normal',normal],['color',color]])g.setAttribute(key,new T.Float32BufferAttribute(data,3));
    return g;
  }
  function washstation(x,y,z,width,depth){
    const unit=place('triple washstation','moonskai-washstation',()=>{
      // One mesh for all views. Preserve the photographed scale and spacing
      // of three bowls, two dispensers and the bracket/support details.
      const vertices=[],uv=[],indices=[];
      function surface(nx,ny,project){
        const start=vertices.length/3;
        for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
          const [a,b,c,u,v]=project(i/nx,j/ny);
          vertices.push(a,b,c);uv.push(u/1536,1-v/1024);
          if(i&&j){
            const end=start+j*(nx+1)+i;
            indices.push(end-nx-2,end-1,end,end-nx-2,end,end-nx-1);
          }
        }
      }
      function face(l,t,r,b,left,right,high,low,d){
        surface(1,1,(u,v)=>[left+u*(right-left),high+(low-high)*v,d,l+(r-l)*u,t+(b-t)*v]);
      }
      // Wall section and folded front edge sampled from the elevation.
      face(40,512,176,574,-.5,.5,1.205,.91,.055);
      for(const c of [-.16,.16])face(354,487,398,574,c-.024,c+.024,1.237,.963,.069);
      face(19,609,1030,640,-.5,.5,.91,.782,1);
      face(23,642,1028,740,-.5,.5,.782,.363,.22);
      for(const s of [-.5,.5]){
        surface(1,1,(u,v)=>[s,.91-.128*v,u,1482-344*u,606+36*v]);
        surface(1,1,(u,v)=>[s,1.21-.30*v,u*.055,1517-63*u,453+127*v]);
      }
      // The top view supplies the rim, porcelain, drain and reflections.
      // Bend it into the three recesses for real depth and grazing highlights.
      const centers=[182,432,683];
      surface(96,32,(u,v)=>{
        const U=15+786*u,V=812+185*v;
        const near=centers.reduce((a,b)=>Math.abs(a-U)<Math.abs(b-U)?a:b);
        const r=Math.hypot((U-near)/79,(V-923)/58);
        const h=.91-.109*Math.pow(Math.max(0,1-r*r),1.45)+.009*Math.exp(-110*(r-1.035)**2);
        // Use the opposite ceramic lip under the raised spout so the baked
        // overhead faucet does not appear a second time inside the bowl.
        const t=V<854?990+(854-V)*.14:923+Math.abs(923-V)*.97;
        return [u-.5,h,.055+.945*v,U,t];
      });
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(indices);g.computeVertexNormals();return g;
    },x,y,z,Math.PI/2);
    unit.scale.set(width,1,depth);
    const key='sensor mixer';
    if(!templates.has(key)){
      templates.set(key,own(mixerGeometry()));
      materials.set(key,own(new T.MeshStandardMaterial({vertexColors:true,metalness:.81,roughness:.22,envMapIntensity:1.52})));
    }
    const taps=own(new T.InstancedMesh(templates.get(key),materials.get(key),3));
    taps.name='Fixture / sensor mixers';
    const matrix=new T.Matrix4().makeRotationY(Math.PI/2);
    [182,432,683].forEach((u,i)=>{
      taps.setMatrixAt(i,matrix.setPosition(x+depth*.163,y,z-width*((u-15)/786-.5)));
    });
    root.add(taps);
    return unit;
  }
  return {panel,eyewash,washstation,toilet};
}

// Two telescoping leaves park behind the fixed return, clear of the walking aisle.
function privacyDoor(T,parent,x,z,width,height,finish,steel,own=o=>o){
  const group=new T.Group(),cube=own(new T.BoxGeometry());
  group.position.set(x,0,z);parent.add(group);
  group.name='Sliding privacy door';
  const bar=(p,mat,x,y,z,w,h,d)=>{
    const mesh=new T.Mesh(cube,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);p.add(mesh);
  };
  bar(group,steel,0,height+.035,0,width+.09,.07,.16);
  const leaves=[0,1].map(i=>{
    const leaf=new T.Group();group.add(leaf);
    bar(leaf,finish,0,height/2+.07,0,width/2+.012,height-.16,.044);
    bar(leaf,steel,0,.17,0,width/2,.08,.05);
    bar(leaf,steel,width/4-.012,height/2+.07,0,.026,height-.16,.052);
    if(i)for(const side of [-1,1]){
      for(const y of [.95,1.19])bar(leaf,steel,width/4-.092,y,.047*side,.032,.032,.064);
      bar(leaf,steel,width/4-.092,1.07,.079*side,.034,.272,.034);
    }
    return leaf;
  });
  const block={minX:x-width/2,maxX:x+width/2,minZ:z-.196,maxZ:z+.095,softFootprint:true};
  let progress=0;
  const door={x,z,block,open:false,update(dt){
    progress=T.MathUtils.clamp(progress+(door.open?1:-1)*dt*2.5,0,1);
    const slide=progress*progress*(3-2*progress);
    for(let i=0;i<2;i++)leaves[i].position.set(width*(-.25+.5*i)-slide*(width*(.5+.5*i)+.015),0,-.099-i*.061);
    block.maxX=x+width/2-width*slide;
  }};
  door.update(0);return door;
}
