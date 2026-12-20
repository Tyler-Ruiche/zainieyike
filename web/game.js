const paper=$('wood'),board=$('surface'),ctx=board.getContext('2d'),overlay=$('touch').getContext('2d'),meter=$('beat').getContext('2d');
ctx.scale(2,2);overlay.scale(2,2);meter.scale(2,2);
let lastDark=null;
function isDarkItem(n){return typeof darkItems!=='undefined'&&darkItems.has(n)}
function getWave2Order(){return typeof wave2Order!=='undefined'?wave2Order:Array.from({length:items.length-24},(_,i)=>24+i)}
function getFullOrder(){
 const w2=getWave2Order();
 return [...w2,...Array.from({length:24},(_,i)=>i)]
}
function background(force=false){
 let dark=isDarkItem(index);
 let k=min(1.5,1600/innerWidth,1480/innerHeight);
 let w=Math.max(1,Math.round(innerWidth*k)),h=Math.max(1,Math.round(innerHeight*k));
 if(!force&&lastDark===dark&&paper.width===w&&paper.height===h)return;
 lastDark=dark;paper.width=w;paper.height=h;
 (dark&&typeof darkWood==='function'?darkWood:wood)({el:paper,c:paper.getContext('2d')});
 let meta=document.querySelector('meta[name="theme-color"]');
 if(meta)meta.content=dark?'#141928':'#e5c3a1'
}
let resizeTimer,toastTimer;
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>background(true),160)});
function playing(){return !$('play').hidden&&!document.hidden}
function redraw(now){
 ctx.clearRect(0,0,S,S);overlay.clearRect(0,0,S,S);render(ctx,overlay,now);
 updateBagBtn();
 if(index>=24){meter.clearRect(0,0,206,28);beat(meter,103,14,now)}
}
let lastBagUi='';
function updateBagBtn(){
 const bagged=typeof isBagged==='function'?isBagged():(index!==26);
 const highlight=typeof unbaggable!=='undefined'&&unbaggable.has(index)&&bagged;
 const key=bagged+':'+highlight;
 if(lastBagUi===key)return;
 lastBagUi=key;
 const btn=$('bagBtn'),label=btn.querySelector('span');
 if(label)label.textContent=bagged?'拆袋':'套袋';
 btn.classList.toggle('highlight',highlight)
}
function refresh(){
 let extra=index>=24,dark=isDarkItem(index),w2=getWave2Order();
 document.body.classList.toggle('dark',dark);
 $('play').classList.toggle('dark',dark);
 $('play').classList.toggle('extra',extra);
 background();
 const title=items[index][0],h1=$('title');
 h1.textContent=title;
 h1.classList.toggle('long',title.length>=6);
 const tagText=extra&&typeof wave2Tags!=='undefined'?wave2Tags[index]:'';
 $('tag').textContent=tagText||'';
 $('tag').hidden=!tagText;
 if(extra){
  const pos=w2.indexOf(index);
  const num=pos>=0?pos+1:index-23;
  $('count').innerHTML='再捏一颗 <i>第二弹</i> <small>'+String(num).padStart(2,'0')+' / '+w2.length+'</small>'
 }else{
  $('count').textContent=String(index+1).padStart(2,'0')+' / 24'
 }
 $('pulse').hidden=!extra;
 updateBagBtn();
 redraw(Date.now());wake()
}
function showHint(s){$('hint').textContent=s}
function notify(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,1900)}
let dualMode=false,toppingOpen=false,shakerDown=false;
const mirrored=new Set();
function isShaking(){return toppingOpen&&typeof activeTopping!=='undefined'&&!!activeTopping}
function coords(e){
 let box=board.getBoundingClientRect();
 return [(e.clientX-box.left)*S/box.width,(e.clientY-box.top)*S/box.height,e.pressure||.5]
}
function sendPointer(fn,id,x,y,pressure){fn(id,x,y,pressure)}
board.onpointerdown=e=>{
 if(isShaking()){
  if(e.button!==0)return;
  e.preventDefault();
  shakerDown=true;
  try{board.setPointerCapture(e.pointerId)}catch(_){}
  const [x,y]=coords(e);
  if(typeof moveShaker==='function')moveShaker(x,y,true);
  wake();return
 }
 if(e.button!==0&&e.button!==2)return;
 e.preventDefault();
 try{board.setPointerCapture(e.pointerId)}catch(_){}
 const [x,y,p]=coords(e);
 sendPointer(press,e.pointerId,x,y,p);
 if(dualMode||e.shiftKey||e.button===2){
  mirrored.add(e.pointerId);
  sendPointer(press,-e.pointerId-10,S-x,S-y,p)
 }
};
board.onpointermove=e=>{
 const [x,y,p]=coords(e);
 if(isShaking()){
  if(typeof moveShaker==='function')moveShaker(x,y,shakerDown||(e.buttons&1)===1);
  wake();return
 }
 if(fingers.has(e.pointerId))sendPointer(move,e.pointerId,x,y,p);
 if(mirrored.has(e.pointerId)&&fingers.has(-e.pointerId-10))sendPointer(move,-e.pointerId-10,S-x,S-y,p)
};
function endPointer(e,cancel=false){
 const [x,y,p]=coords(e);
 if(isShaking()){
  shakerDown=false;
  if(typeof moveShaker==='function')moveShaker(x,y,false);
  wake();return
 }
 if(!cancel&&fingers.has(e.pointerId))sendPointer(move,e.pointerId,x,y,p);
 if(fingers.has(e.pointerId))lift(e.pointerId,cancel);
 if(mirrored.has(e.pointerId)){
  const mid=-e.pointerId-10;
  if(!cancel&&fingers.has(mid))sendPointer(move,mid,S-x,S-y,p);
  if(fingers.has(mid))lift(mid,cancel);
  mirrored.delete(e.pointerId)
 }
}
board.onpointerup=e=>endPointer(e,false);
board.onpointercancel=board.onlostpointercapture=e=>endPointer(e,true);
board.onpointerleave=e=>{if(isShaking()&&!shakerDown&&!(e.buttons&1)&&typeof moveShaker==='function')moveShaker(coords(e)[0],coords(e)[1],false)};
board.oncontextmenu=e=>e.preventDefault();
board.onkeydown=e=>{if(e.code==='Space'&&!e.repeat&&!isShaking()){e.preventDefault();press(-1,216,216)}};
board.onkeyup=e=>{if(e.code==='Space')lift(-1)};
window.addEventListener('blur',()=>{shakerDown=false;mirrored.clear();if(isShaking()&&typeof moveShaker==='function')moveShaker(320,96,false);cancelAll();wake()});
document.addEventListener('visibilitychange',()=>{shakerDown=false;mirrored.clear();if(isShaking()&&typeof moveShaker==='function')moveShaker(320,96,false);cancelAll();if(playing())wake()});
const toppingList=typeof TOPPING_TYPES!=='undefined'?TOPPING_TYPES:[
 {id:'sesame',name:'黑白芝麻',color:'#2a211b',accent:'#f4e3be'},
 {id:'popboba',name:'爆汁爆珠',color:'#ff7a29',accent:'#ffe29a'},
 {id:'tapioca',name:'黑糖珍珠',color:'#381e12',accent:'#9b5e34'},
 {id:'crumble',name:'脆粉块',color:'#d98b2b',accent:'#fff0bd'},
 {id:'glitter',name:'星闪亮片',color:'#a88bff',accent:'#7ef5ff'},
 {id:'seasalt',name:'海盐碎冰',color:'#8ddff7',accent:'#ffffff'}
];
const toppingBtns=toppingList.map(item=>{
 let b=document.createElement('button');b.type='button';b.className='top-pill';
 let dot=document.createElement('span');dot.className='top-dot';
 dot.style.background='radial-gradient(circle at 35% 30%,'+(item.accent||'#fff')+','+item.color+')';
 b.append(dot,item.name);
 b.onclick=()=>{
  toppingOpen=true;
  if(typeof setActiveTopping==='function')setActiveTopping(item.id);
  syncTopUi();redraw(Date.now());wake();
  notify('移动罐子撒上'+item.name)
 };
 $('toppingChoices').append(b);return [item.id,b]
});
function syncTopUi(){
 $('toppingBar').hidden=!toppingOpen;
 $('play').classList.toggle('topping-open',toppingOpen);
 $('topBtn').setAttribute('aria-pressed',String(toppingOpen));
 const cur=typeof activeTopping!=='undefined'?activeTopping:null;
 for(let [id,b] of toppingBtns){const on=toppingOpen&&cur===id;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
}
function closeToppings(silent=false){
 shakerDown=false;
 if(!toppingOpen&&(typeof activeTopping==='undefined'||!activeTopping))return;
 toppingOpen=false;
 if(typeof setActiveTopping==='function')setActiveTopping(null);
 syncTopUi();
 if(!silent){redraw(Date.now());wake()}
}
$('topBtn').onclick=()=>{
 if(toppingOpen){closeToppings();return}
 if(dualMode){dualMode=false;$('dualBtn').setAttribute('aria-pressed','false')}
 mirrCancel();
 toppingOpen=true;
 const first=(typeof activeTopping!=='undefined'&&activeTopping)||toppingList[0].id;
 if(typeof setActiveTopping==='function')setActiveTopping(first);
 syncTopUi();redraw(Date.now());wake();
 notify('按住移动小料罐即可倾倒')
};
$('shakeOnce').onclick=()=>{
 const id=(typeof activeTopping!=='undefined'&&activeTopping)||toppingList[0].id;
 if(typeof sprinkleBurst==='function')sprinkleBurst(id,216,200,16);
 redraw(Date.now());wake()
};
$('clearTop').onclick=()=>{
 if(typeof clearToppings==='function')clearToppings();
 redraw(Date.now());wake();notify('已清空小料')
};
$('finishTop').onclick=()=>{closeToppings();notify('撒好啦，快捏开试试')};
function mirrCancel(){mirrored.clear();cancelAll()}
function choose(n){
 n=((n%items.length)+items.length)%items.length;
 closeToppings(true);
 write('last',n);
 startGame(n);prime();sfx('down',.4);buzz(.32);
 $('board').animate?.([{opacity:.65,scale:'.94'},{opacity:1,scale:'1'}],{duration:210})
}
function nextItem(){
 const order=getFullOrder(),pos=order.indexOf(index);
 choose(order[(pos+1)%order.length])
}
function prevItem(){
 const order=getFullOrder(),pos=order.indexOf(index);
 choose(order[(pos-1+order.length)%order.length])
}
$('next').onclick=nextItem;
$('reset').onclick=()=>choose(index);
$('count').onclick=()=>choose(index>=24?0:32);
$('bagBtn').onclick=()=>{
 if(typeof toggleBag==='function'){
  const wasBagged=isBagged();
  toggleBag();
  updateBagBtn();
  redraw(Date.now());wake();
  notify(wasBagged?'已拆袋':'已套袋')
 }
};
$('dualBtn').onclick=()=>{
 if(toppingOpen)closeToppings(true);
 dualMode=!dualMode;
 $('dualBtn').setAttribute('aria-pressed',String(dualMode));
 notify(dualMode?'双指模式已开启 · 单指可镜像拉捏':'双指模式已关闭')
};
$('diyBtn').onclick=()=>settings();
let longTimer,held=false;
function showLevel(){
 $('buzz').setAttribute('aria-pressed',String(!!level));
 [...$('strengths').children].forEach((b,i)=>{b.classList.toggle('active',level===i);b.setAttribute('aria-pressed',String(level===i))})
}
function setLevel(i){level=i;failed=false;write('level',level);stopFeedback();showLevel();buzz(.68);wake()}
$('buzz').onpointerdown=()=>{held=false;longTimer=setTimeout(()=>{held=true;settings()},480)};
$('buzz').onpointerup=$('buzz').onpointercancel=$('buzz').onpointerleave=()=>clearTimeout(longTimer);
$('buzz').oncontextmenu=e=>e.preventDefault();
$('buzz').onclick=()=>{
 if(held){held=false;return}
 setLevel(level?0:2);notify(level?(navigator.vibrate?'震动已开启 · 长按调整手感':'浏览器不支持震动，请在小游戏中体验'):'震动已关闭 · 长按调整手感')
};
const shellOptions=[
 ['原色','','conic-gradient(#e8c59e,#d2a679,#f2dec4,#c89868,#e8c59e)'],
 ['奶白','f5ede0','#f5ede0'],
 ['草莓粉','f49bb2','#f49bb2'],
 ['薄荷青','8dd7c7','#8dd7c7'],
 ['焦糖金','d99546','#d99546'],
 ['香芋紫','b89be6','#b89be6'],
 ['暗夜黑','3d3740','#3d3740']
];
const fillOptions=[
 ['原味','','conic-gradient(#f5e6c8,#e8c59e,#f7efe0,#d7b28c,#f5e6c8)'],
 ['蛋黄','f4a21d','#f4a21d'],
 ['草莓','f47b96','#f47b96'],
 ['芋泥','a984d9','#a984d9'],
 ['抹茶','6dc79a','#6dc79a'],
 ['焦糖','d8853a','#d8853a'],
 ['星空','6ee7f7','linear-gradient(135deg,#2a2159,#6d55b8,#6ee7f7)']
];
const viscosityOptions=[['稀流心',0],['丝滑稠',1],['厚拉丝',2]];
const threadOptions=[
 ['无','none','transparent'],
 ['红白','red-white','repeating-linear-gradient(135deg,#b83a28 0 4px,#fff7e8 4px 8px)'],
 ['麻绳','caramel','linear-gradient(90deg,#a46a35,#d8a878,#a46a35)'],
 ['粉线','pink','linear-gradient(90deg,#e88ca5,#ffd4df,#e88ca5)'],
 ['薄荷','mint','linear-gradient(90deg,#4fb39b,#c4f2e6,#4fb39b)'],
 ['金线','gold','linear-gradient(90deg,#c9972c,#ffe99f,#c9972c)']
];
const bubbleOptions=[['关',0],['微泡',1],['爆气',2]];
const shellBtns=shellOptions.map(([name,hex,swatch])=>{
 let b=document.createElement('button');b.type='button';b.className='swatch-btn';
 let dot=document.createElement('span');dot.className='swatch-dot';dot.style.background=swatch;
 b.append(dot,name);
 b.onclick=()=>{applyDiy({shellHex:hex});write('shellHex',hex);showDiy();notify('已换脆皮 · '+name)};
 $('shellSwatches').append(b);return [hex,b]
});
const fillBtns=fillOptions.map(([name,hex,swatch])=>{
 let b=document.createElement('button');b.type='button';b.className='swatch-btn';
 let dot=document.createElement('span');dot.className='swatch-dot';dot.style.background=swatch;
 b.append(dot,name);
 b.onclick=()=>{applyDiy({fillHex:hex});write('fillHex',hex);showDiy();notify('已换馅 · '+name)};
 $('fills').append(b);return [hex,b]
});
const viscosityBtns=viscosityOptions.map(([name,val])=>{
 let b=document.createElement('button');b.type='button';b.textContent=name;
 b.onclick=()=>{applyDiy({viscosity:val});write('viscosity',val);showDiy();notify('史莱姆稠度 · '+name)};
 $('viscosity').append(b);return [val,b]
});
const threadBtns=threadOptions.map(([name,val,bg])=>{
 let b=document.createElement('button');b.type='button';b.className='chip-btn';
 if(val!=='none'){let line=document.createElement('span');line.className='chip-line';line.style.background=bg;b.append(line)}
 b.append(name);
 b.onclick=()=>{applyDiy({thread:val});write('thread',val);showDiy();notify('封口线 · '+name)};
 $('threads').append(b);return [val,b]
});
const bubbleBtns=bubbleOptions.map(([name,val])=>{
 let b=document.createElement('button');b.type='button';b.textContent=name;
 b.onclick=()=>{applyDiy({bubbles:val});write('bubbles',val);showDiy()};
 $('bubbles').append(b);return [val,b]
});
$('shellPick').onclick=()=>$('shellFile').click();
$('shellFile').onchange=e=>{
 const file=e.target.files&&e.target.files[0];e.target.value='';
 if(!file||typeof loadImageToCanvas!=='function')return;
 loadImageToCanvas(file,S*2,(cv,url)=>{
  if(!cv){notify('图片读取失败');return}
  applyDiy({shellImg:cv});
  $('shellPrev').src=url||'';$('shellPrev').hidden=!url;
  notify('已导入脆皮图片')
 })
};
$('innerPick').onclick=()=>$('innerFile').click();
$('innerFile').onchange=e=>{
 const file=e.target.files&&e.target.files[0];e.target.value='';
 if(!file||typeof loadImageToCanvas!=='function')return;
 loadImageToCanvas(file,S,(cv,url)=>{
  if(!cv){notify('图片读取失败');return}
  applyDiy({innerImg:cv});
  $('innerPrev').src=url||'';$('innerPrev').hidden=!url;
  notify('已导入内芯图片')
 })
};
$('shellReset').onclick=()=>{
 applyDiy({shellImg:null,shellHex:''});
 $('shellPrev').removeAttribute('src');$('shellPrev').hidden=true;
 write('shellHex','');showDiy();notify('已恢复原皮')
};
$('innerReset').onclick=()=>{
 applyDiy({innerImg:null,fillHex:''});
 $('innerPrev').removeAttribute('src');$('innerPrev').hidden=true;
 write('fillHex','');showDiy();notify('已恢复原馅')
};
$('shellColor').oninput=e=>{
 const hex=e.target.value.replace(/^#/,'').toLowerCase();
 applyDiy({shellHex:hex});write('shellHex',hex);showDiy()
};
$('innerColor').oninput=e=>{
 const hex=e.target.value.replace(/^#/,'').toLowerCase();
 applyDiy({fillHex:hex});write('fillHex',hex);showDiy()
};
function applyDiy(patch){
 if(typeof setDiy==='function'){setDiy(patch);redraw(Date.now());wake()}
}
function isHex6(s){return typeof s==='string'&&/^[0-9a-fA-F]{6}$/.test(s)}
function showDiy(){
 const st=typeof diyState!=='undefined'?diyState:{fillHex:'',shellHex:'',shellImg:null,innerImg:null,viscosity:1,thread:'none',bubbles:0};
 const sHex=(st.shellHex||'').toLowerCase(),fHex=(st.fillHex||'').toLowerCase(),vis=st.viscosity===0||st.viscosity===2?st.viscosity:1;
 for(let [hex,b] of shellBtns){const on=sHex===hex;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let [hex,b] of fillBtns){const on=fHex===hex;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let [val,b] of viscosityBtns){const on=vis===val;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let [val,b] of threadBtns){const on=(st.thread||'none')===val;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let [val,b] of bubbleBtns){const on=(st.bubbles||0)===val;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 if(isHex6(sHex))$('shellColor').value='#'+sHex;
 if(isHex6(fHex))$('innerColor').value='#'+fHex;
 if(!st.shellImg)$('shellPrev').hidden=true;
 if(!st.innerImg)$('innerPrev').hidden=true
}
function restoreDiy(){
 const fillHex=read('fillHex'),shellHex=read('shellHex'),visRaw=read('viscosity'),thread=read('thread'),bubblesRaw=read('bubbles');
 const patch={viscosity:1};
 if(fillHex!==undefined&&fillHex!==null&&(fillHex===''||isHex6(fillHex)))patch.fillHex=fillHex.toLowerCase();
 if(shellHex!==undefined&&shellHex!==null&&(shellHex===''||isHex6(shellHex)))patch.shellHex=shellHex.toLowerCase();
 if(visRaw!==undefined&&visRaw!==null&&visRaw!==''){const v=Number(visRaw);if([0,1,2].includes(v))patch.viscosity=v}
 if(thread!==undefined&&thread!==null&&threadOptions.some(o=>o[1]===thread))patch.thread=thread;
 if(bubblesRaw!==undefined&&bubblesRaw!==null&&bubblesRaw!==''){const b=Number(bubblesRaw);if([0,1,2].includes(b))patch.bubbles=b}
 if(typeof diyState!=='undefined')Object.assign(diyState,patch);
 showDiy()
}
function settings(){
 showLevel();showSound();showDiy();
 $('support').textContent=navigator.vibrate?'震动效果随设备而异。':'当前浏览器不支持震动。请在微信或抖音小游戏中体验手机震感。';
 $('settings').showModal();
 try{$('settings').focus({preventScroll:true})}catch(_){$('settings').focus()}
}
const volumeButtons=soundChoices.map((name,i)=>{
 let b=document.createElement('button');b.type='button';b.textContent=name;
 b.onclick=()=>{setSound(i);showSound()};$('soundBtns').append(b);return b
});
function showSound(){
 volumeButtons.forEach((button,i)=>{
  button.classList.toggle('active',i===soundLevel);
  button.setAttribute('aria-pressed',String(i===soundLevel))
 })
}
$('done').onclick=()=>$('settings').close();
for(let [i,name] of ['关','轻柔','标准','强烈'].entries()){
 let b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>setLevel(i);$('strengths').append(b)
}
const thumbs=new Map();
let shelfToken=0,thumbTimer=0;
function stopThumbBatch(){shelfToken++;if(thumbTimer){cancelAnimationFrame(thumbTimer);thumbTimer=0}}
function tabIds(tab){
 if(tab===4)return getWave2Order();
 let ids=[];for(let i=tab*6;i<tab*6+6&&i<24;i++)ids.push(i);return ids
}
function shelf(tab){
 stopThumbBatch();
 const token=shelfToken;
 const w2=getWave2Order();
 const totalTried=[...tried].filter(i=>i>=0&&i<items.length).length;
 if(tab===4){
  const done=[...tried].filter(i=>i>=24&&i<items.length).length;
  $('score').textContent=done+' / '+w2.length+' · 总 '+totalTried+' / '+items.length
 }else{
  const done=[...tried].filter(i=>i>=0&&i<24).length;
  $('score').textContent=done+' / 24 · 总 '+totalTried+' / '+items.length
 }
 let list=$('cards');list.replaceChildren();list.scrollTop=0;
 [...document.querySelectorAll('nav button')].forEach((b,i)=>b.classList.toggle('active',tab===i));
 const queue=[];
 for(let i of tabIds(tab)){
  let b=document.createElement('button');
  b.type='button';
  b.className='tile'+(tried.has(i)?' tried':'')+(i===index?' selected':'')+(isDarkItem(i)?' dark-tile':'');
  if(i>=24&&typeof wave2Tags!=='undefined'&&wave2Tags[i]){
   let badge=document.createElement('span');badge.className='badge';badge.textContent=wave2Tags[i];b.append(badge)
  }
  let slot=document.createElement('div');slot.className='thumb-slot';
  if(thumbs.has(i))slot.append(thumbs.get(i));
  else queue.push([i,slot]);
  let label=document.createElement('span');label.className='tile-name';label.textContent=items[i][0];
  b.append(slot,label);
  b.onclick=()=>{closeShelf();choose(i)};
  list.append(b)
 }
 function pump(){
  if(token!==shelfToken)return;
  let batch=queue.splice(0,3);
  for(let [id,slot] of batch){
   let img=thumbs.get(id);
   if(!img){img=thumbnail(id);thumbs.set(id,img)}
   slot.replaceChildren(img)
  }
  if(queue.length)thumbTimer=requestAnimationFrame(pump);
  else thumbTimer=0
 }
 if(queue.length)thumbTimer=requestAnimationFrame(pump)
}
function closeShelf(){stopThumbBatch();$('play').hidden=false;$('shelf').hidden=true;wake()}
for(let [i,title] of ['脆皮','奶糯','果香','混搭','第二弹'].entries()){
 let b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=()=>shelf(i);document.querySelector('nav').append(b)
}
$('back').onclick=closeShelf;
$('album').onclick=()=>{closeToppings(true);mirrCancel();$('play').hidden=true;$('shelf').hidden=false;shelf(index>=24?4:floor(index/6))};
document.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'){
  if($('settings').open){$('settings').close();return}
  if(!$('shelf').hidden){closeShelf();return}
  if(toppingOpen){closeToppings();return}
 }
 if(!$('shelf').hidden||$('settings').open)return;
 if(e.code==='ArrowRight'){e.preventDefault();nextItem()}
 else if(e.code==='ArrowLeft'){e.preventDefault();prevItem()}
 else if(e.code==='KeyR'&&!e.repeat){e.preventDefault();choose(index)}
};
const savedLast=read('last');
const parsedLast=savedLast!==undefined&&savedLast!==null&&savedLast!==''?Number(savedLast):NaN;
const initialIndex=Number.isInteger(parsedLast)&&parsedLast>=0&&parsedLast<items.length?parsedLast:32;
showLevel();restoreDiy();syncTopUi();startGame(initialIndex);background()
