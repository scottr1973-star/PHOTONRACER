const fs=require('node:fs'),assert=require('node:assert/strict');
const manifest=JSON.parse(fs.readFileSync('manifest.json','utf8'));
const html=fs.readFileSync('index.html','utf8');
assert.equal(manifest.start_url,'./index.html');
assert.equal(manifest.display,'standalone');
function check(path,n){
  assert(path.startsWith('images/app-icons/'));
  const file=fs.readFileSync(path);
  assert.equal(file.toString('ascii',1,4),'PNG');
  assert.equal(file.readUInt32BE(16),n);
  assert.equal(file.readUInt32BE(20),n);
}
for(const {src,sizes,type} of manifest.icons){
  assert.equal(type,'image/png');check(src,parseInt(sizes));
}
for(const n of [192,512])assert(manifest.icons.some(i=>i.sizes===n+'x'+n));
for(const n of [32,48,180]){
  const path='images/app-icons/pr-'+n+'.png';
  assert(html.includes('href="'+path+'"'));check(path,n);
}
console.log('PWA, touch and browser icon dimensions verified');
