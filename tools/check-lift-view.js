// Evaluate during a live, open lift selection in the game's browser context.
// This is read-only and checks rendering that a geometry-only test cannot see.
function checkLiftView(){
  const panel=document.querySelector('#dialogue.liftPanel');
  if(!panel)throw Error('Open the cabin control panel first');
  const canvas=panel.querySelector('canvas');
  const bounds=canvas.getBoundingClientRect();
  const buttons=[...panel.querySelectorAll('.plate button')];
  const menu=[...panel.querySelectorAll('.directory button')];
  const fail=message=>{throw Error('Lift review: '+message)};
  if(!bounds.width||!bounds.height||bounds.bottom>innerHeight||bounds.left<0)fail('panel cropped');
  if(buttons.length!==menu.length||![5,6].includes(buttons.length))fail('unmatched controls');
  if(menu.filter(b=>b.disabled).length!==1)fail('current floor');
  for(const [i,b] of buttons.entries()){
    const style=getComputedStyle(b),box=b.getBoundingClientRect();
    if(style.opacity!=='0')fail('interaction region obscures photographic switch');
    const doors=i>=buttons.length-2;
    const x=doors?(i===buttons.length-2?135:295):215;
    const y=doors?canvas.height-251:260+90*i;
    const px=bounds.left+x*bounds.width/canvas.width;
    const py=bounds.top+y*bounds.height/canvas.height;
    if(px<box.left||px>box.right||py<box.top||py>box.bottom)fail('misaligned '+b.textContent);
    if(!b.disabled&&document.elementFromPoint(px,py)!==b)fail('covered '+b.textContent);
    if(canvas.getContext('2d').getImageData(x,y,1,1).data[3]<240)fail('missing switch artwork');
  }
  for(const b of menu){
    const r=b.getBoundingClientRect();
    if(b.scrollWidth>b.clientWidth+1||r.right>innerWidth||r.bottom>innerHeight)fail('directory overflow');
  }
  return {width:innerWidth,height:innerHeight,controls:buttons.length};
}
