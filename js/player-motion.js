// One registered, opaque pose per draw. The same simulation clock drives both views.
function playerPose(gait,crouch){
  const step=gait.phase/(2*Math.PI)%1;
  const t=1-(gait.strike||0);
  if(t<1){
    const frame=t<.10?5:t<.24?6:t<.49?7:t<.65?6:5;
    return [frame,gait.hand==='left'];
  }
  if(gait.weight<.14)return [crouch?9:4,false];
  const half=step>=.5;
  const beat=Math.floor((step*8)%4);
  if(crouch)return [beat===1||beat===2?10:8,half];
  // A lifted sole alternates with the opposite heel landing. Reuse the
  // matching reverse poses on the second half of the cycle.
  return [[3,0,gait.run>.46?11:1,2][beat],beat===0?!half:half];
}
function registerPlayerFrame(figure,gait,crouch){
  const [id,flip]=playerPose(gait,crouch);
  const key=id*2+Number(flip);
  if(figure.userData.actionKey===key)return;
  figure.userData.actionKey=key;
  const uv=figure.geometry.attributes.uv;
  const sole=[506,506,506,506,507,507,510,508,493,495,497,501][id];
  const center=[130,131,130,130,130,129,127,123,132,130,131,135][id];
  const w=254/268,h=(sole-1)/268;
  const pos=figure.geometry.attributes.position;
  for(let j=0;j<4;j++){
    const right=j%2===1;
    uv.setXY(j,((id%4)*256+(right!==flip?255:1))/1024,1-(Math.floor(id/4)*512+(j<2?1:sole))/1536);
    pos.setXY(j,(right?.5:-.5)*w+(128-center)*(flip?-1:1)/268,j<2?h:0);
  }
  uv.needsUpdate=pos.needsUpdate=true;
}
function firstPersonReach(node,gait,hide){
  const t=1-gait.strike;
  if(hide||t>=1||t<0){if(node.style.opacity!=='0')node.style.opacity='0';return}
  const ease=v=>v*v*(3-2*v);
  const reach=t<.14?0:t<.38?ease((t-.14)/.24):t<.42?1:1-ease(Math.min(1,(t-.42)/.39));
  const guard=ease(Math.min(1,t/.11,(1-t)/.23));
  node.style.left=gait.hand==='left'?'calc(50% - 26vh)':'calc(50% - 20vh)';
  node.style.transformOrigin=gait.hand==='left'?'55% 12%':'45% 12%';
  node.style.opacity=String(guard);
  node.style.transform=(gait.hand==='left'?'scaleX(-1) ':'')+'translate('+((1-reach)*40)+'%,'+((1-reach)*27+12*(1-guard))+'%) rotate('+(-36+23*reach)+'deg) scale('+(1.52-.48*reach)+')';
}
