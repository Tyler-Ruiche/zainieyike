'use strict';
(function(){
const douyin=false;
const soundLength={"bite":533,"bite1":460,"bread":582,"bread1":553,"carapace":558,"carapace1":709,"citrus":521,"citrus1":588,"cream":468,"cream1":489,"crumb":442,"crumb1":460,"crust":382,"crust1":342,"down":167,"down1":227,"fizz":431,"fizz1":696,"flake":607,"flake1":512,"fruit":491,"fruit1":553,"honey":634,"honey1":362,"ice":571,"ice1":552,"juice":527,"juice1":616,"milk":488,"milk1":406,"mochi":684,"mochi1":580,"nut":532,"nut1":442,"pearl":362,"pearl1":561,"peel":643,"peel1":559,"pop":305,"pop1":293,"puff":344,"puff1":446,"shell":404,"shell1":413,"snap":370,"snap1":417,"squish":563,"squish1":635,"stretch":701,"stretch1":662,"tea":471,"tea1":446,"up":213,"up1":220,"yolk":539,"yolk1":555};
// The first canvas is the host's visible surface. All later canvases are layers.
const mini=true,api=douyin?tt:wx,screenCanvas=api.createCanvas();
function makeCanvas(){return api.createCanvas()}
function read(k){try{let v=api.getStorageSync('squeeze.'+k);return v===''||v==null?undefined:String(v)}catch(_){}}
function write(k,v){try{api.setStorageSync('squeeze.'+k,String(v))}catch(_){}}

// Coordinates in the pouch are in logical units, 432 × 432.
const S=432, TAU=2*Math.PI, {sin,cos,sqrt,pow,abs,min,max,floor,hypot}=Math;
let seed=9;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const range=(a,b)=>a+(b-a)*rand(),pick=a=>a[floor(rand()*a.length)],clamp=(v,a=0,b=1)=>min(b,max(a,v));
const table=Float32Array.from({length:65536},()=>rand()-.5);
function noise(x,y){
 let i=floor(x),j=floor(y),u=x-i,v=y-j,k=(j*256+i)&65535;
 u*=u*(3-2*u);v*=v*(3-2*v);
 return (table[k]*(1-u)+table[k+1&65535]*u)*(1-v)+(table[k+256&65535]*(1-u)+table[k+257&65535]*u)*v
}
function layer(scale=1,w=S,h=S){
 let el=makeCanvas();el.width=Math.round(w*scale);el.height=Math.round(h*scale);
 let c=el.getContext('2d');c.scale(scale,scale);return {el,c,scale}
}
function pixels(c,w,h){
 if(c.createImageData)return c.createImageData(w,h);
 return c.getImageData(0,0,w,h)
}
function wood(l){
 let {el,c}=l,w=el.width,h=el.height,im=pixels(c,w,h),d=im.data;
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
  let a=x/h,b=y/h,t=(b-.35*a)*920,s=a*920;
  t+=6*noise(s/260,t/80)+3*sin(t*.045+s*.007);
  let grain=8*noise(s/100,t/10)+5*noise(s/24,t/1.2)+6*noise(s/6,t)+rand()*6-3+12*noise(s/240,t/90);
  let light=clamp(1.1-1.35*hypot((x/w-.36)*min(1,w/h),b-.33)),edge=clamp(hypot((x/w-.5)*.8,b-.5)-.35)*64;
  let shade=grain-edge+33*light-57*clamp(1-b*6-(.62-x/w)*.68)**2;
  d[k]=224+shade;d[k+1]=184+shade+6*light;d[k+2]=148+shade+12*light;d[k+3]=255;
 }
 c.putImageData(im,0,0)
}
function darkWood(l){
 let {el,c}=l,w=el.width,h=el.height,im=pixels(c,w,h),d=im.data;
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
  let nx=x/w,ny=y/h,a=x/h,s=a*920,t=(ny-.22*a)*920;
  let grain=3.5*noise(s/120,t/14)+2.5*noise(s/28,t/2.4)+3*noise(s/220,t/110)+rand()*2-1;
  let rx=(nx-.5)*min(1,w/h)*1.65,ry=(ny-.46)*1.35,dist=hypot(rx,ry);
  let glow=clamp(1-dist*1.05)**2;
  let cyan=clamp(1-hypot((nx-.48)*min(1,w/h)*2.1,(ny-.44)*1.65))**2;
  let rim=clamp(1-1.6*hypot((nx-.38)*min(1,w/h),ny-.28));
  let vig=clamp(hypot((nx-.5)*.92,(ny-.5)*.9)-.3)*28;
  let lift=glow*14+rim*6+grain-vig;
  d[k]=20+lift+cyan*6;
  d[k+1]=25+lift*1.12+cyan*26;
  d[k+2]=40+lift*1.28+cyan*34+glow*10;
  d[k+3]=255;
 }
 c.putImageData(im,0,0)
}
function grad(g,a){a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));return g}
const lin=(c,x,y,u,v,...a)=>grad(c.createLinearGradient(x,y,u,v),a);
const radial=(c,x,y,r,...a)=>grad(c.createRadialGradient(x,y,0,x,y,r),a);
function paint(c,f,s,w=1){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function path(c,p){
 c.beginPath();
 for(let i=0;i<p.length;){let a=p[i++];if(a==='M')c.moveTo(p[i++],p[i++]);else if(a==='C')c.bezierCurveTo(p[i++],p[i++],p[i++],p[i++],p[i++],p[i++]);else if(a==='Q')c.quadraticCurveTo(p[i++],p[i++],p[i++],p[i++]);else if(a==='Z')c.closePath();else if(i===1)c.moveTo(a,p[i++]);else c.lineTo(a,p[i++])}
}
function shape(c,p,f,s,w){path(c,p);paint(c,f,s,w)}
function oval(c,x,y,a,b,f,s,w,t=0){
 c.save();c.translate(x,y);c.rotate(t);c.scale(a,b);c.beginPath();c.arc(0,0,1,0,TAU);c.restore();paint(c,f,s,w)
}
function rect(c,x,y,w,h,r,f,s,l){shape(c,[x+r,y,x+w-r,y,'Q',x+w,y,x+w,y+r,x+w,y+h-r,'Q',x+w,y+h,x+w-r,y+h,x+r,y+h,'Q',x,y+h,x,y+h-r,x,y+r,'Q',x,y,x+r,y,'Z'],f,s,l)}
function local(c,x,y,t,fn){c.save();c.translate(x,y);c.rotate(t);fn();c.restore()}
function shadow(c,blur=12,y=10,x=4,color='rgba(46,19,7,.52)'){c.shadowBlur=blur*D;c.shadowOffsetX=x*D;c.shadowOffsetY=y*D;c.shadowColor=color}
function clearSh(c){c.shadowColor='transparent';c.shadowBlur=c.shadowOffsetX=c.shadowOffsetY=0}
function roughen(l,intensity,coarse=1){
 let {el,c,scale}=l,w=el.width,im=c.getImageData(0,0,w,w),d=im.data;
 for(let y=0,k=0;y<w;y++)for(let x=0;x<w;x++,k+=4){
 if(!d[k+3])continue;
 let u=x/scale,v=y/scale,n=intensity*(rand()-.5+.8*noise(u*.6,v*.6)+coarse*(.77*noise(u*.14,v*.14)+.82*noise(u*.05,v*.05)+.9*noise(u*.022,v*.022)));
 d[k]+=n;d[k+1]+=n;d[k+2]+=n*.94
 }c.putImageData(im,0,0);return im.data
}
function shine(c,x,y,rx,ry,alpha=1,t=-.4){
 local(c,x,y,t,()=>{c.globalAlpha*=alpha;c.scale(rx,ry);oval(c,0,0,1,1,radial(c,0,0,1,'#ffffffed','#ffffff60','#ffffff00'))})
}
function chip(c,x,y,r,col){
 let p=[],n=4+floor(rand()*3);
 for(let i=0;i<n;i++){let a=TAU*i/n+.17,r1=r*range(.55,1.13);p.push(x+r1*cos(a),y+r1*sin(a))}
 shape(c,p,col,'#5c391331',.55);shape(c,p.slice(-4),'','#fff9e999',r*.2)
}
function crystals(c){
 c.save();shadow(c,2,1.7,.9);
 for(let i=0;i<480;i++){
  let x=range(56,374),v=(x-216)/160,y=range(298,373)-v*v*62-16*v;
  chip(c,x,y,range(1.25,6.5),rand()<.055?pick(['#c99327','#ffe38c']):pick(['#fffffa','#efefed','#ced3d4','#f9fafc','#dad6ce']))
 }c.restore()
}
// Edges have independent contours. The crimp and its stitches follow every bend.
function edge(k,t){
 let u=sin(t*Math.PI),n=2.8*sin(14*t+k)+1.8*sin(24*t+5*k)+.6*sin(47*t);
 switch(k){
 case 0:return [23+386*t,29-10*t+u*(16+6*sin(t*5))+n*u];
 case 1:return [409-8*t-u*(18+9*sin(t*8)+7*sin(t*15))+n*u,19+377*t];
 case 2:return [401-367*t,396+14*t-u*(8+3*cos(t*9))+n*u];
 default:return [34-11*t+u*(13+8*sin(t*9)+5*sin(t*16))+n*u,410-381*t]
 }}
function trace(c,offset=0,k0=0,k1=4){
 c.beginPath();
 for(let k=k0;k<k1;k++)for(let i=0;i<=100;i++){
 let [x,y]=edge(k,i/100),z=offset/190;
 x+=(216-x)*z;y+=(216-y)*z;
 if(k===k0&&!i)c.moveTo(x,y);else c.lineTo(x,y)
 }
 if(k1-k0===4)c.closePath()
}
function fold(c,x,y,t,len,w,opacity){
 local(c,x,y,t,()=>{
 c.globalAlpha*=opacity;
 let m=range(-w*1.7,w*1.7),p=[0,0,'Q',len*.32,m-w,len,0,'Q',len*.33,m+w,0,0];
 shape(c,p,lin(c,0,0,len,0,'#fffef814','#fffdfcea','#ffffff54','#ffffff00'));
 shape(c,[0,0,'Q',len*.36,m-w,len,0,'Q',len*.4,m-w*.25,0,0],lin(c,0,0,len,0,'#643b2010','#765f4e60','#46362200'))
 })
}
function pouch(back,front){
 let c=back.c;
 c.save();trace(c);shadow(c,15,23,21,'rgba(97,45,15,.49)');paint(c,'#fff8f0a1');clearSh(c);
 c.clip();c.fillStyle=lin(c,32,90,380,366,'#fffef58f','#e1cfc03b','#ffffff68','#bfad9a4b');c.fillRect(0,0,S,S);
 for(let k=0;k<4;k++){
  for(let i=0;i<20;i++){
   let [x,y]=edge(k,rand());fold(c,x,y,Math.atan2(216-y,216-x)+range(-.8,.8),range(28,117),range(3,23),range(.15,.61))
  }
 }
 c.restore();
 c=front.c;c.save();trace(c);c.clip();
 c.fillStyle=lin(c,100,53,355,359,'#ffffff39','#ffffff0b','#ffffff04','#f3e5d816');c.fillRect(0,0,S,S);
 for(let k=0;k<4;k++){
  let [x,y]=edge(k,0),a=Math.atan2(216-y,216-x);
  for(let i=0;i<22;i++)fold(c,x+range(-13,13),y+range(-12,12),a+range(-.72,.72),range(52,184),range(2,14),range(.19,.61));
  for(let i=0;i<26;i++){
   let [u,v]=edge(k,rand());fold(c,u,v,a+range(-.75,.75),range(20,98),range(2,11),range(.18,.7))
  }
  for(let i=0;i<4;i++)fold(c,x,y,a+range(-.23,.23),range(110,267),range(1,7),range(.11,.44));
 }
 for(let k=0;k<4;k++){
 let top=k===0;
 for(let [off,col,w] of [[6,'#5042363c',16],[5,'#fff9f1b0',11],[6,'#847e7c61',1],[top?12:4,'#ffffffa8',top?17:3],[top?21:9,'#5f555452',2],[top?23:10,'#ffffffe0',1.3],[2,'#ffffffff',2]]){
 trace(c,off,k,k+1);paint(c,null,col,w)}
 for(let i=1;i<126;i++){
  let [x,y]=edge(k,i/126),h=top?.091:.029;
  x+=(216-x)*h;y+=(216-y)*h;
  oval(c,x,y,top?.94:.64,.63,'#796e6485')
 }}
 // Soft studio specular gloss ribbons & delicate inner Fresnel rim highlights.
 local(c,128,118,-.62,()=>{shape(c,[-150,-28,'Q',0,-18,155,-26,155,-4,'Q',0,10,-150,-6,'Z'],lin(c,0,-28,0,6,'#ffffff00','#ffffff2a','#ffffff0c','#ffffff00'))});
 local(c,308,292,-.58,()=>{shape(c,[-135,-16,'Q',0,-8,140,-18,140,8,'Q',0,16,-135,4,'Z'],lin(c,0,-18,0,12,'#ffffff00','#e8f7ff1e','#ffffff08','#ffffff00'))});
 trace(c,16);paint(c,null,'#ddf2ff28',9);
 trace(c,11);paint(c,null,'#ffffff52',4.2);
 c.restore();trace(c);paint(c,null,'#fffefaec',2.5);trace(c,3);paint(c,null,'#ffffff8c',1.1);
 for(let k=0;k<4;k++){
 for(let i=0;i<29;i++){
 let [x,y]=edge(k,rand()),q=range(.02,.17);
 shine(c,x+(216-x)*q,y+(216-y)*q,range(7,30),range(2,6),range(.22,.83),Math.atan2(216-y,216-x)+range(-.4,.4))
 }
 }
 if(D>1&&c.filter!==undefined){
 let copy=layer(D);copy.c.drawImage(front.el,0,0,S,S);
 c.clearRect(0,0,S,S);c.filter='blur(1.35px)';c.drawImage(copy.el,0,0,S,S);c.filter='none'
 }
}
function drawSealThread(c,style){
 if(!style||style==='none')return;
 const palettes={
  'red-white':['#b83a28','#fff7e8'],
  caramel:['#a46a35','#d8a878'],
  pink:['#e88ca5','#ffd4df'],
  mint:['#4fb39b','#c4f2e6'],
  gold:['#c9972c','#ffe99f']
 };
 const pal=palettes[style];if(!pal)return;
 const pt=t=>{let [x,y]=edge(0,t),z=12/190;return [x+(216-x)*z,y+(216-y)*z]};
 const steps=32,t0=.03,t1=.97;
 c.save();c.lineCap='round';c.lineJoin='round';
 // Soft shadow resting on the crimp below the stitched thread.
 c.beginPath();
 for(let i=0;i<=steps;i++){let [x,y]=pt(t0+(t1-t0)*i/steps);if(!i)c.moveTo(x,y+1.4);else c.lineTo(x,y+1.4)}
 paint(c,null,'rgba(36,20,10,.28)',style==='red-white'?4.2:3.6);
 if(style==='red-white'){
  for(let i=0;i<steps;i++){
   let [x0,y0]=pt(t0+(t1-t0)*i/steps),[x1,y1]=pt(t0+(t1-t0)*(i+1)/steps);
   let mx=(x0+x1)*.5,my=(y0+y1)*.5,dx=x1-x0,dy=y1-y0,nx=-dy*.22,ny=dx*.22;
   c.beginPath();c.moveTo(x0-nx,y0-ny);c.lineTo(x1+nx,y1+ny);
   paint(c,null,pal[i&1],3.4);
   c.beginPath();c.moveTo(mx-nx*.35,my-ny*.35-.4);c.lineTo(x1+nx*.2,y1+ny*.2-.4);
   paint(c,null,i&1?'rgba(255,255,255,.42)':'rgba(255,214,200,.28)',.9)
  }
 }else{
  c.beginPath();
  for(let i=0;i<=steps;i++){let [x,y]=pt(t0+(t1-t0)*i/steps);if(!i)c.moveTo(x,y);else c.lineTo(x,y)}
  paint(c,null,pal[0],3.2);
  for(let i=0;i<steps;i++){
   let [x0,y0]=pt(t0+(t1-t0)*(i+.12)/steps),[x1,y1]=pt(t0+(t1-t0)*(i+.72)/steps);
   c.beginPath();c.moveTo(x0,y0-.9);c.lineTo(x1,y1+.7);
   paint(c,null,pal[1],style==='gold'?1.4:1.25)
  }
 }
 for(let end of [t0,t1]){let [x,y]=pt(end);oval(c,x,y,2.2,2.2,pal[0],pal[1],.7)}
 c.restore()
}
function printLabel(c,item,id){
 if(id===26||(typeof noPouch!=='undefined'&&noPouch.has(id)))return;
 let light=[1,4,12,14,17,23,24,28,34,37].includes(id);
 let col=id===35?'#3a2328':id===39?'#154f62':light?'#fff2dc':'#2b211c';
 let y=({0:262,29:311,30:157,34:248,35:318,37:300,39:266})[id]??242;
 local(c,212,y,id===1?.069:-.087,()=>{
 c.textAlign='center';c.fillStyle=col;c.globalAlpha=.9;c.font='900 30px "Songti SC", serif';
 let name=item[1],w=name.length*32;
 for(let j=0;j<name.length;j++)c.fillText(name[j],32*(j-(name.length-1)*.5),0);
 c.font='bold 8px sans-serif';let en=item[2].split('').join(' ');c.fillText(en,0,17);
 local(c,w/2+11,-12,-.11,()=>{let red=light?'#f8d3b1':'#a73421';rect(c,-8,-15,16,30,2,null,red,1.5);c.fillStyle=red;c.font='bold 12px "Songti SC", serif';c.fillText(item[3][0],0,-2);c.fillText(item[3][1],0,11)})
 })
}

// Image import and color tint helpers for outer shell & inner slime DIY.
// Guard DOM-only APIs so mini-game runtimes (WeChat/Douyin) stay safe.
function _parseDiyHex(hex) {
 if (!hex) return null;
 const clean = String(hex).trim().replace(/^#/, '');
 if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
 return [
  parseInt(clean.slice(0, 2), 16),
  parseInt(clean.slice(2, 4), 16),
  parseInt(clean.slice(4, 6), 16)
 ];
}

function _drawCoverImage(c, src, dx, dy, dw, dh) {
 if (!src || !dw || !dh) return false;
 const sw = src.naturalWidth || src.width || 0;
 const sh = src.naturalHeight || src.height || 0;
 if (!sw || !sh) return false;
 const srcRatio = sw / sh;
 const dstRatio = dw / dh;
 let sx = 0, sy = 0, cw = sw, ch = sh;
 if (srcRatio > dstRatio) {
  cw = sh * dstRatio;
  sx = (sw - cw) * 0.5;
 } else if (srcRatio < dstRatio) {
  ch = sw / dstRatio;
  sy = (sh - ch) * 0.5;
 }
 c.imageSmoothingEnabled = true;
 try { c.imageSmoothingQuality = 'high'; } catch (_) {}
 c.drawImage(src, sx, sy, cw, ch, dx, dy, dw, dh);
 return true;
}

function loadImageToCanvas(file, targetSize, cb) {
 if (!file || typeof FileReader === 'undefined' || typeof Image === 'undefined') return;
 const done = typeof cb === 'function' ? cb : () => {};
 const size = max(16, Math.round(targetSize || S));
 const reader = new FileReader();
 reader.onerror = () => done(null, '');
 reader.onload = () => {
  const img = new Image();
  img.onerror = () => done(null, '');
  img.onload = () => {
   try {
    const cv = typeof document !== 'undefined' ? document.createElement('canvas') : makeCanvas();
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext('2d');
    if (!_drawCoverImage(ctx, img, 0, 0, size, size)) {
     done(null, '');
     return;
    }
    let thumbUrl = '';
    try {
     const thumbSize = min(128, size);
     const tv = typeof document !== 'undefined' ? document.createElement('canvas') : makeCanvas();
     tv.width = thumbSize;
     tv.height = thumbSize;
     const tctx = tv.getContext('2d');
     _drawCoverImage(tctx, cv, 0, 0, thumbSize, thumbSize);
     thumbUrl = tv.toDataURL('image/png');
    } catch (_) {
     thumbUrl = '';
    }
    done(cv, thumbUrl);
   } catch (_) {
    done(null, '');
   }
  };
  img.src = reader.result;
 };
 try {
  reader.readAsDataURL(file);
 } catch (_) {
  done(null, '');
 }
}

function applyShellDiy(baseFoodEl, outFoodLayer, diy) {
 const outEl = outFoodLayer.el;
 const c = outFoodLayer.c;
 const w = outEl.width;
 const h = outEl.height;
 c.save();
 c.setTransform(1, 0, 0, 1, 0, 0);
 c.globalAlpha = 1;
 c.globalCompositeOperation = 'source-over';
 c.clearRect(0, 0, w, h);
 if (baseFoodEl) c.drawImage(baseFoodEl, 0, 0, w, h);

 const hasImg = !!(diy && diy.shellImg);
 const rgb = diy && diy.shellHex ? _parseDiyHex(diy.shellHex) : null;

 if (hasImg) {
  c.globalCompositeOperation = 'source-atop';
  _drawCoverImage(c, diy.shellImg, 0, 0, w, h);

  // Subtle 3D studio bevel lighting keeps imported photos sculptural and tactile.
  c.globalAlpha = 1;
  c.fillStyle = radial(
   c, w * 0.30, h * 0.26, w * 0.54,
   'rgba(255,250,235,0.28)', 'rgba(255,244,220,0.08)', 'rgba(255,244,220,0)'
  );
  c.fillRect(0, 0, w, h);

  c.fillStyle = radial(
   c, w * 0.72, h * 0.76, w * 0.62,
   'rgba(36,18,8,0.28)', 'rgba(36,18,8,0.10)', 'rgba(36,18,8,0)'
  );
  c.fillRect(0, 0, w, h);

  c.fillStyle = lin(
   c, w * 0.14, h * 0.12, w * 0.86, h * 0.88,
   'rgba(255,252,244,0.20)', 'rgba(255,255,255,0)', 'rgba(32,14,5,0.22)'
  );
  c.fillRect(0, 0, w, h);

  // Crisp upper-left inner rim sheen.
  shine(c, w * 0.34, h * 0.27, w * 0.15, h * 0.044, 0.34, -0.52);
  shine(c, w * 0.68, h * 0.73, w * 0.11, h * 0.032, 0.14, -0.52);
 }

 if (rgb) {
  const [r, g, b] = rgb;
  const col = 'rgb(' + r + ',' + g + ',' + b + ')';
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  // Multiply on a scratch layer masked to silhouette alpha so background stays clean.
  const tmpEl = makeCanvas();
  tmpEl.width = w;
  tmpEl.height = h;
  const tc = tmpEl.getContext('2d');
  tc.drawImage(outEl, 0, 0, w, h);
  tc.globalCompositeOperation = 'multiply';
  tc.fillStyle = col;
  tc.fillRect(0, 0, w, h);
  tc.globalCompositeOperation = 'destination-in';
  tc.drawImage(outEl, 0, 0, w, h);

  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = hasImg ? 0.48 : 0.58;
  c.drawImage(tmpEl, 0, 0, w, h);

  // Soft color wash lifts pastel tints even on darker crusts without flattening depth.
  c.globalAlpha = luma > 0.62 ? (hasImg ? 0.30 : 0.42) : (hasImg ? 0.24 : 0.30);
  c.fillStyle = col;
  c.fillRect(0, 0, w, h);

  // Preserve warm highlight bounce so tinted shells keep rich 3D form.
  c.globalAlpha = 1;
  c.fillStyle = radial(
   c, w * 0.31, h * 0.25, w * 0.44,
   'rgba(255,252,245,0.22)', 'rgba(255,248,236,0.06)', 'rgba(255,248,236,0)'
  );
  c.fillRect(0, 0, w, h);

  if (tmpEl.dispose) tmpEl.dispose();
 }

 c.globalAlpha = 1;
 c.globalCompositeOperation = 'source-over';
 c.restore();
 return c.getImageData(0, 0, w, h).data;
}

function applyInnerDiy(baseInsideData, diy) {
 if (!diy || (!diy.innerImg && !diy.fillHex)) return baseInsideData;
 const rgb = diy.fillHex ? _parseDiyHex(diy.fillHex) : null;
 if (!diy.innerImg && !rgb) return baseInsideData;

 const tmp = layer(1);
 const c = tmp.c;
 c.save();
 c.globalAlpha = 1;
 c.globalCompositeOperation = 'source-over';

 if (diy.innerImg) {
  _drawCoverImage(c, diy.innerImg, 0, 0, S, S);
  if (rgb) {
   c.fillStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0.34)';
   c.fillRect(0, 0, S, S);
  }
  c.fillStyle = radial(
   c, S * 0.34, S * 0.30, S * 0.62,
   'rgba(255,255,255,0.16)', 'rgba(255,255,255,0.02)', 'rgba(28,12,6,0.14)'
  );
  c.fillRect(0, 0, S, S);
 } else {
  const [r, g, b] = rgb;
  const col = 'rgb(' + r + ',' + g + ',' + b + ')';
  if (baseInsideData && baseInsideData.length === S * S * 4) {
   const im = pixels(c, S, S);
   im.data.set(baseInsideData);
   c.putImageData(im, 0, 0);
  } else {
   c.fillStyle = col;
   c.fillRect(0, 0, S, S);
  }

  // Feature-detect 'color' blend cleanly for cross-platform mini-game safety.
  c.globalCompositeOperation = 'color';
  if (c.globalCompositeOperation === 'color') {
   c.globalAlpha = 0.66;
   c.fillStyle = col;
   c.fillRect(0, 0, S, S);
  }
  c.globalCompositeOperation = 'multiply';
  c.globalAlpha = 0.44;
  c.fillStyle = col;
  c.fillRect(0, 0, S, S);

  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 0.36;
  c.fillStyle = col;
  c.fillRect(0, 0, S, S);

  // Silky glossy slime inner sheen gradient.
  c.globalAlpha = 1;
  c.fillStyle = radial(
   c, S * 0.36, S * 0.31, S * 0.56,
   'rgba(255,255,255,0.22)', 'rgba(255,255,255,0.04)', 'rgba(24,10,4,0.18)'
  );
  c.fillRect(0, 0, S, S);
 }

 c.globalAlpha = 1;
 c.globalCompositeOperation = 'source-over';
 c.restore();
 const d = c.getImageData(0, 0, S, S).data;
 if (tmp.el.dispose) tmp.el.dispose();
 return d;
}

// Title, imprint, English, seal, initial gesture, filling colour. Response profiles are in materials.js.
const items=[
['流心咸鸭蛋','咸鸭蛋','SALTED EGG','流心','捏裂青壳，挤出咸蛋黄','ff7513'],
['海盐薄巧','海盐薄巧','SEA SALT','薄脆','按住拖动，或用双指捏','ffeacf'],
['黄油菠萝包','菠萝包','BUTTER BUN','酥皮','轻轻压扁面包，揉开酥皮','ffc851'],
['爆浆荷包蛋','荷包蛋','FRIED EGG','爆浆','按住蛋黄，慢慢推开','ff9b04'],
['开心果甜甜圈','开心果圈','PISTACHIO','脆皮','沿着巧克力圈捏碎','bacc72'],
['蜜糖奶油酥','奶油酥','CREAM PUFF','奶香','按开层层酥皮','ffdc8a'],
['牛乳棒','牛乳棒','MILK BAR','奶香','一根一根压开','fff6df'],
['纯牛奶砖','纯牛奶','PURE MILK','软糯','用两指拉出奶丝','fffcf1'],
['红豆年糕','红豆年糕','RED BEAN','软糯','慢慢拉开年糕','ce797e'],
['椰奶小方','椰奶小方','COCONUT','椰香','一块一块揉开','fff8e2'],
['牛奶蜜橙','牛奶蜜橙','ORANGE MILK','鲜甜','揉出橙子果肉','ffc36c'],
['白玉团子','白玉团子','MOCHI','糯米','把团子揉到一起','eed8b4'],
['爆汁蜜橘','蜜橘','MANDARIN','爆汁','捏破橘皮，挤出橙汁','ff8a02'],
['青苹果片','青苹果片','GREEN APPLE','清甜','从果核向外揉开','b3d865'],
['爆浆烤红薯','烤红薯','SWEET POTATO','糖心','扒开焦皮，挤出糖蜜','ed8316'],
['芒果糯米饭','芒果糯米饭','MANGO RICE','香糯','把芒果揉进糯米饭','ffb708'],
['黄桃罐头','黄桃','PEACH','糖水','双指推开两瓣黄桃','ffb53a'],
['糖炒栗子','糖炒栗子','CHESTNUT','香甜','一颗一颗挤出栗仁','eab864'],
['焦糖珍珠奶茶','珍珠奶茶','MILK TEA','焦糖','把珍珠一颗颗按碎','c28354'],
['桂花酒酿','桂花酒酿','OSMANTHUS','微醺','压开圆子，揉出桂花香','fbc46e'],
['玉米浓汤','玉米浓汤','CORN SOUP','香浓','捏破玉米粒','ffd143'],
['香辣藕片','香辣藕片','LOTUS ROOT','香辣','沿着藕孔压碎','d2440d'],
['草莓猫爪','草莓猫爪','BERRY PAW','软糯','按按粉色肉垫','ff88a0'],
['薄荷生巧','薄荷生巧','MINT CHOCO','薄荷','压开可可，拌入薄荷','61cbb1'],
['爆浆大闸蟹','大闸蟹','GOLDEN ROE','满黄','按住蟹盖','f58628'],
['碳酸雪花','碳酸雪花','SNOW FIZZ','冰爽','按住中间的冰壳','8ddff7'],
['千层蝴蝶酥','蝴蝶酥','PALMIER','千层','两边的酥皮，分开捏','edb165'],
['爆珠奶茶杯','奶茶杯','BOBA TEA','爆珠','一颗一颗，按到爆开','b77449'],
['爆浆蓝莓','蓝莓','BLUEBERRY','爆浆','捏破蓝莓皮','994eae'],
['桂花脆圆盏','桂花脆圆','OSMANTHUS','酥脆','先按中间那颗','f8a142'],
['珍珠扇贝','珍珠扇贝','SCALLOP','珍珠','按住贝壳里的珍珠','eb6893'],
['蜜汁水蜜桃','水蜜桃','WHITE PEACH','蜜汁','挤出蜜桃果浆','f77288'],
['美乃滋炸鸡腿','炸鸡腿','FRIED CHICKEN','爆浆','猜猜哪款最脆？','f4cc4d'],
['冰糖葫芦','冰糖葫芦','TANGHULU','糖衣','从下面这颗开始','d62934'],
['冰镇西瓜','西瓜','WATERMELON','冰壳','先敲掉一小块冰','ec404a'],
['莲花酥','莲花酥','LOTUS PASTRY','纯脆','拆袋，听花瓣裂开','d493a6'],
['鲑鱼籽寿司','鲑鱼籽','IKURA SUSHI','爆珠','鱼籽能一颗颗捏爆','f56b1c'],
['玉米排骨','玉米排骨','CORN & RIB','脆皮','捏一排玉米粒','ebb436'],
['芋泥冰三明治','芋泥三明治','TARO WAFFLE','拉丝','捏住两头，拉开芋泥','a984d9'],
['弹珠汽水','弹珠汽水','RAMUNE','碳酸','按压弹珠，听气泡响','7fd8f5'],
['猫耳相机','猫耳相机','CAT CAMERA','纯脆','按一下镜头','b8a4eb'],
['果冻水母','果冻水母','GLOW JELLY','夜光','把这团光拉开','7af3f7']
];
const wave2Tags = { 24:'爆浆', 25:'碳酸', 26:'纯脆', 27:'爆珠', 28:'爆浆', 29:'脆皮', 30:'纯脆', 31:'爆浆', 32:'爆浆', 33:'糖衣', 34:'冰壳', 35:'纯脆', 36:'爆珠', 37:'脆皮', 38:'拉丝', 39:'碳酸', 40:'纯脆', 41:'夜光' };
const noPouch = new Set([26, 32, 33, 36, 38, 40, 41]);
const unbaggable = new Set([35]);
const darkItems = new Set([41]);
const wave2Order = [32,33,34,35,36,37,38,39,40,41, 24,25,26,27,28,29,30,31];
const tanghuluBerries = [
 [158,120],[158,214],[158,308],
 [274,120],[274,214],[274,308]
];
const melonIceCubes = [
 [94,296,26,23,-.34],[138,342,24,21,.22],[196,364,22,19,-.15],
 [264,356,25,21,.36],[326,318,27,23,-.26],[344,264,22,20,.42]
];
const ikuraPearls = (()=>{
 let pts=[[216,214]];
 for(let i=0;i<6;i++){let a=i*TAU/6-.25;pts.push([216+cos(a)*36,214+sin(a)*34])}
 for(let i=0;i<12;i++){let a=i*TAU/12+.05;pts.push([216+cos(a)*71,214+sin(a)*67])}
 for(let i=0;i<6;i++){let a=i*TAU/6+.26;pts.push([216+cos(a)*99,214+sin(a)*92])}
 return pts;
})();
const cornribZones = [
 [152,150,42,36],[172,216,44,38],[194,274,40,34],
 [266,158,44,38],[284,224,48,40],[266,288,44,34]
];
const cameraZones = [
 {x:216,y:236,r:74,rY:74,kind:'lens'},
 {x:138,y:112,r:40,rY:36,kind:'ear'},
 {x:294,y:112,r:40,rY:36,kind:'ear'}
];
const cream=['#fffcf2','#fffdf5','#e7e0d1','#b4a596','#6b5643'],gold=['#fff1a7','#ffbf34','#db7809','#82420c','#482708'],brown=['#b9826b','#733820','#462016','#250e09','#170908'],milk=['#fffefa','#f5f4ed','#e1dcd3','#a49b93','#706556'];
function ball(c,x,y,rx,ry,colors,spec=.25,t=0){
 local(c,x,y,t,()=>{
 c.scale(rx,ry);let g=grad(c.createRadialGradient(-.39,-.48,0,-.14,-.23,1.29),colors);
 shadow(c,min(11,rx*.21),min(10,rx*.19),min(4,rx*.085));
 oval(c,0,0,1,1,g);clearSh(c);
 shine(c,-.37,-.51,.39,.145,spec);shine(c,.71,-.22,.12,.29,spec*.6,.3)
 })
}
function block(c,x,y,w,h,r,col){
 shadow(c,7,8,3);rect(c,x,y,w,h,r,lin(c,x,y,x+w*.18,y+h,...col));clearSh(c);
 for(let i=0;i<12;i++)rect(c,x+i*.5,y+i*.5,w-i,h-i,r*.8,null,lin(c,x,y,x+w*.6,y+h,'#ffffff24','#ffffff03','#30150018'),1.3)
}
function ring(c,x,y,r,n,fn){for(let i=0;i<n;i++){let a=TAU*i/n;fn(x+sin(a)*r,y-cos(a)*r,a,i)}}
function leaf(c,x,y,a){
 local(c,x,y,a,()=>{
 shadow(c,7,6,2);shape(c,[0,0,'Q',38,-32,92,0,'Q',46,32,0,0],lin(c,34,-14,42,16,'#37481b','#92af46','#375714','#152911'));clearSh(c);
 shape(c,[0,1,'Q',49,-4,90,0],null,'#e4ec918a',1.5)
 })
}
function dust(c,x,y,r,n,colors,size=4){
 c.save();shadow(c,2,2,1);
 for(let j=0;j<n;j++){let t=range(0,TAU),d=r*sqrt(rand());chip(c,x+d*cos(t),y+d*sin(t),range(.6,size),pick(colors))}
 c.restore()
}
function star(c,x,y,r,n,f,s){
 let p=[];ring(c,x,y,r,n*2,(u,v,a,i)=>p.push(x+(u-x)*(i%2?.48:1),y+(v-y)*(i%2?.48:1)));p.push('Z');shape(c,p,f,s,2)
}
function pastry(c,x,y,r,dir){
 ball(c,x,y,r,r,['#ffefad','#ebb567','#b97226','#844111','#411c00']);
 let p=[];
 for(let i=0;i<650;i++){let a=i*.065,d=r*(.013+i/680);p.push(x+dir*sin(a)*d,y+cos(a)*d+max(0,cos(a))**4*d*.35)}
 for(let [w,col] of [[12,'#723615'],[10,'#ca802f'],[7,'#efb967'],[4,'#ba7227'],[1.5,'#ffe79c']])shape(c,p,null,col,w);
 dust(c,x,y,r,340,['#823905','#fff2bc','#e09631'],2.3)
}
function crab(c){
 for(let s of [-1,1])local(c,216,212,0,()=>{
 c.scale(s,1);c.lineJoin='round';c.lineCap='round';
 for(let i=0;i<5;i++){
 let y=-39+i*32,x=144-5*abs(1-i)**2;
 let p=i===4?[47,54,116,107,'Q',109,135,62,139,'Q',113,148,133,110,60,40]:i===0?[40,-32,84,-88,98,-120]:[58,y-23,x-15,y-40,'Q',x+21,y-12,x-5,y+6];
 shadow(c,7,9,3);shape(c,p,null,'#702407',20);clearSh(c);
 for(let [w,color] of [[18,'#b2350e'],[13,'#f66524'],[8,'#ffac64'],[3,'#ffe5ae']]){c.translate(0,-1.7);shape(c,p,null,color,w)}c.translate(0,6.8)
 }
 shadow(c,7,7,3);shape(c,[78,-95,'Q',51,-119,65,-142,89,-133,125,-153,'Q',139,-106,94,-89,'Z'],lin(c,94,-151,102,-94,'#ffb37e','#fd5622','#8c2902'));clearSh(c);shine(c,96,-126,29,6)
 });
 ball(c,216,214,91,81,['#ffa370','#eb542b','#b73808','#762205','#431807']);
 dust(c,217,199,52,89,['#f9db7e','#663021','#1c611a'],2.9);
 for(let x of [193,239])ball(c,x,142,6,7,brown,1)
}
function drawFood(c,b,id){
 let texture=12;
 switch(id){
 case 0:{
 crystals(b);
 local(c,215,225,-.19,()=>{
 let p=[-151,-2,'C',-149,-74,-60,-119,22,-117,'C',105,-116,156,-64,153,5,'C',149,77,90,123,14,118,'C',-62,114,-151,67,-151,-2,'Z'];
 let g=grad(c.createRadialGradient(-68,-59,3,4,-27,181),['#d5fff0','#b3e4d0','#95c5b7','#627f76','#354d46']);
 shadow(c,13,12,5);shape(c,p,g);clearSh(c);path(c,p);c.clip();
 c.fillStyle=lin(c,0,-92,4,120,'#ddfff600','#fffefd00','#21362c5c');c.fillRect(-155,-120,310,247);
 shine(c,-90,-43,80,39,.23,-.19);
 for(let i=0;i<365;i++)oval(c,range(-154,155),range(-118,118),range(.16,1.2),range(.2,.9),'#28504d23')
 });texture=7;break}
 case 1:local(c,216,218,.069,()=>{
 local(b,216,218,.069,()=>block(b,-130,-136,260,273,15,['#bbeafa','#7ab9d4','#598fa3']));
 for(let j=0;j<3;j++)for(let i=0;i<2;i++)local(c,-117+i*122,-119+j*84,0,()=>{
 block(c,0,0,111,74,7,['#603628','#502a1f','#472419','#29110b']);
 shine(c,38,5,35,4,.31,.01);
 for(let k=0;k<7;k++)chip(c,range(10,97),range(8,61),range(.9,2.3),'#ffefcd')
 })});break;
 case 2:ball(c,216,218,150,135,gold);c.save();oval(c,216,218,148,134);c.clip();
 for(let a of [-.62,.95])local(c,216,217,a,()=>{for(let i=-4;i<=4;i++)for(let [w,col] of [[10,'#69351155'],[7,'#f9e5b7'],[3,'#fff7d4']])shape(c,[-154,i*43,'Q',-60,28+i*41,158,i*40],null,col,w)});
 dust(c,216,218,159,490,['#fff5c4','#a25411'],1.8);c.restore();texture=24;break;
 case 3:{
 let p=[];ring(c,216,225,147,90,(x,y,a)=>p.push(x+6*sin(7*a),225+(y-225)*.77+9*cos(5*a)));
 shadow(c);shape(c,p,radial(c,171,162,210,'#fffef5','#fbfaf3','#c6b9aa'),'#95522a',3);clearSh(c);
 ball(c,213,211,66,55,['#fff085','#ffbd14','#fa9201','#bf6200','#8f3e01'],.99);break}
 case 4:case 21:{
 let donut=id===4;
 ball(c,216,218,151,145,donut?brown:['#ffc677','#fc8a3c','#c44112','#7d2108','#380f03']);
 c.save();c.globalCompositeOperation='destination-out';
 if(donut)oval(c,216,218,48,50,'#fff');else{oval(c,216,218,21,24,'#fff');ring(c,216,218,84,8,(x,y,a)=>oval(c,x,y,23,47,'#fff',null,1,a))}
 c.restore();
 if(donut){
 c.save();c.globalCompositeOperation='source-atop';
 for(let j=-4;j<=5;j++)shape(c,[58,148+j*34,'Q',202,181+j*33,370,274+j*32],null,'#ffbf7080',3);
 dust(c,245,115,51,100,['#baac4c','#8c9a34','#fcdfa3'],5);c.restore()
 }else dust(c,216,218,165,116,['#75150a','#ef4a05','#af1f00'],4);break}
 case 5:pastry(c,216,202,132,1);dust(c,216,198,42,55,brown,3);texture=23;break;
 case 6:case 9:local(c,216,218,id===6?-.055:.04,()=>{for(let i=0;i<3;i++)for(let j=0;j<(id===6?1:3);j++)block(c,-137+i*93,-132+j*91,87,id===6?265:86,17,milk)});break;
 case 7:case 8:case 10:local(c,216,216,id===7?.09:-.06,()=>{
 block(c,-137,-131,274,262,31,id===8?['#fff3d5','#f6dab7','#ba986e']:cream);
 if(id===8)for(let i=0;i<82;i++)oval(c,range(-124,124),range(-120,120),range(2,7),range(3,7),pick(brown));
 if(id===10)for(let i=0;i<38;i++)chip(c,range(-123,123),range(-118,118),range(6,18),'#ffbd35ad')
 });break;
 case 11:case 28:{
 let blue=id===28,r=blue?54:51;
 if(blue){leaf(b,128,131,-2.88);leaf(b,277,295,.48);leaf(b,288,302,-.21)}
 function fruit(x,y){zone(x,y,r,r*.93);ball(c,x,y,r,r*.93,blue?['#a4accf','#6872a2','#3e4772','#24233c','#0e0f20']:cream,.2);
 if(blue){star(c,x-3,y-8,18,6,'#232238','#8582a4');oval(c,x-3,y-8,6,6,'#13162b')}}
 ring(c,216,217,r*1.99,6,(x,y,a)=>fruit(216+sin(a+.524)*r*1.99,217-cos(a+.524)*r*1.99));fruit(216,217);texture=blue?27:10;break}
 case 12:ball(c,216,220,150,141,['#ffc254','#fb8a10','#e46003','#9e3b00','#6f2600']);
 ring(c,216,216,141,11,(x,y)=>shape(c,[216,216,'Q',x*.63+86,y*.63+82,x,y],null,lin(c,216,216,x,y,'#7e300965','#74310000'),7));star(c,216,216,23,6,'#587022');texture=20;break;
 case 13:ball(c,216,216,150,138,['#d5fd69','#9eeb39','#68a92d','#395c0c']);ball(c,216,211,135,123,['#fffde9','#f8f8d9','#e7e7c6','#b5c383']);ring(c,216,211,20,5,(x,y,a)=>oval(c,x,y,5,10,'#50281a',null,1,a));break;
 case 14:local(c,216,219,-.62,()=>{
 let p=[-148,-62,'C',-91,-98,104,-81,165,-22,'Q',202,16,137,43,'C',58,80,-42,72,-146,72,'Z'];
 shadow(c);shape(c,p,lin(c,3,-82,-13,72,'#643124','#a75644','#76302a','#411910','#2a1009'));clearSh(c);
 c.save();path(c,p);c.clip();for(let i=0;i<355;i++){let x=range(-150,165),y=range(-78,78);oval(c,x,y,range(.3,3.8),range(.4,1.9),pick(['#ffc69c66','#240b0880']))}c.restore();
 oval(c,-143,6,26,68,lin(c,-153,-44,-118,74,'#ffcc51','#ed9722','#925009'));dust(c,-139,10,24,46,['#e89a01','#904017','#ffeb8d'],3)
 });texture=26;break;
 case 15:ball(c,166,232,106,112,cream);
 for(let i=0;i<730;i++){let a=range(0,TAU),r=sqrt(rand())*102;oval(c,166+r*sin(a),226+r*cos(a),3,6,pick(cream.slice(0,3)),'#97836e72',.5,a)}
 local(c,282,203,-.23,()=>{ball(c,0,0,80,125,gold);for(let j=-2;j<=2;j++)for(let i=-1;i<=1;i++)if(abs(j)+abs(i)<3)block(c,i*51-23,j*48-21,48,43,9,gold)});break;
 case 16:dust(b,216,232,159,147,['#c19356','#fff0cc']);for(let x of [140,292]){ball(c,x,217,79,113,gold,.5,-.2);shine(c,x+5,212,7,96,.6,-.14)}break;
 case 17:dust(b,216,224,157,89,['#f1c772','#ffe9ab'],5);
 for(let [x,y] of [[216,141],[144,280],[288,280]])local(c,x,y,.046,()=>{
 let p=[0,-64,'C',58,-53,96,57,16,61,-23,61,'C',-94,55,-50,-56,0,-64];
 shadow(c);shape(c,p,radial(c,-26,-39,119,'#c68b73','#793222','#36140a'));clearSh(c);
 shape(c,[-50,-30,'Q',0,-102,50,-29,'Q',0,-36,-50,-30],lin(c,-30,-53,29,-20,'#ffe593','#c79344'));shine(c,-37,-19,24,8,.3)
 });break;
 case 18:case 19:case 20:{
 let tea=id===18;dust(b,216,220,156,80,['#ffcf58','#fff2c9'],6);ball(c,216,219,149,131,tea?['#ffd791','#d7925b','#ac5e2d','#6d3518']:['#fff9cd','#ffe695','#ffcf5d','#915121']);
 if(tea)for(let i=0;i<23;i++){let a=range(-1.28,1.13),r=range(54,107);zone(216+r*sin(a),219+r*cos(a),14);ball(c,216+r*sin(a),219+r*cos(a),14,14,brown,.88)}
 if(id===19){dust(c,216,210,113,175,['#c67e13','#fff6b1']);ring(c,216,216,79,5,(x,y)=>{zone(x,y,31);ball(c,x,y,31,30,milk)})}
 break}
 case 22:for(let i=0;i<4;i++){let x=98+i*78,y=(i===0||i===3)?164:122;ball(c,x,y,37,54,milk,.35,(i-1.5)*.29);ball(c,x,y-8,25,38,['#ffc3cf','#ff7898','#a32a4b'],.68,(i-1.5)*.29)}
 for(let k of [1,.68])local(c,216,272,0,()=>{c.scale(k,k);shadow(c);shape(c,[-123,18,'C',-101,-22,-64,-88,0,-80,'C',59,-88,102,-22,123,18,'Q',159,119,0,75,'Q',-158,119,-123,18],radial(c,-32,-39,157,...(k===1?milk:['#ffceda','#fa8197','#a8334a']))) });break;
 case 23:dust(b,216,223,166,87,['#523533','#78d2ba','#408f74'],12);
 ball(c,216,222,132,132,['#835655','#563330','#301715','#190a07'],.12);
 for(let j=0;j<6;j++)shine(c,124+j*29,190,15,97,.11,.29);
 dust(c,156,143,56,10,['#7ddfc8'],10);break;
 case 24:crab(c);texture=23;break;
 case 25:snowflake(c);texture=22;break;
 case 26:dust(b,216,213,168,202,['#834712','#eebd70','#ffe1a7'],6);
 for(let i of [-1,1])local(c,216,193,i*.32,()=>pastry(c,i*64,12,84,i));
 texture=23;break;
 case 27:shape(c,[245,159,296,57],null,'#277167',19);for(let i=0;i<6;i++)shape(c,[287-i*8,58+i*16,302-i*8,68+i*16],null,'#f2ffe9',6);
 shadow(c);shape(c,[116,148,316,148,290,339,143,339,'Z'],lin(c,124,244,300,245,'#663219','#ffe9be','#bb8045','#ebbd86','#844d24'),'#fff7d5',5);clearSh(c);
 ball(c,216,149,110,41,['#fff5cb','#deaf7a','#a36632','#fff4d6']);
 function pearl(x,y){zone(x,y,14);ball(c,x,y,14,13,brown,.95)}
 ring(c,216,147,87,9,(x,y)=>pearl(x,147+(y-147)*.38));for(let i=0;i<10;i++)pearl(156+i%5*31,278+floor(i/5)*31+range(-9,9));
 pearl(216,147);break;
 case 29:star(c,216,222,153,14,'#daaf60','#fff5dc');ball(c,216,222,133,122,['#fffadc','#ffde90','#ae6517','#efc785']);dust(c,216,219,118,476,['#fff8cc','#e59816','#c5872d'],3);
 ring(c,216,214,76,7,(x,y)=>{zone(x,y,24);ball(c,x,y,24,23,milk)});zone(216,214,28);ball(c,216,214,28,27,milk);break;
 case 30:ball(c,216,265,134,71,['#ace3eb','#fdf6e9','#d96b61','#65221c']);for(let i=-6;i<=6;i++){let a=i*.235;local(c,216,244,a,()=>{shadow(c,3,3,2);shape(c,[0,3,'Q',-45,-183,0,-166,'Q',45,-183,0,3],lin(c,-23,-47,24,-149,'#85becd','#ba5571','#ffcecb','#fff7ca'))})}ring(c,216,250,102,21,(x,y)=>ball(c,x,252+(y-250)*.38,9,9,['#fffff1','#b3dfea','#6789a0'],.9));ball(c,216,242,46,44,['#fffdfb','#fff3d9','#debbb2','#8a5c52'],.6);star(c,121,251,31,5,'#df7045','#ffe8bd');break;
 case 31:shadow(c);shape(c,[214,95,'C',129,18,18,154,103,274,'Q',211,424,328,275,'C',409,164,289,21,214,95],radial(c,164,145,230,'#ffa0a7','#f17979','#e4ab8c','#a26a50','#573529'));clearSh(c);
 shape(c,[211,118,'Q',222,74,260,74],null,'#673821',9);leaf(c,224,94,-.32);shine(c,174,152,37,77,.4,.38);texture=20;break
 case 32:{
  // 美乃滋炸鸡腿 (Default Hero): photorealistic plump crispy drumstick + sculpted porcelain bone + creamy zigzag mayo
  local(c,210,210,.55,()=>{
   // Sculpted double-knuckle porcelain bone protruding bottom-right
   shadow(c,15,13,6,'rgba(42,18,6,.46)');
   let bp=[54,-18,'C',84,-15,118,-17,144,-26,'C',166,-35,188,-24,187,-6,'C',186,0,186,4,187,10,'C',189,29,169,39,147,29,'C',122,17,86,18,54,20,'Z'];
   shape(c,bp,lin(c,124,-34,126,35,'#f7f8fb','#e5e7ee','#c2c3cb','#8c8d96','#d3d5dc'));clearSh(c);
   c.save();path(c,bp);c.clip();
   // Cylindrical shaft contour shading & joint dimple
   c.fillStyle=lin(c,60,-20,186,-20,'#9e7c5a55','#ffffff00','#ffffff00','#7a7a8433');c.fillRect(50,-40,145,80);
   oval(c,176,1,12,21,radial(c,173,1,16,'#6e6d7766','#9a9aa322','#ffffff00'));
   oval(c,160,-15,16,13,radial(c,156,-19,18,'#ffffffff','#e6e8f066','#ffffff00'));
   oval(c,162,14,15,12,radial(c,158,10,16,'#ffffffc0','#cfd2dc44','#ffffff00'));
   shine(c,114,-9,44,6.5,.88,-.02);
   oval(c,72,2,18,26,'#9e70454a');
   c.restore();
   path(c,bp);paint(c,null,'#736e7355',1.2);
   // Subtle crispy cartilage & browned meat collar tightly hugging bone root
   shadow(c,5,4,2,'rgba(52,20,4,.35)');
   oval(c,58,0,18,30,radial(c,52,-10,36,'#ffd97d','#c8761c','#753508','#3f1903'));clearSh(c);
   // Smooth plump organic drumstick silhouette (gentle curved contour, zero sharp spikes!)
   let mp=[-146,-4,'C',-148,-62,-102,-102,-42,-98,'C',8,-95,48,-60,64,-18,'C',71,-2,71,6,63,20,'C',46,58,6,92,-44,96,'C',-104,100,-146,58,-146,-4,'Z'];
   shadow(c,18,17,7,'rgba(44,17,5,.56)');
   shape(c,mp,radial(c,-86,-42,208,'#ffe999','#efb034','#c97316','#8a400a','#4a1e04'));clearSh(c);
   // Soft scalloped crispy batter bumps along outer edge (small organic nubs, not spikes!)
   const rimPts=[];
   for(let i=0;i<54;i++){
    let a=TAU*i/54,ca=cos(a),sa=sin(a);
    let rx=ca<0?106:104,ry=95*(ca<0?1.02:(.78-.28*max(0,ca)));
    let px=-38+ca*rx*(1+.028*sin(a*7+.5)),py=sa*ry*(1+.028*cos(a*9-.3));
    if(px<58)rimPts.push([px,py]);
   }
   for(let [rx,ry] of rimPts){
    let nr=range(4.2,9.2);
    oval(c,rx+range(-3,3),ry+range(-3,3),nr*range(.9,1.25),nr*range(.75,1.05),
     pick(['#df8c20','#b86011','#f2b640','#8a3f08']),'#5a250438',.6,range(0,TAU));
   }
   c.save();path(c,mp);c.clip();
   // Broad warm golden base shading & subtle underside ambient occlusion
   c.fillStyle=radial(c,-78,-38,185,'#fff4bf66','#f2b03500','#5a230455');c.fillRect(-165,-115,250,230);
   c.fillStyle=lin(c,-60,-98,-12,102,'#fff3bd2e','#ffffff00','#2c0f0278');c.fillRect(-165,-115,250,230);
   // Layer 1: deep toasted crevices creating 3D fried crunch valleys
   for(let i=0;i<110;i++){
    let a=range(0,TAU),d=sqrt(rand());
    let fx=-38+cos(a)*d*104,fy=sin(a)*d*92,r=range(4.2,9.8);
    oval(c,fx+1.2,fy+1.8,r*1.12,r*.76,'rgba(62,24,4,.36)',null,0,range(0,TAU));
   }
   // Layer 2: ~240 dense small organic crispy fried-chicken batter nubs (3-11px) with directional lighting
   for(let i=0;i<240;i++){
    let a=range(0,TAU),d=sqrt(rand());
    let fx=-38+cos(a)*d*106,fy=sin(a)*d*94;
    if(fx>64)continue;
    let r=range(2.8,7.6),ang=range(0,TAU);
    let shade=clamp((-fx-38)/130*.5+(-fy)/100*.5+.5);
    let col=shade>.68?pick(['#ffeda6','#f7c552','#e89e28']):shade>.38?pick(['#e29624','#c77116','#f0b43b']):pick(['#9e4b0b','#783407','#b96212']);
    oval(c,fx+.9,fy+1.3,r*1.08,r*.74,'rgba(52,19,3,.34)',null,0,ang);
    oval(c,fx,fy,r*range(.85,1.25),r*range(.65,.95),col,null,0,ang);
    if(r>4.2&&shade>.32)oval(c,fx-r*.25,fy-r*.28,r*.45,r*.28,'rgba(255,246,196,.48)',null,0,ang-.3);
   }
   // Layer 3: tiny golden-brown crunchy flake micro-specks & crispy toasted crumbs
   dust(c,-40,0,114,220,['#fff2be','#f5bf45','#a6500d','#522104','#d9841b'],2.3);
   c.restore();
   // Subtle glossy warm oil sheen over upper meat curve
   shine(c,-74,-34,42,22,.16,-.32);
   // Thick smoothly piped creamy zigzag white mayonnaise ribbon with warm cast shadow & tubular sheen
   let mz=[-110,16,'C',-90,-48,-66,-56,-50,-2,'C',-34,48,-10,46,6,-18,'C',20,-62,40,-54,36,-4,'C',34,28,46,30,56,6];
   c.save();c.lineCap='round';c.lineJoin='round';
   c.translate(3.5,5.5);shape(c,mz,null,'rgba(58,24,4,.46)',25);c.translate(-3.5,-5.5);
   c.translate(1.2,1.8);shape(c,mz,null,'#c5b497',22.5);c.translate(-1.2,-1.8);
   shape(c,mz,null,'#ece3d0',21.5);
   c.translate(-.8,-.8);shape(c,mz,null,'#f8f4ea',17);
   c.translate(-1.4,-1.8);shape(c,mz,null,'#fffef9',10.5);
   c.translate(-1.4,-1.8);shape(c,mz,null,'rgba(255,255,255,.94)',3.8);
   c.restore();
   // Rounded creamy sheen droplets on mayo start & end tips
   shine(c,-112,11,5.2,3.4,.85,-.4);
   shine(c,53,1,4.8,3.2,.82,-.3);
  });
  texture=18;break;
 }
 case 33:{
  // 冰糖葫芦: two vertical bamboo skewers, 6 glossy cut ruby hawthorn berries under glassy amber sugar glaze
  const drawSkewer=x=>{
   shadow(c,7,6,3,'rgba(44,16,8,.42)');
   shape(c,[x-3.5,62,x+3.5,62,x+4.2,398,x-4.2,398,'Z'],lin(c,x-4,0,x+4,0,'#7a4e26','#ebd09b','#c29356','#69401d'));clearSh(c);
   shape(c,[x-3.5,62,x,42,x+3.5,62,'Z'],lin(c,x-3,44,x+3,62,'#8d5d30','#f1d8aa','#9b6b3a'));
   // Translucent vertical sugar drips connecting berries
   for(let y of [166,260]){
    oval(c,x+range(-5,5),y,8,18,'#ffcf8575','#fff6d288',.8);
   }
  };
  drawSkewer(158);drawSkewer(274);
  const drawBerry=(bx,by)=>{
   local(c,bx,by,range(-.06,.06),()=>{
    // Thick caramelized amber glass glaze halo with subtle bottom drip
    shadow(c,12,11,4,'rgba(72,12,16,.46)');
    let gp=[-50,-4,'C',-51,-46,51,-46,50,-4,'C',51,28,28,48,11,46,'Q',0,57,-11,45,'C',-34,46,-51,26,-50,-4,'Z'];
    shape(c,gp,radial(c,-18,-20,70,'#fff3cc88','#ffcb6b77','#e86c2c66','#b32a1866'));clearSh(c);
    // Plump ruby hawthorn berry skin
    ball(c,0,0,46,43,['#ff7a7b','#dc2030','#a30e1e','#5e0610'],.36);
    // Cut translucent berry flesh top showing rosy radial pulp & seeds
    oval(c,0,-2,37,34,radial(c,-8,-10,44,'#ffd6ce','#f07d82','#ca2d3c','#941422'));
    c.save();oval(c,0,-2,36,33);c.clip();
    for(let i=0;i<16;i++){
     let a=TAU*i/16;
     shape(c,[0,-2,cos(a)*36,-2+sin(a)*33],null,i%2?'#fff0ea3a':'#8e0d1a38',2.2);
    }
    oval(c,0,-2,13,12,radial(c,-3,-4,14,'#fff4d8','#efc2b4','#d67b7e'));
    // Pale cream hawthorn seeds
    for(let i=0;i<5;i++){
     let a=TAU*i/5-.3;
     oval(c,cos(a)*7.5,-2+sin(a)*7,3.1,4.6,'#fff3c4','#b37039',.6,a+1.57);
    }
    c.restore();
    // Crisp glassy sugar glaze specular highlights & bottom bounce
    shine(c,-18,-21,21,8.5,.92,-.48);
    shine(c,20,17,12,5.5,.42,-.52);
    shape(c,[-31,-14,'C',-24,-33,4,-38,24,-30],null,'#fffef59e',2.4);
    shape(c,[-22,30,'Q',0,40,24,29],null,'#ffd8838a',2.2);
    // Tiny toasted sesame seeds
    for(let i=0;i<6;i++){
     let a=range(0,TAU),rr=range(14,35);
     oval(c,cos(a)*rr,sin(a)*rr*.9,2.1,1.1,'#fff2c6cc',null,0,range(0,TAU));
    }
   });
  };
  for(let [bx,by] of tanghuluBerries)drawBerry(bx,by);
  texture=5;break;
 }
 case 34:{
  // 冰镇西瓜: triangular watermelon slice + green striped rind + mint leaves + 6 translucent ice cubes
  const drawMint=(x,y,a,sc)=>{
   local(c,x,y,a,()=>{
    c.scale(sc,sc);
    shadow(c,5,5,2,'rgba(24,52,20,.38)');
    shape(c,[0,0,'Q',22,-22,56,0,'Q',26,22,0,0,'Z'],lin(c,18,-10,24,12,'#2d4a1b','#84b846','#3c721f','#183814'));clearSh(c);
    shape(c,[2,0,'Q',27,-2,52,0],null,'#e2f4a8aa',1.3);
    for(let i=1;i<=3;i++)shape(c,[i*13,0,i*13+9,-7,'M',i*13,0,i*13+9,7],null,'#d5eea066',.9);
   });
  };
  drawMint(148,184,-2.65,1.02);drawMint(158,214,-2.12,.76);
  // Watermelon slice pointing up
  const outerRind=[216,90,'C',222,90,322,226,348,284,'Q',216,386,84,284,'C',110,226,210,90,216,90,'Z'];
  shadow(c,16,15,5,'rgba(52,22,12,.45)');
  shape(c,outerRind,radial(c,186,256,220,'#76c440','#438c25','#1f5217'));clearSh(c);
  // Dark wavy tiger stripes on outer green rind
  c.save();path(c,outerRind);c.clip();
  for(let i=-4;i<=4;i++){
   let sx=216+i*32;
   shape(c,[sx-9,264,'Q',sx+5,310,sx-6,368],null,'#173e1399',11);
  }
  c.restore();
  // Crisp white/pale-lime inner rind pith band
  shape(c,[216,94,'C',222,94,316,224,340,278,'Q',216,366,92,278,'C',116,224,210,94,216,94,'Z'],
   lin(c,216,260,216,336,'#f6f8df','#ddefb2','#98cd5f'));
  // Lush crimson juicy flesh
  const flesh=[216,98,'C',222,98,308,218,330,270,'Q',216,347,102,270,'C',124,218,210,98,216,98,'Z'];
  shape(c,flesh,radial(c,194,166,225,'#ff7f82','#f23c46','#ce1f2d','#92121d'));
  c.save();path(c,flesh);c.clip();
  // Subtle juicy fibrous grain & chilled sheen
  for(let i=0;i<180;i++){
   let fy=range(108,306),hw=(fy-98)*.54,fx=216+range(-hw,hw);
   oval(c,fx,fy,range(1.2,4.2),range(.5,1.4),pick(['#ffb8bc33','#7e0b1428','#fff5f538']),null,0,Math.atan2(fy-98,fx-216));
  }
  shine(c,184,182,38,76,.22,.44);
  // Natural teardrop black watermelon seeds
  const seeds=[
   [216,156,0],[194,192,-.26],[238,192,.26],[172,226,-.4],[216,220,0],[260,226,.4],
   [146,258,-.52],[184,254,-.22],[216,260,0],[248,254,.22],[286,258,.52],
   [164,284,-.35],[200,289,-.1],[232,289,.1],[268,284,.35]
  ];
  for(let [sx,sy,ang] of seeds){
   local(c,sx,sy,ang,()=>{
    oval(c,0,1,6.4,9.8,'#7c0e1855');
    shape(c,[0,-8,'C',5.4,-2,5.6,6.8,0,8.2,'C',-5.6,6.8,-5.4,-2,0,-8,'Z'],radial(c,-1.5,-2,10,'#5d423b','#241310','#0e0605'));
    oval(c,-1.6,-1.6,1.5,3.2,'#ffffff8a');
   });
  }
  c.restore();
  // Glossy icy bevel along top-left cut edge
  shape(c,[216,101,'C',190,142,140,212,108,266],null,'rgba(255,255,255,.46)',3);
  // 6 crystal-clear translucent faceted cyan ice cubes nestled around base
  for(let [ix,iy,iw,ih,ia] of melonIceCubes){
   local(c,ix,iy,ia,()=>{
    shadow(c,8,7,3,'rgba(24,78,108,.34)');
    let cube=[-iw*.84,-ih*.66,iw*.22,-ih*1.02,iw*1.02,-ih*.38,iw*.8,ih*.76,-iw*.2,ih*1.02,-iw*.96,ih*.36,'Z'];
    shape(c,cube,lin(c,-iw,-ih,iw,ih,'#f7fefff2','#c2f1ffde','#6ec2e3c8','#499ac2d1'),'#ffffffe0',1.5);clearSh(c);
    shape(c,[-iw*.84,-ih*.66,iw*.22,-ih*1.02,iw*.08,-ih*.04,-iw*.88,ih*.12,'Z'],lin(c,-iw,-ih,0,0,'#ffffff99','#d9f7ff50'));
    shape(c,[iw*.22,-ih*1.02,iw*1.02,-ih*.38,iw*.8,ih*.76,iw*.08,-ih*.04,'Z'],'#5eb2d962');
    shape(c,[-iw*.88,ih*.12,iw*.08,-ih*.04,-iw*.2,ih*1.02,-iw*.96,ih*.36,'Z'],'#a3e4fa66');
    shape(c,[-iw*.52,-ih*.48,iw*.14,-ih*.7],null,'#ffffffff',2.6);
    shape(c,[-iw*.1,ih*.72,iw*.54,ih*.5],null,'#e6fcffbb',1.6);
    oval(c,-iw*.3,-ih*.24,iw*.2,ih*.12,'#ffffffaa',null,0,-.5);
   });
  }
  // Tiny chilled condensation droplets on upper melon surface
  for(let [dx,dy,dr] of [[186,158,2.6],[244,166,2.2],[162,216,2.8],[266,208,2.4],[206,242,2.1]]){
   oval(c,dx,dy,dr,dr*1.12,'#ffffff44','#ffffffcc',.7);oval(c,dx-dr*.3,dy-dr*.3,dr*.35,dr*.3,'#ffffffff');
  }
  texture=10;break;
 }
 case 35:{
  // 莲花酥: lush softly layered 3-tier dusty-pink puff pastry lotus flower + fluffy golden stamen center
  const drawPetal=(ang,len,wid,cDark,cMid,cEdge,tier)=>{
   local(c,216,218,ang,()=>{
    shadow(c,tier===0?12:8,tier===0?10:6,3,'rgba(72,32,48,.36)');
    let p=[0,0,'C',-wid*1.08,-len*.32,-wid*.95,-len*.76,0,-len,'C',wid*.95,-len*.76,wid*1.08,-len*.32,0,0,'Z'];
    shape(c,p,lin(c,0,0,0,-len,cDark,cMid,cEdge),'#faeef1cc',1);clearSh(c);
    c.save();path(c,p);c.clip();
    // Soft feathered concentric pastry sheen & delicate rose-vein shading
    oval(c,0,-len*.78,wid*.92,len*.38,radial(c,0,-len*.84,wid,'#fff5f8a8','#f2ccd933','#ffffff00'));
    for(let k=1;k<=3;k++){
     let t=.28+k*.18;
     shape(c,[-wid*.74,-len*t,'Q',0,-len*(t+.14),wid*.74,-len*t],null,k===3?'#fff8f988':'#8a456122',k===3?2.8:1.6);
    }
    shape(c,[0,-len*.12,0,-len*.82],null,'#783a541f',2.2);
    shine(c,-wid*.22,-len*.62,wid*.28,len*.24,.32,-.2);
    c.restore();
    shape(c,[-wid*.52,-len*.8,'Q',0,-len*1.02,wid*.52,-len*.8],null,'#fff6f8dd',2.2);
   });
  };
  dust(c,216,222,162,125,['#f7e6eb','#c98fa5','#edd0da'],4.1);
  for(let i=0;i<10;i++)drawPetal(i*TAU/10,150,44,'#753a51','#be7b96','#f6dee6',0);
  for(let i=0;i<8;i++)drawPetal(i*TAU/8+.39,110,36,'#86455e','#d193ab','#fbe8ee',1);
  for(let i=0;i<6;i++)drawPetal(i*TAU/6+.15,74,28,'#99556f','#e1abc0','#fff2f6',2);
  // Plush fluffy golden-yellow chrysanthemum stamen center
  shadow(c,10,8,2,'rgba(110,64,12,.38)');
  oval(c,216,218,39,39,radial(c,206,208,44,'#fff8c4','#ffd84c','#d88e16','#854b06'));clearSh(c);
  for(let i=0;i<56;i++){
   let a=TAU*i/56+range(-.06,.06),rr=range(9,37);
   shape(c,[216+cos(a)*5,218+sin(a)*5,216+cos(a)*rr,218+sin(a)*rr],null,pick(['#ffe97f','#f6bd2c','#fffbe0']),1.8);
   oval(c,216+cos(a)*rr,218+sin(a)*rr,2.5,2.5,pick(['#fffde6','#ffdf5c','#cf7f10']));
  }
  for(let i=0;i<18;i++){
   let a=range(0,TAU),rr=range(2,18);
   oval(c,216+cos(a)*rr,218+sin(a)*rr,3.2,3.2,pick(['#fffbe0','#ffd447','#e59a16']));
  }
  dust(c,216,218,22,42,['#fff9db','#d48814','#ffed80'],1.9);
  texture=16;break;
 }
 case 36:{
  // 鲑鱼籽寿司: circular overhead nori-wrapped cup + white sushi rice + 25 glowing orange ikura pearls
  // Loose cooked rice grains resting on wood tabletop
  c.save();shadow(c,2,2,1,'rgba(52,30,14,.25)');
  for(let i=0;i<36;i++){
   let a=range(0,TAU),rr=range(136,166);
   oval(b,216+cos(a)*rr,224+sin(a)*rr*.92,6.2,3.1,pick(['#fffefa','#f4f0e6','#e3ddd0']),'#b8b0a144',.5,range(0,TAU));
  }
  c.restore();
  // Dark green-black crinkled nori cylindrical side depth
  shadow(c,18,16,4,'rgba(24,18,10,.52)');
  let side=[81,214,'C',81,316,132,348,216,348,'C',300,348,351,316,351,214,'Z'];
  shape(c,side,lin(c,82,276,350,276,'#09120e','#22382c','#122019','#2f4938','#0a120e'));clearSh(c);
  // Nori crinkled top rim
  let rim=[];
  for(let i=0;i<60;i++){
   let a=TAU*i/60,wob=1+.018*sin(a*9)+.012*cos(a*17);
   rim.push(216+cos(a)*136*wob,214+sin(a)*126*wob);
  }
  rim.push('Z');
  shape(c,rim,radial(c,188,162,190,'#304b3b','#1a2c22','#0c1711'));
  // Subtle roasted nori sheen lines along front wall
  for(let i=0;i<16;i++){
   let rx=104+i*15;
   shape(c,[rx,292,'Q',rx+range(-4,4),318,rx,336],null,i%2?'#42634e38':'#050a0766',3);
  }
  // Fluffy white sushi rice bed
  oval(c,216,214,120,111,radial(c,192,188,140,'#fffefc','#f5f1e6','#d8d0c1','#aaa293'));
  c.save();oval(c,216,214,119,110);c.clip();
  for(let i=0;i<145;i++){
   let a=range(0,TAU),rr=sqrt(rand())*112;
   oval(c,216+cos(a)*rr,214+sin(a)*rr*.92,6.8,3.6,pick(['#fffefa','#f2ede1','#e1d9c9']),'#a59a8a44',.5,range(0,TAU));
  }
  c.restore();
  // 25 plump translucent orange-amber salmon roe pearls
  for(let [px,py] of ikuraPearls){
   local(c,px,py,0,()=>{
    shadow(c,5,5,2,'rgba(92,28,4,.48)');
    let pr=17.2;
    oval(c,0,0,pr,pr*.95,radial(c,-5.5,-6,pr*1.32,'#ffe496','#ff9929','#ef500b','#b22603','#731502'));clearSh(c);
    // Warm translucent caustic glow lower-right
    oval(c,4.5,5.5,7.2,5.6,'#ffbb5288',null,0,-.45);
    // Tiny ruby nucleus dot inside roe pearl
    oval(c,3.5,2.5,4.2,3.9,radial(c,2.5,1.5,5,'#ff5822','#9e1204'));
    // Crisp glossy wet highlights
    shine(c,-5.6,-6.2,6.6,3.4,.95,-.58);
    oval(c,-1.5,-9.2,1.9,1.5,'#ffffffdd');
   });
  }
  texture=6;break;
 }
 case 37:{
  // 玉米排骨: plump glossy butter-roasted sweet corn cob + succulent caramelized mahogany BBQ pork rib
  local(c,166,212,-.42,()=>{
   // Crisp green outer husk leaves cradling cob tip
   shape(c,[-38,-82,'Q',-16,-144,12,-98,'Q',-10,-88,-38,-82,'Z'],lin(c,-18,-132,12,-84,'#a4d658','#5c8c26','#2d5212'));
   shape(c,[12,-88,'Q',34,-128,44,-84,'Q',26,-78,12,-88,'Z'],lin(c,20,-120,38,-82,'#8ec24a','#4d7a1d','#274510'));
   shadow(c,15,14,5,'rgba(56,24,6,.48)');
   rect(c,-58,-98,116,196,44,lin(c,-58,0,58,0,'#9e5508','#f5ba2c','#ffea78','#cf7d10','#6b3505'));clearSh(c);
   c.save();rect(c,-56,-96,112,192,42,'#d48617');c.clip();
   for(let r=-4;r<=4;r++){
    for(let k=-2;k<=2;k++){
     let kx=k*22+(r%2)*9,ky=r*21;
     let sear=abs(k)<2&&rand()<.42;
     oval(c,kx,ky,11.8,10.5,radial(c,kx-3.2,ky-3.2,15.5,sear?'#ffe37a':'#fffdd6','#ffd638','#e39110','#8c4706'));
     if(sear)oval(c,kx+1.2,ky+1.2,5.6,3.8,'#7d310470');
     shine(c,kx-3.2,ky-4,4.8,2.4,.88,-.35);
    }
   }
   // Glossy melted butter sheen streak across corn cob
   shine(c,-16,-18,22,74,.28,-.05);
   c.restore();
  });
  // Right: sculpted arched caramelized mahogany BBQ pork rib
  local(c,268,224,.34,()=>{
   for(let bx of [-30,18]){
    shadow(c,6,6,2,'rgba(44,18,8,.42)');
    rect(c,bx-9,62,18,50,8,lin(c,bx-9,88,bx+9,88,'#c8bba8','#fffdf5','#b29a82'));
    oval(c,bx,108,8.5,5.2,'#9c7150');
    rect(c,bx-8,-102,16,34,7,lin(c,bx-8,-86,bx+8,-86,'#c2b4a0','#fffbf2','#9e8770'));
   }
   clearSh(c);
   shadow(c,16,15,5,'rgba(48,14,4,.56)');
   let rib=[-58,-48,'C',-66,-86,44,-90,54,-48,'C',66,2,62,48,46,76,'C',22,92,-38,92,-52,66,'C',-66,34,-52,-12,-58,-48,'Z'];
   shape(c,rib,radial(c,-20,-28,128,'#ffc473','#cc4e19','#822109','#3e0d03'));clearSh(c);
   c.save();path(c,rib);c.clip();
   // Sculpted glossy caramelized rib ridges & dark char marks
   for(let i=-2;i<=2;i++){
    shape(c,[-62,i*27,'Q',-2,i*27-16,64,i*27+8],null,'#2a07027a',10);
    shape(c,[-56,i*27-6,'Q',0,i*27-20,56,i*27+1],null,'#ffb26366',4.2);
   }
   shine(c,-18,-36,34,11,.76,-.28);
   shine(c,14,10,28,9,.58,.2);
   shine(c,-24,28,22,7,.52,-.44);
   // Crisp toasted white sesame seeds & fresh bright green scallion rings
   for(let i=0;i<24;i++)oval(c,range(-42,42),range(-62,64),2.6,1.4,pick(['#fff5d0','#f0d090']),null,0,range(0,TAU));
   for(let i=0;i<10;i++){
    let sx=range(-38,38),sy=range(-52,58);
    oval(c,sx,sy,6.2,3.8,'#5d9e28','#c3f273',1.3,range(0,TAU));
   }
   c.restore();
  });
  texture=15;break;
 }
 case 38:{
  // 芋泥冰三明治: lush triangular crispy golden waffle sandwich overflowing with swirled pastel-purple taro cream & mochi cubes
  c.save();shadow(c,2,2,1,'rgba(52,26,48,.2)');
  dust(b,216,258,156,58,['#d4b4ed','#b57845','#f5e6cf','#8c52bd'],3.6);
  c.restore();
  // Rounded triangular waffle cookie proportions centered cleanly at (216, 218)
  const topTri=[108,108,'Q',110,96,124,99,336,142,'Q',348,145,341,158,194,332,'Q',182,344,172,330,108,108,'Z'];
  // Bottom crispy wafer triangle peeking cleanly below
  shadow(c,18,16,5,'rgba(48,22,38,.48)');
  shape(c,[118,128,'Q',120,116,134,119,346,162,'Q',358,165,351,178,204,352,'Q',192,364,182,350,118,128,'Z'],
   lin(c,136,136,280,350,'#a66b30','#703e18','#442008'));clearSh(c);
  // Generous thick pillowing purple taro cream bulging smoothly along sandwich edge
  let bulge=[110,122,'C',100,194,118,282,174,344,'C',198,366,246,352,286,306,'C',332,254,362,196,348,158,'C',278,176,184,166,110,122,'Z'];
  shadow(c,12,11,4,'rgba(64,32,88,.44)');
  shape(c,bulge,radial(c,192,256,192,'#f6ebff','#c9a0ed','#905ec9','#542f86'));clearSh(c);
  c.save();path(c,bulge);c.clip();
  for(let i=0;i<7;i++)shape(c,[114+i*28,222+i*12,'Q',216,262+i*10,342,192+i*15],null,i%2?'#fff8ff68':'#5c319468',10);
  shine(c,192,272,46,16,.52,-.28);
  c.restore();
  // Top crisp toasted golden waffle cookie crust
  shape(c,topTri,lin(c,122,108,298,286,'#fae09f','#db9d4b','#a46322'),'#6e3b12',2.8);
  c.save();path(c,topTri);c.clip();
  // Crisp toasted golden waffle lattice dimples with raised ridges
  local(c,216,192,-.45,()=>{
   for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
    rect(c,i*28-10,j*28-10,19,19,4,'#824b1894','#ffeab68c',1.4);
    rect(c,i*28-8,j*28-8,15,15,3,'#6b391044');
   }
  });
  // Lush swirled taro cream generously draped across lower half of the triangle
  let spill=[106,196,'C',144,228,196,216,246,192,'C',284,174,320,168,354,180,356,364,104,364,'Z'];
  shape(c,spill,radial(c,198,248,156,'#f6ecff','#c89fee','#8a57c2','#532e85'));
  c.save();path(c,spill);c.clip();
  for(let i=0;i<6;i++)shape(c,[118,238+i*19,'Q',220,218+i*21,326,204+i*17],null,i%2?'#faf2ff80':'#5d339160',9);
  shine(c,188,242,42,15,.44,-.35);
  c.restore();
  // Chunky diced purple taro & plush white mochi cubes
  const chunks=[
   [172,258,19,17,'#7d4bb3',.18],[220,282,21,18,'#fffdf9',-.28],[266,232,17,16,'#9b6ad4',.38],
   [236,218,16,15,'#fff9ff',.12],[192,306,16,14,'#6b3b9e',-.22],[298,200,15,14,'#f8f2ff',.46],
   [158,168,18,16,'#d8b8f5',-.18],[146,218,16,15,'#fffef9',.24]
  ];
  for(let [cx,cy,cw,ch,cc,ca] of chunks){
   local(c,cx,cy,ca,()=>{
    shadow(c,4,4,2,'rgba(44,22,68,.38)');
    rect(c,-cw*.5,-ch*.5,cw,ch,4,cc,'#ffffffaa',1);
    clearSh(c);
   });
  }
  dust(c,216,238,118,86,['#fff6ff','#8d52be','#d99c4e','#5b3085'],3);
  local(c,148,136,.3,()=>{star(c,0,0,16,5,'#ede0ff','#8d5ec7');oval(c,0,0,4.2,4.2,'#fff9c7')});
  c.restore();
  shape(c,[118,101,338,145],null,'#ffedc2cc',3.6);
  texture=12;break;
 }
 case 39:{
  // 弹珠汽水: translucent sky-aqua carbonated soda liquid filling pouch + caustics + ~92 sparkling bubbles
  let liq=[54,60,'C',138,52,294,52,378,60,'C',386,142,386,292,378,376,'C',294,384,138,384,54,376,'C',46,292,46,142,54,60,'Z'];
  shape(c,liq,radial(c,196,178,242,'#f2feffdf','#aaeaffcc','#5bc8edd1','#369bc4cc'));
  c.save();path(c,liq);c.clip();
  // Delicate wavy caustic light ribbons
  for(let i=0;i<6;i++){
   let y=82+i*56;
   shape(c,[30,y,'C',130,y-22,220,y+24,404,y-14],null,i%2?'rgba(255,255,255,.32)':'rgba(196,246,255,.28)',14+i*1.5);
  }
  shine(c,152,136,104,48,.34,-.28);
  // Subtle translucent glass-marble glow shadow near upper-center
  oval(c,216,196,34,34,radial(c,206,186,38,'#eaffff99','#7adff755','#308eb500'));
  // ~92 sparkling tiny white/aqua carbonated micro-bubbles
  for(let i=0;i<92;i++){
   let bx=range(56,376),by=range(64,368),br=range(1.4,7.8);
   oval(c,bx,by,br,br,radial(c,bx-br*.3,by-br*.3,br*1.2,'#ffffffcc','#c8f6ff55','#6cd5f733'),'#ffffff99',.8);
   if(br>3.4)oval(c,bx-br*.32,by-br*.32,br*.28,br*.22,'#ffffffff');
  }
  c.restore();
  texture=4;break;
 }
 case 40:{
  // 猫耳相机: retro pastel-pink & cream toy camera + cat ears + strap loop + big iridescent lens
  // Right strap loop with real transparent cutout slot
  shadow(c,8,8,3,'rgba(64,32,42,.42)');
  rect(c,338,186,34,54,9,lin(c,338,186,372,240,'#e8b8a4','#b07168','#6e3d3a'));clearSh(c);
  c.save();c.globalCompositeOperation='destination-out';rect(c,349,198,12,30,5,'#fff');c.restore();
  rect(c,349,198,12,30,5,null,'#78484066',1.2);
  // Two cute triangular cat ears on top
  for(let [ex,s] of [[144,-1],[288,1]]){
   local(c,ex,142,s*.08,()=>{
    shadow(c,10,9,3,'rgba(64,32,42,.38)');
    let ear=[-46,6,'Q',-32,-56,-6,-72,'Q',2,-77,10,-70,'Q',34,-50,46,6,'Z'];
    shape(c,ear,lin(c,-36,-64,36,4,'#fffcf5','#ece0d2','#bfa998'),'#a88e80',1.6);clearSh(c);
    let inner=[-24,2,'Q',-16,-36,-1,-49,'Q',12,-38,24,2,'Z'];
    shape(c,inner,radial(c,-4,-22,42,'#ffd9e4','#ed8faa','#c25978'));
    shine(c,-12,-34,10,5,.48,-.6);
   });
  }
  // Top-left gold shutter button
  shadow(c,6,5,2,'rgba(64,32,12,.38)');
  rect(c,104,120,42,20,7,lin(c,104,120,146,140,'#fff5c4','#ebb342','#9c600e'));clearSh(c);
  // Main retro rounded camera body
  shadow(c,18,16,5,'rgba(56,24,38,.48)');
  rect(c,86,136,260,194,32,lin(c,86,136,86,330,'#fffbf4','#f0e5d9','#e89ab5','#c96486'));clearSh(c);
  c.save();rect(c,86,136,260,194,32,'#ffffff00');c.clip();
  // Cream upper deck vs pastel-pink textured lower body
  c.fillStyle=lin(c,86,136,86,198,'#fffdf7','#f3ebe0','#d7c6b6');c.fillRect(84,134,264,66);
  c.fillStyle=lin(c,86,200,86,332,'#ffcbd9','#ea90ae','#c25b7e');c.fillRect(84,200,264,136);
  // Subtle leatherette grain on pink lower half
  for(let i=0;i<260;i++)oval(c,range(90,342),range(204,326),range(.8,2.2),range(.8,1.8),pick(['#ffdbe633','#963b5a2e']));
  // Delicate stitched trim line
  shape(c,[86,200,346,200],null,'#8b435a55',2.2);
  shape(c,[86,203,346,203],null,'#ffffff88',1.5);
  shine(c,132,148,74,10,.62,0);
  c.restore();
  rect(c,86,136,260,194,32,null,'#ffffffaa',1.8);
  // Top-right sky-blue flash viewfinder window
  rect(c,284,151,44,32,7,lin(c,284,151,328,183,'#e8e2e8','#998fa0','#5e5366'));
  rect(c,289,156,34,22,4,lin(c,289,156,323,178,'#e5f9ff','#74beeb','#2e5585'));
  shine(c,300,162,9,4,.85,-.3);
  // Raised pink cat-paw emblem bottom-right
  local(c,304,282,0,()=>{
   oval(c,0,0,26,25,'#fff5f8cc','#c97c9866',1.1);
   oval(c,0,5,10,8,'#ef8eab');
   for(let [tx,ty] of [[-10,-5],[-4,-10],[4,-10],[10,-5]])oval(c,tx,ty,3.6,4.2,'#ef8eab');
  });
  // Big centerpiece multi-ring metallic camera lens with iridescent cyan-purple-magenta glass
  local(c,216,236,0,()=>{
   shadow(c,14,12,4,'rgba(44,18,34,.5)');
   oval(c,0,0,79,79,radial(c,-22,-26,112,'#fffefc','#d4ccd6','#7e7286','#4b4156','#c9bec9'));clearSh(c);
   oval(c,0,0,69,69,'#262230','#e8dfe8',1.8);
   // Subtle focus ring knurl ticks
   ring(c,0,0,64,32,(x,y,a)=>shape(c,[cos(a)*59,sin(a)*59,cos(a)*68,sin(a)*68],null,'#59526688',2));
   oval(c,0,0,58,58,radial(c,-16,-18,80,'#f4dce6','#9c8ea3','#4b3f57'));
   // Deep cosmic dark glass lens cavity with richer multi-layered prism optics
   oval(c,0,0,51,51,radial(c,-12,-14,58,'#3b2b75','#141236','#04050e'));
   c.save();oval(c,0,0,50,50);c.clip();
   // Iridescent cyan-purple-magenta-gold optical coating arcs
   shape(c,[-38,-6,'C',-24,-42,18,-44,38,-14],null,'#7cf6ffcc',10);
   shape(c,[-34,10,'C',-14,40,24,38,36,8],null,'#ff82d4aa',8.5);
   shape(c,[-42,2,'Q',0,-26,44,4],null,'#bd88ff99',6.5);
   shape(c,[-24,-28,'Q',4,-12,28,-30],null,'#fff2a866',3.2);
   oval(c,0,0,26,26,radial(c,-6,-7,28,'#262458','#09091a'));
   oval(c,0,0,20,20,null,'#7ef6ff55',1.3);
   oval(c,0,0,11,11,radial(c,-3,-3,13,'#a8ffff88','#5b8cff33','#00000000'));
   // Studio catchlight window reflections
   shine(c,-19,-20,18,8.5,.96,-.62);
   shine(c,18,17,8.5,4.2,.78,-.58);
   oval(c,-6,-26,3.4,2.5,'#ffffffff');
   oval(c,24,-10,2.4,2.4,'#c8ffffdd');
   c.restore();
  });
  texture=9;break;
 }
 case 41:{
  // 果冻水母: glowing translucent cyan-lavender-periwinkle jelly bell dome + sleepy eyes + 6 flowing wavy tentacles
  // Soft ambient bioluminescent aura behind bell
  oval(c,216,204,158,148,radial(c,216,196,158,'#7cf7fa52','#9a88ff36','#4050b800'));
  // 6 flowing wavy translucent jelly tentacles hanging beneath (drawn on c so mesh stretches them!)
  const tent=[[146,-46,162,.6],[168,-26,174,-.5],[196,-12,184,.4],[236,12,184,-.4],[264,26,174,.5],[286,46,162,-.6]];
  c.save();c.lineCap='round';c.lineJoin='round';
  for(let [tx,dx,len,ph] of tent){
   let p=[tx,232,'C',tx+dx*.4+sin(ph)*16,232+len*.34,tx+dx*.8-sin(ph)*20,232+len*.68,tx+dx*.55+sin(ph)*10,232+len];
   shape(c,p,null,'#6c5ee055',18);
   shape(c,p,null,lin(c,tx,232,tx+dx*.55,232+len,'#88fff8cc','#a492ffaa','#78d8ff66','#c294ff22'),12);
   shape(c,p,null,'#e8ffffb8',4.2);
   // Tiny glowing bead along each tentacle
   oval(c,tx+dx*.4+sin(ph)*8,232+len*.5,3.5,3.5,'#efffffcc');
  }
  c.restore();
  // Translucent scalloped glowing jellyfish bell dome
  let dome=[102,226,'C',98,128,148,92,216,92,'C',284,92,334,128,330,226,
   'Q',302,248,274,230,'Q',245,252,216,232,'Q',187,252,158,230,'Q',130,248,102,226,'Z'];
  shape(c,dome,radial(c,184,142,175,'#f0fffff0','#8cfaf5e0','#7bb6ffdb','#a478f5d6','#604cb8c8'),'#c8ffffaa',2.2);
  c.save();path(c,dome);c.clip();
  // Crystal-jelly internal iridescent facet shimmers
  shape(c,[138,146,192,118,228,158,176,184,'Z'],'#d6ffff38');
  shape(c,[224,116,288,152,258,202,214,174,'Z'],'#e8b8ff38');
  shape(c,[146,204,202,178,242,226,162,238,'Z'],'#90fff230');
  // Soft inner glowing lower rim
  shape(c,[104,224,'Q',162,244,216,228,'Q',270,244,328,224],null,'#c0fff8cc',8);
  // Shimmering internal stardust dots & tiny 4-point sparkles
  for(let i=0;i<26;i++){
   let sx=range(128,304),sy=range(112,224),sr=range(1.2,3.4);
   oval(c,sx,sy,sr,sr,pick(['#ffffffdd','#a6ffffcc','#f4c8ffbb']));
  }
  for(let [kx,ky,kr] of [[168,142,7],[266,154,6],[208,124,5],[252,196,5.5]]){
   star(c,kx,ky,kr,4,'#ffffffea');
  }
  // Adorable sleepy dark eyes & soft rosy blush cheeks
  c.lineCap='round';
  shape(c,[174,188,'Q',185,198,196,188],null,'#251b4fdd',4.2);
  shape(c,[236,188,'Q',247,198,258,188],null,'#251b4fdd',4.2);
  oval(c,168,204,13,7,'#ff9ed478');
  oval(c,264,204,13,7,'#ff9ed478');
  // Subtle cute tiny smile
  shape(c,[210,196,'Q',216,203,222,196],null,'#2d235e99',2.4);
  // Glossy jelly top-left dome reflection crescent
  shine(c,164,132,46,20,.65,-.45);
  c.restore();
  texture=5;break;
 }
 }
 return texture
}

// Mode, breaking sound, motion sound, yield time (ms), contact radius,
// permanent displacement, spring compliance, lateral flow, guidance.
const recipes=[
 ['egg','shell','yolk',178,56,.25,.36,1,'沿裂缝挤，把流心推开'],
 ['bar','snap','cream',134,44,.43,.38,.34,'把薄巧和奶芯一起向中间推'],
 ['bun','crust','bread',210,67,.43,.95,.12,'按扁面包，松开看它慢慢鼓起来'],
 ['fried','puff','yolk',238,50,.38,.58,1.25,'顺着蛋白推开蛋黄'],
 ['icing','snap','bread',189,42,.47,.66,.24,'压扁面包圈，揉开开心果馅'],
 ['spiral','flake','crumb',170,47,.29,.52,.19,'沿着酥皮的纹路慢慢揉'],
 ['sticks','milk','cream',161,44,.65,.81,.39,'把牛乳棒揉成一团'],
 ['milk','milk','stretch',136,72,.67,1.05,.08,'双指合拢，再慢慢拉出奶丝'],
 ['cake','mochi','stretch',195,62,.84,.99,0,'拉开年糕，看看红豆被带到哪里'],
 ['coconut','milk','cream',157,36,.53,.94,.17,'把椰奶小方推到一起'],
 ['curd','squish','cream',178,50,.65,.91,.62,'把橙粒揉进牛奶里'],
 ['dumplings','mochi','stretch',195,47,.65,1.18,0,'捏住两边，慢慢拉长'],
 ['citrus','citrus','juice',201,48,.41,.72,1.5,'顺着橘瓣挤出果汁'],
 ['apple','bite','juice',170,37,.23,.51,.66,'向外掰开苹果片'],
 ['potato','peel','honey',190,53,.33,.54,.33,'双指慢慢拉出糖丝'],
 ['rice','squish','stretch',174,45,.64,.84,.41,'把芒果揉进糯米里'],
 ['halves','fruit','juice',235,56,.59,.82,1.02,'把两瓣黄桃向中间推'],
 ['nuts','nut','crumb',205,51,.08,.29,0,'剥开下一颗栗子'],
 ['tea','pop','tea',105,23,.29,.67,.68,'找到下一颗珍珠'],
 ['wine','puff','tea',181,34,.34,.69,.74,'把圆子和酒酿揉在一起'],
 ['soup','squish','cream',163,58,.57,.92,.85,'沿袋子推开浓汤'],
 ['root','bite','crumb',160,29,.2,.38,0,'沿着藕孔把藕片掰开'],
 ['paw','mochi','bread',120,42,.04,1.34,0,'松开肉垫，看看它弹回来'],
 ['mint','snap','cream',165,49,.46,.49,.26,'双指向外拉，慢慢松手'],
 ['crab','carapace','honey',322,49,.48,.57,.52,'把蟹黄和蟹膏揉在一起'],
 ['snow','ice','fizz',362,61,.21,.61,1.45,'听，冰壳炸开了'],
 ['palm','flake','crumb',257,47,.16,.46,0,'两边的酥皮，分开捏'],
 ['boba','pop','tea',155,18,.025,.31,.32,'一颗一颗，按到爆开'],
 ['berries','fruit','juice',278,45,.4,.64,1.01,'把蓝莓果酱揉开'],
 ['honey','puff','honey',270,27,.07,.42,.55,'揉出桂花蜜'],
 ['scallop','pearl','juice',315,42,.26,.36,.84,'沿贝壳的纹路揉开'],
 ['peach','fruit','juice',318,57,.56,.89,1.11,'慢慢拉开，再把桃泥揉回来'],
 ['chicken','crust','cream',170,56,.34,.52,.92,'蛋黄酱挤出来了'],
 ['tanghulu','snap','juice',155,46,.32,.46,.95,'两串一起往上捏'],
 ['melon','ice','juice',175,50,.28,.55,1.08,'再捏开冰镇西瓜'],
 ['lotus','flake','crumb',165,48,.18,.42,0,'搓成一桌酥皮'],
 ['ikura','pop','juice',110,20,.14,.40,.82,'换双指，连着爆'],
 ['cornrib','bite','squish',175,46,.42,.62,.64,'排骨也能捏'],
 ['taro','flake','stretch',165,54,.62,.96,.38,'看看芋泥能拉多长'],
 ['ramune','ice','fizz',150,56,.25,.78,1.25,'听，气泡还在响'],
 ['camera','snap','crumb',165,48,.16,.38,0,'再捏两只猫耳'],
 ['jelly','mochi','stretch',135,60,.12,1.25,0,'你最想捏哪一个？']
].map(([mode,hit,rub,delay,radius,memory,flex,flow,tip])=>({mode,hit,rub,delay,radius,memory,flex,flow,tip}));
let zones=null;
function zone(x,y,r,rY=r){
 if(zones)zones.push({x,y,r,rY,burst:false})
}
function locateRegions(id){
 if(id===3)zone(213,211,66,55);
 if(id===17)for(let p of [[216,141],[144,280],[288,280]])zone(p[0],p[1],61,63);
 if(id===16)for(let x of [140,292])zone(x,217,79,113);
 if(id===30)zone(216,242,46,44);
 if(id===24)zone(216,214,91,81);
 if(id===1)for(let i of [-61,61])for(let j of [-84,0,84])zone(216+i-.069*j,218+j+.069*i,56,38);
 if(id===9)for(let i of [-93,0,93])for(let j of [-91,0,91])zone(216+i,218+j,44,44);
 if(id===6)for(let i of [-93,0,93])zone(216+i,218,45,133);
 if(id===22){for(let i=0;i<4;i++)zone(98+i*78,i===0||i===3?156:114,32,46);zone(216,272,94,66)}
 if(id===12)ring(null,216,216,76,11,(x,y)=>zone(x,y,42,45));
 if(id===33)for(let [x,y] of tanghuluBerries)zone(x,y,44,42);
 if(id===34)for(let [x,y,r,rY] of melonIceCubes){zone(x,y,r,rY);if(zones&&zones.length)zones[zones.length-1].kind='ice'}
 if(id===35){ring(null,216,218,108,10,(x,y)=>zone(x,y,36,36));zone(216,218,40,40)}
 if(id===36)for(let [x,y] of ikuraPearls)zone(x,y,18);
 if(id===37)for(let [x,y,r,rY] of cornribZones)zone(x,y,r,rY);
 if(id===40)for(let cz of cameraZones){zone(cz.x,cz.y,cz.r,cz.rY);if(zones&&zones.length)zones[zones.length-1].kind=cz.kind}
}
function snowflake(c){
 c.save();c.lineJoin=c.lineCap='round';
 ring(c,216,216,153,6,(x,y,a)=>local(c,216,216,a,()=>{
 let p=[0,0,0,-146,'M',-30,-121,0,-89,30,-121,'M',-45,-93,0,-55,45,-93];
 shadow(c,8,10,5);shape(c,p,null,'#386e8b',29);clearSh(c);
 for(let [w,col] of [[27,'#cae8fa'],[23,'#88c5de'],[14,'#d9f6ff'],[10,'#9bcdda'],[3,'#fff']])shape(c,p,null,col,w);
 for(let i=0;i<160;i++)chip(c,range(-11,11),range(-154,-6),range(1,3),pick(['#fcffff','#75a6be','#c4edff']))
 }));
 ball(c,216,216,38,38,['#f4feff','#9df0ff','#3791b4'],1);
 for(let j=0;j<41;j++){let a=TAU*rand(),r=range(122,163);oval(c,216+cos(a)*r,216+sin(a)*r,4,4,'#94d9ea66','#edffff',1.3)}
 c.restore()
}
// Fixed cross sections are exposed by wear. The moving filling is a separate layer.
function interior(id){
 let a=layer(1),c=a.c;
 let palettes={
 3:['#fff4d5','#ffe6ad','#d9902c'],16:['#ffc849','#ffaf37','#c3750f'],
 18:['#d18a5a','#b3704a','#743d23'],19:['#fff2ca','#ffcd73','#dc943e'],
 27:['#ebc693','#cb8b51','#70432c'],28:['#b174af','#894194','#472753'],
 29:['#fff7d9','#ffd176','#c8874d'],
 0:['#fffef2','#fff8e7','#e7d9bd','#847964'],1:['#fffdf1','#fff4dd','#c7afa4'],2:['#fff1ad','#ffdc89','#b2752a'],
 4:['#edf2ac','#b6c761','#866332'],5:['#fff9dd','#ffe0a3','#bd7532'],12:['#fff4ac','#ffc54d','#c5660b'],
 13:['#fffdea','#f3e5ae','#c0cb6e'],14:['#ffe184','#f6a332','#984318'],21:['#ffdda1','#e59a4e','#ae3914'],
 23:['#b5f2d8','#79d2ba','#346f60'],24:['#ffe5a2','#ed9041','#a63212'],26:['#fffada','#f5d394','#99652e'],
 30:['#fff5ef','#e79aba','#985279'],31:['#fff2d5','#ffadb0','#d66066'],
 32:['#fffdf0','#ffe8a3','#e0aa3a','#9e6a1d'],
 33:['#ffd9d4','#ea4350','#9e1522'],
 34:['#ffb8bd','#f0404c','#961420'],
 35:['#fff2f5','#e4b5c6','#b8758f'],
 36:['#fff0d4','#ff9d3b','#d64e12'],
 37:['#fff0a8','#ebb436','#a14a16'],
 38:['#f3e6ff','#c59ce8','#7845b5'],
 39:['#f0fdff','#a5ecff','#4bbce6'],
 40:['#43266b','#221540','#100b26'],
 41:['#ecffff','#7af3f7','#9a88ff','#462d8f']
 };
 let pal=palettes[id]||['#fff4db','#f1d6ad','#9f744a'];
 c.fillStyle=radial(c,183,154,228,...pal);c.fillRect(0,0,S,S);
 if(id===17)for(let z of zones)ball(c,z.x,z.y,64,67,['#fff1b8','#efd181','#da9c39','#85511c']);
 if([2,5,14,26,35].includes(id)){
 for(let i=0;i<7200;i++){
 let x=range(48,380),y=range(63,375),r=range(.4,2.1);
 let cols=id===35?['#fff5f8a6','#b9738c48','#f2ccd980','#7d425a30']:['#8d480647','#fffadc91','#6e410828','#fffdc34d'];
 oval(c,x,y,r*(id===14?5:1.4),r,pick(cols),null,0,-.62)
 }}
 if(id===32){
  for(let i=0;i<5;i++)shape(c,[74,124+i*48,'Q',216,154+i*42,356,118+i*52],null,i%2?'#fffef288':'#d99c2838',16);
  dust(c,216,216,155,220,['#fff5cc','#d48e24','#a65812'],2.1);
 }
 if(id===33)for(let [x,y] of tanghuluBerries){
  oval(c,x,y,48,45,radial(c,x-12,y-14,54,'#ffd6cf','#e64250','#8c101d'));
  dust(c,x,y,32,26,['#fff0ca','#8a0e1a','#ff9a9a'],1.8);
 }
 if(id===34){
  for(let i=0;i<90;i++)oval(c,range(96,336),range(118,320),range(2,7),range(1,3),pick(['#d9f8ff55','#ffffff4a','#9e101c44']),null,0,range(0,TAU));
  dust(c,216,246,120,110,['#e6fbff','#ffd4d8','#76121b'],2.6);
 }
 if(id===36){
  for(let i=0;i<320;i++)oval(c,range(94,338),range(102,326),6.4,3.4,pick(['#fffefa','#f4ede0']),null,0,range(0,TAU));
  c.fillStyle=radial(c,216,214,132,'#ff8a2488','#f0561255','#ffbb5c22');c.fillRect(0,0,S,S);
  dust(c,216,214,108,85,['#ffd080','#e04a0b'],3.8);
 }
 if(id===37){
  for(let i=0;i<5;i++)shape(c,[88,136+i*44,'Q',216,162+i*36,348,128+i*48],null,i%2?'#ffe68055':'#8c300855',14);
  dust(c,216,216,148,160,['#ffde5c','#7a2c0c','#fff5ca'],2.8);
 }
 if(id===38){
  for(let i=0;i<8;i++)shape(c,[74,108+i*34,'Q',216,146+i*28,358,104+i*36],null,i%2?'#fff6ff66':'#5e309455',12);
  dust(c,216,216,148,120,['#fffaff','#9662cc','#5a2e8c'],3.2);
 }
 if(id===39){
  for(let i=0;i<110;i++){let bx=range(58,374),by=range(64,368),br=range(1.6,7.2);oval(c,bx,by,br,br,'#ffffff4a','#ffffffaa',.8)}
 }
 if(id===40){
  oval(c,152,164,120,120,radial(c,152,164,120,'#ff88d488','#c86eff44','#40206800'));
  oval(c,274,252,126,126,radial(c,274,252,126,'#7af7ff88','#8f86ff44','#20154200'));
  dust(c,216,216,158,190,['#7af6ff','#ff9ed8','#e3c4ff','#fff8bd'],3.6);
  for(let i=0;i<28;i++)star(c,range(88,344),range(96,336),range(5,16),4,pick(['#ffffffea','#a8ffffdd','#ffc4eadd','#e0bdffdd']));
 }
 if(id===41){
  oval(c,216,204,148,148,radial(c,216,204,148,'#f2ffffdd','#7ef7f588','#a888ff55','#40288000'));
  for(let i=0;i<60;i++)oval(c,range(108,324),range(102,334),range(2,8),range(2,8),pick(['#e8ffff88','#a4ffff66','#d4a8ff77']));
  for(let i=0;i<14;i++)star(c,range(116,316),range(112,306),range(4,12),4,'#ffffffdd');
 }
 if(id===28)for(let z of zones){
 oval(c,z.x,z.y,56,53,radial(c,z.x-15,z.y-18,63,'#df9bda','#8b459e','#44265d'));
 dust(c,z.x,z.y,45,46,['#4c2458','#d281d9'],1.7)
 }
 if(id===24)dust(c,216,212,95,365,['#e3480c','#ff954b','#ffdb82'],4);
 if(id===1||id===23)dust(c,216,216,165,320,['#956851','#694738'],1.6);
 roughen(a,[33,34,36,39,40,41].includes(id)?8:id===0?17:24,.75);
 let d=c.getImageData(0,0,S,S).data;if(a.el.dispose)a.el.dispose();return d
}

// Liquid is stored as finite parcels. Only a newly opened pocket releases more.
// A smooth surface is reconstructed from the parcels after the contact solve.
const N=216,NN=N*N,field=()=>new Float32Array(NN);
const stain=field(),depth=field(),mixing=field(),foam=field(),gloss=field();
let drops=[],pockets=[],activeUntil=0,edgeLoad=[0,0,0,0];
const bounds=Array.from({length:4},()=>new Float32Array(S));
function seal(){
 for(let k=0;k<4;k++){
 let side=bounds[k];
 for(let j=0;j<S;j++){
 let t=clamp([(j-23)/386,(j-19)/377,(401-j)/367,(410-j)/381][k]);
 let [x,y]=edge(k,t);side[j]=(k%2?x:y)+[21,-12,-12,12][k]
 }}
}
seal();
// Each welded seam yields locally, then relaxes after the load is removed.
const walls=Array.from({length:4},()=>({center:216,stretch:0,speed:0,load:0,target:216}));
function pressWall(k,pos,force){
 let w=walls[k];
 if(force>w.load){w.target=clamp(pos,67,367);w.load=force}
}
function updateWalls(ms){
 let dt=clamp(ms/16.67,.2,2);
 if(typeof isBagged==='function'&&!isBagged()){
  for(let k=0;k<4;k++){
   let w=walls[k];
   w.center+=(216-w.center)*min(1,dt*.22);
   w.speed*=0.6**dt;
   w.stretch*=.72**dt;
   w.load=0
  }
  return
 }
 for(let p of fingers.values()){
 for(let k=0;k<4;k++){
 let coord=k%2?p.y:p.x;
 let gap=(k%2?p.x:p.y)-bounds[k][limitX(coord)];
 if(k===1||k===2)gap=-gap;
 pressWall(k,coord,clamp(1-gap/85)*p.depth)
 }}
 for(let k=0;k<4;k++){
 let w=walls[k];
 w.center+=(w.target-w.center)*min(1,dt*.31);
 w.speed+=(w.load-w.stretch)*.14*dt;w.speed*=.69**dt;
 w.stretch=clamp(w.stretch+w.speed*dt,-.14,1.06);
 w.load=0
 }
}
function limitX(x){return clamp(floor(x),0,431)}
function confine(a,pad,dt){
 if(typeof isBagged==='function'&&!isBagged()){
  let lo=18+pad,hi=414-pad;
  if(a.x<lo){a.x=lo;if(a.vx<0)a.vx*=-.18}
  else if(a.x>hi){a.x=hi;if(a.vx>0)a.vx*=-.18}
  if(a.y<lo){a.y=lo;if(a.vy<0)a.vy*=-.18}
  else if(a.y>hi){a.y=hi;if(a.vy>0)a.vy*=-.18}
  return
 }
 for(let k=0;k<4;k++){
 let axis=k%2?'x':'y',v=k%2?'vx':'vy',other=k%2?'vy':'vx';
 let s=k===1||k===2?-1:1;
 let u=limitX(k%2?a.y:a.x),bar=bounds[k][u]+pad*s;
 if((a[axis]-bar)*s>=0)continue;
 let impulse=min(32,abs(a[v]));
 let d=clamp((bar-a[axis])*s,0,20);
 a[axis]=bar;
 if(impulse>.42||d>1.5)pressWall(k,u,clamp(impulse*.23+d*.13));
 if(a[v]*s<0)a[v]*=-.13;
 a[other]+=clamp((impulse+d)*.29,0,4)*(u>216?1:-1)*dt;
 edgeLoad[k]=min(1,edgeLoad[k]+(.024*max(0,impulse-.68)+.037*max(0,d-.9))*dt)
 }
}
function releasePocket(x,y,mass,radius,dir,spread,now,delay=0){
 if(!recipe.flow||!mass)return;
 pockets.push({x,y,count:mass,i:0,r:radius,dir,spread,time:now+delay,period:clamp(310/mass,6,64)});
 activeUntil=max(activeUntil,now+delay+1650)
}
function parcel(x,y,r,dir,speed){
 if(drops.length>=148)return;
 let p={x,y,r,vx:cos(dir)*speed,vy:sin(dir)*speed,m:range(.1,1),age:0};
 confine(p,r*.55,0);drops.push(p)
}
function drawSurface(step){
 depth.fill(0);mixing.fill(0);
 let visc=(typeof diyState!=='undefined'&&diyState.viscosity!==undefined)?diyState.viscosity:1;
 let dome=visc===0?.93:visc===2?1.12:1.04;
 for(let p of drops){
 let size=p.r*(.56+.44*clamp(p.age/135)),rx=size*.68*dome;
 let ry=rx*(index===0?.79:(mode==='chicken'||mode==='tanghulu'||mode==='melon'||mode==='ramune'||mode==='cornrib'||mode==='taro'||mode==='jelly')?.95:.91);
 let cx=p.x*.5,cy=p.y*.5,fromX=max(1,floor(cx-rx)),toX=min(N-2,Math.ceil(cx+rx)),fromY=max(1,floor(cy-ry)),toY=min(N-2,Math.ceil(cy+ry));
 for(let j=fromY;j<=toY;j++){
 let w=1-((j-cy)/ry)**2;
 for(let i=fromX,k=j*N+i;i<=toX;i++,k++){
 let v=w-((i-cx)/rx)**2+foam[k]*.33+gloss[k]*.082;if(v<=0)continue;
 let h=v*v*.82;depth[k]+=h;mixing[k]+=h*p.m
 }}
 }
}
function moveFluid(now,ms){
 let step=clamp(ms/16.67,.25,2.1);
 for(let k=0;k<4;k++)edgeLoad[k]*=Math.pow(.85,step);
 for(let e of pockets){
 while(e.i<e.count&&now>=e.time){
 let dir=e.dir+range(-1,1)*e.spread;
 let speed=range(.42,1.95)*(1+.23*recipe.flow);
 if(e.i%5===1)speed*=1.54;
 let r=e.r*range(.73,1.19);
 if(e.r<=14&&mode==='egg'){
 speed*=.19;
 expose(e.x,e.y,e.r*.65,e.r*1.15,0,1)
 }
 parcel(e.x+range(-4,4),e.y+range(-4,4),r,dir,speed);
 e.i++;e.time+=e.period
 }}
 pockets=pockets.filter(p=>p.i<p.count);
 if(!drops.length)return;
 let flow=recipe.flow;
 let unbagged=typeof isBagged==='function'&&!isBagged();
 let visc=(typeof diyState!=='undefined'&&diyState.viscosity!==undefined)?diyState.viscosity:1;
 let frBase=visc===0?(unbagged?.72:.765):visc===2?(unbagged?.55:.62):(unbagged?.62:.69);
 let gravMul=visc===0?1.25:visc===2?.52:.88;
 let coh=visc===0?.075:visc===2?.34:.23;
 let memMul=visc===0?.82:visc===2?1.36:1.18;
 let rangeSqMul=visc===0?4.6:visc===2?6.4:5.5;
 for(let a of drops){
 a.age+=ms;
 let friction=Math.pow(frBase+.09*flow,step);
 a.vx*=friction;a.vy*=friction;
 a.vy+=(unbagged?.075:.137)*flow*gravMul*step*clamp(1-a.age/1150);
 for(let p of fingers.values()){
 let x=a.x-p.x,y=a.y-p.y,d=sqrt(x*x+y*y)+.04,q=clamp(1-d/93);
 let eff=q*q*(.35+flow*.58)/step;
 a.vx+=p.speedX*eff*(visc===2?.62:.54);a.vy+=p.speedY*eff*(visc===2?.62:.54);
 let press=clamp(1-d/41)*.38*p.depth*step*clamp(1-(now-(p.opened||p.born))/480);
 a.vx+=press*x/d;a.vy+=press*y/d
 }
 }
 for(let i=0;i<drops.length;i++){
 let a=drops[i];
 for(let j=i+1;j<drops.length;j++){
 let b=drops[j],x=a.x-b.x,y=a.y-b.y,r=(a.r+b.r)*.491;
 let sq=x*x+y*y;if(sq>r*r*rangeSqMul)continue;
 let d=sqrt(sq)+.05,q=clamp((r-d)/r,-.28,.89);
 let f=q*(q>0?.48:coh)*step/d,dx=x*f,dy=y*f;
 a.vx+=dx;a.vy+=dy;b.vx-=dx;b.vy-=dy;
 }}
 for(let a of drops){
 let s=min(1,12/(.01+sqrt(a.vx*a.vx+a.vy*a.vy)));
 a.x+=a.vx*s*step;a.y+=a.vy*s*step;
 confine(a,2+a.r*.48,step)
 }
 drawSurface(step);
 // A thin coating sticks to the food, bridging separated streams.
 let memory=(({egg:.38,peach:.41,berries:.39,potato:.3,chicken:.42,tanghulu:.36,melon:.38,ikura:.34,cornrib:.35,taro:.44,ramune:.28,jelly:.32})[mode]||.17)*memMul;
 for(let j=20;j<N-18;j++)for(let k=j*N+16;k<(j+1)*N-16;k++){
 let prev=stain[k],z=depth[k];
 if(z===0&&prev===0)continue;
 let keep=max(prev*(1-.00045*step),min(memory,z*.42));
 stain[k]=keep;depth[k]=z+keep;mixing[k]+=.35*keep
 }
}
function resetLiquid(){
 for(let w of walls){w.stretch=w.speed=w.load=0;w.target=w.center=216}
 drops=[];pockets=[];activeUntil=0;depth.fill(0);stain.fill(0);mixing.fill(0);edgeLoad.fill(0);
 for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k++){
 foam[k]=noise(x*.09,y*.08)*.105+noise(x*.35,y*.41)*.032;
 gloss[k]=noise(x*.049,y*.065)
 }
}

// Six tactile toppings and interactive 2.5D translucent glass shaker jar (盐罐).
const TOPPING_TYPES = [
 {id:'sesame',name:'黑白芝麻',color:'#2a211b',accent:'#f4e3be'},
 {id:'popboba',name:'爆汁爆珠',color:'#ff7a29',accent:'#ffe29a'},
 {id:'tapioca',name:'黑糖珍珠',color:'#381e12',accent:'#9b5e34'},
 {id:'crumble',name:'脆粉块',color:'#d98b2b',accent:'#fff0bd'},
 {id:'glitter',name:'星闪亮片',color:'#a88bff',accent:'#7ef5ff'},
 {id:'seasalt',name:'海盐碎冰',color:'#8ddff7',accent:'#ffffff'}
];

let activeTopping = null;
let toppingItems = [];
let toppingSplatters = [];
let shakerState = {
 x: 326, y: 92, tx: 326, ty: 92,
 active: false, tilt: 0, shakePhase: 0,
 lastEmit: 0, burstUntil: 0, burstType: null
};

let _topSeed = 0;
let _topLastShake = 0, _topLastClink = 0, _topLastPop = 0, _topLastCrumble = 0;

const _popbobaPalette = [
 ['#ff7a29', '#ffe29a'],
 ['#ffb020', '#fff2ae'],
 ['#ff5e8c', '#ffd6e4'],
 ['#f2d9c8', '#ffffff']
];

function _topMeta(id) {
 for (let i = 0; i < TOPPING_TYPES.length; i++) {
  if (TOPPING_TYPES[i].id === id) return TOPPING_TYPES[i];
 }
 return TOPPING_TYPES[0];
}

function _topWake() {
 if (typeof wake === 'function') wake();
}

function _topSfx(name, vol) {
 if (typeof sfx === 'function') {
  try { sfx(name, vol); } catch (_) {}
 }
}

function _topBuzz(str) {
 if (typeof buzz === 'function') {
  try { buzz(str); } catch (_) {}
 }
}

function _topShakeSound(typeId, now) {
 if (now - _topLastShake < 160) return;
 _topLastShake = now;
 if (typeof synthShake === 'function') {
  try { synthShake(typeId); } catch (_) {}
 }
}

function _topClinkSound(now) {
 if (now - _topLastClink < 135) return;
 _topLastClink = now;
 if (typeof synthClink === 'function') {
  try { synthClink(0.28); } catch (_) {}
 }
}

function _topPopSound(now) {
 if (now - _topLastPop < 68) return;
 _topLastPop = now;
 if (typeof synthPopTone === 'function') {
  try { synthPopTone(range(0.88, 1.24)); } catch (_) {}
 }
 _topSfx('pop', 0.42);
 _topBuzz(0.34);
}

function _topCrumbleSound(now) {
 if (now - _topLastCrumble < 78) return;
 _topLastCrumble = now;
 if (typeof synthCrumbleChunk === 'function') {
  try { synthCrumbleChunk(); } catch (_) {}
 }
 _topSfx('snap', 0.38);
 _topBuzz(0.3);
}

function _shakerNozzle(x, y, tilt) {
 return {
  x: x + 34 * sin(tilt),
  y: y - 34 * cos(tilt)
 };
}

function _pushTopping(item) {
 if (toppingItems.length >= 150) {
  let dropIdx = 0;
  for (let i = 0; i < toppingItems.length; i++) {
   if (!toppingItems[i].intact && toppingItems[i].z <= 0.1) { dropIdx = i; break; }
  }
  toppingItems.splice(dropIdx, 1);
 }
 toppingItems.push(item);
}

function _pushSplatter(sp) {
 if (toppingSplatters.length >= 48) toppingSplatters.shift();
 toppingSplatters.push(sp);
}

function _makePoly(sides, r, ySquash) {
 const poly = [];
 for (let i = 0; i < sides; i++) {
  const a = TAU * i / sides + range(-0.24, 0.24);
  const rr = r * range(0.68, 1.18);
  poly.push(rr * cos(a), rr * sin(a) * ySquash);
 }
 return poly;
}

function _makeTopping(typeId, x, y, z, vx, vy, vz, scale = 1, intact = true) {
 const meta = _topMeta(typeId);
 let r = 5, color = meta.color, accent = meta.accent, hue = range(0, 360), poly = null;
 let vrot = range(-0.14, 0.14);

 if (typeId === 'sesame') {
  const dark = (_topSeed++ % 2 === 0);
  color = dark ? '#261e19' : '#f3e0b8';
  accent = dark ? '#7e6e60' : '#fffaf0';
  r = range(3.3, 4.5) * scale;
  vrot = range(-0.18, 0.18);
 } else if (typeId === 'popboba') {
  const pair = pick(_popbobaPalette);
  color = pair[0];
  accent = pair[1];
  r = range(6.6, 9.0) * scale;
  vrot = range(-0.04, 0.04);
 } else if (typeId === 'tapioca') {
  color = pick(['#341a0f', '#432212', '#2b140b']);
  accent = '#a66838';
  r = range(7.0, 9.4) * scale;
  vrot = range(-0.03, 0.03);
 } else if (typeId === 'crumble') {
  color = pick(['#d98b2b', '#e7a43a', '#c4721a', '#f0be5e']);
  accent = '#fff0bd';
  r = range(6.0, 9.6) * scale;
  poly = _makePoly(5 + floor(rand() * 2), r, 0.86);
  vrot = range(-0.16, 0.16);
 } else if (typeId === 'glitter') {
  color = '#a88bff';
  accent = '#7ef5ff';
  r = range(4.8, 7.6) * scale;
  poly = rand() < 0.62 ? null : _makePoly(6, r, 0.96);
  vrot = range(-0.1, 0.1);
 } else if (typeId === 'seasalt') {
  color = pick(['#8ddff7', '#bceeff', '#eefcff', '#d4f5ff']);
  accent = '#ffffff';
  r = range(4.3, 6.9) * scale;
  poly = _makePoly(4 + floor(rand() * 2), r, 0.82);
  vrot = range(-0.15, 0.15);
 }

 return {
  type: typeId,
  x, y, z,
  vx, vy, vz,
  r,
  rot: rand() * TAU,
  vrot,
  sx: 1, sy: 1, vsx: 0, vsy: 0,
  color, accent, hue,
  age: 0,
  intact,
  poly,
  phase: rand() * TAU
 };
}

function setActiveTopping(id) {
 activeTopping = id || null;
 shakerState.active = false;
 shakerState.burstUntil = 0;
 if (id) {
  shakerState.tx = 320;
  shakerState.ty = 96;
 }
 _topWake();
}

function clearToppings() {
 toppingItems = [];
 toppingSplatters = [];
 shakerState.burstUntil = 0;
 _topWake();
}

function moveShaker(x, y, pouring) {
 shakerState.tx = clamp(x, 60, 380);
 shakerState.ty = clamp(y, 58, 360);
 shakerState.active = !!pouring;
 _topWake();
}

function sprinkleBurst(typeId, cx = 216, cy = 205, count = 14) {
 const now = Date.now();
 const type = typeId || activeTopping || 'sesame';
 shakerState.tx = clamp(cx + 68, 60, 380);
 shakerState.ty = clamp(cy - 86, 58, 360);
 shakerState.burstType = type;
 shakerState.burstUntil = now + 560;
 const n = _shakerNozzle(shakerState.tx, shakerState.ty, -2.18);
 const airy = type === 'glitter' || type === 'sesame';
 const spread = type === 'glitter' ? 68 : type === 'sesame' ? 58 : 48;
 for (let i = 0; i < count; i++) {
  const tx = clamp(cx + range(-spread, spread), 64, 368);
  const ty = clamp(cy + range(-spread * 0.85, spread * 0.85), 72, 356);
  const flight = airy ? range(20, 32) : range(13, 21);
  const sx = n.x + range(-7, 7);
  const sy = n.y + range(-6, 6);
  const vx = (tx - sx) / flight + range(-0.4, 0.4);
  const vy = (ty - sy) / flight + range(-0.35, 0.35);
  const z = range(28, 46);
  const vz = airy ? range(-0.6, 0.35) : range(-1.1, 0.45);
  _pushTopping(_makeTopping(type, sx, sy, z, vx, vy, vz, 1, true));
 }
 _topShakeSound(type, now);
 _topBuzz(0.25);
 _topWake();
}

function hasActiveToppings() {
 if (activeTopping || shakerState.burstUntil > Date.now()) return true;
 for (let i = 0; i < toppingItems.length; i++) {
  const a = toppingItems[i];
  if (a.z > 0.2 || abs(a.vx) + abs(a.vy) > 0.08 || abs(a.vsx) + abs(a.vsy) > 0.03) return true;
  if (abs(1 - a.sx) + abs(1 - a.sy) > 0.03) return true;
 }
 return false;
}

function _confineTopping(a, bagged) {
 const pad = max(3, a.r * 0.72);
 if (!bagged) {
  const lo = 24 + pad, hi = 408 - pad;
  if (a.x < lo) { a.x = lo; if (a.vx < 0) a.vx *= -0.22; }
  else if (a.x > hi) { a.x = hi; if (a.vx > 0) a.vx *= -0.22; }
  if (a.y < lo) { a.y = lo; if (a.vy < 0) a.vy *= -0.22; }
  else if (a.y > hi) { a.y = hi; if (a.vy > 0) a.vy *= -0.22; }
  return;
 }
 if (typeof bounds === 'undefined' || typeof limitX !== 'function') return;
 const top = bounds[0][limitX(a.x)] + pad;
 const right = bounds[1][limitX(a.y)] - pad;
 const bottom = bounds[2][limitX(a.x)] - pad;
 const left = bounds[3][limitX(a.y)] + pad;
 if (a.y < top) { a.y = top; if (a.vy < 0) a.vy *= -0.2; }
 else if (a.y > bottom) { a.y = bottom; if (a.vy > 0) a.vy *= -0.2; }
 if (a.x < left) { a.x = left; if (a.vx < 0) a.vx *= -0.2; }
 else if (a.x > right) { a.x = right; if (a.vx > 0) a.vx *= -0.2; }
}

function updateToppings(now, dt, bagged, pts, sampleSlimeVel) {
 const h = clamp(dt / 16.67, 0.2, 2.2);
 const ease = min(1, 0.18 * h);
 shakerState.x += (shakerState.tx - shakerState.x) * ease;
 shakerState.y += (shakerState.ty - shakerState.y) * ease;

 const pouring = !!(shakerState.active || now < shakerState.burstUntil);
 const targetTilt = pouring ? -2.18 : 0.12;
 shakerState.tilt += (targetTilt - shakerState.tilt) * min(1, 0.22 * h);
 if (pouring) shakerState.shakePhase += dt * 0.045;
 else shakerState.shakePhase *= 0.86 ** h;

 // Live continuous pouring from the tilted cap nozzle.
 if (shakerState.active && activeTopping) {
  const gaps = { sesame: 70, glitter: 82, seasalt: 84, crumble: 112, popboba: 122, tapioca: 132 };
  const counts = { sesame: 2, glitter: 2, seasalt: 2, crumble: 1, popboba: 1, tapioca: 1 };
  const gap = gaps[activeTopping] || 90;
  if (now - shakerState.lastEmit >= gap) {
   shakerState.lastEmit = now;
   const n = _shakerNozzle(shakerState.x, shakerState.y, shakerState.tilt);
   const dirX = sin(shakerState.tilt);
   const dirY = -cos(shakerState.tilt);
   const cnt = counts[activeTopping] || 1;
   for (let i = 0; i < cnt; i++) {
    const spd = range(1.1, 2.7);
    const vx = dirX * spd + range(-0.95, 0.95);
    const vy = dirY * spd + range(-0.85, 0.85) + 0.5;
    const z = range(26, 42);
    const vz = activeTopping === 'glitter' ? range(-0.2, 0.45) : range(0.1, 1.15);
    _pushTopping(_makeTopping(activeTopping, n.x + range(-6, 6), n.y + range(-5, 5), z, vx, vy, vz, 1, true));
   }
   _topShakeSound(activeTopping, now);
  }
 }

 if (!toppingItems.length && !toppingSplatters.length) return;

 for (let i = 0; i < toppingSplatters.length; i++) {
  toppingSplatters[i].age += dt;
 }

 const fingersArr = Array.isArray(pts)
  ? pts
  : (pts && typeof pts.values === 'function' ? [...pts.values()] : []);

 const spawned = [];

 for (let i = 0; i < toppingItems.length; i++) {
  const a = toppingItems[i];
  a.age += dt;

  if (a.z > 0) {
   let grav = 0.14, drag = 0.96;
   if (a.type === 'sesame') {
    grav = 0.068; drag = 0.94;
    a.vx += sin(a.age * 0.015 + a.phase) * 0.095 * h;
   } else if (a.type === 'glitter') {
    grav = 0.036; drag = 0.915;
    a.vx += sin(a.age * 0.0088 + a.phase) * 0.165 * h;
    a.vy += cos(a.age * 0.0072 + a.phase) * 0.045 * h;
   } else if (a.type === 'popboba') {
    grav = 0.148; drag = 0.972;
   } else if (a.type === 'tapioca') {
    grav = 0.188; drag = 0.976;
   } else if (a.type === 'crumble') {
    grav = 0.158; drag = 0.96;
   } else if (a.type === 'seasalt') {
    grav = 0.145; drag = 0.966;
   }

   const df = drag ** h;
   a.vx *= df;
   a.vy *= df;
   a.vz += grav * h;
   a.x += a.vx * h;
   a.y += a.vy * h;
   a.z -= a.vz * h;
   a.rot += a.vrot * h;

   if (a.z <= 0) {
    a.z = 0;
    if (a.type === 'popboba') {
     if (a.vz > 2.2) {
      a.z = 0.4;
      a.vz = -a.vz * 0.34;
      a.sx = 1.28; a.sy = 0.72;
      a.vx *= 0.68; a.vy *= 0.68;
     } else {
      a.vz = 0;
      a.sx = 1.2; a.sy = 0.82;
      a.vx *= 0.42; a.vy *= 0.42;
     }
    } else if (a.type === 'tapioca') {
     a.vz = 0;
     a.sx = 1.26; a.sy = 0.74;
     a.vx *= 0.38; a.vy *= 0.38;
     a.vrot *= 0.25;
    } else if (a.type === 'crumble') {
     if (a.vz > 3.1) {
      a.z = 0.3;
      a.vz = -a.vz * 0.16;
      a.vx *= 0.56; a.vy *= 0.56;
     } else {
      a.vz = 0;
      a.vx *= 0.34; a.vy *= 0.34;
      a.vrot *= 0.22;
     }
    } else if (a.type === 'seasalt') {
     a.vz = 0;
     a.vx *= 0.36; a.vy *= 0.36;
     a.vrot *= 0.28;
     _topClinkSound(now);
    } else {
     // sesame & glitter settle softly and adhere directly to slime.
     a.vz = 0;
     a.vx *= 0.32; a.vy *= 0.32;
     a.vrot *= 0.2;
    }
   }
   _confineTopping(a, bagged);
   continue;
  }

  // Landed toppings ride & swirl smoothly along underlying slime flow.
  if (typeof sampleSlimeVel === 'function') {
   const sv = sampleSlimeVel(a.x, a.y);
   if (sv) {
    const couple = (a.type === 'sesame' || a.type === 'glitter') ? 0.42
     : (a.type === 'crumble' || a.type === 'seasalt') ? 0.34 : 0.30;
    a.vx += (sv.vx - a.vx) * couple * h;
    a.vy += (sv.vy - a.vy) * couple * h;
    a.vrot += (sv.vx * 0.015 - sv.vy * 0.012) * h;
   }
  }

  const damp = (a.type === 'sesame' || a.type === 'glitter') ? 0.84 : 0.80;
  a.vx *= damp ** h;
  a.vy *= damp ** h;

  // Kneading / popping / shattering under active fingers.
  for (let fi = 0; fi < fingersArr.length; fi++) {
   const p = fingersArr[fi];
   const dx = a.x - p.x;
   const dy = a.y - p.y;
   const d = hypot(dx, dy) + 0.01;
   if (d > 68) continue;
   const fvx = p.speedX || 0;
   const fvy = p.speedY || 0;
   const fsp = hypot(fvx, fvy);
   const q = clamp(1 - d / 68);
   const dragMul = (a.type === 'sesame' || a.type === 'glitter') ? 0.42 : 0.32;
   a.vx += fvx * q * q * dragMul;
   a.vy += fvy * q * q * dragMul;
   if (d < 34) {
    const push = (1 - d / 34) * (p.depth || 0.4) * 0.55 * h;
    a.vx += (dx / d) * push;
    a.vy += (dy / d) * push;
   }
   a.vrot += (dx * fvy - dy * fvx) * 0.00018 * q;

   if (a.type === 'popboba' && a.intact && d < a.r + 18 && ((p.depth || 0) > 0.34 || fsp > 2.2)) {
    a._dead = true;
    _pushSplatter({
     kind: 'juice',
     x: a.x, y: a.y,
     r: a.r * range(2.15, 2.85),
     rot: rand() * TAU,
     color: a.color,
     accent: a.accent,
     age: 0
    });
    const drops = 3 + floor(rand() * 2);
    for (let k = 0; k < drops; k++) {
     const ang = rand() * TAU;
     const sp = range(1.6, 3.8);
     const dItem = _makeTopping('popboba', a.x + cos(ang) * 4, a.y + sin(ang) * 4, range(2, 5), cos(ang) * sp, sin(ang) * sp, -range(0.4, 1.3), range(0.28, 0.44), false);
     dItem.color = a.color;
     dItem.accent = a.accent;
     spawned.push(dItem);
    }
    _topPopSound(now);
    break;
   }

   if (a.type === 'tapioca' && d < a.r + 22 && ((p.depth || 0) > 0.24 || fsp > 1.2)) {
    // Chewy caramel pearl flattens & streaks glaze — never pops!
    a.sx = max(a.sx, 1.34);
    a.sy = min(a.sy, 0.68);
    if (fsp > 0.8 && rand() < 0.095) {
     _pushSplatter({
      kind: 'caramel',
      x: a.x, y: a.y,
      r: a.r * range(1.25, 1.7),
      rot: Math.atan2(fvy, fvx),
      color: '#4b2410',
      accent: '#b46f38',
      age: 0
     });
    }
   }

   if (a.type === 'crumble' && a.intact && d < a.r + 18 && ((p.depth || 0) > 0.36 || fsp > 2.4)) {
    a._dead = true;
    const crumbs = 3 + floor(rand() * 2);
    for (let k = 0; k < crumbs; k++) {
     const ang = rand() * TAU;
     const sp = range(1.2, 3.3);
     const piece = _makeTopping('crumble', a.x + cos(ang) * 3, a.y + sin(ang) * 3, range(1, 3.5), cos(ang) * sp, sin(ang) * sp, -range(0.2, 0.9), range(0.36, 0.54), false);
     piece.color = a.color;
     spawned.push(piece);
    }
    _topCrumbleSound(now);
    break;
   }

   if (a.type === 'seasalt' && a.intact && d < a.r + 16 && ((p.depth || 0) > 0.42 || fsp > 2.8)) {
    a._dead = true;
    const flecks = 3 + floor(rand() * 2);
    for (let k = 0; k < flecks; k++) {
     const ang = rand() * TAU;
     const sp = range(1.1, 2.9);
     const speck = _makeTopping('seasalt', a.x + cos(ang) * 3, a.y + sin(ang) * 3, range(1, 3), cos(ang) * sp, sin(ang) * sp, -range(0.2, 0.7), range(0.32, 0.5), false);
     spawned.push(speck);
    }
    _topClinkSound(now);
    _topBuzz(0.18);
    break;
   }
  }

  if (a._dead) continue;

  // Elastic squash-stretch recovery spring.
  const kSpring = a.type === 'tapioca' ? 0.16 : 0.22;
  const kDamp = a.type === 'tapioca' ? 0.72 : 0.76;
  a.vsx += (1 - a.sx) * kSpring * h;
  a.vsy += (1 - a.sy) * kSpring * h;
  a.vsx *= kDamp ** h;
  a.vsy *= kDamp ** h;
  a.sx = clamp(a.sx + a.vsx * h, 0.55, 1.55);
  a.sy = clamp(a.sy + a.vsy * h, 0.55, 1.55);

  a.x += a.vx * h;
  a.y += a.vy * h;
  a.rot += a.vrot * h;
  a.vrot *= 0.88 ** h;
  _confineTopping(a, bagged);
 }

 if (toppingItems.some(x => x._dead)) {
  toppingItems = toppingItems.filter(x => !x._dead);
 }
 for (let i = 0; i < spawned.length; i++) _pushTopping(spawned[i]);
}

function _drawToppingItem(c, a, now) {
 const r = a.r;
 const zLift = clamp(a.z, 0, 54);
 const scaleZ = 1 + zLift * 0.0046;
 const shX = 1.6 + zLift * 0.22;
 const shY = 2.2 + zLift * 0.34;
 const shAlpha = clamp(0.32 - zLift * 0.004, 0.12, 0.32);

 c.save();
 c.translate(a.x, a.y);

 // 2.5D contact shadow beneath each particle.
 c.save();
 c.translate(shX, shY);
 c.rotate(a.rot);
 c.scale(a.sx * scaleZ, a.sy * scaleZ);
 c.globalAlpha = a.type === 'glitter' ? shAlpha * 0.55 : shAlpha;
 if (a.type === 'sesame') {
  oval(c, 0, 0, r * 1.15, r * 0.64, 'rgba(34,16,6,0.9)');
 } else if (a.poly) {
  shape(c, a.poly, 'rgba(34,16,6,0.88)');
 } else {
  oval(c, 0, 0, r * 0.94, r * 0.84, 'rgba(34,16,6,0.88)');
 }
 c.restore();

 // Main particle body with elastic squash-stretch & airborne lift scale.
 c.rotate(a.rot);
 c.scale(a.sx * scaleZ, a.sy * scaleZ);

 if (a.type === 'sesame') {
  const seedPath = [-r * 1.2, 0, 'Q', -r * 0.12, -r * 0.78, r * 1.05, 0, 'Q', -r * 0.12, r * 0.78, -r * 1.2, 0, 'Z'];
  shape(c, seedPath, a.color, 'rgba(20,10,4,0.28)', 0.5);
  oval(c, -r * 0.18, -r * 0.22, r * 0.44, r * 0.14, a.accent);
 } else if (a.type === 'popboba') {
  c.globalAlpha = a.intact ? 0.92 : 0.84;
  oval(c, 0, 0, r, r, radial(c, -r * 0.3, -r * 0.32, r * 1.28, a.accent, a.color, a.color), 'rgba(255,255,255,0.45)', 0.7);
  // Warm internal caustic glow opposite the light source.
  oval(c, r * 0.24, r * 0.28, r * 0.46, r * 0.28, radial(c, r * 0.24, r * 0.28, r * 0.48, 'rgba(255,255,240,0.68)', 'rgba(255,255,240,0)'));
  oval(c, -r * 0.34, -r * 0.36, r * 0.3, r * 0.16, 'rgba(255,255,255,0.92)', null, 0, -0.58);
 } else if (a.type === 'tapioca') {
  oval(c, 0, 0, r, r, radial(c, -r * 0.28, -r * 0.32, r * 1.32, '#8b4e28', a.color, '#160804'), 'rgba(130,72,34,0.42)', 0.65);
  oval(c, r * 0.22, r * 0.3, r * 0.45, r * 0.24, radial(c, r * 0.22, r * 0.3, r * 0.46, 'rgba(182,112,56,0.44)', 'rgba(182,112,56,0)'));
  oval(c, -r * 0.33, -r * 0.35, r * 0.28, r * 0.15, 'rgba(255,242,226,0.88)', null, 0, -0.58);
  oval(c, r * 0.44, -r * 0.18, r * 0.11, r * 0.11, 'rgba(255,232,202,0.52)');
 } else if (a.type === 'crumble') {
  shape(c, a.poly, lin(c, -r, -r, r, r, a.accent, a.color, '#7a410b'), 'rgba(72,36,8,0.45)', 0.7);
  if (a.poly.length >= 6) {
   shape(c, [a.poly[0], a.poly[1], a.poly[2], a.poly[3], a.poly[4], a.poly[5]], null, 'rgba(255,246,204,0.82)', 1.1);
  }
 } else if (a.type === 'glitter') {
  const hue = (a.hue + now * 0.085 + a.rot * 48) % 360;
  const colA = 'hsl(' + Math.round(hue) + ',92%,78%)';
  const colB = 'hsl(' + Math.round((hue + 74) % 360) + ',95%,72%)';
  const glint = 0.68 + 0.32 * sin(now * 0.011 + a.phase * 4);
  c.globalAlpha = glint;
  if (a.poly) {
   shape(c, a.poly, lin(c, -r, -r, r, r, colA, '#ffffff', colB), 'rgba(255,255,255,0.75)', 0.55);
  } else {
   const s = r * 1.12;
   shape(c, [0, -s, s * 0.28, -s * 0.28, s, 0, s * 0.28, s * 0.28, 0, s, -s * 0.28, s * 0.28, -s, 0, -s * 0.28, -s * 0.28, 'Z'], lin(c, -s, -s, s, s, colA, '#ffffff', colB));
  }
  oval(c, 0, 0, r * 0.22, r * 0.22, '#ffffff');
 } else if (a.type === 'seasalt') {
  c.globalAlpha = 0.88;
  shape(c, a.poly, lin(c, -r, -r, r, r, '#ffffff', a.color, '#5bb9db'), 'rgba(235,253,255,0.9)', 0.75);
  if (a.poly.length >= 6) {
   shape(c, [a.poly[0], a.poly[1], 0, 0, a.poly[4], a.poly[5]], null, 'rgba(255,255,255,0.72)', 0.75);
   shape(c, [a.poly[0], a.poly[1], a.poly[2], a.poly[3]], null, 'rgba(255,255,255,0.95)', 1.1);
  }
 }

 c.restore();
}

function drawToppings(c, now) {
 if (!toppingSplatters.length && !toppingItems.length) return;

 // Layer 1: glossy juice puddles and caramelized glaze trails.
 for (let i = 0; i < toppingSplatters.length; i++) {
  const s = toppingSplatters[i];
  const fade = clamp(s.age / 120);
  c.save();
  c.translate(s.x, s.y);
  c.rotate(s.rot);
  if (s.kind === 'caramel') {
   c.globalAlpha = 0.44 * fade;
   oval(c, 0, 0, s.r * 1.45, s.r * 0.56, radial(c, -s.r * 0.2, -s.r * 0.1, s.r * 1.4, '#8d4c20', '#441f0c', 'rgba(68,31,12,0)'));
   oval(c, -s.r * 0.28, -s.r * 0.14, s.r * 0.48, s.r * 0.14, 'rgba(255,228,188,0.52)');
  } else {
   c.globalAlpha = 0.68 * fade;
   oval(c, 0, 0, s.r, s.r * 0.88, radial(c, -s.r * 0.2, -s.r * 0.2, s.r * 1.05, s.accent, s.color, 'rgba(255,255,255,0)'));
   oval(c, s.r * 0.72, s.r * 0.18, s.r * 0.2, s.r * 0.16, s.color);
   oval(c, -s.r * 0.64, -s.r * 0.34, s.r * 0.16, s.r * 0.14, s.color);
   oval(c, -s.r * 0.28, -s.r * 0.3, s.r * 0.32, s.r * 0.14, 'rgba(255,255,255,0.72)', null, 0, -0.5);
  }
  c.restore();
 }

 // Layer 2: settled items adhered to slime, then airborne pieces above them.
 for (let pass = 0; pass < 2; pass++) {
  for (let i = 0; i < toppingItems.length; i++) {
   const a = toppingItems[i];
   const air = a.z > 0.2;
   if ((pass === 0 && air) || (pass === 1 && !air)) continue;
   _drawToppingItem(c, a, now);
  }
 }
}

function _drawShakerContents(t, typeId, now) {
 // Deterministic grid-jittered miniature particles filling ~65% of the bottle.
 const count = typeId === 'sesame' ? 42 : (typeId === 'glitter' || typeId === 'seasalt') ? 28 : 18;
 for (let i = 0; i < count; i++) {
  const u = ((i * 53 + 17) % 100) / 100;
  const v = ((i * 37 + 11) % 100) / 100;
  const px = -16 + u * 32;
  const py = -1 + v * 28;
  const rot = (i * 1.7) % TAU;
  if (typeId === 'sesame') {
   oval(t, px, py, 2.3, 1.35, i % 2 === 0 ? '#261e19' : '#f4e3be', null, 0, rot);
  } else if (typeId === 'popboba') {
   const pair = _popbobaPalette[i % _popbobaPalette.length];
   oval(t, px, py, 4.3, 4.3, radial(t, px - 1.3, py - 1.4, 5, pair[1], pair[0]));
   oval(t, px - 1.5, py - 1.5, 1.1, 0.7, 'rgba(255,255,255,0.86)');
  } else if (typeId === 'tapioca') {
   oval(t, px, py, 4.5, 4.5, radial(t, px - 1.4, py - 1.4, 5.2, '#8b4e28', '#33190d', '#160804'));
   oval(t, px - 1.5, py - 1.5, 1.1, 0.65, 'rgba(255,240,220,0.75)');
  } else if (typeId === 'crumble') {
   rect(t, px - 3.2, py - 2.6, 6.4, 5.2, 1.4, i % 2 ? '#e39a32' : '#c6741c', 'rgba(92,46,10,0.35)', 0.5);
  } else if (typeId === 'glitter') {
   const hue = Math.round((i * 41 + now * 0.06) % 360);
   const s = 3.2;
   local(t, px, py, rot, () => {
    shape(t, [0, -s, s * 0.3, -s * 0.3, s, 0, s * 0.3, s * 0.3, 0, s, -s * 0.3, s * 0.3, -s, 0, -s * 0.3, -s * 0.3, 'Z'], 'hsl(' + hue + ',92%,76%)');
   });
  } else if (typeId === 'seasalt') {
   local(t, px, py, rot, () => {
    rect(t, -2.8, -2.2, 5.6, 4.4, 0.9, i % 2 ? '#d7f6ff' : '#96e4fa', 'rgba(255,255,255,0.85)', 0.55);
   });
  }
 }
}

function drawShaker(t, now) {
 if (!activeTopping && now >= shakerState.burstUntil) return;
 const typeId = (now < shakerState.burstUntil && shakerState.burstType) ? shakerState.burstType : activeTopping;
 const meta = _topMeta(typeId);
 const pouring = !!(shakerState.active || now < shakerState.burstUntil);
 const jX = pouring ? sin(shakerState.shakePhase * 1.9) * 3.8 : 0;
 const jY = pouring ? cos(shakerState.shakePhase * 2.5) * 4.6 : 0;
 const drawTilt = shakerState.tilt + (pouring ? sin(shakerState.shakePhase * 2.2) * 0.09 : 0);

 // Soft cast shadow onto the squishy / pouch below the floating shaker.
 t.save();
 oval(
  t,
  shakerState.x + jX + 12,
  shakerState.y + jY + 34,
  24, 10,
  radial(t, shakerState.x + jX + 12, shakerState.y + jY + 34, 24, 'rgba(34,16,6,0.28)', 'rgba(34,16,6,0)')
 );

 t.translate(shakerState.x + jX, shakerState.y + jY);
 t.rotate(drawTilt);

 // Rounded 2.5D glass jar body.
 t.save();
 shadow(t, 8, 8, 3, 'rgba(28,16,10,0.34)');
 rect(t, -23, -17, 46, 52, 11, lin(t, -23, -17, 23, 35, 'rgba(245,252,255,0.68)', 'rgba(214,234,244,0.32)', 'rgba(242,250,255,0.58)'));
 clearSh(t);
 t.restore();

 // Fill visible topping particles inside bottle cavity (~65% height).
 t.save();
 t.beginPath();
 t.moveTo(-12, -14);
 t.lineTo(12, -14);
 t.quadraticCurveTo(20, -14, 20, -6);
 t.lineTo(20, 24);
 t.quadraticCurveTo(20, 32, 12, 32);
 t.lineTo(-12, 32);
 t.quadraticCurveTo(-20, 32, -20, 24);
 t.lineTo(-20, -6);
 t.quadraticCurveTo(-20, -14, -12, -14);
 t.closePath();
 t.clip();
 _drawShakerContents(t, typeId, now);
 // Thick bottom glass refraction base.
 rect(t, -23, 25, 46, 10, 4, lin(t, 0, 25, 0, 35, 'rgba(255,255,255,0.22)', 'rgba(182,216,232,0.58)', 'rgba(255,255,255,0.72)'));
 t.restore();

 // Cute ivory paper label band with Chinese topping name.
 rect(t, -21, -2, 42, 17, 2.5, lin(t, -21, -2, 21, 15, '#fffdf5', '#f2e6cf'), 'rgba(156,120,76,0.55)', 0.75);
 rect(t, -18.5, 0.2, 37, 12.6, 1.4, null, 'rgba(196,158,108,0.42)', 0.55);
 t.save();
 t.fillStyle = '#3d281c';
 t.font = 'bold 8px "PingFang SC","Microsoft YaHei",sans-serif';
 t.textAlign = 'center';
 t.textBaseline = 'middle';
 t.fillText(meta.name, 0, 6.8);
 t.restore();

 // Glass wall specular highlights & subtle outline.
 rect(t, -23, -17, 46, 52, 11, null, 'rgba(255,255,255,0.82)', 1.25);
 rect(t, -19.5, -13, 6.5, 41, 3.2, lin(t, -19.5, 0, -13, 0, 'rgba(255,255,255,0.68)', 'rgba(255,255,255,0.12)'));
 rect(t, 13.5, -11, 3.2, 38, 1.6, lin(t, 13.5, 0, 16.7, 0, 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0.48)'));

 // Brushed silver dome cap & knurled collar ring (top holes align with y=-34 nozzle).
 rect(t, -16.5, -24, 33, 8.5, 2.5, lin(t, -16.5, -24, 16.5, -24, '#8d9299', '#eff3f6', '#b8bec5', '#6e737a'), 'rgba(62,68,74,0.45)', 0.7);
 for (let x = -13; x <= 13; x += 3.25) {
  shape(t, [x, -23, x, -16.5], null, 'rgba(72,78,86,0.28)', 0.65);
 }
 oval(t, 0, -24.5, 16.2, 10.2, lin(t, -14, -34, 14, -20, '#f7fafc', '#c7cdd4', '#7f868e'), 'rgba(255,255,255,0.8)', 0.8);
 // Flat brushed top perforation disc with 7 shaker holes.
 oval(t, 0, -32.2, 12.2, 4.6, lin(t, -12, -32.2, 12, -32.2, '#b9c0c8', '#eef2f5', '#9ba2ab'), 'rgba(78,84,92,0.4)', 0.6);
 const holePts = [[0, 0], [-5, -1.3], [5, -1.3], [-5.8, 1.4], [5.8, 1.4], [-1.8, -2.2], [2.1, 2.1]];
 for (let i = 0; i < holePts.length; i++) {
  oval(t, holePts[i][0], -32.2 + holePts[i][1], 1.15, 0.85, '#3b4046');
 }

 // Pouring feedback: crisp radial shake lines and falling highlight arc.
 if (pouring) {
  const pulse = 0.55 + 0.45 * sin(now * 0.028);
  t.save();
  t.strokeStyle = 'rgba(255,248,224,' + (0.65 + pulse * 0.25) + ')';
  t.lineWidth = 1.8;
  t.lineCap = 'round';
  for (let side of [-1, 1]) {
   for (let k = 0; k < 2; k++) {
    const off = 29 + k * 5 + pulse * 2.5;
    t.beginPath();
    t.arc(0, 8, off, side > 0 ? -0.35 : Math.PI - 0.15, side > 0 ? 0.15 : Math.PI + 0.35);
    t.stroke();
   }
  }
  t.strokeStyle = 'rgba(255,255,255,0.52)';
  t.lineWidth = 1.4;
  t.setLineDash([3, 4]);
  for (let i = -1; i <= 1; i++) {
   t.beginPath();
   t.moveTo(i * 4.5, -35);
   t.quadraticCurveTo(i * 8, -47 - pulse * 5, i * 11, -59 - pulse * 7);
   t.stroke();
  }
  t.restore();
 }

 t.restore();
}

let level=Number(read('level')||2),soundOn=read('sound')!=='0',lastBuzz=-1e5,lastNoise=-1e5,lastCrack=-1e5,lastPress=-1e5,beatLog=[],pending=[],context,bank={},failed=false;
let lastMotion=-1e5,previous={},activeClips=[],audioVoices=new Set();
const soundChoices=['关','轻声','标准'];
let soundLevel=soundOn?(read('volume')==='2'?2:1):0;
function setSound(i){
 stopFeedback();
 soundLevel=i;soundOn=i!==0;write('sound',+soundOn);write('volume',i);
 if(soundOn){prime();sfx('pop',.54)}
}
function contactSound(){return mode==='peach'?'squish':recipe.hit}
function prime(){
 if(!soundOn)return;
 try{
 if(!mini){
 if(!context)context=new (window.AudioContext||window.webkitAudioContext)();
 if(context.state==='suspended')context.resume()
 }
 for(let key of new Set(['down','up',contactSound(),recipe.rub]))prepare(key,previous[key]===0?1:0)
 }catch(_){}
}
function prepare(key,variation){
 let id=key+(variation||'');
 if(bank[id])return bank[id];
 if(mini){
 if(!api.createInnerAudioContext)return;
 let a=api.createInnerAudioContext();a.src='sound/'+key+(variation||'')+'.wav';bank[id]=a
 }else if(context){
 let a=samplePCM(id),buf=context.createBuffer(1,a.length,22050);buf.getChannelData(0).set(a);bank[id]=buf
 }
 return bank[id]
}
function sfx(key,volume=1){
 if(!soundOn||!key)return;
 try{
 const now=Date.now();
 activeClips=activeClips.filter(v=>now<v.until);
 // Leave room for the next material sound. A second finger shares the mix.
 if(activeClips.length>=2)return;
 const variation=previous[key]===0?1:0,id=key+(variation||'');
 if(activeClips.some(v=>v.id===id))return;
 const voice=prepare(key,variation);
 if(!voice)return;
 const gain=clamp(volume*(soundLevel===1?1.1:1.55))*(activeClips.length ? .83 : 1);
 if(mini){
 if(voice.paused===false&&voice.currentTime>0&&voice.currentTime<voice.duration-.012)return;
 voice.volume=gain;
 if(voice.seek&&voice.currentTime>0)voice.seek(0);
 voice.play()
 }else{
 let src=context.createBufferSource(),g=context.createGain();src.buffer=voice;
 g.gain.value=gain;src.connect(g);g.connect(context.destination);
 audioVoices.add(src);src.onended=()=>audioVoices.delete(src);src.start()
 }
 previous[key]=variation;
 activeClips.push({id,until:now+soundLength[id]});
 pushBeat(volume*.82);
 return soundLength[id]
 }catch(_){}
}
function pushBeat(v,now=Date.now()){
 beatLog.push([now,clamp(v,.2,1)]);
 if(beatLog.length>28)beatLog.shift()
}
function synthNoise(dur){
 const len=max(1,Math.ceil(context.sampleRate*dur)),buf=context.createBuffer(1,len,context.sampleRate),ch=buf.getChannelData(0);
 for(let i=0;i<len;i++)ch[i]=Math.random()*2-1;
 return buf
}
function synthGain(v=1){return clamp(v*(soundLevel===1?.32:.52),.04,.62)}
function synthClick(){
 if(mini||!soundOn)return;
 try{
  if(!context)prime();
  if(!context)return;
  if(context.state==='suspended')context.resume();
  const t=context.currentTime,vol=synthGain(1),noiseBuf=synthNoise(.032);
  // Crisp dual-impulse mechanical shutter click.
  for(let [off,freq,body,amp] of [[0,3200,1850,.9],[.021,2250,1240,.62]]){
   let ns=context.createBufferSource(),bp=context.createBiquadFilter(),ng=context.createGain();
   ns.buffer=noiseBuf;bp.type='bandpass';bp.frequency.value=freq;bp.Q.value=2.4;
   ng.gain.setValueAtTime(vol*amp,t+off);ng.gain.exponentialRampToValueAtTime(.001,t+off+.024);
   ns.connect(bp);bp.connect(ng);ng.connect(context.destination);
   ns.start(t+off);ns.stop(t+off+.028);
   let osc=context.createOscillator(),og=context.createGain();
   osc.type='triangle';osc.frequency.setValueAtTime(body,t+off);osc.frequency.exponentialRampToValueAtTime(body*.34,t+off+.018);
   og.gain.setValueAtTime(vol*amp*.52,t+off);og.gain.exponentialRampToValueAtTime(.001,t+off+.022);
   osc.connect(og);og.connect(context.destination);
   osc.start(t+off);osc.stop(t+off+.025)
  }
  pushBeat(.9)
 }catch(_){}
}
function synthTear(){
 if(mini||!soundOn)return;
 try{
  if(!context)prime();
  if(!context)return;
  if(context.state==='suspended')context.resume();
  const t=context.currentTime,vol=synthGain(.95),dur=.24,ns=context.createBufferSource(),bp=context.createBiquadFilter(),hp=context.createBiquadFilter(),g=context.createGain();
  ns.buffer=synthNoise(dur);
  bp.type='bandpass';bp.Q.value=1.8;
  bp.frequency.setValueAtTime(1900,t);bp.frequency.exponentialRampToValueAtTime(5200,t+.12);bp.frequency.exponentialRampToValueAtTime(2700,t+dur);
  hp.type='highpass';hp.frequency.value=1100;
  g.gain.setValueAtTime(.001,t);
  g.gain.linearRampToValueAtTime(vol*.9,t+.016);
  g.gain.setValueAtTime(vol*.55,t+.055);
  g.gain.linearRampToValueAtTime(vol*.82,t+.105);
  g.gain.exponentialRampToValueAtTime(.001,t+dur);
  ns.connect(bp);bp.connect(hp);hp.connect(g);g.connect(context.destination);
  ns.start(t);ns.stop(t+dur+.01);
  pushBeat(.84)
 }catch(_){}
}
function synthClink(){
 if(mini||!soundOn)return;
 try{
  if(!context)prime();
  if(!context)return;
  if(context.state==='suspended')context.resume();
  const t=context.currentTime,vol=synthGain(.62),det=.94+Math.random()*.14;
  for(let [freq,dur,amp] of [[2480*det,.16,.55],[3820*det,.12,.34],[5140*det,.075,.18]]){
   let osc=context.createOscillator(),g=context.createGain();
   osc.type='sine';osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(freq*.992,t+dur);
   g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol*amp,t+.003);g.gain.exponentialRampToValueAtTime(.001,t+dur);
   osc.connect(g);g.connect(context.destination);
   osc.start(t);osc.stop(t+dur+.01)
  }
  pushBeat(.62)
 }catch(_){}
}
function synthShake(kind){
 if(mini||!soundOn)return;
 try{
  if(!context)prime();
  if(!context)return;
  if(context.state==='suspended')context.resume();
  const t=context.currentTime,vol=synthGain(.52),det=.93+Math.random()*.16;
  if(kind==='popboba'||kind==='tapioca'){
   const f0=(kind==='tapioca'?330:560)*det,ns=synthNoise(.042);
   for(let [off,amp,m] of [[0,.78,1],[.036,.46,1.12]]){
    let osc=context.createOscillator(),og=context.createGain();
    osc.type='triangle';osc.frequency.setValueAtTime(f0*m,t+off);osc.frequency.exponentialRampToValueAtTime(f0*m*.46,t+off+.032);
    og.gain.setValueAtTime(.001,t+off);og.gain.linearRampToValueAtTime(vol*amp*.62,t+off+.003);og.gain.exponentialRampToValueAtTime(.001,t+off+.038);
    osc.connect(og);og.connect(context.destination);osc.start(t+off);osc.stop(t+off+.042);
    let n=context.createBufferSource(),bp=context.createBiquadFilter(),ng=context.createGain();
    n.buffer=ns;bp.type='bandpass';bp.frequency.value=(kind==='tapioca'?980:1650)*det;bp.Q.value=1.9;
    ng.gain.setValueAtTime(vol*amp*.28,t+off);ng.gain.exponentialRampToValueAtTime(.001,t+off+.03);
    n.connect(bp);bp.connect(ng);ng.connect(context.destination);n.start(t+off);n.stop(t+off+.034)
   }
  }else if(kind==='crumble'){
   const ns=synthNoise(.055);
   for(let [off,freq,amp] of [[0,1180,.85],[.028,1760,.68],[.054,960,.45]]){
    let n=context.createBufferSource(),bp=context.createBiquadFilter(),ng=context.createGain();
    n.buffer=ns;bp.type='bandpass';bp.frequency.value=freq*det;bp.Q.value=1.6;
    ng.gain.setValueAtTime(vol*amp*.78,t+off);ng.gain.exponentialRampToValueAtTime(.001,t+off+.038);
    n.connect(bp);bp.connect(ng);ng.connect(context.destination);n.start(t+off);n.stop(t+off+.042)
   }
   let osc=context.createOscillator(),og=context.createGain();
   osc.type='triangle';osc.frequency.setValueAtTime(290*det,t);osc.frequency.exponentialRampToValueAtTime(125,t+.032);
   og.gain.setValueAtTime(vol*.36,t);og.gain.exponentialRampToValueAtTime(.001,t+.036);
   osc.connect(og);og.connect(context.destination);osc.start(t);osc.stop(t+.04)
  }else if(kind==='glitter'){
   const ns=synthNoise(.09);
   let n=context.createBufferSource(),hp=context.createBiquadFilter(),ng=context.createGain();
   n.buffer=ns;hp.type='highpass';hp.frequency.value=5600;
   ng.gain.setValueAtTime(.001,t);ng.gain.linearRampToValueAtTime(vol*.34,t+.012);ng.gain.exponentialRampToValueAtTime(.001,t+.082);
   n.connect(hp);hp.connect(ng);ng.connect(context.destination);n.start(t);n.stop(t+.088);
   for(let [off,freq,amp] of [[0,3180*det,.22],[.026,4780*det,.16]]){
    let osc=context.createOscillator(),og=context.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(freq,t+off);
    og.gain.setValueAtTime(.001,t+off);og.gain.linearRampToValueAtTime(vol*amp,t+off+.004);og.gain.exponentialRampToValueAtTime(.001,t+off+.09);
    osc.connect(og);og.connect(context.destination);osc.start(t+off);osc.stop(t+off+.096)
   }
  }else{
   // Grainy highpass rattle for sesame & seasalt (with tiny crystal glint for seasalt).
   const ns=synthNoise(.042),hpF=kind==='seasalt'?4600:3400;
   for(let [off,amp,m] of [[0,.72,1],[.024,.58,1.15],[.052,.44,.94]]){
    let n=context.createBufferSource(),hp=context.createBiquadFilter(),bp=context.createBiquadFilter(),ng=context.createGain();
    n.buffer=ns;hp.type='highpass';hp.frequency.value=hpF;bp.type='bandpass';bp.frequency.value=(hpF+1400)*m*det;bp.Q.value=1.5;
    ng.gain.setValueAtTime(vol*amp*.56,t+off);ng.gain.exponentialRampToValueAtTime(.001,t+off+.028);
    n.connect(hp);hp.connect(bp);bp.connect(ng);ng.connect(context.destination);n.start(t+off);n.stop(t+off+.032)
   }
   if(kind==='seasalt'){
    let osc=context.createOscillator(),og=context.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(4260*det,t+.012);
    og.gain.setValueAtTime(.001,t+.012);og.gain.linearRampToValueAtTime(vol*.16,t+.015);og.gain.exponentialRampToValueAtTime(.001,t+.068);
    osc.connect(og);og.connect(context.destination);osc.start(t+.012);osc.stop(t+.074)
   }
  }
  pushBeat(kind==='crumble'?.48:.34)
 }catch(_){}
}
function synthPopTone(pitch=1){
 if(mini||!soundOn)return;
 try{
  if(!context)prime();
  if(!context)return;
  if(context.state==='suspended')context.resume();
  const t=context.currentTime,vol=synthGain(.76),base=clamp(pitch,.6,1.8)*(405+Math.random()*90);
  let osc=context.createOscillator(),og=context.createGain();
  osc.type='sine';osc.frequency.setValueAtTime(base*2.15,t);osc.frequency.exponentialRampToValueAtTime(base*.42,t+.074);
  og.gain.setValueAtTime(.001,t);og.gain.linearRampToValueAtTime(vol*.82,t+.004);og.gain.exponentialRampToValueAtTime(.001,t+.082);
  osc.connect(og);og.connect(context.destination);osc.start(t);osc.stop(t+.088);
  let n=context.createBufferSource(),bp=context.createBiquadFilter(),ng=context.createGain();
  n.buffer=synthNoise(.032);bp.type='bandpass';bp.frequency.value=2600+Math.random()*900;bp.Q.value=2.1;
  ng.gain.setValueAtTime(vol*.38,t);ng.gain.exponentialRampToValueAtTime(.001,t+.028);
  n.connect(bp);bp.connect(ng);ng.connect(context.destination);n.start(t);n.stop(t+.032);
  pushBeat(.58)
 }catch(_){}
}
function synthCrumbleChunk(){
 if(mini||!soundOn)return;
 try{
  if(!context)prime();
  if(!context)return;
  if(context.state==='suspended')context.resume();
  const t=context.currentTime,vol=synthGain(.68),det=.92+Math.random()*.18,ns=synthNoise(.046);
  for(let [off,freq,dur,amp] of [[0,2450,.032,.88],[.011,3420,.028,.64],[.026,1760,.042,.52]]){
   let n=context.createBufferSource(),bp=context.createBiquadFilter(),ng=context.createGain();
   n.buffer=ns;bp.type='bandpass';bp.frequency.value=freq*det;bp.Q.value=2.1;
   ng.gain.setValueAtTime(vol*amp*.74,t+off);ng.gain.exponentialRampToValueAtTime(.001,t+off+dur);
   n.connect(bp);bp.connect(ng);ng.connect(context.destination);n.start(t+off);n.stop(t+off+dur+.005)
  }
  let osc=context.createOscillator(),og=context.createGain();
  osc.type='triangle';osc.frequency.setValueAtTime(780*det,t);osc.frequency.exponentialRampToValueAtTime(280,t+.018);
  og.gain.setValueAtTime(vol*.32,t);og.gain.exponentialRampToValueAtTime(.001,t+.021);
  osc.connect(og);og.connect(context.destination);osc.start(t);osc.stop(t+.025);
  pushBeat(.52)
 }catch(_){}
}
function stopFeedback(){
 pending=[];beatLog=[];activeClips=[];nextRub=-1e5;lastCrack=lastNoise=lastPress=lastMotion=-1e5;
 if(mini){
 for(let a of Object.values(bank))try{a.stop();if(a.destroy)a.destroy()}catch(_){}
 bank={}
 }else{
 for(let a of audioVoices)try{a.stop()}catch(_){}
 audioVoices.clear();
 if(lastBuzz>0&&navigator.vibrate)try{navigator.vibrate(0)}catch(_){}
 }
}
let nextRub=-1e5;
function rubSound(power,now){
 if(now<nextRub)return;
 const length=sfx(recipe.rub,.32+.29*power);
 // Crossfade just the tapered ends. No audio timer continues after a drag.
 if(length)nextRub=now+length-58
}
function fire(strength,now){
 if(!level||failed)return;
 lastBuzz=now;
 let gain=clamp(strength*[0,.57,1,1.39][level],.1,1);
 beatLog.push([now,gain]);if(beatLog.length>28)beatLog.shift();
 const fail=()=>{if(!failed){failed=true;notify('设备暂不支持短震，保留音效和画面反馈')}};
 try{
 if(mini){
 if(!api.vibrateShort)return fail();
 if(douyin)api.vibrateShort({fail});
 else api.vibrateShort({type:gain>.77?'heavy':gain>.42?'medium':'light',fail:()=>api.vibrateShort({fail})})
 }else if(navigator.vibrate)navigator.vibrate(Math.round(6+gain*22))
 }catch(_){fail()}
}
// Strong impulses take precedence over fine friction. Never replay a backlog.
function interval(){
 return (mini&&douyin?[90,97,60,46]:[90,76,45,36])[level]
}
function buzz(strength,delay=0){
 if(!level||failed)return;
 let now=Date.now(),gap=interval();
 if(!delay&&now-lastBuzz>=gap){fire(strength,now);return}
 let when=max(now+delay,lastBuzz+gap),p=pending.find(v=>abs(v.when-when)<gap);
 if(p)p.strength=max(strength,p.strength);else pending.push({when,strength})
}
function tickFeedback(now){
 let ready=0,gap=interval();
 pending=pending.filter(p=>{if(now-p.when>115)return false;if(now>=p.when&&now-lastBuzz>=gap){ready=max(ready,p.strength);return false}return true});
 if(ready)fire(ready,now)
}
function feedback(event,power=1){
 let now=Date.now();
 if(event==='press'&&now-lastPress>55){
 buzz(.27);
 if(now-lastPress>186&&now-lastNoise>120)sfx('down',.26);
 lastPress=lastMotion=now
 }
 if(event==='crack'){
 let elapsed=now-lastCrack;
 if(elapsed<62)return;
 lastCrack=now;
 let patterns={
 shell:[1,.51,.23],snap:[.89,.42],nut:[.87,.31],bite:[.68,.49,.21],
 pop:[.91],fruit:[.78,.23],puff:[.57,.24],crust:[.26,.17],flake:[.54,.41,.21],
 carapace:[.99,.72,.31],ice:[.88,.45,.38,.27,.2],peel:[.58,.31,.22],
 mochi:[.23],milk:[.34],squish:[.37,.21],pearl:[.83,.4],citrus:[.59,.3]
 };
 let notes=patterns[recipe.hit]||[.38];
 if(elapsed<220)notes=[notes[0]*.75];
 let spacing=mode==='snow'?91:hard?64:mode==='bun'?127:88;
 notes.forEach((n,i)=>{if(!i||level>1)buzz(n*power,i*spacing)});
 // Continuous deformation only rubs. A newly opened piece gets its own attack.
 const bubble=recipe.hit==='pop';
 if(power>=1&&now-lastNoise>(bubble?147:hard?330:295)){
 const gain=bubble?.64:hard?.52:mode==='bun'?.46:.56;
 const length=sfx(contactSound(),gain);
 if(length){
 lastNoise=now;
 nextRub=max(nextRub,now+length-(bubble?32:116))
 }
 }
 }
 if(event==='rub'){
 if(now-lastCrack>96&&now-lastStretch>92)buzz(power*(hard?1:.75));
 if(broken)rubSound(power,now);else if(now-lastMotion>250){sfx('down',.17);lastMotion=now}
 }
 if(event==='release'&&fingers.size<=1){
 let hit=pending.find(p=>p.when<=now+interval()&&p.strength>.46);
 pending=[];if(hit)buzz(hit.strength);else if(now-lastBuzz>interval())buzz(.17);
 if(now-lastPress>128&&now-lastNoise>186)sfx('up',.18)
 }
 if(event==='hold'&&level>1&&now-lastBuzz>162)buzz(.18)
}
function beat(c,x,y,now){
 const dark=typeof darkItems!=='undefined'&&typeof index!=='undefined'&&darkItems.has(index);
 const tick=dark?'#6be8f233':'#78593428',bar=dark?'#6be8f2':'#195649',head=dark?'#ff7c9d':'#b84229';
 c.save();c.translate(x,y);
 for(let i=-10;i<=10;i++){c.fillStyle=tick;c.fillRect(i*9,-3,1,6)}
 for(let [time,v] of beatLog){let dx=(now-time)*.102;if(dx<97){c.fillStyle=bar;c.fillRect(-dx,-4-v*6,2,8+v*12)}}
 c.fillStyle=head;c.fillRect(0,-11,1,22);oval(c,.5,0,2.5,2.5,head);c.restore()
}

let D=2,index=0,scene,parts=[],fingers=new Map(),ghosts=[],broken=0,started=0,lastRub=0,shake=0,lastFrame=0;
let hint='',tried=new Set((read('tried')||'').split(',').filter(Boolean).map(Number));
let stretchStep=0,pairDistance=0,lastStretch=0;
let dxBag=0,dyBag=0,angle=0,lastAction=0;
let diyState={fillHex:'',shellHex:'',shellImg:null,innerImg:null,viscosity:1,thread:'none',bubbles:0};
let baseInside=null,stuckShards=[];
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
 let data,baseFood=null;
 if(D>=1){
  locateRegions(id);data=roughen(food,n);
  baseFood=layer(D);
  baseFood.c.save();baseFood.c.setTransform(1,0,0,1,0,0);baseFood.c.drawImage(food.el,0,0);baseFood.c.restore()
 }else zones=savedZones;
 if(bagged)printLabel(film.c,items[id],id);D=prev;
 return {back,film,food,baseFood,data}
}
function rebuildDiyTextures(){
 if(!scene||!scene.baseFood)return;
 if(typeof applyShellDiy==='function'){
  scene.data=applyShellDiy(scene.baseFood.el,scene.food,diyState)
 }else{
  let sw=scene.food.el.width,sh=scene.food.el.height;
  scene.food.c.save();scene.food.c.setTransform(1,0,0,1,0,0);
  scene.food.c.clearRect(0,0,sw,sh);
  scene.food.c.drawImage(scene.baseFood.el,0,0);
  scene.food.c.restore();
  scene.data=scene.food.c.getImageData(0,0,sw,sh).data
 }
 if(baseInside){
  inside=(typeof applyInnerDiy==='function')?applyInnerDiy(baseInside,diyState):baseInside
 }
 if(stuckShards.length){
  for(let s of stuckShards){
   if(!s.tile)continue;
   let sp=buildShardSprite(s.tile);
   if(sp){if(s.img&&s.img.dispose)s.img.dispose();s.img=sp.img;s.w=sp.w;s.h=sp.h;s.ox=sp.ox;s.oy=sp.oy}
  }
 }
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
 let texChanged=patch.shellHex!==undefined||patch.shellImg!==undefined||patch.innerImg!==undefined||patch.fillHex!==undefined;
 if(texChanged&&scene){
  rebuildDiyTextures();
  if(broken>0&&body&&rgba)rebuild(Date.now())
 }
 if(patch.thread!==undefined&&scene)rebuildFilmOnly();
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
const cellIndexHi=new Int16Array(S*S),jointHi=new Float32Array(S*S),shineSideHi=new Float32Array(S*S);
const hardModes=new Set(['egg','bar','icing','mint','nuts','root','crab','scallop','snow','chicken','tanghulu','melon','lotus','cornrib','camera']);
function shardMap(){
 let step=({egg:30,nuts:18,mint:18,bar:20,root:20,scallop:24,crab:24,chicken:24,tanghulu:22,melon:24,lotus:20,cornrib:22,camera:22})[mode]||22;
 let nx=Math.ceil(S/step)+2,points=[];
 for(let j=-1;j<nx-1;j++)for(let i=-1;i<nx-1;i++){
  points.push({idx:points.length,x:(i+range(.1,.9))*step,y:(j+range(.09,.91))*step,weight:range(.74,1.25),state:0,loose:false,minX:S,maxX:0,minY:S,maxY:0,cx:0,cy:0,count:0})
 }
 for(let k=0,y=0;y<S;y++){
  let row=floor(y/step);
  for(let x=0;x<S;x++,k++){
   let d=1e9,b=1e9,best=0,start=row*nx+floor(x/step);
   for(let j=0;j<3;j++)for(let i=0;i<3;i++){
    let id=start+j*nx+i,a=points[id],dx=x-a.x,dy=y-a.y,r=dx*dx+dy*dy;
    if(r<d){b=d;d=r;best=id}else if(r<b)b=r
   }
   cellIndexHi[k]=best;jointHi[k]=sqrt(b)-sqrt(d);
   let pt=points[best];
   shineSideHi[k]=pt.weight-.96;
   pt.count++;pt.cx+=x;pt.cy+=y;
   if(x<pt.minX)pt.minX=x;if(x>pt.maxX)pt.maxX=x;
   if(y<pt.minY)pt.minY=y;if(y>pt.maxY)pt.maxY=y
  }
 }
 for(let pt of points){
  if(pt.count>0){pt.cx/=pt.count;pt.cy/=pt.count}
  else{pt.cx=pt.x;pt.cy=pt.y}
 }
 return points
}
function buildShardSprite(tile){
 if(!tile||!scene||!scene.food||tile.count<18)return null;
 let pad=3,x0=max(0,tile.minX-pad),y0=max(0,tile.minY-pad);
 let x1=min(S-1,tile.maxX+pad),y1=min(S-1,tile.maxY+pad);
 let w=x1-x0+1,h=y1-y0+1;
 if(w<4||h<4||w>120||h>120)return null;
 let sc=max(1,floor(D)),cv=makeCanvas();
 cv.width=w*sc;cv.height=h*sc;
 let cc=cv.getContext('2d'),imgData=cc.createImageData(w*sc,h*sc),out=imgData.data;
 let src=scene.data,sw=scene.food.el.width,sh=scene.food.el.height,tidx=tile.idx;
 let bevelR=250,bevelG=236,bevelB=206;
 if(mode==='bar'||mode==='mint'){bevelR=228;bevelG=210;bevelB=192}
 else if(mode==='camera'){bevelR=255;bevelG=242;bevelB=252}
 else if(mode==='melon'){bevelR=224;bevelG=250;bevelB=255}
 else if(mode==='egg'){bevelR=252;bevelG=247;bevelB=232}
 let solid=0;
 for(let py=0;py<h*sc;py++){
  let sy=y0+floor(py/sc),sry=clamp(floor((y0+py/sc)*D),0,sh-1);
  for(let px=0;px<w*sc;px++){
   let sx=x0+floor(px/sc),srx=clamp(floor((x0+px/sc)*D),0,sw-1);
   if(cellIndexHi[sy*S+sx]!==tidx)continue;
   let q=(sry*sw+srx)*4,a=src[q+3];
   if(a<92)continue;
   solid++;
   let o=(py*w*sc+px)*4,edge=jointHi[sy*S+sx];
   if(edge<1.45){
    let topL=(sx<tile.cx&&sy<tile.cy)?1:.78;
    out[o]=clamp(src[q]*.42+bevelR*.58*topL,0,255);
    out[o+1]=clamp(src[q+1]*.42+bevelG*.58*topL,0,255);
    out[o+2]=clamp(src[q+2]*.42+bevelB*.58*topL,0,255);
    out[o+3]=a
   }else{
    out[o]=src[q];out[o+1]=src[q+1];out[o+2]=src[q+2];out[o+3]=a
   }
  }
 }
 if(solid<24*sc)return null;
 cc.putImageData(imgData,0,0);
 return {img:cv,w,h,pad,ox:tile.cx-(x0+w*.5),oy:tile.cy-(y0+h*.5)}
}
function spawnStuckShard(tile,impX=0,impY=0){
 if(stuckShards.length>=76)return;
 let sp=buildShardSprite(tile);
 if(!sp)return;
 let dx=tile.cx-impX,dy=tile.cy-impY,dd=hypot(dx,dy)||1;
 stuckShards.push({
  tile,img:sp.img,x:tile.cx,y:tile.cy,
  vx:dx/dd*range(.6,2.1)+range(-.6,.6),
  vy:dy/dd*range(.6,2.1)+range(-.6,.6),
  rot:range(-.14,.14),vrot:range(-.04,.04),
  w:sp.w,h:sp.h,pad:sp.pad,ox:sp.ox,oy:sp.oy,sink:0,gooCoat:0
 })
}
function sampleSlimeVel(x,y){
 let vx=0,vy=0,wsum=0,d=0;
 let visc=(diyState.viscosity===undefined?1:diyState.viscosity);
 let reach=visc===0?64:visc===2?102:84,reachSq=reach*reach;
 for(let a of drops){
  let dx=x-a.x,dy=y-a.y,sq=dx*dx+dy*dy;
  if(sq>reachSq)continue;
  let w=(1-sq/reachSq)**2;
  vx+=a.vx*w;vy+=a.vy*w;wsum+=w;d+=w*.35
 }
 if(wsum>0){vx/=wsum;vy/=wsum}
 for(let p of fingers.values()){
  let dx=x-p.x,dy=y-p.y,sq=dx*dx+dy*dy;
  if(sq>8100)continue;
  let w=(1-sqrt(sq)/90)**2;
  vx+=p.speedX*w*.45;vy+=p.speedY*w*.45;d+=w*p.depth*.5
 }
 let gi=clamp(floor(x*.5),1,N-2),gj=clamp(floor(y*.5),1,N-2);
 d=max(d,depth[gj*N+gi]);
 return {vx,vy,depth:d}
}
function startGame(id){
 stretchStep=pairDistance=0;stopFeedback();fingers.clear();parts=[];ghosts=[];bubbles=[];sparkles=[];cameraFlash=0;cameraFlashed=false;bagTearAnim=0;bagTearStart=0;lastClink=lastBubbleSpawn=0;
 if(tornFilm&&tornFilm.el&&tornFilm.el.dispose)tornFilm.el.dispose();tornFilm=null;
 for(let s of stuckShards)if(s.img&&s.img.dispose)s.img.dispose();stuckShards=[];
 if(typeof clearToppings==='function')clearToppings();
 broken=opened=started=lastEmit=lastYield=snowTime=0;shake=dxBag=dyBag=angle=0;
 if(scene)for(let a of [scene.food,scene.baseFood,scene.back,scene.film])if(a&&a.el&&a.el.dispose)a.el.dispose();
 index=id;recipe=recipes[id];mode=recipe.mode;hard=hardModes.has(mode);
 bagOpen=(typeof noPouch!=='undefined')?noPouch.has(id):(id===26);
 scene=makeArt(id,D);
 baseInside=interior(id);inside=baseInside;
 rebuildDiyTextures();
 scene.tiles=hard?shardMap():[];
 body=body||layer(1);rgba=rgba||pixels(body.c,S,S);
 rgba.data.fill(0);body.c.putImageData(rgba,0,0);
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
 let u=t.cx,v=t.cy,dx=u-x,dy=v-y;
 if(t.state===2||abs(dx)>r+60||abs(dy)>r+60)continue;
 if(zone&&(mode==='nuts'||mode==='tanghulu')&&hypot(u-zone.x,v-zone.y)>(mode==='tanghulu'?zone.r*1.55:68))continue;
 if(scene.data[texel(u,v)+3]<97)continue;
 let d=hypot(dx,dy*(mode==='egg'?1.32:1));
 if(d>r+37)continue;
 if(d<r*t.weight&&force>=.98){
 t.state=2;count++;
 if(mode!=='snow'&&(mode!=='lotus'||stuckShards.length<16))spawnStuckShard(t,x,y);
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
 // Retina adhered crispy shards glide, rotate, and coat with glossy slime.
 if(stuckShards.length){
  let visc=diyState.viscosity===undefined?1:diyState.viscosity;
  let grip=visc===2?.42:visc===1?.32:.2;
  let damp=(visc===2?.72:visc===1?.79:.86)**h;
  for(let s of stuckShards){
   let sv=sampleSlimeVel(s.x,s.y);
   if(sv.depth>.04||pts.length){
    s.vx+=(sv.vx-s.vx)*grip*h;
    s.vy+=(sv.vy-s.vy)*grip*h
   }
   for(let p of pts){
    let dx=s.x-p.x,dy=s.y-p.y,dd=hypot(dx,dy);
    if(dd<62){
     let w=(1-dd/62)**2*p.depth;
     s.vx+=(p.speedX*.34+(dd>.2?dx/dd*.18:0))*w*h;
     s.vy+=(p.speedY*.34+(dd>.2?dy/dd*.18:0))*w*h;
     s.vrot+=((dx*p.speedY-dy*p.speedX)*.00085)*w*h;
     s.gooCoat=min(1,s.gooCoat+.018*h*p.depth);
     s.sink=min(1,s.sink+.02*h*p.depth)
    }
   }
   s.vx*=damp;s.vy*=damp;s.vrot*=.84**h;
   s.x+=s.vx*h;s.y+=s.vy*h;s.rot+=s.vrot*h;
   let pad=max(s.w,s.h)*.32;
   if(bagged)confine(s,pad,h);
   else{
    let lo=20+pad*.5,hi=412-pad*.5;
    if(s.x<lo){s.x=lo;s.vx*=-.2}else if(s.x>hi){s.x=hi;s.vx*=-.2}
    if(s.y<lo){s.y=lo;s.vy*=-.2}else if(s.y>hi){s.y=hi;s.vy*=-.2}
   }
  }
 }
 if(typeof updateToppings==='function')updateToppings(now,dt,bagged,pts,sampleSlimeVel);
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
 let hasInnerImg=!!diyState.innerImg;
 let visc=diyState.viscosity===undefined?1:diyState.viscosity;
 let wetBoost=visc===0?.86:visc===2?1.18:1.05;
 let activeTouch=fingers.size>0||ghosts.length>0||snow>0;
 let pulseJ=mode==='jelly'?.5+.5*sin(now*.003):0;
 for(let y=16;y<S-16;y++){
  let rowOff=y*S,gy0=y>>1,syOff=gy0*N;
  let ryRaw=floor(y*ratio)*w;
  for(let x=16;x<S-16;x++){
   let o=(rowOff+x)*4;
   let kBase=syOff+(x>>1);
   if(!activeTouch&&depth[kBase]===0&&stain[kBase]===0&&sink[kBase]===0&&stretchX[kBase]===0&&stretchY[kBase]===0){
    let q0=(ryRaw+floor(x*ratio))*4;
    if(source[q0+3]===0){output[o]=0;output[o+1]=0;output[o+2]=0;output[o+3]=0;continue}
   }
   // Bilinear sample displacement field at full 432x432 pixel resolution
   let fx0=x*.5,fy0=y*.5,ix=fx0|0,iy=fy0|0;
   let tx=fx0-ix,ty=fy0-iy,itx=1-tx,ity=1-ty;
   let k00=iy*N+ix,k10=k00+1,k01=k00+N,k11=k01+1;
   let w00=itx*ity,w10=tx*ity,w01=itx*ty,w11=tx*ty;
   let dx=stretchX[k00]*w00+stretchX[k10]*w10+stretchX[k01]*w01+stretchX[k11]*w11;
   let dy=stretchY[k00]*w00+stretchY[k10]*w10+stretchY[k01]*w01+stretchY[k11]*w11;
   let u=clamp(x+dx,2,429),v=clamp(y+dy,2,429);
   let uInt=u|0,vInt=v|0,pi=vInt*S+uInt;
   // Bilinear sample tear, slime depth, stain, mixing, dent
   let ufx=u*.5,ufy=v*.5,ui=ufx|0,uy=ufy|0;
   let utx=ufx-ui,uty=ufy-uy,uitx=1-utx,uity=1-uty;
   let l00=uy*N+ui,l10=l00+1,l01=l00+N,l11=l01+1;
   let lw00=uitx*uity,lw10=utx*uity,lw01=uitx*uty,lw11=utx*uty;
   let opening=cut[l00]*lw00+cut[l10]*lw10+cut[l01]*lw01+cut[l11]*lw11;
   let crack=0,light=1;
   if(hard){
    let cell=scene.tiles[cellIndexHi[pi]];
    if(cell.state===2){
     opening=1;
     if(nut&&cell.weight<.96)opening=.12;
     if((mode==='mint'||mode==='bar')&&cell.weight<.84)opening=.24
    }else if(cell.state===1){
     let edge=jointHi[pi];
     crack=max(0,1-edge*.72)*.4;
     light+=shineSideHi[pi]*.18+(edge>.9&&edge<2.1?.085:0)
    }
    if(egg&&cell.state===2){
     let left=scene.tiles[cellIndexHi[pi-2]].state!==2,above=scene.tiles[cellIndexHi[pi-S*2]].state!==2;
     if(left||above)light*=.74
    }
   }
   let z=depth[k00]*w00+depth[k10]*w10+depth[k01]*w01+depth[k11]*w11;
   let mixV=mixing[k00]*w00+mixing[k10]*w10+mixing[k01]*w01+mixing[k11]*w11;
   let fm=foam[k00]*w00+foam[k10]*w10+foam[k01]*w01+foam[k11]*w11;
   let gl=gloss[k00]*w00+gloss[k10]*w10+gloss[k01]*w01+gloss[k11]*w11;
   if(snow>0){
    let t=clamp((snow*297-hypot(x-216,y-216)+fm*180)/46);
    opening=max(opening,t);z+=t*(1+.65*gl)
   }
   let edgeFlow=clamp((z+fm*min(1,z*3)-.042)*3.75),wet=0,wr=0,wg=0,wb=0,ax=0,ay=0;
   if(edgeFlow>0){
    let f=1.36/(.38+z*.3);
    ax=(depth[k00+1]-depth[k00-1])*f+.065*gl;
    ay=(depth[k00+N]-depth[k00-N])*f+.092*gl;
    let luma=clamp((.85+.38*ax+.44*ay)/sqrt(1+ax*ax+ay*ay));
    let l2=luma*luma,l4=l2*l2,l8=l4*l4,l16=l8*l8,l32=l16*l16;
    let meniscus=clamp(1-abs(z-.19)*4.6)*.2;
    let shine=clamp((l32*.86+l4*.14+meniscus+.16*max(0,1-z)+.028)*wetBoost);
    let marble=mixV/max(.01,z);
    let val=.62+.4*luma+.15*marble+fm*.66+.085*gl;
    if(index===25)shine=.34+gl*.25;
    if(index===31||index===28||index===24)shine+=.16*marble;
    if(mode==='chicken'||mode==='tanghulu'||mode==='cornrib')shine+=.16;
    if(mode==='melon'||mode==='ikura'||mode==='ramune')shine+=.2;
    if(mode==='taro')shine+=.11;
    if(mode==='jelly')shine+=.22+gl*.18;
    shine=clamp(shine);
    wr=red*val*(1-shine)+255*shine;wg=green*val*(1-shine)+253*shine;wb=blue*val*(1-shine)+242*shine;
    wet=edgeFlow;
    if(edgeFlow>.05&&edgeFlow<.42)light*=1-(edgeFlow-.05)*.22
   }
   let dent=sink[k00]*w00+sink[k10]*w10+sink[k01]*w01+sink[k11]*w11;
   let relief=clamp((sink[k00+1]-sink[k00-1]+sink[k00+N]-sink[k00-N])*1.45,-.22,.26);
   light*=clamp(1-dent*(bread?.29:soft?.18:.115)-relief-crack,.44,1.32);
   let src=4*(floor(v*ratio)*w+floor(u*ratio)),a=source[src+3]/255;
   let cover=opening;
   if(!hard&&mode!=='potato'&&mode!=='spiral'&&mode!=='palm'&&!bread){
    cover=max(opening,mode==='fried'?1:mode==='berries'?.87:mode==='peach'?.91:1)
   }
   if(mode==='snow')cover=max(cover,snow);
   if(mode==='berries'||mode==='peach')cover=max(cover,.88);
   if(egg&&a<.66&&wet>0&&opened<2&&y<282)wet*=.05;
   if(egg&&opened>1&&z>.27){
    let tile=scene.tiles[cellIndexHi[pi]];
    if(tile&&tile.state===1&&y>203&&z>.81&&tile.weight<1.17)tile.loose=true;
    if(tile&&tile.loose)cover=max(cover,clamp((z-.16)*2.7))
   }
   let blend=wet*(a>.55?cover:1);
   if((mode==='bar'||mode==='mint')&&opening<.3&&opening>0)blend*=.2;
   if(mode==='lotus')blend=0;
   let core=opening;
   if(egg&&core>.6&&stain[k00]>.04)blend=max(blend,clamp(stain[k00]*2.37));
   if(boba||mode==='berries'||mode==='fried'||mode==='honey'||mode==='wine'||mode==='ikura')core*=.81;
   let under=pi*4;
   if(hasInnerImg&&(core>.04||blend>.04)){
    let rx=clamp(floor(u+ax*6.5-dx*.25),0,S-1),ry=clamp(floor(v+ay*6.5-dy*.25),0,S-1);
    under=(ry*S+rx)*4
   }
   let ink=(1-core)*(1-blend)*light,tint=core*(1-blend)*light;
   let rr,gg,bb;
   if(hasInnerImg&&blend>.04){
    let glaze=clamp(.34+wet*.18);
    rr=inside[under]*tint+(inside[under]*(1-glaze)+wr*glaze)*blend;
    gg=inside[under+1]*tint+(inside[under+1]*(1-glaze)+wg*glaze)*blend;
    bb=inside[under+2]*tint+(inside[under+2]*(1-glaze)+wb*glaze)*blend
   }else{
    rr=inside[under]*tint+wr*blend;
    gg=inside[under+1]*tint+wg*blend;
    bb=inside[under+2]*tint+wb*blend
   }
   if(mode==='camera'&&core>.2){
    let shim=.5+.5*sin((x+y)*.08+now*.004);
    rr+=shim*18*core;gg+=cos((x-y)*.07)*.5*16*core;bb+=22*core
   }
   if(mode==='jelly'){rr+=pulseJ*6*a;gg+=pulseJ*14*a;bb+=pulseJ*20*a}
   if(boba&&opening>0){rr-=opening*7;gg-=opening*9;bb-=opening*6}
   if(egg&&blend>.04){
    let gleam=max(0,.2*gl+.074*fm+.05)*blend;
    gg+=gleam*112;bb+=gleam*40
   }
   if(mode==='potato'&&opening>0){let grain=sin(.18*x+.26*y+gl*4)*7*opening;rr+=grain;gg+=grain}
   if(bread&&dent>.1){let grain=fm*165*dent;rr+=grain;gg+=grain;bb+=grain}
   output[o]=source[src]*ink+rr;
   output[o+1]=source[src+1]*ink+gg;
   output[o+2]=source[src+2]*ink+bb;
   output[o+3]=max(source[src+3],255*blend)
  }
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
function drawStuckShards(c){
 if(!stuckShards.length)return;
 c.save();
 for(let s of stuckShards){
  local(c,s.x,s.y,s.rot,()=>{
   let ox=-s.w*.5-s.ox,oy=-s.h*.5-s.oy;
   let lift=(1-s.sink)*2.1;
   c.globalAlpha=.26;
   oval(c,1.6,2.2+lift,s.w*.42,s.h*.34,'#2b1608');
   c.globalAlpha=1;
   c.drawImage(s.img,ox,oy,s.w,s.h);
   if(s.gooCoat>.08){
    c.globalAlpha=min(.55,s.gooCoat*.52);
    oval(c,0,0,s.w*.34,s.h*.28,radial(c,-s.w*.08,-s.h*.08,s.w*.36,'#ffffffd0','rgba('+fill[0]+','+fill[1]+','+fill[2]+',.75)','rgba('+fill[0]+','+fill[1]+','+fill[2]+',0)'))
   }
  })
 }
 c.restore()
}
function strands(c){
 let visc=diyState.viscosity===undefined?1:diyState.viscosity;
 let baseStretch=['milk','cake','dumplings','potato','crab','honey','peach','rice','taro','jelly'].includes(mode);
 let oozeStretch=visc>=1&&['egg','chicken','tanghulu','melon','cornrib','berries','fried','ramune','ikura'].includes(mode);
 if((!baseStretch&&!oozeStretch)||!broken)return;
 let pts=[...fingers.values()],x,y,u,v,d,syrup=['potato','crab','honey'].includes(mode)||(oozeStretch&&!baseStretch);
 let col=mode==='taro'?'#c39af0de':mode==='jelly'?'#8bf6fadb':mode==='peach'?'#ff99adda':syrup?'rgba('+fill[0]+','+fill[1]+','+fill[2]+','+(visc===2?.84:.68)+')':'#fff8eada';
 if(diyState.fillHex)col='rgba('+fill[0]+','+fill[1]+','+fill[2]+','+(visc===2?.88:.8)+')';
 if(pts.length>=2){
  let [a,b]=pts;if(!a.open||!b.open||hypot(a.x-b.x,a.y-b.y)-hypot(a.startX-b.startX,a.startY-b.startY)<12)return;
  d=hypot(a.x-b.x,a.y-b.y);if(d<64||d>311)return;
  x=a.x-dxBag;y=a.y-dyBag;u=b.x-dxBag;v=b.y-dyBag
 }else if(pts.length===1&&(['taro','peach','jelly','milk','cake'].includes(mode)||visc>=1)){
  let a=pts[0];if(!a.open&&hypot(a.x-a.startX,a.y-a.startY)<32)return;
  x=216;y=216;u=a.x-dxBag;v=a.y-dyBag;
  d=hypot(u-x,v-y);if(d<36||d>260||hypot(a.x-a.startX,a.y-a.startY)<26)return
 }else return;
 let viscMul=visc===0?.65:visc===2?1.25:1;
 for(let j=-1;j<=1;j++){
  let y1=y+j*12,v1=v+j*18,w=(syrup?5.5:mode==='taro'?14:mode==='jelly'?12:16)*viscMul*(1-d/340);
  let m=(x+u)/2,n=(y1+v1)/2+d*.07+j*12;
  shape(c,[x,y1-w,'Q',m,n-w*.31,u,v1-w,u,v1+w,'Q',m,n+w*.31,x,y1+w],lin(c,x,y1,u,v1,'#fffae500',col,'#fff3ca00'));
  shape(c,[x,y1-w,'Q',m,n-w*.31,u,v1-w],null,mode==='jelly'?'#d8ffffb8':'#fff9e9b0',1.15)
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
 drawStuckShards(c);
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
 if(typeof drawToppings==='function')drawToppings(c,now);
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
 if(typeof drawShaker==='function')drawShaker(t,now)
}
let ticking=false;
function wake(){if(!ticking){ticking=true;requestAnimationFrame(frame)}}
function frame(){
 ticking=false;if(!playing())return;
 let now=Date.now(),dt=clamp(now-lastFrame,1,44);lastFrame=now;
 update(now,dt);redraw(now);
 let shardsMoving=stuckShards.some(s=>abs(s.vx)+abs(s.vy)>.05);
 let topActive=typeof hasActiveToppings==='function'&&hasActiveToppings();
 if(fingers.size||ghosts.length||pending.length||pockets.length||bubbles.length||sparkles.length||cameraFlash>0||bagTearAnim>0||mode==='jelly'||shardsMoving||topActive||now<activeUntil||now-lastAction<1420)wake()
}

const info=api.getWindowInfo?api.getWindowInfo():api.getSystemInfoSync(),W=info.windowWidth||info.screenWidth,H=info.windowHeight||info.screenHeight;
const safe=info.safeArea||{},ratio=min(2,info.pixelRatio||1);
let topInset=safe.top||info.statusBarHeight||0,lower=max(0,H-(safe.bottom||H));
try{topInset=max(topInset,api.getMenuButtonBoundingClientRect().bottom||0)}catch(_){}
screenCanvas.width=Math.round(W*ratio);screenCanvas.height=Math.round(H*ratio);
const ui=screenCanvas.getContext('2d'),U=min(W/S,(H-topInset-lower)/753),origin=(W-U*S)*.5,top=topInset/U,h=(H-lower-topInset)/U;
const cy=top+h*.48,hy=top+max(54,h*.087),fy=top+h-45,gy=cy+min(266,(fy-cy+178)*.5);
const ink='#3b2417',green='#185449',paperColor='#fff9e9',desk=layer(1,Math.round(W*1.5),Math.round(H*1.5));
let screenMode='play',hidden=false,tab=0,scroll=0,controls=new Map(),pressed='',thumbs=new Map(),longTimer,deskDark=false;
D=1.5;
ui.scale(ratio*U,ratio*U);ui.translate(origin/U,0);ui.lineJoin='round';ui.lineCap='round';
function isDark(){return typeof darkItems!=='undefined'&&darkItems.has(index)}
function getW2Order(){return typeof wave2Order!=='undefined'?wave2Order:Array.from({length:items.length-24},(_,i)=>24+i)}
function getTabIds(t){
 if(t===4)return getW2Order();
 let ids=[];for(let i=t*6;i<t*6+6&&i<24;i++)ids.push(i);return ids
}
function textAt(s,x,y,size,col=ink,song=false){
 ui.textAlign='center';ui.textBaseline='middle';ui.fillStyle=col;
 ui.font='bold '+size+'px '+(song?'"Songti SC", serif':'"Heiti SC", "PingFang SC", sans-serif');ui.fillText(s,x,y)
}
function button(x,y,w,h,on=false,active=false){
 let dark=isDark();
 ui.save();shadow(ui,5,4,0,dark?'rgba(0,0,0,.4)':'rgba(78,42,13,.27)');
 let fill=on?(dark?lin(ui,x,y-h*.5,x,y+h*.5,'#2a8a98','#124f5b'):lin(ui,x,y-h*.5,x,y+h*.5,'#3c786c','#0d483e')):(dark?'#202b47':paperColor);
 let stroke=on?(dark?'#6be8f2':'#275246'):(dark?'#6be8f266':'#d4b998');
 rect(ui,x-w*.5,y-h*.5+(active?2:0),w,h,h*.5,fill,stroke,1.2);
 ui.restore()
}
function hudButton(x,y,name){
 let dark=isDark();
 button(x,y,57,57,false,pressed===name);
 local(ui,x,y-8,0,()=>{
 let col=name==='震动'&&!level?(dark?'#8faab5':'#977c65'):(dark?'#6be8f2':green);
 if(name==='图鉴'){
 shape(ui,[-12,-8,0,-6,12,-8,12,9,0,11,-12,9,'Z','M',0,-6,0,10,'M',-8,-2,-4,-1,'M',-8,3,-4,4],null,col,2.5);
 shape(ui,[5,-6,5,1,7,-1,8,1,8,-6],'#a53627')
 }else{
 rect(ui,-6,-10,12,21,3,null,col,2.4);
 shape(ui,[-10,-6,'Q',-14,0,-10,6,'M',10,-6,'Q',14,0,10,6],null,col,2.4);
 oval(ui,0,7,1,1,col);if(!level)shape(ui,[-12,10,12,-10],null,dark?'#ff8ba7':'#983419',2.4)
 }
 textAt(name,0,21,13.8,dark?'#e9fbff':ink)
 })
}
function syncDesk(){
 let dark=isDark();
 if(dark!==deskDark){
  deskDark=dark;
  (dark&&typeof darkWood==='function'?darkWood:wood)(desk)
 }
}
function base(){syncDesk();ui.drawImage(desk.el,-origin/U,0,W/U,H/U)}
function redraw(now){
 if(hidden)return;
 if(screenMode==='album'){albumPage();return}
 let dark=isDark(),w2=getW2Order();
 base();hudButton(70,hy,'图鉴');hudButton(362,hy,'震动');
 if(index<24){
 textAt(('0'+(index+1)).slice(-2)+'  /  24',216,hy-18,15,dark?'#b8dce8':'#735038');
 shape(ui,[161,hy-18,184,hy-18,'M',248,hy-18,271,hy-18],null,dark?'#6be8f266':'#866649',1)
 }else{
 textAt('再捏一颗',171,hy-19,15,dark?'#d6f6fc':green,true);
 local(ui,233,hy-20,-.069,()=>{rect(ui,-22,-9,44,18,3,'#a33d27','#ffcf9b');textAt('第二弹',0,0,11.5,'#fffae0',true)});
 let pos=w2.indexOf(index);
 textAt(String(pos>=0?pos+1:index-23).padStart(2,'0')+' / '+w2.length,288,hy-19,13,dark?'#9adce8':'#735038',true)
 }
 let title=items[index][0],tsize=title.length>=6?26:index<24?29:31;
 textAt(title,216,hy+13,tsize,dark?'#e9fbff':ink,true);
 if(index>=24&&typeof wave2Tags!=='undefined'&&wave2Tags[index]){
  let tx=216+min(108,title.length*tsize*.52+24);
  local(ui,tx,hy+12,-.08,()=>{
   rect(ui,-18,-9,36,18,3,dark?'#30182a99':'#fff6e2d9',dark?'#ff8ba7':'#ac3820',1.2);
   textAt(wave2Tags[index],0,0,11,dark?'#ff8ba7':'#ac3820',true)
  })
 }
 ui.save();ui.translate(0,cy-216);render(ui,ui,now);ui.restore();
 textAt(hint,216,gy,17.5,dark?'#d8f7fc':ink);
 if(index>=24){textAt('震动节奏',105,gy+35,13.5,dark?'#6be8f2':green);beat(ui,253,gy+35,now)}
 button(119,fy,133,55,false,pressed==='重捏');button(302,fy,182,55,true,pressed==='下一个');
 textAt('重捏',132,fy,21,dark?'#e9fbff':ink);textAt('下一个',282,fy,21,paperColor);
 shape(ui,[329,fy,350,fy,'M',342,fy-8,350,fy,342,fy+8],null,paperColor,2.7);
 ui.beginPath();ui.arc(87,fy,9,-2.29,2.7);paint(ui,null,dark?'#6be8f2':green,2.6);shape(ui,[79,fy-10,79,fy-3,86,fy-3],null,dark?'#6be8f2':green,2.6);
 if(screenMode==='settings')panel()
}
function notify(title){if(api.showToast)api.showToast({title,icon:'none',duration:1700})}
function showHint(){}
function refresh(){redraw(Date.now());wake()}
function playing(){return screenMode==='play'&&!hidden}
function panel(){
 ui.fillStyle='rgba(41,21,7,.42)';ui.fillRect(-origin/U,0,W/U,H/U);
 rect(ui,45,cy-146,342,292,24,paperColor);
 textAt('捏捏手感',216,cy-100,25,ink,true);
 for(let i=0;i<4;i++){
 let x=102+i*76;
 if(i===level)rect(ui,x-35,cy-67,70,43,22,green);
 textAt(['关','轻柔','标准','强烈'][i],x,cy-45,17,i===level?paperColor:ink)
 }
 textAt('音效',103,cy+20,17,ink,true);
 soundChoices.forEach((name,i)=>{
 const x=178+i*76,selected=i===soundLevel;
 if(selected)rect(ui,x-35,cy-1,70,43,22,green);
 textAt(name,x,cy+20,17,selected?paperColor:ink)
 });
 button(216,cy+94,260,48,true);textAt('完成',216,cy+94,19,paperColor)
}
const tabs=['脆皮','奶糯','果香','混搭','第二弹'],gridTop=top+143;
function albumPage(){
 let dark=isDark(),w2=getW2Order(),ids=getTabIds(tab);
 base();button(61,top+41,50,50);
 shape(ui,[65,top+32,56,top+41,65,top+50],null,dark?'#6be8f2':green,2.4);
 textAt('捏捏图鉴',216,top+41,28,dark?'#e9fbff':ink,true);
 let done=tab===4?[...tried].filter(i=>i>=24&&i<items.length).length:[...tried].filter(i=>i<24).length;
 let den=tab===4?w2.length:24;
 textAt(done+' / '+den,365,top+41,15,dark?'#8beaf5':'#a33e26');
 for(let i=0;i<5;i++){
 let x=63+i*76;
 if(i===tab)rect(ui,x-36,top+86,72,43,22,dark?'#1f7784':green);
 textAt(tabs[i],x,top+107,17,tab===i?'white':(dark?'#bcdde6':ink))
 }
 ui.save();ui.beginPath();ui.rect(0,gridTop,S,H/U-gridTop);ui.clip();
 for(let j=0;j<ids.length;j++){
 let id=ids[j],x=36+j%2*184,y=gridTop+floor(j/2)*239-scroll;
 if(y+235<gridTop||y>H/U)continue;
 let cardDark=typeof darkItems!=='undefined'&&darkItems.has(id);
 let cardBg=dark?'#1c263e':paperColor;
 let cardStroke=id===index?(dark?'#6be8f2':green):(dark?'#6be8f244':'#cead89');
 rect(ui,x+2,y+2,173,228,14,cardBg,cardStroke,id===index?3:1);
 if(cardDark)rect(ui,x+6,y+12,165,165,10,'#171e31');
 if(!thumbs.has(id))thumbs.set(id,thumbnail(id));
 ui.drawImage(thumbs.get(id),x+3,y+12,171,171);
 if(id>=24&&typeof wave2Tags!=='undefined'&&wave2Tags[id]){
  local(ui,x+148,y+22,.08,()=>{
   rect(ui,-18,-9,36,18,3,dark?'#281626cc':'#fff8e6ea',dark?'#ff8ba7':'#ac3820',1);
   textAt(wave2Tags[id],0,0,10.5,dark?'#ff9ab2':'#ac3820',true)
  })
 }
 textAt(items[id][0],x+88,y+206,15.5,id===index?(dark?'#6be8f2':green):(dark?'#e9fbff':ink),true);
 if(tried.has(id)){
 oval(ui,x+160,y+206,9,9,'#a93822');
 shape(ui,[x+155,y+206,x+159,y+210,x+165,y+202],null,'white',1.7)
 }
 }
 ui.restore()
}
function selectTab(t){
 if(t!==tab)for(let [id,el] of thumbs){if(el.dispose)el.dispose();thumbs.delete(id)}
 tab=t;scroll=0;albumPage()
}
function setLevel(i){
 level=i;write('level',i);failed=false;stopFeedback();buzz(.68);
 if(douyin&&level>1){
 let profile=level;
 setTimeout(()=>{if(!hidden&&level===profile&&screenMode==='settings')buzz(.46)},102);
 if(level===3)setTimeout(()=>{if(!hidden&&level===profile&&screenMode==='settings')buzz(.55)},179)
 }
 redraw(Date.now())
}
function command(x,y){
 if(screenMode==='settings')return '设置';
 if(screenMode==='album')return '图鉴页';
 if(abs(y-hy)<40)return x<115?'图鉴':x>317?'震动':'';
 if(abs(y-fy)<39)return x<191?'重捏':'下一个';
 return ''
}
function action(name,x,y){
 if(name==='图鉴'){cancelAll();screenMode='album';selectTab(index>=24?4:floor(index/6))}
 else if(name==='图鉴页'){
 if(y<top+78&&x<104){screenMode='play';refresh()}
 else if(y>=top+80&&y<gridTop)selectTab(clamp(Math.round((x-63)/76),0,4));
 else if(y>=gridTop&&x>31&&x<398){
 let ids=getTabIds(tab);
 let j=floor((y-gridTop+scroll)/239)*2+(x>216?1:0);
 if(j>=0&&j<ids.length){screenMode='play';startGame(ids[j])}
 }
 }else if(name==='设置'){
 if(y<cy-146||y>cy+65){screenMode='play';refresh()}
 else if(abs(y-cy+45)<26)setLevel(clamp(Math.round((x-102)/76),0,3));
 else if(abs(y-cy-20)<26&&x>=140&&x<368)setSound(Math.round((x-178)/76))
 }else if(name==='震动'){setLevel(level?0:2);notify(level?'震动已开启 · 长按调整手感':'震动已关闭 · 长按调整手感')}
 else if(name==='重捏'||name==='下一个'){
 let w2=getW2Order(),order=[...w2,...Array.from({length:24},(_,i)=>i)],pos=order.indexOf(index);
 startGame(name==='重捏'?index:order[(pos+1)%order.length]);prime();sfx('down',.48);buzz(.34)
 }
 redraw(Date.now())
}
function touches(e,phase){
 let changed=e.changedTouches||e.touches||[];
 for(let a of changed){
 let id=a.identifier==null?0:a.identifier,x=((a.clientX==null?a.pageX:a.clientX)-origin)/U,y=(a.clientY==null?a.pageY:a.clientY)/U;
 let ctrl=controls.get(id);
 if(phase===0){
 let name=command(x,y);
 if(!name){if(playing())press(id,x,y-cy+216,a.force||.5);continue}
 ctrl={x,y,name,scroll};controls.set(id,ctrl);pressed=name;
 if(name==='震动')longTimer=setTimeout(()=>{if(!ctrl.moved&&controls.has(id)){ctrl.held=true;cancelAll();screenMode='settings';redraw(Date.now())}},480);
 redraw(Date.now())
 }else if(ctrl){
 if(hypot(ctrl.x-x,ctrl.y-y)>10)ctrl.moved=true;
 if(phase===1&&ctrl.name==='图鉴页'&&ctrl.y>gridTop){
 let rows=Math.ceil(getTabIds(tab).length/2);
 scroll=clamp(ctrl.scroll+ctrl.y-y,0,max(0,rows*239-(top+h-gridTop)+14));albumPage()
 }
 if(phase>=2){
 clearTimeout(longTimer);controls.delete(id);pressed='';
 if(phase===2&&!ctrl.moved&&!ctrl.held&&ctrl.name===command(x,y))action(ctrl.name,x,y);
 else redraw(Date.now())
 }
 }else{
 if(phase!==3&&Number.isFinite(x+y))move(id,x,y-cy+216,a.force||.5);
 if(phase>=2)lift(id,phase===3)
 }
 }
 if(phase===3){cancelAll();controls.clear();clearTimeout(longTimer);wake()}
}
api.onTouchStart(e=>touches(e,0));api.onTouchMove(e=>touches(e,1));api.onTouchEnd(e=>touches(e,2));api.onTouchCancel(e=>touches(e,3));
api.onHide(()=>{hidden=true;clearTimeout(longTimer);controls.clear();pressed='';cancelAll()});
api.onShow(()=>{hidden=false;if(scene){redraw(Date.now());wake()}});
wood(desk);startGame(0);prime()

})();
