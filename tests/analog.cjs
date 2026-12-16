const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function surface(){
  const callbacks={},thumb={style:{}};
  return {firstElementChild:thumb,classList:{add(){},remove(){}},setPointerCapture(){},hasPointerCapture(){return false},
    getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),
    addEventListener(name,fn){callbacks[name]=fn},
    fire(name,id,x=50,y=50){callbacks[name]({pointerId:id,button:0,clientX:x,clientY:y,preventDefault(){},stopPropagation(){}})}};
}
const window=surface(),document=surface();
const {stickAxes,createAnalogInput}=vm.runInNewContext(fs.readFileSync('js/analog.js','utf8')+'\n({stickAxes,createAnalogInput})',{window,document});
for(let i=0;i<360;i++){
  const a=i*Math.PI/180;
  let last=0;
  for(let r=0;r<55;r++){
    const {x,y}=stickAxes(r*Math.sin(a),r*Math.cos(a),35);
    const n=Math.hypot(x,y);assert(n>=last-1e-7&&n<=1.000001);
    if(r<=3)assert.equal(n,0);
    if(r>=35)assert(Math.abs(n-1)<.000001);
    last=n;
  }
}
const pad=surface(),camera=surface(),io=createAnalogInput(()=>true);
const move=io.bind(pad,'move'),look=io.bind(camera,'look');
pad.fire('pointerdown',5,50,10);camera.fire('pointerdown',6,68,50);
assert.equal(move.y,1);assert(look.x>0&&look.x<.5);
const base=look.x;
io.tune(.65);camera.fire('pointermove',6,68,50);assert(Math.abs(look.x-.65*base)<1e-6);
io.tune(1);camera.fire('pointermove',6,90,50);assert.equal(look.x,1);
pad.fire('pointercancel',6);assert.equal(move.y,1);
pad.fire('pointerup',5);assert.equal(move.y,0);assert(look.x>0);
camera.fire('lostpointercapture',6);assert.equal(look.x,0);
for(const event of ['blur','pagehide','resize']){
  pad.fire('pointerdown',7,0,0);window.fire(event);assert.equal(move.pointer,null);
}
console.log('360 directions, radial response, independent pointers and lifecycle resets passed');
