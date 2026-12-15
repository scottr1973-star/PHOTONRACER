// One unwarped photographic frame per actor. Distance drives gait while
// heading selects a view independently of the observer's location.
function directionalActor(T,scene,own,atlas,x,z,col){
  const mesh=new T.Mesh(own(new T.PlaneGeometry(1,1).translate(0,.5,0)),
    own(new T.MeshBasicMaterial({map:atlas,alphaTest:.48,toneMapped:false})));
  scene.add(mesh);mesh.position.set(x,0,z);mesh.userData.col=col;
  // Keep ground contact independent of the dimensions of the selected frame.
  const shade=new T.Mesh(own(new T.PlaneGeometry(.96,.62)),own(new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 p;void main(){float f=max(0.,1.-dot(p,p));gl_FragColor=vec4(.035,.022,.015,.48*f*f);}'
  })));
  shade.rotation.x=-Math.PI/2;mesh.add(shade);
  const uv=mesh.geometry.attributes.uv;
  mesh.userData.frame=(sheet,index,flip,width,height,baseline,center,foot,pixels,rows=4)=>{
    if(sheet===mesh.material.map&&mesh.userData.index===index&&mesh.userData.flip===flip)return;
    mesh.material.map=sheet;mesh.userData.index=index;mesh.userData.flip=flip;
    const left=index%4*width,top=Math.floor(index/4)*height;
    for(let i=0;i<4;i++)uv.setXY(i,(left+((i%2===1)!==flip?width-1:1))/(width*4),
      1-(top+(i<2?1:height-1))/(height*rows));
    uv.needsUpdate=true;
    mesh.scale.set((width-2)/pixels,(height-2)/pixels,1);
    const offset=(width*.5-center)*(flip?-1:1)/pixels;
    const positions=mesh.geometry.attributes.position;
    const floor=(height-1-foot)/(height-2);
    for(let i=0;i<4;i++)positions.setXY(i,(i%2?.5:-.5)+offset/mesh.scale.x,(i<2?1:0)-floor);
    positions.needsUpdate=true;
    mesh.position.y=baseline;
    shade.scale.x=1/mesh.scale.x;
    shade.position.y=.004/mesh.scale.y;
  };
  return mesh;
}
function clinicActor(T,scene,asset,own,flags,moving){
  const rest=asset('images/07_character_references/clinic-rise.png');
  const walk=asset('images/07_character_references/clinic-walk.png');
  const startX=3.45,startZ=4.92;
  const m=directionalActor(T,scene,own,rest,startX,startZ,2),u=m.userData;
  u.key='injured';u.stress=1;
  const centers=[139,132,125,125,137,128,127,121,136,130,130,123,136,129,118,121];
  const feet=[374,373,374,374,356,359,357,358,363,361,362,361,371,365,371,367];
  const front=[0,1,2,3],profile=[4,5,6,7],quarter=[8,9,10,11],back=[12,13,14,15];
  const endX=5.82,endZ=5.67,heading=Math.atan2(endX-startX,endZ-startZ);
  let elapsed=flags.aided?5:0,progress=flags.aided?1:0;
  const place=()=>{
    m.position.x=startX+(endX-startX)*progress;m.position.z=startZ+(endZ-startZ)*progress;
  };
  place();
  moving.push(dt=>{
    if(!flags.aided)return;
    elapsed+=dt;
    u.stress=.1;
    // Short acceleration at toe-off, constant cadence between contacts.
    const t=T.MathUtils.clamp((elapsed-1.28)/2.12,0,1),edge=.12;
    progress=t<edge?t*t/(2*edge*(1-edge)):t>1-edge?1-(1-t)**2/(2*edge*(1-edge)):(t-edge/2)/(1-edge);
    place();
  });
  u.animate=eye=>{
    const bearing=Math.atan2(eye.x-m.position.x,eye.z-m.position.z);
    m.rotation.y=bearing;
    if(elapsed<.74){
      u.frame(rest,Math.min(3,Math.floor(elapsed/.19)),false,256,384,0,128,379,197);
      return;
    }
    const facing=heading*T.MathUtils.smoothstep(elapsed,.74,1.28);
    const angle=Math.atan2(Math.sin(facing-bearing),Math.cos(facing-bearing));
    const a=Math.abs(angle)*180/Math.PI,flip=angle<0;
    if(progress<=0||progress>=1){
      const i=[4,5,6,7,9,10,11][Math.min(6,Math.round(a/30))];
      u.frame(rest,i,flip,256,384,0,128,379,197);
    }else{
      const poses=a<49?front:a<110?profile:a<151?quarter:back;
      const i=poses[Math.floor(progress*8+1)%4];
      u.frame(walk,i,flip,256,384,0,centers[i],feet[i],[195,189,191,194][i>>2]);
    }
  };
  return m;
}
// Observe from any side without stacking facial overlays or deforming fingers.
function clinicNurse(T,scene,asset,own,x,z,flags){
  const sheet=asset('images/07_character_references/clinic-nurse.png');
  const nurse=directionalActor(T,scene,own,sheet,x,z,7);
  let heading=-Math.PI/2,last=0,engaged=false;
  const centers=[198,194,191,190,198,176,194,194];
  nurse.userData.animate=(eye,time,walking,talking)=>{
    const distance=Math.hypot(eye.x-x,eye.z-z);
    if(distance>72)return;
    const bearing=nurse.rotation.y=Math.atan2(eye.x-x,eye.z-z);
    engaged=talking||distance<(engaged?4.2:3.3);
    const delta=(engaged?bearing:-Math.PI/2)-heading;
    const turn=T.MathUtils.clamp(time-last,0,.12)*3.4;last=time;
    heading+=T.MathUtils.clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-turn,turn);
    const a=Math.atan2(Math.sin(heading-bearing),Math.cos(heading-bearing));
    let i=Math.round(Math.abs(a)*4/Math.PI);
    if(!i){
      if(!engaged)i=6;
      else if(flags.clinicDelivered||flags.clinicSigned)i=7;
      else if(flags.clinicPower&&talking)i=5;
    }
    nurse.userData.frame(sheet,i,i>0&&i<4&&a<0,384,512,.035,centers[i],i<4?477:478,274,2);
  };
  return nurse;
}
function neighborActor(T,scene,asset,own,x,z,col=5){
  const organizer=col===6;
  const sheet=asset('images/07_character_references/'+(organizer?'organizer':'neighbor')+'-turn.png');
  const m=directionalActor(T,scene,own,sheet,x,z,col);
  // Preserve the keyed turntable frames and reject the black studio background.
  m.material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',
      `#include <map_fragment>
       vec2 cell=fract(vMapUv*4.0);
       if(cell.y<.15 && abs(cell.x-.5)>.27) discard;
       if(max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)<.0012) discard;`);
  };
  const soles=organizer?[476,476,484,484,483,482,482,477,483,485,486,486,486,485,485,484]
    :[490,492,494,497,499,500,500,498,497,494,493,496,498,499,501,500];
  let heading=Math.PI,last=0;
  m.userData.animate=(eye,t,walking,talking)=>{
    const bearing=m.rotation.y=Math.atan2(eye.x-x,eye.z-z);
    const desired=talking?bearing:Math.PI;
    const delta=Math.atan2(Math.sin(desired-heading),Math.cos(desired-heading));
    const step=T.MathUtils.clamp(t-last,0,.09)*2.5;last=t;
    heading+=T.MathUtils.clamp(delta,-step,step);
    const angle=Math.atan2(Math.sin(heading-bearing),Math.cos(heading-bearing));
    const sector=Math.round(Math.abs(angle)*8/Math.PI);
    const i=organizer?(angle<0?[0,15,13,11,9,8,6,7,7]:[0,1,2,2,3,4,5,6,7])[sector]:[1,2,3,4,5,6,7,8,9][sector];
    m.userData.frame(sheet,i,organizer?angle<0&&sector>=6:angle<0,288,512,.035,144,soles[i],organizer?260:247);
  };
  return m;
}
