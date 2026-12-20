let D=2,index=0,scene,parts=[],fingers=new Map(),ghosts=[],broken=0,started=0,lastRub=0,shake=0,lastFrame=0;
let hint='',tried=new Set((read('tried')||'').split(',').filter(Boolean).map(Number));
let stretchStep=0,pairDistance=0,lastStretch=0;
let dxBag=0,dyBag=0,angle=0,lastAction=0;
let diyState={fillHex:'',thread:'none',bubbles:0};
let bagOpen=false,bagTearAnim=0,bagTearStart=0,tornFilm=null;
let bubbles=[],sparkles=[],cameraFlash=0,cameraFlashed=false,cameraFlashPos={x:216,y:216};
let marble=null,lastClink=0,lastBubbleSpawn=0;
function isBagged(){return !bagOpen}
function hexToRgb(hex){
 let clean=String(hex||'').replace('#','').trim();
 if(!/^[0-9a-fA-F]{6}$/.test(clean))return [244,162,29];
 return clean.match(/../g).map(x=>parseInt(x,16))
}
function playClinkSafe(now,vol=.35){
 if(now-lastClink<110)return;
 lastClink=now;
 if(typeof synthClink==='function'){try{synthClink(vol)}catch(_){}}
}
function makeArt(id,detail){
 let prev=D;D=detail;seed=id*1351+89;
 let back=layer(D),film=layer(D),food=layer(D);
 let bagged=(typeof noPouch!=='undefined')?(id===index&&detail>=1?!bagOpen:!noPouch.has(id)):(id!==26);
 if(bagged){
  pouch(back,film);
  if(typeof drawSealThread==='function')drawSealThread(film.c,id===index&&detail>=1?diyState.thread:'none')
 }
 let savedZones=zones;zones=D>=1?[]:null;
 let n=drawFood(food.c,back.c,id);
 let data;
 if(D>=1){
 locateRegions(id);data=roughen(food,n)
 }else zones=savedZones;
 if(bagged)printLabel(film.c,items[id],id);D=prev;
 return {back,film,food,data}
}
function rebuildFilmOnly(){
 if(!scene)return;
 let prev=D,savedSeed=seed;
 let dummy=layer(D),film=layer(D);
 seed=index*1351+89;
 if(isBagged()){
  pouch(dummy,film);
  if(typeof drawSealThread==='function')drawSealThread(film.c,diyState.thread);
  printLabel(film.c,items[index],index)
 }
 if(dummy.el.dispose)dummy.el.dispose();
 if(scene.film&&scene.film.el&&scene.film.el.dispose)scene.film.el.dispose();
 scene.film=film;seed=savedSeed;D=prev
}
function rebuildPouchLayers(){
 if(!scene)return;
 let prev=D,savedSeed=seed,savedZones=zones;
 let back=layer(D),film=layer(D),tmp=layer(D);
 seed=index*1351+89;zones=null;
 if(isBagged()){
  pouch(back,film);
  if(typeof drawSealThread==='function')drawSealThread(film.c,diyState.thread);
  printLabel(film.c,items[index],index)
 }
 drawFood(tmp.c,back.c,index);
 if(tmp.el.dispose)tmp.el.dispose();
 if(scene.back&&scene.back.el&&scene.back.el.dispose)scene.back.el.dispose();
 if(scene.film&&scene.film.el&&scene.film.el.dispose)scene.film.el.dispose();
 scene.back=back;scene.film=film;zones=savedZones;seed=savedSeed;D=prev
}
function spawnBubbles(x,y,count,spread=44,scale=1){
 for(let i=0;i<count;i++){
  if(bubbles.length>=160)break;
  let a=rand()*TAU,d=rand()*spread;
  bubbles.push({x:clamp(x+cos(a)*d,58,374),y:clamp(y+sin(a)*d*.75,62,372),vx:range(-.45,.45),vy:-range(.55,1.85)*scale,r:range(2.2,6.8)*scale,age:0,life:range(1300,2850),phase:rand()*TAU,wob:range(.003,.007)})
 }
}
function spawnSparkles(x,y,count,spread=44,palette){
 let cols=palette||['#ffffff','#8ef7ff','#ff9ee4','#c8a2ff','#ffe87c'];
 for(let i=0;i<count;i++){
  if(sparkles.length>=96)break;
  let a=rand()*TAU,sp=range(.7,3.6);
  sparkles.push({x:x+cos(a)*rand()*spread*.55,y:y+sin(a)*rand()*spread*.55,vx:cos(a)*sp,vy:sin(a)*sp-.45,r:range(3,7.2),rot:rand()*TAU,vrot:range(-.14,.14),age:0,life:range(520,1250),color:pick(cols),star:rand()<.68})
 }
}
function setDiy(patch){
 if(!patch||typeof patch!=='object')return;
 let prevBubbles=diyState.bubbles;
 Object.assign(diyState,patch);
 if(items[index])fill=hexToRgb(diyState.fillHex||items[index][5]);
 if(patch.thread!==undefined&&scene)rebuildFilmOnly();
 if(patch.fillHex!==undefined&&broken>0&&scene&&body&&rgba)rebuild(Date.now());
 if(patch.bubbles!==undefined&&patch.bubbles>prevBubbles&&isBagged()){
  let n=patch.bubbles>=2?28:14;
  for(let i=0;i<n;i++)spawnBubbles(range(92,340),range(190,356),1,16,patch.bubbles>=2?1.15:.82);
  activeUntil=max(activeUntil,Date.now()+2600)
 }
 wake()
}
function toggleBag(open){
 const nextOpen=(typeof open==='boolean')?open:!bagOpen;
 if(nextOpen===bagOpen)return;
 let now=Date.now();
 if(nextOpen&&scene&&scene.film){
  if(tornFilm&&tornFilm.el&&tornFilm.el.dispose)tornFilm.el.dispose();
  tornFilm=scene.film;scene.film=layer(D);
  bagTearAnim=1;bagTearStart=now
 }
 bagOpen=nextOpen;
 rebuildPouchLayers();
 if(bagOpen){
  if(typeof synthTear==='function'){try{synthTear()}catch(_){}}
  sfx('peel',.45);buzz(.42);
  if(mode==='lotus')setHint('花瓣酥皮露出来啦，捏碎它！')
 }else{
  if(tornFilm&&tornFilm.el&&tornFilm.el.dispose)tornFilm.el.dispose();
  tornFilm=null;bagTearAnim=0;
  sfx('peel',.26);buzz(.2);
  if(mode==='lotus'&&!broken)setHint('拆袋，听花瓣裂开');
  if(diyState.bubbles>0){
   spawnBubbles(216,315,diyState.bubbles>=2?20:10,88,diyState.bubbles>=2?1.1:.8);
   activeUntil=max(activeUntil,now+2400)
  }
 }
 lastAction=now;if(typeof refresh==='function')refresh();wake()
}
function thumbnail(id){
 let {back,film,food}=makeArt(id,.5);
 for(let a of [food,film]){back.c.drawImage(a.el,0,0,S,S);if(a.el.dispose)a.el.dispose()}
 return back.el
}
// Two independent sheets of material. The displacement field follows the food,
// the sealed film is rendered in front of it and has its own tension and return.
let recipe,body,rgba,inside,fill,mode,hard,opened=0,lastEmit=0,lastYield=0,snowTime=0;
const strain=field(),cut=field(),shearX=field(),shearY=field(),sink=field(),stretchX=field(),stretchY=field();
const cellIndex=new Int16Array(NN),joint=field(),shineSide=field();
const hardModes=new Set(['egg','bar','icing','mint','nuts','root','crab','scallop','snow','chicken','tanghulu','melon','lotus','cornrib','camera']);
function shardMap(){
 let step=({egg:15,nuts:9,mint:9,bar:10,root:10,scallop:12,crab:12,chicken:12,tanghulu:11,melon:12,lotus:10,cornrib:11,camera:11})[mode]||11;
 let nx=Math.ceil(N/step)+2,points=[];
 for(let j=-1;j<nx-1;j++)for(let i=-1;i<nx-1;i++)points.push({x:(i+range(.1,.9))*step,y:(j+range(.09,.91))*step,weight:range(.74,1.25),state:0,loose:false});
 for(let k=0,y=0;y<N;y++)for(let x=0;x<N;x++,k++){
 let d=1e6,b=d,best=0,start=floor(y/step)*nx+floor(x/step);
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){
 let id=start+j*nx+i,a=points[id],r=(x-a.x)**2+(y-a.y)**2;
 if(r<d){b=d;d=r;best=id}else if(r<b)b=r
 }
 cellIndex[k]=best;joint[k]=sqrt(b)-sqrt(d);
 shineSide[k]=points[best].weight-.96
 }
 return points
}
function startGame(id){
 stretchStep=pairDistance=0;stopFeedback();fingers.clear();parts=[];ghosts=[];bubbles=[];sparkles=[];cameraFlash=0;cameraFlashed=false;bagTearAnim=0;bagTearStart=0;lastClink=lastBubbleSpawn=0;
 if(tornFilm&&tornFilm.el&&tornFilm.el.dispose)tornFilm.el.dispose();tornFilm=null;
 broken=opened=started=lastEmit=lastYield=snowTime=0;shake=dxBag=dyBag=angle=0;
 if(scene)for(let a of [scene.food,scene.back,scene.film])if(a.el.dispose)a.el.dispose();
 index=id;recipe=recipes[id];mode=recipe.mode;hard=hardModes.has(mode);
 bagOpen=(typeof noPouch!=='undefined')?noPouch.has(id):(id===26);
 scene=makeArt(id,D);
 inside=interior(id);scene.tiles=hard?shardMap():[];
 body=body||layer(1);rgba=rgba||pixels(body.c,S,S);
 fill=hexToRgb(diyState.fillHex||items[index][5]);
 marble=mode==='ramune'?{x:216,y:196,vx:0,vy:0,r:23,rot:0}:null;
 for(let f of [strain,cut,shearX,shearY,sink,stretchX,stretchY])f.fill(0);
 resetLiquid();
 if(mode==='ramune'){
  for(let i=0;i<22;i++)spawnBubbles(range(88,344),range(108,356),1,14,range(.72,1.15));
  activeUntil=Date.now()+2800
 }else if(isBagged()&&diyState.bubbles>0){
  spawnBubbles(216,320,diyState.bubbles>=2?16:8,96,diyState.bubbles>=2?1.08:.78);
  activeUntil=Date.now()+2000
 }
 setHint(items[index][4]);lastAction=Date.now();refresh()
}
function setHint(s){if(s!==hint){hint=s;showHint(s)}}
function registerWork(n){
 broken+=n;
 if(!tried.has(index)){tried.add(index);write('tried',[...tried].join(','))}
}
function texel(x,y){
 return (floor(clamp(y,0,S-1)*D)*scene.food.el.width+floor(clamp(x,0,S-1)*D))*4
}
function contactZone(x,y){
 let best=null,d=1e3;
 for(let z of zones){
 let q=((x-z.x)/(z.r+9))**2+((y-z.y)/(z.rY+9))**2;
 if(q<d&&q<1.1){best=z;d=q}
 }
 return best
}
function fragments(x,y,r,n,size,dry=false){
 if(parts.length>158)return;
 for(let i=0;i<n;i++){
 let t=rand()*TAU,d=r*range(.48,1.14),u=x+d*cos(t),v=y+d*sin(t),k=texel(u,v),s=scene.data;
 if(s[k+3]<100)continue;
 let color=dry?pick(['#bf7724','#ffdc82','#fff0bd','#a75b17']):'rgb('+s[k]+','+s[k+1]+','+s[k+2]+')';
 let speed=range(1,4),sz=size*range(.28,1);
 let poly=[],count=3+floor(rand()*4);
 for(let j=0;j<count;j++){let a=j*TAU/count,rr=sz*range(.6,1.2);poly.push(rr*cos(a),rr*sin(a)*.78)}
 poly.push('Z');parts.push({x:u,y:v,vx:cos(t)*speed,vy:sin(t)*speed,t,spin:range(-.17,.17),color,poly,age:0,life:range(480,1160),stay:rand()<.49,sz})
 }
}
function fragmentsCustom(x,y,r,n,size,palette,ice=false){
 if(parts.length>175)return;
 for(let i=0;i<n;i++){
  let t=rand()*TAU,d=r*range(.25,1.08),u=x+d*cos(t),v=y+d*sin(t);
  let speed=range(1.2,4.4),sz=size*range(.32,1.08);
  let poly=[],count=ice?4:3+floor(rand()*4);
  for(let j=0;j<count;j++){let a=j*TAU/count+range(-.2,.2),rr=sz*range(.55,1.25);poly.push(rr*cos(a),rr*sin(a)*(ice?.88:.78))}
  poly.push('Z');
  parts.push({x:u,y:v,vx:cos(t)*speed,vy:sin(t)*speed-(ice?.8:0),t,spin:range(-.21,.21),color:pick(palette),poly,age:0,life:range(520,1260),stay:rand()<.52,sz,ice})
 }
}
// Store the tear in material coordinates. Soft foods only accumulate dents.
function expose(x,y,rx,ry,turn,force){
 let c=cos(turn),s=sin(turn),r=max(rx,ry)*1.34;
 let amount=0;
 for(let j=max(2,floor((y-r)*.5));j<min(N-2,(y+r)*.5);j++)
 for(let i=max(2,floor((x-r)*.5));i<min(N-2,(x+r)*.5);i++){
 let k=j*N+i,u=i*2-x,v=j*2-y;
 let d=((u*c+v*s)/rx)**2+((v*c-u*s)/ry)**2;
 if(d>1.65)continue;
 let jag=foam[k]*3.9+gloss[k]*.17;
 let value=clamp((1-d+jag)*(mode==='bun'?1.25:3.4))*force;
 if(value<=cut[k])continue;
 amount+=value-cut[k];cut[k]=value
 }
 return amount
}
function splitShell(x,y,r,force,zone){
 let count=0;
 for(let t of scene.tiles){
 let u=t.x*2,v=t.y*2,dx=u-x,dy=v-y;
 if(t.state===2||abs(dx)>r+60||abs(dy)>r+60)continue;
 if(zone&&(mode==='nuts'||mode==='tanghulu')&&hypot(u-zone.x,v-zone.y)>(mode==='tanghulu'?zone.r*1.55:68))continue;
 if(scene.data[texel(u,v)+3]<97)continue;
 let d=hypot(dx,dy*(mode==='egg'?1.32:1));
 if(d>r+37)continue;
 if(d<r*t.weight&&force>=.98){
 t.state=2;count++;
 if(t.weight<.94&&mode!=='nuts')fragments(u,v,6,1,mode==='egg'?10:8)
 }else if(force>.27)t.state=1
 }
 return count
}
function indent(x,y,r,dx,dy,weight){
 let flex=recipe.flex,mem=recipe.memory;
 for(let j=max(2,floor((y-r)*.5));j<min(N-2,(y+r)*.5);j++)
 for(let i=max(2,floor((x-r)*.5));i<min(N-2,(x+r)*.5);i++){
 let u=i*2-x,v=j*2-y,d=(u*u+v*v)/(r*r);if(d>1)continue;
 let k=j*N+i,f=(1-d)**2,drag=flex*mem*f*.84;
 shearX[k]=clamp(shearX[k]-dx*drag,-57,57);shearY[k]=clamp(shearY[k]-dy*drag,-57,57);

 strain[k]=max(strain[k],weight*f*mem);
 }
}
function interact(p,x,y,now,first){
 let z=contactZone(x,y),r=recipe.radius;
 let n=0,l=0,rad=24,dir=1.46,spread=2.86,delay=0;
 let onFood=scene.data[texel(x,y)+3]>115;
 let discrete=['berries','tea','boba','honey','wine','fried','nuts','coconut','dumplings','halves','sticks','paw','tanghulu','ikura'].includes(mode);
 if(mode==='melon'&&z&&z.kind==='ice'){
  if(z.burst)return;
  z.burst=true;p.lastX=x;p.lastY=y;
  playClinkSafe(now,.46);
  fragmentsCustom(z.x,z.y,22,10,8.2,['#eefdff','#b6ecff','#78d5f5','#ffffff'],true);
  spawnSparkles(z.x,z.y,6,24,['#ffffff','#b8f5ff','#7de8ff']);
  splitShell(z.x,z.y,36,.85);
  opened++;registerWork(1);if(!started)started=now;
  feedback('crack',.92);lastYield=now;shake=1.2;
  return
 }
 if(discrete&&!z||!onFood&&!z)return;
 if(discrete&&z.burst)return;
 if(discrete){z.burst=true;x=z.x;y=z.y}
 if((mode==='scallop'||mode==='crab')&&!opened&&!z)return;
 if(!first&&!discrete&&hypot(x-p.lastX,y-p.lastY)<r*(mode==='bun'?.8:.46))return;
 p.lastX=x;p.lastY=y;
 switch(mode){
 case 'egg':
 n=splitShell(x,y,r*1.12,1);l=n?min(14,4+n*2):0;rad=28;dir=1.57;spread=2.7;delay=56;
 // Pressure opens the connecting fault, but never draws yolk on an intact shell.
 if(first)for(let other of fingers.values())if(other!==p&&other.open){
 let d=hypot(x-other.x,y-other.y);
 if(d<158){
 let midX=(x+other.x)*.5,midY=(y+other.y)*.5;
 splitShell(midX,midY,33,1);releasePocket(midX,midY,5,26,1.3,2,now,166)
 }
 }
 if(n&&opened<3)fragments(x,y,48,3,9);
 break;
 case 'bar':case 'mint':case 'icing':
 n=splitShell(x,y,mode==='bar'?51:r,1);l=n?min(10,n):0;rad=mode==='bar'?26:20;
 if(n)fragments(x,y,35,4,10);
 break;
 case 'bun':
 // Crumb compresses. Only a narrow, uneven seam in the crust can open.
 n=expose(x,y,36,7,-.62+range(-.13,.13),.68);
 if(n>9){fragments(x,y,30,5,3,true);if(first&&opened>0&&opened%3===0){l=2;rad=12}}
 break;
 case 'spiral':case 'palm':
 n=expose(x,y,r*1.16,r*.86,Math.atan2(y-210,x-216)+1.57,.95);
 if(n>10)fragments(x,y,42,18,mode==='palm'?11:6,true);
 if(mode==='spiral'){l=3;rad=20}
 break;
 case 'fried':n=expose(x,y,68,59,0,1);l=30;rad=30;spread=3.14;break;
 case 'sticks':case 'coconut':case 'dumplings':case 'paw':
 n=1;indent(x,y,z.r*1.65,0,0,.81);
 if(mode==='coconut'){l=2;rad=16}
 break;
 case 'milk':case 'cake':
 n=first?1:0;break;
 case 'curd':case 'rice':case 'soup':
 n=expose(x,y,r*.85,r*.6,.4,.64);
 if(mode==='rice'&&x<208){l=0}else{l=mode==='soup'?10:4;rad=mode==='soup'?32:20}
 break;
 case 'citrus':if(!z||z.burst)return;z.burst=true;
 n=expose(z.x,z.y,56,23,Math.atan2(z.y-216,z.x-216),.91);l=10;rad=22;break;
 case 'apple':n=expose(x,y,57,13,Math.atan2(y-216,x-216),.83);l=3;rad=14;break;
 case 'potato':
 n=expose(x,y,first?101:68,first?36:45,-.62,1);
 if(n>20)fragments(x,y,46,9,7);
 l=first?18:7;rad=24;dir=-.62;spread=1.3;break;
 case 'halves':n=expose(x,y,60,91,-.22,.75);l=21;rad=31;break;
 case 'nuts':n=splitShell(x,y,57,1,z);fragments(x,y,51,5,5);break;
 case 'tea':case 'boba':case 'wine':case 'honey':
 n=expose(x,y,z.r*1.36,z.rY*1.35,0,1);
 l=z.r>20?10:4;rad=z.r>20?23:13;delay=30;break;
 case 'root':n=splitShell(x,y,39,1);if(n)fragments(x,y,34,6,7);break;
 case 'crab':
 n=splitShell(x,y,52,1);if(n){l=14;rad=25;fragments(x,y,48,5,7)}break;
 case 'snow':
 if(snowTime)return;snowTime=now;n=splitShell(x,y,69,1)+1;l=28;rad=39;fragments(x,y,47,25,10);break;
 case 'berries':
 n=expose(x,y,62,58,.15,1);fragments(x,y,38,13,6);l=18;rad=26;delay=24;break;
 case 'scallop':n=splitShell(x,y,52,1);if(n){l=14;rad=29;fragments(x,y,44,8,9)}break;
 case 'peach':
 n=expose(x,y,60,39,.55,.97);l=12;rad=29;dir=.53;spread=1.68;break;
 case 'chicken':
 n=splitShell(x,y,r*1.12,1);l=n?min(14,5+n*2):0;rad=26;dir=1.48;spread=2.6;delay=36;
 if(n)fragments(x,y,42,6,9,true);
 break;
 case 'tanghulu':
 n=splitShell(x,y,z.r*1.2,1,z)+expose(x,y,z.r*1.1,z.r*1.1,0,.95)+1;
 l=14;rad=24;spread=3.14;delay=20;
 fragmentsCustom(x,y,30,9,8,['#fff1c8','#ffcf6b','#f2a33a','#e05344'],true);
 playClinkSafe(now,.28);
 break;
 case 'melon':
 n=splitShell(x,y,r*1.06,1);
 if(n)fragmentsCustom(x,y,34,5,7,['#e5fbff','#a8ebff','#f7626b','#ff929a'],true);
 l=n?min(16,6+n*2):0;rad=26;spread=2.8;delay=28;
 break;
 case 'lotus':
 n=splitShell(x,y,r*1.08,1);
 if(n||first){fragmentsCustom(x,y,46,14,9,['#edd3dc','#d8a7b8','#f7eaee','#b87a90','#f5d078']);n=max(n,1)}
 l=0;
 break;
 case 'ikura':
 n=expose(x,y,z.r*1.25,z.rY*1.25,0,1)+1;
 l=9;rad=16;spread=3.14;delay=14;
 fragmentsCustom(x,y,z.r*.9,6,4.5,['#ff8e2b','#ffbe5c','#e64f0c','#ffe6b0']);
 break;
 case 'cornrib':
 n=splitShell(x,y,r*1.08,1);
 if(n)fragmentsCustom(x,y,38,7,6.5,['#ffd95e','#f2b629','#c46d24','#ffe89b']);
 l=n?min(10,4+n):0;rad=24;spread=2.5;delay=30;
 break;
 case 'taro':
 n=expose(x,y,r*.92,r*.72,-.35,.9)+(first?1:0);
 if(n>8||first)fragments(x,y,40,8,7,true);
 l=8;rad=25;spread=2.4;delay=22;
 break;
 case 'ramune':
 n=1;l=4;rad=18;spread=3.14;
 spawnBubbles(x,y,first?20:12,42,1.1);
 activeUntil=max(activeUntil,now+3000);
 if(marble){
  let dx=marble.x-x,dy=marble.y-y,dd=hypot(dx,dy);
  if(dd<marble.r+54){
   let nx=dd>.1?dx/dd:1,ny=dd>.1?dy/dd:0;
   marble.vx+=nx*5.5;marble.vy+=ny*5.5;playClinkSafe(now,.4)
  }
 }
 break;
 case 'camera':
 if((z&&z.kind==='lens')||(!cameraFlashed&&hypot(x-216,y-218)<60)){
  cameraFlashed=true;cameraFlash=1;cameraFlashPos={x:z?z.x:216,y:z?z.y:218};
  if(typeof synthClick==='function'){try{synthClick()}catch(_){}}
  spawnSparkles(cameraFlashPos.x,cameraFlashPos.y,16,48,['#ffffff','#8ef7ff','#ff9ee4','#c8a2ff','#ffe87c'])
 }
 n=splitShell(x,y,z&&z.kind==='ear'?42:r*1.12,1);
 if(n||(z&&z.kind==='ear')){
  n=max(n,1);
  fragmentsCustom(x,y,42,9,8,['#f8dce8','#e7c6f5','#ffd9ea','#b8a4eb','#9be9ff']);
  spawnSparkles(x,y,10,44,['#ffffff','#a6f4ff','#ffb3e6','#d5b0ff','#fff08c'])
 }
 l=0;
 break;
 case 'jelly':
 n=first?1:0;indent(x,y,r*1.75,0,0,.92);
 spawnSparkles(x,y,first?10:4,46,['#7af3f7','#c4b5fd','#ff9de2','#e6fbff']);
 activeUntil=max(activeUntil,now+1800);l=0;
 break
 }
 if(n<.5)return;
 opened++;registerWork(1);
 if(!started)started=now;
 if(mode==='egg'&&n){
 // An exposed lower edge drains a ribbon into the bottom of the pouch.
 // It stays attached to the break while fresh yolk is still feeding it.
 let tail=clamp(354-y,16,74),tx=x+range(-13,13);
 for(let i=1;i<=4;i++){
 let v=y+tail*i/4,w=x+(tx-x)*i/4;
 
 if(v<355&&opened<10)releasePocket(w,v,1,14-i*.63,1.57,.23,now,126+i*74)
 }
 }
 if(l&&drops.length<138)releasePocket(x,y,l,rad,dir,spread,now,delay);
 if(first||discrete||now-lastYield>154){
 feedback('crack',first||discrete?1:.6);lastYield=now;
 shake=hard?1.85:mode==='palm'?.96:.39
 }
}
function press(id,x,y,pressure=.5){
 if(x<18||x>414||y<18||y>414||fingers.size>=5||fingers.has(id))return;
 let now=Date.now();prime();
 if(mode==='lotus'&&isBagged()&&y<68){toggleBag(true);return}
 feedback('press');
 fingers.set(id,{x,y,lx:x,ly:y,startX:x,startY:y,lastX:x,lastY:y,born:now,move:now,next:now+620,drag:0,pressure,depth:.08,open:false,vx:0,vy:0,speedX:0,speedY:0});
 if(mode==='ramune'){spawnBubbles(x,y,10,28,1.05);activeUntil=max(activeUntil,now+2800)}
 else if(isBagged()&&diyState.bubbles>0){spawnBubbles(x,y,diyState.bubbles>=2?9:4,24,diyState.bubbles>=2?1.08:.78);activeUntil=max(activeUntil,now+2200)}
 lastAction=now;wake()
}
function move(id,x,y,pressure=.5){
 let p=fingers.get(id);if(!p)return;
 p.x=clamp(x,18,414);p.y=clamp(y,24,411);p.pressure=pressure;lastAction=Date.now();wake()
}
function lift(id,cancel=false){
 let p=fingers.get(id);if(!p)return;
 let now=Date.now();
 if(cancel)pending=[];
 if(!cancel){
 advance(p,now,16);
 if(!p.open&&(index<24||['camera','ramune','jelly','ikura','tanghulu'].includes(mode)||(mode==='melon'&&contactZone(p.x,p.y)?.kind==='ice'))){
 p.depth=max(.54,p.depth);interact(p,p.x,p.y,now,true);
 indent(p.x,p.y,recipe.radius*1.47,0,0,.65)
 }
 ghosts.push({...p,release:now});feedback('release')
 }
 fingers.delete(id);lastAction=now;wake()
}
function cancelAll(){
 fingers.clear();ghosts=[];stopFeedback();dxBag=dyBag=angle=shake=0
}
function advance(p,now,dt){
 let age=now-p.born,vx=p.x-p.lx,vy=p.y-p.ly,dist=hypot(vx,vy);
 p.speedX=clamp(vx,-25,25);p.speedY=clamp(vy,-25,25);
 p.drag+=dist;p.depth=clamp(age/recipe.delay+p.drag/38+(p.pressure-.5)*.24,.12,1);
 let r=recipe.radius;
 if(hard&&!p.cracked&&p.depth>.39&&mode!=='nuts'&&mode!=='snow'){
 splitShell(p.x,p.y,r,.5);p.cracked=true
 }
 if(!p.open&&p.depth>=.99){
 p.open=true;interact(p,p.lx,p.ly,now,true);p.opened=now
 }
 if(p.open){
 if(dist>.36){
 let n=min(18,Math.ceil(dist/12));
 for(let i=1;i<=n;i++){
 let x=p.lx+vx*i/n,y=p.ly+vy*i/n;
 interact(p,x,y,now,false);indent(x,y,recipe.radius*1.72,vx/n,vy/n,.94)
 }
 for(let a of parts){let w=clamp(1-hypot(a.x-p.x,a.y-p.y)/78);a.x+=vx*w*.44;a.y+=vy*w*.44}
 if(mode==='ramune'&&dist>3){spawnBubbles(p.x,p.y,2,18,1.02);activeUntil=max(activeUntil,now+2600)}
 else if(mode==='jelly'&&dist>4&&rand()<.55){spawnSparkles(p.x,p.y,2,26,['#7af3f7','#c4b5fd','#ff9de2','#e6fbff'])}
 else if(isBagged()&&diyState.bubbles>0&&dist>4&&rand()<(diyState.bubbles>=2?.65:.28)){spawnBubbles(p.x,p.y,diyState.bubbles>=2?2:1,16,diyState.bubbles>=2?1.08:.76);activeUntil=max(activeUntil,now+2200)}
 }else if(now-p.opened<440){
 indent(p.x,p.y,r*1.62,0,0,.6+.4*clamp((now-p.opened)/354))
 }
 }else if(['ikura','boba','tea'].includes(mode)&&dist>2&&p.depth>.22){
 let n=min(10,Math.ceil(dist/14));
 for(let i=1;i<=n;i++)interact(p,p.lx+vx*i/n,p.ly+vy*i/n,now,false)
 }
 if(dist>.16){
 p.move=now;p.vx+=vx;p.vy+=vy;p.travel=(p.travel||0)+dist;
 let speed=clamp(dist/dt),gap=(hard?107:151)+(level===1?60:0)+noise(p.x/41,p.y/42)*54;
 if(now-lastRub>gap-speed*38&&p.travel>10){
 feedback('rub',.18+.44*speed);p.travel=0;lastRub=now
 }
 }else if(p.open&&now>p.next&&now-p.move>135){
 if(age<(mode==='snow'?3000:1500))feedback('hold');
 p.next=now+range(230,340)+min(650,age*.17)
 }
 p.lx=p.x;p.ly=p.y
}
function update(now,dt){
 let xs=0,ys=0,turn=0,pts=[...fingers.values()],f=1-Math.exp(-dt/77);
 let animate=pts.length||ghosts.length||activeUntil>=now;
 tickFeedback(now);
 for(let p of pts){
 advance(p,now,dt);
 xs+=clamp((p.x-p.startX)*.09+p.vx*.09,-14,14);ys+=clamp((p.y-p.startY)*.09+p.vy*.09,-14,14);
 turn+=((p.x-216)*p.vy-(p.y-216)*p.vx)*.000005;
 p.vx*=1-f;p.vy*=1-f
 }
 dxBag+=(xs/max(1,pts.length)-dxBag)*f;dyBag+=(ys/max(1,pts.length)-dyBag)*f;angle+=(clamp(turn,-.069,.069)-angle)*f;
 if(pts.length>=2){
 let [a,b]=pts,d=hypot(a.x-b.x,a.y-b.y);
 if(pairDistance&&a.open&&b.open){
 let delta=d-pairDistance;
 if(delta*stretchStep<0)stretchStep=0;
 stretchStep+=delta;
 if(abs(stretchStep)>32&&now-lastStretch>114&&now-lastCrack>85){
 let closing=stretchStep<0;
 buzz(closing?.62:hard?.4:.26);
 if(!closing&&d>166&&level>1)buzz(.26,88);
 rubSound(.53,now);lastStretch=now;stretchStep=0
 }
 }
 pairDistance=d
 }else pairDistance=stretchStep=0;
 if(broken){
 let msg=recipe.tip;
 if(index===0&&opened>3)msg=opened>9?'试试双指向中间挤':'双指合拢，再慢慢拉开';
 if(mode==='peach'&&opened>4)msg='再把桃泥揉回来';
 if(mode==='nuts'&&zones.every(z=>z.burst))msg='轻轻揉开栗仁';
 if(mode==='ikura'&&zones.length&&zones.every(z=>z.burst))msg='鱼籽全爆开啦，揉匀醋饭吧';
 if(mode==='tanghulu'&&zones.length&&zones.every(z=>z.burst))msg='糖衣碎完啦，再搓两下';
 if(mode==='melon'&&opened>1&&zones.some(z=>z.kind==='ice')&&zones.filter(z=>z.kind==='ice').every(z=>z.burst))msg='冰块碎啦，捏开冰镇西瓜';
 setHint(msg)
 }
 let h=dt/16.67,bagged=isBagged();
 for(let a of parts){
 a.age+=dt;
 if(a.age<min(590,a.life)){
 a.x+=a.vx*h;a.y+=a.vy*h;
 let fr=(bagged?.88:.81)**h;
 a.vx*=fr;a.vy=a.vy*fr+(bagged?.095:.055)*h;a.t+=a.spin*h
 }
 if(bagged)confine(a,a.sz+2,h);
 else{
  let lo=16+a.sz*.4,hi=416-a.sz*.4;
  if(a.x<lo){a.x=lo;a.vx*=-.18}else if(a.x>hi){a.x=hi;a.vx*=-.18}
  if(a.y<lo){a.y=lo;a.vy*=-.18}else if(a.y>hi){a.y=hi;a.vy*=-.18}
 }
 }
 parts=parts.filter(a=>a.stay||a.age<a.life);
 // Ambient bubbles (ramune, snow, DIY fizzy pouch)
 if(bagged&&(mode==='ramune'||(mode==='snow'&&snowTime)||(diyState.bubbles>0&&(pts.length||now<activeUntil)))){
  let gap=mode==='ramune'?95:diyState.bubbles>=2?95:210;
  if(now-lastBubbleSpawn>gap&&bubbles.length<(mode==='ramune'?36:diyState.bubbles>=2?54:24)){
   lastBubbleSpawn=now;
   spawnBubbles(range(88,344),mode==='ramune'?range(290,362):range(316,362),mode==='ramune'||diyState.bubbles>=2?2:1,28,mode==='ramune'?1.05:diyState.bubbles>=2?1.08:.78)
  }
 }
 for(let b of bubbles){
  b.age+=dt;
  b.x+=(b.vx+sin(now*b.wob+b.phase)*.28)*h;
  b.y+=b.vy*h;
  b.vx*=.97**h;
  if(bagged){
   b.x=clamp(b.x,56,376);
   if(b.y<58){b.y=58;b.age=b.life}
  }
 }
 bubbles=bubbles.filter(b=>b.age<b.life);
 for(let sp of sparkles){
  sp.age+=dt;sp.x+=sp.vx*h;sp.y+=sp.vy*h;sp.vx*=.92**h;sp.vy=sp.vy*.92**h+.02*h;sp.rot+=sp.vrot*h
 }
 sparkles=sparkles.filter(sp=>sp.age<sp.life);
 if(cameraFlash>0)cameraFlash=max(0,cameraFlash-dt/380);
 if(bagTearAnim>0){
  bagTearAnim=max(0,1-(now-bagTearStart)/450);
  if(bagTearAnim===0&&tornFilm){if(tornFilm.el&&tornFilm.el.dispose)tornFilm.el.dispose();tornFilm=null}
 }
 if(marble&&mode==='ramune'){
  marble.vx+=sin(now*.0019)*.012*h;
  marble.vy+=.055*h;
  for(let p of pts){
   let dx=marble.x-p.x,dy=marble.y-p.y,dd=hypot(dx,dy),minD=marble.r+24;
   if(dd<minD){
    let nx=dd>.05?dx/dd:1,ny=dd>.05?dy/dd:0,ov=minD-dd;
    marble.x+=nx*ov*.55;marble.y+=ny*ov*.55;
    marble.vx+=nx*ov*.14+p.speedX*.38;
    marble.vy+=ny*ov*.14+p.speedY*.38;
    if(ov>3){spawnBubbles(marble.x,marble.y,3,18,.9);playClinkSafe(now,.26);buzz(.16)}
   }
  }
  marble.x+=marble.vx*h;marble.y+=marble.vy*h;
  marble.vx*=.955**h;marble.vy*=.955**h;
  marble.rot+=marble.vx*.025*h;
  let bHit=0;
  if(bagged){
   let pad=marble.r+4;
   let top=bounds[0][limitX(marble.x)]+pad,right=bounds[1][limitX(marble.y)]-pad;
   let bot=bounds[2][limitX(marble.x)]-pad,left=bounds[3][limitX(marble.y)]+pad;
   if(marble.x<left){bHit=max(bHit,abs(marble.vx));marble.x=left;marble.vx=abs(marble.vx)*.58}
   else if(marble.x>right){bHit=max(bHit,abs(marble.vx));marble.x=right;marble.vx=-abs(marble.vx)*.58}
   if(marble.y<top){bHit=max(bHit,abs(marble.vy));marble.y=top;marble.vy=abs(marble.vy)*.58}
   else if(marble.y>bot){bHit=max(bHit,abs(marble.vy));marble.y=bot;marble.vy=-abs(marble.vy)*.58}
  }else{
   if(marble.x<42){bHit=max(bHit,abs(marble.vx));marble.x=42;marble.vx=abs(marble.vx)*.52}
   else if(marble.x>390){bHit=max(bHit,abs(marble.vx));marble.x=390;marble.vx=-abs(marble.vx)*.52}
   if(marble.y<42){bHit=max(bHit,abs(marble.vy));marble.y=42;marble.vy=abs(marble.vy)*.52}
   else if(marble.y>390){bHit=max(bHit,abs(marble.vy));marble.y=390;marble.vy=-abs(marble.vy)*.52}
  }
  if(bHit>2.2)playClinkSafe(now,clamp(bHit*.08,.18,.48))
 }
 ghosts=ghosts.filter(a=>now-a.release<730);shake*=1-f;
 if(animate||pockets.length)moveFluid(now,dt);
 updateWalls(dt);
 if(animate||pockets.length)rebuild(now)
}
// Soft foods are sampled through a displacement field. No cells are removed.
function deform(p,force){
 let r=recipe.radius*1.52+15,reach=r*(mode==='bun'?1.28:1),flex=recipe.flex;
 let vx=clamp((p.x-p.startX)*.36+p.vx*.26,-46,46),vy=clamp((p.y-p.startY)*.36+p.vy*.26,-46,46);
 for(let j=max(1,floor((p.y-reach)*.5));j<min(N-1,(p.y+reach)*.5);j++)
 for(let i=max(1,floor((p.x-reach)*.5));i<min(N-1,(p.x+reach)*.5);i++){
 let k=j*N+i,x=i*2-p.x,y=j*2-p.y,d=(x*x+y*y)/(reach*reach);
 if(d>1)continue;
 let t=(1-d)**3*force,b=t*flex;
 stretchX[k]+=b*(x*.43-vx*.72);stretchY[k]+=b*(y*.59-vy*.72);
 sink[k]+=t
 }
}

function rebuild(now){
 let source=scene.data,output=rgba.data,w=scene.food.el.width,ratio=D;
 if(!broken&&!fingers.size&&!ghosts.length)return;
 stretchX.set(shearX);stretchY.set(shearY);sink.set(strain);
 for(let p of fingers.values())deform(p,p.depth);
 for(let p of ghosts){
 let elapsed=now-p.release;
 let f=mode==='bun'?Math.exp(-elapsed/246):mode==='jelly'?Math.exp(-elapsed/215)*cos(elapsed*.022):Math.exp(-elapsed/146)*cos(elapsed*.014);
 deform(p,p.depth*f)
 }
 let snow=snowTime?clamp((now-snowTime-105)/570):0;
 let [red,green,blue]=fill;
 let egg=mode==='egg',bread=mode==='bun',nut=mode==='nuts',boba=mode==='boba'||mode==='tea',soft=recipe.flex>.8;
 for(let j=8;j<N-8;j++)for(let i=8,k=j*N+i;i<N-8;i++,k++){
 let x=i*2,y=j*2;
 let dx=stretchX[k],dy=stretchY[k],u=clamp(x+dx,1,429),v=clamp(y+dy,1,429);
 let l=(floor(v*.5))*N+floor(u*.5),m=floor(v)*S+floor(u);
 let opening=cut[l],crack=0,light=1;
 if(hard){
 let cell=scene.tiles[cellIndex[l]];
 if(cell.state===2){
 opening=1;
 if(nut&&cell.weight<.96)opening=.12;
 if((mode==='mint'||mode==='bar')&&cell.weight<.84)opening=.24;
 }else if(cell.state===1){
 let edge=joint[l];
 crack=max(0,1-edge*.49)*.28;
 light+=shineSide[l]*.21+(edge>1&&edge<2?.086:0)
 }
 
 if(egg&&cell.state===2){
 let left=scene.tiles[cellIndex[l-1]].state!==2,above=scene.tiles[cellIndex[l-N]].state!==2;
 if(left||above)light*=.75
 }
 }
 let z=depth[k];
 if(snow>0){
 let t=clamp((snow*297-hypot(x-216,y-216)+foam[k]*180)/46);
 opening=max(opening,t);z+=t*(1+.65*gloss[k])
 }
 let edgeFlow=clamp((z+foam[k]*min(1,z*3)-.048)*3.5),wet=0,wr=0,wg=0,wb=0;
 if(edgeFlow>0){
 let f=1.28/(.4+z*.32);
 let ax=(depth[k+1]-depth[k-1])*f+.069*gloss[k],ay=(depth[k+N]-depth[k-N])*f+.095*gloss[k];
 let luma=clamp((.845+.37*ax+.42*ay)/sqrt(1+ax*ax+ay*ay));
 let shine=clamp(luma**33*.79+.19*max(0,1-z)+.026);
 let marble=mixing[k]/max(.01,z);
 let val=.63+.39*luma+.14*marble+foam[k]*.7+.085*gloss[k];
 if(index===25)shine=.34+gloss[k]*.25;
 if(index===31||index===28||index===24)shine+=.17*marble;
 if(mode==='chicken'||mode==='tanghulu'||mode==='cornrib')shine+=.15;
 if(mode==='melon'||mode==='ikura'||mode==='ramune')shine+=.19;
 if(mode==='taro')shine+=.09;
 if(mode==='jelly')shine+=.22+gloss[k]*.18;
 wr=red*val*(1-shine)+255*shine;wg=green*val*(1-shine)+253*shine;wb=blue*val*(1-shine)+239*shine;
 wet=edgeFlow
 }
 let dent=sink[k],relief=clamp((sink[k+1]-sink[k-1]+sink[k+N]-sink[k-N])*1.55,-.22,.26);
 light*=clamp(1-dent*(bread?.29:soft?.18:.115)-relief-crack,.45,1.31);
 let src=4*(floor(v*ratio)*w+floor(u*ratio)),a=source[src+3]/255;
 // The white lining is opaque even before yolk reaches the break.
 // A filled pocket may only show through missing shell or in empty bag space.
 let cover=opening;
 if(!hard&&mode!=='potato'&&mode!=='spiral'&&mode!=='palm'&&!bread){
 cover=max(opening,mode==='fried'?1:mode==='berries'?.87:mode==='peach'?.91:1)
 }
 if(mode==='snow')cover=max(cover,snow);
 if(mode==='berries'||mode==='peach')cover=max(cover,.88);
 if(egg&&a<.66&&wet>0&&opened<2&&y<282)wet*=.05;
 if(egg&&opened>1&&z>.27){
 // Liquid presses the loose lower shell from inside. Sound shell stays opaque.
 let tile=scene.tiles[cellIndex[l]];
 if(tile.state===1&&y>203&&z>.81&&tile.weight<1.17)tile.loose=true;
 if(tile.loose)cover=max(cover,clamp((z-.16)*2.7))
 }
 let blend=wet*(a>.55?cover:1);
 if(mode==='bar'||mode==='mint'){
 // Dark crumbs float on top of the cream after a chocolate tile breaks.
 if(opening<.3&&opening>0)blend*=.2
 }
 if(mode==='lotus')blend=0;
 
 let core=opening;
 if(egg&&core>.6&&stain[k]>.04)blend=max(blend,clamp(stain[k]*2.37));
 if(boba||mode==='berries'||mode==='fried'||mode==='honey'||mode==='wine'||mode==='ikura')core*=.81;
 let under=m*4;
 let ink=(1-core)*(1-blend)*light,tint=core*(1-blend)*light;
 let rr=inside[under]*tint+wr*blend,gg=inside[under+1]*tint+wg*blend,bb=inside[under+2]*tint+wb*blend;
 if(mode==='camera'&&core>.2){
  let shim=.5+.5*sin((x+y)*.08+now*.004);
  rr+=shim*18*core;gg+=cos((x-y)*.07)*.5*16*core;bb+=22*core
 }
 if(mode==='jelly'){
  let pulse=.5+.5*sin(now*.003);
  rr+=pulse*6*a;gg+=pulse*14*a;bb+=pulse*20*a
 }
 if(boba&&opening>0){rr-=opening*7;gg-=opening*9;bb-=opening*6}
 if(egg&&blend>.04){
 let gleam=max(0,.2*gloss[k]+.074*foam[k]+.05)*blend;
 gg+=gleam*112;bb+=gleam*40
 }
 if(mode==='potato'&&opening>0){let grain=sin(.18*x+.26*y+gloss[k]*4)*7*opening;rr+=grain;gg+=grain}
 if(bread&&dent>.1){let grain=foam[k]*165*dent;rr+=grain;gg+=grain;bb+=grain}
 // Bilinear interpolation keeps the compressed texture continuous even
 // when the finger pulls a soft surface by several dozen pixels.
 let base=4*(y*S+x);
 for(let sy=0;sy<2;sy++){
 let o=base+sy*S*4;
 for(let sx=0;sx<2;sx++,o+=4){
 let u2=u+sx+.5*((stretchX[k+sx]-dx)+(stretchX[k+sy*N]-dx));
 let v2=v+sy+.5*((stretchY[k+sx]-dy)+(stretchY[k+sy*N]-dy));
 let q=4*(floor(v2*ratio)*w+floor(u2*ratio));
 output[o]=source[q]*ink+rr;output[o+1]=source[q+1]*ink+gg;output[o+2]=source[q+2]*ink+bb;output[o+3]=max(source[q+3],255*blend)
 }}
 }
 body.c.putImageData(rgba,0,0)
}
// The seam presses into the filling. Contact draws a temporary, curved ridge
// with highlights on the loaded side and an inset shadow below it.
function ridge(c,x,y,u,v,bend,width,strength){
 let dx=u-x,dy=v-y,d=hypot(dx,dy);if(d<12||strength<.015)return;
 local(c,x,y,Math.atan2(dy,dx),()=>{
 c.globalAlpha*=clamp(strength);
 let a=.38*d;
 shape(c,[0,0,'Q',a,bend-width,d,0,'Q',a,bend+width*.25,0,0],
 lin(c,0,0,d,0,'#fffdf700','#fffcf3cf','#fffefe00'));
 shape(c,[0,0,'Q',a,bend+width*.23,d,0,'Q',a,bend+width*.94,0,0],lin(c,0,0,d,0,'#39241300','#52392057','#51371c00'));
 shape(c,[0,0,'Q',a,bend,d,0],null,lin(c,0,0,d,0,'#ffffff00','#ffffffdf','#ffffff00'),1.1)
 })
}
function filmContact(c,p,force){
 let x=p.x-dxBag,y=p.y-dyBag;
 c.save();c.globalAlpha=clamp(force);
 oval(c,x,y,51,49,radial(c,x,y,51,'#4a230e68','#5d351826','#fdfaed00'));
 shine(c,x+13,y+22,29,6,.62,-.49);
 let v=hypot(p.vx,p.vy),dir=v>4?Math.atan2(-p.vy,-p.vx):Math.atan2(216-y,216-x);
 for(let j=-2;j<=2;j++){
 let t=dir+.28*j+.07*sin(x*.06+j),d=65+abs(j)*22+min(78,v*1.5);
 ridge(c,x+cos(t)*11,y+sin(t)*11,x+d*cos(t),y+d*sin(t),j*6,range(4,12),.66-.075*abs(j))
 }
 let corners=[[34,41],[395,38],[389,381],[44,392]];
 for(let [u,v] of corners){
 let d=hypot(u-x,v-y),s=clamp(1-d/235);
 ridge(c,x,y,u,v,16,14,s);ridge(c,x+14,y,u,v,-9,6,s)
 }
 c.restore()
}
function lip(c,k){
 let w=walls[k],amount=w.stretch;
 if(abs(amount)<.012)return;
 let along=w.center,across=bounds[k][limitX(along)];
 local(c,k%2?across:along,k%2?along:across,k*Math.PI*.5,()=>{
 let b=amount*25;
 c.globalAlpha=clamp(abs(amount)*1.16);
 // The translucent fold covers the outermost part of the moving mass.
 shape(c,[-119,-8,'Q',-7,2*b+16,119,-8,'Q',-5,-2*b-22,-119,-8],
 lin(c,0,-14,0,b+11,'#fffdf700','#fffef3d1','#e7dcd38c','#78492535'));
 shape(c,[-107,-5,'Q',0,2*b+14,107,-5],null,'#fffff6da',2.1);
 shine(c,-12,b*.67,67,7,.93,-.07);
 ridge(c,-99,0,32,85,-16,10,.93);ridge(c,98,1,15,81,20,12,.85)
 })
}
function membrane(c,now){
 let total=0;
 for(let k=0;k<4;k++){
 lip(c,k);let load=max(walls[k].stretch,edgeLoad[k]);
 for(let p of fingers.values()){
 let gap=[p.y-52,380-p.x,380-p.y,p.x-50][k];
 load=max(load,clamp(1-gap/69)*p.depth)
 }
 if(load<.015)continue;
 total+=load;
 c.save();c.globalAlpha=load*.72;
 trace(c,17,k,k+1);paint(c,null,'#63412738',21);
 trace(c,22,k,k+1);paint(c,null,'#fffdf796',12);
 trace(c,27,k,k+1);paint(c,null,'#fffdf7bf',2.2);
 for(let j=1;j<9;j++){
 let [x,y]=edge(k,j*.1);
 ridge(c,x,y,x+(216-x)*.46+18*sin(j*37),y+(216-y)*.46+12*cos(j*17),sin(j*8)*17,8,.45)
 }
 c.restore()
 }
 if(drops.length){
 let speed=0,x=0,y=0;
 for(let p of drops){x+=p.x;y+=p.y;speed+=abs(p.vx)+abs(p.vy)}
 x/=drops.length;y/=drops.length;
 let a=clamp(speed/drops.length*.12+.12+total*.13);
 shine(c,x-34,y-18,101,14,a*.48,-.46);
 ridge(c,x-143,y+64,x+123,y-54,63,12,a*.69);
 ridge(c,x-130,y+61,x+101,y-49,58,3,a*.68)
 }
}
function strands(c){
 if(!['milk','cake','dumplings','potato','crab','honey','peach','rice','taro','jelly'].includes(mode)||!broken)return;
 let pts=[...fingers.values()],x,y,u,v,d,syrup=['potato','crab','honey'].includes(mode);
 let col=mode==='taro'?'#c39af0de':mode==='jelly'?'#8bf6fadb':mode==='peach'?'#ff99adda':syrup?'#ffd796bc':'#fff8eada';
 if(diyState.fillHex)col='rgba('+fill[0]+','+fill[1]+','+fill[2]+',.82)';
 if(pts.length>=2){
  let [a,b]=pts;if(!a.open||!b.open||hypot(a.x-b.x,a.y-b.y)-hypot(a.startX-b.startX,a.startY-b.startY)<12)return;
  d=hypot(a.x-b.x,a.y-b.y);if(d<64||d>311)return;
  x=a.x-dxBag;y=a.y-dyBag;u=b.x-dxBag;v=b.y-dyBag
 }else if(pts.length===1&&['taro','peach','jelly','milk','cake'].includes(mode)){
  let a=pts[0];if(!a.open&&hypot(a.x-a.startX,a.y-a.startY)<32)return;
  x=216;y=216;u=a.x-dxBag;v=a.y-dyBag;
  d=hypot(u-x,v-y);if(d<36||d>260||hypot(a.x-a.startX,a.y-a.startY)<26)return
 }else return;
 for(let j=-1;j<=1;j++){
  let y1=y+j*12,v1=v+j*18,w=(syrup?4:mode==='taro'?14:mode==='jelly'?12:16)*(1-d/335);
  let m=(x+u)/2,n=(y1+v1)/2+d*.07+j*12;
  shape(c,[x,y1-w,'Q',m,n-w*.31,u,v1-w,u,v1+w,'Q',m,n+w*.31,x,y1+w],lin(c,x,y1,u,v1,'#fffae500',col,'#fff3ca00'));
  shape(c,[x,y1-w,'Q',m,n-w*.31,u,v1-w],null,mode==='jelly'?'#d8ffffb8':'#fff9e993',1.1)
 }
}
function drawMarble(c){
 if(!marble)return;
 let {x,y,r,rot}=marble;
 c.save();
 oval(c,x+3,y+6,r*.92,r*.82,'#0c455936');
 oval(c,x,y,r,r,radial(c,x-r*.3,y-r*.32,r*1.25,'#f5ffffd8','#8ee8faaa','#2b9ec2bf','#186d8aa8'),'#e2fbffcf',1.2);
 c.save();c.beginPath();c.arc(x,y,r-1.5,0,TAU);c.clip();
 local(c,x,y,rot,()=>{
  shape(c,[-r*.55,-r*.1,'Q',0,-r*.55,r*.6,-r*.1,'Q',0,r*.22,-r*.55,-r*.1],lin(c,-r*.5,0,r*.5,0,'#ffffff00','rgba('+fill[0]+','+fill[1]+','+fill[2]+',.58)','#ffffff00'));
  oval(c,r*.24,r*.26,r*.48,r*.32,radial(c,r*.24,r*.26,r*.5,'#dfffffdd','#54d8f255','#54d8f200'));
  oval(c,-r*.15,-r*.3,3.2,2.2,'#ffffff90');
  oval(c,r*.28,-r*.08,2.1,2.1,'#e2ffff99')
 });
 c.restore();
 shine(c,x-r*.34,y-r*.38,r*.46,r*.18,.88,-.62);
 oval(c,x-r*.48,y-r*.2,2.8,2.2,'#ffffffea');
 c.restore()
}
function drawBubbles(c){
 if(!bubbles.length)return;
 c.save();
 for(let b of bubbles){
  let fade=clamp(min(b.age/140,(b.life-b.age)/420));
  c.globalAlpha=fade*.86;
  oval(c,b.x,b.y,b.r,b.r,radial(c,b.x-b.r*.32,b.y-b.r*.32,b.r*1.15,'#ffffffc9','#c4f6ff38','#8ee3fa18'),'#eefeffcc',.9);
  oval(c,b.x-b.r*.34,b.y-b.r*.34,b.r*.3,b.r*.22,'#ffffffeb',null,0,-.6)
 }
 c.restore()
}
function drawSparkles(c){
 if(!sparkles.length)return;
 c.save();
 for(let sp of sparkles){
  let fade=clamp(min(sp.age/90,(sp.life-sp.age)/320));
  c.globalAlpha=fade;
  local(c,sp.x,sp.y,sp.rot,()=>{
   let r=sp.r;
   if(sp.star){
    shape(c,[0,-r,r*.28,-r*.28,r,0,r*.28,r*.28,0,r,-r*.28,r*.28,-r,0,-r*.28,-r*.28],sp.color)
   }else{
    oval(c,0,0,r*.48,r*.48,sp.color)
   }
  })
 }
 c.restore()
}
function drawJellyAura(c,now){
 let pulse=.5+.5*sin(now*.0028);
 c.save();
 c.globalCompositeOperation='lighter';
 oval(c,216,204,158+pulse*18,148+pulse*14,radial(c,216,192,168+pulse*16,'rgba(122,243,247,'+(.22+pulse*.14)+')','rgba(176,148,255,'+(.14+pulse*.09)+')','rgba(122,243,247,0)'));
 for(let i=0;i<6;i++){
  let bx=152+i*25.5,by=242+abs(i-2.5)*4;
  let sway1=sin(now*.0036+i*1.1)*13+dxBag*.35;
  let sway2=sin(now*.0042+i*1.35+1.1)*22+dxBag*.6;
  let len=92+(i===2||i===3?34:i===1||i===4?18:0)+sin(now*.0025+i)*8;
  shape(c,[bx,by,'Q',bx+sway1,by+len*.48,bx+sway2,by+len],null,i%2?'rgba(122,243,247,'+(.22+pulse*.16)+')':'rgba(198,176,255,'+(.2+pulse*.15)+')',4.5-abs(i-2.5)*.45)
 }
 c.restore()
}
function pressureClip(c){
 c.beginPath();
 for(let k=0;k<4;k++){
 let wall=walls[k];
 for(let i=0;i<=68;i++){
 let [x,y]=edge(k,i/68),pos=k%2?y:x;
 let b=wall.stretch*12*clamp(1-((pos-wall.center)/106)**2)**2;
 x+=(216-x)*.066;y+=(216-y)*.066;
 if(k%2)x+=k===1?-b:b;else y+=k===0?b:-b;
 if(i===0&&k===0)c.moveTo(x,y);else c.lineTo(x,y)
 }}
 c.closePath();c.clip()
}
function render(c,t,now){
 let saved=seed;seed=18;
 let squeeze=0;for(let p of fingers.values())squeeze+=p.depth;
 for(let p of ghosts){let a=(now-p.release)/340;squeeze+=p.depth*cos(a*8)*Math.exp(-a*4)}
 c.save();c.translate(216+dxBag+shake*sin(now*.19),216+dyBag+shake*cos(now*.14));c.rotate(angle);
 if(fingers.size>=2){
 let [a,b]=fingers.values(),x=a.x-b.x,y=a.y-b.y;
 let stretch=clamp((hypot(x,y)-hypot(a.startX-b.startX,a.startY-b.startY))*.0004,-.052,.052),tilt=Math.atan2(y,x);
 c.rotate(tilt);c.scale(1+stretch,1-stretch*.66);c.rotate(-tilt)
 }
 c.scale(1+squeeze*.009+(edgeLoad[1]+edgeLoad[3])*.016,1-squeeze*.013+(edgeLoad[0]+edgeLoad[2])*.014);c.translate(-216,-216);
 c.drawImage(scene.back.el,0,0,S,S);
 if(mode==='jelly')drawJellyAura(c,now);
 let bagged=isBagged();
 c.save();
 if(bagged)pressureClip(c)
 c.drawImage((broken||fingers.size||ghosts.length)?body.el:scene.food.el,0,0,S,S);
 strands(c);
 for(let a of parts){
 local(c,a.x,a.y,a.t,()=>{
 c.globalAlpha=(a.stay?.92:clamp((a.life-a.age)/310))*(a.ice?.84:1);
 let r=a.sz;
 if(a.ice){
  shape(c,a.poly,lin(c,-r,-r,r,r,'#ffffffe8',a.color,'#7cd5f599'),'#eafcffd9',.95);
  shape(c,a.poly.slice(0,4),null,'#ffffffef',1.15)
 }else{
  shape(c,a.poly,lin(c,-r,-r,r,r,a.color,a.color,'#715439'),'#47271654',.67);
  shape(c,a.poly.slice(0,4),null,'#fffad7a8',1)
 }
 })
 }
 if(mode==='ramune')drawMarble(c);
 drawBubbles(c);
 drawSparkles(c);
 if(bagged){
 c.restore();c.save();trace(c,5);c.clip();membrane(c,now);
 for(let p of fingers.values())filmContact(c,p,.21+p.depth*.79);
 for(let p of ghosts)filmContact(c,p,clamp(1-(now-p.release)/410)**2*.93)
 }
 c.restore();
 if(bagged)c.drawImage(scene.film.el,0,0,S,S);
 if(bagTearAnim>0&&tornFilm){
  let e=1-bagTearAnim;
  c.save();
  c.globalAlpha=bagTearAnim*bagTearAnim;
  c.translate(216+e*92,216-e*165);c.rotate(e*.28);c.translate(-216,-216);
  c.drawImage(tornFilm.el,0,0,S,S);
  c.restore()
 }
 if(cameraFlash>0){
  let e=1-cameraFlash,{x:fx,y:fy}=cameraFlashPos;
  c.save();
  c.globalAlpha=cameraFlash*.55;
  oval(c,fx,fy,190,190,radial(c,fx,fy,190,'#ffffff','#9ef7ff88','#ffffff00'));
  c.globalAlpha=cameraFlash*.92;
  oval(c,fx,fy,26+e*138,26+e*138,null,'#ffffff',3.5*cameraFlash+1);
  c.restore()
 }
 c.restore();seed=saved;
 let isDark=typeof darkItems!=='undefined'&&darkItems.has(index);
 for(let p of fingers.values()){
 if(index>=24){
 oval(t,p.x,p.y,19,19,isDark?'#7af3f728':'#ffffff20',isDark?'#a8fbff':'#fff8ee',1.5);
 if(!p.open){t.beginPath();t.arc(p.x,p.y,19,-Math.PI/2,p.depth*TAU-Math.PI/2);paint(t,null,isDark?'#6be8f2':'#c53924',2.5)}
 }else oval(t,p.x,p.y,10,10,'#efeff3a1','#483c351f',1.2)
 }
 for(let p of ghosts){
 let f=(now-p.release)/350;if(f>1)continue;t.save();t.globalAlpha=clamp(1-f)*.49;
 oval(t,p.x,p.y,12+f*28,12+f*28,null,isDark?'#8ef7ff':'#fff8e6',1.7);t.restore()
 }
}
let ticking=false;
function wake(){if(!ticking){ticking=true;requestAnimationFrame(frame)}}
function frame(){
 ticking=false;if(!playing())return;
 let now=Date.now(),dt=clamp(now-lastFrame,1,44);lastFrame=now;
 update(now,dt);redraw(now);
 if(fingers.size||ghosts.length||pending.length||pockets.length||bubbles.length||sparkles.length||cameraFlash>0||bagTearAnim>0||mode==='jelly'||now<activeUntil||now-lastAction<1420)wake()
}
