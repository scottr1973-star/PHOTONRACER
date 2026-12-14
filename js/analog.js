// Moonskai input adapter. Space Attack 5 radial clamp with independent pointer owners.
function stickAxes(dx,dy,radius,dead=.11){
  const d=Math.hypot(dx,dy),r=Math.min(1,d/radius);
  const magnitude=Math.max(0,(r-dead)/(1-dead));
  const scale=d?magnitude/d:0;
  return {x:dx*scale,y:-dy*scale,offset:d?Math.min(1,radius/d):0};
}
function createAnalogInput(allowed){
  const sticks=[];
  function bind(node,role){
    const thumb=node.firstElementChild;
    const state={x:0,y:0,pointer:null};
    let cx,cy,max;
    function reset(e){
      if(e&&e.pointerId!==state.pointer)return;
      const id=state.pointer;state.pointer=null;state.x=state.y=0;
      thumb.style.transform='';node.classList.remove('engaged');
      if(id!==null&&node.hasPointerCapture(id))node.releasePointerCapture(id);
    }
    function move(e){
      if(e.pointerId!==state.pointer)return;
      if(!allowed(role))return reset();
      const dx=e.clientX-cx,dy=e.clientY-cy,a=stickAxes(dx,dy,max);
      state.x=a.x;state.y=a.y;
      thumb.style.transform='translate('+dx*a.offset+'px,'+dy*a.offset+'px)';
    }
    node.addEventListener('pointerdown',e=>{
      if(state.pointer!==null||e.button!==0||!allowed(role))return;
      e.preventDefault();e.stopPropagation();
      const rect=node.getBoundingClientRect();
      cx=rect.left+rect.width/2;cy=rect.top+rect.height/2;max=rect.width*.29;
      try{node.setPointerCapture(e.pointerId)}catch{return}
      state.pointer=e.pointerId;node.classList.add('engaged');move(e);
    });
    node.addEventListener('pointermove',move);
    for(const name of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(name,reset);
    sticks.push(reset);
    return state;
  }
  const reset=()=>sticks.forEach(f=>f());
  for(const name of ['blur','resize','pagehide'])window.addEventListener(name,reset);
  document.addEventListener('visibilitychange',reset);
  return {bind,reset};
}
