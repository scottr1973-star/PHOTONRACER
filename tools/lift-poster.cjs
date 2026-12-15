// Package the first, closed frame without re-encoding its palette or LZW data.
// Usage: node tools/lift-poster.cjs source.gif runtime.gif
const fs=require('node:fs');
const data=fs.readFileSync(process.argv[2]);
if(!/^GIF8[79]a/.test(data.toString('ascii',0,6)))throw Error('Expected GIF');
const colors=b=>b&128?6<<(b&7):0;
let i=13+colors(data[10]);
function blocks(){
  while(i<data.length&&data[i])i+=data[i]+1;
  if(i>=data.length)throw Error('Incomplete frame');
  i++;
}
while(data[i]===0x21){i+=2;blocks()}
if(data[i]!==0x2c)throw Error('Missing image descriptor');
i+=11+colors(data[i+9]);
blocks();
fs.writeFileSync(process.argv[3],Buffer.concat([data.subarray(0,i),Buffer.from([0x3b])]));
