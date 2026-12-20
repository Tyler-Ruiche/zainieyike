const {createCanvas}=require('@napi-rs/canvas');
const fs=require('fs'),assert=require('assert');
let tt=process.argv.includes('--tt'),project=tt?'douyin':'wechat',events={},queue=[],screen,now=10000,sounds=[],buzzes=[],ms=0;
let api={createCanvas(){let a=createCanvas(432,432);screen=screen||a;return a},
getStorageSync:k=>'',setStorageSync:()=>{},getWindowInfo:()=>({windowWidth:432,windowHeight:864,pixelRatio:1,statusBarHeight:37,safeArea:{bottom:830,top:37}}),
getMenuButtonBoundingClientRect:()=>({bottom:71}),vibrateShort:opts=>buzzes.push([now,opts.type||'pulse']),
createInnerAudioContext:()=>({stop(){},play(){assert(fs.existsSync(project+'/'+this.src),this.src);sounds.push([now,this.src,this.volume,this.playbackRate||1])}}),
...Object.fromEntries(['TouchStart','TouchEnd','TouchMove','TouchCancel','Hide','Show'].map(k=>['on'+k,fn=>events[k]=fn]))};
const code=fs.readFileSync(project+'/game.js','utf8').replace('wood(desk);startGame(0);prime()',`globalThis.totalItems=()=>items.length;globalThis.setSound=setSound;globalThis.inspectGame=()=>({index,broken,mode,touches:fingers.size,walls:walls.map(w=>w.stretch),confined:drops.every(d=>d.x>=bounds[3][limitX(d.y)]-1&&d.x<=bounds[1][limitX(d.y)]+1&&d.y>=bounds[0][limitX(d.x)]-1&&d.y<=bounds[2][limitX(d.x)]+1),parts:parts.length,drops:drops.length,load:edgeLoad.slice(),zones:zones.filter(a=>a.burst).length,cy:cy*U,hy:hy*U,fy:fy*U,gy:gy*U,bagged:typeof isBagged==='function'?isBagged():index!==26,dark:typeof darkItems!=='undefined'&&darkItems.has(index)});globalThis.loadLevel=startGame;globalThis.allZones=()=>zones;globalThis.setLevel=setLevel;wood(desk);startGame(0);prime()`);
let box={wx:api,tt:api,Date:{now:()=>now},requestAnimationFrame:cb=>queue.push(cb),console,setTimeout,clearTimeout};
new Function('wx','tt','Date','requestAnimationFrame','globalThis',code)(api,api,box.Date,box.requestAnimationFrame,box);
let info=()=>box.inspectGame(),cy=info().cy,total=box.totalItems();
function sim(phase,...points){events['Touch'+phase]({changedTouches:points.map(([x,y],identifier)=>({identifier,clientX:x,clientY:y+cy-216}))})}
function step(frames=1){for(let i=0;i<frames;i++){now+=32;let q=queue;queue=[];for(let f of q)f()}}
for(let i=0;i<total;i++){
 box.loadLevel(i);
 const z=box.allZones()[0]||{x:i===4?125:i===21?247:215,y:i===21?142:219},x=z.x,y=z.y;
 const mark=sounds.length;
 sim('Start',[x,y]);step(16);
 let state=info();assert(state.broken>=1,'No response in '+i);
 if([0,3,28,29,31].includes(i))assert(state.drops>0,'No filling in '+i);
 if([17,27,28,29].includes(i))assert.equal(state.zones,1,'Expected one target in '+i);
 if([2,6,7,8,11,17,21,22,26].includes(i))assert.equal(state.drops,0,'Unexpected filling in '+i);
 if(i===2)assert(state.parts<=5);
 if([6,7,8,9,11,22].includes(i))assert.equal(state.parts,0);
 sim('Move',[x-35,y+34]);step(2);sim('End',[x-35,y+34]);step(2);
 let samples=sounds.slice(mark).map(a=>a[1]);assert(samples.length>=2,'Too few sound events in '+i);
 console.log(i,state.mode,'bag',state.bagged?1:0,'dark',state.dark?1:0,'contents',state.drops,'fragments',state.parts,samples.join(' '))
}
box.loadLevel(0);sim('Start',[155,217],[267,217]);step(3);assert(!info().drops);step(4);assert(info().broken>0);step(9);assert(info().drops>0);
for(let i=0;i<=15;i++){sim('Move',[155-i*8,217+i*11],[267+i*8,217+i*11]);step()}
assert(info().walls.some(x=>x>.55),'no seam contact');
sim('End',[35,382],[387,382]);step(41);assert(info().walls.every(x=>x<.16),'pressure did not settle');
assert(info().confined,'contents outside the seal');
let n=buzzes.length;box.setLevel(0);
box.loadLevel(2);sim('Start',[212,211]);step(16);sim('Cancel',[212,211]);step(3);assert.equal(buzzes.length,n);
assert.equal(info().touches,0);console.log('OK', project, total,'items',sounds.length,'sound events',buzzes.length,'pulses');
// Use the same input sequence to check mute, volume and two-finger polyphony.
box.setSound(0);
let mark=sounds.length;
sim('Start',[179,207]);step(14);sim('End',[179,207]);step(3);
assert.equal(sounds.length,mark);
box.setSound(1);const low=sounds.at(-1)[2];
box.setSound(2);const normal=sounds.at(-1)[2];
assert(normal>low&&low>0&&normal<1);
box.setSound(1);box.loadLevel(0);
mark=sounds.length;
sim('Start',[156,220],[266,217]);step(10);
for(let n=0;n<34;n++){
 const dx=55*Math.sin(n*.35);
 sim('Move',[156+dx,220+n*2],[266-dx,217-n*2]);step()
}
sim('End',[156,291],[266,149]);step(3);
let active=[],shells=0;
for(let [at,key,volume] of sounds.slice(mark)){
 const bytes=fs.readFileSync(project+'/'+key);
 assert(bytes.equals(fs.readFileSync('audio/'+key.split('/')[1])));
 if(key.includes('shell'))shells++;
 active=active.filter(t=>t>at);
 active.push(at+(bytes.length-44)/44.1);
 assert(active.length<=2 && volume<=.71);
}
assert.equal(shells,1);
console.log('Audio OK',project,low,normal,'mute and two-finger drag');
