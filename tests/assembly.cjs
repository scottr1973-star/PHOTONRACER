const T=require('../js/three.min.js'),fs=require('fs'),assert=require('assert');
const source=fs.readFileSync('js/foundry.js','utf8');
eval(source.slice(source.indexOf('function assemblyCycle'),source.indexOf('function createFoundry')));
const html=fs.readFileSync('index.html','utf8');
for(const m of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi))new Function(m[1]);
for(const width of [6,8,10]){
  const a=new T.Vector3(-width*.27,1.95,0),c=new T.Vector3(width*.11,2.87,0);
  const b=a.clone().lerp(c,.4);b.y=3.05;
  const cell={a,b,c,travel:width*.29-1.15,lower:[],upper:[],tool:[],product:[]};
  const list=[cell.lower,cell.upper,cell.tool,cell.product].map(motion=>Object.assign(new T.Matrix4(),{motion}));
  const root=new T.Group();
  assemblyCycle(T,root,[cell],new Map([[new T.BoxGeometry(),new Map([[new T.MeshBasicMaterial(),list]])]]));
  const mesh=root.children[0].children[0],matrix=new T.Matrix4();
  const point=(i,v)=>{mesh.getMatrixAt(i,matrix);return v.clone().applyMatrix4(matrix)};
  let prev;
  for(let n=0;n<=360;n++){
    root.userData.cycleFactory(a,n/60,true);
    const tip=point(2,c),p=point(3,c);
    assert(point(0,b).distanceTo(point(1,b))<.00001);
    assert(point(1,c).distanceTo(tip)<.00001);
    if(prev)assert(prev.distanceTo(tip)<.021);
    if(n===180)assert(tip.distanceTo(p)<.00001);
    if(p.x>c.x+.001)assert(tip.y>3.28);
    prev=tip;
  }
  assert(Math.abs(point(3,c).x-c.x-cell.travel)<.00001);
}
console.log('All three cell sizes keep both joints aligned through feed, press and return');
