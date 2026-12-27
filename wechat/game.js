'use strict';
(function(){
const douyin=false;
const soundLength={"bite":533,"bite1":460,"bread":582,"bread1":553,"carapace":558,"carapace1":709,"citrus":521,"citrus1":588,"cream":468,"cream1":489,"crisp":231,"crisp1":240,"crumb":442,"crumb1":460,"crust":382,"crust1":342,"crystal":260,"crystal1":271,"down":167,"down1":227,"fizz":431,"fizz1":696,"flake":607,"flake1":512,"foam":240,"foam1":260,"fruit":491,"fruit1":553,"honey":634,"honey1":362,"ice":571,"ice1":552,"jelly":271,"jelly1":260,"juice":527,"juice1":616,"milk":488,"milk1":406,"mochi":684,"mochi1":580,"nut":532,"nut1":442,"pearl":362,"pearl1":561,"peel":643,"peel1":559,"pop":305,"pop1":293,"puff":344,"puff1":446,"shell":404,"shell1":413,"slime":260,"slime1":251,"snap":370,"snap1":417,"sparkle":271,"sparkle1":260,"squish":563,"squish1":635,"stretch":701,"stretch1":662,"syrup":271,"syrup1":280,"tea":471,"tea1":446,"up":213,"up1":220,"wax":220,"wax1":231,"yolk":539,"yolk1":555};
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
const INV32=1/4294967296;
function noise(x,y){
 let i=floor(x),j=floor(y),u=x-i,v=y-j,k=(j*256+i)&65535;
 u*=u*(3-2*u);v*=v*(3-2*v);
 return (table[k]*(1-u)+table[k+1&65535]*u)*(1-v)+(table[k+256&65535]*(1-u)+table[k+257&65535]*u)*v
}
// Precomputed tileable 256×256 grain LUTs using periodic octave freqs (never touches rand()/seed).
const roughFine=new Float32Array(65536),roughCoarse=new Float32Array(65536),roughSum=new Float32Array(65536);
(function(){
 const f1=154/256,c1=36/256,c2=13/256,c3=6/256;
 for(let y=0,k=0;y<256;y++){
  let yf=y*f1,yc1=y*c1,yc2=y*c2,yc3=y*c3;
  for(let x=0;x<256;x++,k++){
   let f=.8*noise(x*f1,yf),co=.77*noise(x*c1,yc1)+.82*noise(x*c2,yc2)+.9*noise(x*c3,yc3);
   roughFine[k]=f;roughCoarse[k]=co;roughSum[k]=f+co
  }
 }
})();
function fastNoise(x,y){
 let sx=x+65536,sy=y+65536,i=sx|0,j=sy|0,u=sx-i,v=sy-j,k=((j&255)<<8)|(i&255);
 u*=u*(3-2*u);v*=v*(3-2*v);
 let a=table[k],b=table[(k+1)&65535],c0=table[(k+256)&65535],d0=table[(k+257)&65535];
 let e=a+(b-a)*u;return e+(c0+(d0-c0)*u-e)*v
}
function layer(scale=1,w=S,h=S){
 const cw=Math.round(w*scale),ch=Math.round(h*scale);
 let el=makeCanvas(cw,ch);el.width=cw;el.height=ch;
 let c=el.getContext('2d');c.scale(scale,scale);return {el,c,scale}
}
function pixels(c,w,h){
 if(c.createImageData)return c.createImageData(w,h);
 return c.getImageData(0,0,w,h)
}
function wood(l){
 let {el,c}=l,w=el.width,h=el.height,im=pixels(c,w,h),d=im.data;
 let invW=1/w,invH=1/h,aspect=w<h?w*invH:1,ws=(seed^0x51a7beef)>>>0;
 for(let y=0,k=0;y<h;y++){
  let b=y*invH,bt=b*920,dyL=(b-.33)*(b-.33),dyE=(b-.5)*(b-.5),edgeB=1-b*6;
  for(let x=0;x<w;x++,k+=4){
   let nx=x*invW,a=x*invH,s=a*920,t=bt-.35*s;
   let i1=s/260|0,j1=t/80|0,u1=s/260-i1,v1=t/80-j1,k1=(j1*256+i1)&65535;
   if(u1<0){i1--;u1++}if(v1<0){j1--;v1++}k1=(j1*256+i1)&65535;
   u1*=u1*(3-2*u1);v1*=v1*(3-2*v1);
   let n1=(table[k1]*(1-u1)+table[k1+1&65535]*u1)*(1-v1)+(table[k1+256&65535]*(1-u1)+table[k1+257&65535]*u1)*v1;
   t+=6*n1+3*sin(t*.045+s*.007);
   ws=(Math.imul(1664525,ws)+1013904223)>>>0;
   let grain=8*fastNoise(s*.01,t*.1)+5*fastNoise(s*.0416667,t*.8333333)+6*fastNoise(s*.1666667,t)+ws*INV32*6-3+12*fastNoise(s*.0041667,t*.0111111);
   let lx=(nx-.36)*aspect,ex=(nx-.5)*.8;
   let lraw=1.1-1.35*sqrt(lx*lx+dyL);
   let light=lraw<0?0:lraw>1?1:lraw;
   let eraw=sqrt(ex*ex+dyE)-.35;
   let edge=eraw<0?0:eraw>1?64:eraw*64;
   let braw=edgeB-(.62-nx)*.68;
   let bshade=braw<0?0:braw>1?1:braw;
   let shade=grain-edge+33*light-57*bshade*bshade;
   d[k]=224+shade;d[k+1]=184+shade+6*light;d[k+2]=148+shade+12*light;d[k+3]=255;
  }
 }
 c.putImageData(im,0,0)
}
function darkWood(l){
 let {el,c}=l,w=el.width,h=el.height,im=pixels(c,w,h),d=im.data;
 let invW=1/w,invH=1/h,aspect=w<h?w*invH:1,ws=(seed^0x2c1b3c6d)>>>0;
 for(let y=0,k=0;y<h;y++){
  let ny=y*invH,bt=ny*920,ry=(ny-.46)*1.35,ry2=ry*ry,cy=(ny-.44)*1.65,cy2=cy*cy;
  let rmy=ny-.28,rmy2=rmy*rmy,vy=(ny-.5)*.9,vy2=vy*vy;
  for(let x=0;x<w;x++,k+=4){
   let nx=x*invW,a=x*invH,s=a*920,t=bt-.22*s;
   ws=(Math.imul(1664525,ws)+1013904223)>>>0;
   let grain=3.5*fastNoise(s*.0083333,t*.0714286)+2.5*fastNoise(s*.0357143,t*.4166667)+3*fastNoise(s*.0045455,t*.0090909)+ws*INV32*2-1;
   let rx=(nx-.5)*aspect*1.65,graw=1-sqrt(rx*rx+ry2)*1.05;
   let glow=graw<0?0:graw>1?1:graw*graw;
   let cx=(nx-.48)*aspect*2.1,craw=1-sqrt(cx*cx+cy2);
   let cyan=craw<0?0:craw>1?1:craw*craw;
   let rmx=(nx-.38)*aspect,rraw=1-1.6*sqrt(rmx*rmx+rmy2);
   let rim=rraw<0?0:rraw>1?1:rraw;
   let vx=(nx-.5)*.92,vraw=sqrt(vx*vx+vy2)-.3;
   let vig=vraw<0?0:vraw>1?28:vraw*28;
   let lift=glow*14+rim*6+grain-vig;
   d[k]=20+lift+cyan*6;
   d[k+1]=25+lift*1.12+cyan*26;
   d[k+2]=40+lift*1.28+cyan*34+glow*10;
   d[k+3]=255;
  }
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
function roughen(l,intensity,coarse=1,skipPut=false){
 let {el,c,scale}=l,w=el.width,im=c.getImageData(0,0,w,w),d=im.data;
 if(!intensity)return d;
 let invScale=1/scale,rs=(seed^0x9e3779b9)>>>0,ux=new Uint8Array(w);
 let half=-.5*intensity,rMul=intensity*INV32,cMul=intensity*coarse;
 for(let x=0;x<w;x++)ux[x]=(x*invScale|0)&255;
 if(coarse===1){
  for(let y=0,k=0;y<w;y++){
   let rowV=((y*invScale|0)&255)<<8;
   for(let x=0;x<w;x++,k+=4){
    if(!d[k+3])continue;
    rs=(Math.imul(1664525,rs)+1013904223)>>>0;
    let n=half+rs*rMul+intensity*roughSum[rowV|ux[x]];
    d[k]+=n;d[k+1]+=n;d[k+2]+=n*.94
   }
  }
 }else{
  for(let y=0,k=0;y<w;y++){
   let rowV=((y*invScale|0)&255)<<8;
   for(let x=0;x<w;x++,k+=4){
    if(!d[k+3])continue;
    rs=(Math.imul(1664525,rs)+1013904223)>>>0;
    let idx=rowV|ux[x];
    let n=half+rs*rMul+intensity*roughFine[idx]+cMul*roughCoarse[idx];
    d[k]+=n;d[k+1]+=n;d[k+2]+=n*.94
   }
  }
 }
 if(!skipPut)c.putImageData(im,0,0);
 return d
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
// Edges have independent contours. Precomputed 4×101 LUT avoids per-frame trig.
const _edgeX=new Float32Array(404),_edgeY=new Float32Array(404);
(function(){
 for(let k=0;k<4;k++){
  const base=k*101;
  for(let i=0;i<=100;i++){
   let t=i*.01,u=sin(t*Math.PI),n=2.8*sin(14*t+k)+1.8*sin(24*t+5*k)+.6*sin(47*t);
   if(k===0){_edgeX[base+i]=23+386*t;_edgeY[base+i]=29-10*t+u*(16+6*sin(t*5))+n*u}
   else if(k===1){_edgeX[base+i]=409-8*t-u*(18+9*sin(t*8)+7*sin(t*15))+n*u;_edgeY[base+i]=19+377*t}
   else if(k===2){_edgeX[base+i]=401-367*t;_edgeY[base+i]=396+14*t-u*(8+3*cos(t*9))+n*u}
   else{_edgeX[base+i]=34-11*t+u*(13+8*sin(t*9)+5*sin(t*16))+n*u;_edgeY[base+i]=410-381*t}
  }
 }
})();
function edge(k,t){
 const kk=k===0?0:k===1?101:k===2?202:303;
 const f=(t<0?0:t>1?1:t)*100,i=Math.round(f);
 return [_edgeX[kk+i],_edgeY[kk+i]]
}
function trace(c,offset=0,k0=0,k1=4,steps){
 const n=steps||((typeof mini!=='undefined'&&mini)?14:100),z=offset/190;
 c.beginPath();
 for(let k=k0;k<k1;k++){
  const base=k*101;
  for(let i=0;i<=n;i++){
   const idx=base+Math.round(i*100/n);
   let x=_edgeX[idx],y=_edgeY[idx];
   if(z){x+=(216-x)*z;y+=(216-y)*z}
   if(k===k0&&!i)c.moveTo(x,y);else c.lineTo(x,y)
  }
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
const pouchCache=new Map();
function renderPouch(back,front){
 let c=back.c;
 c.save();trace(c,0,0,4,100);shadow(c,15,23,21,'rgba(97,45,15,.49)');paint(c,'#fff8f0a1');clearSh(c);
 c.clip();c.fillStyle=lin(c,32,90,380,366,'#fffef58f','#e1cfc03b','#ffffff68','#bfad9a4b');c.fillRect(0,0,S,S);
 for(let k=0;k<4;k++){
  for(let i=0;i<20;i++){
   let [x,y]=edge(k,rand());fold(c,x,y,Math.atan2(216-y,216-x)+range(-.8,.8),range(28,117),range(3,23),range(.15,.61))
  }
 }
 c.restore();
 c=front.c;c.save();trace(c,0,0,4,100);c.clip();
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
 trace(c,off,k,k+1,100);paint(c,null,col,w)}
 for(let i=1;i<126;i++){
  let [x,y]=edge(k,i/126),h=top?.091:.029;
  x+=(216-x)*h;y+=(216-y)*h;
  oval(c,x,y,top?.94:.64,.63,'#796e6485')
 }}
 // Soft studio specular gloss ribbons & delicate inner Fresnel rim highlights.
 local(c,128,118,-.62,()=>{shape(c,[-150,-28,'Q',0,-18,155,-26,155,-4,'Q',0,10,-150,-6,'Z'],lin(c,0,-28,0,6,'#ffffff00','#ffffff2a','#ffffff0c','#ffffff00'))});
 local(c,308,292,-.58,()=>{shape(c,[-135,-16,'Q',0,-8,140,-18,140,8,'Q',0,16,-135,4,'Z'],lin(c,0,-18,0,12,'#ffffff00','#e8f7ff1e','#ffffff08','#ffffff00'))});
 trace(c,16,0,4,100);paint(c,null,'#ddf2ff28',9);
 trace(c,11,0,4,100);paint(c,null,'#ffffff52',4.2);
 c.restore();trace(c,0,0,4,100);paint(c,null,'#fffefaec',2.5);trace(c,3,0,4,100);paint(c,null,'#ffffff8c',1.1);
 for(let k=0;k<4;k++){
 for(let i=0;i<29;i++){
 let [x,y]=edge(k,rand()),q=range(.02,.17);
 shine(c,x+(216-x)*q,y+(216-y)*q,range(7,30),range(2,6),range(.22,.83),Math.atan2(216-y,216-x)+range(-.4,.4))
 }
 }
 if(D>1&&c.filter!==undefined){
 let copy=layer(D);copy.c.drawImage(front.el,0,0,S,S);
 c.clearRect(0,0,S,S);c.filter='blur(1.35px)';c.drawImage(copy.el,0,0,S,S);c.filter='none';
 if(copy.el.dispose)copy.el.dispose()
 }
}
function pouch(back,front){
 const sc=back.scale||1,key=Math.round(sc*100);
 if(typeof makeCanvas==='function'){
  let cached=pouchCache.get(key);
  if(!cached){
   const prevSeed=seed;seed=202509;
   const bBuf=layer(sc),fBuf=layer(sc);
   renderPouch(bBuf,fBuf);
   seed=prevSeed;
   cached={back:bBuf,front:fBuf};
   pouchCache.set(key,cached)
  }
  back.c.save();back.c.setTransform(1,0,0,1,0,0);back.c.drawImage(cached.back.el,0,0);back.c.restore();
  front.c.save();front.c.setTransform(1,0,0,1,0,0);front.c.drawImage(cached.front.el,0,0);front.c.restore();
  return
 }
 renderPouch(back,front)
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
 let light=[1,4,12,14,17,23,24,28,34,37].includes(id)||(typeof extraMeta!=='undefined'&&!!(extraMeta[id]&&extraMeta[id].lightLabel));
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
 const hasImg = !!(diy && diy.shellImg);
 const rgb = diy && diy.shellHex ? _parseDiyHex(diy.shellHex) : null;

 // Fast path when no shell image or color tint is active.
 if (!hasImg && !rgb) {
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, w, h);
  if (baseFoodEl) c.drawImage(baseFoodEl, 0, 0, w, h);
  c.restore();
  return c.getImageData(0, 0, w, h).data;
 }

 c.save();
 c.setTransform(1, 0, 0, 1, 0, 0);
 c.globalAlpha = 1;
 c.globalCompositeOperation = 'source-over';
 c.clearRect(0, 0, w, h);
 if (baseFoodEl) c.drawImage(baseFoodEl, 0, 0, w, h);

 if (hasImg) {
  c.globalCompositeOperation = 'source-atop';
  _drawCoverImage(c, diy.shellImg, 0, 0, w, h);

  // Subtle inset 3D studio lighting keeps imported photos sculptural with zero white edge bleed.
  c.globalAlpha = 1;
  c.fillStyle = radial(
   c, w * 0.34, h * 0.30, w * 0.42,
   'rgba(255,248,232,0.18)', 'rgba(255,242,218,0.04)', 'rgba(255,242,218,0)'
  );
  c.fillRect(0, 0, w, h);

  c.fillStyle = radial(
   c, w * 0.70, h * 0.74, w * 0.56,
   'rgba(36,18,8,0.26)', 'rgba(36,18,8,0.09)', 'rgba(36,18,8,0)'
  );
  c.fillRect(0, 0, w, h);

  c.fillStyle = lin(
   c, w * 0.18, h * 0.16, w * 0.84, h * 0.86,
   'rgba(255,248,236,0.09)', 'rgba(255,255,255,0)', 'rgba(32,14,5,0.20)'
  );
  c.fillRect(0, 0, w, h);

  // Soft inset specular sheen kept well clear of silhouette edges.
  shine(c, w * 0.36, h * 0.30, w * 0.12, h * 0.036, 0.18, -0.52);
  shine(c, w * 0.65, h * 0.70, w * 0.09, h * 0.026, 0.06, -0.52);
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

  // Preserve warm inset highlight bounce without washing edges chalky white.
  c.globalAlpha = 1;
  c.fillStyle = radial(
   c, w * 0.34, h * 0.29, w * 0.36,
   'rgba(255,248,236,0.14)', 'rgba(255,244,228,0.03)', 'rgba(255,244,228,0)'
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
   c, S * 0.36, S * 0.32, S * 0.50,
   'rgba(255,250,242,0.08)', 'rgba(255,250,242,0.01)', 'rgba(28,12,6,0.11)'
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

  // Rich inner slime depth sheen without pale edge wash.
  c.globalAlpha = 1;
  c.fillStyle = radial(
   c, S * 0.37, S * 0.33, S * 0.48,
   'rgba(255,250,242,0.10)', 'rgba(255,250,242,0.02)', 'rgba(24,10,4,0.14)'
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
 oval(c,.34,.36,.52,.44,radial(c,.34,.36,.52,'rgba(255,244,218,.08)','rgba(255,255,255,0)'));
 oval(c,0,0,1,1,null,'rgba(32,16,8,.08)',min(.045,1.2/max(rx,ry)));
 shine(c,-.37,-.51,.39,.145,spec);shine(c,.71,-.22,.12,.29,spec*.56,.3)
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
 shape(c,[0,1,'Q',49,-4,90,0],null,'#e4ec9192',1.5);
 for(let i=1;i<=4;i++){
  let vx=i*17,vl=8+sin(i*.7)*7;
  shape(c,[vx,0,'Q',vx+5,-vl*.5,vx+10,-vl,'M',vx,0,'Q',vx+5,vl*.5,vx+10,vl],null,'#e4ec9158',.85);
 }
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
 dust(c,x,y,r,340,['#823905','#fff2bc','#e09631'],2.3);
 for(let i=0;i<22;i++){let a=range(0,TAU),d=r*sqrt(rand())*.9;oval(c,x+cos(a)*d,y+sin(a)*d,range(.8,1.8),range(.6,1.3),'#fff9dc99',null,0,range(0,TAU))}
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
 for(let i=0;i<365;i++)oval(c,range(-154,155),range(-118,118),range(.16,1.2),range(.2,.9),'#28504d23');
 for(let i=0;i<24;i++)oval(c,range(-124,110),range(-84,84),range(.8,1.9),range(.8,1.5),'#e8fff644')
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
 c.save();oval(c,216,220,148,139);c.clip();
 for(let i=0;i<110;i++){let a=range(0,TAU),r=sqrt(rand())*136;oval(c,216+cos(a)*r,220+sin(a)*r*.94,1.3,1.3,pick(['#ffdf8a38','#9e3b0030']))}
 c.restore();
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
    oval(c,-10,-27,2.8,2,'#ffffffff');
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
 default: if(typeof drawExtraFood==='function'&&typeof extraMeta!=='undefined'&&extraMeta[id]){texture=drawExtraFood(c,b,id);break}
 }
 return texture
}

// Mode, breaking sound, motion sound, yield time (ms), contact radius,
// permanent displacement, spring compliance, lateral flow, guidance.
const recipes=[
 ['egg','shell','yolk',178,56,.25,.36,1,'沿裂缝挤，把流心推开'],
 ['bar','snap','cream',134,44,.43,.38,.34,'把薄巧和奶芯一起向中间推'],
 ['bun','foam','bread',210,67,.43,.95,.12,'按扁面包，松开看它慢慢鼓起来'],
 ['fried','puff','slime',238,50,.38,.58,1.25,'顺着蛋白推开蛋黄'],
 ['icing','snap','bread',189,42,.47,.66,.24,'压扁面包圈，揉开开心果馅'],
 ['spiral','flake','crumb',170,47,.29,.52,.19,'沿着酥皮的纹路慢慢揉'],
 ['sticks','milk','cream',161,44,.65,.81,.39,'把牛乳棒揉成一团'],
 ['milk','milk','stretch',136,72,.67,1.05,.08,'双指合拢，再慢慢拉出奶丝'],
 ['cake','mochi','stretch',195,62,.84,.99,0,'拉开年糕，看看红豆被带到哪里'],
 ['coconut','milk','cream',157,36,.53,.94,.17,'把椰奶小方推到一起'],
 ['curd','squish','slime',178,50,.65,.91,.62,'把橙粒揉进牛奶里'],
 ['dumplings','mochi','stretch',195,47,.65,1.18,0,'捏住两边，慢慢拉长'],
 ['citrus','citrus','juice',201,48,.41,.72,1.5,'顺着橘瓣挤出果汁'],
 ['apple','bite','juice',170,37,.23,.51,.66,'向外掰开苹果片'],
 ['potato','peel','syrup',190,53,.33,.54,.33,'双指慢慢拉出糖丝'],
 ['rice','squish','stretch',174,45,.64,.84,.41,'把芒果揉进糯米里'],
 ['halves','fruit','juice',235,56,.59,.82,1.02,'把两瓣黄桃向中间推'],
 ['nuts','nut','crumb',205,51,.08,.29,0,'剥开下一颗栗子'],
 ['tea','pop','tea',105,23,.29,.67,.68,'找到下一颗珍珠'],
 ['wine','puff','tea',181,34,.34,.69,.74,'把圆子和酒酿揉在一起'],
 ['soup','squish','slime',163,58,.57,.92,.85,'沿袋子推开浓汤'],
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
 ['chicken','crisp','cream',170,56,.34,.52,.92,'蛋黄酱挤出来了'],
 ['tanghulu','snap','juice',155,46,.32,.46,.95,'两串一起往上捏'],
 ['melon','ice','juice',175,50,.28,.55,1.08,'再捏开冰镇西瓜'],
 ['lotus','flake','crumb',165,48,.18,.42,0,'搓成一桌酥皮'],
 ['ikura','pop','juice',110,20,.14,.40,.82,'换双指，连着爆'],
 ['cornrib','bite','squish',175,46,.42,.62,.64,'排骨也能捏'],
 ['taro','flake','syrup',165,54,.62,.96,.38,'看看芋泥能拉多长'],
 ['ramune','ice','sparkle',150,56,.25,.78,1.25,'听，气泡还在响'],
 ['camera','wax','crumb',165,48,.16,.38,0,'再捏两只猫耳'],
 ['jelly','jelly','slime',135,60,.12,1.25,0,'你最想捏哪一个？']
].map(([mode,hit,rub,delay,radius,memory,flex,flow,tip])=>({mode,hit,rub,delay,radius,memory,flex,flow,tip}));
let zones=null;
function zone(x,y,r,rY=r){
 if(zones)zones.push({x,y,r,rY,burst:false})
}
function locateRegions(id){
 if(id>=42&&typeof locateExtraRegions==='function'){locateExtraRegions(id);return}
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
 if(id>=42&&typeof drawExtraInterior==='function')return drawExtraInterior(id);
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
 const cols=id===35?['#fff5f8a6','#b9738c48','#f2ccd980','#7d425a30']:['#8d480647','#fffadc91','#6e410828','#fffdc34d'];
 const ax=id===14?5:1.4,useEl=typeof c.ellipse==='function',ca=cos(-.62),sa=sin(-.62);
 const count=2200,per=count/cols.length;
 if(useEl){
  for(let ci=0;ci<cols.length;ci++){
   c.fillStyle=cols[ci];c.beginPath();
   for(let i=0;i<per;i++){
    let x=range(48,380),y=range(63,375),r=range(.5,2.2),rx=r*ax;
    c.moveTo(x+rx*ca,y+rx*sa);c.ellipse(x,y,rx,r,-.62,0,TAU)
   }
   c.fill()
  }
 }else{
  for(let i=0;i<count;i++){
   let x=range(48,380),y=range(63,375),r=range(.5,2.2),rx=r*ax;
   c.fillStyle=cols[i&3];c.fillRect(x-rx*.7,y-r*.7,rx*1.4,r*1.4)
  }
 }
 }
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
 let d=roughen(a,[33,34,36,39,40,41].includes(id)?8:id===0?17:24,.75,true);
 if(a.el.dispose)a.el.dispose();return d
}

// Shared registry and 35-template 2.5D procedural renderer for extra squishies (ids 42..299 + custom DIY >= 300).
const BUILTIN_COUNT = 300;
const extraMeta = Object.create(null);

function seriesIds(k){
 return Object.keys(extraMeta).map(Number).filter(id=>extraMeta[id].series===k).sort((a,b)=>a-b);
}

const CATALOG_SERIES = [
 { key: 'all', label: '全部', ids: () => Array.from({ length: items.length }, (_, i) => i) },
 { key: 'diy', label: '我的DIY', ids: () => seriesIds('diy') },
 { key: 'second', label: '第二弹', ids: () => [...wave2Order] },
 { key: 'dimsum', label: '广式茶点', ids: () => seriesIds('dimsum') },
 { key: 'hotpot', label: '火锅串串', ids: () => seriesIds('hotpot') },
 { key: 'western', label: '西餐披萨', ids: () => seriesIds('western') },
 { key: 'chinesesweet', label: '中式酥点', ids: () => seriesIds('chinesesweet') },
 { key: 'cosmos', label: '宇宙秘境', ids: () => seriesIds('cosmos') },
 { key: 'japanese', label: '日料和果子', ids: () => seriesIds('japanese') },
 { key: 'icecream', label: '雪糕冰棒', ids: () => seriesIds('icecream') },
 { key: 'snacks', label: '零食饼干', ids: () => seriesIds('snacks') },
 { key: 'treasure', label: '奇幻宝石', ids: () => seriesIds('treasure') },
 { key: 'bakery', label: '甜品烘焙', ids: () => seriesIds('bakery') },
 { key: 'drinks', label: '茶饮冰品', ids: () => seriesIds('drinks') },
 { key: 'street', label: '夜市小吃', ids: () => seriesIds('street') },
 { key: 'fruits', label: '鲜果冻脆', ids: () => seriesIds('fruits') },
 { key: 'cute', label: '萌物手作', ids: () => seriesIds('cute') },
 { key: 'fantasy', label: '梦幻夜光', ids: () => seriesIds('fantasy') },
 { key: 'crispy', label: '脆皮', ids: () => [0,1,2,3,4,5] },
 { key: 'creamy', label: '奶糯', ids: () => [6,7,8,9,10,11] },
 { key: 'fruity', label: '果香', ids: () => [12,13,14,15,16,17] },
 { key: 'mix', label: '混搭', ids: () => [18,19,20,21,22,23] }
];

function getSeriesForItem(id){
 for(let s of CATALOG_SERIES){
  if(s.key==='all')continue;
  if(s.ids().includes(id))return s;
 }
 return CATALOG_SERIES[1];
}

function registerExtraItems(list){
 if(!Array.isArray(list))return;
 for(let s of list){
  items[s.id]=[s.name,s.bagTitle||s.name,s.bagSubtitle||'SQUISHY',s.bagStamp||s.tag,s.prompt||'按压捏开试试',s.fill||'ffd170'];
  recipes[s.id]={mode:s.mode,hit:s.hit,rub:s.rub,delay:s.delay||165,radius:s.radius||48,memory:s.memory??.38,flex:s.flex??.68,flow:s.flow??.65,tip:s.tip||s.prompt};
  extraMeta[s.id]=s;
  wave2Tags[s.id]=s.tag;
  if(s.noPouch)noPouch.add(s.id);else noPouch.delete(s.id);
  if(s.unbaggable)unbaggable.add(s.id);else unbaggable.delete(s.id);
  if(s.dark)darkItems.add(s.id);else darkItems.delete(s.id);
 }
}

function diyHex(raw,fallback='f2c98e'){
 const m=String(raw||'').trim().replace(/^#/,'');
 return /^[0-9a-fA-F]{6}$/.test(m)?m.toLowerCase():fallback;
}
function diyShift(hex,amt){
 const h=diyHex(hex),r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);
 const t=amt>=0?255:0,f=abs(amt);
 const c=v=>clamp(Math.round(v+(t-v)*f),0,255).toString(16).padStart(2,'0');
 return '#'+c(r)+c(g)+c(b);
}
function diyLuma(hex){
 const h=diyHex(hex);
 return (parseInt(h.slice(0,2),16)*299+parseInt(h.slice(2,4),16)*587+parseInt(h.slice(4,6),16)*114)/1000;
}
function customShapeSpec(shapeKey){
 const map={
  round:['daifuku','custom-round'],
  brick:['layeredBrick','custom-brick'],
  donut:['tartBowl','custom-donut'],
  heart:['ribbonBow','custom-heart'],
  bear:['cuteFace','bear'],
  crystal:['crystalCluster','custom-crystal']
 };
 return map[shapeKey]||map.round;
}
function customShellSpec(shellStyle){
 if(shellStyle==='sugar')return {mode:'egg',hit:'crystal',rub:'sparkle',tag:'糖衣',delay:145,texture:5};
 if(shellStyle==='cookie')return {mode:'chicken',hit:'crisp',rub:'crumb',tag:'脆皮',delay:165,texture:17};
 return {mode:'egg',hit:'wax',rub:'slime',tag:'爆浆',delay:160,texture:10};
}
function registerCustomSlime(cfg={}){
 const id=(typeof cfg.id==='number'&&cfg.id>=BUILTIN_COUNT)?Math.floor(cfg.id):max(BUILTIN_COUNT,items.length);
 const name=(String(cfg.name||'我的史莱姆').trim()||'我的史莱姆').slice(0,10);
 const shapeKey=cfg.shapeKey||'round';
 const shellStyle=cfg.shellStyle||'wax';
 const [shape,decor]=customShapeSpec(shapeKey);
 const sh=customShellSpec(shellStyle);
 const sHex=diyHex(cfg.shellHex,'f2c98e');
 const fHex=diyHex(cfg.fillHex,'ff8db0');
 const f2Hex=cfg.fillHex2?diyHex(cfg.fillHex2,''):'';
 const vis=[0,1,2].includes(Number(cfg.viscosity))?Number(cfg.viscosity):1;
 const bagged=!!cfg.bagged;
 const dark=!!cfg.dark;
 const sparkles=!!cfg.sparkles;
 const prompt=shellStyle==='sugar'?'轻轻敲裂脆糖壳':shellStyle==='cookie'?'捏碎酥脆饼皮':'按开脆壳挤出内芯';
 const tip=f2Hex?'双指揉开双色混馅':'慢慢拉开丝滑内芯';
 const spec={
  id,series:'diy',name,bagTitle:name,bagSubtitle:'CUSTOM DIY',bagStamp:sh.tag,tag:sh.tag,
  prompt,tip,fill:fHex,fill2:f2Hex,shellHex:sHex,shapeKey,shellStyle,viscosity:vis,
  bagged,thread:cfg.thread||'none',bubbles:[0,1,2].includes(Number(cfg.bubbles))?Number(cfg.bubbles):0,
  mode:sh.mode,hit:sh.hit,rub:sh.rub,delay:sh.delay,radius:52,
  memory:vis===2?.52:vis===0?.24:.38,flex:vis===2?.82:vis===0?.58:.72,flow:vis===2?.42:vis===0?1.25:.88,
  noPouch:!bagged,unbaggable:false,dark,lightLabel:diyLuma(sHex)<142,marble:false,sparkles,
  shape,decor,
  colors:[diyShift(sHex,.34),'#'+sHex,diyShift(sHex,-.34),f2Hex?'#'+f2Hex:diyShift(sHex,-.48)],
  innerColors:[diyShift(fHex,.3),'#'+fHex,f2Hex?'#'+f2Hex:diyShift(fHex,-.32)],
  zoneStyle:'center',zoneCount:1,texture:sh.texture
 };
 registerExtraItems([spec]);
 return id;
}

function extraSparkle(c,x,y,r,col='#ffffffea'){
 local(c,x,y,0,()=>{
  shape(c,[0,-r,'Q',r*.16,-r*.16,r,0,'Q',r*.16,r*.16,0,r,'Q',-r*.16,r*.16,-r,0,'Q',-r*.16,-r*.16,0,-r,'Z'],col);
 });
}

function extraIceCube(c,x,y,w,h,a,tint='#bceeff'){
 local(c,x,y,a,()=>{
  shadow(c,5,5,2,'rgba(22,68,96,.3)');
  let p=[-w*.82,-h*.66,w*.22,-h,w,-h*.38,w*.78,h*.76,-w*.22,h,-w*.96,h*.36,'Z'];
  shape(c,p,lin(c,-w,-h,w,h,'#f7feffee',tint+'cc','#6bc0e0b8'),'#ffffffee',1.2);clearSh(c);
  shape(c,[-w*.82,-h*.66,w*.22,-h,w*.08,-h*.04,-w*.88,h*.12,'Z'],'#ffffff6e');
  shape(c,[-w*.48,-h*.46,w*.12,-h*.66],null,'#ffffffff',2);
 });
}

function extraBlossom(c,x,y,r,col='#ffb6d1',core='#fff2a8',a=0){
 local(c,x,y,a,()=>{
  for(let i=0;i<5;i++){
   local(c,0,0,i*TAU/5,()=>{
    shape(c,[0,0,'C',-r*.55,-r*.35,-r*.52,-r*1.02,0,-r*.92,'C',r*.52,-r*1.02,r*.55,-r*.35,0,0,'Z'],lin(c,0,0,0,-r,col,'#fff2f7'));
   });
  }
  oval(c,0,0,r*.24,r*.24,core);
 });
}

// Reusable micro-detail helpers (strictly zero harsh white outer halos)
function extraDewDrops(c,x,y,r,n=8){
 for(let i=0;i<n;i++){
  let a=range(0,TAU),d=r*sqrt(rand())*.84,dr=range(1.6,3.4);
  let dx=x+cos(a)*d,dy=y+sin(a)*d;
  oval(c,dx+.7,dy+.9,dr,dr*1.06,'rgba(22,42,58,.14)');
  oval(c,dx,dy,dr,dr*1.06,'rgba(255,255,255,.26)','rgba(255,255,255,.52)',.55);
  oval(c,dx-dr*.3,dy-dr*.3,dr*.34,dr*.28,'rgba(255,255,255,.88)');
 }
}
function extraSprinkles(c,x,y,r,n=18,cols=['#ff7aa2','#ffd84d','#72e3f2','#a98eff','#ffffff']){
 for(let i=0;i<n;i++){
  let a=range(0,TAU),d=r*sqrt(rand())*.82,px=x+cos(a)*d,py=y+sin(a)*d,rot=range(0,TAU);
  local(c,px,py,rot,()=>{
   shadow(c,1.6,1.6,.5,'rgba(32,16,8,.22)');
   rect(c,-5.2,-2.2,10.4,4.4,2.2,pick(cols));clearSh(c);
  });
 }
}
function extraCrumbTexture(c,x,y,r,n=90,cols=['#8c521c','#d99848','#ffeab8']){
 for(let i=0;i<n;i++){
  let a=range(0,TAU),d=r*sqrt(rand());
  oval(c,x+cos(a)*d,y+sin(a)*d,range(.7,2.4),range(.6,1.8),pick(cols),null,0,range(0,TAU));
 }
}
function extraGlazeDrip(c,p,col,hi='rgba(255,255,255,.46)',w=16){
 c.save();c.lineCap='round';c.lineJoin='round';
 c.translate(2,3);shape(c,p,null,'rgba(44,18,6,.26)',w+1.5);c.translate(-2,-3);
 shape(c,p,null,col,w);
 c.translate(-1.2,-1.6);shape(c,p,null,hi,max(2,w*.24));
 c.restore();
}
function extraFacetHighlight(c,p,alpha=.26){
 shape(c,p,'rgba(255,255,255,'+alpha+')');
}
function extraRimAO(c,x,y,rx,ry,alpha=.16){
 oval(c,x,y,rx,ry,null,'rgba(28,14,8,'+alpha+')',2.2);
}

function drawExtraFood(c,b,id){
 const s=extraMeta[id];
 if(!s)return 10;
 const cols=s.colors||['#fff0c4','#eab35a','#9e5d18','#592b08'];
 const c0=cols[0],c1=cols[1]||c0,c2=cols[2]||c1,c3=cols[3]||c2;
 const d=s.decor||'';

 switch(s.shape){
 case 'pudding':{
  shadow(c,18,16,5,'rgba(56,28,8,.46)');
  oval(c,216,304,142,46,radial(c,192,294,148,'#fffdf8','#e8dfd2','#baa895'));clearSh(c);
  let body=[102,292,'C',106,214,124,138,154,118,'C',184,102,248,102,278,118,'C',308,138,326,214,330,292,'Q',216,338,102,292,'Z'];
  shape(c,body,radial(c,182,168,180,c0,c1,c2));
  let cap=[132,148,'C',144,108,288,108,300,148,'C',284,162,276,204,264,196,'C',250,186,246,162,232,166,'C',216,172,216,222,198,214,'C',184,208,182,162,168,168,'C',154,174,146,162,132,148,'Z'];
  shape(c,cap,radial(c,186,126,118,'#a34a12',c3,'#301003'));
  shine(c,180,128,44,12,.72,-.18);shine(c,148,228,16,52,.32,-.12);
  shine(c,268,164,9,18,.5,.1);
  extraRimAO(c,216,304,142,46,.14);
  extraDewDrops(c,216,246,84,5);
  break;
 }
 case 'daifuku':{
  if(d==='custom-round'){
   if(s.dark)oval(c,216,218,162,152,radial(c,216,218,162,c0+'44',c1+'28','#00000000'));
   shadow(c,18,16,5,'rgba(36,20,12,.38)');
   oval(c,216,218,142,130,radial(c,172,162,196,c0,c1,c2));clearSh(c);
   c.save();oval(c,216,218,142,130);c.clip();
   if(s.shellStyle==='cookie'){
    for(let i=0;i<110;i++)oval(c,range(92,340),range(102,334),range(2.2,6.4),range(1.6,4.8),pick([c0+'55',c2+'66',c3+'44']),null,0,range(0,TAU));
    dust(c,216,218,128,150,[c0,c2,'#5c311088'],2.3);
   }else if(s.shellStyle==='sugar'){
    shine(c,168,154,56,22,.56,-.48);
    shine(c,268,268,36,14,.22,-.52);
    shape(c,[114,228,'Q',172,334,306,274],null,'rgba(255,255,255,.16)',7);
   }else{
    for(let i=0;i<240;i++)oval(c,range(84,348),range(96,340),range(.6,1.8),range(.6,1.8),pick([c0+'28',c2+'24']));
    shine(c,166,158,52,24,.34,-.44);
   }
   if(s.sparkles)for(let i=0;i<12;i++)extraSparkle(c,range(118,314),range(122,310),range(4,10),'#ffffffd8');
   c.restore();
  }else if(d==='powder-sugar'){
   ball(c,216,218,140,128,[c0,c1,c2,'#6e3b10'],.22);
   // Cracked golden choux crown with piped cream peeking out
   shape(c,[138,176,'Q',180,142,216,158,'Q',252,138,292,182,'Q',248,212,216,204,'Q',178,218,138,176,'Z'],radial(c,206,176,82,'#fffef8','#fff2cb','#e0c796'));
   dust(c,216,192,126,240,['#fffef8','#ffffffcc','#f5e6c8'],3.6);
   for(let i=0;i<36;i++)oval(c,range(118,314),range(138,266),range(4,12),range(2,5),'#ffffff42',null,0,range(0,TAU));
  }else{
   // Plump mochi daifuku with peekaboo strawberry heart cut
   ball(c,216,220,144,132,[c0,c1,c2],.32);
   dust(c,216,218,128,110,['#fffefe','#ffffff99'],3);
   let heart=[216,172,'C',194,136,142,162,158,214,'C',168,248,200,270,216,284,'C',232,270,264,248,274,214,'C',290,162,238,136,216,172,'Z'];
   shape(c,heart,radial(c,196,196,86,'#ff9eb0',c3,'#9e182e'));
   oval(c,216,218,18,22,'#ffd8d8bb');
   shape(c,[216,172,'C',194,136,142,162,158,214,'C',168,248,200,270,216,284,'C',232,270,264,248,274,214,'C',290,162,238,136,216,172,'Z'],null,'#fff8faee',5);
   shine(c,184,186,16,9,.75,-.5);
  }
  break;
 }
 case 'lavacake':{
  shadow(c,18,16,5,'rgba(32,42,20,.46)');
  oval(c,216,262,138,76,radial(c,206,256,142,c1,c2,'#1e3015'));clearSh(c);
  rect(c,86,164,260,104,36,lin(c,86,216,346,216,c2,c1,c0,c1,c2));
  oval(c,216,168,130,68,radial(c,196,154,138,c0,c1,c2));
  // Glossy overflowing matcha molten lava pool
  let lava=[168,156,'C',180,130,252,130,264,156,'C',278,186,254,234,240,268,'C',232,286,218,284,216,248,'C',214,224,200,208,188,222,'C',174,238,158,184,168,156,'Z'];
  shape(c,lava,radial(c,206,162,88,'#eaffb0',c3,'#2a6e22'));
  shine(c,198,156,28,11,.78,-.2);shine(c,230,224,6,18,.6,.1);
  dust(c,216,176,120,140,['#3f7826','#d9f2a8','#fffdf2'],2.2);
  break;
 }
 case 'layeredBrick':{
  if(d==='custom-brick'){
   if(s.dark)oval(c,216,218,166,154,radial(c,216,218,166,c0+'44',c1+'28','#00000000'));
   local(c,216,216,-.06,()=>{
    shadow(c,16,15,5,'rgba(36,20,12,.4)');
    rect(c,-126,-116,252,232,28,lin(c,-126,-116,126,116,c0,c1,c2));clearSh(c);
    c.save();rect(c,-126,-116,252,232,28,'#00000000');c.clip();
    // Soft sculpted pillow bevel shading (zero harsh white stroke)
    c.fillStyle=radial(c,-56,-56,192,'rgba(255,248,232,.18)','rgba(255,255,255,0)','rgba(28,14,8,.22)');
    c.fillRect(-130,-120,260,240);
    if(s.shellStyle==='cookie'){
     dust(c,0,0,126,180,[c0,c2,'#5c311088'],2.6);
     for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)rect(c,i*46-14,j*42-12,28,24,6,'rgba(0,0,0,.08)','rgba(255,245,220,.14)',1.2);
    }else if(s.shellStyle==='sugar'){
     shine(c,-52,-54,68,24,.5,-.32);
     shape(c,[-110,58,'Q',0,96,110,48],null,'rgba(255,255,255,.16)',8);
    }else{
     shine(c,-48,-52,60,22,.32,-.32);
    }
    if(s.sparkles)for(let i=0;i<12;i++)extraSparkle(c,range(-96,96),range(-88,88),range(4,10),'#ffffffd8');
    c.restore();
   });
  }else if(d==='ocean-brick'){
   local(c,216,216,-.08,()=>{
    shadow(c,16,15,5,'rgba(16,58,76,.42)');
    rect(c,-126,-118,252,236,24,lin(c,-126,-118,126,118,c0,c1,c2));clearSh(c);
    c.save();rect(c,-124,-116,248,232,22,'#00000000');c.clip();
    for(let i=0;i<5;i++)shape(c,[-134,-50+i*36,'Q',0,-72+i*34,134,-42+i*38],null,i%2?'#ffffff94':'#e6ffff55',10);
    for(let i=0;i<24;i++)oval(c,range(-110,110),range(-100,100),range(2,8),range(2,8),'#ffffff55','#ffffffbb',.8);
    shine(c,-56,-56,64,22,.45,-.3);
    c.restore();
    rect(c,-126,-118,252,236,24,null,'rgba(255,255,255,.32)',1.4);
   });
  }else if(d==='milk-pillows'){
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    local(c,156+i*120,158+j*116,(i-j)*.09,()=>{
     block(c,-54,-46,108,92,20,[c0,c1,c2]);
     dust(c,0,0,46,60,['#ffffffcc','#fff5d6','#d99834'],2.2);
     shine(c,-18,-18,26,9,.5,-.3);
    });
   }
  }else if(d==='chili-tofu'){
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    local(c,156+i*120,162+j*114,(i+j-1)*.07,()=>{
     block(c,-52,-46,104,92,14,[c0,c1,c2]);
     oval(c,0,0,34,26,'#c2250b88');
     dust(c,0,0,40,28,['#ff4d1a','#63a82c','#fff0b8'],2.6);
    });
   }
  }else if(d==='sauce-wrap'){
   local(c,216,216,-.22,()=>{
    shadow(c,16,14,5,'rgba(56,22,8,.46)');
    rect(c,-146,-68,292,136,36,lin(c,-146,-68,146,68,c0,c1,c2));clearSh(c);
    c.save();rect(c,-144,-66,288,132,34,'#00000000');c.clip();
    for(let i=-3;i<=3;i++)shape(c,[i*42,-70,'Q',i*42+14,0,i*42-8,70],null,i%2?'#8c260a66':'#fff1ba55',8);
    shine(c,-40,-28,72,14,.55,-.05);
    dust(c,0,0,120,38,['#5ba62c','#ffeaa6','#cc290e'],3.2);
    c.restore();
   });
  }else{
   // tiramisu (cocoa-dust), napoleon, walnuts
   local(c,216,216,-.06,()=>{
    shadow(c,18,16,5,'rgba(44,20,8,.48)');
    rect(c,-128,-112,256,224,18,lin(c,-128,-112,128,112,c0,c1,c2));clearSh(c);
    c.save();rect(c,-126,-110,252,220,16,'#00000000');c.clip();
    for(let i=0;i<5;i++){
     let y=-72+i*42;
     c.fillStyle=i%2?(d==='cocoa-dust'?'#f7efe2':'#fff4d6'):c2;
     c.fillRect(-130,y,260,20);
    }
    if(d==='cocoa-dust'){
     c.fillStyle=radial(c,-20,-30,180,'#6e3a20','#4a2212','#291108');c.fillRect(-130,-112,260,118);
     dust(c,0,-52,118,280,['#38160a','#784326','#1e0b05'],2.6);
    }else if(d==='napoleon'){
     for(let x of [-74,0,74])ball(c,x,-68,26,30,['#ff9eb0','#e32436','#8e0d1a'],.55);
     dust(c,0,-20,120,140,['#fff8e6','#f0c16b','#a8631a'],2.6);
    }else if(d==='walnuts'){
     c.fillStyle=radial(c,-20,-30,180,c0,c1,c2);c.fillRect(-130,-112,260,224);
     for(let [wx,wy,wa] of [[-58,-48,.3],[48,-52,-.4],[0,6,.2],[-54,54,-.3],[60,48,.5]]){
      ball(c,wx,wy,26,20,['#f0cb8a','#b57933','#5c330c'],.28,wa);
      shape(c,[wx-12,wy,wx+12,wy],null,'#4a260877',2);
     }
     dust(c,0,0,124,180,['#30160b','#784326','#ffdca8'],2.2);
    }
    shine(c,-56,-56,64,16,.24,-.22);
    c.restore();
    rect(c,-128,-112,256,224,18,null,'#ffffff55',1.5);
   });
  }
  break;
 }
 case 'macaron':{
  const layers=[[-52,66,'#ff94c2','#ffdeed','#d94e88'],[48,26,'#7ce8d0','#d8fff5','#2c9e87'],[0,-38,'#c6a3ff','#f0e6ff','#784ec4']];
  for(let [ox,oy,mid,hi,sh] of layers){
   local(c,216+ox,216+oy,ox*.003,()=>{
    shadow(c,12,11,4,'rgba(52,24,48,.36)');
    oval(c,0,16,86,38,sh);clearSh(c);
    oval(c,0,4,86,38,'#fffdf7');
    for(let i=-7;i<=7;i++)oval(c,i*10.5,8+abs(i)*.4,6.2,5.5,pick([hi,mid]));
    oval(c,0,-10,86,38,radial(c,-26,-24,104,hi,mid,sh));
    shine(c,-28,-22,36,11,.68,-.22);
   });
  }
  break;
 }
 case 'swirlRoll':{
  ball(c,216,216,144,132,[c0,c1,c2],.24);
  c.save();oval(c,216,216,140,128);c.clip();
  let p=[];
  for(let i=0;i<420;i++){let a=i*.09,rr=2+i*.31;p.push(216+sin(a)*rr,216+cos(a)*rr*.92)}
  shape(c,p,null,'#4a210a',12);shape(c,p,null,'#b5692c',6);
  // Thick glossy cream cheese icing ribbons
  let icing=[102,164,'C',148,136,184,232,226,182,'C',262,144,296,216,328,176,'M',114,254,'C',166,220,236,288,314,236];
  c.lineCap='round';
  c.translate(3,5);shape(c,icing,null,'rgba(54,24,6,.36)',22);c.translate(-3,-5);
  shape(c,icing,null,'#f7f3ea',20);
  c.translate(-1.5,-1.5);shape(c,icing,null,'#ffffff',10);
  c.translate(1.5,1.5);
  dust(c,216,216,128,120,['#5c280b','#d98e3a','#fff4cf'],2.2);
  c.restore();
  break;
 }
 case 'pancakeStack':{
  for(let i=0;i<3;i++){
   let y=276-i*52;
   shadow(c,12,10,4,'rgba(64,34,12,.34)');
   oval(c,216,y+16,122-i*6,48,'#fff4d6');clearSh(c);
   rect(c,94+i*6,y-14,244-i*12,34,16,'#fff4d8');
   oval(c,216,y-14,122-i*6,48,radial(c,192,y-28,136,c0,c1,c2));
  }
  // Dripping glossy amber maple syrup
  let syr=[136,162,'C',156,126,276,126,296,162,'C',284,180,276,228,266,216,'C',256,204,246,184,230,188,'C',216,192,210,256,194,248,'C',180,242,182,184,166,186,'C',152,188,144,174,136,162,'Z'];
  shape(c,syr,radial(c,196,154,104,'#ffd16b',c3,'#6b2806'));
  shine(c,194,154,28,8,.72,-.15);
  // Melting butter pat
  local(c,216,148,.22,()=>{
   shadow(c,6,6,2,'rgba(82,42,6,.36)');
   rect(c,-28,-22,56,44,8,lin(c,-28,-22,28,22,'#fffbd6','#ffe67a','#e5b22e'));clearSh(c);
   shine(c,-8,-8,14,5,.8,-.2);
  });
  break;
 }
 case 'cheesecakeWedge':{
  shadow(c,18,16,5,'rgba(52,24,8,.46)');
  let side=[84,218,224,334,348,256,208,154,'Z'];
  shape(c,side,lin(c,92,260,342,260,c0,c1,'#c79440'));clearSh(c);
  // Blistered dark-mahogany burnt Basque top
  let top=[84,218,'C',114,134,196,94,278,118,'C',324,132,354,194,348,256,208,154,'Z'];
  shape(c,top,radial(c,206,156,158,'#9c561d',c2,c3));
  for(let i=0;i<18;i++)oval(c,range(128,312),range(118,208),range(6,18),range(4,12),'rgba(32,12,4,.26)',null,0,range(0,TAU));
  // Smooth creamy custard cut face
  shape(c,[84,218,208,154,224,334,84,274,'Z'],lin(c,154,160,154,326,'#fffde8',c0,'#e8c67a'));
  shine(c,134,234,34,10,.45,.32);
  break;
 }
 case 'croissant':{
  local(c,216,222,-.18,()=>{
   shadow(c,18,16,5,'rgba(56,24,6,.48)');
   let cr=[-156,56,'C',-148,-46,-74,-108,0,-108,'C',74,-108,148,-46,156,56,'C',118,32,68,2,0,2,'C',-68,2,-118,32,-156,56,'Z'];
   shape(c,cr,lin(c,0,-108,0,54,c0,c1,c2));clearSh(c);
   c.save();path(c,cr);c.clip();
   for(let x of [-96,-48,0,48,96]){
    oval(c,x,-42,34+abs(x===0?16:0),78,radial(c,x-10,-64,86,c0,c1,c2),'#6b310a55',2.2);
   }
   // Glossy dark chocolate dip on right half
   shape(c,[28,-118,176,-118,176,78,56,78,'Q',36,12,28,-118,'Z'],radial(c,92,-38,118,'#6e3a28',c3,'#1e0a04'));
   shine(c,94,-42,38,12,.45,.35);
   // Toasted sliced almonds
   for(let [ax,ay,aa] of [[68,-58,.4],[102,-24,-.3],[76,12,.7],[122,16,.1],[48,-24,-.6],[112,-58,.2]]){
    oval(c,ax,ay,12,6,'#f7e2b2','#b37c39',1,aa);
   }
   c.restore();
  });
  break;
 }
 case 'tartBowl':{
  if(d==='custom-donut'){
   if(s.dark)oval(c,216,218,168,160,radial(c,216,218,168,c0+'44',c1+'28','#00000000'));
   shadow(c,18,16,5,'rgba(36,20,12,.4)');
   oval(c,216,218,144,138,radial(c,172,168,196,c0,c1,c2));clearSh(c);
   c.save();c.globalCompositeOperation='destination-out';oval(c,216,218,46,44,'#fff');c.restore();
   c.save();oval(c,216,218,144,138);c.clip();
   // Subtle dual-tone glaze drizzle swirl matching inner accent
   const acc=s.fill2?'#'+s.fill2:c3;
   for(let j=-2;j<=2;j++)shape(c,[80,148+j*42,'Q',216,184+j*38,352,254+j*32],null,acc+'66',4.2);
   if(s.shellStyle==='cookie')dust(c,216,218,136,150,[c0,c2,'#5c311088'],2.4);
   else shine(c,172,150,58,18,s.shellStyle==='sugar'?.56:.34,-.48);
   if(s.sparkles)for(let i=0;i<12;i++){let a=TAU*i/12,rr=range(76,120);extraSparkle(c,216+cos(a)*rr,218+sin(a)*rr,range(4,9),'#ffffffd8')}
   c.restore();
  }else if(d==='moon-shell'){
   // Bioluminescent fluted scallop seashell cradling glowing moon pearl
   oval(c,216,222,162,148,radial(c,216,214,162,'#7ef7fa44','#b08cff30','#00000000'));
   shadow(c,14,14,4,'rgba(12,18,48,.52)');
   let shl=[82,256,'C',64,158,126,90,216,90,'C',306,90,368,158,350,256,'Q',216,356,82,256,'Z'];
   shape(c,shl,radial(c,196,154,190,c0,c1,c2));clearSh(c);
   for(let i=-4;i<=4;i++){
    let a=i*.24;
    shape(c,[216,318,216+sin(a)*152,318-cos(a)*226],null,'#ffffff55',3.2);
   }
   ball(c,216,228,48,46,['#ffffff','#dff9ff','#b099ff','#5e4c9e'],.95);
   for(let i=0;i<10;i++)extraSparkle(c,range(118,314),range(114,296),range(4,10),'#eaffffdd');
  }else if(d==='pineapple-ring'){
   shadow(c,15,14,4,'rgba(64,38,4,.42)');
   oval(c,216,216,144,140,radial(c,186,184,164,c0,c1,c2));clearSh(c);
   c.save();c.globalCompositeOperation='destination-out';oval(c,216,216,42,42,'#fff');c.restore();
   c.save();oval(c,216,216,142,138);c.clip();
   for(let i=0;i<24;i++){let a=TAU*i/24;shape(c,[216,216,216+cos(a)*148,216+sin(a)*148],null,i%2?'#fff8b855':'#a8640833',3)}
   shine(c,168,156,56,22,.48,-.5);
   c.restore();
  }else if(d==='cheese-boat'){
   shadow(c,16,15,5,'rgba(52,22,8,.46)');
   oval(c,216,224,158,94,radial(c,216,224,160,'#7c3530','#4e1c1b','#2b0d0d'),null,0,-.18);clearSh(c);
   oval(c,216,220,136,72,radial(c,192,204,136,c0,c1,c2),null,0,-.18);
   for(let i=0;i<14;i++)oval(c,range(122,310),range(180,256),range(8,22),range(5,12),pick(['#c86b1866','#fff6bd88']),null,0,range(0,TAU));
   shine(c,182,200,48,14,.55,-.24);
  }else{
   // Bowl / tart shell base
   shadow(c,16,15,5,'rgba(48,24,8,.42)');
   if(d==='blueberry-top'){
    star(c,216,218,150,18,'#e5b368','#a66a24');clearSh(c);
    oval(c,216,218,128,124,radial(c,196,196,134,c0,c1,c2));
    for(let i=0;i<14;i++){
     let a=range(0,TAU),rr=i<4?i*16:range(42,96);
     ball(c,216+cos(a)*rr,218+sin(a)*rr,22,20,['#9ba4d4','#525b91','#232547'],.72);
    }
   }else{
    oval(c,216,218,144,138,radial(c,188,188,156,'#fffdfa','#e2d8cb','#b09e8c'));clearSh(c);
    oval(c,216,218,126,120,radial(c,192,188,136,c0,c1,c2));
    if(d==='torched-sugar'){
     for(let i=0;i<22;i++)oval(c,range(128,304),range(134,300),range(8,26),range(5,16),pick(['#692c0555','#d97b1444','#fff6ba55']),null,0,range(0,TAU));
     shape(c,[138,188,212,216,288,174,'M',212,216,238,296],null,'#4a1d04aa',2.4);
     shine(c,176,174,56,22,.62,-.36);
    }else if(d==='mango-sago'){
     for(let [mx,my] of [[168,174],[248,182],[184,256],[258,248],[214,212]])rect(c,mx-18,my-18,36,36,8,'#ffbc24','#fff0a0',1.2);
     for(let i=0;i<24;i++)oval(c,range(118,314),range(126,306),6.5,6.5,'#ffffffcc');
     for(let i=0;i<16;i++)oval(c,range(118,314),range(126,306),5,3,'#e84c4e',null,0,range(0,TAU));
    }else if(d==='mango-milk'){
     shine(c,174,166,52,20,.6,-.4);
     for(let [mx,my,ma] of [[186,216,-.4],[246,204,.5],[216,258,.1]])oval(c,mx,my,36,20,lin(c,mx-28,my-14,mx+28,my+14,'#ffe475','#f7a40d'),null,0,ma);
    }else if(d==='bingfen'){
     for(let i=0;i<20;i++)oval(c,range(122,310),range(128,302),9,6,pick(['#d92d3a','#fffaf0','#b5783a','#8cc244']),null,0,range(0,TAU));
     for(let i=0;i<14;i++)extraIceCube(c,range(138,294),range(140,290),12,11,range(-.6,.6),'#fff2d6');
     shine(c,174,168,54,18,.5,-.35);
    }
   }
  }
  break;
 }
 case 'cupDrink':{
  // Tilted straw peeking top-right
  local(c,248,118,.34,()=>{
   shadow(c,4,4,2,'rgba(36,20,10,.32)');
   rect(c,-10,-72,20,118,6,lin(c,-10,0,10,0,c3,'#ffffffaa',c3));clearSh(c);
  });
  // Tapered cold drink cup silhouette
  shadow(c,18,16,5,'rgba(44,24,10,.42)');
  let cup=[114,132,318,132,286,356,146,356,'Z'];
  shape(c,cup,lin(c,124,142,308,354,c0,c1,c2));clearSh(c);
  c.save();path(c,cup);c.clip();
  // Diagonal swirl / layered drink art
  for(let i=0;i<4;i++)shape(c,[104,200+i*42,'Q',216,174+i*38,328,220+i*36],null,i%2?'#ffffff4a':c3+'55',18);
  // Translucent ice cubes inside cup
  if(!['whip-frappe','snow-berry'].includes(d)){
   for(let [ix,iy,ia] of [[168,184,-.3],[236,196,.4],[198,228,-.15],[256,246,.2]])extraIceCube(c,ix,iy,19,17,ia,'#ffffff');
  }
  // Boba pearls at bottom
  if(d==='ruby-boba'||d==='taro-boba'){
   for(let i=0;i<16;i++)ball(c,156+(i%5)*28+range(-6,6),326-floor(i/5)*24+range(-5,5),13,13,d==='ruby-boba'?['#ff8c9e','#d91f48','#5c081a']:['#a885c7','#52366e','#241536'],.8);
  }
  if(d==='green-grape'){
   for(let i=0;i<8;i++)ball(c,158+range(0,116),range(168,312),18,17,['#e8ffbd','#8dd944','#438016'],.6);
  }
  if(d==='peach-tea'){
   for(let [px,py] of [[182,256],[244,234]])oval(c,px,py,30,22,'#ff9eb099',null,0,.4);
  }
  shine(c,148,228,16,96,.44,.12);
  extraDewDrops(c,216,246,72,9);
  c.restore();
  // Whipped cream dome lid vs flat rim
  oval(c,216,134,104,22,radial(c,196,128,108,'#ffffff','#f0ece6','#c9bfb4'),'rgba(255,255,255,.46)',1.4);
  if(d==='whip-frappe'||d==='snow-berry'||d==='taro-boba'||d==='purple-swirl'){
   ball(c,216,118,74,34,['#ffffff','#f7f4ee','#ddd2c5'],.25);
   ball(c,216,98,46,28,['#ffffff','#f7f4ee','#ddd2c5'],.3);
   if(d==='snow-berry')ball(c,228,84,22,24,['#ff9eb0','#e32436','#8e0d1a'],.7);
  }
  break;
 }
 case 'fizzyPouch':{
  let liq=[54,60,'C',138,52,294,52,378,60,'C',386,142,386,292,378,376,'C',294,384,138,384,54,376,'C',46,292,46,142,54,60,'Z'];
  shape(c,liq,radial(c,196,178,242,c0,c1,c2));
  c.save();path(c,liq);c.clip();
  for(let i=0;i<6;i++){
   let y=82+i*56;
   shape(c,[30,y,'C',130,y-22,220,y+24,404,y-14],null,i%2?'rgba(255,255,255,.3)':'rgba(255,255,255,.18)',14);
  }
  if(d==='lemon-fizz'){
   for(let [lx,ly,lr,la] of [[156,162,48,.2],[276,266,44,-.4]]){
    local(c,lx,ly,la,()=>{
     oval(c,0,0,lr,lr,'#ffe033','#fffef0',5);
     for(let k=0;k<8;k++){let a=TAU*k/8;shape(c,[0,0,cos(a)*lr*.85,sin(a)*lr*.85],null,'#fffbd6cc',3)}
    });
   }
  }else if(d==='sakura-fizz'){
   for(let [sx,sy,sr,sa] of [[148,148,24,.3],[284,174,20,-.5],[174,296,22,.1],[278,284,18,.6],[214,228,16,-.2]])extraBlossom(c,sx,sy,sr,'#ffa6c8','#fff2a8',sa);
  }else if(d==='mung-slush'){
   dust(c,216,220,165,420,['#2f5922','#8cb05c','#eef7d4','#4b6e29'],2.6);
  }else if(d==='cosmic-soda'){
   oval(c,168,166,118,98,radial(c,168,166,118,'#ff77d666','#6b52ff33','#00000000'));
   oval(c,268,268,128,118,radial(c,268,268,128,'#7cf6ff66','#528aff33','#00000000'));
   for(let i=0;i<18;i++)extraSparkle(c,range(68,364),range(74,358),range(4,12),pick(['#ffffffea','#a8ffffdd','#ffbae4dd']));
  }
  for(let i=0;i<78;i++){
   let bx=range(56,376),by=range(64,368),br=range(1.4,7.4);
   oval(c,bx,by,br,br,'#ffffff38','#ffffffa8',.8);
   if(br>3.4)oval(c,bx-br*.3,by-br*.3,br*.26,br*.2,'#ffffffff');
  }
  shine(c,152,136,104,48,.3,-.28);
  extraDewDrops(c,216,216,128,11);
  c.restore();
  break;
 }
 case 'corndogStick':{
  local(c,212,216,-.62,()=>{
   // Bamboo skewer stick
   shadow(c,8,8,3,'rgba(44,18,6,.42)');
   rect(c,-9,92,18,96,7,lin(c,-9,140,9,140,'#805128','#ebd19c','#9e6d39'));clearSh(c);
   if(d==='scored-sausage'){
    shadow(c,16,15,5,'rgba(52,16,6,.48)');
    rect(c,-58,-146,116,246,56,lin(c,-58,0,58,0,c2,c1,c0,c1,c2));clearSh(c);
    c.save();rect(c,-56,-144,112,242,54,'#00000000');c.clip();
    for(let i=-3;i<=3;i++)shape(c,[-60,i*36-18,60,i*36+18,'M',-60,i*36+18,60,i*36-18],null,'#4a0b0588',4.5);
    shine(c,-22,-32,16,86,.58,0);
    dust(c,0,-20,90,48,['#fff3c4','#cc3d0e','#5e8c24'],2.2);
    c.restore();
   }else{
    // Crunchy golden corn dog + ketchup/mustard zigzag
    shadow(c,16,15,5,'rgba(56,24,6,.48)');
    rect(c,-64,-144,128,246,60,lin(c,-64,0,64,0,c2,c1,c0,c1,c2));clearSh(c);
    c.save();rect(c,-62,-142,124,242,58,'#00000000');c.clip();
    dust(c,0,-20,124,260,['#6b3105','#f5c14d','#fff2ba','#b86214'],3.4);
    let zig=[-48,-102,'C',62,-82,-54,-38,54,-18,'C',-54,14,58,42,-44,68];
    c.lineCap='round';
    shape(c,zig,null,c3,15);shape(c,[-44,-88,'C',54,-66,-48,-24,48,2,'C',-48,28,50,58,-38,80],null,'#ffd836',11);
    shine(c,-22,-38,16,74,.28,0);
    c.restore();
   }
  });
  break;
 }
 case 'ballCluster':{
  const n=s.zoneCount||(d==='durian-lobes'?3:d==='twin-cherry'?2:6);
  if(d==='twin-cherry'){
   shape(c,[162,254,'Q',202,138,242,88,'M',272,254,'Q',248,148,242,88],null,'#4a7a22',7);
   leaf(c,242,88,-.55);
   ball(c,160,262,64,58,[c0,c1,c2,'#26040a'],.92);
   ball(c,272,262,64,58,[c0,c1,c2,'#26040a'],.92);
  }else if(d==='durian-lobes'){
   for(let [dx,dy,da] of [[156,222,-.32],[276,228,.28],[216,178,.04]]){
    local(c,dx,dy,da,()=>{
     ball(c,0,0,74,56,[c0,c1,c2],.32);
     shape(c,[-38,-8,'Q',0,12,38,-6],null,'#b5741044',5);
    });
   }
  }else if(d==='muscat-cluster'){
   shape(c,[216,84,216,128],null,'#5b4628',9);leaf(c,216,112,-.6);
   const pts=[[178,158],[254,158],[144,216],[216,216],[288,216],[180,276],[252,276],[216,326]];
   for(let [gx,gy] of pts)ball(c,gx,gy,46,44,[c0,c1,c2],.78);
  }else{
   for(let i=0;i<min(6,n-1);i++){
    let a=TAU*i/min(6,n-1);
    let gx=216+sin(a)*92,gy=216-cos(a)*86;
    ball(c,gx,gy,48,46,[c0,c1,c2],d==='bayberry'?.18:.58);
    if(d==='takoyaki'){
     oval(c,gx,gy-16,34,14,'#3b1808cc');shape(c,[gx-26,gy-18,'Q',gx,gy-6,gx+26,gy-18],null,'#fff5db',4);
     dust(c,gx,gy-16,22,12,['#2d6e26','#f0be7a'],2.4);
    }else if(d==='sesame-glaze'){
     dust(c,gx,gy,34,20,['#fff5cc','#e0a83a'],1.8);
    }else if(d==='lychee-peel'){
     shape(c,[gx-34,gy+12,'Q',gx,gy+54,gx+34,gy+12],null,c3,18);
    }else if(d==='bayberry'){
     dust(c,gx,gy,40,36,[c0,'#6e0a26','#ffffffbb'],2.2);
    }
   }
   ball(c,216,216,52,50,[c0,c1,c2],d==='bayberry'?.18:.58);
   if(d==='takoyaki'){
    oval(c,216,198,38,16,'#3b1808cc');shape(c,[188,196,'Q',216,210,244,196],null,'#fff5db',4.5);
    dust(c,216,198,26,14,['#2d6e26','#f0be7a'],2.5);
   }else if(d==='bayberry')dust(c,216,216,42,40,[c0,'#6e0a26','#ffffffbb'],2.2);
  }
  break;
 }
 case 'dumpling':{
  shadow(c,18,16,5,'rgba(56,36,14,.42)');
  oval(c,216,228,144,126,radial(c,192,196,154,c0,c1,c2));clearSh(c);
  if(d==='scallion-sesame'){
   // Crispy pan-fried bottom halo peeking out
   oval(c,216,328,128,28,'#a3551288');
  }
  c.save();oval(c,216,228,142,124);c.clip();
  for(let i=0;i<14;i++){
   let a=TAU*i/14;
   shape(c,[216+cos(a)*16,188+sin(a)*12,'Q',216+cos(a+.2)*72,188+sin(a+.2)*58,216+cos(a+.15)*136,218+sin(a+.15)*112],null,'#b89c7e4d',3);
   shape(c,[216+cos(a)*16,188+sin(a)*12,'Q',216+cos(a+.2)*70,186+sin(a+.2)*56,216+cos(a+.15)*130,214+sin(a+.15)*108],null,'#ffffff94',2);
  }
  oval(c,216,188,26,20,radial(c,210,182,28,c0,c1,'#c7ad8a'));
  if(d==='scallion-sesame'){
   for(let i=0;i<28;i++)oval(c,range(136,296),range(136,286),3.6,2.2,'#1e140f',null,0,range(0,TAU));
   for(let i=0;i<12;i++)oval(c,range(148,284),range(150,276),7.5,4.2,'#5aa62a','#b8e86a',1.2,range(0,TAU));
  }else{
   oval(c,216,228,84,66,radial(c,216,228,88,'#f2b33d38','#f2a32d18','#00000000'));
  }
  shine(c,168,176,34,14,.5,-.45);
  c.restore();
  break;
 }
 case 'bubbleWaffle':{
  shadow(c,16,15,5,'rgba(64,34,8,.46)');
  let hex=[216,66,346,142,346,292,216,368,86,292,86,142,'Z'];
  shape(c,hex,radial(c,216,216,162,c1,c2,'#7a3e0b'));clearSh(c);
  for(let row=-2;row<=2;row++){
   let cnt=5-abs(row);
   for(let col=0;col<cnt;col++){
    let bx=216+(col-(cnt-1)/2)*64,by=216+row*56;
    ball(c,bx,by,28,27,[c0,c1,c2],.48);
   }
  }
  break;
 }
 case 'friesBundle':{
  // Golden crisp fanned French fries emerging from red-cream pocket sleeve
  for(let i=-4;i<=4;i++){
   local(c,216+i*22,196+abs(i)*6,i*.09,()=>{
    shadow(c,5,5,2,'rgba(56,28,6,.36)');
    rect(c,-12,-112-abs(i%2)*16,24,186,5,lin(c,-12,0,12,0,'#b86e0c',c0,c1,'#965208'));clearSh(c);
    dust(c,0,-36,24,8,['#fffdf0'],1.4);
   });
  }
  // Retro crimson-cream paper carton pocket
  shadow(c,14,14,4,'rgba(48,14,10,.46)');
  shape(c,[114,228,'Q',216,262,318,228,288,366,144,366,'Z'],lin(c,114,228,318,366,'#f03a3a',c3,'#851114'));clearSh(c);
  oval(c,216,296,42,32,'#fff8e6');
  oval(c,216,296,26,20,radial(c,210,290,26,'#ff594d','#c21414'));
  break;
 }
 case 'crayfish':{
  // Sculptural top-down spicy scarlet crayfish with garlic butter & scallions
  shape(c,[188,118,'C',138,68,86,88,68,142,'M',244,118,'C',294,68,346,88,364,142],null,'#8f1c0b',4);
  for(let sgn of [-1,1]){
   local(c,216,216,0,()=>{
    c.scale(sgn,1);
    for(let i=0;i<3;i++)shape(c,[42,-8+i*32,96,-2+i*36,118,24+i*34],null,c2,12);
    // Plump curved claw
    shadow(c,8,8,3,'rgba(52,10,6,.42)');
    shape(c,[38,-36,'Q',86,-76,84,-138,'Q',58,-102,42,-66,'Z'],lin(c,42,-132,84,-52,c0,c1,c2));
    shape(c,[84,-138,'Q',114,-116,94,-66,'Q',82,-84,84,-138,'Z'],lin(c,82,-132,104,-66,c0,c1,c2));clearSh(c);
   });
  }
  // Tail fan
  for(let a of [-.48,-.24,0,.24,.48])local(c,216,312,a,()=>oval(c,0,34,20,38,lin(c,0,0,0,70,c1,c2)));
  // Segmented carapace body
  for(let i=3;i>=0;i--)oval(c,216,218+i*24,62-i*8,28,radial(c,200,210+i*24,64,c0,c1,c2));
  oval(c,216,174,64,74,radial(c,192,148,88,c0,c1,c2));
  oval(c,192,122,7,7,'#1a0c0a');oval(c,240,122,7,7,'#1a0c0a');
  // Garlic butter & scallion flecks
  dust(c,216,204,88,42,['#ffe480','#fff3c4','#d47a14'],3.4);
  for(let i=0;i<10;i++)oval(c,range(168,264),range(148,292),6,3.6,'#5aa62a','#b8e86a',1,range(0,TAU));
  break;
 }
 case 'splitFruit':{
  if(d==='frost-berry'){
   shadow(c,16,15,5,'rgba(64,12,24,.44)');
   let bp=[216,104,'C',124,104,78,202,138,296,'Q',216,396,294,296,'C',354,202,308,104,216,104,'Z'];
   shape(c,bp,radial(c,182,172,188,c0,c1,c2));clearSh(c);
   for(let i=0;i<44;i++)oval(c,range(128,304),range(144,322),3.2,5.6,'#ffd86b','#8f240e',.5,range(-.3,.3));
   leaf(c,216,112,-2.6);leaf(c,216,112,-.55);leaf(c,216,112,-1.57);
   dust(c,216,226,120,160,['#ffffffcc','#d6f7ffbb'],2.8);
   shine(c,168,182,30,52,.44,.32);
  }else if(d==='cantaloupe'){
   let rind=[78,218,'C',104,356,328,356,354,218,'C',312,182,120,182,78,218,'Z'];
   shadow(c,16,14,5,'rgba(56,30,10,.42)');
   shape(c,rind,radial(c,216,292,158,'#a3c978','#668c40','#3d5922'));clearSh(c);
   shape(c,[88,218,'C',122,316,310,316,344,218,'C',298,128,134,128,88,218,'Z'],radial(c,192,172,156,c0,c1,c2));
   for(let i=-3;i<=3;i++)shape(c,[216+i*32,146,216+i*36,282],null,'#fff2cc44',2.2);
   shine(c,180,174,52,20,.45,-.2);
  }else{
   // Circular/oval halved fruits (passion, mangosteen, avocado, pitaya, fig, pomegranate)
   shadow(c,16,15,5,'rgba(44,18,22,.46)');
   oval(c,216,216,146,142,radial(c,186,184,164,c3,c2,'#1e0d18'));clearSh(c);
   oval(c,216,216,128,124,radial(c,192,192,138,c0,c1,c2));
   if(d==='passion-seeds'){
    for(let i=0;i<34;i++){let a=range(0,TAU),rr=sqrt(rand())*98;oval(c,216+cos(a)*rr,216+sin(a)*rr,8.5,6.5,'#29160a','#ffca47',1.4,range(0,TAU))}
   }else if(d==='mangosteen'){
    oval(c,216,216,112,108,radial(c,196,196,118,'#6e1836','#38081a'));
    ring(c,216,216,44,6,(x,y,a)=>ball(c,x,y,38,32,['#ffffff','#f4f1ea','#d4ccdc'],.48,a));
   }else if(d==='avocado-pit'){
    oval(c,216,216,128,144,radial(c,192,190,148,'#ecffad','#a4cf44','#567d20'));
    ball(c,216,246,56,60,['#d9a074','#7a3f1a','#2e1206'],.58);
   }else if(d==='pitaya-seeds'){
    oval(c,216,216,118,114,radial(c,196,192,126,'#fffcff','#f2ecf5','#e0d6e6'));
    for(let i=0;i<84;i++){let a=range(0,TAU),rr=sqrt(rand())*102;oval(c,216+cos(a)*rr,216+sin(a)*rr,2.6,4.2,'#1e1624',null,0,range(0,TAU))}
   }else if(d==='fig-honey'){
    for(let i=0;i<24;i++){let a=TAU*i/24;shape(c,[216,216,216+cos(a)*106,216+sin(a)*102],null,'#ffdf9e44',2)}
    dust(c,216,216,96,65,['#ffcb69','#a81c36','#fff4d6'],2.5);
    oval(c,206,238,24,18,'#ffbc3b88');
   }else if(d==='pomegranate'){
    for(let i=0;i<56;i++){let a=range(0,TAU),rr=sqrt(rand())*104;oval(c,216+cos(a)*rr,216+sin(a)*rr,12,10,radial(c,212+cos(a)*rr,212+sin(a)*rr,14,'#ff8c9e','#d9142c','#6e0612'));oval(c,213+cos(a)*rr,213+sin(a)*rr,3,2,'#ffffffaa')}
   }
  }
  break;
 }
 case 'dinoEgg':{
  shadow(c,16,16,5,'rgba(32,48,42,.42)');
  let egg=[216,86,'C',128,86,98,176,104,264,'C',110,334,158,362,216,362,'C',274,362,322,334,328,264,'C',334,176,304,86,216,86,'Z'];
  shape(c,egg,radial(c,180,152,210,c0,c1,c2));clearSh(c);
  c.save();path(c,egg);c.clip();
  for(let i=0;i<16;i++)oval(c,range(116,316),range(112,338),range(8,22),range(6,16),c3+'66',null,0,range(0,TAU));
  // Jagged dark gap peeking baby dino eyes
  let crack=[104,218,148,196,178,226,216,192,254,228,286,196,332,220,332,248,286,226,254,256,216,222,178,254,148,226,104,244,'Z'];
  shape(c,crack,'#1c382e');
  ball(c,188,224,14,14,['#ffef9e','#e0a81c','#2e2408'],.8);
  ball(c,244,224,14,14,['#ffef9e','#e0a81c','#2e2408'],.8);
  oval(c,188,224,5,10,'#0e1714');oval(c,244,224,5,10,'#0e1714');
  shine(c,168,148,38,18,.48,-.45);
  c.restore();
  break;
 }
 case 'ribbonBow':{
  if(d==='butterfly'){
   oval(c,216,216,168,148,radial(c,216,216,168,c0+'48',c3+'30','#00000000'));
   for(let sgn of [-1,1])local(c,216,216,0,()=>{
    c.scale(sgn,1);
    let up=[-6,-16,'C',-44,-138,-178,-126,-156,-12,'C',-144,44,-72,38,-6,0,'Z'];
    let lo=[-6,8,'C',-62,18,-132,76,-106,132,'C',-76,162,-26,108,-6,38,'Z'];
    shape(c,up,radial(c,-86,-66,130,c0,c1,c2),'#e8ffffaa',2);
    shape(c,lo,radial(c,-64,82,92,c3,c1,c2),'#ffe0ffaa',1.8);
    extraSparkle(c,-96,-54,9,'#ffffffea');extraSparkle(c,-72,72,7,'#ffffffdd');
   });
   oval(c,216,216,10,56,'#211438','#8ef7ff',1.5);
  }else if(d==='custom-heart'){
   if(s.dark)oval(c,216,218,166,156,radial(c,216,218,166,c0+'48',c1+'2a','#00000000'));
   shadow(c,16,15,5,'rgba(44,18,28,.38)');
   let ht=[216,138,'C',172,70,74,106,86,196,'C',98,274,174,316,216,356,'C',258,316,334,274,346,196,'C',358,106,260,70,216,138,'Z'];
   shape(c,ht,radial(c,174,158,202,c0,c1,c2));clearSh(c);
   c.save();path(c,ht);c.clip();
   if(s.shellStyle==='cookie')dust(c,216,216,138,140,[c0,c2,'#5c311077'],2.4);
   else shine(c,152,158,42,18,s.shellStyle==='sugar'?.58:.36,-.52);
   c.fillStyle=lin(c,100,100,320,340,'rgba(255,250,242,.14)','rgba(255,255,255,0)','rgba(32,12,24,.22)');c.fillRect(60,80,310,300);
   if(s.sparkles)for(let i=0;i<12;i++)extraSparkle(c,range(118,314),range(134,300),range(4,10),'#ffffffd8');
   c.restore();
  }else if(d==='rose-heart'){
   shadow(c,16,15,5,'rgba(84,22,46,.38)');
   let ht=[216,138,'C',172,70,74,106,86,196,'C',98,274,174,316,216,356,'C',258,316,334,274,346,196,'C',358,106,260,70,216,138,'Z'];
   shape(c,ht,radial(c,178,162,198,c0,c1,c2),'rgba(164,52,96,.22)',1.4);clearSh(c);
   extraFacetHighlight(c,[122,162,216,144,242,218,154,246,'Z'],.24);
   shine(c,152,158,36,16,.72,-.55);
   extraSparkle(c,268,176,12,'#ffffffea');extraSparkle(c,184,278,8,'#ffffffdd');
  }else{
   // Plump sugar-glazed ribbon bow
   for(let sgn of [-1,1])local(c,216,208,0,()=>{
    c.scale(sgn,1);
    shadow(c,12,12,4,'rgba(72,24,44,.36)');
    shape(c,[18,22,86,152,52,166,10,54,'Z'],lin(c,10,22,86,166,c1,c2));
    shape(c,[14,0,'C',78,-102,162,-68,154,10,'C',148,74,78,86,14,16,'Z'],radial(c,88,-18,104,c0,c1,c2));clearSh(c);
    shine(c,86,-28,38,11,.68,-.25);
   });
   ball(c,216,208,34,34,[c0,c1,c3],.85);
  }
  break;
 }
 case 'crystalCluster':{
  if(d==='custom-crystal'){
   if(s.dark)oval(c,216,216,166,154,radial(c,216,216,166,c0+'48',c1+'28','#00000000'));
   const acc=s.fill2?'#'+s.fill2:c3;
   const shards=[[-96,246,-132,128,-54,218,c2],[-52,258,-72,88,6,232,c1],[6,264,0,62,64,232,c0],[52,258,76,94,108,236,c1],[94,252,138,142,118,256,acc]];
   for(let [x1,y1,tx,ty,x2,y2,col] of shards){
    shadow(c,10,10,3,'rgba(18,16,42,.34)');
    shape(c,[216+x1,y1,216+tx,ty,216+x2,y2,216+(x1+x2)/2,y2+68,'Z'],lin(c,216+tx,ty,216+x2,y2+68,c0,col,c2));clearSh(c);
    shape(c,[216+tx,ty,216+x1*.6+x2*.4,y1-8,216+x1,y1,'Z'],'rgba(255,255,255,.28)');
    shape(c,[216+tx,ty,216+(x1+x2)/2,y2+68,216+x2,y2,'Z'],'rgba(18,12,32,.18)');
   }
   if(s.sparkles)for(let i=0;i<12;i++)extraSparkle(c,range(118,314),range(96,288),range(4,10),'#ffffffd8');
   break;
  }
  if(s.dark)oval(c,216,216,164,152,radial(c,216,216,164,c0+'4a',c1+'28','#00000000'));
  const shards=[[-96,246,-132,128,-54,218,c2],[-52,258,-72,88,6,232,c1],[6,264,0,62,64,232,c0],[52,258,76,94,108,236,c1],[94,252,138,142,118,256,c3]];
  for(let [x1,y1,tx,ty,x2,y2,col] of shards){
   shadow(c,10,10,3,'rgba(18,16,42,.38)');
   shape(c,[216+x1,y1,216+tx,ty,216+x2,y2,216+(x1+x2)/2,y2+68,'Z'],lin(c,216+tx,ty,216+x2,y2+68,c0,col,c2),'rgba(255,255,255,.34)',1);clearSh(c);
   extraFacetHighlight(c,[216+tx,ty,216+x1*.6+x2*.4,y1-8,216+x1,y1,'Z'],.3);
   shape(c,[216+tx,ty,216+(x1+x2)/2,y2+68,216+x2,y2,'Z'],'rgba(18,12,32,.2)');
  }
  for(let i=0;i<10;i++)extraSparkle(c,range(118,314),range(96,288),range(4,12),'#ffffffea');
  break;
 }
 case 'galaxyOrb':{
  if(s.dark)oval(c,216,216,166,158,radial(c,216,216,166,c0+'58',c1+'34','#00000000'));
  shadow(c,18,16,5,'rgba(14,14,38,.48)');
  oval(c,216,216,144,142,radial(c,178,170,188,c0,c1,c2));clearSh(c);
  c.save();oval(c,216,216,142,140);c.clip();
  if(d==='nebula'){
   oval(c,168,186,96,74,radial(c,168,186,96,c3+'bb','#00000000'));
   for(let i=0;i<42;i++)oval(c,range(92,340),range(92,340),range(1.2,3.4),range(1.2,3.4),pick(['#ffffff','#a8ffff','#ffc2ec']));
   for(let i=0;i<10;i++)extraSparkle(c,range(112,320),range(112,320),range(5,13),'#ffffffea');
  }else if(d==='firefly'){
   for(let i=0;i<14;i++){let fx=range(118,314),fy=range(118,314),fr=range(8,22);oval(c,fx,fy,fr,fr,radial(c,fx,fy,fr,'#fffab8ee','#ffcf3a66','#ffcf3a00'));oval(c,fx,fy,3,3,'#ffffff')}
  }else if(d==='sakura-dome'){
   for(let [sx,sy,sr,sa] of [[176,174,26,.3],[258,204,22,-.4],[198,266,24,.1],[252,262,18,.6],[154,238,17,-.2]])extraBlossom(c,sx,sy,sr,'#ff9ec4','#fff3a6',sa);
   dust(c,216,216,118,48,['#ffe885','#ffffffdd'],3);
  }else if(d==='amber-bee'){
   for(let i=0;i<16;i++)oval(c,range(128,304),range(128,304),18,16,null,'#a6520633',2);
   local(c,216,216,-.4,()=>{
    oval(c,-18,-18,22,12,'#ffffff99',null,0,-.5);oval(c,18,-18,22,12,'#ffffff99',null,0,.5);
    oval(c,0,0,28,18,'#ffcb29','#301604',2);
    for(let x of [-10,0,10])shape(c,[x,-16,x,16],null,'#2b1404',5);
   });
  }
  shine(c,168,148,58,26,.68,-.48);
  c.restore();
  extraRimAO(c,216,216,144,142,.18);
  break;
 }
 case 'sushiRoll':{
  // 17 bespoke Japanese sushi & wagashi silhouettes
  if(d==='tamago'){
   local(c,216,216,-.14,()=>{
    shadow(c,16,15,5,'rgba(64,34,6,.42)');
    rect(c,-144,-92,288,184,26,lin(c,0,-92,0,92,c0,c1,c2));clearSh(c);
    c.save();rect(c,-142,-90,284,180,24,'#00000000');c.clip();
    for(let i=-2;i<=2;i++)shape(c,[-146,i*34,'Q',0,i*34+8,146,i*34-4],null,i%2?'#a8640855':'#fff8c455',6);
    extraCrumbTexture(c,0,0,130,60,['#c97b1255','#fff8d666']);
    rect(c,-26,-96,52,192,4,'#14241a');
    for(let i=0;i<14;i++)oval(c,range(-20,20),range(-80,80),3,1.5,'#2d473666');
    shine(c,-62,-44,58,18,.34,-.18);
    c.restore();
   });
  }else if(d==='nigiri'||d==='mentaiko-roll'){
   local(c,216,216,-.18,()=>{
    shadow(c,16,16,5,'rgba(56,24,8,.46)');
    oval(c,0,26,126,64,radial(c,-20,16,136,'#fffefa','#f0ece0','#cfc7b8'));clearSh(c);
    let fish=[-152,16,'C',-138,-78,-36,-88,26,-78,'C',108,-66,156,-14,148,26,'C',84,48,-84,54,-152,16,'Z'];
    shape(c,fish,lin(c,-120,-64,120,38,c0,c1,c2));
    c.save();path(c,fish);c.clip();
    if(d==='nigiri'){
     for(let i=-3;i<=3;i++)shape(c,[i*44-22,-84,'Q',i*44+6,-20,i*44-16,54],null,'#3b120466',7);
     shine(c,-36,-32,76,16,.52,-.08);
     dust(c,0,-10,96,26,['#fff5c8','#e6be6c'],2);
    }else{
     for(let i=-4;i<=4;i++)shape(c,[i*36-18,-86,'Q',i*36+12,-14,i*36-8,54],null,'rgba(255,244,230,.58)',5);
     extraGlazeDrip(c,[-98,-12,'C',-54,-46,24,22,92,-24],'#ff825c','rgba(255,240,225,.6)',18);
     for(let i=0;i<16;i++)oval(c,range(-92,92),range(-42,16),range(4,10),range(2,5),'rgba(92,28,8,.42)',null,0,range(0,TAU));
    }
    c.restore();
    if(d==='nigiri')rect(c,-20,-82,40,146,3,'#14241a');
   });
  }else if(d==='maki'){
   shadow(c,18,16,5,'rgba(24,20,12,.48)');
   oval(c,216,222,138,128,radial(c,188,168,176,'#2d4a3a','#14231b','#0a120e'));clearSh(c);
   oval(c,216,214,122,112,radial(c,196,192,132,'#fffefa','#f1ece0','#cfc7b8'));
   for(let i=0;i<90;i++){let a=range(0,TAU),rr=sqrt(rand())*108;oval(c,216+cos(a)*rr,214+sin(a)*rr*.92,6,3.2,'#fffefa','#a89e8c33',.4,range(0,TAU))}
   oval(c,216,214,72,66,radial(c,196,196,76,c0,c1,c2));
   for(let i=0;i<28;i++){let a=range(0,TAU),rr=sqrt(rand())*58;oval(c,216+cos(a)*rr,214+sin(a)*rr*.92,4.4,4.2,pick(['#ff9470','#ffd4be','#d93f2b']))}
   extraGlazeDrip(c,[162,216,'Q',216,174,270,216],'rgba(255,212,188,.55)','rgba(255,255,255,.6)',14);
   shine(c,182,168,34,14,.42,-.45);
  }else if(d==='onigiri'){
   shadow(c,16,16,5,'rgba(44,36,24,.4)');
   let tri=[216,84,'C',262,84,358,248,344,306,'C',334,344,274,346,216,346,'C',158,346,98,344,88,306,'C',74,248,170,84,216,84,'Z'];
   shape(c,tri,radial(c,186,168,210,'#fffefa','#f3efe4','#d1c8b7'));clearSh(c);
   c.save();path(c,tri);c.clip();
   for(let i=0;i<160;i++)oval(c,range(96,336),range(102,338),7,3.8,pick(['#fffefa','#efeae0','#dfd8c9']),'#a59c8c38',.4,range(0,TAU));
   rect(c,148,238,136,118,8,lin(c,148,238,284,356,'#253d2e','#111d16','#09110c'));
   c.restore();
   oval(c,216,176,34,28,radial(c,206,168,36,'#ff8a9c',c3,'#8f1428'));
   shine(c,204,166,11,6,.68,-.4);
  }else if(d==='dorayaki'){
   shadow(c,18,16,5,'rgba(56,28,8,.46)');
   oval(c,216,238,144,116,radial(c,196,218,156,'#b36824','#7a3e0e','#401c05'));clearSh(c);
   oval(c,216,222,140,104,radial(c,216,222,142,'#6e232c','#3f1018'));
   oval(c,216,204,142,110,radial(c,186,168,176,c0,c1,c2));
   c.save();oval(c,216,204,142,110);c.clip();
   extraCrumbTexture(c,216,204,132,120,['#7d3e0a44','#ffe49e55']);
   shine(c,176,158,54,20,.38,-.3);
   c.restore();
   extraRimAO(c,216,204,142,110,.16);
  }else if(d==='taiyaki'){
   local(c,216,218,-.18,()=>{
    shadow(c,16,15,5,'rgba(56,28,6,.46)');
    let body=[-148,12,'C',-126,-84,-12,-98,64,-44,'Q',114,-82,152,-88,'Q',126,-16,156,56,'Q',106,44,64,28,'C',-12,92,-124,96,-148,12,'Z'];
    shape(c,body,radial(c,-36,-22,190,c0,c1,c2));clearSh(c);
    c.save();path(c,body);c.clip();
    for(let row=-1;row<=1;row++)for(let col=-1;col<=2;col++){
     oval(c,-38+col*34,row*28+(col%2)*12,18,16,null,'#75390a55',2.6);
    }
    oval(c,-92,-12,9,9,'#592806');oval(c,-94,-14,2.8,2.8,'#fff4d0');
    shape(c,[-126,18,'Q',-96,40,-68,20],null,'#7d232b',6);
    extraCrumbTexture(c,0,0,140,80,['#87410844','#ffe69e55']);
    c.restore();
   });
  }else if(d==='dango'){
   local(c,216,216,-.62,()=>{
    shadow(c,10,9,3,'rgba(44,24,10,.36)');
    rect(c,-6,-168,12,356,5,lin(c,-6,0,6,0,'#805128','#ebd19c','#9e6d39'));clearSh(c);
    const colsArr=[['#ffd4e2','#ff94b4','#c75274'],['#fffdf9','#f2ede2','#c4bba9'],['#c8f09c','#7cc248','#3f751c']];
    for(let i=0;i<3;i++)ball(c,0,-88+i*88,52,48,colsArr[i],.42);
   });
  }else if(d==='yokan'){
   local(c,216,216,-.12,()=>{
    shadow(c,16,15,5,'rgba(44,18,28,.42)');
    rect(c,-122,-102,244,204,22,lin(c,-122,-102,122,102,c0,c1,c2));clearSh(c);
    c.save();rect(c,-120,-100,240,200,20,'#00000000');c.clip();
    c.fillStyle=lin(c,-120,-100,120,100,'rgba(255,212,228,.55)','rgba(255,212,228,.08)','rgba(64,18,38,.45)');
    c.fillRect(-122,-102,244,204);
    for(let [bx,by,ba] of [[-48,-36,.3],[44,24,-.4],[12,-48,.8],[-42,48,.1]])extraBlossom(c,bx,by,24,'#ff9ec2','#fff2a8',ba);
    shine(c,-48,-52,64,18,.5,-.28);
    extraDewDrops(c,0,0,96,6);
    c.restore();
   });
  }else if(d==='ramen-egg'){
   shadow(c,16,15,5,'rgba(48,24,6,.44)');
   oval(c,216,218,128,146,radial(c,184,176,178,'#d69454','#94501c','#522609'));clearSh(c);
   oval(c,216,218,112,130,radial(c,192,188,136,'#fffef9','#f6efe0','#ddd0b8'));
   ball(c,216,232,68,70,['#ffda66','#ff8c12','#cf4b04','#8a2402'],.88);
   extraGlazeDrip(c,[172,224,'C',198,192,238,264,264,228],'rgba(255,152,24,.4)','rgba(255,255,255,.72)',10);
   shine(c,186,198,26,11,.85,-.5);
  }else if(d==='parfait'){
   shadow(c,16,16,5,'rgba(32,42,20,.44)');
   let glass=[138,148,294,148,256,334,176,334,'Z'];
   shape(c,[162,334,270,334,252,362,180,362,'Z'],lin(c,162,334,270,362,'#eaf2ef','#b0bfb8'));
   shape(c,glass,lin(c,148,148,284,334,c0,c1,c2));clearSh(c);
   c.save();path(c,glass);c.clip();
   c.fillStyle='#fffdf7cc';c.fillRect(130,224,180,28);
   c.fillStyle='#5c3a2499';c.fillRect(130,278,180,32);
   shine(c,166,234,14,72,.45,.15);
   c.restore();
   ball(c,216,132,74,48,[c0,c1,c2],.3);
   ball(c,166,144,24,24,['#fffdf7','#f0e8d6','#c7bca8'],.4);
   ball(c,266,144,24,24,['#fffdf7','#f0e8d6','#c7bca8'],.4);
   local(c,254,96,.38,()=>rect(c,-8,-46,16,78,5,'#d99b44'));
   for(let [wx,wy] of [[192,118],[236,126]])ball(c,wx,wy,16,16,['#fff8e6','#f2eadc','#cfc4b2'],.3);
  }else if(d==='sando'){
   local(c,216,216,-.06,()=>{
    shadow(c,16,16,5,'rgba(56,34,18,.38)');
    let tri=[-136,-116,144,116,-136,116,'Z'];
    shape(c,tri,lin(c,-120,-80,100,116,'#fffef9','#f7eee0','#dec9ad'));clearSh(c);
    c.save();path(c,tri);c.clip();
    shape(c,[-140,-124,152,124,126,148,-156,-98,'Z'],'#d19c5c');
    shape(c,[-140,104,150,104,150,130,-140,130,'Z'],'#d19c5c');
    shape(c,[-150,-116,-122,-116,-122,126,-150,126,'Z'],'#d19c5c');
    for(let [sx,sy] of [[-76,22],[-18,52],[46,84]])ball(c,sx,sy,30,26,['#ff9eb0','#e62436','#960e1c'],.55);
    c.restore();
    shine(c,-56,28,38,14,.32,.4);
   });
  }else if(d==='warabi'){
   shadow(c,16,15,5,'rgba(44,24,8,.42)');
   oval(c,216,218,144,136,radial(c,192,192,156,'#4d3020','#2e190e','#170c06'));clearSh(c);
   oval(c,216,218,124,116,radial(c,196,196,132,'#824e1c','#4a2409','#210d02'));
   for(let [wx,wy,wa] of [[168,176,.2],[246,184,-.3],[178,256,-.2],[252,248,.35],[214,214,.08]]){
    local(c,wx,wy,wa,()=>{
     shadow(c,5,5,2,'rgba(24,10,4,.42)');
     rect(c,-26,-24,52,48,12,lin(c,-26,-24,26,24,c0,c1,c2));clearSh(c);
     shine(c,-8,-8,14,6,.36,-.4);
    });
   }
   extraCrumbTexture(c,216,218,116,90,['#e6b65a99','#f5d68a88','#8f5d1e66']);
  }else if(d==='montblanc'){
   shadow(c,16,16,5,'rgba(48,26,10,.44)');
   oval(c,216,294,132,48,radial(c,192,282,138,'#e5b568','#a86c28','#663a0e'));clearSh(c);
   oval(c,216,232,118,96,radial(c,192,196,130,c0,c1,c2));
   for(let i=0;i<14;i++){
    let y=282-i*14,w=118-i*7.5;
    shape(c,[216-w,y,'C',216-w*.3,y-14,216+w*.3,y+12,216+w,y-4],null,i%2?c1:c2,9);
    shape(c,[216-w*.86,y-2,'Q',216,y-10,216+w*.86,y-6],null,'rgba(255,244,214,.3)',2);
   }
   ball(c,216,106,30,28,['#d9a06c','#8a461c','#3f1a06'],.6);
   dust(c,216,184,116,60,['#fffef6aa'],2);
  }else if(d==='matcha-crepe'){
   shadow(c,16,16,5,'rgba(24,42,16,.44)');
   let wd=[88,224,226,336,346,246,208,136,'Z'];
   shape(c,wd,lin(c,94,256,340,256,'#fffef6','#eef5d8',c1));clearSh(c);
   for(let i=0;i<8;i++){
    let t=i/8;
    shape(c,[88+t*18,224-t*4+i*12,'Q',156,282-i*10,224,336-i*15],null,i%2?c1:'#fffdf2',5.5);
   }
   shape(c,[88,224,'C',124,128,228,108,346,246,208,136,'Z'],radial(c,206,158,154,c0,c1,c2));
   extraCrumbTexture(c,206,166,92,70,['#2d591c66','#d9f2a866']);
  }else if(d==='octo-bento'){
   shadow(c,16,16,5,'rgba(36,18,12,.46)');
   rect(c,72,96,288,244,34,'#382018','#8c583a',4);clearSh(c);
   oval(c,156,218,74,98,radial(c,144,196,84,'#fffefa','#f0ece2','#d1c8b8'));
   for(let i=0;i<50;i++)oval(c,range(96,216),range(136,300),6,3.2,'#fffefa','#a89e8c33',.4,range(0,TAU));
   for(let [ox,oy,oa] of [[282,172,.22],[280,264,-.18]]){
    local(c,ox,oy,oa,()=>{
     for(let k=-2;k<=2;k++)shape(c,[k*9,12,'Q',k*17,32,k*22,42],null,c1,8);
     ball(c,0,-10,36,34,[c0,c1,c2],.55);
     oval(c,-11,-12,4,4,'#1a0d0a');oval(c,11,-12,4,4,'#1a0d0a');
    });
   }
  }else{
   // cheese-mochi
   local(c,216,218,-.08,()=>{
    shadow(c,16,15,5,'rgba(56,34,12,.42)');
    rect(c,-136,-92,272,184,38,lin(c,-136,-92,136,92,c0,c1,c2));clearSh(c);
    c.save();rect(c,-134,-90,268,180,36,'#00000000');c.clip();
    extraGlazeDrip(c,[-92,-22,'C',-24,42,38,-36,96,24],'#ffdc5c','rgba(255,255,232,.66)',28);
    for(let i=0;i<16;i++)oval(c,range(-110,110),range(-72,72),range(8,22),range(6,14),'rgba(148,74,14,.32)',null,0,range(0,TAU));
    shine(c,-48,-46,56,16,.44,-.24);
    c.restore();
   });
  }
  break;
 }
 case 'iceCreamCone':{
  if(d==='shaved-ice'){
   shadow(c,16,16,5,'rgba(36,52,72,.38)');
   oval(c,216,284,132,56,radial(c,192,274,136,'#ffffff','#dcebf2','#9cb5c4'));clearSh(c);
   let mound=[102,276,'C',104,132,164,86,216,86,'C',268,86,328,132,330,276,'Q',216,322,102,276,'Z'];
   shape(c,mound,radial(c,186,148,184,c0,c1,c2));
   c.save();path(c,mound);c.clip();
   extraCrumbTexture(c,216,196,126,180,['#ffffffaa','#c8f2ff88',c1+'88']);
   extraGlazeDrip(c,[122,158,'C',162,134,186,216,216,174,'C',246,136,274,204,312,156],c3,'rgba(255,255,255,.5)',22);
   c.restore();
   extraDewDrops(c,216,216,102,7);
  }else if(d==='mcflurry'){
   shadow(c,16,16,5,'rgba(44,28,18,.42)');
   let cup=[122,166,310,166,280,356,152,356,'Z'];
   shape(c,cup,lin(c,122,166,310,356,'#f4f7fc','#dce3ee','#b8c4d6'));clearSh(c);
   oval(c,216,166,94,34,radial(c,196,156,104,'#fffef9','#f0ece2','#d4cbb8'));
   ball(c,216,138,76,46,[c0,c1,c2],.32);
   extraCrumbTexture(c,216,146,84,90,['#2b1e1b','#4a342e','#1a110f']);
   local(c,268,94,.42,()=>rect(c,-9,-56,18,108,5,'#3d78d8'));
  }else{
   // Classic waffle cone base (cone/scoop coords already centered at x=216)
   local(c,0,206,0,()=>{
    shadow(c,16,16,5,'rgba(56,30,10,.42)');
    let cone=[146,16,286,16,216,166,'Z'];
    shape(c,cone,lin(c,146,16,286,16,'#a3601e','#e6a64c','#f5c97a','#b87124'));clearSh(c);
    c.save();path(c,cone);c.clip();
    for(let i=-5;i<=5;i++)shape(c,[216+i*22-120,0,216+i*22+120,180,'M',216+i*22+120,0,216+i*22-120,180],null,'#733b0c55',2.6);
    c.restore();
    if(d==='double-scoop'){
     ball(c,216,-4,74,62,[c0,c1,c2],.32);
     ball(c,216,-72,62,56,[c3,'#fff8e6',c1],.38);
     extraSprinkles(c,216,-72,48,14);
    }else if(d==='sundae'){
     ball(c,216,-14,76,56,[c0,c1,c2],.35);
     extraGlazeDrip(c,[162,-26,'C',184,-52,216,14,248,-36,'Q',268,-12,256,18],'#4a2010','rgba(255,255,255,.45)',14);
     ball(c,228,-66,22,22,['#ff9eb0','#e32436','#8e0d1a'],.75);
    }else if(d==='choco-cone'){
     ball(c,216,-6,76,58,[c0,c1,c2],.3);
     ball(c,216,-56,56,42,[c0,c1,c2],.36);
     extraGlazeDrip(c,[156,-8,'Q',216,28,274,-8],c3,'rgba(255,255,255,.4)',16);
    }else if(d==='sakura-soft'){
     for(let i=0;i<4;i++)oval(c,216,-12-i*26,78-i*14,28,radial(c,196,-18-i*26,82-i*12,c0,c1,c2));
     extraBlossom(c,254,-58,18,'#ff9ac2','#fff3a8',.3);
    }else if(d==='coconut-ash'){
     for(let i=0;i<4;i++)oval(c,216,-12-i*26,78-i*14,28,radial(c,196,-18-i*26,82-i*12,c0,c1,c2));
     extraSprinkles(c,216,-36,52,10,['#ffffff','#ffd84d','#ff8fb0']);
    }else{
     // soft-serve swirl
     for(let i=0;i<4;i++)oval(c,216,-10-i*27,80-i*15,29,radial(c,194,-18-i*27,86-i*13,c0,c1,c2));
     shape(c,[216,-106,'Q',232,-126,214,-138,'Q',200,-122,206,-102],c0);
    }
   });
  }
  break;
 }
 case 'popsicle':{
  local(c,216,204,-.18,()=>{
   // Rounded flat wooden popsicle stick
   shadow(c,10,9,3,'rgba(44,24,10,.38)');
   rect(c,-20,92,40,92,16,lin(c,-20,138,20,138,'#a36f3d','#f2d6a8','#ba8752'));clearSh(c);
   if(d==='watermelon-bar'){
    shadow(c,16,15,5,'rgba(52,16,18,.42)');
    let p=[-88,-126,'C',-88,-172,88,-172,88,-126,88,96,'Q',88,112,72,112,-72,112,'Q',-88,112,-88,96,'Z'];
    shape(c,p,lin(c,0,-168,0,112,c0,c1,c2,'#e8f5c8','#459e30'));clearSh(c);
    for(let [sx,sy] of [[-38,-82],[12,-104],[44,-66],[-28,-22],[28,-12],[-42,24]])oval(c,sx,sy,5,8,'#241410');
    shine(c,-42,-42,14,76,.48,0);
   }else{
    shadow(c,16,15,5,'rgba(44,22,12,.44)');
    let p=[-84,-128,'C',-84,-170,84,-170,84,-128,84,92,'Q',84,112,64,112,-64,112,'Q',-84,112,-84,92,'Z'];
    shape(c,p,lin(c,-84,-160,84,112,c0,c1,c2));clearSh(c);
    c.save();path(c,p);c.clip();
    if(d==='rainbow-bar'){
     const bands=['#ff6b8b','#ffc44d','#8ce870','#64d8f5','#b084ff'];
     for(let i=0;i<5;i++){c.fillStyle=bands[i];c.fillRect(-90,-172+i*58,180,62)}
    }else if(d==='magnum-almond'||d==='caramel-bar'){
     for(let i=0;i<18;i++)oval(c,range(-68,68),range(-132,88),range(5,10),range(4,7),d==='caramel-bar'?'#f7d082':'#f2d6a0',null,0,range(0,TAU));
     shape(c,[-88,-168,88,-168,88,-108,'Q',24,-138,-88,-96,'Z'],'rgba(255,255,255,.16)');
    }else if(d==='mint-choco-bar'){
     for(let i=0;i<24;i++)chip(c,range(-66,66),range(-134,88),range(3,9),'#301812');
    }else if(d==='mango-coat'||d==='lemon-slush-bar'||d==='berry-yogurt'){
     extraGlazeDrip(c,[-84,-56,'C',-24,-12,32,-78,84,-34],c3,'rgba(255,255,255,.46)',24);
    }else if(d==='taro-bar'||d==='durian-brick'){
     for(let i=0;i<5;i++)shape(c,[-86,-96+i*48,'Q',0,-72+i*44,86,-104+i*48],null,'rgba(255,255,255,.18)',10);
    }
    shine(c,-44,-36,14,82,.42,0);
    extraDewDrops(c,0,-12,72,7);
    c.restore();
    // Classic recessed twin vertical grooves
    shape(c,[-34,-118,-34,76,'M',34,-118,34,76],null,'rgba(0,0,0,.09)',8);
   }
  });
  break;
 }
 case 'snackBiscuit':{
  if(d==='oreo'){
   shadow(c,18,16,5,'rgba(24,18,22,.46)');
   oval(c,216,228,136,128,'#262023');clearSh(c);
   oval(c,216,216,134,124,'#f7f5f0');
   oval(c,216,204,136,126,radial(c,186,168,164,c0,c1,c2));
   oval(c,216,204,104,96,null,'rgba(255,255,255,.1)',3);
   star(c,216,204,88,16,null,'rgba(255,255,255,.12)');
   extraCrumbTexture(c,216,204,116,90,['#120e10aa','#5c4d4a66']);
  }else if(d==='pocky-pack'){
   for(let i=-3;i<=3;i++){
    local(c,216+i*24,218,i*.09,()=>{
     shadow(c,4,4,2,'rgba(44,24,12,.3)');
     rect(c,-8,-126,16,252,8,'#e5b466');clearSh(c);
     rect(c,-9,-128,18,168,8,lin(c,-9,-44,9,-44,c0,c1,c2));
     shine(c,-3,-62,3,48,.5,0);
    });
   }
  }else if(d==='eggtart'){
   shadow(c,18,16,5,'rgba(56,30,8,.44)');
   star(c,216,218,148,18,'#e0a448','#9e6014');clearSh(c);
   oval(c,216,218,118,114,radial(c,192,190,128,'#fff4a8',c0,c1,c2));
   for(let i=0;i<7;i++)oval(c,range(148,284),range(158,278),range(10,24),range(6,16),'rgba(78,30,4,.36)',null,0,range(0,TAU));
   shine(c,182,178,44,18,.52,-.42);
  }else if(d==='egg-roll'){
   for(let [ex,ey,ea] of [[186,210,-.48],[242,226,-.42]]){
    local(c,ex,ey,ea,()=>{
     shadow(c,10,10,3,'rgba(56,28,8,.4)');
     rect(c,-124,-34,248,68,26,lin(c,0,-34,0,34,c0,c1,c2));clearSh(c);
     oval(c,118,0,18,32,'#6b380c');oval(c,118,0,10,20,'#3b1c04');
     extraCrumbTexture(c,0,0,102,55,['#8a4c1255','#fff4c466']);
    });
   }
  }else if(d==='honey-chips'){
   for(let [cx,cy,ca] of [[178,194,-.3],[252,232,.26],[212,216,-.06]]){
    local(c,cx,cy,ca,()=>{
     shadow(c,10,10,3,'rgba(64,34,6,.36)');
     oval(c,0,0,104,88,radial(c,-26,-24,118,c0,c1,c2));clearSh(c);
     extraCrumbTexture(c,0,0,88,75,['#8f540a55','#fff8c488']);
    });
   }
  }else{
   // Round/square cookies & crackers (waffle-caramel, matcha-cookie, cheese-wafer, choco-chip, nori-senbei, cheese-cracker, almond-tuile)
   shadow(c,16,15,5,'rgba(52,28,10,.42)');
   if(d==='cheese-wafer'||d==='cheese-cracker'){
    local(c,216,216,-.08,()=>{
     rect(c,-122,-112,244,224,24,lin(c,-122,-112,122,112,c0,c1,c2));clearSh(c);
     for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)oval(c,i*42,j*38,6,6,'rgba(112,56,8,.34)');
     extraCrumbTexture(c,0,0,106,80,['#fff8c466','#b86c1455']);
    });
   }else{
    oval(c,216,216,138,132,radial(c,182,176,166,c0,c1,c2));clearSh(c);
    c.save();oval(c,216,216,136,130);c.clip();
    if(d==='waffle-caramel'){
     local(c,216,216,-.4,()=>{for(let i=-4;i<=4;i++)shape(c,[-150,i*30,150,i*30,'M',i*30,-150,i*30,150],null,'#6b380c55',3.2)});
    }else if(d==='choco-chip'||d==='matcha-cookie'){
     for(let i=0;i<14;i++)oval(c,range(118,314),range(124,308),range(9,16),range(7,13),d==='matcha-cookie'?'#fffdf6':'#3d1e10',null,0,range(0,TAU));
    }else if(d==='nori-senbei'){
     rect(c,156,226,120,126,8,'#15241b');
    }else if(d==='almond-tuile'){
     for(let i=0;i<16;i++)oval(c,range(128,304),range(134,298),18,10,'#f7e2b2','#b37c39',.8,range(0,TAU));
    }
    extraCrumbTexture(c,216,216,126,95,[c2+'66','#fff8d666']);
    c.restore();
   }
  }
  break;
 }
 case 'candyPack':{
  if(d==='marshmallow'){
   shadow(c,16,15,5,'rgba(64,38,48,.34)');
   rect(c,104,108,224,216,64,radial(c,180,156,196,c0,c1,c2));clearSh(c);
   for(let i=0;i<4;i++)shape(c,[114,158+i*38,'Q',216,142+i*38,318,158+i*38],null,'rgba(255,176,204,.32)',16);
   shine(c,170,152,58,20,.65,-.3);
  }else if(d==='plum-lollipop'){
   shadow(c,10,9,3,'rgba(52,20,24,.36)');
   rect(c,206,248,20,136,9,'#fffcf5');clearSh(c);
   ball(c,216,184,114,108,[c0,c1,c2],.82);
   oval(c,216,184,48,40,'#4a231c99');
  }else if(d==='popcorn-ball'||d==='caramel-popcorn'){
   shadow(c,16,15,5,'rgba(56,28,8,.4)');
   for(let i=0;i<22;i++){
    let a=range(0,TAU),rr=sqrt(rand())*102;
    ball(c,216+cos(a)*rr,216+sin(a)*rr,range(22,34),range(20,32),[c0,c1,c2],.26,range(0,TAU));
   }clearSh(c);
  }else if(d==='gummy-bear-bag'){
   const gb=[['#ff6b8b',154,174],['#ffd84d',278,176],['#70e8a6',168,268],['#78b8ff',266,272],['#c68cff',216,216]];
   for(let [col,bx,by] of gb){
    oval(c,bx-18,by-28,12,12,col);oval(c,bx+18,by-28,12,12,col);
    oval(c,bx,by-10,24,22,col);oval(c,bx,by+18,22,24,col);
    oval(c,bx-7,by-16,7,4,'rgba(255,255,255,.65)',null,0,-.4);
   }
  }else{
   // rainbow-skittles
   const rcols=['#ff4d6d','#ff9e2c','#ffe03b','#6be06b','#4cc9f0','#a874ff'];
   for(let i=0;i<18;i++){
    let a=range(0,TAU),rr=sqrt(rand())*108,col=rcols[i%rcols.length];
    ball(c,216+cos(a)*rr,216+sin(a)*rr,24,21,['#ffffff',col,diyShift(col,-.38)],.8);
   }
  }
  break;
 }
 case 'treasureGem':{
  if(s.dark)oval(c,216,216,170,160,radial(c,216,216,170,c0+'58',c1+'34','#00000000'));
  if(d==='pink-diamond'||d==='sapphire-prism'){
   shadow(c,18,16,5,'rgba(24,16,44,.42)');
   let gem=[126,156,306,156,348,208,216,356,84,208,'Z'];
   shape(c,gem,radial(c,192,188,186,c0,c1,c2));clearSh(c);
   extraFacetHighlight(c,[126,156,216,156,174,208,84,208,'Z'],.34);
   extraFacetHighlight(c,[174,208,258,208,216,356,'Z'],.22);
   shape(c,[216,156,306,156,348,208,258,208,'Z'],'rgba(16,12,38,.16)');
   extraSparkle(c,168,176,13,'#ffffffea');extraSparkle(c,268,244,9,'#ffffffd8');
  }else if(d==='jade-pendant'){
   shadow(c,16,15,5,'rgba(16,48,36,.42)');
   oval(c,216,218,136,136,radial(c,184,174,176,c0,c1,c2));clearSh(c);
   c.save();c.globalCompositeOperation='destination-out';oval(c,216,218,46,46,'#fff');c.restore();
   shape(c,[216,74,216,128],null,'#c93b3b',8);
   shine(c,166,156,48,18,.52,-.5);
  }else if(d==='unicorn-horn'){
   local(c,216,222,-.32,()=>{
    shadow(c,16,15,5,'rgba(44,24,62,.38)');
    let hn=[-68,136,0,-148,68,136,'Z'];
    shape(c,hn,lin(c,-48,120,48,-120,c0,c1,c2,c3));clearSh(c);
    for(let i=0;i<6;i++){let y=-84+i*36,w=14+i*9;shape(c,[-w,y,'Q',0,y+16,w,y-6],null,'rgba(255,255,255,.46)',5)}
    extraSparkle(c,0,-138,14,'#ffffffea');
   });
  }else if(d==='glow-mushroom'){
   oval(c,216,246,42,96,radial(c,206,240,86,'#f6f8ff','#b0bdd9','#647094'));
   let cap=[86,218,'C',84,96,348,96,346,218,'Q',216,248,86,218,'Z'];
   shape(c,cap,radial(c,192,138,176,c0,c1,c2));
   for(let [mx,my,mr] of [[156,154,18],[228,132,22],[284,174,15],[196,192,12]])oval(c,mx,my,mr,mr*.82,'rgba(255,255,255,.72)');
  }else if(d==='star-shell-box'){
   shadow(c,16,15,5,'rgba(18,22,48,.46)');
   let box=[84,248,'C',66,144,132,84,216,84,'C',300,84,366,144,348,248,'Q',216,356,84,248,'Z'];
   shape(c,box,radial(c,196,154,186,c0,c1,c2));clearSh(c);
   for(let i=-4;i<=4;i++){let a=i*.24;shape(c,[216,312,216+sin(a)*148,312-cos(a)*216],null,'rgba(255,255,255,.28)',3)}
   for(let i=0;i<10;i++)extraSparkle(c,range(118,314),range(118,296),range(4,11),'#ffffffea');
  }else if(d==='candy-cloud'){
   for(let [cx,cy,cr] of [[152,226,74],[282,228,72],[184,168,68],[252,172,66],[216,244,78]])ball(c,cx,cy,cr,cr*.88,[c0,c1,c2],.32);
   for(let i=0;i<10;i++)extraSparkle(c,range(108,324),range(128,286),range(4,11),'#ffffffea');
  }else if(d==='rainbow-bottle'){
   shadow(c,16,15,5,'rgba(16,18,44,.44)');
   rect(c,184,68,64,46,10,'#c4955c');
   rect(c,124,112,184,242,68,lin(c,124,112,308,354,c0,c1,c2,c3));clearSh(c);
   shine(c,162,216,16,86,.5,0);
   for(let i=0;i<12;i++)extraSparkle(c,range(148,284),range(144,322),range(4,10),'#ffffffea');
  }else if(d==='amber-brick'||d==='gold-foil-brick'||d==='glacier-block'||d==='honey-glass'){
   local(c,216,216,-.06,()=>{
    shadow(c,16,15,5,'rgba(24,18,12,.42)');
    rect(c,-126,-116,252,232,26,lin(c,-126,-116,126,116,c0,c1,c2));clearSh(c);
    c.save();rect(c,-124,-114,248,228,24,'#00000000');c.clip();
    extraFacetHighlight(c,[-126,-116,42,-116,-48,46,-126,12,'Z'],.24);
    if(d==='gold-foil-brick')dust(c,0,0,118,86,['#ffe875','#fff6b8','#f5a623'],4.6);
    else if(d==='glacier-block')extraDewDrops(c,0,0,102,10);
    shine(c,-48,-52,64,20,.46,-.32);
    c.restore();
   });
  }else if(d==='frost-crystal'||d==='sakura-pillar'){
   const shards=[[-86,256,-112,138,-40,224,c2],[-32,264,-42,84,22,232,c1],[18,266,22,62,82,234,c0],[68,256,112,126,118,256,c3]];
   for(let [x1,y1,tx,ty,x2,y2,col] of shards){
    shadow(c,10,10,3,'rgba(18,16,42,.36)');
    shape(c,[216+x1,y1,216+tx,ty,216+x2,y2,216+(x1+x2)/2,y2+68,'Z'],lin(c,216+tx,ty,216+x2,y2+68,c0,col,c2));clearSh(c);
    extraFacetHighlight(c,[216+tx,ty,216+x1*.6+x2*.4,y1-8,216+x1,y1,'Z'],.28);
   }
   if(d==='sakura-pillar')for(let [sx,sy] of [[156,184],[264,228],[216,144]])extraBlossom(c,sx,sy,18,'#ff9ec4','#fff3a8',.3);
  }else{
   // aurora-globe, star-egg, fire-opal, violet-nebula
   shadow(c,18,16,5,'rgba(14,14,38,.46)');
   oval(c,216,216,138,d==='star-egg'?152:136,radial(c,178,166,186,c0,c1,c2));clearSh(c);
   c.save();oval(c,216,216,136,d==='star-egg'?150:134);c.clip();
   oval(c,254,258,92,82,radial(c,254,258,92,c3+'99','#00000000'));
   for(let i=0;i<16;i++)extraSparkle(c,range(112,320),range(104,328),range(4,12),'#ffffffea');
   shine(c,168,148,54,24,.64,-.48);
   c.restore();
  }
  break;
 }
 case 'cuteFace':default:{
  const isDark=!!s.dark;
  if(isDark)oval(c,216,216,162,154,radial(c,216,216,162,c0+'48',c1+'30','#00000000'));
  if(d==='octopus'){
   for(let [tx,dx,ph] of [[138,-36,.5],[168,-20,-.4],[198,-6,.3],[234,6,-.3],[264,20,.4],[294,36,-.5]]){
    let p=[tx,236,'C',tx+dx*.5+sin(ph)*16,288,tx+dx-sin(ph)*16,326,tx+dx*.6,368];
    shape(c,p,null,c1,16);shape(c,p,null,'#e8ffffaa',4);
   }
  }
  if(d==='frog'){
   shadow(c,14,14,4,'rgba(24,52,22,.38)');
   oval(c,216,246,154,118,radial(c,192,224,160,'#7cc947','#3e8a26','#1c4a14'));clearSh(c);
   ball(c,156,124,38,38,[c0,c1,c2],.4);ball(c,276,124,38,38,[c0,c1,c2],.4);
  }
  if(d==='bunny'){
   for(let [ex,ea] of [[156,-.16],[276,.16]])local(c,ex,128,ea,()=>{ball(c,0,0,34,76,[c0,c1,c2],.3);oval(c,0,8,18,52,'#ffb8cb')});
  }else if(d==='bear'||d==='hamster'||d==='gummy-bear'){
   for(let ex of [132,300])ball(c,ex,132,42,40,[c0,c1,c2],d==='gummy-bear'?.75:.25);
  }else if(d==='shiba'||d==='cat'||d==='unicorn'){
   for(let [ex,sgn] of [[136,-1],[296,1]])local(c,ex,134,sgn*.18,()=>{
    shape(c,[-36,24,0,-58,36,24,'Z'],lin(c,0,-58,0,24,c0,c1,c2),'#ffffff77',1.5);
    shape(c,[-18,18,0,-32,18,18,'Z'],'#ffb6c8');
   });
   if(d==='unicorn')shape(c,[200,116,216,42,232,116,'Z'],lin(c,200,116,232,42,'#ffdf59','#fff9cc','#f5a623'));
  }else if(d==='pig'){
   for(let [ex,ea] of [[126,-.5],[306,.5]])local(c,ex,142,ea,()=>oval(c,0,0,36,26,radial(c,0,-8,38,c0,c1,c2)));
  }else if(d==='seal'||d==='penguin'||d==='turtle'){
   for(let sgn of [-1,1])oval(c,216+sgn*126,268,38,24,c2,null,0,sgn*.4);
  }
  if(d==='hedgehog'){
   star(c,216,204,154,18,c3,c2);
  }
  if(d==='turtle'){
   ball(c,216,226,132,124,[c0,c1,c2],.26);
   shape(c,[172,188,260,188,284,228,260,268,172,268,148,228,'Z'],null,'#2f592244',4);
  }else if(d==='gummy-bear'){
   ball(c,216,246,118,108,[c0,c1,c2],.72);
   ball(c,216,174,108,88,[c0,c1,c2],.85);
   for(let fx of [146,286])ball(c,fx,328,34,26,[c0,c1,c2],.6);
  }else{
   ball(c,216,222,126,112,[c0,c1,c2],isDark?.55:.28);
  }
  if(d==='penguin'){
   oval(c,216,242,92,82,'#fffdf9');oval(c,184,196,42,42,'#fffdf9');oval(c,248,196,42,42,'#fffdf9');
   shape(c,[198,214,234,214,216,238,'Z'],'#ffb833');
  }else if(d==='pig'){
   oval(c,216,238,44,30,'#ff94ad','#d95b7a',2);oval(c,202,238,6,9,'#9c2f4a');oval(c,230,238,6,9,'#9c2f4a');
  }else if(d==='shiba'||d==='bear'){
   oval(c,216,242,56,42,'#fff9f0');oval(c,216,226,13,9,'#2b1d18');
  }else{
   shape(c,[206,226,'Q',216,236,226,226],null,'#3b242c',3);
  }
  // Glossy kawaii eyes & rosy cheeks
  const ey=d==='frog'?124:d==='gummy-bear'?166:202;
  const ex=d==='frog'?60:46;
  for(let sgn of [-1,1]){
   oval(c,216+sgn*ex,ey,11.5,12.5,'#1e1626');
   oval(c,216+sgn*ex-3.2,ey-4.2,4,4,'#ffffff');
   oval(c,216+sgn*ex+3.2,ey+3.6,1.8,1.8,'rgba(255,255,255,.76)');
   if(d!=='frog')oval(c,216+sgn*74,ey+24,18,10,'#ff94b477');
  }
  break;
 }
 case 'dimsumBasket':{
  if(d==='hargow'){
   shadow(c,16,15,5,'rgba(56,36,16,.38)');
   oval(c,216,220,140,128,radial(c,196,202,144,'#edd29e','#c99d5e','#8f6530'));clearSh(c);
   oval(c,216,220,122,110,radial(c,196,202,126,'#f7ebd4','#d9ba86','#a67c44'));
   // Bamboo steamer weave ring accent
   oval(c,216,220,130,118,null,'rgba(110,72,28,.22)',2.4);
   // Plump scalloped crescent translucent har gow dumpling
   let dum=[106,238,'C',100,196,126,152,168,142,'Q',188,124,216,128,'Q',244,124,264,142,'C',306,152,332,196,326,238,'C',306,282,258,292,216,292,'C',174,292,126,282,106,238,'Z'];
   shadow(c,10,12,5,'rgba(44,24,10,.30)');
   shape(c,dum,radial(c,194,188,136,'#fffefa','#f4ece2','#d8c8b6'));clearSh(c);
   c.save();path(c,dum);c.clip();
   // Soft translucent curled shrimp silhouette peeking through skin
   oval(c,214,226,84,48,radial(c,206,216,86,'#ffd9cf','#f7a499','#e07970'));
   shape(c,[152,226,'C',158,186,256,184,274,222,'C',256,246,192,254,152,226,'Z'],'rgba(255,154,142,.42)');
   for(let [tx,ty] of [[186,206],[214,202],[242,208]])shape(c,[tx,ty,tx-4,ty+36],null,'rgba(255,244,240,.52)',4.5);
   // Curved sculpted translucent fan pleats radiating gracefully from belly
   for(let i=-3;i<=3;i++){
    let tx=216+i*24,bx=216+i*18,curve=i*10;
    shape(c,[tx,128,'Q',tx+curve,186,bx,274],null,'rgba(176,152,128,.38)',3.2);
    shape(c,[tx-2.2,130,'Q',tx+curve-2.2,186,bx-2,272],null,'rgba(255,255,255,.72)',1.8);
   }
   // Soft lower rim AO & glossy skin highlights
   shape(c,[114,248,'Q',216,304,318,248],null,'rgba(156,130,104,.26)',12);
   shine(c,180,168,58,18,.62,-.22);
   shine(c,254,192,26,9,.36,.28);
   extraDewDrops(c,216,214,82,6);
   c.restore();
  }else if(d==='liusha-bao'){
   shadow(c,16,16,5,'rgba(56,34,12,.38)');
   oval(c,216,226,138,124,radial(c,190,200,148,'#fffdf8','#f0e2ca','#cbb48d'));clearSh(c);
   c.save();oval(c,216,226,138,124);c.clip();
   for(let i=0;i<6;i++){
    let a=i*TAU/6-.3;
    shape(c,[216+cos(a)*28,194+sin(a)*22,'Q',216+cos(a+.3)*76,196+sin(a+.3)*68,216+cos(a)*126,204+sin(a)*112],null,'rgba(186,154,112,.32)',4);
   }
   let lava=[174,188,'C',184,158,248,158,258,188,'C',270,218,244,244,228,272,'C',216,294,200,256,184,234,'C',168,214,166,202,174,188,'Z'];
   shape(c,lava,radial(c,208,190,68,'#fff3ad','#ffbf26','#cf7208'));
   shine(c,196,184,24,10,.78,-.2);
   oval(c,156,258,7,7,'#d6382b88');
   shine(c,172,168,48,18,.48,-.38);
   c.restore();
  }else if(d==='swan-puff'){
   shadow(c,16,16,5,'rgba(58,32,10,.4)');
   shape(c,[156,136,'C',134,166,144,204,162,226,'C',182,248,198,242,202,218,'C',194,196,172,178,176,146,'C',180,118,162,106,142,118,'Z'],lin(c,136,112,200,242,c0,c1,c2));
   shape(c,[142,118,118,130,144,132,'Z'],c3);
   oval(c,158,124,4,4,'#2e1a0e');
   oval(c,230,248,108,82,radial(c,206,222,118,c0,c1,c2));clearSh(c);
   c.save();oval(c,230,248,108,82);c.clip();
   for(let i=-3;i<=3;i++)shape(c,[138,248+i*18,'Q',232,220+i*18,334,254+i*14],null,i%2?'rgba(255,250,224,.36)':'rgba(128,68,14,.28)',4);
   extraCrumbTexture(c,232,248,102,90,[c0,c2,'#703b0c44']);
   shine(c,198,214,48,16,.46,-.26);
   c.restore();
  }else if(d==='siu-mai'){
   shadow(c,16,16,5,'rgba(56,36,16,.38)');
   oval(c,216,218,140,132,radial(c,196,200,146,'#edd29e','#c79a58','#8c622d'));clearSh(c);
   oval(c,216,218,124,116,radial(c,196,200,128,'#f5e8d0','#d9b984','#a37940'));
   for(let [sx,sy] of [[168,174],[264,174],[168,264],[264,264]]){
    ball(c,sx,sy,46,44,[c0,c1,c2],.26);
    for(let k=0;k<8;k++){let a=k*TAU/8;shape(c,[sx+cos(a)*28,sy+sin(a)*26,sx+cos(a)*44,sy+sin(a)*41],null,'#8c581255',2.6)}
    oval(c,sx,sy,30,28,radial(c,sx-6,sy-6,32,'#ffd8bd','#f28d5e','#b84c24'));
    for(let j=0;j<10;j++){let a=rand()*TAU,rr=rand()*20;oval(c,sx+cos(a)*rr,sy+sin(a)*rr,5.2,5.2,radial(c,sx+cos(a)*rr-1.5,sy+sin(a)*rr-1.5,6,'#ffe2a6',c3,'#9e2a0c'))}
    shine(c,sx-12,sy-12,14,7,.52,-.45);
   }
  }else if(d==='rice-roll'){
   for(let [ry,rot] of [[152,-.04],[218,.03],[284,-.03]]){
    local(c,216,ry,rot,()=>{
     shadow(c,12,10,4,'rgba(44,24,10,.34)');
     rect(c,-128,-32,256,64,28,lin(c,0,-32,0,32,c0,c1,c2));clearSh(c);
     c.save();rect(c,-126,-30,252,60,26,'#00000000');c.clip();
     shape(c,[-126,-6,'Q',-40,18,40,-4,'Q',92,-16,126,6],null,c3+'bb',10);
     for(let i=-4;i<=4;i+=2)oval(c,i*26,range(-10,12),4,2.4,'#fff8dc',null,0,range(0,TAU));
     for(let i=-2;i<=2;i++)oval(c,i*48+14,range(-12,10),4.5,4.5,'#4d9632');
     shine(c,-36,-14,74,8,.56,0);
     c.restore();
    });
   }
  }else if(d==='lotus-rice'){
   shadow(c,18,16,5,'rgba(24,42,18,.42)');
   let leaf=[96,174,216,104,336,174,336,272,216,336,96,272,'Z'];
   shape(c,leaf,radial(c,192,188,168,c0,c1,c2));clearSh(c);
   c.save();path(c,leaf);c.clip();
   for(let i=0;i<10;i++){let a=i*TAU/10;shape(c,[216,220,216+cos(a)*150,220+sin(a)*150],null,'rgba(22,44,16,.28)',2.5)}
   shape(c,[216,104,284,142,216,184,154,144,'Z'],radial(c,216,144,68,'#fff4d4',c3,'#b0822c'));
   dust(c,216,144,54,48,['#fffdf0','#d99e36','#8c4f1c'],2.4);
   shape(c,[96,224,336,224,'M',216,104,216,336],null,'#e6cba0',6);
   c.restore();
   extraDewDrops(c,216,238,94,8);
  }else if(d==='wonton-bowl'){
   shadow(c,18,16,5,'rgba(44,28,12,.4)');
   oval(c,216,220,140,132,radial(c,190,192,150,'#ffffff','#ebe4d8','#b8aa98'));clearSh(c);
   oval(c,216,220,120,112,radial(c,196,198,128,c0,c1,c2));
   for(let [wx,wy,wa] of [[176,188,-.3],[256,190,.4],[186,254,.2],[252,252,-.35]]){
    local(c,wx,wy,wa,()=>{
     ball(c,0,0,34,26,['#fffef9','#f7e6c8','#d4b488'],.45);
     oval(c,-4,0,16,11,'#ff9e9488');
     shine(c,-10,-9,12,5,.56,-.3);
    });
   }
   for(let i=0;i<14;i++)oval(c,range(128,304),range(134,306),4.5,4.5,i%3?c3:'#ffba3888');
   shine(c,168,168,48,16,.44,-.38);
  }else if(d==='malai-cake'){
   local(c,216,218,-.05,()=>{
    shadow(c,16,16,5,'rgba(48,24,8,.42)');
    rect(c,-128,-112,256,224,42,radial(c,-36,-40,180,c0,c1,c2));clearSh(c);
    c.save();rect(c,-126,-110,252,220,40,'#00000000');c.clip();
    extraCrumbTexture(c,0,0,126,180,[c3+'66',c0+'88','#4a240944']);
    for(let i=0;i<26;i++)oval(c,range(-108,108),range(-90,90),range(2.5,7),range(2,5.5),'rgba(64,30,8,.22)');
    shine(c,-46,-46,56,20,.36,-.34);
    c.restore();
   });
  }else{
   // char-siu-puff / dimsum-pastry
   shadow(c,16,16,5,'rgba(52,26,8,.42)');
   oval(c,216,220,136,112,radial(c,188,186,150,c0,c1,c2));clearSh(c);
   c.save();oval(c,216,220,136,112);c.clip();
   for(let i=0;i<5;i++)oval(c,216,220,124-i*20,98-i*16,null,i%2?'rgba(255,244,210,.28)':'rgba(110,48,10,.28)',4);
   oval(c,216,218,52,28,radial(c,210,210,54,'#f08e68',c3,'#611c0c'));
   for(let i=0;i<18;i++)oval(c,range(118,314),range(138,300),4.5,2.6,'#fff8dc',null,0,range(0,TAU));
   extraCrumbTexture(c,216,220,122,80,[c0,c2,'#6e340e55']);
   shine(c,176,174,52,18,.48,-.28);
   c.restore();
  }
  break;
 }
 case 'hotpotDish':{
  if(d==='hotpot-brick'){
   local(c,216,216,-.06,()=>{
    shadow(c,18,16,5,'rgba(52,10,8,.48)');
    rect(c,-122,-102,244,204,26,radial(c,-36,-38,188,c0,c1,c2));clearSh(c);
    c.save();rect(c,-120,-100,240,200,24,'#00000000');c.clip();
    for(let x of [-40,40]){shape(c,[x,-102,x,102],null,'rgba(52,8,4,.36)',5);shape(c,[x+3,-102,x+3,102],null,'rgba(255,166,112,.18)',2)}
    shape(c,[-122,0,122,0],null,'rgba(52,8,4,.36)',5);
    shape(c,[-122,3,122,3],null,'rgba(255,166,112,.18)',2);
    for(let [cx,cy,ca] of [[-62,-44,.38],[56,-42,-.46],[-46,48,-.24],[58,44,.3]]){
     local(c,cx,cy,ca,()=>{
      shadow(c,2,3,2,'rgba(44,4,4,.35)');
      shape(c,[-30,0,'C',-12,-14,16,-10,34,3,'C',12,13,-12,12,-30,0,'Z'],lin(c,-28,-8,34,6,'#ff5d2e','#c9140a','#7d0804'));clearSh(c);
      shape(c,[-22,-2,'Q',2,-7,18,-1],null,'rgba(255,214,196,.42)',1.8);
      shape(c,[-30,0,-40,-9],null,'#4a3216',3.6);
     });
    }
    // Star anise center emblem
    local(c,0,-2,.2,()=>{
     shadow(c,2,2,2,'rgba(44,8,4,.36)');
     for(let k=0;k<8;k++)local(c,0,0,k*TAU/8,()=>shape(c,[0,0,-4.5,-10,0,-20,4.5,-10,'Z'],'#6e3418'));
     clearSh(c);
     oval(c,0,0,5.5,5.5,'#a65a28');
    });
    for(let i=0;i<14;i++)oval(c,range(-96,96),range(-80,80),4.5,4.2,i%3?'#3b1c0e':c3);
    shine(c,-48,-52,62,18,.44,-.28);
    c.restore();
    rect(c,-121,-101,242,202,25,null,'rgba(255,196,128,.16)',2.2);
   });
  }else if(d==='meatball-skewer'){
   local(c,216,216,-.62,()=>{
    shadow(c,8,8,3,'rgba(44,18,8,.4)');
    rect(c,-9,-166,18,332,7,lin(c,-9,0,9,0,'#8c592e','#efd29e','#9e6d39'));clearSh(c);
    for(let oy of [-86,0,86]){
     ball(c,0,oy,50,46,[c0,c1,c2],.48);
     for(let i=0;i<8;i++)oval(c,range(-30,30),oy+range(-26,26),4,3,i%2?c3:'#528f2e',null,0,range(0,TAU));
     shine(c,-16,oy-16,18,8,.56,-.45);
    }
   });
  }else if(d==='beef-roll'){
   for(let [bx,by,ba] of [[158,186,-.28],[274,198,.24],[216,276,-.05]]){
    local(c,bx,by,ba,()=>{
     shadow(c,12,12,4,'rgba(44,16,12,.38)');
     rect(c,-64,-44,128,88,38,lin(c,0,-44,0,44,c0,c1,c2));clearSh(c);
     c.save();rect(c,-62,-42,124,84,36,'#00000000');c.clip();
     for(let i=-2;i<=2;i++)shape(c,[-64,i*16,'Q',0,i*16+10,64,i*16-8],null,i%2?'rgba(255,244,238,.62)':'rgba(130,24,24,.38)',7);
     c.restore();
     oval(c,42,0,22,38,radial(c,38,0,36,c1,c2,c0));
     for(let r of [24,14,6])oval(c,42,0,r*.6,r,null,r===14?'rgba(255,242,238,.78)':'rgba(132,28,28,.45)',3.2);
     shine(c,-22,-18,28,9,.46,-.18);
    });
   }
  }else if(d==='crispy-tripe'){
   shadow(c,16,16,5,'rgba(44,14,8,.42)');
   oval(c,216,222,136,118,radial(c,196,204,142,c3+'bb',c2,c2));clearSh(c);
   for(let [tx,ty,tr] of [[190,178,-.2],[242,226,.18],[204,268,-.1]]){
    local(c,tx,ty,tr,()=>{
     let p=[-96,-28,'C',-54,-52,-12,-10,28,-38,'C',66,-56,102,-24,94,16,'C',84,48,38,32,0,46,'C',-44,58,-102,28,-96,-28,'Z'];
     shape(c,p,radial(c,-20,-12,118,c0,c1,c2));
     c.save();path(c,p);c.clip();
     for(let i=0;i<75;i++)oval(c,range(-88,88),range(-36,36),2.8,2.2,pick([c0+'99',c2+'aa','#381a1044']));
     shine(c,-26,-16,42,10,.42,-.2);
     c.restore();
    });
   }
  }else if(d==='oyster-garlic'){
   shadow(c,18,16,5,'rgba(36,28,24,.46)');
   let sh=[102,196,'C',126,96,316,96,336,204,'C',338,308,266,348,216,348,'C',156,348,94,296,102,196,'Z'];
   shape(c,sh,radial(c,190,176,168,c0,c1,c2));clearSh(c);
   c.save();path(c,sh);c.clip();
   for(let i=0;i<9;i++){let a=TAU/2+i*.34;shape(c,[216,320,216+cos(a)*190,320+sin(a)*220],null,'rgba(52,44,38,.28)',4)}
   oval(c,216,220,86,68,radial(c,198,200,92,'#fffef6','#e8dec8','#b8a88e'));
   for(let i=0;i<36;i++)oval(c,range(148,284),range(172,268),range(5,10),range(4,7),i%6===0?'#d92d1e':i%7===0?'#4d9632':c3,null,0,range(0,TAU));
   shine(c,184,188,36,12,.56,-.32);
   c.restore();
  }else if(d==='fried-pork'){
   for(let [fx,fy,fa,fw] of [[156,178,-.45,108],[262,172,.38,112],[168,268,.28,114],[264,258,-.36,108],[216,216,-.08,128]]){
    local(c,fx,fy,fa,()=>{
     shadow(c,10,10,3,'rgba(52,22,6,.38)');
     rect(c,-fw/2,-24,fw,48,22,lin(c,0,-24,0,24,c0,c1,c2));clearSh(c);
     extraCrumbTexture(c,0,0,fw*.44,44,[c0,c2,c3]);
     shine(c,-fw*.18,-9,fw*.24,6,.42,0);
    });
   }
  }else{
   // ring-roll
   for(let [rx,ry,ra] of [[168,186,-.28],[262,192,.25],[216,262,-.06]]){
    local(c,rx,ry,ra,()=>{
     shadow(c,12,12,4,'rgba(48,24,8,.38)');
     rect(c,-72,-40,144,80,34,lin(c,0,-40,0,40,c0,c1,c2));clearSh(c);
     for(let x of [-38,0,38])shape(c,[x,-36,'Q',x+12,0,x-6,36],null,'rgba(128,60,12,.25)',3);
     oval(c,52,0,18,34,radial(c,48,0,30,c1,c2,c0));
     for(let r of [22,12,5])oval(c,52,0,r*.55,r,null,'rgba(92,38,10,.38)',2.5);
     shine(c,-18,-16,32,8,.46,-.15);
    });
   }
  }
  break;
 }
 case 'westernPlate':{
  if(d==='pizza-slice'){
   shadow(c,18,18,5,'rgba(56,24,8,.44)');
   let sl=[216,74,342,318,'Q',216,356,90,318,'Z'];
   shape(c,sl,radial(c,216,232,188,c0,c1,c2));clearSh(c);
   c.save();path(c,sl);c.clip();
   // Bubbling golden-brown cheese spots
   for(let [cx,cy,cr] of [[194,142,10],[232,196,12],[170,248,14],[266,244,11],[204,284,10]])oval(c,cx,cy,cr,cr*.72,'rgba(196,102,16,.26)');
   // Flat seared pepperoni slices with crispy rim & fat marbling specks
   for(let [px,py,pa] of [[216,162,.2],[184,226,-.3],[252,222,.4],[152,282,-.2],[218,278,.15],[280,278,-.35]]){
    local(c,px,py,pa,()=>{
     shadow(c,2,3,1.5,'rgba(82,22,8,.34)');
     oval(c,0,0,24,19,radial(c,-4,-4,25,'#d93824',c3,'#6b120c'));clearSh(c);
     oval(c,0,0,23,18,null,'rgba(78,14,8,.55)',2.4);
     for(let [fx,fy] of [[-8,-5],[6,-4],[-3,5],[9,4],[-11,3]])oval(c,fx,fy,2.4,1.8,'rgba(255,204,172,.52)');
     shine(c,-7,-6,8,3.2,.28,-.35);
    });
   }
   for(let [bx,by,ba] of [[224,200,.4],[190,256,-.5],[260,254,.2]]){
    local(c,bx,by,ba,()=>{oval(c,0,0,13,6.5,'#4d9632');shape(c,[-9,0,9,0],null,'#2f6b1c',1.2)});
   }
   shape(c,[86,296,'Q',216,336,346,296,346,360,86,360,'Z'],lin(c,0,296,0,356,'#e3a244','#b5641a','#73360a'));
   shape(c,[88,298,'Q',216,338,344,298],null,'rgba(255,226,158,.45)',3.2);
   shine(c,192,158,38,12,.42,-.55);
   c.restore();
  }else if(d==='burger-stack'){
   shadow(c,18,16,5,'rgba(44,20,8,.44)');
   // Bottom bun
   rect(c,92,278,248,54,24,lin(c,92,278,92,332,c1,c2));clearSh(c);
   // Double patties + melted cheddar
   rect(c,86,244,260,42,18,lin(c,86,244,86,286,'#7a3c22',c3,'#2e1309'));
   shape(c,[96,240,336,240,312,262,256,248,216,278,162,248,116,258,'Z'],'#ffd43b');
   rect(c,88,206,256,42,18,lin(c,88,206,88,248,'#7a3c22',c3,'#2e1309'));
   shape(c,[88,204,'Q',124,186,156,204,'Q',188,222,220,202,'Q',252,184,284,206,'Q',314,224,344,200,336,218,92,218,'Z'],'#5eb838');
   rect(c,98,186,236,22,10,'#e83e2b');
   // Domed sesame brioche top bun
   let top=[90,190,'C',90,98,342,98,342,190,'Q',216,202,90,190,'Z'];
   shape(c,top,radial(c,184,126,156,c0,c1,c2));
   for(let [sx,sy,sa] of [[156,136,.3],[204,120,-.2],[254,132,.4],[182,158,-.3],[236,156,.2],[284,158,.5],[138,164,-.4]])oval(c,sx,sy,5.5,3,'#fff7d6',null,0,sa);
   shine(c,172,126,54,18,.5,-.32);
  }else if(d==='pasta-nest'){
   shadow(c,18,16,5,'rgba(44,32,16,.38)');
   oval(c,216,218,142,132,radial(c,192,192,150,'#ffffff','#ebe4d6','#b8aa96'));clearSh(c);
   oval(c,216,218,120,110,radial(c,198,196,126,c0,c1,c2));
   for(let i=0;i<9;i++)oval(c,216+sin(i)*6,218+cos(i)*5,104-i*9,90-i*8,null,i%2?c0:c1,11);
   for(let [mx,my,ma] of [[176,184,-.3],[252,192,.5],[214,252,.1]])oval(c,mx,my,20,14,c3,null,0,ma);
   for(let i=0;i<12;i++)oval(c,range(148,284),range(150,286),4,4,'#4e9632');
   shine(c,178,176,46,16,.44,-.35);
  }else if(d==='wellington'){
   local(c,216,218,-.08,()=>{
    shadow(c,18,16,5,'rgba(48,20,10,.44)');
    rect(c,-128,-88,256,176,34,lin(c,-128,-88,128,88,c0,c1,c2));clearSh(c);
    c.save();rect(c,-126,-86,252,172,32,'#00000000');c.clip();
    for(let i=-5;i<=5;i++)shape(c,[i*36-60,-90,i*36+60,90,'M',i*36+60,-90,i*36-60,90],null,'rgba(110,48,10,.3)',3.5);
    oval(c,62,0,58,64,radial(c,58,0,62,'#f29b9b',c3,'#5c1616'));
    oval(c,62,0,58,64,null,'#4a301e',8);
    shine(c,-52,-38,56,16,.46,-.2);
    c.restore();
   });
  }else if(d==='lobster-bake'){
   shadow(c,18,16,5,'rgba(52,16,8,.46)');
   let shell=[108,162,'C',128,96,268,94,322,164,'C',346,204,332,276,274,316,'C',222,350,152,334,118,284,'C',94,248,92,202,108,162,'Z'];
   shape(c,shell,radial(c,190,174,172,c0,c1,c2));clearSh(c);
   for(let y of [170,218,266])shape(c,[104,y,'Q',216,y+24,330,y-4],null,'rgba(72,14,6,.36)',4);
   oval(c,216,220,74,92,radial(c,200,192,98,'#fff4bd',c3,'#b56e12'));
   for(let i=0;i<18;i++)oval(c,range(168,264),range(154,284),range(5,11),range(4,8),i%4===0?'#4e9632':'#853a0c55');
   shine(c,186,184,32,12,.56,-.32);
  }else if(d==='taco-shell'){
   shadow(c,18,16,5,'rgba(56,30,8,.42)');
   shape(c,[96,278,'C',96,120,336,120,336,278,'Q',216,310,96,278,'Z'],radial(c,202,172,160,'#c95c32','#732c14','#3d1408'));clearSh(c);
   shape(c,[106,228,'Q',142,166,174,218,'Q',212,158,248,214,'Q',286,162,324,226,314,252,116,252,'Z'],'#66b834');
   for(let [tx,ty] of [[156,222],[216,214],[268,224],[190,236]])rect(c,tx-10,ty-10,20,20,5,'#e83a24');
   let sh=[90,282,'C',100,198,332,198,342,282,'Q',216,322,90,282,'Z'];
   shape(c,sh,lin(c,100,210,332,306,c0,c1,c2));
   extraCrumbTexture(c,216,262,92,80,[c0,c2,'#854e0c55']);
   shine(c,182,238,52,12,.46,-.12);
  }else if(d==='bagel-melt'){
   shadow(c,18,16,5,'rgba(52,26,8,.44)');
   oval(c,216,218,136,128,radial(c,186,176,164,c0,c1,c2));clearSh(c);
   shape(c,[146,246,184,218,248,220,286,252,258,286,216,266,172,284,'Z'],c3);
   oval(c,216,218,46,42,radial(c,216,218,46,'#5e3410','#381d08','#201004'));
   for(let i=0;i<32;i++){let a=range(0,TAU),rr=range(64,120);oval(c,216+cos(a)*rr,218+sin(a)*rr*.92,4.5,2.5,i%2?'#fff6d6':'#38281c',null,0,a)}
   shine(c,176,158,52,18,.48,-.4);
  }else if(d==='onion-tower'){
   for(let [ox,oy,or] of [[156,264,58],[274,258,58],[172,182,56],[262,178,56],[216,220,66]]){
    shadow(c,10,10,3,'rgba(52,26,6,.36)');
    oval(c,ox,oy,or,or*.9,radial(c,ox-14,oy-14,or*1.2,c0,c1,c2));clearSh(c);
    extraCrumbTexture(c,ox,oy,or*.82,52,[c0,c2,'#7a440855']);
    oval(c,ox,oy,or*.4,or*.34,'rgba(72,36,8,.28)');
    shine(c,ox-18,oy-20,or*.34,or*.14,.46,-.4);
   }
  }else{
   // baguette / panini
   local(c,216,216,-.38,()=>{
    shadow(c,18,16,5,'rgba(52,26,8,.42)');
    rect(c,-146,-68,292,136,56,lin(c,0,-68,0,68,c0,c1,c2));clearSh(c);
    c.save();rect(c,-144,-66,288,132,54,'#00000000');c.clip();
    for(let x of [-86,-28,28,86])shape(c,[x-22,-54,'Q',x,0,x+22,54],null,c3+'bb',9);
    extraCrumbTexture(c,0,0,124,110,[c0,c2,'#5e320a55']);
    shine(c,-44,-28,68,14,.48,-.06);
    c.restore();
   });
  }
  break;
 }
 case 'chinesePastry':{
  if(d==='mooncake'||d==='snow-mooncake'){
   shadow(c,18,16,5,d==='snow-mooncake'?'rgba(42,60,88,.34)':'rgba(56,28,8,.44)');
   for(let i=0;i<12;i++){let a=i*TAU/12;oval(c,216+cos(a)*104,218+sin(a)*104,32,32,radial(c,200,198,142,c0,c1,c2))}
   clearSh(c);
   oval(c,216,218,116,116,radial(c,192,190,128,c0,c1,c2));
   oval(c,216,218,98,98,null,d==='snow-mooncake'?'rgba(140,165,204,.45)':'rgba(84,38,8,.42)',4);
   oval(c,216,218,74,74,null,d==='snow-mooncake'?'rgba(140,165,204,.35)':'rgba(84,38,8,.32)',3);
   for(let i=0;i<8;i++){
    let a=i*TAU/8;
    local(c,216,218,a,()=>oval(c,0,-40,14,24,null,d==='snow-mooncake'?'rgba(156,180,214,.45)':'rgba(255,232,174,.38)',2.6));
   }
   oval(c,216,218,18,18,d==='snow-mooncake'?c3+'aa':c3+'88');
   shine(c,180,176,48,18,.48,-.42);
  }else if(d==='blossom-pastry'){
   shadow(c,16,16,5,'rgba(64,24,42,.36)');
   for(let i=0;i<5;i++){
    local(c,216,218,i*TAU/5,()=>{
     shape(c,[0,0,'C',-64,-34,-66,-116,0,-130,'C',66,-116,64,-34,0,0,'Z'],lin(c,0,0,0,-130,c2,c1,c0));
     shape(c,[0,-12,0,-108],null,'rgba(148,54,84,.2)',2.4);
    });
   }
   clearSh(c);
   oval(c,216,218,34,34,radial(c,208,210,36,'#fff4ba',c3,'#b87c18'));
   for(let i=0;i<10;i++){let a=i*TAU/10;oval(c,216+cos(a)*20,218+sin(a)*20,3.8,3.8,'#fff8d6')}
   shine(c,178,174,40,14,.42,-.4);
  }else if(d==='qingtuan'){
   local(c,216,220,-.08,()=>{
    shadow(c,10,12,4,'rgba(24,42,20,.26)');
    rect(c,-108,-108,216,216,18,'#faf4e8','rgba(176,158,128,.4)',2);clearSh(c);
   });
   ball(c,216,214,114,106,[c0,c1,c2],.48);
   extraDewDrops(c,216,204,84,8);
  }else if(d==='persimmon'){
   shadow(c,18,16,5,'rgba(62,22,8,.42)');
   for(let i=0;i<4;i++){let a=i*TAU/4+.4;oval(c,216+cos(a)*30,224+sin(a)*22,94,86,radial(c,192,190,126,c0,c1,c2))}
   clearSh(c);
   dust(c,216,228,116,120,['#ffffff99','#fff5f066'],3.2);
   for(let i=0;i<4;i++){
    local(c,216,144,i*TAU/4+.78,()=>shape(c,[0,0,'C',-24,-10,-22,-46,0,-56,'C',22,-46,24,-10,0,0,'Z'],lin(c,0,0,0,-54,c3,'#1f4216')));
   }
   oval(c,216,142,16,11,'#54361a');
   shine(c,174,196,42,18,.48,-.36);
  }else if(d==='roll-cake'){
   local(c,216,216,-.14,()=>{
    shadow(c,16,16,5,'rgba(48,26,10,.42)');
    rect(c,-126,-86,252,172,48,lin(c,0,-86,0,86,c0,c1,c2));clearSh(c);
    extraCrumbTexture(c,-26,0,100,150,[c0,c2,'#ffffff66']);
    oval(c,68,0,62,84,radial(c,64,0,82,'#fffaf0',c0,c2));
    for(let r of [62,44,28,12])oval(c,68,0,r*.72,r,null,r===44||r===12?c3:'#fffef8',10);
    shine(c,-48,-36,56,16,.44,-.2);
   });
  }else if(d==='pear-stew'){
   shadow(c,18,16,5,'rgba(36,24,14,.42)');
   oval(c,216,220,136,128,radial(c,192,190,148,'#fffdf8','#ebe4d6','#b5a690'));clearSh(c);
   oval(c,216,220,116,108,radial(c,198,198,124,c0,c1,c2));
   for(let [px,py,pa] of [[184,186,-.3],[248,214,.4],[202,262,.2]])oval(c,px,py,28,18,c3+'44',null,0,pa);
   for(let [gx,gy] of [[174,234],[244,174],[252,256],[208,196]])oval(c,gx,gy,9,5,c3,null,0,range(0,TAU));
   shine(c,176,174,48,18,.52,-.36);
  }else if(d==='dragon-candy'){
   for(let [dx,dy] of [[156,178],[272,182],[168,266],[268,264],[216,218]]){
    ball(c,dx,dy,56,50,[c0,c1,c2],.32);
    for(let k=0;k<6;k++)shape(c,[dx-42,dy-18+k*7,'Q',dx,dy-34+k*12,dx+42,dy-12+k*6],null,'rgba(255,255,255,.52)',1.8);
    dust(c,dx,dy,48,46,['#ffffffdd',c0],2.6);
   }
  }else{
   // mung-cake
   local(c,216,216,-.06,()=>{
    shadow(c,16,16,5,'rgba(44,42,18,.38)');
    rect(c,-112,-112,224,224,26,radial(c,-36,-40,180,c0,c1,c2));clearSh(c);
    rect(c,-90,-90,180,180,18,null,c3+'55',3.6);
    for(let i=0;i<4;i++)local(c,0,0,i*TAU/4,()=>oval(c,0,-38,20,30,null,c3+'44',3));
    extraCrumbTexture(c,0,0,104,130,[c0,c2,'#ffffff55']);
    shine(c,-44,-48,48,16,.44,-.32);
   });
  }
  break;
 }
 case 'cosmosArtifact':{
  const isDark=!!s.dark;
  if(isDark)oval(c,216,218,168,160,radial(c,216,218,168,c3+'55',c1+'28','#00000000'));
  if(d==='black-hole'){
   local(c,216,218,-.28,()=>{
    oval(c,0,0,152,44,null,c3+'cc',18);
    oval(c,0,0,144,38,null,'#ffd873aa',6);
   });
   ball(c,216,218,86,86,[c0,c1,c2],.4);
   oval(c,216,218,88,88,null,c3+'ee',4.5);
   local(c,216,218,-.28,()=>{
    c.save();c.beginPath();c.rect(-180,0,360,80);c.clip();
    oval(c,0,0,152,44,null,c3,16);
    oval(c,0,0,144,38,null,'#fff2b8',5);
    c.restore();
   });
  }else if(d==='saturn-ring'){
   local(c,216,218,-.32,()=>{
    c.save();c.beginPath();c.rect(-180,-80,360,80);c.clip();
    oval(c,0,0,162,48,null,c3+'aa',22);
    oval(c,0,0,142,40,null,c0+'cc',8);
    c.restore();
   });
   ball(c,216,218,96,96,[c0,c1,c2],.48);
   c.save();oval(c,216,218,96,96);c.clip();
   for(let i=-2;i<=2;i++)shape(c,[110,218+i*24,'Q',216,204+i*24,322,226+i*22],null,i%2?'rgba(255,255,255,.22)':c3+'33',14);
   c.restore();
   local(c,216,218,-.32,()=>{
    c.save();c.beginPath();c.rect(-180,0,360,80);c.clip();
    oval(c,0,0,162,48,null,c3+'dd',22);
    oval(c,0,0,142,40,null,'#ffffffcc',6);
    c.restore();
   });
  }else if(d==='moon-crater'){
   ball(c,216,218,128,126,[c0,c1,c2],.32);
   for(let [cx,cy,cr] of [[168,178,28],[264,192,20],[238,266,32],[158,262,16],[208,218,14]]){
    oval(c,cx,cy,cr,cr*.9,radial(c,cx+cr*.25,cy+cr*.25,cr,c1,c2,c2));
    oval(c,cx,cy,cr,cr*.9,null,c0+'66',2);
   }
  }else if(d==='neon-cube'){
   local(c,216,220,0,()=>{
    shadow(c,14,16,6,'rgba(16,12,42,.44)');
    shape(c,[0,-124,116,-60,0,4,-116,-60,'Z'],lin(c,0,-124,0,4,c0,c1));
    shape(c,[-116,-60,0,4,0,126,-116,62,'Z'],lin(c,-116,-60,0,126,c1,c2));
    shape(c,[116,-60,0,4,0,126,116,62,'Z'],lin(c,116,-60,0,126,c3,c2));clearSh(c);
    extraFacetHighlight(c,[0,-112,92,-60,0,-8,-92,-60,'Z'],.28);
    shape(c,[0,-32,36,0,0,32,-36,0,'Z'],radial(c,0,0,38,'#ffffff',c0,c3));
   });
  }else if(d==='star-hourglass'){
   shadow(c,14,14,5,'rgba(18,12,46,.4)');
   let hg=[142,96,290,96,'C',290,164,234,196,226,218,'C',234,240,290,272,290,340,142,340,'C',142,272,198,240,206,218,'C',198,196,142,164,142,96,'Z'];
   shape(c,hg,lin(c,142,96,290,340,c0+'cc',c1+'bb',c2+'dd'));clearSh(c);
   shape(c,[162,126,270,126,'Q',216,184,162,126,'Z'],c3+'aa');
   shape(c,[162,332,'Q',216,258,270,332,'Z'],radial(c,216,306,62,c0,c3,c1));
   shape(c,[216,178,216,282],null,c0+'cc',4);
   rect(c,128,84,176,18,8,lin(c,128,84,304,84,c2,c0,c2));
   rect(c,128,334,176,18,8,lin(c,128,334,304,334,c2,c0,c2));
   shine(c,176,146,16,34,.52,-.2);
  }else if(d==='cyber-heart'){
   let h=[216,148,'C',180,92,88,128,108,218,'C',124,284,186,322,216,346,'C',246,322,308,284,324,218,'C',344,128,252,92,216,148,'Z'];
   shadow(c,16,16,5,'rgba(32,12,56,.44)');
   shape(c,h,lin(c,104,118,328,340,c0,c1,c2,c3));clearSh(c);
   extraFacetHighlight(c,[216,148,144,158,216,256,'Z'],.24);
   extraFacetHighlight(c,[216,148,288,158,216,256,'Z'],.14);
   shine(c,164,162,34,14,.58,-.52);
  }else if(d==='meteor-brick'){
   shadow(c,16,16,5,'rgba(16,8,28,.5)');
   let mp=[116,136,222,94,324,144,338,266,246,342,122,304,96,210,'Z'];
   shape(c,mp,radial(c,192,188,158,c0,c1,c2));clearSh(c);
   shape(c,[142,158,218,196,288,162,'M',218,196,192,272,262,302,'M',192,272,138,264],null,c3,7);
   shape(c,[142,158,218,196,288,162,'M',218,196,192,272,262,302],null,'#fff2b8',2.4);
  }else if(d==='sun-emblem'){
   shadow(c,14,14,5,'rgba(44,24,6,.4)');
   star(c,216,218,146,12,c0,c3);clearSh(c);
   ball(c,216,218,98,98,[c0,c1,c2],.55);
   oval(c,216,218,74,74,null,c3+'bb',4);
   star(c,216,218,52,8,c0,c1);
  }else if(d==='nebula-tower'){
   shadow(c,14,14,5,'rgba(24,16,52,.36)');
   for(let i=0;i<5;i++){
    oval(c,216,286-i*42,114-i*16,42,radial(c,196,276-i*42,118-i*14,c0,c1,i%2?c3:c2));
   }
   clearSh(c);
   for(let sgn of [-1,1])shape(c,[216+sgn*54,288,'Q',216+sgn*74,328,216+sgn*42,356],null,c3+'cc',7);
   shine(c,184,186,34,14,.52,-.42);
  }else{
   // cosmos-orb
   ball(c,216,218,128,126,[c0,c1,c2],.52);
   c.save();oval(c,216,218,128,126);c.clip();
   for(let i=0;i<4;i++)shape(c,[84,174+i*36,'Q',216,134+i*48,348,186+i*28],null,i%2?c3+'55':'rgba(255,255,255,.26)',24);
   shine(c,172,162,48,20,.6,-.42);
   c.restore();
  }
  for(let i=0;i<10;i++)extraSparkle(c,range(82,350),range(86,348),range(5,13),pick(['#ffffffea',c0,c3]));
  break;
 }
 }
 return s.texture||10;
}

function locateExtraRegions(id){
 const s=extraMeta[id];
 if(!s||!zones)return;
 const n=s.zoneCount||0;
 if(s.zoneStyle==='pearls'){
  const count=max(6,n||14);
  zone(216,216,18);
  const r1=min(6,count-1);
  for(let i=0;i<r1;i++){let a=TAU*i/r1;zone(216+cos(a)*46,216+sin(a)*42,18)}
  const r2=count-1-r1;
  for(let i=0;i<r2;i++){let a=TAU*i/r2+.2;zone(216+cos(a)*86,216+sin(a)*78,18)}
 }else if(s.zoneStyle==='cluster'){
  if(s.decor==='twin-cherry'){zone(160,262,56);zone(272,262,56)}
  else if(s.decor==='durian-lobes'){zone(156,222,58);zone(276,228,58);zone(216,178,58)}
  else if(s.decor==='muscat-cluster'){for(let [gx,gy] of [[178,158],[254,158],[144,216],[216,216],[288,216],[180,276],[252,276],[216,326]])zone(gx,gy,40)}
  else if(s.decor==='dango'){for(let i=0;i<3;i++){let o=-88+i*88;zone(216-sin(-.62)*o,216+cos(-.62)*o,46)}}
  else if(s.decor==='gummy-bear-bag'){for(let [bx,by] of [[154,174],[278,176],[168,268],[266,272],[216,216]])zone(bx,by,34)}
  else if(s.decor==='siu-mai'){for(let [sx,sy] of [[168,174],[264,174],[168,264],[264,264]])zone(sx,sy,44)}
  else if(s.decor==='meatball-skewer'){for(let o of [-86,0,86])zone(216-sin(-.62)*o,216+cos(-.62)*o,48)}
  else if(s.decor==='rice-roll'){for(let ry of [152,218,284])zone(216,ry,58,34)}
  else if(s.decor==='beef-roll'){for(let [bx,by] of [[158,186],[274,198],[216,276]])zone(bx,by,54)}
  else if(s.decor==='wonton-bowl'){for(let [wx,wy] of [[176,188],[256,190],[186,254],[252,252]])zone(wx,wy,40)}
  else{
   const count=max(2,n||6);
   for(let i=0;i<min(6,count-1);i++){let a=TAU*i/min(6,count-1);zone(216+sin(a)*92,216-cos(a)*86,42)}
   zone(216,216,44);
  }
 }else if(s.zoneStyle==='grid'){
  for(let j=0;j<4;j++)for(let i=0;i<4;i++)zone(126+i*60,126+j*60,26);
 }else if(s.zoneStyle==='ice'){
  const pts=[[102,294],[152,338],[226,348],[296,326],[334,256],[324,174]];
  for(let [ix,iy] of pts){zone(ix,iy,26,24);if(zones.length)zones[zones.length-1].kind='ice'}
  zone(216,214,68,62);
 }else if(s.zoneStyle==='center'){
  zone(216,218,72,66);
 }
}

function drawExtraInterior(id){
 const s=extraMeta[id];
 const a=layer(1),c=a.c;
 const pal=(s&&s.innerColors)||['#fff4db','#f1d6ad','#9f744a'];
 c.fillStyle=radial(c,184,154,230,...pal);c.fillRect(0,0,S,S);
 if(s){
  if(s.fill2){
   // Lush dual-tone marbled slime swirl
   const cB='#'+s.fill2,cA='#'+s.fill;
   for(let i=0;i<7;i++){
    let y=64+i*54;
    shape(c,[24,y,'C',144,y-48,268,y+52,408,y-24],null,i%2?cB+'cc':cA+'bb',28);
   }
   for(let i=0;i<5;i++){
    let y=88+i*66;
    shape(c,[32,y,'Q',216,y+(i%2?42:-38),400,y+12],null,'rgba(255,255,255,.22)',10);
   }
  }else{
   for(let i=0;i<6;i++)shape(c,[74,116+i*40,'Q',216,148+i*34,358,108+i*42],null,i%2?'#ffffff44':'#00000018',12);
  }
  if(s.sparkles){
   dust(c,216,216,158,160,['#7ef6ff','#ff9ed8','#e3c4ff','#fff8bd'],3.4);
   for(let i=0;i<22;i++)extraSparkle(c,range(88,344),range(96,336),range(5,14),pick(['#ffffffea','#a8ffffdd','#ffc8ebdd']));
  }else if(s.shape==='treasureGem'||s.shape==='crystalCluster'||s.shape==='cosmosArtifact'||s.hit==='crystal'){
   for(let i=0;i<10;i++)extraFacetHighlight(c,[range(40,340),range(40,340),range(120,390),range(60,360),range(80,320),range(180,400),'Z'],.14);
   dust(c,216,216,158,130,[pal[0],pal[2],'#ffffff88'],3.1);
  }else if(s.shape==='snackBiscuit'||s.shape==='layeredBrick'||s.shape==='chinesePastry'||s.shape==='westernPlate'){
   for(let i=0;i<5;i++)shape(c,[42,96+i*64,'Q',216,120+i*56,390,88+i*66],null,'rgba(255,244,218,.18)',14);
   extraCrumbTexture(c,216,216,156,220,[pal[0],pal[2],'rgba(92,48,14,.28)']);
  }else if(s.zoneStyle==='pearls'||s.mode==='ramune'){
   for(let i=0;i<72;i++){let bx=range(64,368),by=range(64,368),br=range(2,8);oval(c,bx,by,br,br,'#ffffff3a','#ffffff99',.8)}
  }else{
   dust(c,216,216,156,180,[pal[0],pal[2],'#ffffff88'],2.6);
  }
 }
 const d=roughen(a,s&&s.sparkles?7:18,.75,true);
 if(a.el.dispose)a.el.dispose();
 return d;
}

function renderCustomPreview(canvas,cfg={}){
 if(!canvas||!canvas.getContext)return;
 const c=canvas.getContext('2d'),w=canvas.width||320,h=canvas.height||320,sc=min(w,h)/S;
 const prevSeed=seed,prevD=D,tempId=9999,prevMeta=extraMeta[tempId];
 seed=7731;D=1;
 try{
  const sHex=diyHex(cfg.shellHex,'f2c98e'),fHex=diyHex(cfg.fillHex,'ff8db0'),f2Hex=cfg.fillHex2?diyHex(cfg.fillHex2,''):'';
  const [shapeName,decor]=customShapeSpec(cfg.shapeKey||'round');
  const sh=customShellSpec(cfg.shellStyle||'wax');
  const dark=!!cfg.dark,sparkles=!!cfg.sparkles,bagged=!!cfg.bagged;
  extraMeta[tempId]={
   id:tempId,series:'diy',shape:shapeName,decor,shellStyle:cfg.shellStyle||'wax',
   fill:fHex,fill2:f2Hex,shellHex:sHex,dark,sparkles,bagged,
   colors:[diyShift(sHex,.34),'#'+sHex,diyShift(sHex,-.34),f2Hex?'#'+f2Hex:diyShift(sHex,-.48)],
   innerColors:[diyShift(fHex,.3),'#'+fHex,f2Hex?'#'+f2Hex:diyShift(fHex,-.32)],
   texture:sh.texture
  };
  c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
  // Warm studio or dark bioluminescent preview backdrop
  c.fillStyle=dark?radial(c,w*.5,h*.46,w*.72,'#263452','#151c2e','#0e1320'):radial(c,w*.42,h*.36,w*.76,'#f6ece0','#e8d5bf','#d4bc9f');
  c.fillRect(0,0,w,h);
  c.scale(sc,sc);
  // Draw shell onto scratch canvas so photo shellImg masks cleanly with source-atop
  if(typeof makeCanvas==='function'){
   const tmp=layer(1);
   drawExtraFood(tmp.c,c,tempId);
   if(cfg.shellImg){
    tmp.c.save();tmp.c.globalCompositeOperation='source-atop';
    tmp.c.drawImage(cfg.shellImg,0,0,S,S);
    tmp.c.fillStyle=radial(tmp.c,156,142,240,'rgba(255,250,235,.18)','rgba(255,255,255,0)','rgba(28,14,8,.26)');
    tmp.c.fillRect(0,0,S,S);
    tmp.c.restore();
   }
   c.drawImage(tmp.el,0,0,S,S);
   if(tmp.el.dispose)tmp.el.dispose();
  }else{
   drawExtraFood(c,c,tempId);
  }
  // Dual-tone inner slime peek badge bottom-right so players preview shell + inner simultaneously
  const px=312,py=308,pr=56;
  shadow(c,8,8,2,'rgba(22,12,8,.34)');
  oval(c,px,py,pr+5,pr+5,dark?'#202a40':'#fffaf2');clearSh(c);
  c.save();oval(c,px,py,pr,pr,'#'+fHex);c.clip();
  if(cfg.innerImg){
   c.drawImage(cfg.innerImg,px-pr,py-pr,pr*2,pr*2);
  }else{
   c.fillStyle=radial(c,px-16,py-16,pr*1.5,diyShift(fHex,.3),'#'+fHex,f2Hex?'#'+f2Hex:diyShift(fHex,-.32));
   c.fillRect(px-pr,py-pr,pr*2,pr*2);
   if(f2Hex){
    for(let i=-1;i<=1;i++)shape(c,[px-pr,py+i*22,'Q',px,py+i*22+(i%2?20:-18),px+pr,py+i*22-6],null,'#'+f2Hex+'dd',18);
   }
  }
  shine(c,px-18,py-20,22,10,.55,-.55);
  c.restore();
  // Translucent pouch hint + thread when bagged
  if(bagged){
   rect(c,32,32,368,368,26,'rgba(255,255,255,.06)','rgba(255,255,255,.68)',3);
   if(typeof drawSealThread==='function'&&cfg.thread&&cfg.thread!=='none')drawSealThread(c,cfg.thread);
  }
  if(sparkles)for(let [kx,ky,kr] of [[104,108,11],[328,118,9],[112,318,8],[266,94,7]])extraSparkle(c,kx,ky,kr,'#ffffffea');
  c.restore();
 }finally{
  seed=prevSeed;D=prevD;
  if(prevMeta)extraMeta[tempId]=prevMeta;else delete extraMeta[tempId];
 }
}

// Extra catalog 1: bakery (42..55) & drinks (56..69) — 28 distinct squishies.
registerExtraItems([
 // ==================== bakery · 甜品烘焙 (42..55) ====================
 {
  id: 42,
  series: 'bakery',
  name: '焦糖布丁',
  bagTitle: '焦糖布丁',
  bagSubtitle: 'CARAMEL PUDDING',
  bagStamp: '流心',
  tag: '爆浆',
  prompt: '轻按布丁顶，焦糖流出来了',
  tip: '把焦糖和布丁揉在一起',
  fill: 'c97319',
  mode: 'egg',
  hit: 'jelly',
  rub: 'syrup',
  delay: 165, radius: 52, memory: .44, flex: .88, flow: .95,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'pudding',
  colors: ['#fff2be', '#f7cf62', '#d99824', '#6b320c'],
  innerColors: ['#fff6d2', '#f7cb5e', '#b35c12'],
  decor: 'caramel-drip',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 10
 },
 {
  id: 43,
  series: 'bakery',
  name: '草莓奶油大福',
  bagTitle: '草莓大福',
  bagSubtitle: 'BERRY DAIFUKU',
  bagStamp: '奶糯',
  tag: '奶糯',
  prompt: '软糯冰皮裹着整颗草莓',
  tip: '捏扁糯米皮，看奶芯慢慢鼓回',
  fill: 'f7cfd8',
  mode: 'milk',
  hit: 'mochi',
  rub: 'stretch',
  delay: 145, radius: 58, memory: .56, flex: 1.06, flow: .28,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'daifuku',
  colors: ['#fff9fb', '#fce8ee', '#e6c5cf', '#e03e52'],
  innerColors: ['#fff7fa', '#f9a8b8', '#c8233c'],
  decor: 'strawberry-heart',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 44,
  series: 'bakery',
  name: '抹茶熔岩蛋糕',
  bagTitle: '抹茶熔岩',
  bagSubtitle: 'MATCHA LAVA CAKE',
  bagStamp: '流心',
  tag: '爆浆',
  prompt: '戳破微脆外皮，抹茶爆涌',
  tip: '推开温热蛋糕壳，揉匀抹茶心',
  fill: '4a7538',
  mode: 'egg',
  hit: 'crisp',
  rub: 'slime',
  delay: 168, radius: 50, memory: .40, flex: .64, flow: 1.08,
  noPouch: false, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'lavacake',
  colors: ['#8ab063', '#527d3b', '#2b471d', '#dce8b5'],
  innerColors: ['#b7df73', '#6da33a', '#355c1c'],
  decor: 'matcha-lava',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 15
 },
 {
  id: 45,
  series: 'bakery',
  name: '提拉米苏砖',
  bagTitle: '提拉米苏',
  bagSubtitle: 'TIRAMISU BRICK',
  bagStamp: '醇厚',
  tag: '奶糯',
  prompt: '厚厚可可粉裹着咖啡奶酪',
  tip: '压碎可可表层，把马斯卡彭推开',
  fill: '4f2d1b',
  mode: 'bar',
  hit: 'crumb',
  rub: 'cream',
  delay: 158, radius: 48, memory: .48, flex: .58, flow: .52,
  noPouch: false, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'layeredBrick',
  colors: ['#8f5e3e', '#593420', '#2e180c', '#f5e6cf'],
  innerColors: ['#fff4e0', '#d8b48e', '#4b2a17'],
  decor: 'cocoa-dust',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 16
 },
 {
  id: 46,
  series: 'bakery',
  name: '爆浆泡芙',
  bagTitle: '爆浆泡芙',
  bagSubtitle: 'CREAM PUFF',
  bagStamp: '爆浆',
  tag: '爆浆',
  prompt: '轻捏酥松泡芙，挤出香草奶酱',
  tip: '沿糖霜壳按下去，奶油四处溢',
  fill: 'e8b468',
  mode: 'soup',
  hit: 'foam',
  rub: 'cream',
  delay: 152, radius: 54, memory: .36, flex: .82, flow: .96,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'daifuku',
  colors: ['#fff2d1', '#e6ad5e', '#a86b24', '#fffcf5'],
  innerColors: ['#fffdf0', '#fce6a2', '#d4a348'],
  decor: 'powder-sugar',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 12
 },
 {
  id: 47,
  series: 'bakery',
  name: '彩虹马卡龙',
  bagTitle: '彩虹马卡龙',
  bagSubtitle: 'RAINBOW MACARON',
  bagStamp: '纯脆',
  tag: '纯脆',
  prompt: '咔嚓捏碎蛋白杏仁脆裙边',
  tip: '听裙边细碎声，再揉软夹心',
  fill: 'f49ac1',
  mode: 'icing',
  hit: 'wax',
  rub: 'cream',
  delay: 150, radius: 44, memory: .34, flex: .56, flow: .28,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'macaron',
  colors: ['#ffe3f1', '#f58db9', '#c25486', '#7ee0c6'],
  innerColors: ['#fff8d6', '#ffd0e3', '#a6f0df'],
  decor: 'rainbow-shells',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 9
 },
 {
  id: 48,
  series: 'bakery',
  name: '肉桂糖卷',
  bagTitle: '肉桂糖卷',
  bagSubtitle: 'CINNAMON ROLL',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '沿糖霜螺旋撕开热呼呼面包',
  tip: '顺着肉桂纹路拉，糖霜会拉丝',
  fill: 'b86b35',
  mode: 'spiral',
  hit: 'bread',
  rub: 'stretch',
  delay: 175, radius: 48, memory: .38, flex: .78, flow: .30,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'swirlRoll',
  colors: ['#f2c28b', '#b86c33', '#6b3614', '#fffaf0'],
  innerColors: ['#fff7e8', '#d48d4e', '#783c16'],
  decor: 'icing-drizzle',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 14
 },
 {
  id: 49,
  series: 'bakery',
  name: '舒芙蕾松饼',
  bagTitle: '舒芙蕾',
  bagSubtitle: 'SOUFFLE PANCAKE',
  bagStamp: '云朵',
  tag: '奶糯',
  prompt: '厚叠空气感松饼淋满枫糖',
  tip: '按扁蓬松松饼山，看它慢慢回弹',
  fill: 'f5cc78',
  mode: 'bun',
  hit: 'foam',
  rub: 'bread',
  delay: 185, radius: 64, memory: .28, flex: 1.05, flow: .18,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'pancakeStack',
  colors: ['#fff4d4', '#f2c46b', '#b87624', '#c96f16'],
  innerColors: ['#fffbe6', '#fae09e', '#d69738'],
  decor: 'butter-maple',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 7
 },
 {
  id: 50,
  series: 'bakery',
  name: '芝士巴斯克',
  bagTitle: '巴斯克',
  bagSubtitle: 'BASQUE CHEESECAKE',
  bagStamp: '流心',
  tag: '爆浆',
  prompt: '焦褐微苦表皮下藏着半熟芝士',
  tip: '破开焦皮，把绵密芝士泥抹开',
  fill: 'c7822e',
  mode: 'taro',
  hit: 'crust',
  rub: 'syrup',
  delay: 162, radius: 52, memory: .54, flex: .86, flow: .62,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cheesecakeWedge',
  colors: ['#f7d996', '#d99838', '#612d0d', '#fff3c9'],
  innerColors: ['#fff7dc', '#f7d883', '#b87421'],
  decor: 'burnt-top',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 13
 },
 {
  id: 51,
  series: 'bakery',
  name: '巧克力可颂',
  bagTitle: '巧克力可颂',
  bagSubtitle: 'CHOCO CROISSANT',
  bagStamp: '脆皮',
  tag: '脆皮',
  prompt: '层层黄油起酥配脆杏仁碎',
  tip: '搓开千层酥皮，听咔嚓掉渣声',
  fill: '9c5324',
  mode: 'lotus',
  hit: 'crisp',
  rub: 'crumb',
  delay: 158, radius: 48, memory: .20, flex: .46, flow: 0,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'croissant',
  colors: ['#f5c27a', '#b56a28', '#52250e', '#3d1c0c'],
  innerColors: ['#f7dcab', '#c4833d', '#3e1e0f'],
  decor: 'choco-almond',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 20
 },
 {
  id: 52,
  series: 'bakery',
  name: '蓝莓芝士塔',
  bagTitle: '蓝莓芝士塔',
  bagSubtitle: 'BLUEBERRY TART',
  bagStamp: '爆浆',
  tag: '爆浆',
  prompt: '酥香塔底堆满爆汁蓝莓果粒',
  tip: '压破蓝莓果粒，拌进奶油芝士',
  fill: '6e499c',
  mode: 'curd',
  hit: 'fruit',
  rub: 'juice',
  delay: 164, radius: 46, memory: .44, flex: .72, flow: .78,
  noPouch: false, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'tartBowl',
  colors: ['#d7c2f5', '#6b479e', '#331d54', '#f2cf94'],
  innerColors: ['#f7e8ff', '#9c63c9', '#4a1f73'],
  decor: 'blueberry-top',
  zoneStyle: 'cluster',
  zoneCount: 6,
  texture: 11
 },
 {
  id: 53,
  series: 'bakery',
  name: '草莓千层酥',
  bagTitle: '草莓拿破仑',
  bagSubtitle: 'BERRY NAPOLEON',
  bagStamp: '纯脆',
  tag: '纯脆',
  prompt: '三层焦糖酥片夹着草莓卡仕达',
  tip: '从上压碎拿破仑，碎屑混奶油',
  fill: 'e86b7e',
  mode: 'palm',
  hit: 'crisp',
  rub: 'crumb',
  delay: 155, radius: 46, memory: .22, flex: .50, flow: .12,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'layeredBrick',
  colors: ['#ffe3c2', '#d48d44', '#7a3f12', '#e63e58'],
  innerColors: ['#fff5e6', '#f7b2be', '#c9344c'],
  decor: 'napoleon',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 19
 },
 {
  id: 54,
  series: 'bakery',
  name: '焦糖烤布蕾',
  bagTitle: '焦糖烤布蕾',
  bagSubtitle: 'CREME BRULEE',
  bagStamp: '糖衣',
  tag: '糖衣',
  prompt: '敲碎喷枪炙烤的琉璃焦糖脆盖',
  tip: '沿着裂纹按开脆糖，挖出嫩滑蛋奶',
  fill: 'd47a1c',
  mode: 'egg',
  hit: 'crystal',
  rub: 'cream',
  delay: 150, radius: 48, memory: .34, flex: .52, flow: .92,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'tartBowl',
  colors: ['#ffe89e', '#d67818', '#6b2a08', '#fff8e3'],
  innerColors: ['#fff8de', '#f7d87c', '#ba6614'],
  decor: 'torched-sugar',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 14
 },
 {
  id: 55,
  series: 'bakery',
  name: '核桃布朗尼',
  bagTitle: '核桃布朗尼',
  bagSubtitle: 'WALNUT BROWNIE',
  bagStamp: '脆皮',
  tag: '脆皮',
  prompt: '裂纹黑巧表皮嵌着酥脆核桃仁',
  tip: '压碎每块脆核桃，揉散浓巧泥',
  fill: '3b2014',
  mode: 'bar',
  hit: 'nut',
  rub: 'crumb',
  delay: 162, radius: 46, memory: .46, flex: .42, flow: .24,
  noPouch: false, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'layeredBrick',
  colors: ['#7d4e34', '#422315', '#1f0e07', '#c9935b'],
  innerColors: ['#6e3f27', '#3b1c0e', '#1a0b05'],
  decor: 'walnuts',
  zoneStyle: 'cluster',
  zoneCount: 6,
  texture: 21
 },

 // ==================== drinks · 茶饮冰品 (56..69) ====================
 {
  id: 56,
  series: 'drinks',
  name: '杨枝甘露',
  bagTitle: '杨枝甘露',
  bagSubtitle: 'MANGO SAGO',
  bagStamp: '爆珠',
  tag: '爆珠',
  prompt: '金黄芒果泥里藏满西米和柚粒',
  tip: '一颗颗按爆西米和粉红西柚粒',
  fill: 'f7b529',
  mode: 'tea',
  hit: 'pop',
  rub: 'juice',
  delay: 118, radius: 24, memory: .32, flex: .74, flow: .86,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'tartBowl',
  colors: ['#fff2b8', '#f7b928', '#c9780a', '#f26d5b'],
  innerColors: ['#fff6cc', '#ffca3a', '#e87e15'],
  decor: 'mango-sago',
  zoneStyle: 'pearls',
  zoneCount: 16,
  texture: 9
 },
 {
  id: 57,
  series: 'drinks',
  name: '抹茶星冰乐',
  bagTitle: '抹茶星冰乐',
  bagSubtitle: 'MATCHA FRAPPE',
  bagStamp: '冰壳',
  tag: '冰壳',
  prompt: '奶油雪顶拌进沙沙碎冰抹茶',
  tip: '揉碎杯里的抹茶冰沙和奶霜',
  fill: '689e4b',
  mode: 'curd',
  hit: 'ice',
  rub: 'cream',
  delay: 158, radius: 50, memory: .44, flex: .78, flow: .72,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cupDrink',
  colors: ['#c9e3a8', '#68a348', '#2d571b', '#fffdf7'],
  innerColors: ['#e3f5c9', '#82bf56', '#3a6b22'],
  decor: 'whip-frappe',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 12
 },
 {
  id: 58,
  series: 'drinks',
  name: '草莓波波冰',
  bagTitle: '草莓波波冰',
  bagSubtitle: 'BERRY BOBA ICE',
  bagStamp: '爆珠',
  tag: '爆珠',
  prompt: '红宝石脆波波沉在粉嫩冰沙底',
  tip: '隔着杯袋逐颗按爆草莓波波',
  fill: 'eb5c7e',
  mode: 'boba',
  hit: 'pop',
  rub: 'tea',
  delay: 125, radius: 22, memory: .24, flex: .62, flow: .76,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cupDrink',
  colors: ['#ffd6e0', '#eb5e80', '#a62648', '#fff5f7'],
  innerColors: ['#ffe3eb', '#f57395', '#ba2c52'],
  decor: 'ruby-boba',
  zoneStyle: 'pearls',
  zoneCount: 18,
  texture: 10
 },
 {
  id: 59,
  series: 'drinks',
  name: '冰美式咖啡',
  bagTitle: '冰美式',
  bagSubtitle: 'ICED AMERICANO',
  bagStamp: '冰壳',
  tag: '冰壳',
  prompt: '透亮琥珀咖啡里撞响方冰块',
  tip: '一块块捏碎冰块，听清脆碰撞声',
  fill: '3b2112',
  mode: 'melon',
  hit: 'ice',
  rub: 'tea',
  delay: 148, radius: 48, memory: .28, flex: .64, flow: .98,
  noPouch: false, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'cupDrink',
  colors: ['#a86d3d', '#4a2511', '#1a0b04', '#dff4ff'],
  innerColors: ['#8c542b', '#421f0c', '#1c0c04'],
  decor: 'iced-coffee',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 8
 },
 {
  id: 60,
  series: 'drinks',
  name: '生椰拿铁',
  bagTitle: '生椰拿铁',
  bagSubtitle: 'COCONUT LATTE',
  bagStamp: '冰壳',
  tag: '冰壳',
  prompt: '丝滑厚椰乳挂出浓缩大理石纹',
  tip: '揉匀黑白分层，把冰块挤碎',
  fill: 'c79f79',
  mode: 'curd',
  hit: 'ice',
  rub: 'milk',
  delay: 155, radius: 52, memory: .48, flex: .82, flow: .86,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cupDrink',
  colors: ['#fffbf2', '#d4b08c', '#5e351c', '#d8effa'],
  innerColors: ['#fffcf5', '#c29368', '#522c16'],
  decor: 'coconut-swirl',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 9
 },
 {
  id: 61,
  series: 'drinks',
  name: '青提冰沙',
  bagTitle: '青提冰沙',
  bagSubtitle: 'MUSCAT SLUSH',
  bagStamp: '冰壳',
  tag: '冰壳',
  prompt: '清冽翠绿冰沙里裹着脆嫩果肉',
  tip: '咔嚓捏破青提冰粒，汁水清甜',
  fill: '8fd158',
  mode: 'melon',
  hit: 'ice',
  rub: 'juice',
  delay: 152, radius: 46, memory: .26, flex: .68, flow: 1.04,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'cupDrink',
  colors: ['#ecffd1', '#91cf55', '#3e7319', '#c2f7ff'],
  innerColors: ['#f3ffe0', '#a9e368', '#4d8720'],
  decor: 'green-grape',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 11
 },
 {
  id: 62,
  series: 'drinks',
  name: '乌龙蜜桃茶',
  bagTitle: '蜜桃乌龙',
  bagSubtitle: 'PEACH OOLONG',
  bagStamp: '爆珠',
  tag: '爆珠',
  prompt: '琥珀茶冻浮着满杯水蜜桃果冻珠',
  tip: '找准每一颗桃味脆波波按爆它',
  fill: 'f29e74',
  mode: 'tea',
  hit: 'pop',
  rub: 'tea',
  delay: 116, radius: 24, memory: .26, flex: .72, flow: .88,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cupDrink',
  colors: ['#ffe8d9', '#f2956b', '#b34b2b', '#ffcbd6'],
  innerColors: ['#fff0e6', '#ffa985', '#c95c38'],
  decor: 'peach-tea',
  zoneStyle: 'pearls',
  zoneCount: 15,
  texture: 9
 },
 {
  id: 63,
  series: 'drinks',
  name: '草莓雪顶冰',
  bagTitle: '草莓雪顶',
  bagSubtitle: 'BERRY SNOW CUP',
  bagStamp: '冰壳',
  tag: '冰壳',
  prompt: '云朵海盐奶盖铺满冰爽草莓碎',
  tip: '破开表层薄冰壳，奶盖与果泥交融',
  fill: 'f06e8a',
  mode: 'snow',
  hit: 'ice',
  rub: 'cream',
  delay: 170, radius: 56, memory: .30, flex: .76, flow: 1.15,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'cupDrink',
  colors: ['#fff7fa', '#f2728e', '#b52847', '#ffffff'],
  innerColors: ['#fff9fb', '#ff99b0', '#cc3556'],
  decor: 'snow-berry',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 10
 },
 {
  id: 64,
  series: 'drinks',
  name: '芋泥波波杯',
  bagTitle: '芋泥波波',
  bagSubtitle: 'TARO BOBA CUP',
  bagStamp: '爆珠',
  tag: '爆珠',
  prompt: '绵密挂壁紫芋泥埋着黑糖珍珠',
  tip: '先一颗颗爆珍珠，再揉厚芋泥',
  fill: '9d74b8',
  mode: 'boba',
  hit: 'pearl',
  rub: 'stretch',
  delay: 132, radius: 22, memory: .36, flex: .78, flow: .62,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cupDrink',
  colors: ['#e9d6f5', '#9c73ba', '#50306e', '#381e12'],
  innerColors: ['#f3e8fa', '#b38ad1', '#5a3678'],
  decor: 'taro-boba',
  zoneStyle: 'pearls',
  zoneCount: 16,
  texture: 12
 },
 {
  id: 65,
  series: 'drinks',
  name: '柠檬气泡水',
  bagTitle: '柠檬气泡水',
  bagSubtitle: 'LEMON FIZZ SODA',
  bagStamp: '碳酸',
  tag: '碳酸',
  prompt: '玻璃弹珠撞响满袋金黄柠檬气泡',
  tip: '甩动弹珠听清脆声，气泡滋滋响',
  fill: 'f5df53',
  mode: 'ramune',
  hit: 'ice',
  rub: 'sparkle',
  delay: 146, radius: 56, memory: .24, flex: .80, flow: 1.24,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: true, sparkles: true,
  shape: 'fizzyPouch',
  colors: ['#ffffdb', '#f5e24e', '#c9a614', '#e3fbff'],
  innerColors: ['#ffffe8', '#fae969', '#d4b41e'],
  decor: 'lemon-fizz',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 7
 },
 {
  id: 66,
  series: 'drinks',
  name: '紫薯厚乳',
  bagTitle: '紫薯厚乳',
  bagSubtitle: 'PURPLE YAM MILK',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '浓紫薯泥螺旋融进冰鲜厚乳',
  tip: '揉匀紫白漩涡，感受绵糯拉丝',
  fill: '783b8c',
  mode: 'taro',
  hit: 'slime',
  rub: 'syrup',
  delay: 160, radius: 54, memory: .56, flex: .92, flow: .54,
  noPouch: false, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'cupDrink',
  colors: ['#eedcf5', '#87429c', '#451a57', '#fff8fb'],
  innerColors: ['#f5e8fa', '#9f57b8', '#522266'],
  decor: 'purple-swirl',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 11
 },
 {
  id: 67,
  series: 'drinks',
  name: '芒果双皮奶',
  bagTitle: '芒果双皮奶',
  bagSubtitle: 'MANGO MILK CURD',
  bagStamp: '奶糯',
  tag: '奶糯',
  prompt: '嫩滑双皮奶顶铺着金灿大芒果块',
  tip: '轻压滑嫩奶皮，把果肉揉进奶冻',
  fill: 'f7c64d',
  mode: 'curd',
  hit: 'jelly',
  rub: 'cream',
  delay: 162, radius: 50, memory: .54, flex: .88, flow: .74,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'tartBowl',
  colors: ['#fffbf0', '#f7c143', '#cf8611', '#ffdf78'],
  innerColors: ['#fffdf5', '#ffe18f', '#f0a726'],
  decor: 'mango-milk',
  zoneStyle: 'cluster',
  zoneCount: 5,
  texture: 8
 },
 {
  id: 68,
  series: 'drinks',
  name: '樱花汽水',
  bagTitle: '樱花汽水',
  bagSubtitle: 'SAKURA FIZZ SODA',
  bagStamp: '碳酸',
  tag: '碳酸',
  prompt: '落樱花瓣随碳酸气泡在袋中翻滚',
  tip: '推开玻璃弹珠，听粉嫩气泡炸裂',
  fill: 'f7b0ca',
  mode: 'ramune',
  hit: 'ice',
  rub: 'sparkle',
  delay: 148, radius: 56, memory: .25, flex: .82, flow: 1.25,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: true, sparkles: true,
  shape: 'fizzyPouch',
  colors: ['#fff2f7', '#f7a8c6', '#c95d88', '#e6f9ff'],
  innerColors: ['#fff5f9', '#f7b8d0', '#d16991'],
  decor: 'sakura-fizz',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 6
 },
 {
  id: 69,
  series: 'drinks',
  name: '复古绿豆沙',
  bagTitle: '复古绿豆沙',
  bagSubtitle: 'MUNG BEAN SLUSH',
  bagStamp: '冰壳',
  tag: '冰壳',
  prompt: '童年塑料袋里的沙绵冰绿豆沙',
  tip: '攥碎沙沙冰晶，推出绵密绿豆泥',
  fill: '809c5a',
  mode: 'snow',
  hit: 'ice',
  rub: 'crumb',
  delay: 168, radius: 56, memory: .36, flex: .70, flow: .92,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'fizzyPouch',
  colors: ['#dce8be', '#82a358', '#425e24', '#e8f5d5'],
  innerColors: ['#e7f0ce', '#98b86b', '#50702b'],
  decor: 'mung-slush',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 17
 }
]);

// Extra catalog 2: 夜市小吃 (street, 70..83) & 鲜果冻脆 (fruits, 84..97) — 28 items
registerExtraItems([
  // --- 夜市小吃 (street, 70..83) ---
  {
    id: 70,
    series: 'street',
    name: '爆浆芝士热狗',
    bagTitle: '芝士热狗',
    bagSubtitle: 'CHEESE DOG',
    bagStamp: '拉丝',
    tag: '拉丝',
    prompt: '咬破脆皮，拉出芝士',
    tip: '双指慢慢拉长芝士丝',
    fill: 'ffd45a',
    mode: 'chicken',
    hit: 'crisp',
    rub: 'syrup',
    delay: 165,
    radius: 52,
    memory: .48,
    flex: .82,
    flow: .62,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'corndogStick',
    colors: ['#ffdf85', '#d98a2b', '#87430a', '#d92f22'],
    innerColors: ['#fff8cf', '#ffd954', '#d98d1a'],
    decor: 'mustard-ketchup',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 18
  },
  {
    id: 71,
    series: 'street',
    name: '脆皮章鱼小丸子',
    bagTitle: '章鱼丸子',
    bagSubtitle: 'TAKOYAKI',
    bagStamp: '爆浆',
    tag: '爆浆',
    prompt: '戳开一颗焦香小丸子',
    tip: '把照烧酱和蛋黄酱揉匀',
    fill: 'f5b963',
    mode: 'cornrib',
    hit: 'crisp',
    rub: 'cream',
    delay: 168,
    radius: 46,
    memory: .42,
    flex: .74,
    flow: .78,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'ballCluster',
    colors: ['#f6ca7c', '#c87c32', '#6e3410', '#4f7a38'],
    innerColors: ['#fff4d8', '#f5be63', '#b85f24'],
    decor: 'takoyaki',
    zoneStyle: 'cluster',
    zoneCount: 6,
    texture: 16
  },
  {
    id: 72,
    series: 'street',
    name: '爆汁灌汤包',
    bagTitle: '灌汤包',
    bagSubtitle: 'SOUP DUMPLING',
    bagStamp: '爆汁',
    tag: '爆浆',
    prompt: '轻捏褶顶，滚烫肉汁涌出',
    tip: '顺着薄皮推开浓香汤汁',
    fill: 'ffba52',
    mode: 'soup',
    hit: 'puff',
    rub: 'juice',
    delay: 158,
    radius: 56,
    memory: .54,
    flex: .94,
    flow: 1.08,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'dumpling',
    colors: ['#fffaf0', '#efe2ca', '#bda47d', '#c97228'],
    innerColors: ['#fff5d6', '#ffbd54', '#a84d14'],
    decor: 'soup-pleat',
    zoneStyle: 'center',
    zoneCount: 1,
    texture: 9
  },
  {
    id: 73,
    series: 'street',
    name: '脆皮烤肠',
    bagTitle: '脆皮烤肠',
    bagSubtitle: 'GRILLED SAUSAGE',
    bagStamp: '脆皮',
    tag: '脆皮',
    prompt: '按裂花刀脆肠衣',
    tip: '沿着焦痕挤出弹嫩肉汁',
    fill: 'e85b35',
    mode: 'chicken',
    hit: 'crust',
    rub: 'squish',
    delay: 172,
    radius: 49,
    memory: .34,
    flex: .68,
    flow: .66,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'corndogStick',
    colors: ['#f79a72', '#c83e26', '#69180d', '#ffd478'],
    innerColors: ['#ffdfd0', '#e36446', '#912416'],
    decor: 'scored-sausage',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 15
  },
  {
    id: 74,
    series: 'street',
    name: '椒盐脆薯条',
    bagTitle: '脆薯条',
    bagSubtitle: 'CRISPY FRIES',
    bagStamp: '纯脆',
    tag: '纯脆',
    prompt: '把整把薯条咔嚓捏碎',
    tip: '蘸满番茄酱来回揉搓',
    fill: 'f7c64a',
    mode: 'cornrib',
    hit: 'crisp',
    rub: 'crumb',
    delay: 150,
    radius: 45,
    memory: .22,
    flex: .44,
    flow: .28,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'friesBundle',
    colors: ['#ffef9e', '#e8a82e', '#9c5c0c', '#cf2920'],
    innerColors: ['#fff9dc', '#f5ce62', '#c97d1c'],
    decor: 'ketchup-dip',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 17
  },
  {
    id: 75,
    series: 'street',
    name: '糖油粑粑',
    bagTitle: '糖油粑粑',
    bagSubtitle: 'GLAZED MOCHI',
    bagStamp: '糖衣',
    tag: '糖衣',
    prompt: '压破焦脆糖衣，黏软拉丝',
    tip: '一颗颗拌进琥珀红糖浆',
    fill: 'd96f1e',
    mode: 'potato',
    hit: 'wax',
    rub: 'syrup',
    delay: 176,
    radius: 50,
    memory: .58,
    flex: .96,
    flow: .52,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'ballCluster',
    colors: ['#ffcb78', '#c95c16', '#5e1f04', '#fff0c4'],
    innerColors: ['#fff5df', '#f2aa4e', '#9e3e0c'],
    decor: 'sesame-glaze',
    zoneStyle: 'cluster',
    zoneCount: 5,
    texture: 11
  },
  {
    id: 76,
    series: 'street',
    name: '脆皮鸡蛋仔',
    bagTitle: '鸡蛋仔',
    bagSubtitle: 'EGG WAFFLE',
    bagStamp: '脆皮',
    tag: '脆皮',
    prompt: '一颗颗按塌酥脆蛋格',
    tip: '顺着格子听咔嚓连响',
    fill: 'f5bf4f',
    mode: 'cornrib',
    hit: 'crisp',
    rub: 'crumb',
    delay: 152,
    radius: 42,
    memory: .24,
    flex: .52,
    flow: .22,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'bubbleWaffle',
    colors: ['#ffe79e', '#e09934', '#854a0d', '#fff6d4'],
    innerColors: ['#fff8db', '#f7c862', '#b86c1e'],
    decor: 'egg-waffle',
    zoneStyle: 'grid',
    zoneCount: 16,
    texture: 14
  },
  {
    id: 77,
    series: 'street',
    name: '爆浆生煎包',
    bagTitle: '生煎包',
    bagSubtitle: 'SHENGJIAN BAO',
    bagStamp: '脆底',
    tag: '爆浆',
    prompt: '按裂焦香脆底，溅出高汤',
    tip: '把葱花芝麻揉进肉馅',
    fill: 'f2a849',
    mode: 'chicken',
    hit: 'crust',
    rub: 'juice',
    delay: 168,
    radius: 53,
    memory: .41,
    flex: .74,
    flow: .92,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'dumpling',
    colors: ['#fff7e2', '#e8b96a', '#8c5318', '#3c8a3e'],
    innerColors: ['#fff1d1', '#f0a243', '#964212'],
    decor: 'scallion-sesame',
    zoneStyle: 'center',
    zoneCount: 1,
    texture: 16
  },
  {
    id: 78,
    series: 'street',
    name: '麻辣小龙虾',
    bagTitle: '小龙虾',
    bagSubtitle: 'SPICY CRAWFISH',
    bagStamp: '脆壳',
    tag: '爆浆',
    prompt: '咔嚓掰开虾壳，挤满虾黄',
    tip: '把蒜蓉红油拌进虾膏',
    fill: 'd93f16',
    mode: 'crab',
    hit: 'carapace',
    rub: 'honey',
    delay: 245,
    radius: 49,
    memory: .44,
    flex: .56,
    flow: .68,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: true,
    marble: false,
    sparkles: false,
    shape: 'crayfish',
    colors: ['#ff8b54', '#c92a14', '#5c0e06', '#ffda6b'],
    innerColors: ['#ffe49e', '#f06e24', '#8f1e0a'],
    decor: 'garlic-butter',
    zoneStyle: 'center',
    zoneCount: 1,
    texture: 15
  },
  {
    id: 79,
    series: 'street',
    name: '烤冷面卷',
    bagTitle: '烤冷面',
    bagSubtitle: 'GRILLED NOODLE',
    bagStamp: '筋道',
    tag: '拉丝',
    prompt: '捏开甜辣蛋皮，拉长软卷',
    tip: '双指把酸甜酱料抹匀',
    fill: 'f09a38',
    mode: 'taro',
    hit: 'slime',
    rub: 'syrup',
    delay: 166,
    radius: 54,
    memory: .56,
    flex: .92,
    flow: .48,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'layeredBrick',
    colors: ['#ffdd94', '#cf722b', '#692a0c', '#459138'],
    innerColors: ['#fff2cf', '#f7b44f', '#ad4514'],
    decor: 'sauce-wrap',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 13
  },
  {
    id: 80,
    series: 'street',
    name: '炸鲜奶脆块',
    bagTitle: '炸鲜奶',
    bagSubtitle: 'FRIED MILK',
    bagStamp: '奶糯',
    tag: '奶糯',
    prompt: '敲碎金黄外皮，流出奶芯',
    tip: '把奶冻揉成丝滑炼乳云',
    fill: 'fff3d4',
    mode: 'chicken',
    hit: 'crisp',
    rub: 'milk',
    delay: 158,
    radius: 50,
    memory: .52,
    flex: .88,
    flow: .76,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'layeredBrick',
    colors: ['#ffeaad', '#e3a642', '#945a16', '#fffef7'],
    innerColors: ['#ffffff', '#fff7e0', '#e3cca4'],
    decor: 'milk-pillows',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 16
  },
  {
    id: 81,
    series: 'street',
    name: '芝士焗红薯',
    bagTitle: '焗红薯',
    bagSubtitle: 'CHEESE YAM',
    bagStamp: '拉丝',
    tag: '拉丝',
    prompt: '掀开焦斑芝士，拉出长丝',
    tip: '把烤蜜薯和融化芝士拌匀',
    fill: 'f59a24',
    mode: 'potato',
    hit: 'peel',
    rub: 'syrup',
    delay: 182,
    radius: 54,
    memory: .49,
    flex: .84,
    flow: .64,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'tartBowl',
    colors: ['#ffef9e', '#e38320', '#702d1c', '#f5c73d'],
    innerColors: ['#fff5bd', '#ff9f2e', '#b84b10'],
    decor: 'cheese-boat',
    zoneStyle: 'center',
    zoneCount: 1,
    texture: 14
  },
  {
    id: 82,
    series: 'street',
    name: '脆皮臭豆腐',
    bagTitle: '臭豆腐',
    bagSubtitle: 'CRISPY TOFU',
    bagStamp: '爆汁',
    tag: '爆浆',
    prompt: '捅破黑脆外皮，爆出辣卤',
    tip: '把蒜水辣椒油彻底揉开',
    fill: 'd94814',
    mode: 'chicken',
    hit: 'crisp',
    rub: 'juice',
    delay: 174,
    radius: 49,
    memory: .38,
    flex: .66,
    flow: 1.04,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: true,
    marble: false,
    sparkles: false,
    shape: 'layeredBrick',
    colors: ['#6b5a50', '#382c26', '#17110e', '#e8341c'],
    innerColors: ['#fff2d6', '#e89b5a', '#b52810'],
    decor: 'chili-tofu',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 21
  },
  {
    id: 83,
    series: 'street',
    name: '冰粉红糖碗',
    bagTitle: '红糖冰粉',
    bagSubtitle: 'ICE JELLY BOWL',
    bagStamp: '冰爽',
    tag: '爆珠',
    prompt: '一颗颗戳爆冰凉小料',
    tip: '把红糖冻揉出清凉脆响',
    fill: 'd98532',
    mode: 'boba',
    hit: 'jelly',
    rub: 'syrup',
    delay: 138,
    radius: 36,
    memory: .22,
    flex: .82,
    flow: .88,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'tartBowl',
    colors: ['#ffe8b8', '#c97832', '#5c280a', '#f26a6a'],
    innerColors: ['#fff6de', '#e09a52', '#7d3a12'],
    decor: 'bingfen',
    zoneStyle: 'pearls',
    zoneCount: 16,
    texture: 7
  },

  // --- 鲜果冻脆 (fruits, 84..97) ---
  {
    id: 84,
    series: 'fruits',
    name: '爆汁阳光青提',
    bagTitle: '阳光青提',
    bagSubtitle: 'SHINE MUSCAT',
    bagStamp: '爆珠',
    tag: '爆珠',
    prompt: '一颗颗捏爆脆皮青提',
    tip: '双指连按听清脆爆汁声',
    fill: 'b5e358',
    mode: 'boba',
    hit: 'pop',
    rub: 'juice',
    delay: 126,
    radius: 38,
    memory: .26,
    flex: .72,
    flow: 1.15,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'ballCluster',
    colors: ['#e9ff9c', '#98d640', '#407818', '#ffffff'],
    innerColors: ['#f8ffdc', '#c9f272', '#64a324'],
    decor: 'muscat-cluster',
    zoneStyle: 'cluster',
    zoneCount: 7,
    texture: 6
  },
  {
    id: 85,
    series: 'fruits',
    name: '冻脆草莓',
    bagTitle: '冻脆草莓',
    bagSubtitle: 'FROST BERRY',
    bagStamp: '冰壳',
    tag: '冰壳',
    prompt: '敲碎冰壳，露出鲜红果心',
    tip: '把冰碴和草莓果酱揉开',
    fill: 'f03c4e',
    mode: 'melon',
    hit: 'ice',
    rub: 'juice',
    delay: 162,
    radius: 48,
    memory: .31,
    flex: .62,
    flow: 1.06,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: true,
    shape: 'splitFruit',
    colors: ['#ffb8be', '#e0283c', '#7a0a16', '#e6fbff'],
    innerColors: ['#ffe6e8', '#f55866', '#a81424'],
    decor: 'frost-berry',
    zoneStyle: 'ice',
    zoneCount: 6,
    texture: 10
  },
  {
    id: 86,
    series: 'fruits',
    name: '流心百香果',
    bagTitle: '百香果',
    bagSubtitle: 'PASSION FRUIT',
    bagStamp: '爆浆',
    tag: '爆浆',
    prompt: '按破酸甜果囊，爆出脆籽',
    tip: '沿紫红壳边挤满金黄果汁',
    fill: 'f79e1c',
    mode: 'berries',
    hit: 'fruit',
    rub: 'juice',
    delay: 170,
    radius: 47,
    memory: .39,
    flex: .71,
    flow: 1.24,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: true,
    marble: false,
    sparkles: false,
    shape: 'splitFruit',
    colors: ['#a86888', '#522238', '#240b18', '#ffb82e'],
    innerColors: ['#ffed8f', '#f79c18', '#9e4406'],
    decor: 'passion-seeds',
    zoneStyle: 'pearls',
    zoneCount: 14,
    texture: 12
  },
  {
    id: 87,
    series: 'fruits',
    name: '冰壳荔枝',
    bagTitle: '冰壳荔枝',
    bagSubtitle: 'ICED LYCHEE',
    bagStamp: '冰壳',
    tag: '冰壳',
    prompt: '剥裂霜白冰壳，汁水四溢',
    tip: '一颗颗挤开冰镇白玉果肉',
    fill: 'f2f7fc',
    mode: 'melon',
    hit: 'ice',
    rub: 'juice',
    delay: 156,
    radius: 46,
    memory: .30,
    flex: .68,
    flow: 1.12,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: true,
    shape: 'ballCluster',
    colors: ['#fff2f5', '#f0cfd8', '#a85266', '#d8f6ff'],
    innerColors: ['#ffffff', '#eef6fc', '#b6cfe0'],
    decor: 'lychee-peel',
    zoneStyle: 'cluster',
    zoneCount: 6,
    texture: 12
  },
  {
    id: 88,
    series: 'fruits',
    name: '爆浆山竹',
    bagTitle: '爆浆山竹',
    bagSubtitle: 'MANGOSTEEN',
    bagStamp: '奶糯',
    tag: '奶糯',
    prompt: '扒开紫壳，逐瓣揉碎白肉',
    tip: '把蒜瓣果肉压成清甜冰泥',
    fill: 'faf5f7',
    mode: 'citrus',
    hit: 'peel',
    rub: 'juice',
    delay: 184,
    radius: 48,
    memory: .44,
    flex: .78,
    flow: 1.16,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: true,
    marble: false,
    sparkles: false,
    shape: 'splitFruit',
    colors: ['#85486e', '#451a36', '#1c0714', '#5c9134'],
    innerColors: ['#ffffff', '#f5eef2', '#d1c2cb'],
    decor: 'mangosteen',
    zoneStyle: 'cluster',
    zoneCount: 6,
    texture: 13
  },
  {
    id: 89,
    series: 'fruits',
    name: '软心牛油果',
    bagTitle: '牛油果',
    bagSubtitle: 'AVOCADO',
    bagStamp: '奶糯',
    tag: '奶糯',
    prompt: '沿着果核推开绵密果泥',
    tip: '双指把黄油绿泥抹平',
    fill: '9ec94f',
    mode: 'halves',
    hit: 'fruit',
    rub: 'cream',
    delay: 196,
    radius: 56,
    memory: .62,
    flex: .91,
    flow: .84,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'splitFruit',
    colors: ['#e2f299', '#88b33b', '#263d14', '#7a4520'],
    innerColors: ['#f2f7b0', '#96c246', '#466920'],
    decor: 'avocado-pit',
    zoneStyle: 'center',
    zoneCount: 1,
    texture: 10
  },
  {
    id: 90,
    series: 'fruits',
    name: '冰镇火龙果',
    bagTitle: '火龙果',
    bagSubtitle: 'DRAGON FRUIT',
    bagStamp: '爆汁',
    tag: '冰壳',
    prompt: '按裂红心冰沙，揉开黑籽',
    tip: '看玫红果浆沾满指尖',
    fill: 'eb2e7a',
    mode: 'melon',
    hit: 'fruit',
    rub: 'juice',
    delay: 164,
    radius: 50,
    memory: .36,
    flex: .66,
    flow: 1.18,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'splitFruit',
    colors: ['#ff6ca6', '#cf1e68', '#5c092c', '#98d145'],
    innerColors: ['#ff8cb8', '#d91a66', '#690a32'],
    decor: 'pitaya-seeds',
    zoneStyle: 'pearls',
    zoneCount: 16,
    texture: 9
  },
  {
    id: 91,
    series: 'fruits',
    name: '蜜糖无花果',
    bagTitle: '无花果',
    bagSubtitle: 'HONEY FIG',
    bagStamp: '糖衣',
    tag: '爆浆',
    prompt: '轻捏软紫果皮，涌出蜜心',
    tip: '慢慢拉开拉丝果酱丝',
    fill: 'cf4a5c',
    mode: 'peach',
    hit: 'honey',
    rub: 'syrup',
    delay: 205,
    radius: 54,
    memory: .55,
    flex: .89,
    flow: 1.05,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'splitFruit',
    colors: ['#c4789c', '#6e284c', '#330e22', '#ffd175'],
    innerColors: ['#ffe8b8', '#db4f5e', '#781d34'],
    decor: 'fig-honey',
    zoneStyle: 'center',
    zoneCount: 1,
    texture: 11
  },
  {
    id: 92,
    series: 'fruits',
    name: '脆皮石榴',
    bagTitle: '脆皮石榴',
    bagSubtitle: 'POMEGRANATE',
    bagStamp: '爆珠',
    tag: '爆珠',
    prompt: '把红宝石籽粒逐颗按爆',
    tip: '换双指一起连环爆汁',
    fill: 'd91c34',
    mode: 'boba',
    hit: 'pop',
    rub: 'juice',
    delay: 118,
    radius: 34,
    memory: .18,
    flex: .52,
    flow: 1.14,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: true,
    marble: false,
    sparkles: false,
    shape: 'splitFruit',
    colors: ['#d95462', '#7d1424', '#38060e', '#ff808e'],
    innerColors: ['#ff9ea8', '#d1172f', '#6b0714'],
    decor: 'pomegranate',
    zoneStyle: 'pearls',
    zoneCount: 18,
    texture: 14
  },
  {
    id: 93,
    series: 'fruits',
    name: '冰沙哈密瓜',
    bagTitle: '哈密瓜',
    bagSubtitle: 'CANTALOUPE',
    bagStamp: '冰壳',
    tag: '冰壳',
    prompt: '先敲碎冰沙，再挤橙黄蜜瓜',
    tip: '把冰屑揉进香甜瓜汁里',
    fill: 'ffa042',
    mode: 'melon',
    hit: 'ice',
    rub: 'juice',
    delay: 168,
    radius: 50,
    memory: .29,
    flex: .58,
    flow: 1.12,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'splitFruit',
    colors: ['#ffd9a3', '#f28c2c', '#7a8a48', '#d9f8ff'],
    innerColors: ['#fff0c7', '#ffa64a', '#c95c14'],
    decor: 'cantaloupe',
    zoneStyle: 'ice',
    zoneCount: 6,
    texture: 11
  },
  {
    id: 94,
    series: 'fruits',
    name: '黄金榴莲肉',
    bagTitle: '榴莲肉',
    bagSubtitle: 'GOLDEN DURIAN',
    bagStamp: '奶糯',
    tag: '奶糯',
    prompt: '按扁肥厚果房，揉出金黄泥',
    tip: '把绵密奶香推满整袋',
    fill: 'ffd452',
    mode: 'curd',
    hit: 'squish',
    rub: 'cream',
    delay: 176,
    radius: 53,
    memory: .66,
    flex: .94,
    flow: .68,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'ballCluster',
    colors: ['#fff6b8', '#f5c742', '#b37a10', '#d9a42e'],
    innerColors: ['#fffce0', '#ffd85e', '#c48918'],
    decor: 'durian-lobes',
    zoneStyle: 'cluster',
    zoneCount: 5,
    texture: 8
  },
  {
    id: 95,
    series: 'fruits',
    name: '爆汁车厘子',
    bagTitle: '车厘子',
    bagSubtitle: 'DARK CHERRY',
    bagStamp: '爆汁',
    tag: '爆珠',
    prompt: '压破乌红脆皮，溅出浆汁',
    tip: '顺着双果蒂一起揉爆',
    fill: 'a81028',
    mode: 'berries',
    hit: 'fruit',
    rub: 'juice',
    delay: 186,
    radius: 44,
    memory: .37,
    flex: .68,
    flow: 1.09,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: true,
    marble: false,
    sparkles: false,
    shape: 'ballCluster',
    colors: ['#d43850', '#6e0a1c', '#2b0209', '#528a2e'],
    innerColors: ['#ff8a9c', '#b0122c', '#4f0411'],
    decor: 'twin-cherry',
    zoneStyle: 'cluster',
    zoneCount: 6,
    texture: 5
  },
  {
    id: 96,
    series: 'fruits',
    name: '糖霜杨梅',
    bagTitle: '糖霜杨梅',
    bagSubtitle: 'SUGAR BAYBERRY',
    bagStamp: '糖衣',
    tag: '糖衣',
    prompt: '咬碎白糖霜，爆开酸甜梅汁',
    tip: '把颗粒绒肉揉成冰梅酱',
    fill: 'a8163a',
    mode: 'berries',
    hit: 'snap',
    rub: 'juice',
    delay: 168,
    radius: 45,
    memory: .34,
    flex: .65,
    flow: 1.08,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: true,
    marble: false,
    sparkles: false,
    shape: 'ballCluster',
    colors: ['#cf3e62', '#6e0c28', '#2c030f', '#fff4f7'],
    innerColors: ['#ffa0b4', '#b81a42', '#59081d'],
    decor: 'bayberry',
    zoneStyle: 'cluster',
    zoneCount: 6,
    texture: 18
  },
  {
    id: 97,
    series: 'fruits',
    name: '冰脆菠萝片',
    bagTitle: '菠萝片',
    bagSubtitle: 'ICED PINEAPPLE',
    bagStamp: '冰壳',
    tag: '冰壳',
    prompt: '咔嚓震碎冰晶，飙出热带汁',
    tip: '沿着金黄果圈揉碎冰壳',
    fill: 'ffcf38',
    mode: 'melon',
    hit: 'ice',
    rub: 'juice',
    delay: 160,
    radius: 48,
    memory: .28,
    flex: .57,
    flow: 1.14,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: true,
    shape: 'tartBowl',
    colors: ['#fff29c', '#ebb224', '#8f5908', '#e6fbff'],
    innerColors: ['#fffad0', '#ffd242', '#c47b10'],
    decor: 'pineapple-ring',
    zoneStyle: 'ice',
    zoneCount: 6,
    texture: 13
  }
]);

// 28 extra squishies: cute (萌物手作, 98..111) & fantasy (梦幻夜光, 112..125).
registerExtraItems([
 // === cute · 萌物手作 (98..111) ===
 {
  id: 98,
  series: 'cute',
  name: '脆皮小熊饼干',
  bagTitle: '小熊饼干',
  bagSubtitle: 'BEAR BISCUIT',
  bagStamp: '酥脆',
  tag: '脆皮',
  prompt: '从熊耳朵咬开，听酥脆声',
  tip: '把巧克力夹心揉匀',
  fill: '8c522d',
  mode: 'bar',
  hit: 'crisp',
  rub: 'crumb',
  delay: 150, radius: 48, memory: .36, flex: .52, flow: .34,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cuteFace',
  colors: ['#f5d293', '#cf8e48', '#8c521e', '#4d2b15'],
  innerColors: ['#fff2d4', '#d99a59', '#6b3818'],
  decor: 'bear',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 15
 },
 {
  id: 99,
  series: 'cute',
  name: '爆浆胖柴犬',
  bagTitle: '胖柴犬',
  bagSubtitle: 'SHIBA BUN',
  bagStamp: '爆浆',
  tag: '爆浆',
  prompt: '捏捏胖嘟嘟的柴犬腮帮',
  tip: '奶黄流心从脸颊挤出来啦',
  fill: 'f5b038',
  mode: 'chicken',
  hit: 'crust',
  rub: 'cream',
  delay: 162, radius: 52, memory: .42, flex: .78, flow: .92,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cuteFace',
  colors: ['#ffedc7', '#e09d4d', '#a66222', '#fff7e8'],
  innerColors: ['#fff8d9', '#f7bf4f', '#bd6f19'],
  decor: 'shiba',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 12
 },
 {
  id: 100,
  series: 'cute',
  name: '奶油小兔团',
  bagTitle: '小兔团',
  bagSubtitle: 'BUNNY MOCHI',
  bagStamp: '奶糯',
  tag: '奶糯',
  prompt: '轻按软乎乎的长耳兔团',
  tip: '双指慢慢拉出奶白糯丝',
  fill: 'ffdce5',
  mode: 'milk',
  hit: 'foam',
  rub: 'stretch',
  delay: 142, radius: 56, memory: .56, flex: 1.06, flow: .18,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cuteFace',
  colors: ['#ffffff', '#f5eee8', '#d9cbc3', '#f5a6b8'],
  innerColors: ['#fffdfd', '#ffd8e3', '#e8a2b7'],
  decor: 'bunny',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 8
 },
 {
  id: 101,
  series: 'cute',
  name: '焦糖布丁猫',
  bagTitle: '布丁猫',
  bagSubtitle: 'PUDDING CAT',
  bagStamp: '爆浆',
  tag: '爆浆',
  prompt: '按住猫耳顶的焦糖冻',
  tip: '把焦糖酱揉进奶布丁里',
  fill: 'c46a18',
  mode: 'fried',
  hit: 'jelly',
  rub: 'syrup',
  delay: 168, radius: 50, memory: .44, flex: .88, flow: 1.08,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cuteFace',
  colors: ['#fff2ba', '#f5c758', '#c9881c', '#5e2b09'],
  innerColors: ['#fff6cf', '#f7be42', '#9e4c0e'],
  decor: 'cat',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 102,
  series: 'cute',
  name: '脆壳小恐龙蛋',
  bagTitle: '恐龙蛋',
  bagSubtitle: 'DINO EGG',
  bagStamp: '脆壳',
  tag: '脆皮',
  prompt: '咔嚓捏裂斑点恐龙蛋壳',
  tip: '沿裂缝挤出抹茶奶心',
  fill: '80c988',
  mode: 'egg',
  hit: 'wax',
  rub: 'yolk',
  delay: 176, radius: 54, memory: .28, flex: .42, flow: .96,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dinoEgg',
  colors: ['#f0fbe8', '#9fd6a8', '#4f9162', '#396b47'],
  innerColors: ['#f4ffe3', '#a6db84', '#50874c'],
  decor: 'dino',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 18
 },
 {
  id: 103,
  series: 'cute',
  name: '粉红猪猪包',
  bagTitle: '猪猪包',
  bagSubtitle: 'PIGGY BUN',
  bagStamp: '奶糯',
  tag: '奶糯',
  prompt: '戳戳翘起来的粉色猪鼻子',
  tip: '松手看奶黄馅慢慢鼓回',
  fill: 'ffba52',
  mode: 'bun',
  hit: 'foam',
  rub: 'cream',
  delay: 172, radius: 58, memory: .46, flex: .98, flow: .34,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cuteFace',
  colors: ['#ffe3ec', '#f7adc3', '#d47492', '#f280a4'],
  innerColors: ['#fff5d6', '#ffd166', '#d68928'],
  decor: 'pig',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 10
 },
 {
  id: 104,
  series: 'cute',
  name: '爆珠青蛙荷叶',
  bagTitle: '青蛙荷叶',
  bagSubtitle: 'FROG DEW',
  bagStamp: '爆珠',
  tag: '爆珠',
  prompt: '一颗颗捏爆荷叶上的露珠',
  tip: '青苹果露珠拌开超清爽',
  fill: '6ed97a',
  mode: 'boba',
  hit: 'pop',
  rub: 'juice',
  delay: 138, radius: 22, memory: .18, flex: .58, flow: .78,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cuteFace',
  colors: ['#d4f7a3', '#6fc458', '#347d2f', '#f58ca8'],
  innerColors: ['#efffcf', '#8ee374', '#38873c'],
  decor: 'frog',
  zoneStyle: 'pearls',
  zoneCount: 14,
  texture: 9
 },
 {
  id: 105,
  series: 'cute',
  name: '酥皮小海豹',
  bagTitle: '小海豹',
  bagSubtitle: 'SEAL PUFF',
  bagStamp: '纯脆',
  tag: '纯脆',
  prompt: '轻轻压扁白胖酥皮小海豹',
  tip: '揉碎海盐白巧脆屑',
  fill: 'd9efff',
  mode: 'palm',
  hit: 'flake',
  rub: 'crumb',
  delay: 168, radius: 50, memory: .24, flex: .58, flow: .12,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cuteFace',
  colors: ['#ffffff', '#dce4ed', '#9ba8ba', '#536275'],
  innerColors: ['#f8fcff', '#d4e8f7', '#84a5bd'],
  decor: 'seal',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 13
 },
 {
  id: 106,
  series: 'cute',
  name: '奶酪小仓鼠',
  bagTitle: '小仓鼠',
  bagSubtitle: 'HAMSTER CHEESE',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '拉扯仓鼠藏在腮边的芝士',
  tip: '双指慢慢拉长金黄芝士',
  fill: 'ffd24d',
  mode: 'taro',
  hit: 'foam',
  rub: 'syrup',
  delay: 158, radius: 54, memory: .58, flex: .94, flow: .44,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cuteFace',
  colors: ['#fff2cc', '#edb968', '#b87a30', '#fffaf0'],
  innerColors: ['#fff9d6', '#ffd257', '#d18e1f'],
  decor: 'hamster',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 12
 },
 {
  id: 107,
  series: 'cute',
  name: '脆糖蝴蝶结',
  bagTitle: '糖蝴蝶结',
  bagSubtitle: 'SUGAR BOW',
  bagStamp: '糖衣',
  tag: '糖衣',
  prompt: '敲碎两边亮晶晶的糖翼',
  tip: '樱花粉糖衣脆片越捏越香',
  fill: 'ff96bc',
  mode: 'mint',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 152, radius: 46, memory: .3, flex: .48, flow: .36,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'ribbonBow',
  colors: ['#ffe8f1', '#f791b8', '#c74879', '#ffd4e6'],
  innerColors: ['#fff2f7', '#ff9ec4', '#d14f80'],
  decor: 'bow',
  zoneStyle: 'cluster',
  zoneCount: 4,
  texture: 7
 },
 {
  id: 108,
  series: 'cute',
  name: '棉花糖独角兽',
  bagTitle: '独角兽',
  bagSubtitle: 'UNICORN MALLOW',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '从彩虹小角开始拉开棉花糖',
  tip: '把粉紫梦境揉在一起',
  fill: 'd2a8ff',
  mode: 'dumplings',
  hit: 'foam',
  rub: 'stretch',
  delay: 148, radius: 56, memory: .6, flex: 1.12, flow: .2,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'cuteFace',
  colors: ['#fff7fc', '#f5c7e8', '#b894eb', '#ffe07d'],
  innerColors: ['#fff5ff', '#a8f0ff', '#c99eff'],
  decor: 'unicorn',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 8
 },
 {
  id: 109,
  series: 'cute',
  name: '脆壳小企鹅',
  bagTitle: '小企鹅',
  bagSubtitle: 'PENGUIN CHOCO',
  bagStamp: '脆皮',
  tag: '脆皮',
  prompt: '捏开黑巧外套，露出奶油肚',
  tip: '可可碎拌进香草冰淇淋',
  fill: 'e8f4ff',
  mode: 'icing',
  hit: 'wax',
  rub: 'cream',
  delay: 164, radius: 48, memory: .36, flex: .56, flow: .32,
  noPouch: false, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'cuteFace',
  colors: ['#637082', '#2b3442', '#141921', '#ffb84d'],
  innerColors: ['#ffffff', '#deeeff', '#8fb2d4'],
  decor: 'penguin',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 11
 },
 {
  id: 110,
  series: 'cute',
  name: '抹茶小乌龟',
  bagTitle: '小乌龟',
  bagSubtitle: 'MATCHA TURTLE',
  bagStamp: '脆皮',
  tag: '脆皮',
  prompt: '沿着菱格龟壳一片片压碎',
  tip: '把抹茶菠萝酥揉成团',
  fill: '78bf67',
  mode: 'nuts',
  hit: 'crust',
  rub: 'crumb',
  delay: 175, radius: 46, memory: .26, flex: .48, flow: .18,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cuteFace',
  colors: ['#cbe39d', '#79b359', '#3f6e2d', '#e6c57a'],
  innerColors: ['#edffd4', '#8fd175', '#427332'],
  decor: 'turtle',
  zoneStyle: 'cluster',
  zoneCount: 5,
  texture: 16
 },
 {
  id: 111,
  series: 'cute',
  name: '草莓小刺猬',
  bagTitle: '小刺猬',
  bagSubtitle: 'BERRY HEDGEHOG',
  bagStamp: '纯脆',
  tag: '纯脆',
  prompt: '揉碎满背的草莓曲奇脆刺',
  tip: '草莓果酱与酥渣混到一起',
  fill: 'f26f8c',
  mode: 'lotus',
  hit: 'crisp',
  rub: 'crumb',
  delay: 162, radius: 48, memory: .28, flex: .48, flow: .24,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'cuteFace',
  colors: ['#ffd1dc', '#d97e75', '#8a463d', '#f55d80'],
  innerColors: ['#ffe6ec', '#f57894', '#b33452'],
  decor: 'hedgehog',
  zoneStyle: 'cluster',
  zoneCount: 6,
  texture: 19
 },

 // === fantasy · 梦幻夜光 (112..125, 8 dark bioluminescent stars) ===
 {
  id: 112,
  series: 'fantasy',
  name: '星空流体球',
  bagTitle: '星空球',
  bagSubtitle: 'NEBULA ORB',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '轻旋星云球，搅动流光银河',
  tip: '让紫蓝星屑慢慢流转',
  fill: '857dff',
  mode: 'jelly',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 145, radius: 56, memory: .34, flex: 1.04, flow: 1.05,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'galaxyOrb',
  colors: ['#8ef2ff', '#5c46b8', '#1c1245', '#ff94e3'],
  innerColors: ['#b5f9ff', '#785eff', '#1d144a'],
  decor: 'nebula',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 6
 },
 {
  id: 113,
  series: 'fantasy',
  name: '极光水晶簇',
  bagTitle: '极光水晶',
  bagSubtitle: 'AURORA CRYSTAL',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '敲碎发光的极光棱晶',
  tip: '听晶簇在夜色里碎成星尘',
  fill: '68f5d6',
  mode: 'snow',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 162, radius: 50, memory: .24, flex: .56, flow: .9,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'crystalCluster',
  colors: ['#e0fff8', '#52e3c8', '#2c478a', '#b685ff'],
  innerColors: ['#e3fffa', '#5ef0dc', '#52349e'],
  decor: 'aurora',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 7
 },
 {
  id: 114,
  series: 'fantasy',
  name: '荧光小章鱼',
  bagTitle: '荧光章鱼',
  bagSubtitle: 'GLOW OCTOPUS',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '把软Q发光小章鱼轻轻拉开',
  tip: '触手晃出青紫微光波纹',
  fill: '7af3f7',
  mode: 'jelly',
  hit: 'jelly',
  rub: 'slime',
  delay: 136, radius: 58, memory: .22, flex: 1.24, flow: .25,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'cuteFace',
  colors: ['#d6ffff', '#52dce8', '#4e399e', '#ff92d4'],
  innerColors: ['#ecffff', '#7af3f7', '#6c49bd'],
  decor: 'octopus',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 6
 },
 {
  id: 115,
  series: 'fantasy',
  name: '霓虹蝴蝶脆',
  bagTitle: '霓虹蝶脆',
  bagSubtitle: 'NEON BUTTERFLY',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '捏碎夜光蝶翼上的糖玻璃',
  tip: '荧光粉紫碎屑闪烁不停',
  fill: 'ff72d9',
  mode: 'camera',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 156, radius: 48, memory: .22, flex: .44, flow: .22,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'ribbonBow',
  colors: ['#ffe3fa', '#ff5cc8', '#3c258f', '#6cf7ff'],
  innerColors: ['#e3ffff', '#ff75d8', '#42288a'],
  decor: 'butterfly',
  zoneStyle: 'cluster',
  zoneCount: 4,
  texture: 7
 },
 {
  id: 116,
  series: 'fantasy',
  name: '月光贝壳珠',
  bagTitle: '月光贝壳',
  bagSubtitle: 'MOON SHELL',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '按住贝壳中央的夜光珍珠',
  tip: '揉开珍珠泛出的月白流光',
  fill: 'd9e4ff',
  mode: 'scallop',
  hit: 'pearl',
  rub: 'sparkle',
  delay: 170, radius: 44, memory: .28, flex: .46, flow: .86,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'tartBowl',
  colors: ['#ffffff', '#adc0f2', '#394378', '#ffe8a8'],
  innerColors: ['#fffef7', '#b8d0ff', '#545fa8'],
  decor: 'moon-shell',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 117,
  series: 'fantasy',
  name: '银河气泡瓶',
  bagTitle: '银河汽水',
  bagSubtitle: 'COSMIC SODA',
  bagStamp: '碳酸',
  tag: '碳酸',
  prompt: '按压星轨弹珠，听银河冒泡',
  tip: '紫青气泡带着碎星一起升',
  fill: '6ce8ff',
  mode: 'ramune',
  hit: 'ice',
  rub: 'sparkle',
  delay: 148, radius: 56, memory: .26, flex: .8, flow: 1.24,
  noPouch: false, unbaggable: false, dark: true, lightLabel: true, marble: true, sparkles: true,
  shape: 'fizzyPouch',
  colors: ['#c9f9ff', '#5a63e0', '#18144a', '#ff8de0'],
  innerColors: ['#d9ffff', '#7985ff', '#2a1d6b'],
  decor: 'cosmic-soda',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 6
 },
 {
  id: 118,
  series: 'fantasy',
  name: '萤火虫果冻',
  bagTitle: '萤火果冻',
  bagSubtitle: 'FIREFLY JELLY',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '轻弹透明果冻，唤醒萤火光',
  tip: '金色光点在暗夜慢慢游弋',
  fill: 'e8ff70',
  mode: 'jelly',
  hit: 'jelly',
  rub: 'sparkle',
  delay: 138, radius: 58, memory: .2, flex: 1.26, flow: .35,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'galaxyOrb',
  colors: ['#faffd1', '#69c996', '#163842', '#ffd84d'],
  innerColors: ['#fcffcf', '#7af2a8', '#1f5e56'],
  decor: 'firefly',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 5
 },
 {
  id: 119,
  series: 'fantasy',
  name: '樱花琉璃球',
  bagTitle: '樱花琉璃',
  bagSubtitle: 'SAKURA DOME',
  bagStamp: '冰壳',
  tag: '冰壳',
  prompt: '轻敲透亮琉璃壳，摇落花瓣',
  tip: '花露果冻包裹粉嫩樱瓣',
  fill: 'ffb5cc',
  mode: 'melon',
  hit: 'crystal',
  rub: 'juice',
  delay: 158, radius: 50, memory: .28, flex: .64, flow: .94,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'galaxyOrb',
  colors: ['#fff7fa', '#ffd4e3', '#e08ba9', '#ff9ec0'],
  innerColors: ['#fffafc', '#ffbed4', '#e37b9f'],
  decor: 'sakura-dome',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 6
 },
 {
  id: 120,
  series: 'fantasy',
  name: '玫瑰冰晶心',
  bagTitle: '玫瑰晶心',
  bagSubtitle: 'ROSE HEART',
  bagStamp: '糖衣',
  tag: '糖衣',
  prompt: '捏裂心形玫瑰冰糖壳',
  tip: '花香糖浆融进晶莹碎冰',
  fill: 'f55d86',
  mode: 'melon',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 156, radius: 48, memory: .3, flex: .54, flow: .98,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'ribbonBow',
  colors: ['#ffe6ee', '#f26d95', '#a3224c', '#ffffff'],
  innerColors: ['#fff0f5', '#ff759d', '#b82553'],
  decor: 'rose-heart',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 7
 },
 {
  id: 121,
  series: 'fantasy',
  name: '海洋贝壳砖',
  bagTitle: '海洋贝砖',
  bagSubtitle: 'OCEAN BRICK',
  bagStamp: '碳酸',
  tag: '碳酸',
  prompt: '按下浪花冰砖，听气泡翻涌',
  tip: '海蓝冻与珍珠碎混合揉匀',
  fill: '68d6eb',
  mode: 'coconut',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 158, radius: 44, memory: .48, flex: .88, flow: .48,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'layeredBrick',
  colors: ['#f5feff', '#8ee6f2', '#3593b3', '#ffe5cc'],
  innerColors: ['#f7ffff', '#84e0f0', '#2e7e9e'],
  decor: 'ocean-brick',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 9
 },
 {
  id: 122,
  series: 'fantasy',
  name: '彩虹水晶糖',
  bagTitle: '琥珀糖',
  bagSubtitle: 'KOHAKUTOU',
  bagStamp: '糖衣',
  tag: '糖衣',
  prompt: '咔嚓咬碎外层雾面糖霜',
  tip: '七彩透心琥珀糖闪闪发光',
  fill: 'ffa8e4',
  mode: 'melon',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 152, radius: 46, memory: .26, flex: .52, flow: .72,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'crystalCluster',
  colors: ['#fff2fe', '#9ceeff', '#b594ff', '#ffd680'],
  innerColors: ['#fff9e6', '#ffa3e6', '#7ce8ff'],
  decor: 'kohakutou',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 9
 },
 {
  id: 123,
  series: 'fantasy',
  name: '琥珀蜜蜂糖',
  bagTitle: '琥珀蜜糖',
  bagSubtitle: 'AMBER HONEY',
  bagStamp: '爆浆',
  tag: '爆浆',
  prompt: '压破金黄琥珀壳，挤出花蜜',
  tip: '拉出晶亮透彻的金色蜜丝',
  fill: 'f2a418',
  mode: 'honey',
  hit: 'wax',
  rub: 'syrup',
  delay: 168, radius: 46, memory: .38, flex: .56, flow: 1.02,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'galaxyOrb',
  colors: ['#fff4b8', '#f5ad27', '#a85b08', '#3d2410'],
  innerColors: ['#fff9cf', '#ffc23d', '#ba660c'],
  decor: 'amber-bee',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 7
 },
 {
  id: 124,
  series: 'fantasy',
  name: '紫晶簇脆壳',
  bagTitle: '紫晶脆壳',
  bagSubtitle: 'AMETHYST CRUSH',
  bagStamp: '纯脆',
  tag: '纯脆',
  prompt: '捏碎错落通透的紫水晶柱',
  tip: '紫色晶粉闪着清冷微光',
  fill: 'b67dff',
  mode: 'snow',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 160, radius: 48, memory: .22, flex: .48, flow: .62,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'crystalCluster',
  colors: ['#f8e8ff', '#ba82f2', '#5d2d94', '#ffffff'],
  innerColors: ['#fbf0ff', '#c994ff', '#6a33a6'],
  decor: 'amethyst',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 125,
  series: 'fantasy',
  name: '幻彩泡泡熊',
  bagTitle: '泡泡熊',
  bagSubtitle: 'GUMMY BEAR',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '捏捏Q弹发光的幻彩小熊',
  tip: '双指拉长七彩荧光软糖',
  fill: 'ff8ae6',
  mode: 'jelly',
  hit: 'jelly',
  rub: 'slime',
  delay: 138, radius: 56, memory: .22, flex: 1.26, flow: .28,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'cuteFace',
  colors: ['#f7e8ff', '#ff7ae2', '#4c3cb8', '#75f7ff'],
  innerColors: ['#f0ffff', '#ff96ec', '#6b5ce8'],
  decor: 'gummy-bear',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 5
 }
]);

// Extra catalog 4: japanese (126..144) & icecream batch 1 (145..150) — 25 distinct squishies.
registerExtraItems([
 // ==================== japanese · 日料和果子 (126..144) ====================
 {
  id: 126,
  series: 'japanese',
  name: '抹茶生巧大福',
  bagTitle: '抹茶生巧',
  bagSubtitle: 'MATCHA GANACHE',
  bagStamp: '奶糯',
  tag: '奶糯',
  prompt: '微苦抹茶粉裹住丝滑生巧大福',
  tip: '捏软糯米皮，揉开冰凉生巧芯',
  fill: '4b7d3b',
  mode: 'milk',
  hit: 'mochi',
  rub: 'slime',
  delay: 148, radius: 58, memory: .56, flex: 1.04, flow: .36,
  noPouch: false, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'daifuku',
  colors: ['#a9cc7a', '#53823d', '#244019', '#2b1a12'],
  innerColors: ['#cde6a1', '#5f9441', '#261710'],
  decor: 'powder-sugar',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 11
 },
 {
  id: 127,
  series: 'japanese',
  name: '厚蛋玉子烧',
  bagTitle: '厚蛋玉子烧',
  bagSubtitle: 'TAMAGO SUSHI',
  bagStamp: '云朵',
  tag: '奶糯',
  prompt: '蓬松层叠厚蛋烧束着脆海苔带',
  tip: '按扁软弹蛋卷，看它缓缓回鼓',
  fill: 'f5c242',
  mode: 'bun',
  hit: 'foam',
  rub: 'yolk',
  delay: 162, radius: 56, memory: .32, flex: .96, flow: .30,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#fff1a8', '#f5c23d', '#b87612', '#1c2b1e'],
  innerColors: ['#fff7cc', '#ffd159', '#d18e1d'],
  decor: 'tamago',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 9
 },
 {
  id: 128,
  series: 'japanese',
  name: '蒲烧鳗鱼寿司',
  bagTitle: '鳗鱼寿司',
  bagSubtitle: 'UNAGI NIGIRI',
  bagStamp: '拉丝',
  tag: '脆皮',
  prompt: '琥珀蒲烧酱亮得像一层脆糖衣',
  tip: '抹开炙烤焦油皮，感受黏稠酱香',
  fill: '7d3817',
  mode: 'cornrib',
  hit: 'wax',
  rub: 'syrup',
  delay: 164, radius: 48, memory: .44, flex: .64, flow: .68,
  noPouch: true, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#d97b38', '#7d3614', '#2e1105', '#f5f0e1'],
  innerColors: ['#f7f3e6', '#bf5e24', '#4a1d08'],
  decor: 'nigiri',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 15
 },
 {
  id: 129,
  series: 'japanese',
  name: '红豆铜锣烧',
  bagTitle: '红豆铜锣烧',
  bagSubtitle: 'AZUKI DORAYAKI',
  bagStamp: '奶糯',
  tag: '奶糯',
  prompt: '蜂蜜烙皮夹着满到溢出的红豆沙',
  tip: '轻轻合拢松饼皮，挤出绵密豆沙',
  fill: 'b5652c',
  mode: 'bun',
  hit: 'foam',
  rub: 'cream',
  delay: 170, radius: 58, memory: .36, flex: .92, flow: .40,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#f0be7a', '#b8682b', '#632e10', '#5e232c'],
  innerColors: ['#ffe6b8', '#8c3b46', '#4a1a21'],
  decor: 'dorayaki',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 12
 },
 {
  id: 130,
  series: 'japanese',
  name: '樱花水羊羹',
  bagTitle: '樱花水羊羹',
  bagSubtitle: 'SAKURA YOKAN',
  bagStamp: '冰壳',
  tag: '冰壳',
  prompt: '透亮琉璃寒天封存一整朵盐渍樱',
  tip: '轻颤通透果冻块，把樱花揉散',
  fill: 'f59cb8',
  mode: 'jelly',
  hit: 'jelly',
  rub: 'juice',
  delay: 138, radius: 54, memory: .18, flex: 1.18, flow: .42,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'sushiRoll',
  colors: ['#fff2f7', '#f59eb8', '#bd4f72', '#ffd6e5'],
  innerColors: ['#fff7fa', '#f7b2c7', '#c95c7f'],
  decor: 'yokan',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 6
 },
 {
  id: 131,
  series: 'japanese',
  name: '鲷鱼烧红豆脆',
  bagTitle: '红豆鲷鱼烧',
  bagSubtitle: 'TAIYAKI WAFFLE',
  bagStamp: '纯脆',
  tag: '纯脆',
  prompt: '咔嚓咬破脆鳞鱼尾爆出红豆馅',
  tip: '搓碎金黄鱼边脆皮，揉匀豆沙',
  fill: 'c7792c',
  mode: 'lotus',
  hit: 'crisp',
  rub: 'crumb',
  delay: 154, radius: 48, memory: .24, flex: .48, flow: .18,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#ffe0a3', '#c97a2a', '#6e380d', '#5c222a'],
  innerColors: ['#fce8be', '#8c3944', '#4a1920'],
  decor: 'taiyaki',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 19
 },
 {
  id: 132,
  series: 'japanese',
  name: '温泉流心蛋',
  bagTitle: '温泉流心蛋',
  bagSubtitle: 'ONSEN EGG',
  bagStamp: '爆浆',
  tag: '爆浆',
  prompt: '酱油卤香蛋白包着半熟溏心蛋黄',
  tip: '戳破抖动的蛋白，推出金橙溏心',
  fill: 'd9862e',
  mode: 'egg',
  hit: 'jelly',
  rub: 'yolk',
  delay: 152, radius: 52, memory: .30, flex: .62, flow: 1.06,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#fff2dc', '#d49a61', '#6e3d19', '#ff9e1b'],
  innerColors: ['#fff4e0', '#ffb82e', '#cc580a'],
  decor: 'ramen-egg',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 133,
  series: 'japanese',
  name: '宇治抹茶芭菲',
  bagTitle: '抹茶芭菲',
  bagSubtitle: 'MATCHA PARFAIT',
  bagStamp: '爆珠',
  tag: '爆珠',
  prompt: '抹茶冻与白玉团子层层叠满高杯',
  tip: '压破软嫩白玉与茶冻，混匀奶霜',
  fill: '55823b',
  mode: 'curd',
  hit: 'jelly',
  rub: 'slime',
  delay: 156, radius: 48, memory: .48, flex: .86, flow: .78,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#cde3a6', '#56853c', '#264516', '#fffaf0'],
  innerColors: ['#e7f2cf', '#70a34b', '#30541c'],
  decor: 'parfait',
  zoneStyle: 'pearls',
  zoneCount: 14,
  texture: 10
 },
 {
  id: 134,
  series: 'japanese',
  name: '三色花见团子',
  bagTitle: '花见团子',
  bagSubtitle: 'HANAMI DANGO',
  bagStamp: '奶糯',
  tag: '拉丝',
  prompt: '樱粉纯白抹茶三颗串在竹签上',
  tip: '双指拉开软糯团子，拉出细长丝',
  fill: 'f5b8c7',
  mode: 'cake',
  hit: 'mochi',
  rub: 'stretch',
  delay: 178, radius: 56, memory: .70, flex: 1.02, flow: .12,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#fff7fa', '#f5b3c4', '#79a85e', '#c9985a'],
  innerColors: ['#ffe3ec', '#fffdf5', '#9bc979'],
  decor: 'dango',
  zoneStyle: 'cluster',
  zoneCount: 3,
  texture: 7
 },
 {
  id: 135,
  series: 'japanese',
  name: '明太子手卷',
  bagTitle: '明太子手卷',
  bagSubtitle: 'MENTAIKO MAKI',
  bagStamp: '爆珠',
  tag: '爆珠',
  prompt: '脆海苔裹着会噼啪爆开的明太子',
  tip: '双指连按鱼籽粒，听脆海苔碎声',
  fill: 'eb643b',
  mode: 'ikura',
  hit: 'pop',
  rub: 'crisp',
  delay: 112, radius: 22, memory: .18, flex: .44, flow: .80,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#ffb896', '#eb6238', '#9c2d11', '#1b2e20'],
  innerColors: ['#ffe3cc', '#ff7b4d', '#b83214'],
  decor: 'maki',
  zoneStyle: 'pearls',
  zoneCount: 14,
  texture: 16
 },
 {
  id: 136,
  series: 'japanese',
  name: '草莓厚切三明治',
  bagTitle: '草莓三明治',
  bagSubtitle: 'FRUIT SANDO',
  bagStamp: '奶糯',
  tag: '奶糯',
  prompt: '云朵生吐司切面嵌着鲜嫩大草莓',
  tip: '轻轻压扁吐司边，挤出冰镇奶油',
  fill: 'f7d6df',
  mode: 'milk',
  hit: 'foam',
  rub: 'cream',
  delay: 150, radius: 62, memory: .48, flex: 1.02, flow: .34,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#fffef9', '#f7ebe1', '#d9a773', '#e6334c'],
  innerColors: ['#fffdf7', '#ffd1da', '#cc273f'],
  decor: 'sando',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 9
 },
 {
  id: 137,
  series: 'japanese',
  name: '炙烤三文鱼握',
  bagTitle: '炙烤三文鱼',
  bagSubtitle: 'ABURI SALMON',
  bagStamp: '脆皮',
  tag: '爆浆',
  prompt: '火枪炙出焦边油脂配咸香美乃滋',
  tip: '抹开微焦鱼片，揉匀明太子酱',
  fill: 'f28452',
  mode: 'cornrib',
  hit: 'wax',
  rub: 'slime',
  delay: 160, radius: 48, memory: .40, flex: .68, flow: .72,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#ffd1b5', '#f2824e', '#8c3312', '#fff0c4'],
  innerColors: ['#fff7eb', '#ff9e6b', '#bf4d21'],
  decor: 'mentaiko-roll',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 13
 },
 {
  id: 138,
  series: 'japanese',
  name: '梅子三角饭团',
  bagTitle: '梅子饭团',
  bagSubtitle: 'UME ONIGIRI',
  bagStamp: '纯脆',
  tag: '脆皮',
  prompt: '喀嚓包着脆海苔的饱满酸梅饭团',
  tip: '捏碎墨绿海苔，露出中间酸梅肉',
  fill: 'e6e1d3',
  mode: 'rice',
  hit: 'crisp',
  rub: 'mochi',
  delay: 168, radius: 48, memory: .56, flex: .78, flow: .32,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#ffffff', '#e8e2d5', '#b5ac9a', '#1d3021'],
  innerColors: ['#fffdf8', '#e35c6b', '#9c2032'],
  decor: 'onigiri',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 18
 },
 {
  id: 139,
  series: 'japanese',
  name: '黑蜜蕨饼碗',
  bagTitle: '黑蜜蕨饼',
  bagSubtitle: 'WARABI MOCHI',
  bagStamp: '拉丝',
  tag: '奶糯',
  prompt: '颤巍巍凉蕨饼浸在浓稠黑糖蜜里',
  tip: '拨动每一块蕨饼，挂满晶亮黑蜜',
  fill: '87542a',
  mode: 'jelly',
  hit: 'jelly',
  rub: 'syrup',
  delay: 142, radius: 52, memory: .26, flex: 1.14, flow: .64,
  noPouch: false, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#e8c382', '#945d2a', '#3d1f0a', '#210e03'],
  innerColors: ['#f2d79e', '#a86e34', '#381a08'],
  decor: 'warabi',
  zoneStyle: 'cluster',
  zoneCount: 6,
  texture: 14
 },
 {
  id: 140,
  series: 'japanese',
  name: '芝士烤年糕',
  bagTitle: '芝士烤年糕',
  bagSubtitle: 'CHEESE MOCHI',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '烤出金黄鼓包的脆皮年糕藏芝士',
  tip: '双指扯开微焦脆壳，拉长奶香丝',
  fill: 'f2bd52',
  mode: 'taro',
  hit: 'crust',
  rub: 'syrup',
  delay: 162, radius: 52, memory: .56, flex: .92, flow: .60,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#fff7d9', '#f2bd52', '#8f4d13', '#ffd966'],
  innerColors: ['#fffbe8', '#ffd96b', '#bf7a1f'],
  decor: 'cheese-mochi',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 15
 },
 {
  id: 141,
  series: 'japanese',
  name: '栗子蒙布朗塔',
  bagTitle: '栗子蒙布朗',
  bagSubtitle: 'MONT BLANC',
  bagStamp: '纯脆',
  tag: '奶糯',
  prompt: '细密栗子泥瀑布覆着酥脆蛋白霜',
  tip: '顺着栗蓉细丝揉开，压碎塔心脆',
  fill: '9e6b3f',
  mode: 'spiral',
  hit: 'crumb',
  rub: 'cream',
  delay: 166, radius: 46, memory: .36, flex: .58, flow: .24,
  noPouch: true, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#e6c093', '#9e6a3c', '#4d2e15', '#fff8ed'],
  innerColors: ['#fff4e3', '#c48f5c', '#5e3819'],
  decor: 'montblanc',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 20
 },
 {
  id: 142,
  series: 'japanese',
  name: '抹茶千层可丽',
  bagTitle: '抹茶千层',
  bagSubtitle: 'MATCHA CREPE',
  bagStamp: '纯脆',
  tag: '奶糯',
  prompt: '二十层煎皮夹着厚厚的抹茶生乳',
  tip: '逐层斜切按压，把抹茶奶油抹匀',
  fill: '689444',
  mode: 'bar',
  hit: 'flake',
  rub: 'cream',
  delay: 156, radius: 46, memory: .40, flex: .64, flow: .42,
  noPouch: true, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#c8e39a', '#689643', '#2e4d18', '#fffbf0'],
  innerColors: ['#e7f2cf', '#83b559', '#385e1d'],
  decor: 'matcha-crepe',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 17
 },
 {
  id: 143,
  series: 'japanese',
  name: '章鱼香肠便当',
  bagTitle: '香肠便当',
  bagSubtitle: 'OCTO BENTO',
  bagStamp: '脆皮',
  tag: '脆皮',
  prompt: '焦香开腿章鱼小香肠躺满便当盒',
  tip: '逐只按压脆皮小香肠，爆出肉汁',
  fill: 'd9483b',
  mode: 'chicken',
  hit: 'crisp',
  rub: 'squish',
  delay: 164, radius: 50, memory: .36, flex: .58, flow: .68,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#ff9c8a', '#d94838', '#7d1c12', '#f7f1e3'],
  innerColors: ['#ffccb8', '#e66353', '#9e281d'],
  decor: 'octo-bento',
  zoneStyle: 'cluster',
  zoneCount: 5,
  texture: 14
 },
 {
  id: 144,
  series: 'japanese',
  name: '黑糖黄豆麻薯',
  bagTitle: '黄豆麻薯',
  bagSubtitle: 'KINAKO MOCHI',
  bagStamp: '奶糯',
  tag: '拉丝',
  prompt: '炒香熟黄豆粉裹住拉丝黑糖麻薯',
  tip: '把软糯团子拉长，拌匀黑糖浆',
  fill: 'c7914a',
  mode: 'cake',
  hit: 'mochi',
  rub: 'syrup',
  delay: 174, radius: 56, memory: .68, flex: .98, flow: .36,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'sushiRoll',
  colors: ['#f5d99d', '#c78f46', '#693f14', '#381a08'],
  innerColors: ['#ffeac2', '#b07630', '#3d1c0a'],
  decor: 'warabi',
  zoneStyle: 'cluster',
  zoneCount: 6,
  texture: 16
 },

 // ==================== icecream · 雪糕冰棒 (145..150) ====================
 {
  id: 145,
  series: 'icecream',
  name: '脆皮梦龙雪糕',
  bagTitle: '梦龙雪糕',
  bagSubtitle: 'CHOCO ALMOND BAR',
  bagStamp: '脆皮',
  tag: '脆皮',
  prompt: '厚实比利时黑巧壳嵌满酥杏仁粒',
  tip: '咔嚓捏碎脆巧外衣，抹开香草雪糕',
  fill: '4a2818',
  mode: 'bar',
  hit: 'wax',
  rub: 'cream',
  delay: 152, radius: 48, memory: .36, flex: .50, flow: .54,
  noPouch: true, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'popsicle',
  colors: ['#966242', '#4d2817', '#1f0e07', '#f0cf99'],
  innerColors: ['#fff9e6', '#fae8bd', '#522c18'],
  decor: 'magnum-almond',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 19
 },
 {
  id: 146,
  series: 'icecream',
  name: '草莓华夫甜筒',
  bagTitle: '草莓甜筒',
  bagSubtitle: 'BERRY WAFFLE CONE',
  bagStamp: '纯脆',
  tag: '脆皮',
  prompt: '双球草莓香草冰淇淋搭酥脆格筒',
  tip: '压碎焦香华夫脆筒，拌匀双球奶',
  fill: 'f27e99',
  mode: 'icing',
  hit: 'crisp',
  rub: 'cream',
  delay: 156, radius: 46, memory: .34, flex: .64, flow: .56,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'iceCreamCone',
  colors: ['#ffe3ea', '#f27c98', '#a83652', '#d99952'],
  innerColors: ['#fff6e8', '#ffa8be', '#d48f44'],
  decor: 'double-scoop',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 14
 },
 {
  id: 147,
  series: 'icecream',
  name: '宇治抹茶圣代',
  bagTitle: '抹茶圣代',
  bagSubtitle: 'MATCHA SUNDAE',
  bagStamp: '冰壳',
  tag: '爆浆',
  prompt: '浓抹茶软冰缠绕Q弹茶冻和黑蜜',
  tip: '揉匀丝滑抹茶冰，压爆杯底果冻',
  fill: '5e8c41',
  mode: 'curd',
  hit: 'jelly',
  rub: 'slime',
  delay: 154, radius: 50, memory: .46, flex: .84, flow: .80,
  noPouch: false, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'iceCreamCone',
  colors: ['#d4eba7', '#608f42', '#284516', '#fffaf0'],
  innerColors: ['#e7f5cc', '#7db054', '#33571c'],
  decor: 'sundae',
  zoneStyle: 'pearls',
  zoneCount: 12,
  texture: 11
 },
 {
  id: 148,
  series: 'icecream',
  name: '彩虹分层冰棒',
  bagTitle: '彩虹冰棒',
  bagSubtitle: 'RAINBOW POPSICLE',
  bagStamp: '冰壳',
  tag: '冰壳',
  prompt: '五色果汁晶冰叠出通透夏日彩虹',
  tip: '敲碎每一道彩色冰层，混成彩沙',
  fill: 'ff8a6b',
  mode: 'snow',
  hit: 'crystal',
  rub: 'juice',
  delay: 150, radius: 54, memory: .24, flex: .64, flow: 1.05,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'popsicle',
  colors: ['#ffe89e', '#ff708d', '#4cc4f0', '#7ee39b'],
  innerColors: ['#fff2b8', '#ff94a8', '#78d9ff'],
  decor: 'rainbow-bar',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 8
 },
 {
  id: 149,
  series: 'icecream',
  name: '奥利奥麦旋风',
  bagTitle: '奥利奥旋风',
  bagSubtitle: 'COOKIE MCFLURRY',
  bagStamp: '纯脆',
  tag: '爆浆',
  prompt: '香草软冰里搅满黑巧脆饼干碎',
  tip: '压碎每块奥利奥碎，拌进浓奶泥',
  fill: '5e5450',
  mode: 'curd',
  hit: 'crisp',
  rub: 'slime',
  delay: 158, radius: 50, memory: .44, flex: .78, flow: .74,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'iceCreamCone',
  colors: ['#fffdf8', '#c7beb8', '#26201f', '#3d3330'],
  innerColors: ['#fffef9', '#8a7e78', '#241d1c'],
  decor: 'mcflurry',
  zoneStyle: 'cluster',
  zoneCount: 6,
  texture: 18
 },
 {
  id: 150,
  series: 'icecream',
  name: '西瓜造型冰棍',
  bagTitle: '西瓜冰棍',
  bagSubtitle: 'MELON ICE BAR',
  bagStamp: '冰壳',
  tag: '冰壳',
  prompt: '冰沙红瓤嵌巧豆西瓜籽配翠绿皮',
  tip: '咔嚓咬碎冰凉西瓜冰，推开果汁',
  fill: 'eb4d55',
  mode: 'melon',
  hit: 'ice',
  rub: 'juice',
  delay: 152, radius: 48, memory: .26, flex: .62, flow: 1.08,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'popsicle',
  colors: ['#ffb3b8', '#eb4b53', '#3b9c50', '#2b1f1e'],
  innerColors: ['#ffd6d9', '#f5676e', '#a8222a'],
  decor: 'watermelon-bar',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 10
 }
]);

// Extra catalog 5: 雪糕冰棒 (icecream, 151..163) & 零食饼干 (snacks, 164..175) — 25 items
registerExtraItems([
  // --- 雪糕冰棒 (icecream, 151..163) ---
  {
    id: 151,
    series: 'icecream',
    name: '椰子灰脆甜筒',
    bagTitle: '椰子灰筒',
    bagSubtitle: 'COCONUT ASH',
    bagStamp: '脆皮',
    tag: '脆皮',
    prompt: '压扁炭黑椰香软冰',
    tip: '把竹炭奶霜揉进脆筒里',
    fill: '3b4046',
    mode: 'cornrib',
    hit: 'crisp',
    rub: 'cream',
    delay: 162,
    radius: 50,
    memory: .44,
    flex: .78,
    flow: .82,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: true,
    marble: false,
    sparkles: false,
    shape: 'iceCreamCone',
    colors: ['#697078', '#2a2e33', '#101215', '#d9a462'],
    innerColors: ['#f2f4f7', '#7b848e', '#262a30'],
    decor: 'coconut-ash',
    zoneStyle: 'center',
    zoneCount: 1,
    texture: 11
  },
  {
    id: 152,
    series: 'icecream',
    name: '蓝莓酸奶冰棒',
    bagTitle: '蓝莓冰棒',
    bagSubtitle: 'BERRY YOGURT',
    bagStamp: '爆浆',
    tag: '爆浆',
    prompt: '按开紫白酸奶波纹',
    tip: '把蓝莓果酱揉进奶冰里',
    fill: '9d6ad6',
    mode: 'berries',
    hit: 'jelly',
    rub: 'cream',
    delay: 168,
    radius: 49,
    memory: .41,
    flex: .72,
    flow: .94,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'popsicle',
    colors: ['#efe6ff', '#8f5ec9', '#43206e', '#ffeef5'],
    innerColors: ['#ffffff', '#b88cf0', '#5a2e8c'],
    decor: 'berry-yogurt',
    zoneStyle: 'center',
    zoneCount: 1,
    texture: 9
  },
  {
    id: 153,
    series: 'icecream',
    name: '焦糖海盐雪糕',
    bagTitle: '海盐雪糕',
    bagSubtitle: 'SALTED CARAMEL',
    bagStamp: '糖衣',
    tag: '糖衣',
    prompt: '敲碎焦糖脆壳，挤出奶芯',
    tip: '把咸焦糖酱和香草拌匀',
    fill: 'd9872b',
    mode: 'bar',
    hit: 'wax',
    rub: 'syrup',
    delay: 158,
    radius: 48,
    memory: .43,
    flex: .62,
    flow: .78,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'popsicle',
    colors: ['#ffdf9c', '#c97822', '#612d06', '#fff8eb'],
    innerColors: ['#fff9e6', '#f2bd6b', '#a85914'],
    decor: 'caramel-bar',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 10
  },
  {
    id: 154,
    series: 'icecream',
    name: '芒果脆皮雪糕棒',
    bagTitle: '芒果雪糕',
    bagSubtitle: 'MANGO COAT',
    bagStamp: '脆皮',
    tag: '脆皮',
    prompt: '按裂金黄脆皮，涌出芒汁',
    tip: '把芒果果泥推成丝滑冰沙',
    fill: 'ffb52e',
    mode: 'melon',
    hit: 'crisp',
    rub: 'juice',
    delay: 154,
    radius: 49,
    memory: .36,
    flex: .64,
    flow: 1.06,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'popsicle',
    colors: ['#fff08a', '#f5a818', '#994e06', '#ffe4b5'],
    innerColors: ['#fff8cc', '#ffc947', '#d97a0d'],
    decor: 'mango-coat',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 11
  },
  {
    id: 155,
    series: 'icecream',
    name: '蜜桃雪芭双球',
    bagTitle: '蜜桃双球',
    bagSubtitle: 'PEACH SORBET',
    bagStamp: '冰壳',
    tag: '冰壳',
    prompt: '按融冰镇双球，溅出桃汁',
    tip: '双指把两球雪芭揉在一起',
    fill: 'f790a2',
    mode: 'peach',
    hit: 'ice',
    rub: 'juice',
    delay: 164,
    radius: 52,
    memory: .48,
    flex: .82,
    flow: 1.08,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: true,
    shape: 'iceCreamCone',
    colors: ['#ffd9e0', '#f57e92', '#9e324a', '#e8a85c'],
    innerColors: ['#fff2f4', '#ffabbb', '#cf4f68'],
    decor: 'double-scoop',
    zoneStyle: 'cluster',
    zoneCount: 2,
    texture: 9
  },
  {
    id: 156,
    series: 'icecream',
    name: '朗姆葡萄软冰',
    bagTitle: '朗姆软冰',
    bagSubtitle: 'RUM RAISIN',
    bagStamp: '奶糯',
    tag: '奶糯',
    prompt: '顺着旋转峰顶慢慢揉化',
    tip: '把葡萄干揉进酒香奶霜',
    fill: 'f0d8ab',
    mode: 'curd',
    hit: 'foam',
    rub: 'slime',
    delay: 166,
    radius: 54,
    memory: .58,
    flex: .94,
    flow: .88,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'iceCreamCone',
    colors: ['#fff8e6', '#ebd0a2', '#9c6c34', '#6b283c'],
    innerColors: ['#fffdf5', '#f2dbb6', '#b8864b'],
    decor: 'soft-serve',
    zoneStyle: 'center',
    zoneCount: 1,
    texture: 8
  },
  {
    id: 157,
    series: 'icecream',
    name: '浓巧脆皮筒',
    bagTitle: '浓巧脆筒',
    bagSubtitle: 'DARK CHOCO',
    bagStamp: '脆皮',
    tag: '脆皮',
    prompt: '咬碎黑巧坚果脆壳',
    tip: '沿脆筒把生巧推成浓泥',
    fill: '5c311f',
    mode: 'bar',
    hit: 'snap',
    rub: 'cream',
    delay: 148,
    radius: 47,
    memory: .39,
    flex: .54,
    flow: .68,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: true,
    marble: false,
    sparkles: false,
    shape: 'iceCreamCone',
    colors: ['#9e6b4f', '#4f2818', '#1f0c06', '#f2cf8a'],
    innerColors: ['#d9a886', '#703824', '#30140a'],
    decor: 'choco-cone',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 14
  },
  {
    id: 158,
    series: 'icecream',
    name: '猫山王榴莲冰砖',
    bagTitle: '榴莲冰砖',
    bagSubtitle: 'DURIAN GELATO',
    bagStamp: '奶糯',
    tag: '奶糯',
    prompt: '按陷金黄冰砖，溢满果香',
    tip: '慢揉成拉丝绵密榴莲膏',
    fill: 'f5c738',
    mode: 'curd',
    hit: 'squish',
    rub: 'cream',
    delay: 174,
    radius: 53,
    memory: .63,
    flex: .91,
    flow: .74,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'popsicle',
    colors: ['#fff9bd', '#f5c738', '#ad720a', '#d48d1e'],
    innerColors: ['#fffce0', '#ffd95e', '#bd8112'],
    decor: 'durian-brick',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 9
  },
  {
    id: 159,
    series: 'icecream',
    name: '落樱软雪糕',
    bagTitle: '落樱雪糕',
    bagSubtitle: 'SAKURA SOFT',
    bagStamp: '奶糯',
    tag: '奶糯',
    prompt: '轻捏粉白云顶，揉出花香',
    tip: '把樱花瓣抹进奶霜里',
    fill: 'f7b2cb',
    mode: 'milk',
    hit: 'foam',
    rub: 'sparkle',
    delay: 144,
    radius: 62,
    memory: .61,
    flex: 1.02,
    flow: .56,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: true,
    shape: 'iceCreamCone',
    colors: ['#fff2f7', '#f7b2cb', '#b85b7c', '#fffbe6'],
    innerColors: ['#ffffff', '#ffd1e2', '#d97a9e'],
    decor: 'sakura-soft',
    zoneStyle: 'center',
    zoneCount: 1,
    texture: 7
  },
  {
    id: 160,
    series: 'icecream',
    name: '薄荷脆巧雪糕',
    bagTitle: '薄荷冰棒',
    bagSubtitle: 'MINT CHOCO',
    bagStamp: '冰壳',
    tag: '冰壳',
    prompt: '敲裂冰凉薄荷壳与巧豆',
    tip: '把碎巧揉进清凉冰泥里',
    fill: '4ec9a4',
    mode: 'mint',
    hit: 'ice',
    rub: 'slime',
    delay: 160,
    radius: 49,
    memory: .44,
    flex: .58,
    flow: .82,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'popsicle',
    colors: ['#d4fff1', '#4ec9a4', '#165e4c', '#3b1e12'],
    innerColors: ['#e8fff7', '#6be0ba', '#237860'],
    decor: 'mint-choco-bar',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 12
  },
  {
    id: 161,
    series: 'icecream',
    name: '炼乳牛奶冰沙',
    bagTitle: '牛奶冰沙',
    bagSubtitle: 'MILK SHAVED ICE',
    bagStamp: '冰壳',
    tag: '冰壳',
    prompt: '按碎绵绵雪花冰',
    tip: '把浓厚炼乳淋开揉匀',
    fill: 'eaf6ff',
    mode: 'melon',
    hit: 'ice',
    rub: 'milk',
    delay: 156,
    radius: 52,
    memory: .34,
    flex: .66,
    flow: 1.04,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: true,
    shape: 'iceCreamCone',
    colors: ['#ffffff', '#eaf6ff', '#a8c8e0', '#fff0c4'],
    innerColors: ['#ffffff', '#f2f9ff', '#c9e0f2'],
    decor: 'shaved-ice',
    zoneStyle: 'ice',
    zoneCount: 6,
    texture: 8
  },
  {
    id: 162,
    series: 'icecream',
    name: '海盐柠檬雪泥棒',
    bagTitle: '海盐柠檬',
    bagSubtitle: 'LEMON SLUSH',
    bagStamp: '碳酸',
    tag: '碳酸',
    prompt: '咔嚓震碎冰晶气泡层',
    tip: '听酸甜柠檬雪泥滋滋化开',
    fill: '7fd4eb',
    mode: 'ramune',
    hit: 'crystal',
    rub: 'fizz',
    delay: 146,
    radius: 50,
    memory: .27,
    flex: .68,
    flow: 1.18,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: true,
    shape: 'popsicle',
    colors: ['#fffdc2', '#7fd4eb', '#2a7899', '#f7df48'],
    innerColors: ['#ffffe6', '#b8f0ff', '#45a8cc'],
    decor: 'lemon-slush-bar',
    zoneStyle: 'ice',
    zoneCount: 6,
    texture: 10
  },
  {
    id: 163,
    series: 'icecream',
    name: '厚芋泥脆皮雪糕',
    bagTitle: '芋泥雪糕',
    bagSubtitle: 'TARO CRUNCH',
    bagStamp: '拉丝',
    tag: '拉丝',
    prompt: '咬开白巧香芋薄壳',
    tip: '双指把绵软芋泥拉长',
    fill: 'a36fd1',
    mode: 'taro',
    hit: 'wax',
    rub: 'syrup',
    delay: 164,
    radius: 52,
    memory: .59,
    flex: .92,
    flow: .54,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'popsicle',
    colors: ['#f2e4ff', '#a36fd1', '#512878', '#fff5fc'],
    innerColors: ['#f8f0ff', '#c294eb', '#6e3d9e'],
    decor: 'taro-bar',
    zoneStyle: 'center',
    zoneCount: 1,
    texture: 11
  },

  // --- 零食饼干 (snacks, 164..175) ---
  {
    id: 164,
    series: 'snacks',
    name: '夹心奥利奥',
    bagTitle: '奥利奥',
    bagSubtitle: 'CHOCO SANDWICH',
    bagStamp: '脆皮',
    tag: '脆皮',
    prompt: '扭开黑巧饼干，按爆奶霜',
    tip: '把香草夹心揉碎进饼屑',
    fill: '2e2623',
    mode: 'bar',
    hit: 'crisp',
    rub: 'cream',
    delay: 142,
    radius: 47,
    memory: .38,
    flex: .46,
    flow: .44,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: true,
    marble: false,
    sparkles: false,
    shape: 'snackBiscuit',
    colors: ['#695952', '#261f1c', '#0d0a09', '#fffef7'],
    innerColors: ['#ffffff', '#ede8e1', '#40342f'],
    decor: 'oreo',
    zoneStyle: 'center',
    zoneCount: 1,
    texture: 19
  },
  {
    id: 165,
    series: 'snacks',
    name: '焦糖格子华夫',
    bagTitle: '焦糖华夫',
    bagSubtitle: 'STROOPWAFEL',
    bagStamp: '拉丝',
    tag: '拉丝',
    prompt: '掰裂脆格，拉出肉桂糖丝',
    tip: '顺着格子揉匀琥珀焦糖',
    fill: 'd1832a',
    mode: 'potato',
    hit: 'crisp',
    rub: 'syrup',
    delay: 168,
    radius: 46,
    memory: .41,
    flex: .58,
    flow: .42,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'snackBiscuit',
    colors: ['#ffe09c', '#d1832a', '#70380a', '#9e4810'],
    innerColors: ['#fff2cc', '#e39638', '#85420e'],
    decor: 'waffle-caramel',
    zoneStyle: 'grid',
    zoneCount: 16,
    texture: 16
  },
  {
    id: 166,
    series: 'snacks',
    name: '宇治抹茶曲奇',
    bagTitle: '抹茶曲奇',
    bagSubtitle: 'MATCHA COOKIE',
    bagStamp: '纯脆',
    tag: '纯脆',
    prompt: '咔嚓捏酥挤花茶曲奇',
    tip: '搓出满手细腻黄油茶屑',
    fill: '6e9c3b',
    mode: 'lotus',
    hit: 'flake',
    rub: 'crumb',
    delay: 156,
    radius: 46,
    memory: .19,
    flex: .42,
    flow: .14,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'snackBiscuit',
    colors: ['#d0e899', '#6e9c3b', '#2e4d12', '#fff7e0'],
    innerColors: ['#e8f5c9', '#88b852', '#3d6319'],
    decor: 'matcha-cookie',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 18
  },
  {
    id: 167,
    series: 'snacks',
    name: '草莓百奇脆棒',
    bagTitle: '草莓脆棒',
    bagSubtitle: 'BERRY STICKS',
    bagStamp: '脆皮',
    tag: '脆皮',
    prompt: '折断一根根粉脆涂层棒',
    tip: '把草莓涂层和饼干揉碎',
    fill: 'eb6789',
    mode: 'cornrib',
    hit: 'wax',
    rub: 'crumb',
    delay: 146,
    radius: 44,
    memory: .22,
    flex: .45,
    flow: .22,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'snackBiscuit',
    colors: ['#ffccd9', '#eb6789', '#8f2543', '#e8b36b'],
    innerColors: ['#fff0f4', '#f79ab2', '#c77e3c'],
    decor: 'pocky-pack',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 13
  },
  {
    id: 168,
    series: 'snacks',
    name: '咸芝士威化砖',
    bagTitle: '芝士威化',
    bagSubtitle: 'CHEESE WAFER',
    bagStamp: '脆皮',
    tag: '脆皮',
    prompt: '压塌酥松多层芝士威化',
    tip: '把咸香奶酪夹心推匀',
    fill: 'e89d24',
    mode: 'taro',
    hit: 'crisp',
    rub: 'syrup',
    delay: 152,
    radius: 48,
    memory: .34,
    flex: .52,
    flow: .34,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'snackBiscuit',
    colors: ['#fff0a8', '#e89d24', '#8c4c0a', '#fffbe6'],
    innerColors: ['#fff8d6', '#f5b83d', '#ba6c14'],
    decor: 'cheese-wafer',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 17
  },
  {
    id: 169,
    series: 'snacks',
    name: '蜂蜜黄油薯片',
    bagTitle: '蜂蜜薯片',
    bagSubtitle: 'HONEY CHIPS',
    bagStamp: '纯脆',
    tag: '纯脆',
    prompt: '按碎金黄波浪厚薯片',
    tip: '听一阵清脆咔嚓连响',
    fill: 'e6a829',
    mode: 'cornrib',
    hit: 'crisp',
    rub: 'crumb',
    delay: 138,
    radius: 46,
    memory: .18,
    flex: .38,
    flow: .18,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'snackBiscuit',
    colors: ['#fff2a6', '#e6a829', '#915b0c', '#ffd659'],
    innerColors: ['#fffbe0', '#f5c758', '#ba7e1e'],
    decor: 'honey-chips',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 16
  },
  {
    id: 170,
    series: 'snacks',
    name: '彩虹糖豆脆袋',
    bagTitle: '彩虹糖豆',
    bagSubtitle: 'RAINBOW CANDY',
    bagStamp: '爆珠',
    tag: '爆珠',
    prompt: '一颗颗戳爆五彩脆糖衣',
    tip: '双指连按听清脆晶响',
    fill: '68d4ff',
    mode: 'boba',
    hit: 'crystal',
    rub: 'sparkle',
    delay: 118,
    radius: 30,
    memory: .14,
    flex: .44,
    flow: .56,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: true,
    shape: 'candyPack',
    colors: ['#ff94a8', '#68d4ff', '#7d52cc', '#ffe04d'],
    innerColors: ['#fff6a8', '#ff80bf', '#5ce6ff'],
    decor: 'rainbow-skittles',
    zoneStyle: 'pearls',
    zoneCount: 18,
    texture: 8
  },
  {
    id: 171,
    series: 'snacks',
    name: '奶油爆米花球',
    bagTitle: '爆米花球',
    bagSubtitle: 'POPCORN BALL',
    bagStamp: '纯脆',
    tag: '纯脆',
    prompt: '抓碎蓬松黄油爆米花',
    tip: '把焦香碎粒揉成一团',
    fill: 'f5cb5c',
    mode: 'cornrib',
    hit: 'foam',
    rub: 'crumb',
    delay: 146,
    radius: 49,
    memory: .26,
    flex: .68,
    flow: .16,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'candyPack',
    colors: ['#fffbe0', '#f5cb5c', '#a86e18', '#ffffff'],
    innerColors: ['#ffffff', '#ffeb9e', '#d6972e'],
    decor: 'popcorn-ball',
    zoneStyle: 'cluster',
    zoneCount: 7,
    texture: 15
  },
  {
    id: 172,
    series: 'snacks',
    name: '美式巧豆曲奇',
    bagTitle: '巧豆曲奇',
    bagSubtitle: 'CHOCO COOKIE',
    bagStamp: '脆皮',
    tag: '脆皮',
    prompt: '掰裂焦边曲奇，挤出融巧',
    tip: '把半融巧豆抹满整块面团',
    fill: 'c9883c',
    mode: 'bar',
    hit: 'crisp',
    rub: 'crumb',
    delay: 154,
    radius: 48,
    memory: .31,
    flex: .49,
    flow: .38,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'snackBiscuit',
    colors: ['#f5d293', '#c9883c', '#693910', '#381e12'],
    innerColors: ['#ffeac2', '#d99848', '#522914'],
    decor: 'choco-chip',
    zoneStyle: 'cluster',
    zoneCount: 6,
    texture: 19
  },
  {
    id: 173,
    series: 'snacks',
    name: '酥脆芝麻蛋卷',
    bagTitle: '芝麻蛋卷',
    bagSubtitle: 'EGG ROLL',
    bagStamp: '纯脆',
    tag: '纯脆',
    prompt: '轻按薄卷，听层层碎落',
    tip: '把烤芝麻揉进蛋香酥屑',
    fill: 'd69738',
    mode: 'lotus',
    hit: 'crisp',
    rub: 'crumb',
    delay: 140,
    radius: 46,
    memory: .16,
    flex: .36,
    flow: .12,
    noPouch: true,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'snackBiscuit',
    colors: ['#ffe8a6', '#d69738', '#7d4910', '#2b241d'],
    innerColors: ['#fff6d6', '#ebb052', '#9e5d19'],
    decor: 'egg-roll',
    zoneStyle: 'none',
    zoneCount: 0,
    texture: 20
  },
  {
    id: 174,
    series: 'snacks',
    name: '酱油海苔米果',
    bagTitle: '海苔米果',
    bagSubtitle: 'NORI SENBEI',
    bagStamp: '纯脆',
    tag: '纯脆',
    prompt: '咔哒掰裂厚脆酱油仙贝',
    tip: '把海苔碎拌进焦香米片',
    fill: '5e361c',
    mode: 'nuts',
    hit: 'snap',
    rub: 'crumb',
    delay: 162,
    radius: 45,
    memory: .11,
    flex: .31,
    flow: .08,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: true,
    marble: false,
    sparkles: false,
    shape: 'snackBiscuit',
    colors: ['#d4985e', '#7d451c', '#2e1608', '#1d3b24'],
    innerColors: ['#f7e8d0', '#c48a52', '#5c3114'],
    decor: 'nori-senbei',
    zoneStyle: 'cluster',
    zoneCount: 5,
    texture: 18
  },
  {
    id: 175,
    series: 'snacks',
    name: '咸蛋黄小饼干',
    bagTitle: '蛋黄饼干',
    bagSubtitle: 'YOLK CRACKER',
    bagStamp: '爆浆',
    tag: '爆浆',
    prompt: '按破脆饼，流心咸蛋黄涌出',
    tip: '把起沙蛋黄抹平每一格',
    fill: 'e89b26',
    mode: 'chicken',
    hit: 'crisp',
    rub: 'yolk',
    delay: 158,
    radius: 48,
    memory: .37,
    flex: .54,
    flow: .86,
    noPouch: false,
    unbaggable: false,
    dark: false,
    lightLabel: false,
    marble: false,
    sparkles: false,
    shape: 'snackBiscuit',
    colors: ['#ffe594', '#e89b26', '#8f4c0a', '#ff7513'],
    innerColors: ['#fff4bd', '#ffb838', '#cf6d0c'],
    decor: 'cheese-cracker',
    zoneStyle: 'grid',
    zoneCount: 9,
    texture: 17
  }
]);

// 24 extra squishies: snacks (零食饼干, 176..181) & treasure (奇幻宝石, 182..199).
registerExtraItems([
 // === snacks · 零食饼干 (176..181) ===
 {
  id: 176,
  series: 'snacks',
  name: '焦糖脆爆米花',
  bagTitle: '焦糖爆米花',
  bagSubtitle: 'CARAMEL POPCORN',
  bagStamp: '酥脆',
  tag: '脆皮',
  prompt: '攥住裹满焦糖的爆米花球',
  tip: '听脆糖衣裂开揉碎奶油芯',
  fill: 'e0922b',
  mode: 'palm',
  hit: 'crisp',
  rub: 'syrup',
  delay: 152, radius: 50, memory: .28, flex: .52, flow: .48,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'candyPack',
  colors: ['#fff2c9', '#eda53e', '#9c5212', '#5e2b07'],
  innerColors: ['#fff8db', '#f5b84d', '#a85a14'],
  decor: 'caramel-popcorn',
  zoneStyle: 'cluster',
  zoneCount: 7,
  texture: 18
 },
 {
  id: 177,
  series: 'snacks',
  name: '杏仁瓦片酥',
  bagTitle: '杏仁瓦片',
  bagSubtitle: 'ALMOND TUILE',
  bagStamp: '纯脆',
  tag: '纯脆',
  prompt: '沿着薄脆杏仁片轻轻掰碎',
  tip: '坚果碎屑混进黄油香气里',
  fill: 'ebb86a',
  mode: 'nuts',
  hit: 'nut',
  rub: 'crumb',
  delay: 148, radius: 46, memory: .18, flex: .42, flow: .12,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'snackBiscuit',
  colors: ['#fff6d6', '#e0a24f', '#9c5f1f', '#f5e2ba'],
  innerColors: ['#fffae3', '#efc073', '#a66b28'],
  decor: 'almond-tuile',
  zoneStyle: 'cluster',
  zoneCount: 6,
  texture: 16
 },
 {
  id: 178,
  series: 'snacks',
  name: '夹心烤棉花糖',
  bagTitle: '烤棉花糖',
  bagSubtitle: 'TOASTED MALLOW',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '捏住微焦外壳拉出棉花糖丝',
  tip: '把软绵奶芯拉得越长越好',
  fill: 'fff3e6',
  mode: 'dumplings',
  hit: 'foam',
  rub: 'stretch',
  delay: 144, radius: 56, memory: .62, flex: 1.14, flow: .24,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'candyPack',
  colors: ['#ffffff', '#f5ddc4', '#c9884c', '#6e3d1c'],
  innerColors: ['#fffdfa', '#ffe8d4', '#d49a68'],
  decor: 'marshmallow',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 10
 },
 {
  id: 179,
  series: 'snacks',
  name: '爆汁软糖小熊',
  bagTitle: '软糖小熊',
  bagSubtitle: 'GUMMY BEARS',
  bagStamp: '爆珠',
  tag: '爆珠',
  prompt: '一只只捏开Q弹彩色小熊',
  tip: '果味软糖拌开像彩泥果冻',
  fill: 'ff7a96',
  mode: 'jelly',
  hit: 'jelly',
  rub: 'slime',
  delay: 138, radius: 50, memory: .36, flex: 1.18, flow: .58,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'candyPack',
  colors: ['#ffe8ad', '#ff6e88', '#68d98f', '#ffb347'],
  innerColors: ['#fff2cc', '#ff8aa3', '#7de6a3'],
  decor: 'gummy-bear-bag',
  zoneStyle: 'cluster',
  zoneCount: 6,
  texture: 7
 },
 {
  id: 180,
  series: 'snacks',
  name: '琥珀话梅棒棒糖',
  bagTitle: '话梅棒糖',
  bagSubtitle: 'PLUM LOLLIPOP',
  bagStamp: '糖衣',
  tag: '糖衣',
  prompt: '敲碎透亮琥珀糖，露出话梅',
  tip: '酸甜梅汁顺着裂纹渗出来',
  fill: 'd96f24',
  mode: 'tanghulu',
  hit: 'crystal',
  rub: 'syrup',
  delay: 158, radius: 46, memory: .28, flex: .48, flow: .86,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'candyPack',
  colors: ['#ffedb0', '#e3872d', '#8c3d0c', '#4f2410'],
  innerColors: ['#fff4c7', '#eba044', '#8f3912'],
  decor: 'plum-lollipop',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 6
 },
 {
  id: 181,
  series: 'snacks',
  name: '焦糖葡式蛋挞',
  bagTitle: '葡式蛋挞',
  bagSubtitle: 'EGG TART',
  bagStamp: '酥脆',
  tag: '爆浆',
  prompt: '压裂千层酥边，挤出焦斑蛋奶',
  tip: '嫩滑挞心和酥皮屑揉成泥',
  fill: 'ffd059',
  mode: 'fried',
  hit: 'crisp',
  rub: 'cream',
  delay: 156, radius: 52, memory: .44, flex: .82, flow: .94,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'snackBiscuit',
  colors: ['#fff2ba', '#f0a63a', '#a65a17', '#42200a'],
  innerColors: ['#fff7cf', '#ffcf5c', '#ba6f1c'],
  decor: 'eggtart',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 15
 },

 // === treasure · 奇幻宝石 (182..199, 8 dark bioluminescent stars) ===
 {
  id: 182,
  series: 'treasure',
  name: '极光海洋球',
  bagTitle: '极光海球',
  bagSubtitle: 'AURORA GLOBE',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '轻旋透明海洋球，搅动极光',
  tip: '青蓝微光在夜色中缓缓流淌',
  fill: '5cf2e8',
  mode: 'jelly',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 146, radius: 56, memory: .34, flex: 1.06, flow: 1.04,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#e0fffc', '#45d9cf', '#154270', '#a682ff'],
  innerColors: ['#edffff', '#66f2ea', '#28408a'],
  decor: 'aurora-globe',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 6
 },
 {
  id: 183,
  series: 'treasure',
  name: '银河星轨蛋',
  bagTitle: '星轨蛋',
  bagSubtitle: 'STAR ORBIT EGG',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '咔嚓敲裂描金星轨蜡壳',
  tip: '流光银河内芯从裂缝涌出',
  fill: '8b7cff',
  mode: 'egg',
  hit: 'wax',
  rub: 'sparkle',
  delay: 162, radius: 52, memory: .3, flex: .54, flow: 1.0,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#f0e6ff', '#5c4bc4', '#1d144a', '#ffd966'],
  innerColors: ['#e0faff', '#8e7aff', '#2a1c66'],
  decor: 'star-egg',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 7
 },
 {
  id: 184,
  series: 'treasure',
  name: '粉钻水晶心',
  bagTitle: '粉钻晶心',
  bagSubtitle: 'PINK DIAMOND',
  bagStamp: '糖衣',
  tag: '糖衣',
  prompt: '按裂钻石切面，迸出玫红光',
  tip: '碎钻糖渣拌出玫瑰星泥',
  fill: 'ff7ab3',
  mode: 'melon',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 152, radius: 48, memory: .26, flex: .48, flow: .82,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#fff2f8', '#ff87bc', '#b8326e', '#ffffff'],
  innerColors: ['#fff5fa', '#ff9ec8', '#c93c7a'],
  decor: 'pink-diamond',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 7
 },
 {
  id: 185,
  series: 'treasure',
  name: '翡翠琉璃佩',
  bagTitle: '翡翠琉璃',
  bagSubtitle: 'JADE PENDANT',
  bagStamp: '冰壳',
  tag: '冰壳',
  prompt: '轻按温润玉佩，推开翡翠冻',
  tip: '冰润青绿琉璃越揉越透亮',
  fill: '48bd8a',
  mode: 'scallop',
  hit: 'pearl',
  rub: 'slime',
  delay: 164, radius: 48, memory: .36, flex: .64, flow: .84,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'treasureGem',
  colors: ['#e6fff2', '#52c493', '#1c6e4d', '#f2cf78'],
  innerColors: ['#f0fff7', '#6bd9aa', '#227a56'],
  decor: 'jade-pendant',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 7
 },
 {
  id: 186,
  series: 'treasure',
  name: '蓝宝石棱柱',
  bagTitle: '蓝宝棱柱',
  bagSubtitle: 'SAPPHIRE PRISM',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '击碎夜色中的深蓝宝石棱面',
  tip: '星辉折射出清冽宝蓝流光',
  fill: '5294ff',
  mode: 'snow',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 158, radius: 50, memory: .24, flex: .52, flow: .88,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#dceeff', '#3a78f2', '#10246b', '#8cf0ff'],
  innerColors: ['#e3f4ff', '#62a4ff', '#1b3585'],
  decor: 'sapphire-prism',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 7
 },
 {
  id: 187,
  series: 'treasure',
  name: '月光独角兽角',
  bagTitle: '独角兽角',
  bagSubtitle: 'UNICORN HORN',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '顺着螺旋棱纹捏碎月光角',
  tip: '幻彩星粉化进莹白流光里',
  fill: 'c9a6ff',
  mode: 'camera',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 154, radius: 48, memory: .28, flex: .58, flow: .72,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#ffffff', '#c7a4ff', '#4b3b8c', '#85f7ff'],
  innerColors: ['#fff5ff', '#8ff7ff', '#9c6ef0'],
  decor: 'unicorn-horn',
  zoneStyle: 'cluster',
  zoneCount: 5,
  texture: 6
 },
 {
  id: 188,
  series: 'treasure',
  name: '琥珀星尘砖',
  bagTitle: '琥珀星砖',
  bagSubtitle: 'AMBER STAR BRICK',
  bagStamp: '脆皮',
  tag: '脆皮',
  prompt: '压裂金透琥珀蜡砖看星尘',
  tip: '金粉随浓稠蜜蜡缓缓拉丝',
  fill: 'e89b24',
  mode: 'honey',
  hit: 'wax',
  rub: 'syrup',
  delay: 162, radius: 48, memory: .38, flex: .54, flow: .92,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#fff2b8', '#e69822', '#8f4708', '#ffe47a'],
  innerColors: ['#fff7cc', '#f7b73b', '#9e520c'],
  decor: 'amber-brick',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 189,
  series: 'treasure',
  name: '彩虹泡泡弹珠瓶',
  bagTitle: '彩虹弹珠',
  bagSubtitle: 'RAINBOW MARBLE',
  bagStamp: '碳酸',
  tag: '碳酸',
  prompt: '按压七彩弹珠，激起满袋气泡',
  tip: '听弹珠叮咚滚过璀璨气泡',
  fill: '78e6ff',
  mode: 'ramune',
  hit: 'ice',
  rub: 'sparkle',
  delay: 146, radius: 56, memory: .26, flex: .8, flow: 1.24,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: true, sparkles: true,
  shape: 'treasureGem',
  colors: ['#ffffff', '#94ebff', '#c99eff', '#ff9ad6'],
  innerColors: ['#fff7ff', '#7ceeff', '#ff9ce4'],
  decor: 'rainbow-bottle',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 6
 },
 {
  id: 190,
  series: 'treasure',
  name: '火焰蛋白石',
  bagTitle: '火蛋白石',
  bagSubtitle: 'FIRE OPAL',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '敲裂赤红火彩蛋白石切面',
  tip: '熔金橘光像星火一样流动',
  fill: 'ff682b',
  mode: 'crab',
  hit: 'crystal',
  rub: 'syrup',
  delay: 164, radius: 50, memory: .36, flex: .58, flow: .94,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#ffe89e', '#ff5b24', '#6b1414', '#ffe052'],
  innerColors: ['#fff2b8', '#ff7b29', '#8c1b18'],
  decor: 'fire-opal',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 191,
  series: 'treasure',
  name: '冰霜雪晶球',
  bagTitle: '冰霜晶球',
  bagSubtitle: 'FROST CRYSTAL',
  bagStamp: '冰壳',
  tag: '冰壳',
  prompt: '咔嚓捏破冰晶雪花外壳',
  tip: '清冷碎冰拌出薄荷微光雾',
  fill: '9ee8ff',
  mode: 'melon',
  hit: 'ice',
  rub: 'sparkle',
  delay: 152, radius: 50, memory: .26, flex: .62, flow: .92,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#ffffff', '#aeeaff', '#4c9ec4', '#d9f8ff'],
  innerColors: ['#f5feff', '#9be6ff', '#4b98bd'],
  decor: 'frost-crystal',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 7
 },
 {
  id: 192,
  series: 'treasure',
  name: '樱花水晶柱',
  bagTitle: '樱花晶柱',
  bagSubtitle: 'SAKURA PILLAR',
  bagStamp: '糖衣',
  tag: '糖衣',
  prompt: '从晶尖压碎粉透樱花棱柱',
  tip: '花露汁液裹着细碎粉晶粉',
  fill: 'ffa8c8',
  mode: 'melon',
  hit: 'crystal',
  rub: 'juice',
  delay: 154, radius: 48, memory: .26, flex: .54, flow: .86,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#fff7fa', '#ffa8c9', '#c25782', '#ffffff'],
  innerColors: ['#fff5f8', '#ffb8d4', '#cc5c89'],
  decor: 'sakura-pillar',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 7
 },
 {
  id: 193,
  series: 'treasure',
  name: '秘境蘑菇灯',
  bagTitle: '蘑菇灯',
  bagSubtitle: 'GLOW MUSHROOM',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '轻弹发光伞盖，唤醒荧光孢子',
  tip: '软Q荧光果冻荡出青紫光波',
  fill: '78f7d9',
  mode: 'jelly',
  hit: 'jelly',
  rub: 'sparkle',
  delay: 138, radius: 56, memory: .24, flex: 1.24, flow: .42,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#e8fff8', '#52e0c8', '#422c7a', '#ff9ae0'],
  innerColors: ['#edfffa', '#78f7dc', '#6b47ad'],
  decor: 'glow-mushroom',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 6
 },
 {
  id: 194,
  series: 'treasure',
  name: '星海贝壳盒',
  bagTitle: '星海贝盒',
  bagSubtitle: 'STAR SHELL BOX',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '拨开流光贝盖，揉亮夜明珠',
  tip: '珍珠光泽在靛海里轻轻铺开',
  fill: '92d8ff',
  mode: 'scallop',
  hit: 'pearl',
  rub: 'sparkle',
  delay: 162, radius: 48, memory: .3, flex: .52, flow: .86,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#f2fbff', '#62a4de', '#1e2c5c', '#ffe8a3'],
  innerColors: ['#fffef5', '#9ee2ff', '#3c4e94'],
  decor: 'star-shell-box',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 7
 },
 {
  id: 195,
  series: 'treasure',
  name: '蜂蜜琉璃珠',
  bagTitle: '蜂蜜琉璃',
  bagSubtitle: 'HONEY GLASS',
  bagStamp: '爆浆',
  tag: '爆浆',
  prompt: '按破暖金琉璃珠，挤出桂花蜜',
  tip: '细密蜜蜡碎拌成丝滑蜜泥',
  fill: 'f5b025',
  mode: 'honey',
  hit: 'wax',
  rub: 'syrup',
  delay: 160, radius: 48, memory: .38, flex: .62, flow: 1.04,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#fff6bf', '#f5b22c', '#a35b0a', '#ffffff'],
  innerColors: ['#fff9d4', '#ffc942', '#bd6b0f'],
  decor: 'honey-glass',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 6
 },
 {
  id: 196,
  series: 'treasure',
  name: '紫罗兰星云块',
  bagTitle: '星云晶块',
  bagSubtitle: 'VIOLET NEBULA',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '捏开深紫晶块，释放霓虹星云',
  tip: '粉紫碎晶在流光胶里浮沉',
  fill: 'b375ff',
  mode: 'snow',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 158, radius: 50, memory: .26, flex: .56, flow: .9,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#f5e3ff', '#8d4ce0', '#24114d', '#ff85d8'],
  innerColors: ['#fae8ff', '#b275ff', '#3b1c78'],
  decor: 'violet-nebula',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 7
 },
 {
  id: 197,
  series: 'treasure',
  name: '金箔脆糖砖',
  bagTitle: '金箔糖砖',
  bagSubtitle: 'GOLD FOIL BRICK',
  bagStamp: '纯脆',
  tag: '纯脆',
  prompt: '压碎镶着金箔的焦糖脆砖',
  tip: '金光碎片融进琥珀流心里',
  fill: 'f2c144',
  mode: 'bar',
  hit: 'crisp',
  rub: 'sparkle',
  delay: 152, radius: 48, memory: .32, flex: .48, flow: .52,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#fff9d6', '#eab638', '#996512', '#ffe97d'],
  innerColors: ['#fffbe0', '#f7cd52', '#a86e16'],
  decor: 'gold-foil-brick',
  zoneStyle: 'cluster',
  zoneCount: 5,
  texture: 10
 },
 {
  id: 198,
  series: 'treasure',
  name: '极地冰川块',
  bagTitle: '极地冰川',
  bagSubtitle: 'GLACIER BLOCK',
  bagStamp: '冰壳',
  tag: '冰壳',
  prompt: '敲裂冰蓝方砖，揉开清透冰浆',
  tip: '极寒冰渣渐渐化作滑溜冰泥',
  fill: '78dcf5',
  mode: 'melon',
  hit: 'ice',
  rub: 'slime',
  delay: 154, radius: 50, memory: .32, flex: .66, flow: .98,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#f5feff', '#8be0f7', '#2f82ab', '#ffffff'],
  innerColors: ['#f0fdff', '#82e2fa', '#2d7aa1'],
  decor: 'glacier-block',
  zoneStyle: 'ice',
  zoneCount: 6,
  texture: 7
 },
 {
  id: 199,
  series: 'treasure',
  name: '梦幻糖果云',
  bagTitle: '梦幻糖云',
  bagSubtitle: 'CANDY CLOUD',
  bagStamp: '奶糯',
  tag: '奶糯',
  prompt: '双手揉进蓬松粉蓝棉花糖云',
  tip: '云朵化作丝滑幻彩彩虹泥',
  fill: 'f7b5ff',
  mode: 'jelly',
  hit: 'foam',
  rub: 'slime',
  delay: 140, radius: 58, memory: .56, flex: 1.18, flow: .48,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'treasureGem',
  colors: ['#ffffff', '#ffd4f0', '#a8deff', '#fff0a8'],
  innerColors: ['#fffaff', '#ffbde8', '#a3dcff'],
  decor: 'candy-cloud',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 6
 }
]);

// 25 extra squishies: dimsum (广式茶点, 200..219) & hotpot part 1 (火锅串串, 220..224).
registerExtraItems([
 // === dimsum · 广式茶点 (200..219) ===
 {
  id: 200,
  series: 'dimsum',
  name: '晶莹虾饺皇',
  bagTitle: '晶莹虾饺皇',
  bagSubtitle: 'HAR GOW',
  bagStamp: '爆汁',
  tag: '爆汁',
  prompt: '轻捏半透澄面褶子，挤出鲜虾汁',
  tip: '弹润水晶皮裹着整只Q弹粉虾',
  fill: 'ff9e9e',
  mode: 'dumplings',
  hit: 'mochi',
  rub: 'juice',
  delay: 148, radius: 52, memory: .44, flex: .92, flow: .62,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#fffef9', '#f5ece0', '#d9c8b4', '#f28c88'],
  innerColors: ['#ffe6e6', '#ff9e9e', '#d65c5c'],
  decor: 'hargow',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 201,
  series: 'dimsum',
  name: '爆浆流沙包',
  bagTitle: '爆浆流沙包',
  bagSubtitle: 'CUSTARD BAO',
  bagStamp: '爆浆',
  tag: '爆浆',
  prompt: '按压松软奶白蒸包，挤出咸蛋黄流沙',
  tip: '滚烫金黄流沙顺着面皮缓缓涌开',
  fill: 'f7b52b',
  mode: 'egg',
  hit: 'foam',
  rub: 'yolk',
  delay: 158, radius: 54, memory: .42, flex: .88, flow: .94,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#fffef8', '#f5e8cf', '#d4b88c', '#e68c0f'],
  innerColors: ['#fff4ba', '#ffbf2b', '#c96f08'],
  decor: 'liusha-bao',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 10
 },
 {
  id: 202,
  series: 'dimsum',
  name: '千层叉烧酥',
  bagTitle: '千层叉烧酥',
  bagSubtitle: 'CHAR SIU PUFF',
  bagStamp: '酥皮',
  tag: '酥皮',
  prompt: '捏裂层层金黄酥皮，揉开蜜汁叉烧',
  tip: '听脆酥簌簌掉渣，甜香酱汁渗出',
  fill: 'c44f2d',
  mode: 'lotus',
  hit: 'flake',
  rub: 'crumb',
  delay: 162, radius: 48, memory: .22, flex: .48, flow: .34,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#ffecc2', '#e0983b', '#944a14', '#b8381d'],
  innerColors: ['#f79977', '#c44f2d', '#73210e'],
  decor: 'char-siu-puff',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 18
 },
 {
  id: 203,
  series: 'dimsum',
  name: '豉汁凤爪盅',
  bagTitle: '豉汁凤爪',
  bagSubtitle: 'STEAMED CLAWS',
  bagStamp: '软糯',
  tag: '软糯',
  prompt: '揉按虎皮豉汁凤爪，挤出浓郁酱胶',
  tip: '酱香胶质绵软回弹，越揉越油亮',
  fill: 'a84323',
  mode: 'cornrib',
  hit: 'jelly',
  rub: 'syrup',
  delay: 160, radius: 48, memory: .46, flex: .78, flow: .68,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#f2a46b', '#b84f2a', '#69220e', '#382218'],
  innerColors: ['#e07a52', '#a84323', '#5c1b0b'],
  decor: 'dimsum-pastry',
  zoneStyle: 'cluster',
  zoneCount: 4,
  texture: 12
 },
 {
  id: 204,
  series: 'dimsum',
  name: '榴莲天鹅酥',
  bagTitle: '榴莲天鹅酥',
  bagSubtitle: 'SWAN PASTRY',
  bagStamp: '酥脆',
  tag: '酥脆',
  prompt: '轻捏千层羽翼脆皮，挤出猫山王果泥',
  tip: '细密起酥层层剥落，露金黄榴莲馅',
  fill: 'f5c842',
  mode: 'palm',
  hit: 'flake',
  rub: 'cream',
  delay: 158, radius: 49, memory: .26, flex: .56, flow: .54,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#fff2cc', '#e8b45c', '#a86920', '#5e3510'],
  innerColors: ['#fff5bd', '#f5c842', '#bd8814'],
  decor: 'swan-puff',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 16
 },
 {
  id: 205,
  series: 'dimsum',
  name: '蟹籽干蒸烧卖',
  bagTitle: '干蒸烧卖',
  bagSubtitle: 'SIU MAI',
  bagStamp: '爆珠',
  tag: '爆珠',
  prompt: '逐颗按爆橙红蟹籽，揉紧弹嫩肉芯',
  tip: '薄黄云吞皮托住饱满鲜虾肉丸',
  fill: 'f27d29',
  mode: 'ikura',
  hit: 'pop',
  rub: 'squish',
  delay: 136, radius: 44, memory: .36, flex: .72, flow: .62,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#fff0a8', '#f0bd3e', '#b57b16', '#f26222'],
  innerColors: ['#ffd4a8', '#f28c5c', '#b5451e'],
  decor: 'siu-mai',
  zoneStyle: 'cluster',
  zoneCount: 4,
  texture: 10
 },
 {
  id: 206,
  series: 'dimsum',
  name: '芒果班戟枕',
  bagTitle: '芒果班戟',
  bagSubtitle: 'MANGO CREPE',
  bagStamp: '奶霜',
  tag: '奶霜',
  prompt: '按扁软乎乎鹅黄班戟枕，看它鼓起',
  tip: '嫩薄蛋皮里藏满云朵奶油与芒果',
  fill: 'ffdf6b',
  mode: 'bun',
  hit: 'foam',
  rub: 'cream',
  delay: 152, radius: 58, memory: .48, flex: 1.06, flow: .38,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'layeredBrick',
  colors: ['#fff6bf', '#f7ca48', '#c98e1a', '#fffaf0'],
  innerColors: ['#fffbe6', '#ffd954', '#d98f16'],
  decor: 'custom-brick',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 7
 },
 {
  id: 207,
  series: 'dimsum',
  name: '鲜虾布拉肠',
  bagTitle: '鲜虾肠粉',
  bagSubtitle: 'RICE ROLL',
  bagStamp: '丝滑',
  tag: '丝滑',
  prompt: '轻推嫩滑白透肠粉卷，拌开甜酱油',
  tip: '米粉皮软糯贴手，能微微拉出韧劲',
  fill: 'e8c8b0',
  mode: 'milk',
  hit: 'mochi',
  rub: 'stretch',
  delay: 146, radius: 52, memory: .54, flex: .96, flow: .58,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#fffefe', '#f2e8dc', '#cfbfa8', '#6b3a16'],
  innerColors: ['#fff6eb', '#f5b8a4', '#c97b63'],
  decor: 'rice-roll',
  zoneStyle: 'cluster',
  zoneCount: 3,
  texture: 6
 },
 {
  id: 208,
  series: 'dimsum',
  name: '脆皮红米肠',
  bagTitle: '脆皮红米肠',
  bagSubtitle: 'RED RICE ROLL',
  bagStamp: '双感',
  tag: '双感',
  prompt: '揉开软糯红米外衣，捏爆内层金网脆',
  tip: '外滑内脆双重声音，拉丝虾滑超解压',
  fill: 'e85b6e',
  mode: 'chicken',
  hit: 'crisp',
  rub: 'stretch',
  delay: 158, radius: 50, memory: .44, flex: .82, flow: .56,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#f799a8', '#c93852', '#7a192c', '#f0c45c'],
  innerColors: ['#ffd4b8', '#f0a854', '#9e5c1b'],
  decor: 'rice-roll',
  zoneStyle: 'cluster',
  zoneCount: 3,
  texture: 11
 },
 {
  id: 209,
  series: 'dimsum',
  name: '爆浆核桃包',
  bagTitle: '爆浆核桃包',
  bagSubtitle: 'WALNUT BAO',
  bagStamp: '脆核',
  tag: '脆核',
  prompt: '捏开可可核桃纹酥壳，挤出醇厚奶心',
  tip: '核桃仁碎混入香甜卡仕达流心',
  fill: 'a87448',
  mode: 'egg',
  hit: 'nut',
  rub: 'cream',
  delay: 162, radius: 52, memory: .38, flex: .74, flow: .68,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'daifuku',
  colors: ['#d9a679', '#8f582c', '#4f2c12', '#e8ccb0'],
  innerColors: ['#ffe6c7', '#c48d5a', '#6b401e'],
  decor: 'powder-sugar',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 15
 },
 {
  id: 210,
  series: 'dimsum',
  name: '萝卜丝脆酥',
  bagTitle: '萝卜丝酥',
  bagSubtitle: 'TURNIP PUFF',
  bagStamp: '起酥',
  tag: '起酥',
  prompt: '按碎白芝麻螺旋酥壳，揉散鲜甜馅心',
  tip: '千层螺圈一碰就发出清脆咔嚓声',
  fill: 'f2dfc2',
  mode: 'spiral',
  hit: 'flake',
  rub: 'crumb',
  delay: 156, radius: 48, memory: .24, flex: .52, flow: .32,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#fff6db', '#e0b060', '#9c6621', '#fffbf0'],
  innerColors: ['#fffaf0', '#e8d5b0', '#a88c60'],
  decor: 'char-siu-puff',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 17
 },
 {
  id: 211,
  series: 'dimsum',
  name: '桂花马蹄糕',
  bagTitle: '桂花马蹄糕',
  bagSubtitle: 'OSMANTHUS CAKE',
  bagStamp: '晶冻',
  tag: '晶冻',
  prompt: '轻轻按压琥珀透亮糕砖，听回弹颤音',
  tip: '冰爽马蹄冻里漂着点点金桂花蜜',
  fill: 'e8a83c',
  mode: 'jelly',
  hit: 'jelly',
  rub: 'honey',
  delay: 138, radius: 56, memory: .22, flex: 1.18, flow: .46,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'layeredBrick',
  colors: ['#fff3ba', '#e3a63b', '#9c6210', '#ffd452'],
  innerColors: ['#fff7cf', '#edb54c', '#a86b14'],
  decor: 'tiramisu',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 6
 },
 {
  id: 212,
  series: 'dimsum',
  name: '椰汁红豆糕',
  bagTitle: '椰汁红豆糕',
  bagSubtitle: 'COCONUT BEAN',
  bagStamp: '奶糯',
  tag: '奶糯',
  prompt: '一颗颗推拢软糯椰奶红豆方块',
  tip: '奶白椰冻与蜜渍红豆揉成粉白花纹',
  fill: 'e8c8c8',
  mode: 'coconut',
  hit: 'milk',
  rub: 'cream',
  delay: 150, radius: 42, memory: .48, flex: .92, flow: .34,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'layeredBrick',
  colors: ['#ffffff', '#f2e8e4', '#cbb0ad', '#7d2838'],
  innerColors: ['#fff5f5', '#e3b2b8', '#7d2838'],
  decor: 'custom-brick',
  zoneStyle: 'grid',
  zoneCount: 9,
  texture: 8
 },
 {
  id: 213,
  series: 'dimsum',
  name: '蒜香蒸排骨',
  bagTitle: '蒜香排骨',
  bagSubtitle: 'GARLIC RIBS',
  bagStamp: '嫩肉',
  tag: '嫩肉',
  prompt: '捏按滚着金蒜豆豉的软嫩小排骨',
  tip: '油亮肉汁裹着米粉糯香越揉越润',
  fill: 'd9a87c',
  mode: 'cornrib',
  hit: 'bite',
  rub: 'squish',
  delay: 162, radius: 48, memory: .42, flex: .72, flow: .62,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#f7e3c6', '#c99260', '#7a4b26', '#d6452d'],
  innerColors: ['#ffedd6', '#d4a174', '#85532c'],
  decor: 'wonton-bowl',
  zoneStyle: 'cluster',
  zoneCount: 4,
  texture: 11
 },
 {
  id: 214,
  series: 'dimsum',
  name: '菠萝叉烧包',
  bagTitle: '菠萝叉烧包',
  bagSubtitle: 'PINEAPPLE BAO',
  bagStamp: '酥顶',
  tag: '酥顶',
  prompt: '按扁裂纹金黄菠萝酥顶，感受慢回弹',
  tip: '黄油酥皮碎屑落进蜜汁肉馅里',
  fill: 'e89d3c',
  mode: 'bun',
  hit: 'crust',
  rub: 'bread',
  delay: 170, radius: 58, memory: .44, flex: .92, flow: .24,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'daifuku',
  colors: ['#fff2ba', '#e3982b', '#8f5210', '#d4502b'],
  innerColors: ['#ffdfb8', '#d9703c', '#822c14'],
  decor: 'powder-sugar',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 16
 },
 {
  id: 215,
  series: 'dimsum',
  name: '荷叶糯米鸡',
  bagTitle: '荷叶糯米鸡',
  bagSubtitle: 'LOTUS RICE',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '拆开清香翡翠荷叶角，揉匀油润糯米',
  tip: '咸蛋黄与鸡肉酱汁被糯米黏丝裹住',
  fill: 'e8c884',
  mode: 'rice',
  hit: 'squish',
  rub: 'stretch',
  delay: 164, radius: 52, memory: .62, flex: .86, flow: .44,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#9ec27a', '#4d7a36', '#264219', '#f2cf7e'],
  innerColors: ['#fff4d4', '#e0b868', '#966b28'],
  decor: 'lotus-rice',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 12
 },
 {
  id: 216,
  series: 'dimsum',
  name: '古法马拉糕',
  bagTitle: '古法马拉糕',
  bagSubtitle: 'MALAI CAKE',
  bagStamp: '松软',
  tag: '松软',
  prompt: '深压蓬松蜂窝焦糖糕，松开慢慢鼓起',
  tip: '红糖麦香随绵密气孔软弹呼吸',
  fill: 'c97c36',
  mode: 'bun',
  hit: 'foam',
  rub: 'bread',
  delay: 176, radius: 62, memory: .46, flex: 1.08, flow: .18,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#f5cfa0', '#c97e32', '#7a4212', '#52290a'],
  innerColors: ['#ffe4bf', '#d1883e', '#854a18'],
  decor: 'malai-cake',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 13
 },
 {
  id: 217,
  series: 'dimsum',
  name: '玻璃脆乳鸽',
  bagTitle: '玻璃脆乳鸽',
  bagSubtitle: 'CRISPY PIGEON',
  bagStamp: '脆皮',
  tag: '脆皮',
  prompt: '捏破红亮琥珀脆皮，听滋啦爆汁声',
  tip: '焦糖麦芽脆衣下藏满滚烫肉汁',
  fill: 'c95224',
  mode: 'chicken',
  hit: 'crisp',
  rub: 'juice',
  delay: 162, radius: 52, memory: .32, flex: .58, flow: .84,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#f7b068', '#c9501c', '#6e2108', '#3d1004'],
  innerColors: ['#ffd4a8', '#d96934', '#7a2b10'],
  decor: 'swan-puff',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 15
 },
 {
  id: 218,
  series: 'dimsum',
  name: '蜜糖脆蛋散',
  bagTitle: '蜜糖蛋散',
  bagSubtitle: 'HONEY KNOTS',
  bagStamp: '糖衣',
  tag: '糖衣',
  prompt: '沿着扭花金脆面皮捏断，渗出麦芽蜜',
  tip: '薄如蝉翼的酥片拌开黏甜琥珀糖浆',
  fill: 'f2b438',
  mode: 'palm',
  hit: 'snap',
  rub: 'honey',
  delay: 148, radius: 48, memory: .22, flex: .46, flow: .62,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#fff2b8', '#eda634', '#a35e0d', '#ffffff'],
  innerColors: ['#fff7cf', '#f5be4a', '#a86712'],
  decor: 'char-siu-puff',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 18
 },
 {
  id: 219,
  series: 'dimsum',
  name: '鲜虾云吞碗',
  bagTitle: '鲜虾云吞碗',
  bagSubtitle: 'WONTON BOWL',
  bagStamp: '高汤',
  tag: '高汤',
  prompt: '按动金汤里漂浮的四颗饱满大云吞',
  tip: '丝滑高汤裹着鲜粉虾仁轻轻荡漾',
  fill: 'f7d57e',
  mode: 'soup',
  hit: 'puff',
  rub: 'slime',
  delay: 152, radius: 52, memory: .44, flex: .92, flow: .96,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'dimsumBasket',
  colors: ['#fff6d6', '#edd28e', '#b59045', '#5d9e44'],
  innerColors: ['#fffbe6', '#f2cf7c', '#ba8c2f'],
  decor: 'wonton-bowl',
  zoneStyle: 'cluster',
  zoneCount: 4,
  texture: 7
 },
 // === hotpot · 火锅串串 (part 1: 220..224) ===
 {
  id: 220,
  series: 'hotpot',
  name: '麻辣牛油锅底',
  bagTitle: '牛油锅底',
  bagSubtitle: 'SPICY TALLOW',
  bagStamp: '厚蜡',
  tag: '厚蜡',
  prompt: '掰开红亮厚实牛油砖，揉化香辣红油',
  tip: '花椒红椒碎随着滚烫油浪翻滚',
  fill: 'c92418',
  mode: 'bar',
  hit: 'wax',
  rub: 'slime',
  delay: 162, radius: 50, memory: .48, flex: .56, flow: .68,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#ff6e42', '#bd2014', '#5c0c08', '#f5b82e'],
  innerColors: ['#ff8854', '#c92418', '#660f09'],
  decor: 'hotpot-brick',
  zoneStyle: 'grid',
  zoneCount: 6,
  texture: 15
 },
 {
  id: 221,
  series: 'hotpot',
  name: '脆嫩黑毛肚',
  bagTitle: '脆嫩毛肚',
  bagSubtitle: 'CRISPY TRIPE',
  bagStamp: '爽脆',
  tag: '爽脆',
  prompt: '顺着波浪突起揉捏爽脆毛肚片',
  tip: '红油脆毛刺咔嚓作响，弹韧不粘手',
  fill: '8c4a2e',
  mode: 'root',
  hit: 'bite',
  rub: 'squish',
  delay: 150, radius: 44, memory: .26, flex: .64, flow: .34,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#c49b7c', '#694332', '#2e1a12', '#d6281c'],
  innerColors: ['#e3b896', '#945435', '#472416'],
  decor: 'crispy-tripe',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 16
 },
 {
  id: 222,
  series: 'hotpot',
  name: '爆汁撒尿牛丸',
  bagTitle: '爆汁牛丸',
  bagSubtitle: 'BEEF BALLS',
  bagStamp: '爆汁',
  tag: '爆汁',
  prompt: '沿着竹签一颗颗捏爆弹牙大牛丸',
  tip: 'Q弹肉壳炸裂，飙出滚烫牛肉高汤',
  fill: 'c45b2b',
  mode: 'tanghulu',
  hit: 'pop',
  rub: 'juice',
  delay: 146, radius: 48, memory: .36, flex: .88, flow: .94,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#d9a082', '#94583c', '#4a2618', '#e63922'],
  innerColors: ['#ffbfa0', '#c45b2b', '#692910'],
  decor: 'meatball-skewer',
  zoneStyle: 'cluster',
  zoneCount: 3,
  texture: 10
 },
 {
  id: 223,
  series: 'hotpot',
  name: '拉丝芝士年糕',
  bagTitle: '芝士年糕',
  bagSubtitle: 'CHEESE CAKE',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '拉开软糯年糕卷，拉出金黄芝士长丝',
  tip: '越扯越长，奶香芝士混合微辣红油',
  fill: 'ffd84d',
  mode: 'cake',
  hit: 'mochi',
  rub: 'stretch',
  delay: 160, radius: 52, memory: .76, flex: 1.04, flow: .26,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#fffef5', '#f2e0b6', '#cca052', '#d6361c'],
  innerColors: ['#fff9bd', '#ffd84d', '#c98812'],
  decor: 'ring-roll',
  zoneStyle: 'cluster',
  zoneCount: 3,
  texture: 8
 },
 {
  id: 224,
  series: 'hotpot',
  name: '手撕蟹柳棒',
  bagTitle: '手撕蟹柳',
  bagSubtitle: 'CRAB STICKS',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '撕开红白相间的鲜甜蟹柳纤维卷',
  tip: '丝丝分明揉成团，嫩滑弹牙超顺手',
  fill: 'ff7a6b',
  mode: 'sticks',
  hit: 'peel',
  rub: 'stretch',
  delay: 148, radius: 46, memory: .56, flex: .88, flow: .32,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#ffffff', '#ff705c', '#c92e1e', '#f2ded8'],
  innerColors: ['#fff5f2', '#ff8b78', '#c43e2d'],
  decor: 'ring-roll',
  zoneStyle: 'cluster',
  zoneCount: 3,
  texture: 9
 }
]);

// 25 extra squishies: hotpot part 2 (火锅串串, 225..239) & western part 1 (西餐披萨, 240..249).
registerExtraItems([
 // === hotpot · 火锅串串 (part 2: 225..239) ===
 {
  id: 225,
  series: 'hotpot',
  name: '黄金响铃卷',
  bagTitle: '黄金响铃卷',
  bagSubtitle: 'RING ROLLS',
  bagStamp: '酥脆',
  tag: '酥脆',
  prompt: '捏扁层层油炸豆皮卷，听咔嚓炸响',
  tip: '吸满鲜浓汤汁的薄脆豆皮揉散超爽',
  fill: 'f2c152',
  mode: 'lotus',
  hit: 'crisp',
  rub: 'crumb',
  delay: 152, radius: 48, memory: .2, flex: .46, flow: .32,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#fff2ba', '#e8aa38', '#a36410', '#d9451e'],
  innerColors: ['#fff7cf', '#f2c152', '#ad6c12'],
  decor: 'ring-roll',
  zoneStyle: 'cluster',
  zoneCount: 3,
  texture: 18
 },
 {
  id: 226,
  series: 'hotpot',
  name: '冰鲜嫩鸭血',
  bagTitle: '嫩滑鸭血',
  bagSubtitle: 'DUCK BLOOD',
  bagStamp: '果冻',
  tag: '果冻',
  prompt: '轻颤滑溜暗红嫩鸭血，按压弹回来',
  tip: 'Q弹水润如嫩布丁，拌开麻辣油光',
  fill: '852024',
  mode: 'jelly',
  hit: 'jelly',
  rub: 'slime',
  delay: 136, radius: 56, memory: .22, flex: 1.22, flow: .62,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#cc4b4f', '#7d191e', '#3d090b', '#e66c2c'],
  innerColors: ['#e0696d', '#852024', '#400b0e'],
  decor: 'hotpot-brick',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 6
 },
 {
  id: 227,
  series: 'hotpot',
  name: '雪花肥牛卷',
  bagTitle: '雪花肥牛卷',
  bagSubtitle: 'BEEF ROLLS',
  bagStamp: '奶肉',
  tag: '奶肉',
  prompt: '揉按大理石雪花肥牛卷，拉出柔嫩脂香',
  tip: '粉红牛肉与乳白油花交叠卷起超治愈',
  fill: 'd96666',
  mode: 'milk',
  hit: 'squish',
  rub: 'stretch',
  delay: 152, radius: 50, memory: .54, flex: .88, flow: .38,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#fff2ee', '#db5c5c', '#821c1c', '#f5e4da'],
  innerColors: ['#ffe6e3', '#d96666', '#8a2525'],
  decor: 'beef-roll',
  zoneStyle: 'cluster',
  zoneCount: 3,
  texture: 9
 },
 {
  id: 228,
  series: 'hotpot',
  name: '卤汁鹌鹑蛋串',
  bagTitle: '鹌鹑蛋串',
  bagSubtitle: 'QUAIL EGGS',
  bagStamp: '流心',
  tag: '流心',
  prompt: '敲破竹签上的卤蛋壳，挤出嫩黄蛋芯',
  tip: '一颗接一颗爆开卤香浓郁的溏心蛋',
  fill: 'f7bf40',
  mode: 'tanghulu',
  hit: 'shell',
  rub: 'yolk',
  delay: 148, radius: 46, memory: .34, flex: .64, flow: .86,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#e8c391', '#9c6334', '#522e14', '#f7cf54'],
  innerColors: ['#fff4bd', '#f7bf40', '#b56d10'],
  decor: 'meatball-skewer',
  zoneStyle: 'cluster',
  zoneCount: 3,
  texture: 11
 },
 {
  id: 229,
  series: 'hotpot',
  name: '脆爽响贡菜',
  bagTitle: '脆爽贡菜',
  bagSubtitle: 'DRIED LETTUCE',
  bagStamp: '清脆',
  tag: '清脆',
  prompt: '按折碧绿爽脆贡菜条，听清脆咔嚓音',
  tip: '像嚼海蜇一样吱嘎脆爽的翡翠长条',
  fill: '7cc452',
  mode: 'root',
  hit: 'snap',
  rub: 'crumb',
  delay: 146, radius: 42, memory: .18, flex: .48, flow: .18,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#d4f5a6', '#72bd48', '#336b1c', '#d94524'],
  innerColors: ['#e8ffd4', '#7cc452', '#397320'],
  decor: 'crispy-tripe',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 14
 },
 {
  id: 230,
  series: 'hotpot',
  name: '手打鲜虾滑',
  bagTitle: '手打虾滑',
  bagSubtitle: 'SHRIMP PASTE',
  bagStamp: 'Q弹',
  tag: 'Q弹',
  prompt: '把粉白晶亮的手打虾滑揉得弹润透光',
  tip: '颗颗鲜虾粒在滑溜泥里滚来滚去',
  fill: 'ff9e94',
  mode: 'curd',
  hit: 'squish',
  rub: 'slime',
  delay: 144, radius: 50, memory: .48, flex: .98, flow: .74,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#fff2ef', '#ff968a', '#c94c42', '#ffbc42'],
  innerColors: ['#ffe6e3', '#ff9e94', '#c95248'],
  decor: 'ring-roll',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 231,
  series: 'hotpot',
  name: '红糖脆糍粑',
  bagTitle: '红糖糍粑',
  bagSubtitle: 'SUGAR CIBA',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '掰开金黄脆壳糍粑条，蘸满浓稠红糖',
  tip: '滚烫糯米芯蘸着黄豆粉越拉越长',
  fill: 'd98d36',
  mode: 'potato',
  hit: 'crisp',
  rub: 'syrup',
  delay: 158, radius: 48, memory: .42, flex: .78, flow: .58,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#fff2c4', '#e09d38', '#8f5212', '#52220a'],
  innerColors: ['#fff9e6', '#e8aa4d', '#733510'],
  decor: 'fried-pork',
  zoneStyle: 'cluster',
  zoneCount: 4,
  texture: 15
 },
 {
  id: 232,
  series: 'hotpot',
  name: '辣油宽粉卷',
  bagTitle: '辣油宽粉',
  bagSubtitle: 'WIDE NOODLE',
  bagStamp: '软糯',
  tag: '软糯',
  prompt: '拉开晶透挂满红油的宽粉卷',
  tip: '滑溜溜的宽粉在指间弹来弹去',
  fill: 'e85b38',
  mode: 'cake',
  hit: 'mochi',
  rub: 'stretch',
  delay: 154, radius: 52, memory: .72, flex: 1.02, flow: .48,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#fff7eb', '#e8ccb0', '#b54c24', '#d6281c'],
  innerColors: ['#ffe6c7', '#e86a42', '#942412'],
  decor: 'beef-roll',
  zoneStyle: 'cluster',
  zoneCount: 3,
  texture: 8
 },
 {
  id: 233,
  series: 'hotpot',
  name: '椒麻小酥肉',
  bagTitle: '椒麻小酥肉',
  bagSubtitle: 'CRISPY PORK',
  bagStamp: '咔嚓',
  tag: '咔嚓',
  prompt: '搓揉撒满花椒海椒面的金黄小酥肉',
  tip: '外皮酥脆粒粒掉渣，内里嫩肉多汁',
  fill: 'e09d3e',
  mode: 'chicken',
  hit: 'crisp',
  rub: 'crumb',
  delay: 156, radius: 48, memory: .26, flex: .52, flow: .44,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#fff0b8', '#de9228', '#8a4a0c', '#c92e1a'],
  innerColors: ['#ffe6b8', '#e09d3e', '#945314'],
  decor: 'fried-pork',
  zoneStyle: 'cluster',
  zoneCount: 5,
  texture: 18
 },
 {
  id: 234,
  series: 'hotpot',
  name: '爆汁嫩香菇',
  bagTitle: '爆汁香菇',
  bagSubtitle: 'JUICY SHITAKE',
  bagStamp: '爆汁',
  tag: '爆汁',
  prompt: '捏开十字花刀香菇伞，挤出鲜美菌汁',
  tip: '吸饱红汤的蘑菇肉垫一按就飙汁',
  fill: 'c9925c',
  mode: 'berries',
  hit: 'puff',
  rub: 'juice',
  delay: 150, radius: 46, memory: .36, flex: .78, flow: .98,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#dec09a', '#8c5a32', '#472812', '#f7ebd4'],
  innerColors: ['#f7e3c6', '#c9925c', '#6e421d'],
  decor: 'meatball-skewer',
  zoneStyle: 'cluster',
  zoneCount: 3,
  texture: 12
 },
 {
  id: 235,
  series: 'hotpot',
  name: '蒜蓉烤生蚝',
  bagTitle: '蒜蓉生蚝',
  bagSubtitle: 'GARLIC OYSTER',
  bagStamp: '鲜汁',
  tag: '鲜汁',
  prompt: '沿着皱褶蚝壳按开肥美蒜蓉蚝肉',
  tip: '金蒜红椒油混入奶滑海鲜汁液',
  fill: 'f2d684',
  mode: 'scallop',
  hit: 'shell',
  rub: 'juice',
  delay: 162, radius: 46, memory: .32, flex: .56, flow: .86,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#e0dcd4', '#9e968c', '#524b44', '#f2b82b'],
  innerColors: ['#fffbe6', '#f2d684', '#a87d28'],
  decor: 'oyster-garlic',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 14
 },
 {
  id: 236,
  series: 'hotpot',
  name: '孜然烤羊排',
  bagTitle: '孜然羊排',
  bagSubtitle: 'LAMB RIBS',
  bagStamp: '焦香',
  tag: '焦香',
  prompt: '撕捏焦脆孜然羊排边角，挤出肉油香',
  tip: '烤得焦酥的肋骨皮配嫩滑肉汁',
  fill: 'b85b2c',
  mode: 'cornrib',
  hit: 'bite',
  rub: 'squish',
  delay: 164, radius: 48, memory: .4, flex: .64, flow: .62,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#e8a66e', '#9e4b22', '#4f200b', '#f2c14e'],
  innerColors: ['#f7c294', '#b85b2c', '#61250e'],
  decor: 'fried-pork',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 16
 },
 {
  id: 237,
  series: 'hotpot',
  name: '锡纸金针菇',
  bagTitle: '锡纸金针菇',
  bagSubtitle: 'ENOKI FOIL',
  bagStamp: '滑溜',
  tag: '滑溜',
  prompt: '按动泡在红椒蒜汤里的嫩金针菇',
  tip: '滑溜鲜汤裹着爽脆菌丝吱嘎作响',
  fill: 'f5c85c',
  mode: 'soup',
  hit: 'squish',
  rub: 'juice',
  delay: 150, radius: 52, memory: .36, flex: .82, flow: .96,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#fffef2', '#e8d9a8', '#b89b52', '#e63c24'],
  innerColors: ['#fff8d6', '#f5c85c', '#ad7218'],
  decor: 'crispy-tripe',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 10
 },
 {
  id: 238,
  series: 'hotpot',
  name: '脆皮冒烤鸭',
  bagTitle: '脆皮冒烤鸭',
  bagSubtitle: 'ROAST DUCK',
  bagStamp: '脆皮',
  tag: '脆皮',
  prompt: '按裂红亮烤鸭脆皮，浸满麻辣冒菜汤',
  tip: '喀嚓脆皮融进琥珀甜辣红油里',
  fill: 'bd3d1e',
  mode: 'chicken',
  hit: 'crisp',
  rub: 'syrup',
  delay: 160, radius: 50, memory: .34, flex: .58, flow: .82,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#f29952', '#b83c18', '#5e1808', '#ffcf4d'],
  innerColors: ['#ffc285', '#bd3d1e', '#691b0a'],
  decor: 'hotpot-brick',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 15
 },
 {
  id: 239,
  series: 'hotpot',
  name: '虎皮辣卤鸡爪',
  bagTitle: '辣卤鸡爪',
  bagSubtitle: 'SPICY FEET',
  bagStamp: '软糯',
  tag: '软糯',
  prompt: '轻按琥珀虎皮胶质，挤出浓辣卤汁',
  tip: 'Q弹软糯脱骨口感，越捏越油润',
  fill: 'c45224',
  mode: 'jelly',
  hit: 'jelly',
  rub: 'syrup',
  delay: 146, radius: 50, memory: .44, flex: .94, flow: .72,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'hotpotDish',
  colors: ['#f5a264', '#bd4e1e', '#612108', '#d92818'],
  innerColors: ['#ffc48c', '#c45224', '#6b220a'],
  decor: 'oyster-garlic',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 11
 },
 // === western · 西餐披萨 (part 1: 240..249) ===
 {
  id: 240,
  series: 'western',
  name: '拉丝芝士披萨',
  bagTitle: '芝士披萨',
  bagSubtitle: 'CHEESE PIZZA',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '扯动尖角酥脆披萨，拉出滚烫芝士丝',
  tip: '红椒腊肠片陷进金黄浓香拉丝奶酪',
  fill: 'ffc436',
  mode: 'taro',
  hit: 'crust',
  rub: 'stretch',
  delay: 156, radius: 54, memory: .68, flex: .98, flow: .44,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#fff2ba', '#f5b833', '#b86814', '#bd281e'],
  innerColors: ['#fff7cf', '#ffc436', '#c97810'],
  decor: 'pizza-slice',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 12
 },
 {
  id: 241,
  series: 'western',
  name: '双层牛肉汉堡',
  bagTitle: '双层汉堡',
  bagSubtitle: 'DOUBLE BURGER',
  bagStamp: '厚实',
  tag: '厚实',
  prompt: '用力压扁芝麻布里欧汉堡，松手慢回弹',
  tip: '融化车打芝士与双层肉饼挤出肉香',
  fill: 'f2a82e',
  mode: 'bun',
  hit: 'foam',
  rub: 'bread',
  delay: 168, radius: 62, memory: .48, flex: 1.04, flow: .26,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#ffdf99', '#d98c2b', '#80450d', '#5e2c18'],
  innerColors: ['#ffe6a8', '#f2a82e', '#9c5210'],
  decor: 'burger-stack',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 13
 },
 {
  id: 242,
  series: 'western',
  name: '奶油蘑菇意面',
  bagTitle: '奶油意面',
  bagSubtitle: 'CREAM PASTA',
  bagStamp: '奶酱',
  tag: '奶酱',
  prompt: '揉转奶白浓稠意面卷，裹满蘑菇白酱',
  tip: '滑润芝士白酱随面条漩涡慢慢推开',
  fill: 'f7e8c4',
  mode: 'curd',
  hit: 'squish',
  rub: 'cream',
  delay: 150, radius: 52, memory: .56, flex: .88, flow: .62,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#fffef5', '#f0dc9e', '#b89448', '#785a3a'],
  innerColors: ['#fffdf5', '#f7e8c4', '#ba9f68'],
  decor: 'pasta-nest',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 9
 },
 {
  id: 243,
  series: 'western',
  name: '惠灵顿牛排酥',
  bagTitle: '惠灵顿牛排',
  bagSubtitle: 'BEEF WELLINGTON',
  bagStamp: '酥皮',
  tag: '酥皮',
  prompt: '捏碎菱格黄油酥皮，露出粉嫩菲力芯',
  tip: '千层酥屑混入黑松露蘑菇酱超醇厚',
  fill: 'b84c4c',
  mode: 'lotus',
  hit: 'flake',
  rub: 'crumb',
  delay: 162, radius: 50, memory: .24, flex: .52, flow: .28,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#fff0b8', '#de9c38', '#8a5010', '#9c3232'],
  innerColors: ['#f2a8a8', '#b84c4c', '#611c1c'],
  decor: 'wellington',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 17
 },
 {
  id: 244,
  series: 'western',
  name: '芝士焗大龙虾',
  bagTitle: '芝士焗龙虾',
  bagSubtitle: 'BAKED LOBSTER',
  bagStamp: '焦脆',
  tag: '焦脆',
  prompt: '按破红亮龙虾硬壳，挤出焦香焗芝士',
  tip: '脆壳碎开后虾肉奶酱拉出诱人金丝',
  fill: 'f5b53d',
  mode: 'crab',
  hit: 'carapace',
  rub: 'cream',
  delay: 168, radius: 48, memory: .36, flex: .56, flow: .62,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#ff884d', '#cf381b', '#6e160a', '#ffd452'],
  innerColors: ['#fff4bd', '#f5b53d', '#b56e12'],
  decor: 'lobster-bake',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 15
 },
 {
  id: 245,
  series: 'western',
  name: '蒜香黄油法棍',
  bagTitle: '蒜香法棍',
  bagSubtitle: 'GARLIC BAGUETTE',
  bagStamp: '硬脆',
  tag: '硬脆',
  prompt: '沿着斜切法棍刀口按裂脆皮听咔嚓',
  tip: '欧芹蒜泥黄油浸润蜂窝软面包芯',
  fill: 'f2d16b',
  mode: 'icing',
  hit: 'crust',
  rub: 'crumb',
  delay: 160, radius: 46, memory: .3, flex: .54, flow: .24,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#ffebb8', '#d99838', '#854e12', '#528f2e'],
  innerColors: ['#fffbe6', '#f2d16b', '#b08628'],
  decor: 'baguette',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 17
 },
 {
  id: 246,
  series: 'western',
  name: '爆浆脆鸡块盒',
  bagTitle: '爆浆鸡块盒',
  bagSubtitle: 'CRISPY NUGGETS',
  bagStamp: '咔嚓',
  tag: '咔嚓',
  prompt: '逐块捏爆黄金脆鸡块，蘸满蜂蜜芥末',
  tip: '喀嚓薄皮碎屑裹入浓郁奶黄蛋黄酱',
  fill: 'f5c242',
  mode: 'chicken',
  hit: 'crisp',
  rub: 'cream',
  delay: 156, radius: 48, memory: .28, flex: .54, flow: .62,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#fff2b8', '#e39e2b', '#945610', '#d63624'],
  innerColors: ['#fff7cf', '#f5c242', '#b57b14'],
  decor: 'onion-tower',
  zoneStyle: 'cluster',
  zoneCount: 5,
  texture: 17
 },
 {
  id: 247,
  series: 'western',
  name: '培根嫩蛋可丽',
  bagTitle: '培根蛋可丽',
  bagSubtitle: 'BACON CREPE',
  bagStamp: '爆蛋',
  tag: '爆蛋',
  prompt: '轻按折角薄饼袋，破开金黄太阳蛋黄',
  tip: '焦香培根碎混入绵滑流心蛋液里',
  fill: 'ffba24',
  mode: 'fried',
  hit: 'puff',
  rub: 'yolk',
  delay: 152, radius: 50, memory: .36, flex: .68, flow: .94,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#ffedba', '#dba44d', '#8c5a18', '#b83c2b'],
  innerColors: ['#fff4bd', '#ffba24', '#c96f0a'],
  decor: 'taco-shell',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 11
 },
 {
  id: 248,
  series: 'western',
  name: '番茄肉酱千层',
  bagTitle: '肉酱千层面',
  bagSubtitle: 'BEEF LASAGNA',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '揉开焦香芝士顶层，挤出酸甜番茄肉酱',
  tip: '一层白酱一层红酱揉出大理石纹',
  fill: 'd94832',
  mode: 'taro',
  hit: 'squish',
  rub: 'slime',
  delay: 156, radius: 54, memory: .56, flex: .88, flow: .68,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#ffdf8c', '#d95032', '#7d1e12', '#f7e6b0'],
  innerColors: ['#ffbfa0', '#d94832', '#821c10'],
  decor: 'wellington',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 11
 },
 {
  id: 249,
  series: 'western',
  name: '脆洋葱圈塔',
  bagTitle: '脆洋葱圈塔',
  bagSubtitle: 'ONION RINGS',
  bagStamp: '纯脆',
  tag: '纯脆',
  prompt: '从顶层往下按碎酥炸金黄洋葱圈',
  tip: '细密面包糠脆皮听起来咔嚓连连',
  fill: 'e8aa3d',
  mode: 'palm',
  hit: 'crisp',
  rub: 'crumb',
  delay: 150, radius: 46, memory: .18, flex: .44, flow: .18,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#fff2b8', '#e3a234', '#945a10', '#d63a24'],
  innerColors: ['#fff7d4', '#e8aa3d', '#9e6212'],
  decor: 'onion-tower',
  zoneStyle: 'cluster',
  zoneCount: 5,
  texture: 18
 }
]);

// 25 extra squishies: western part 2 (西餐披萨, 250..259) & chinesesweet part 1 (中式酥点, 260..274).
registerExtraItems([
 // === western · 西餐披萨 (part 2: 250..259) ===
 {
  id: 250,
  series: 'western',
  name: '墨西哥玉米脆',
  bagTitle: '墨西哥玉米脆',
  bagSubtitle: 'NACHO CHIPS',
  bagStamp: '纯脆',
  tag: '纯脆',
  prompt: '抓捏三角玉米脆片，拌进芝士莎莎酱',
  tip: '每片都清脆断响，碎屑裹上红绿果酱',
  fill: 'e6b532',
  mode: 'root',
  hit: 'snap',
  rub: 'crumb',
  delay: 146, radius: 44, memory: .18, flex: .42, flow: .2,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#fff5bd', '#edb434', '#a36810', '#d63a24'],
  innerColors: ['#fff8cc', '#e6b532', '#9e6c12'],
  decor: 'onion-tower',
  zoneStyle: 'cluster',
  zoneCount: 6,
  texture: 18
 },
 {
  id: 251,
  series: 'western',
  name: '芝士焗通心粉',
  bagTitle: '芝士通心粉',
  bagSubtitle: 'MAC N CHEESE',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '按动软绵车打奶酪焗通心粉拉丝',
  tip: '金黄芝士酱拉出丝滑光泽超治愈',
  fill: 'ffbc29',
  mode: 'curd',
  hit: 'squish',
  rub: 'stretch',
  delay: 152, radius: 52, memory: .62, flex: .94, flow: .62,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#fff2ba', '#f5b52b', '#b56e0e', '#8c4c0a'],
  innerColors: ['#fff7cf', '#ffbc29', '#bf720e'],
  decor: 'pasta-nest',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 10
 },
 {
  id: 252,
  series: 'western',
  name: '蜜汁烤猪肋排',
  bagTitle: '蜜汁猪肋排',
  bagSubtitle: 'BBQ RIBS',
  bagStamp: '焦香',
  tag: '焦香',
  prompt: '揉按刷满亮泽烟熏蜜汁的烤肋排',
  tip: '焦糖烧烤酱混合嫩滑肉汁超解压',
  fill: 'b03c1e',
  mode: 'cornrib',
  hit: 'bite',
  rub: 'syrup',
  delay: 164, radius: 48, memory: .38, flex: .64, flow: .68,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#e6885c', '#9e3218', '#4a1408', '#ffcf61'],
  innerColors: ['#ffbfa0', '#b03c1e', '#5e1a0a'],
  decor: 'lobster-bake',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 14
 },
 {
  id: 253,
  series: 'western',
  name: '鱼子酱脆吐司',
  bagTitle: '鱼子酱吐司',
  bagSubtitle: 'CAVIAR TOAST',
  bagStamp: '爆珠',
  tag: '爆珠',
  prompt: '逐颗按爆油亮黑金鱼子酱，压脆吐司边',
  tip: '连爆鱼子配奶白酸奶油超有层次',
  fill: '4f4c61',
  mode: 'ikura',
  hit: 'pop',
  rub: 'crumb',
  delay: 124, radius: 38, memory: .24, flex: .54, flow: .58,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'westernPlate',
  colors: ['#ffebbd', '#cf9342', '#7d4d16', '#262436'],
  innerColors: ['#fffaf0', '#b8b4cc', '#3b374d'],
  decor: 'baguette',
  zoneStyle: 'pearls',
  zoneCount: 14,
  texture: 15
 },
 {
  id: 254,
  series: 'western',
  name: '奶油龙虾浓汤',
  bagTitle: '龙虾浓汤',
  bagSubtitle: 'LOBSTER BISQUE',
  bagStamp: '丝滑',
  tag: '丝滑',
  prompt: '划开奶白螺旋拉花，推动橘红龙虾浓汤',
  tip: '丝绸般醇厚奶油浓汤轻轻打转晕开',
  fill: 'e87b42',
  mode: 'soup',
  hit: 'milk',
  rub: 'slime',
  delay: 152, radius: 56, memory: .48, flex: .92, flow: .98,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'tartBowl',
  colors: ['#ffcfab', '#e6753d', '#9e3a16', '#fffaf0'],
  innerColors: ['#ffe6cf', '#e87b42', '#a84218'],
  decor: 'mango-milk',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 7
 },
 {
  id: 255,
  series: 'western',
  name: '培根芝士贝果',
  bagTitle: '培根贝果',
  bagSubtitle: 'CHEESE BAGEL',
  bagStamp: '嚼劲',
  tag: '嚼劲',
  prompt: '按压烘烤芝麻贝果环，挤出厚涂芝士',
  tip: '焦香有嚼劲的面圈压扁还会慢慢回弹',
  fill: 'ffd873',
  mode: 'icing',
  hit: 'crust',
  rub: 'bread',
  delay: 168, radius: 48, memory: .44, flex: .72, flow: .28,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#ffdf99', '#c97e2c', '#733e0e', '#f5b82e'],
  innerColors: ['#fff4cc', '#ffd873', '#bd8622'],
  decor: 'bagel-melt',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 14
 },
 {
  id: 256,
  series: 'western',
  name: '黄金炸鱼薯块',
  bagTitle: '炸鱼薯块',
  bagSubtitle: 'FISH N CHIPS',
  bagStamp: '咔嚓',
  tag: '咔嚓',
  prompt: '按裂酥脆金黄鱼排块，拌开塔塔酱',
  tip: '喀嚓麦芽脆衣露出白嫩蒜香鱼肉',
  fill: 'e8b048',
  mode: 'chicken',
  hit: 'crisp',
  rub: 'crumb',
  delay: 156, radius: 48, memory: .24, flex: .48, flow: .34,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#fff2ba', '#e3a534', '#945c10', '#fffaf0'],
  innerColors: ['#fffbe6', '#e8b048', '#a36b14'],
  decor: 'onion-tower',
  zoneStyle: 'cluster',
  zoneCount: 4,
  texture: 17
 },
 {
  id: 257,
  series: 'western',
  name: '脆壳牛肉塔可',
  bagTitle: '牛肉塔可',
  bagSubtitle: 'BEEF TACO',
  bagStamp: '脆壳',
  tag: '脆壳',
  prompt: '双手向中间捏碎黄金弯壳玉米塔可',
  tip: '牛油果绿泥与酸甜番茄酱揉出彩纹',
  fill: '85b842',
  mode: 'palm',
  hit: 'snap',
  rub: 'crumb',
  delay: 150, radius: 48, memory: .22, flex: .48, flow: .36,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#fff2b8', '#e6a82e', '#945c0c', '#69a632'],
  innerColors: ['#d4ed9d', '#85b842', '#4c731c'],
  decor: 'taco-shell',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 16
 },
 {
  id: 258,
  series: 'western',
  name: '热压帕尼尼',
  bagTitle: '热压帕尼尼',
  bagSubtitle: 'GRILLED PANINI',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '压扁烤出焦痕的帕尼尼，拉开芝士丝',
  tip: '脆边欧包挟着热熔火腿与牵丝奶酪',
  fill: 'f5c852',
  mode: 'taro',
  hit: 'crust',
  rub: 'stretch',
  delay: 158, radius: 52, memory: .62, flex: .88, flow: .36,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#ffe8ad', '#d18e36', '#7a4510', '#542c0a'],
  innerColors: ['#fff4bd', '#f5c852', '#b57c18'],
  decor: 'baguette',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 15
 },
 {
  id: 259,
  series: 'western',
  name: '蒜香黄油蜗牛',
  bagTitle: '蒜香蜗牛',
  bagSubtitle: 'ESCARGOT BAKE',
  bagStamp: '脆壳',
  tag: '脆壳',
  prompt: '轻敲香草黄油烤蜗牛壳，涌出翠绿蒜油',
  tip: '欧芹大蒜黄油光泽诱人，香气十足',
  fill: '7cb548',
  mode: 'scallop',
  hit: 'shell',
  rub: 'cream',
  delay: 158, radius: 46, memory: .32, flex: .56, flow: .68,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'westernPlate',
  colors: ['#e8d4b0', '#a8845c', '#543c24', '#5fa630'],
  innerColors: ['#d9f7b0', '#7cb548', '#3c6e1c'],
  decor: 'pasta-nest',
  zoneStyle: 'cluster',
  zoneCount: 5,
  texture: 13
 },
 // === chinesesweet · 中式酥点 (part 1: 260..274) ===
 {
  id: 260,
  series: 'chinesesweet',
  name: '双黄莲蓉月饼',
  bagTitle: '双黄月饼',
  bagSubtitle: 'LOTUS MOONCAKE',
  bagStamp: '流心',
  tag: '流心',
  prompt: '按开雕花油亮月饼皮，挤出起沙双蛋黄',
  tip: '绵密湘莲蓉裹着两颗金红咸蛋黄油',
  fill: 'e8a832',
  mode: 'egg',
  hit: 'crust',
  rub: 'yolk',
  delay: 166, radius: 52, memory: .44, flex: .64, flow: .68,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#f5cfa0', '#c47528', '#6b360e', '#f5b82e'],
  innerColors: ['#fff2ba', '#e8a832', '#9e5c0c'],
  decor: 'mooncake',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 14
 },
 {
  id: 261,
  series: 'chinesesweet',
  name: '冰皮流心月饼',
  bagTitle: '冰皮月饼',
  bagSubtitle: 'SNOW MOONCAKE',
  bagStamp: '糯脆',
  tag: '糯脆',
  prompt: '轻捏半透冰凉雪皮，挤出奶黄白心',
  tip: '软糯弹润如大福，凉丝丝还会爆浆',
  fill: 'ffdf99',
  mode: 'egg',
  hit: 'mochi',
  rub: 'cream',
  delay: 148, radius: 52, memory: .52, flex: .98, flow: .72,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#ffffff', '#e8f0fa', '#b5c7e0', '#f7c552'],
  innerColors: ['#fffbe6', '#ffdf99', '#cc9638'],
  decor: 'snow-mooncake',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 262,
  series: 'chinesesweet',
  name: '鲜花玫瑰饼',
  bagTitle: '鲜花玫瑰饼',
  bagSubtitle: 'ROSE PASTRY',
  bagStamp: '酥皮',
  tag: '酥皮',
  prompt: '搓开层层白玉酥皮，挤出蜜渍玫瑰酱',
  tip: '花瓣碎混着琥珀蜂蜜在手里慢慢晕开',
  fill: 'b8385c',
  mode: 'lotus',
  hit: 'flake',
  rub: 'honey',
  delay: 156, radius: 48, memory: .24, flex: .52, flow: .48,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#fffaf5', '#f5cedb', '#c97896', '#a8284a'],
  innerColors: ['#ffbfd0', '#b8385c', '#6e162e'],
  decor: 'blossom-pastry',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 16
 },
 {
  id: 263,
  series: 'chinesesweet',
  name: '银丝龙须糖',
  bagTitle: '银丝龙须糖',
  bagSubtitle: 'DRAGON CANDY',
  bagStamp: '拉丝',
  tag: '拉丝',
  prompt: '轻轻捏扁万缕白玉糖丝，拉出细密甜丝',
  tip: '裹着芝麻花生碎酥得入口即化',
  fill: 'fff2d6',
  mode: 'taro',
  hit: 'flake',
  rub: 'stretch',
  delay: 146, radius: 52, memory: .68, flex: .96, flow: .24,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#ffffff', '#f5ebd6', '#cfbfa0', '#b88c5c'],
  innerColors: ['#fffef7', '#f0dec0', '#a88454'],
  decor: 'dragon-candy',
  zoneStyle: 'cluster',
  zoneCount: 4,
  texture: 14
 },
 {
  id: 264,
  series: 'chinesesweet',
  name: '冰沙绿豆糕',
  bagTitle: '冰沙绿豆糕',
  bagSubtitle: 'MUNG BEAN CAKE',
  bagStamp: '沙酥',
  tag: '沙酥',
  prompt: '轻轻压碎清凉印花绿豆砖，揉成细腻泥',
  tip: '薄荷冰沙般绵密细腻，指尖留清香',
  fill: 'c4cf84',
  mode: 'mint',
  hit: 'crumb',
  rub: 'cream',
  delay: 148, radius: 50, memory: .48, flex: .48, flow: .22,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#f5f7cf', '#c4cf7c', '#7f8c3e', '#525e22'],
  innerColors: ['#f8fad9', '#c4cf84', '#7a873c'],
  decor: 'mung-cake',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 13
 },
 {
  id: 265,
  series: 'chinesesweet',
  name: '枣泥核桃酥',
  bagTitle: '枣泥核桃酥',
  bagSubtitle: 'DATE WALNUT',
  bagStamp: '脆核',
  tag: '脆核',
  prompt: '按破琥珀酥皮饼，搓开绵密红枣核桃',
  tip: '坚果咔嚓碎掉，红枣泥温润醇厚',
  fill: '783428',
  mode: 'nuts',
  hit: 'nut',
  rub: 'crumb',
  delay: 162, radius: 48, memory: .22, flex: .46, flow: .22,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#f5d6a8', '#bd7d3e', '#693c14', '#5c2418'],
  innerColors: ['#c97b68', '#783428', '#3d150e'],
  decor: 'mooncake',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 17
 },
 {
  id: 266,
  series: 'chinesesweet',
  name: '粉嫩桃花酥',
  bagTitle: '粉嫩桃花酥',
  bagSubtitle: 'PEACH BLOSSOM',
  bagStamp: '起酥',
  tag: '起酥',
  prompt: '捏开五瓣粉白桃花酥皮，掉落细腻酥屑',
  tip: '花芯点缀金桂芝麻，豆沙内馅软甜',
  fill: 'f294b0',
  mode: 'lotus',
  hit: 'flake',
  rub: 'crumb',
  delay: 152, radius: 48, memory: .24, flex: .54, flow: .28,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#fff7fa', '#ff9ec0', '#d65282', '#f7cf54'],
  innerColors: ['#ffd4e3', '#f294b0', '#b54a6b'],
  decor: 'blossom-pastry',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 16
 },
 {
  id: 267,
  series: 'chinesesweet',
  name: '豆面驴打滚',
  bagTitle: '豆面驴打滚',
  bagSubtitle: 'SOYBEAN ROLL',
  bagStamp: '软糯',
  tag: '软糯',
  prompt: '拉开裹满熟黄豆粉的红豆旋涡糯米卷',
  tip: '超长拉丝糯米缠绕着深红绵密豆沙',
  fill: '853838',
  mode: 'cake',
  hit: 'mochi',
  rub: 'stretch',
  delay: 158, radius: 56, memory: .78, flex: 1.04, flow: .18,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#f5d98c', '#c99838', '#8c5e14', '#6b2828'],
  innerColors: ['#f7e4b8', '#b8685c', '#5e1e1e'],
  decor: 'roll-cake',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 11
 },
 {
  id: 268,
  series: 'chinesesweet',
  name: '艾草流心青团',
  bagTitle: '艾草青团',
  bagSubtitle: 'QINGTUAN',
  bagStamp: '爆浆',
  tag: '爆浆',
  prompt: '捏开油亮翡翠艾草糯皮，挤出流心蛋黄',
  tip: '青草香气伴着金色咸蛋肉松流沙',
  fill: 'f7bc2b',
  mode: 'egg',
  hit: 'mochi',
  rub: 'yolk',
  delay: 150, radius: 52, memory: .56, flex: .98, flow: .82,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#8ed468', '#3c8532', '#1a4718', '#ffcf3d'],
  innerColors: ['#fff4bd', '#f7bc2b', '#b86f0a'],
  decor: 'qingtuan',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 269,
  series: 'chinesesweet',
  name: '柿柿如意酥',
  bagTitle: '柿柿如意酥',
  bagSubtitle: 'PERSIMMON CAKE',
  bagStamp: '爆浆',
  tag: '爆浆',
  prompt: '按开霜糖朱红小柿子，流出香甜蜜柿泥',
  tip: '翠绿柿蒂下的果肉软糯晶莹拉丝',
  fill: 'f57828',
  mode: 'peach',
  hit: 'fruit',
  rub: 'honey',
  delay: 156, radius: 52, memory: .48, flex: .88, flow: .88,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#ffbd75', '#eb5e1a', '#9c2d08', '#386e28'],
  innerColors: ['#ffdbad', '#f57828', '#a83c0c'],
  decor: 'persimmon',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 9
 },
 {
  id: 270,
  series: 'chinesesweet',
  name: '冰滑杏仁豆腐',
  bagTitle: '杏仁豆腐',
  bagSubtitle: 'ALMOND JELLY',
  bagStamp: '果冻',
  tag: '果冻',
  prompt: '轻颤乳白冰凉杏仁冻，按出清爽奶滑感',
  tip: '晶莹桂花糖露衬托嫩白豆腐般Q弹',
  fill: 'fff8eb',
  mode: 'jelly',
  hit: 'milk',
  rub: 'slime',
  delay: 136, radius: 56, memory: .22, flex: 1.24, flow: .68,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#ffffff', '#f5f0e6', '#d4c9b8', '#f2b838'],
  innerColors: ['#ffffff', '#fff8eb', '#d9ceb8'],
  decor: 'mung-cake',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 6
 },
 {
  id: 271,
  series: 'chinesesweet',
  name: '糖雪球山楂',
  bagTitle: '糖雪球山楂',
  bagSubtitle: 'FROSTED HAW',
  bagStamp: '糖霜',
  tag: '糖霜',
  prompt: '捏碎松脆白雪糖霜壳，挤出酸甜红果',
  tip: '咯吱咯吱糖粉掉落露出绯红山楂肉',
  fill: 'cf3238',
  mode: 'tanghulu',
  hit: 'crystal',
  rub: 'juice',
  delay: 148, radius: 44, memory: .26, flex: .54, flow: .74,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#ffffff', '#f2e8eb', '#cf3238', '#7d141a'],
  innerColors: ['#ffbfbe', '#cf3238', '#7a1218'],
  decor: 'dragon-candy',
  zoneStyle: 'cluster',
  zoneCount: 5,
  texture: 16
 },
 {
  id: 272,
  series: 'chinesesweet',
  name: '酥脆芝麻官糖',
  bagTitle: '芝麻官糖',
  bagSubtitle: 'SESAME CRISP',
  bagStamp: '硬脆',
  tag: '硬脆',
  prompt: '沿着白芝麻脆糖棒折断，听清脆咔啦声',
  tip: '琥珀糖衣裹着满满烤香白芝麻',
  fill: 'e8c884',
  mode: 'bar',
  hit: 'snap',
  rub: 'crumb',
  delay: 148, radius: 46, memory: .18, flex: .42, flow: .18,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#fffef5', '#e8c474', '#a37528', '#fffbf0'],
  innerColors: ['#fffbe6', '#e8c884', '#9e762c'],
  decor: 'dragon-candy',
  zoneStyle: 'cluster',
  zoneCount: 4,
  texture: 17
 },
 {
  id: 273,
  series: 'chinesesweet',
  name: '桂花定胜糕',
  bagTitle: '桂花定胜糕',
  bagSubtitle: 'DINGSHENG CAKE',
  bagStamp: '松软',
  tag: '松软',
  prompt: '轻按淡粉印花米糕，感受蓬松微弹手感',
  tip: '红曲米粉香混着细腻豆沙软绵绵',
  fill: 'e896a8',
  mode: 'bun',
  hit: 'foam',
  rub: 'honey',
  delay: 162, radius: 56, memory: .44, flex: .92, flow: .2,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#fff2f5', '#f2a4b5', '#c4647a', '#f7cf52'],
  innerColors: ['#ffe3ea', '#e896a8', '#a84f64'],
  decor: 'snow-mooncake',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 12
 },
 {
  id: 274,
  series: 'chinesesweet',
  name: '宫廷茯苓夹饼',
  bagTitle: '茯苓夹饼',
  bagSubtitle: 'FULING WAFER',
  bagStamp: '薄脆',
  tag: '薄脆',
  prompt: '轻捏蝉翼雪白印花薄饼，挤出核桃蜂蜜',
  tip: '像纸一样薄脆的饼皮伴着脆核桃香',
  fill: 'd9a45c',
  mode: 'palm',
  hit: 'flake',
  rub: 'honey',
  delay: 146, radius: 48, memory: .22, flex: .46, flow: .34,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#ffffff', '#f5f0e8', '#d9cbb8', '#a86b24'],
  innerColors: ['#fff4d6', '#d9a45c', '#8f5c1a'],
  decor: 'mooncake',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 15
 }
]);

// 25 extra squishies: chinesesweet part 2 (中式酥点, 275..279) & cosmos (宇宙秘境, 280..299).
registerExtraItems([
 // === chinesesweet · 中式酥点 (part 2: 275..279) ===
 {
  id: 275,
  series: 'chinesesweet',
  name: '石磨芝麻糊碗',
  bagTitle: '芝麻糊碗',
  bagSubtitle: 'SESAME SOUP',
  bagStamp: '浓稠',
  tag: '浓稠',
  prompt: '搅动乌亮丝滑黑芝麻糊，拉出白玉拉花',
  tip: '浓稠如墨玉的坚果糊缓慢流转超解压',
  fill: '45404a',
  mode: 'soup',
  hit: 'squish',
  rub: 'slime',
  delay: 156, radius: 56, memory: .58, flex: .92, flow: .86,
  noPouch: false, unbaggable: false, dark: false, lightLabel: true, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#6e6975', '#2e2933', '#141117', '#fffaf0'],
  innerColors: ['#827a8c', '#45404a', '#1c1821'],
  decor: 'pear-stew',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 276,
  series: 'chinesesweet',
  name: '虎皮芋泥卷',
  bagTitle: '虎皮芋泥卷',
  bagSubtitle: 'TARO TIGER ROLL',
  bagStamp: '奶霜',
  tag: '奶霜',
  prompt: '按压焦黄虎皮蛋糕卷，挤出紫薯芋泥',
  tip: '柔软蛋皮裹着满满拉丝淡紫厚芋泥',
  fill: 'b084d9',
  mode: 'taro',
  hit: 'foam',
  rub: 'cream',
  delay: 156, radius: 56, memory: .58, flex: 1.04, flow: .34,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#ffe69e', '#d68f2b', '#7d440e', '#a874d6'],
  innerColors: ['#f3e6ff', '#b084d9', '#6e429c'],
  decor: 'roll-cake',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 10
 },
 {
  id: 277,
  series: 'chinesesweet',
  name: '咸酥蟹壳黄',
  bagTitle: '咸酥蟹壳黄',
  bagSubtitle: 'CRAB SHELL BUN',
  bagStamp: '起酥',
  tag: '起酥',
  prompt: '捏裂芝麻金黄酥壳，揉开香葱鲜肉馅',
  tip: '像烤得金亮的小蟹壳一样酥脆掉渣',
  fill: 'd99e42',
  mode: 'spiral',
  hit: 'flake',
  rub: 'crumb',
  delay: 154, radius: 48, memory: .22, flex: .48, flow: .26,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#ffe8ad', '#d98c24', '#85490b', '#fff5d6'],
  innerColors: ['#ffedd6', '#d99e42', '#8f5914'],
  decor: 'blossom-pastry',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 17
 },
 {
  id: 278,
  series: 'chinesesweet',
  name: '软糯橘红糕',
  bagTitle: '软糯橘红糕',
  bagSubtitle: 'ORANGE MOCHI',
  bagStamp: '果香',
  tag: '果香',
  prompt: '把晶透橘红糯米小方块慢慢揉到一起',
  tip: '清甜金桔蜜香在软糯Q弹里散开',
  fill: 'f58842',
  mode: 'coconut',
  hit: 'mochi',
  rub: 'citrus',
  delay: 148, radius: 42, memory: .54, flex: .96, flow: .38,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#ffd9bd', '#f58842', '#b84812', '#fff7eb'],
  innerColors: ['#ffe6d4', '#f58842', '#b84c14'],
  decor: 'mung-cake',
  zoneStyle: 'grid',
  zoneCount: 9,
  texture: 8
 },
 {
  id: 279,
  series: 'chinesesweet',
  name: '冰糖雪梨盅',
  bagTitle: '冰糖雪梨盅',
  bagSubtitle: 'PEAR STEW',
  bagStamp: '清透',
  tag: '清透',
  prompt: '轻按琥珀清透雪梨盅，荡出甘甜冰露',
  tip: '银耳枸杞飘在温润果冻汁里晃来晃去',
  fill: 'f5d684',
  mode: 'melon',
  hit: 'ice',
  rub: 'juice',
  delay: 148, radius: 52, memory: .3, flex: .78, flow: 1.02,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: false,
  shape: 'chinesePastry',
  colors: ['#fffef0', '#f5d88c', '#ba8f34', '#d9382e'],
  innerColors: ['#fffbe6', '#f5d684', '#bd9434'],
  decor: 'pear-stew',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 7
 },
 // === cosmos · 宇宙秘境 (280..299) ===
 {
  id: 280,
  series: 'cosmos',
  name: '黑洞引力球',
  bagTitle: '黑洞引力球',
  bagSubtitle: 'BLACK HOLE',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '捏破暗夜吸积光环，搅开紫金引力流心',
  tip: '暗黑星核里旋转着炙热霓虹光带',
  fill: '7c4dff',
  mode: 'egg',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 148, radius: 52, memory: .44, flex: .88, flow: .92,
  noPouch: false, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#2b1b4d', '#11081f', '#040208', '#ff8c2e'],
  innerColors: ['#ff9ed8', '#7c4dff', '#1a0a3d'],
  decor: 'black-hole',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 281,
  series: 'cosmos',
  name: '土星光环球',
  bagTitle: '土星光环球',
  bagSubtitle: 'SATURN RING',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '敲碎半透星环脆壳，挤出流光星球奶芯',
  tip: '冰蓝星环碎屑融入幻彩星云流心',
  fill: '7ef6ff',
  mode: 'egg',
  hit: 'crystal',
  rub: 'slime',
  delay: 150, radius: 52, memory: .42, flex: .86, flow: .88,
  noPouch: false, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#fff2d4', '#b894ff', '#382a7a', '#7ef6ff'],
  innerColors: ['#e0ffff', '#7ef6ff', '#6a4dff'],
  decor: 'saturn-ring',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 7
 },
 {
  id: 282,
  series: 'cosmos',
  name: '月球陨石坑',
  bagTitle: '月球陨石坑',
  bagSubtitle: 'MOON CRATER',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '逐个按碎发光环形山，揉开银蓝月海芯',
  tip: '微光粉尘在深空桌面闪着清冷星光',
  fill: 'b8d8ff',
  mode: 'camera',
  hit: 'wax',
  rub: 'crumb',
  delay: 158, radius: 48, memory: .28, flex: .54, flow: .44,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#f5faff', '#b4c6e0', '#5a6b8c', '#d8f0ff'],
  innerColors: ['#ffffff', '#b8d8ff', '#54739c'],
  decor: 'moon-crater',
  zoneStyle: 'cluster',
  zoneCount: 5,
  texture: 15
 },
 {
  id: 283,
  series: 'cosmos',
  name: '深海霓虹水母',
  bagTitle: '霓虹水母',
  bagSubtitle: 'NEON JELLY',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '轻颤发光霓虹果冻体，看它回弹发亮',
  tip: '青粉荧光触须随波动荡起层层光晕',
  fill: 'ff70d8',
  mode: 'jelly',
  hit: 'jelly',
  rub: 'slime',
  delay: 132, radius: 58, memory: .2, flex: 1.28, flow: .72,
  noPouch: false, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#d4ffff', '#70e8ff', '#6a38ff', '#ff70d8'],
  innerColors: ['#ffe0f7', '#ff70d8', '#4228a8'],
  decor: 'nebula-tower',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 6
 },
 {
  id: 284,
  series: 'cosmos',
  name: '极光幻翼蝶',
  bagTitle: '极光幻翼蝶',
  bagSubtitle: 'AURORA WING',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '敲裂流光冰晶翅膜，释放细碎极光星尘',
  tip: '冰脆声伴着闪耀微粒洒满暗夜桌面',
  fill: '78ffdb',
  mode: 'snow',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 148, radius: 52, memory: .28, flex: .64, flow: 1.08,
  noPouch: false, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#e0fff8', '#6ee8ff', '#9c5eff', '#ff94e0'],
  innerColors: ['#eafff9', '#78ffdb', '#5442d6'],
  decor: 'nebula-tower',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 285,
  series: 'cosmos',
  name: '量子霓虹魔方',
  bagTitle: '量子魔方',
  bagSubtitle: 'QUANTUM CUBE',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '掰裂棱角分明的荧光魔方，释放电光浆',
  tip: '每一格棱晶都在深空背景里闪闪发亮',
  fill: '52f7ff',
  mode: 'bar',
  hit: 'crystal',
  rub: 'fizz',
  delay: 146, radius: 46, memory: .36, flex: .58, flow: .72,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#e6ffff', '#4df0ff', '#7d38ff', '#ff54c8'],
  innerColors: ['#e0ffff', '#52f7ff', '#6b28d9'],
  decor: 'neon-cube',
  zoneStyle: 'grid',
  zoneCount: 9,
  texture: 10
 },
 {
  id: 286,
  series: 'cosmos',
  name: '星尘流沙漏',
  bagTitle: '星尘流沙漏',
  bagSubtitle: 'STAR HOURGLASS',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '轻弹玻璃沙漏听叮当声，搅动璀璨星沙',
  tip: '内含闪亮星珠与流光冰气泡不断上浮',
  fill: 'd4a6ff',
  mode: 'ramune',
  hit: 'ice',
  rub: 'sparkle',
  delay: 146, radius: 54, memory: .26, flex: .8, flow: 1.2,
  noPouch: false, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#ffeed0', '#9688ff', '#382a7a', '#7cf6ff'],
  innerColors: ['#fff2ff', '#d4a6ff', '#4b38b5'],
  decor: 'star-hourglass',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 7
 },
 {
  id: 287,
  series: 'cosmos',
  name: '暗夜荧光露珠',
  bagTitle: '荧光露珠',
  bagSubtitle: 'GLOW DROP',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '捏弹剔透荧光露珠，炸开幽蓝闪粉泥',
  tip: '软弹透明凝胶里藏着流动银河光点',
  fill: '6cf0ff',
  mode: 'jelly',
  hit: 'pop',
  rub: 'slime',
  delay: 134, radius: 54, memory: .24, flex: 1.2, flow: .92,
  noPouch: false, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#f0ffff', '#66e8ff', '#2852cc', '#b88aff'],
  innerColors: ['#e8ffff', '#6cf0ff', '#2f3fa8'],
  decor: 'cosmos-orb',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 6
 },
 {
  id: 288,
  series: 'cosmos',
  name: '赛博霓虹心',
  bagTitle: '赛博霓虹心',
  bagSubtitle: 'CYBER HEART',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '按破切面霓虹晶心，涌出粉青镭射流心',
  tip: '粉紫与青蓝撞色辉光越揉越绚丽',
  fill: 'ff5cd6',
  mode: 'egg',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 148, radius: 50, memory: .38, flex: .78, flow: .86,
  noPouch: false, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#ffe6f9', '#ff5cd6', '#5e28d9', '#52f7ff'],
  innerColors: ['#ffe6fc', '#ff5cd6', '#38d9f5'],
  decor: 'cyber-heart',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 289,
  series: 'cosmos',
  name: '星际陨石脆砖',
  bagTitle: '陨石脆砖',
  bagSubtitle: 'METEOR BRICK',
  bagStamp: '夜光',
  tag: '夜光',
  prompt: '掰碎曜石脆外壳，露出滚烫熔岩紫金光',
  tip: '暗夜脆壳缝隙里渗出闪耀星核熔浆',
  fill: 'ff8842',
  mode: 'bar',
  hit: 'snap',
  rub: 'crumb',
  delay: 158, radius: 48, memory: .28, flex: .48, flow: .54,
  noPouch: true, unbaggable: false, dark: true, lightLabel: true, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#5c4f75', '#2a2238', '#110d1a', '#ff8842'],
  innerColors: ['#ffd873', '#ff8842', '#7c28d9'],
  decor: 'meteor-brick',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 16
 },
 {
  id: 290,
  series: 'cosmos',
  name: '银河琉璃弹珠',
  bagTitle: '银河弹珠',
  bagSubtitle: 'GALAXY MARBLE',
  bagStamp: '弹珠',
  tag: '弹珠',
  prompt: '晃动暗夜银河弹珠袋，听清脆玻璃碰撞',
  tip: '发光波珠在紫蓝星云里不断滚撞起泡',
  fill: '9e8cff',
  mode: 'ramune',
  hit: 'ice',
  rub: 'sparkle',
  delay: 146, radius: 56, memory: .25, flex: .8, flow: 1.24,
  noPouch: false, unbaggable: false, dark: true, lightLabel: true, marble: true, sparkles: true,
  shape: 'fizzyPouch',
  colors: ['#7c6eff', '#382a8c', '#120b38', '#ff8ce0'],
  innerColors: ['#e0dcff', '#9e8cff', '#2b1e7a'],
  decor: 'cosmic-soda',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 6
 },
 {
  id: 291,
  series: 'cosmos',
  name: '极光汽水弹珠',
  bagTitle: '极光汽水',
  bagSubtitle: 'AURORA SODA',
  bagStamp: '弹珠',
  tag: '弹珠',
  prompt: '按开弹珠碰撞起泡，搅起冰爽彩虹汽水',
  tip: '玻璃珠滚过层层细密青粉气泡浪',
  fill: '72f2e8',
  mode: 'ramune',
  hit: 'ice',
  rub: 'fizz',
  delay: 144, radius: 56, memory: .25, flex: .8, flow: 1.28,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: true, sparkles: true,
  shape: 'fizzyPouch',
  colors: ['#e6fffd', '#7cf0eb', '#5e8eff', '#ff9ed8'],
  innerColors: ['#f0ffff', '#72f2e8', '#4f7aff'],
  decor: 'cosmic-soda',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 6
 },
 {
  id: 292,
  series: 'cosmos',
  name: '独角兽星云塔',
  bagTitle: '独角兽星云',
  bagSubtitle: 'UNICORN NEBULA',
  bagStamp: '奶霜',
  tag: '奶霜',
  prompt: '轻捏粉紫渐变螺旋塔，揉开棉花糖星云',
  tip: '如云似雾的幻彩糖霜软绵拉丝',
  fill: 'e8a8ff',
  mode: 'taro',
  hit: 'foam',
  rub: 'cream',
  delay: 148, radius: 56, memory: .56, flex: 1.08, flow: .34,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#ffedf9', '#f2a8f5', '#96b8ff', '#fff0a8'],
  innerColors: ['#fff2ff', '#e8a8ff', '#82d4ff'],
  decor: 'nebula-tower',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 7
 },
 {
  id: 293,
  series: 'cosmos',
  name: '幻彩海螺珠',
  bagTitle: '幻彩海螺珠',
  bagSubtitle: 'OPAL CONCH',
  bagStamp: '珍珠',
  tag: '珍珠',
  prompt: '捏亮虹彩星光珍珠球，揉出细闪珠母液',
  tip: '粉蓝渐变贝母光晕在指间滑来滑去',
  fill: 'd9c8ff',
  mode: 'scallop',
  hit: 'pearl',
  rub: 'sparkle',
  delay: 152, radius: 48, memory: .34, flex: .64, flow: .78,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#ffffff', '#ffd4ec', '#b0e6ff', '#d4b8ff'],
  innerColors: ['#fffaff', '#d9c8ff', '#8cd4f5'],
  decor: 'cosmos-orb',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 294,
  series: 'cosmos',
  name: '龙晶琥珀蛋',
  bagTitle: '龙晶琥珀蛋',
  bagSubtitle: 'DRAGON AMBER',
  bagStamp: '水晶',
  tag: '水晶',
  prompt: '敲裂金红龙鳞琥珀壳，挤出璀璨蜜晶芯',
  tip: '温润蜂蜜琉璃感混着熠熠细金闪粉',
  fill: 'f59e2e',
  mode: 'egg',
  hit: 'crystal',
  rub: 'honey',
  delay: 154, radius: 50, memory: .38, flex: .72, flow: .84,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#fff2ba', '#eb8824', '#85300a', '#ffd452'],
  innerColors: ['#fff6cc', '#f59e2e', '#9e420e'],
  decor: 'meteor-brick',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 10
 },
 {
  id: 295,
  series: 'cosmos',
  name: '冰川极光棱晶',
  bagTitle: '极光棱晶',
  bagSubtitle: 'GLACIER PRISM',
  bagStamp: '冰晶',
  tag: '冰晶',
  prompt: '清脆敲碎冰透极光棱柱，溅满细闪碎冰',
  tip: '剔透棱面反射彩虹冰蓝光斑',
  fill: '8cebff',
  mode: 'snow',
  hit: 'ice',
  rub: 'sparkle',
  delay: 146, radius: 52, memory: .24, flex: .58, flow: 1.12,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#ffffff', '#a8f2ff', '#528aff', '#d4a8ff'],
  innerColors: ['#f0ffff', '#8cebff', '#4a7aff'],
  decor: 'neon-cube',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 8
 },
 {
  id: 296,
  series: 'cosmos',
  name: '星云流星球',
  bagTitle: '星云流星球',
  bagSubtitle: 'COMET ORB',
  bagStamp: '水晶',
  tag: '水晶',
  prompt: '捏开粉紫流星光环，释放炫彩星屑泥',
  tip: '环带闪粉与奶油紫云融成绝美漩涡',
  fill: 'f594d4',
  mode: 'egg',
  hit: 'crystal',
  rub: 'slime',
  delay: 148, radius: 52, memory: .44, flex: .88, flow: .86,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#fff2fa', '#f294d4', '#8c7aff', '#7ce8ff'],
  innerColors: ['#ffe6f5', '#f594d4', '#7d7aff'],
  decor: 'saturn-ring',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 7
 },
 {
  id: 297,
  series: 'cosmos',
  name: '星海棉花云',
  bagTitle: '星海棉花云',
  bagSubtitle: 'CLOUD NEBULA',
  bagStamp: '绵云',
  tag: '绵云',
  prompt: '深压粉蓝棉花糖云朵，看它慢慢蓬松鼓起',
  tip: '像揉捏整片晨曦云彩般轻盈拉丝',
  fill: 'b8e6ff',
  mode: 'bun',
  hit: 'foam',
  rub: 'stretch',
  delay: 158, radius: 60, memory: .54, flex: 1.16, flow: .24,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#ffffff', '#ffdcf2', '#a8d8ff', '#fff2b8'],
  innerColors: ['#fff5fc', '#b8e6ff', '#d4a8ff'],
  decor: 'cosmos-orb',
  zoneStyle: 'none',
  zoneCount: 0,
  texture: 7
 },
 {
  id: 298,
  series: 'cosmos',
  name: '星辰玉璧佩',
  bagTitle: '星辰玉璧佩',
  bagSubtitle: 'JADE MEDALLION',
  bagStamp: '琉璃',
  tag: '琉璃',
  prompt: '轻敲碧透星纹玉璧，揉开翡翠细闪胶',
  tip: '温润青玉光泽中飘荡细碎金粉星点',
  fill: '6ce6b8',
  mode: 'camera',
  hit: 'crystal',
  rub: 'sparkle',
  delay: 152, radius: 48, memory: .28, flex: .62, flow: .52,
  noPouch: true, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#ebfff5', '#68d9b0', '#1c785c', '#ffe475'],
  innerColors: ['#e3fff2', '#6ce6b8', '#228060'],
  decor: 'sun-emblem',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 9
 },
 {
  id: 299,
  series: 'cosmos',
  name: '黄金太阳徽章',
  bagTitle: '黄金太阳徽',
  bagSubtitle: 'SOLAR EMBLEM',
  bagStamp: '耀金',
  tag: '耀金',
  prompt: '按破灿金太阳晶核，释放暖琥珀流心光',
  tip: '耀眼金箔辉光与蜜糖浆融成灿烂星辉',
  fill: 'ffc436',
  mode: 'egg',
  hit: 'crystal',
  rub: 'honey',
  delay: 150, radius: 52, memory: .36, flex: .68, flow: .86,
  noPouch: false, unbaggable: false, dark: false, lightLabel: false, marble: false, sparkles: true,
  shape: 'cosmosArtifact',
  colors: ['#fffce0', '#ffd442', '#cc7a0e', '#ff8826'],
  innerColors: ['#fffbe6', '#ffc436', '#c46c0a'],
  decor: 'sun-emblem',
  zoneStyle: 'center',
  zoneCount: 1,
  texture: 9
 }
]);

// Liquid is stored as finite parcels. Only a newly opened pocket releases more.
// A smooth surface is reconstructed from the parcels after the contact solve.
const N=216,NN=N*N,field=()=>new Float32Array(NN);
const stain=field(),depth=field(),mixing=field(),foam=field(),gloss=field();
const velX=field(),velY=field(),foamBase=field(),glossBase=field();
const mixR=field(),mixG=field(),mixB=field();
const stainR=field(),stainG=field(),stainB=field();
const _svOut={vx:0,vy:0,depth:0};
for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k++){
 foamBase[k]=noise(x*.09,y*.08)*.105+noise(x*.35,y*.41)*.032;
 glossBase[k]=noise(x*.049,y*.065)
}
function blendPigment(r1,g1,b1,r2,g2,b2,t){
 let s=1-t;
 return [clamp(r1*s+r2*t,0,255),clamp(g1*s+g2*t,0,255),clamp(b1*s+b2*t,0,255)]
}
function sampleInitialParcelRgb(x,y,explicitRgb){
 if(explicitRgb&&explicitRgb.length>=3){
  return [clamp(explicitRgb[0]+range(-4,4),0,255),clamp(explicitRgb[1]+range(-4,4),0,255),clamp(explicitRgb[2]+range(-4,4),0,255)]
 }
 let meta=(typeof getMeta==='function')?getMeta(index):(typeof extraMeta!=='undefined'&&extraMeta[index])||null;
 let [fr,fg,fb]=fill||[244,162,29];
 if(meta&&meta.series==='diy'&&meta.fill2&&rand()<.5&&typeof hexToRgb==='function'){
  [fr,fg,fb]=hexToRgb(meta.fill2);
  return [clamp(fr+range(-6,6),0,255),clamp(fg+range(-6,6),0,255),clamp(fb+range(-6,6),0,255)]
 }
 if(inside){
  let u=(clamp(floor(y),0,S-1)*S+clamp(floor(x),0,S-1))*4;
  let rich=['bar','mint','crab','rice','taro','chicken','camera','jelly'].includes(mode)||(typeof darkItems!=='undefined'&&darkItems.has(index));
  let wt=mode==='egg'?range(.12,.22):rich?range(.32,.48):.24;
  [fr,fg,fb]=blendPigment(fr,fg,fb,inside[u],inside[u+1],inside[u+2],wt)
 }
 return [clamp(fr+range(-7,7),0,255),clamp(fg+range(-7,7),0,255),clamp(fb+range(-7,7),0,255)]
}
function sampleSlimeColor(x,y){
 let gi=clamp(floor(x*.5),1,N-2),gj=clamp(floor(y*.5),1,N-2),k=gj*N+gi;
 let d=depth[k];
 if(d>.01)return [clamp(mixR[k]/d,0,255),clamp(mixG[k]/d,0,255),clamp(mixB[k]/d,0,255)];
 return fill||[244,162,29]
}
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
const MAX_DROPS=(typeof mini!=='undefined'&&mini)?96:160;
function parcel(x,y,r,dir,speed,rgb){
 if(drops.length>=MAX_DROPS)return;
 let [cr,cg,cb]=sampleInitialParcelRgb(x,y,rgb);
 let p={x,y,r,vx:cos(dir)*speed,vy:sin(dir)*speed,m:range(.1,1),age:0,cr,cg,cb};
 confine(p,r*.55,0);drops.push(p)
}
function injectColorDrops(x,y,rgb,count=10,radius=24){
 if(!rgb||rgb.length<3||!count)return;
 let overflow=drops.length+count-MAX_DROPS;
 if(overflow>0)drops.splice(0,overflow);
 for(let i=0;i<count;i++){
  let dir=rand()*TAU,sp=range(.55,2.25),rr=radius*range(.74,1.18);
  let ox=x+range(-8,8),oy=y+range(-8,8);
  parcel(ox,oy,rr,dir,sp,rgb)
 }
 activeUntil=max(activeUntil,Date.now()+2200);
 if(drops.length)drawSurface(1)
}
function drawSurface(step){
 depth.fill(0);mixing.fill(0);mixR.fill(0);mixG.fill(0);mixB.fill(0);velX.fill(0);velY.fill(0);
 let visc=(typeof diyState!=='undefined'&&diyState.viscosity!==undefined)?diyState.viscosity:1;
 let dome=visc===0?.93:visc===2?1.12:1.04;
 let tall=index===0?.79:(mode==='chicken'||mode==='tanghulu'||mode==='melon'||mode==='ramune'||mode==='cornrib'||mode==='taro'||mode==='jelly')?.95:.91;
 for(let p of drops){
 let size=p.r*(.56+.44*clamp(p.age/135)),rx=size*.68*dome,invRx=1/rx,invRy=1/(rx*tall),ry=rx*tall;
 let cx=p.x*.5,cy=p.y*.5,fromX=max(1,floor(cx-rx)),toX=min(N-2,Math.ceil(cx+rx)),fromY=max(1,floor(cy-ry)),toY=min(N-2,Math.ceil(cy+ry));
 let pvx=p.vx,pvy=p.vy,pcr=p.cr,pcg=p.cg,pcb=p.cb,pm=p.m;
 let wave=.82*(1+.048*sin(p.age*.0065+pm*6.283)*(abs(pvx)+abs(pvy)>.12?1:.35));
 for(let j=fromY;j<=toY;j++){
 let dyN=(j-cy)*invRy,w=1-dyN*dyN;
 for(let i=fromX,k=j*N+i;i<=toX;i++,k++){
 let dxN=(i-cx)*invRx,v=w-dxN*dxN+foam[k]*.33+gloss[k]*.088;if(v<=0)continue;
 let h=v*v*wave;depth[k]+=h;mixing[k]+=h*pm;
 mixR[k]+=h*pcr;mixG[k]+=h*pcg;mixB[k]+=h*pcb;
 velX[k]+=h*pvx;velY[k]+=h*pvy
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
 let rangeSqMul=visc===0?4.6:visc===2?6.4:5.5,rangeMul=sqrt(rangeSqMul);
 let friction=Math.pow(frBase+.09*flow,step);
 let grav=(unbagged?.075:.137)*flow*gravMul*step;
 let fGrip=visc===2?.62:.54;
 let maxV=0,minAge=1e9,hadPockets=pockets.length>0;
 for(let a of drops){
 a.age+=ms;
 if(a.age<minAge)minAge=a.age;
 a.vx*=friction;a.vy*=friction;
 a.vy+=grav*clamp(1-a.age/1150);
 for(let p of fingers.values()){
 let x=a.x-p.x,y=a.y-p.y,d=sqrt(x*x+y*y)+.04,q=clamp(1-d/93);
 let eff=q*q*(.35+flow*.58)/step;
 a.vx+=p.speedX*eff*fGrip;a.vy+=p.speedY*eff*fGrip;
 let press=clamp(1-d/41)*.38*p.depth*step*clamp(1-(now-(p.opened||p.born))/480);
 a.vx+=press*x/d;a.vy+=press*y/d
 }
 }
 let dn=drops.length;
 for(let i=0;i<dn;i++){
 let a=drops[i],ax=a.x,ay=a.y,ar=a.r;
 for(let j=i+1;j<dn;j++){
 let b=drops[j],r=(ar+b.r)*.491,rMax=r*rangeMul;
 let x=ax-b.x;if(x>rMax||x<-rMax)continue;
 let y=ay-b.y;if(y>rMax||y<-rMax)continue;
 let sq=x*x+y*y;if(sq>rMax*rMax)continue;
 let d=sqrt(sq)+.05,q=clamp((r-d)/r,-.28,.89);
 let f=q*(q>0?.48:coh)*step/d,dx=x*f,dy=y*f;
 a.vx+=dx;a.vy+=dy;b.vx-=dx;b.vy-=dy;
 if(d<r*1.55){
  let dvx=a.vx-b.vx,dvy=a.vy-b.vy;
  let relV=sqrt(dvx*dvx+dvy*dvy),w=clamp(1-d/(r*1.55));
  let rate=clamp((.004+relV*.018)*w*step,.002,.065)*.5;
  let dr=(b.cr-a.cr)*rate,dg=(b.cg-a.cg)*rate,db=(b.cb-a.cb)*rate;
  a.cr+=dr;a.cg+=dg;a.cb+=db;
  b.cr-=dr;b.cg-=dg;b.cb-=db
 }
 }}
 for(let a of drops){
 let spd=abs(a.vx)+abs(a.vy);if(spd>maxV)maxV=spd;
 let s=min(1,12/(.01+sqrt(a.vx*a.vx+a.vy*a.vy)));
 a.x+=a.vx*s*step;a.y+=a.vy*s*step;
 confine(a,2+a.r*.48,step)
 }
 if(!hadPockets&&fingers.size===0&&maxV<.015&&minAge>145)return;
 drawSurface(step);
 // A thin coating sticks to the food, bridging separated streams.
 let memory=(({egg:.38,peach:.41,berries:.39,potato:.3,chicken:.42,tanghulu:.36,melon:.38,ikura:.34,cornrib:.35,taro:.44,ramune:.28,jelly:.32})[mode]||.17)*memMul;
 for(let j=20;j<N-18;j++)for(let k=j*N+16;k<(j+1)*N-16;k++){
 let prev=stain[k],z=depth[k];
 if(z===0&&prev===0)continue;
 if(z>0){
  let sr=mixR[k]/z,sg=mixG[k]/z,sb=mixB[k]/z;
  let wIn=clamp(z/(z+prev+.08),0,1);
  if(prev<=.001){stainR[k]=sr;stainG[k]=sg;stainB[k]=sb}
  else{stainR[k]+=(sr-stainR[k])*wIn;stainG[k]+=(sg-stainG[k])*wIn;stainB[k]+=(sb-stainB[k])*wIn}
 }
 let keep=max(prev*(1-.00045*step),min(memory,z*.42));
 stain[k]=keep;
 mixR[k]+=stainR[k]*keep;mixG[k]+=stainG[k]*keep;mixB[k]+=stainB[k]*keep;
 depth[k]=z+keep;mixing[k]+=.35*keep
 }
}
function resetLiquid(){
 for(let w of walls){w.stretch=w.speed=w.load=0;w.target=w.center=216}
 drops=[];pockets=[];activeUntil=0;depth.fill(0);stain.fill(0);mixing.fill(0);edgeLoad.fill(0);
 velX.fill(0);velY.fill(0);
 mixR.fill(0);mixG.fill(0);mixB.fill(0);stainR.fill(0);stainG.fill(0);stainB.fill(0);
 foam.set(foamBase);gloss.set(glossBase)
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
let _topLastPopBleed = 0, _topLastCaramelBleed = 0;
const _emptyFingers = [];
const _topSprites = Object.create(null);
const _isMiniTop = typeof mini !== 'undefined' && mini;
const MAX_TOPPINGS = _isMiniTop ? 90 : 150;
const MAX_SPLATTERS = _isMiniTop ? 28 : 48;

function parseHexRgb(hex) {
 if (!hex) return null;
 let s = String(hex).trim().replace(/^#/, '');
 if (/^[0-9a-fA-F]{3}$/.test(s)) {
  s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
 }
 if (!/^[0-9a-fA-F]{6}$/.test(s)) return null;
 return [
  parseInt(s.slice(0, 2), 16),
  parseInt(s.slice(2, 4), 16),
  parseInt(s.slice(4, 6), 16)
 ];
}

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
 if (toppingItems.length >= MAX_TOPPINGS) {
  let dropIdx = 0;
  for (let i = 0; i < toppingItems.length; i++) {
   if (!toppingItems[i].intact && toppingItems[i].z <= 0.1) { dropIdx = i; break; }
  }
  toppingItems.splice(dropIdx, 1);
 }
 toppingItems.push(item);
}

function _pushSplatter(sp) {
 if (toppingSplatters.length >= MAX_SPLATTERS) toppingSplatters.shift();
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
 let r = 5, color = meta.color, accent = meta.accent, hue = range(0, 360), poly = null, palIdx = -1;
 let vrot = range(-0.14, 0.14);

 if (typeId === 'sesame') {
  const dark = (_topSeed++ % 2 === 0);
  palIdx = dark ? 0 : 1;
  color = dark ? '#261e19' : '#f3e0b8';
  accent = dark ? '#7e6e60' : '#fffaf0';
  r = range(3.3, 4.5) * scale;
  vrot = range(-0.18, 0.18);
 } else if (typeId === 'popboba') {
  palIdx = floor(rand() * _popbobaPalette.length);
  const pair = _popbobaPalette[palIdx];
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
  palIdx,
  phase: rand() * TAU
 };
}

function _getToppingSprite(key) {
 if (typeof makeCanvas !== 'function') return null;
 if (_topSprites[key]) return _topSprites[key];
 try {
  const sz = 52, half = 26, unit = 20;
  const el = makeCanvas(sz, sz);
  el.width = sz;
  el.height = sz;
  const sc = el.getContext('2d');
  sc.translate(half, half);
  sc.scale(unit, unit);
  if (key === 'sesame_0' || key === 'sesame_1') {
   const dark = key === 'sesame_0';
   const seedPath = [-1.2, 0, 'Q', -0.12, -0.78, 1.05, 0, 'Q', -0.12, 0.78, -1.2, 0, 'Z'];
   shape(sc, seedPath, dark ? '#261e19' : '#f3e0b8', 'rgba(20,10,4,0.28)', 0.075);
   oval(sc, -0.18, -0.22, 0.44, 0.14, dark ? '#7e6e60' : '#fffaf0');
  } else if (key.startsWith('popboba_')) {
   const idx = parseInt(key.slice(8), 10);
   const pair = _popbobaPalette[idx];
   if (!pair) return null;
   oval(sc, 0, 0, 1, 1, radial(sc, -0.3, -0.32, 1.28, pair[1], pair[0], pair[0]), 'rgba(255,255,255,0.45)', 0.085);
   oval(sc, 0.24, 0.28, 0.46, 0.28, radial(sc, 0.24, 0.28, 0.48, 'rgba(255,255,240,0.68)', 'rgba(255,255,240,0)'));
   oval(sc, -0.34, -0.36, 0.3, 0.16, 'rgba(255,255,255,0.92)', null, 0, -0.58);
  } else if (key === 'tapioca') {
   oval(sc, 0, 0, 1, 1, radial(sc, -0.28, -0.32, 1.32, '#8b4e28', '#341a0f', '#160804'), 'rgba(130,72,34,0.42)', 0.078);
   oval(sc, 0.22, 0.3, 0.45, 0.24, radial(sc, 0.22, 0.3, 0.46, 'rgba(182,112,56,0.44)', 'rgba(182,112,56,0)'));
   oval(sc, -0.33, -0.35, 0.28, 0.15, 'rgba(255,242,226,0.88)', null, 0, -0.58);
   oval(sc, 0.44, -0.18, 0.11, 0.11, 'rgba(255,232,202,0.52)');
  } else {
   return null;
  }
  _topSprites[key] = el;
  return el;
 } catch (_) {
  return null;
 }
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
  : (pts && pts.size ? [...pts.values()] : _emptyFingers);

 const spawned = [];
 let anyDead = false;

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
    anyDead = true;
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
     dItem.palIdx = a.palIdx;
     spawned.push(dItem);
    }
    _topPopSound(now);
    if (typeof injectColorDrops === 'function' && now - _topLastPopBleed >= 60) {
     const rgb = parseHexRgb(a.color);
     if (rgb) {
      _topLastPopBleed = now;
      try { injectColorDrops(a.x, a.y, rgb, 4, 18); } catch (_) {}
     }
    }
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
     if (typeof injectColorDrops === 'function' && now - _topLastCaramelBleed >= 220) {
      _topLastCaramelBleed = now;
      try { injectColorDrops(a.x, a.y, [96, 46, 20], 2, 14); } catch (_) {}
     }
    }
   }

   if (a.type === 'crumble' && a.intact && d < a.r + 18 && ((p.depth || 0) > 0.36 || fsp > 2.4)) {
    a._dead = true;
    anyDead = true;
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
    anyDead = true;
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

 if (anyDead) {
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
  const spKey = _isMiniTop ? null : (a.color === '#261e19' ? 'sesame_0' : (a.color === '#f3e0b8' ? 'sesame_1' : null));
  const sp = spKey ? _getToppingSprite(spKey) : null;
  if (sp) {
   c.drawImage(sp, -r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
  } else {
   const seedPath = [-r * 1.2, 0, 'Q', -r * 0.12, -r * 0.78, r * 1.05, 0, 'Q', -r * 0.12, r * 0.78, -r * 1.2, 0, 'Z'];
   shape(c, seedPath, a.color, 'rgba(20,10,4,0.28)', 0.5);
   oval(c, -r * 0.18, -r * 0.22, r * 0.44, r * 0.14, a.accent);
  }
 } else if (a.type === 'popboba') {
  c.globalAlpha = a.intact ? 0.92 : 0.84;
  if (_isMiniTop) {
   oval(c, 0, 0, r, r, a.color, 'rgba(255,255,255,0.45)', 0.7);
   oval(c, r * 0.22, r * 0.26, r * 0.42, r * 0.26, a.accent);
   oval(c, -r * 0.34, -r * 0.36, r * 0.3, r * 0.16, 'rgba(255,255,255,0.92)', null, 0, -0.58);
  } else {
   const canSprite = typeof a.palIdx === 'number' && a.palIdx >= 0 && _popbobaPalette[a.palIdx] && _popbobaPalette[a.palIdx][0] === a.color;
   const sp = canSprite ? _getToppingSprite('popboba_' + a.palIdx) : null;
   if (sp) {
    c.drawImage(sp, -r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
   } else {
    oval(c, 0, 0, r, r, radial(c, -r * 0.3, -r * 0.32, r * 1.28, a.accent, a.color, a.color), 'rgba(255,255,255,0.45)', 0.7);
    // Warm internal caustic glow opposite the light source.
    oval(c, r * 0.24, r * 0.28, r * 0.46, r * 0.28, radial(c, r * 0.24, r * 0.28, r * 0.48, 'rgba(255,255,240,0.68)', 'rgba(255,255,240,0)'));
    oval(c, -r * 0.34, -r * 0.36, r * 0.3, r * 0.16, 'rgba(255,255,255,0.92)', null, 0, -0.58);
   }
  }
 } else if (a.type === 'tapioca') {
  if (_isMiniTop) {
   oval(c, 0, 0, r, r, a.color, 'rgba(130,72,34,0.48)', 0.65);
   oval(c, r * 0.2, r * 0.26, r * 0.42, r * 0.22, 'rgba(182,112,56,0.42)');
   oval(c, -r * 0.33, -r * 0.35, r * 0.28, r * 0.15, 'rgba(255,242,226,0.88)', null, 0, -0.58);
   oval(c, r * 0.44, -r * 0.18, r * 0.11, r * 0.11, 'rgba(255,232,202,0.52)');
  } else {
   const sp = _getToppingSprite('tapioca');
   if (sp) {
    c.drawImage(sp, -r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
   } else {
    oval(c, 0, 0, r, r, radial(c, -r * 0.28, -r * 0.32, r * 1.32, '#8b4e28', a.color, '#160804'), 'rgba(130,72,34,0.42)', 0.65);
    oval(c, r * 0.22, r * 0.3, r * 0.45, r * 0.24, radial(c, r * 0.22, r * 0.3, r * 0.46, 'rgba(182,112,56,0.44)', 'rgba(182,112,56,0)'));
    oval(c, -r * 0.33, -r * 0.35, r * 0.28, r * 0.15, 'rgba(255,242,226,0.88)', null, 0, -0.58);
    oval(c, r * 0.44, -r * 0.18, r * 0.11, r * 0.11, 'rgba(255,232,202,0.52)');
   }
  }
 } else if (a.type === 'crumble') {
  shape(c, a.poly, _isMiniTop ? a.color : lin(c, -r, -r, r, r, a.accent, a.color, '#7a410b'), 'rgba(72,36,8,0.45)', 0.7);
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
   shape(c, a.poly, _isMiniTop ? colA : lin(c, -r, -r, r, r, colA, '#ffffff', colB), 'rgba(255,255,255,0.75)', 0.55);
  } else {
   const s = r * 1.12;
   shape(c, [0, -s, s * 0.28, -s * 0.28, s, 0, s * 0.28, s * 0.28, 0, s, -s * 0.28, s * 0.28, -s, 0, -s * 0.28, -s * 0.28, 'Z'], _isMiniTop ? colA : lin(c, -s, -s, s, s, colA, '#ffffff', colB));
  }
  oval(c, 0, 0, r * 0.22, r * 0.22, '#ffffff');
 } else if (a.type === 'seasalt') {
  c.globalAlpha = 0.88;
  shape(c, a.poly, _isMiniTop ? a.color : lin(c, -r, -r, r, r, '#ffffff', a.color, '#5bb9db'), 'rgba(235,253,255,0.9)', 0.75);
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
   c.globalAlpha = 0.26 * fade;
   oval(c, 0, 0, s.r * 1.45, s.r * 0.56, '#441f0c');
   c.globalAlpha = 0.42 * fade;
   oval(c, -s.r * 0.14, -s.r * 0.06, s.r * 0.96, s.r * 0.36, '#8d4c20');
   c.globalAlpha = 0.48 * fade;
   oval(c, -s.r * 0.28, -s.r * 0.14, s.r * 0.48, s.r * 0.14, 'rgba(255,228,188,0.8)');
  } else {
   c.globalAlpha = 0.42 * fade;
   oval(c, 0, 0, s.r, s.r * 0.88, s.color);
   c.globalAlpha = 0.36 * fade;
   oval(c, -s.r * 0.14, -s.r * 0.14, s.r * 0.66, s.r * 0.58, s.accent);
   c.globalAlpha = 0.68 * fade;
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

 // Rounded 2.5D glass jar body (offset shadow rect avoids expensive shadowBlur per frame).
 rect(t, -20, -10, 46, 52, 11, 'rgba(28,16,10,0.16)');
 rect(t, -23, -17, 46, 52, 11, lin(t, -23, -17, 23, 35, 'rgba(245,252,255,0.68)', 'rgba(214,234,244,0.32)', 'rgba(242,250,255,0.58)'));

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
  if (typeof t.setLineDash === 'function') t.setLineDash([3, 4]);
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
let miniPoolOrder=[],audioOptSet=false,isDevtoolsCached=null;
function isWechatDevtools(){
 if(!mini)return false;
 if(isDevtoolsCached!==null)return isDevtoolsCached;
 try{if(api&&api.getDeviceInfo&&api.getDeviceInfo().platform==='devtools'){isDevtoolsCached=true;return true}}catch(_){}
 try{if(api&&api.getSystemInfoSync&&api.getSystemInfoSync().platform==='devtools'){isDevtoolsCached=true;return true}}catch(_){}
 isDevtoolsCached=false;return false
}
function touchPoolMru(id){
 const i=miniPoolOrder.indexOf(id);
 if(i>=0)miniPoolOrder.splice(i,1);
 miniPoolOrder.push(id)
}
function destroyAudioPool(){
 for(let a of Object.values(bank))try{if(a.stop)a.stop();if(a.destroy)a.destroy()}catch(_){}
 bank={};miniPoolOrder=[]
}
const hasVibrate=!mini&&typeof navigator!=='undefined'&&typeof navigator.vibrate==='function';
const isIos=!mini&&typeof navigator!=='undefined'&&(/iPad|iPhone|iPod/.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1));
let iosSwitchEl=null,lastIosPulse=0;
const hapticKick={x:0,y:0,scale:0,ring:0,rx:216,ry:216};
function ensureIosSwitch(){
 if(mini||!isIos||typeof document==='undefined'||!document.body)return null;
 if(iosSwitchEl&&iosSwitchEl.isConnected)return iosSwitchEl;
 const lbl=document.createElement('label');
 lbl.setAttribute('aria-hidden','true');
 lbl.style.cssText='position:fixed;left:-9999px;top:-9999px;opacity:0;pointer-events:none';
 const inp=document.createElement('input');
 inp.type='checkbox';inp.setAttribute('switch','');
 lbl.appendChild(inp);document.body.appendChild(lbl);
 iosSwitchEl=inp;return iosSwitchEl
}
function touchHapticPulse(strength=.4){
 if(mini||!level)return;
 try{
  if(hasVibrate){navigator.vibrate(Math.round(5+clamp(strength)*14));return}
  if(isIos){
   const now=Date.now();
   if(now-lastIosPulse<45)return;
   lastIosPulse=now;
   const el=ensureIosSwitch();if(el)el.click()
  }
 }catch(_){}
}
function gamepadRumble(gain){
 try{
  if(mini||typeof navigator==='undefined'||typeof navigator.getGamepads!=='function')return;
  const pads=navigator.getGamepads()||[];
  for(let gp of pads){
   const act=gp&&gp.vibrationActuator;
   if(act&&typeof act.playEffect==='function'){
    act.playEffect('dual-rumble',{duration:Math.round(14+gain*22),strongMagnitude:clamp(gain*.72),weakMagnitude:clamp(gain*.92)})
   }
  }
 }catch(_){}
}
function synthHapticThump(gain){
 if(mini||!level)return;
 try{
  if(!context){
   const AC=window.AudioContext||window.webkitAudioContext;
   if(!AC)return;
   context=new AC()
  }
  if(context.state==='suspended')context.resume();
  const t=context.currentTime,g=clamp(gain,.1,1);
  const peak=clamp(g*([0,.16,.26,.38][level]||.26),.03,.42);
  const f0=64+g*22,dur=.018+g*.018;
  const osc=context.createOscillator(),lp=context.createBiquadFilter(),amp=context.createGain();
  osc.type='sine';osc.frequency.setValueAtTime(f0,t);osc.frequency.exponentialRampToValueAtTime(36,t+dur);
  lp.type='lowpass';lp.frequency.value=140;lp.Q.value=.7;
  amp.gain.setValueAtTime(.0008,t);
  amp.gain.linearRampToValueAtTime(peak,t+.0025);
  amp.gain.exponentialRampToValueAtTime(.0008,t+dur);
  osc.connect(lp);lp.connect(amp);amp.connect(context.destination);
  osc.start(t);osc.stop(t+dur+.006)
 }catch(_){}
}
function getHapticStatusText(){
 if(mini)return '手机短震已就绪，强度随设备而异。';
 if(hasVibrate)return '已启用：设备马达短震 + 体感脉冲（低频 + 画面微震）。';
 if(isIos)return '已启用：iPhone 线性马达（开关触感）+ 低频体感脉冲 + 画面微震。';
 try{
  const pads=(typeof navigator!=='undefined'&&typeof navigator.getGamepads==='function'&&navigator.getGamepads())||[];
  for(let gp of pads)if(gp&&gp.vibrationActuator)return '已启用：手柄震动 + 低频体感脉冲 + 画面微震。'
 }catch(_){}
 return '已启用：通用体感震动（低频脉冲 + 画面微震），所有浏览器均可体验。'
}
const soundChoices=['关','轻声','标准'];
let soundLevel=soundOn?(read('volume')==='2'?2:1):0;
const MATERIAL_PROFILES={
 shell:{rate:1.00,filterType:'peaking',freq:2800,Q:1.4,gainDb:2.5,accent:'wax'},
 snap:{rate:1.06,filterType:'highshelf',freq:2400,Q:.7,gainDb:3.0,accent:'crisp'},
 nut:{rate:.94,filterType:'peaking',freq:1450,Q:1.8,gainDb:2.5,accent:'crisp'},
 bite:{rate:1.02,filterType:'bandpass',freq:1900,Q:.8,gainDb:0,accent:'crisp'},
 pop:{rate:1.08,filterType:'peaking',freq:1150,Q:1.6,gainDb:2.0,accent:'slime'},
 fruit:{rate:.98,filterType:'peaking',freq:2200,Q:1.0,gainDb:1.5,accent:'slime'},
 puff:{rate:.96,filterType:'lowpass',freq:3200,Q:.7,gainDb:0,accent:'foam'},
 crust:{rate:.97,filterType:'peaking',freq:2100,Q:1.2,gainDb:2.5,accent:'crisp'},
 flake:{rate:1.10,filterType:'highshelf',freq:3100,Q:.7,gainDb:2.5,accent:'crisp'},
 carapace:{rate:.92,filterType:'peaking',freq:2500,Q:1.9,gainDb:3.0,accent:'wax'},
 ice:{rate:1.12,filterType:'highshelf',freq:3600,Q:.8,gainDb:3.5,accent:'crystal'},
 peel:{rate:1.03,filterType:'peaking',freq:1700,Q:1.1,gainDb:1.5,accent:'wax'},
 mochi:{rate:.90,filterType:'lowpass',freq:1950,Q:.9,gainDb:0,accent:'syrup'},
 milk:{rate:.93,filterType:'lowshelf',freq:420,Q:.7,gainDb:2.0,accent:'jelly'},
 squish:{rate:.95,filterType:'peaking',freq:980,Q:1.2,gainDb:2.0,accent:'slime'},
 pearl:{rate:1.14,filterType:'peaking',freq:2400,Q:1.7,gainDb:2.5,accent:'slime'},
 citrus:{rate:1.04,filterType:'highshelf',freq:2700,Q:.7,gainDb:2.0,accent:'sparkle'},
 yolk:{rate:.91,filterType:'lowshelf',freq:360,Q:.7,gainDb:2.2,accent:'syrup'},
 cream:{rate:.92,filterType:'lowpass',freq:2400,Q:.7,gainDb:0,accent:'syrup'},
 bread:{rate:.95,filterType:'lowpass',freq:2600,Q:.8,gainDb:0,accent:'foam'},
 crumb:{rate:1.09,filterType:'highshelf',freq:2900,Q:.7,gainDb:2.2,accent:'crisp'},
 stretch:{rate:.88,filterType:'peaking',freq:760,Q:1.4,gainDb:2.5,accent:'syrup'},
 juice:{rate:1.02,filterType:'peaking',freq:1850,Q:1.1,gainDb:1.5,accent:'slime'},
 honey:{rate:.89,filterType:'lowshelf',freq:380,Q:.7,gainDb:2.5,accent:'syrup'},
 tea:{rate:1.04,filterType:'peaking',freq:1650,Q:1.3,gainDb:1.5,accent:'sparkle'},
 fizz:{rate:1.16,filterType:'highshelf',freq:3900,Q:.7,gainDb:3.5,accent:'sparkle'},
 crystal:{rate:1.15,filterType:'highshelf',freq:4200,Q:.9,gainDb:4.0,accent:'crystal'},
 slime:{rate:.96,filterType:'peaking',freq:1120,Q:1.5,gainDb:2.8,accent:'slime'},
 foam:{rate:.94,filterType:'lowpass',freq:2800,Q:.6,gainDb:0,accent:'foam'},
 jelly:{rate:.97,filterType:'peaking',freq:640,Q:1.5,gainDb:2.5,accent:'jelly'},
 crisp:{rate:1.08,filterType:'peaking',freq:3100,Q:1.3,gainDb:3.2,accent:'crisp'},
 wax:{rate:1.01,filterType:'peaking',freq:1380,Q:2.0,gainDb:3.0,accent:'wax'},
 syrup:{rate:.87,filterType:'peaking',freq:720,Q:1.4,gainDb:2.8,accent:'syrup'},
 sparkle:{rate:1.18,filterType:'highshelf',freq:4500,Q:.8,gainDb:4.0,accent:'sparkle'}
};
function getAudioProfile(key){
 const base=MATERIAL_PROFILES[key]||{rate:1,filterType:'peaking',freq:1800,Q:.9,gainDb:0,accent:''};
 let mul=1;
 if(typeof diyState!=='undefined'&&diyState){
  if(diyState.viscosity===0)mul*=1.05;
  else if(diyState.viscosity===2)mul*=.92
 }
 if(typeof index==='number'&&Number.isFinite(index)){
  const h=((Math.imul(index+17,2654435761)>>>0)%1000)/1000;
  mul*=.97+h*.06
 }
 const rate=clamp(base.rate*mul,.72,1.38);
 const freq=Math.round(clamp(base.freq*(.96+.08*(mul-.92)/.2),180,9500));
 return {...base,rate,freq}
}
function synthMaterialAccent(accent,volume=1){
 if(mini||!soundOn||!accent||!context)return;
 try{
  const t=context.currentTime,vol=synthGain(clamp(volume*.26,.08,.34)),det=.94+Math.random()*.12;
  if(accent==='crystal'){
   for(let [f,d,a] of [[3480*det,.072,.62],[5210*det,.055,.38]]){
    let osc=context.createOscillator(),g=context.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol*a,t+.002);g.gain.exponentialRampToValueAtTime(.001,t+d);
    osc.connect(g);g.connect(context.destination);osc.start(t);osc.stop(t+d+.006)
   }
  }else if(accent==='slime'){
   let osc=context.createOscillator(),g=context.createGain();
   osc.type='sine';osc.frequency.setValueAtTime(360*det,t);osc.frequency.exponentialRampToValueAtTime(920*det,t+.038);
   g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol*.72,t+.004);g.gain.exponentialRampToValueAtTime(.001,t+.044);
   osc.connect(g);g.connect(context.destination);osc.start(t);osc.stop(t+.05)
  }else if(accent==='crisp'){
   let n=context.createBufferSource(),bp=context.createBiquadFilter(),g=context.createGain();
   n.buffer=synthNoise(.026);bp.type='bandpass';bp.frequency.value=3800*det;bp.Q.value=1.9;
   g.gain.setValueAtTime(vol*.82,t);g.gain.exponentialRampToValueAtTime(.001,t+.024);
   n.connect(bp);bp.connect(g);g.connect(context.destination);n.start(t);n.stop(t+.028)
  }else if(accent==='foam'){
   let n=context.createBufferSource(),bp=context.createBiquadFilter(),g=context.createGain();
   n.buffer=synthNoise(.062);bp.type='bandpass';bp.frequency.value=1450*det;bp.Q.value=.9;
   g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol*.56,t+.016);g.gain.exponentialRampToValueAtTime(.001,t+.058);
   n.connect(bp);bp.connect(g);g.connect(context.destination);n.start(t);n.stop(t+.064)
  }else if(accent==='jelly'){
   let osc=context.createOscillator(),lfo=context.createOscillator(),lg=context.createGain(),g=context.createGain();
   osc.type='sine';osc.frequency.setValueAtTime(165*det,t);
   lfo.frequency.value=19;lg.gain.value=22;lfo.connect(lg);lg.connect(osc.frequency);
   g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol*.68,t+.006);g.gain.exponentialRampToValueAtTime(.001,t+.086);
   osc.connect(g);g.connect(context.destination);osc.start(t);lfo.start(t);osc.stop(t+.092);lfo.stop(t+.092)
  }else if(accent==='wax'){
   let osc=context.createOscillator(),g=context.createGain();
   osc.type='triangle';osc.frequency.setValueAtTime(720*det,t);osc.frequency.exponentialRampToValueAtTime(340,t+.022);
   g.gain.setValueAtTime(vol*.58,t);g.gain.exponentialRampToValueAtTime(.001,t+.026);
   osc.connect(g);g.connect(context.destination);osc.start(t);osc.stop(t+.03)
  }else if(accent==='sparkle'){
   for(let [off,f,a] of [[0,4120*det,.42],[.018,5860*det,.28]]){
    let osc=context.createOscillator(),g=context.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(f,t+off);
    g.gain.setValueAtTime(.001,t+off);g.gain.linearRampToValueAtTime(vol*a,t+off+.003);g.gain.exponentialRampToValueAtTime(.001,t+off+.068);
    osc.connect(g);g.connect(context.destination);osc.start(t+off);osc.stop(t+off+.074)
   }
  }else if(accent==='syrup'){
   let n=context.createBufferSource(),bp=context.createBiquadFilter(),g=context.createGain();
   n.buffer=synthNoise(.024);bp.type='bandpass';bp.frequency.value=1180*det;bp.Q.value=3.2;
   g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol*.62,t+.004);g.gain.exponentialRampToValueAtTime(.001,t+.022);
   n.connect(bp);bp.connect(g);g.connect(context.destination);n.start(t);n.stop(t+.026)
  }
 }catch(_){}
}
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
 }else if(!audioOptSet&&api&&api.setInnerAudioOption){
 audioOptSet=true;
 try{api.setInnerAudioOption({obeyMuteSwitch:false})}catch(_){}
 }
 for(let key of new Set(['down','up',contactSound(),recipe.rub]))prepare(key,previous[key]===0?1:0)
 }catch(_){}
}
function prepare(key,variation){
 let id=key+(variation||'');
 if(bank[id]){if(mini)touchPoolMru(id);return bank[id]}
 if(mini){
 if(!api.createInnerAudioContext)return;
 while(miniPoolOrder.length>=10){
  let oldId=miniPoolOrder.shift(),old=bank[oldId];
  if(old)try{if(old.stop)old.stop();if(old.destroy)old.destroy()}catch(_){}
  delete bank[oldId]
 }
 let a=api.createInnerAudioContext();a.src='sound/'+key+(variation||'')+'.wav';
 if(a.onError)a.onError(()=>{});
 bank[id]=a;miniPoolOrder.push(id)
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
 const prof=getAudioProfile(key);
 if(mini){
 touchPoolMru(id);
 if(voice.paused===false&&voice.currentTime>0&&voice.currentTime<voice.duration-.012){
  try{if(voice.stop)voice.stop()}catch(_){}
 }
 voice.volume=gain;
 if('playbackRate' in voice)try{voice.playbackRate=prof.rate}catch(_){}
 if(voice.seek&&voice.currentTime>0)try{voice.seek(0)}catch(_){}
 voice.play()
 }else{
 let src=context.createBufferSource(),flt=context.createBiquadFilter(),g=context.createGain();
 src.buffer=voice;src.playbackRate.value=prof.rate;
 flt.type=prof.filterType;flt.frequency.value=prof.freq;flt.Q.value=prof.Q;
 if(prof.filterType==='peaking'||prof.filterType==='lowshelf'||prof.filterType==='highshelf')flt.gain.value=prof.gainDb;
 g.gain.value=gain;src.connect(flt);flt.connect(g);g.connect(context.destination);
 audioVoices.add(src);src.onended=()=>audioVoices.delete(src);src.start();
 if(prof.accent)synthMaterialAccent(prof.accent,volume)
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
 hapticKick.x=hapticKick.y=hapticKick.scale=hapticKick.ring=0;
 if(mini){
 for(let a of Object.values(bank))try{if(a.stop)a.stop()}catch(_){}
 }else{
 for(let a of audioVoices)try{a.stop()}catch(_){}
 audioVoices.clear();
 if(lastBuzz>0&&hasVibrate)try{navigator.vibrate(0)}catch(_){}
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
 // Tactile recoil impulse & ripple anchor for visual haptic feedback.
 let fx=216,fy=216;
 if(typeof fingers!=='undefined'&&fingers&&fingers.size>0){
  const fp=fingers.values().next().value;
  if(fp&&Number.isFinite(fp.x)&&Number.isFinite(fp.y)){fx=fp.x;fy=fp.y}
 }
 const ang=Math.atan2(fy-216,fx-216);
 const kickMag=gain*1.9;
 hapticKick.rx=fx;hapticKick.ry=fy;
 hapticKick.x=clamp(hapticKick.x+cos(ang)*kickMag*.55+(Math.random()-.5)*gain*.9,-2.5,2.5);
 hapticKick.y=clamp(hapticKick.y+sin(ang)*kickMag*.55+gain*1.05,-2.5,2.5);
 hapticKick.scale=max(hapticKick.scale,clamp(gain*.014,.003,.014));
 hapticKick.ring=max(hapticKick.ring,clamp(gain));
 if(mini){
  if(isWechatDevtools())return;
  const fail=()=>{if(!failed){failed=true;notify('设备暂不支持短震，保留音效和画面反馈')}};
  try{
   if(!api.vibrateShort)return fail();
   if(douyin)api.vibrateShort({fail});
   else api.vibrateShort({type:gain>.77?'heavy':gain>.42?'medium':'light',fail:()=>api.vibrateShort({fail})})
  }catch(_){fail()}
  return
 }
 // Browser 4-tier universal haptics: never set failed=true when vibrate is absent.
 if(hasVibrate){
  const ms=Math.round(6+gain*22);
  try{
   if(strength>.72)navigator.vibrate([ms,14,Math.round(ms*.55)]);
   else navigator.vibrate(ms)
  }catch(_){try{navigator.vibrate(ms)}catch(_2){}}
 }else{
  gamepadRumble(gain);
  synthHapticThump(gain)
 }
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
 mochi:[.23],milk:[.34],squish:[.37,.21],pearl:[.83,.4],citrus:[.59,.3],
 crystal:[.96,.62,.42,.22],slime:[.32,.18],foam:[.22,.14],jelly:[.46,.32,.18],
 crisp:[.86,.58,.36,.19],wax:[.98,.48],syrup:[.36,.24],sparkle:[.62,.34,.22,.16]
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
let baseInside=null,stuckShards=[],slimeSpecks=[],lastFuseInject=0;
const isMini=typeof mini!=='undefined'&&mini;
const B=isMini?N:S;
const MAX_SPECKS=isMini?110:240,MAX_SHARDS=isMini?44:76,MAX_SHARDS_SPLIT=isMini?52:84,MAX_PARTS=isMini?80:158,MAX_PARTS_CUSTOM=isMini?96:175;
let baseLayer=null,baseCtx=null,base432=null,base32=null,out32=null,bubbleSprite=null,ambientTimer=0;
const dirtyBlock=new Uint8Array(NN);
const customMedia=new Map();
let bagOpen=false,bagTearAnim=0,bagTearStart=0,tornFilm=null;
let bubbles=[],sparkles=[],jellyRipples=[],cameraFlash=0,cameraFlashed=false,cameraFlashPos={x:216,y:216};
let marble=null,lastClink=0,lastBubbleSpawn=0;
function isBagged(){return !bagOpen}
function getMeta(i){return (typeof extraMeta!=='undefined'&&extraMeta[i])||null}
function hasMarble(i){let m=getMeta(i);return !!(recipes[i]&&recipes[i].mode==='ramune')||!!(m&&m.marble)}
function hasSparkle(i){let m=getMeta(i);return !!(m&&m.sparkles)}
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
function getActiveDiy(id){
 let cm=customMedia.get(id);
 if(cm)return {...diyState,shellImg:cm.shellImg,innerImg:cm.innerImg};
 let m=getMeta(id);
 if(m&&m.series==='diy')return {...diyState,shellImg:null,innerImg:null};
 return {...diyState,shellHex:'',shellImg:null,innerImg:null}
}
function loadCustomSlimeMedia(id,shellImg,innerImg){
 customMedia.set(id,{shellImg:shellImg||null,innerImg:innerImg||null});
 if(id===index&&scene){
  rebuildDiyTextures();
  if(broken>0&&body&&rgba)rebuild(Date.now());
  wake()
 }
}
function parseCssColorRgb(col){
 if(!col)return [210,165,110];
 let m=String(col).match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
 if(m)return [+m[1],+m[2],+m[3]];
 let c=String(col).replace('#','').trim();
 if(/^[0-9a-fA-F]{6}$/.test(c))return c.match(/../g).map(x=>parseInt(x,16));
 return [210,165,110]
}
function spawnSlimeSpecks(x,y,r,g,b,count){
 let css='rgb('+(r|0)+','+(g|0)+','+(b|0)+')';
 for(let i=0;i<count;i++){
  if(slimeSpecks.length>=MAX_SPECKS)slimeSpecks.shift();
  let a=rand()*TAU,sp=range(.35,1.8);
  slimeSpecks.push({x:x+cos(a)*range(0,9),y:y+sin(a)*range(0,9),vx:cos(a)*sp,vy:sin(a)*sp,r:range(.85,2.3),color:css,alpha:range(.72,.92)})
 }
}
function refreshBase432(){
 if(!scene||!scene.food)return;
 if(!baseLayer){baseLayer=makeCanvas(B,B);baseLayer.width=B;baseLayer.height=B;baseCtx=baseLayer.getContext('2d')}
 baseCtx.clearRect(0,0,B,B);
 baseCtx.drawImage(scene.food.el,0,0,B,B);
 base432=baseCtx.getImageData(0,0,B,B).data;
 base32=new Uint32Array(base432.buffer)
}
function rebuildDiyTextures(){
 if(!scene||!scene.baseFood)return;
 let activeDiy=getActiveDiy(index);
 let hasShellMod=!!(activeDiy.shellImg||activeDiy.shellHex);
 if(hasShellMod||!scene.data||scene.diyApplied){
  if(typeof applyShellDiy==='function'){
   scene.data=applyShellDiy(scene.baseFood.el,scene.food,activeDiy)
  }else{
   let sw=scene.food.el.width,sh=scene.food.el.height;
   scene.food.c.save();scene.food.c.setTransform(1,0,0,1,0,0);
   scene.food.c.clearRect(0,0,sw,sh);
   scene.food.c.drawImage(scene.baseFood.el,0,0);
   scene.food.c.restore();
   scene.data=scene.food.c.getImageData(0,0,sw,sh).data
  }
  scene.diyApplied=hasShellMod
 }
 refreshBase432();
 if(broken>0&&out32&&base32){out32.set(base32);dirtyBlock.fill(0);bodyReady=false}
 if(baseInside){
  inside=(typeof applyInnerDiy==='function')?applyInnerDiy(baseInside,activeDiy):baseInside
 }
 if(stuckShards.length){
  let seen=new Set();
  for(let s of stuckShards){
   if(!s.tile||!s.img||s.reused||seen.has(s.tile.idx))continue;
   seen.add(s.tile.idx);
   let sp=buildShardSprite(s.tile);
   if(sp){if(s.img&&s.img.dispose)s.img.dispose();s.img=sp.img;s.w=sp.w;s.h=sp.h;s.ox=sp.ox;s.oy=sp.oy;s.cr=sp.cr;s.cg=sp.cg;s.cb=sp.cb}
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
 let swirlInject=patch.fillHex!==undefined&&patch.fillHex&&broken>0&&drops.length>0&&patch.shellHex===undefined&&patch.shellImg===undefined&&patch.innerImg===undefined;
 let texChanged=patch.shellHex!==undefined||patch.shellImg!==undefined||patch.innerImg!==undefined||(patch.fillHex!==undefined&&!swirlInject);
 if(swirlInject&&typeof injectColorDrops==='function'){
  injectColorDrops(216+range(-24,24),216+range(-20,20),hexToRgb(patch.fillHex),16,26);
  if(scene&&body&&rgba)rebuild(Date.now())
 }else if(texChanged&&scene){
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
function dropColorSwirl(hex){
 let rgb=hexToRgb(hex||diyState.fillHex||(items[index]&&items[index][5])||'f4a21d');
 let pts=[...fingers.values()];
 let cx=pts.length?pts[0].x:216+range(-28,28);
 let cy=pts.length?pts[0].y:216+range(-24,24);
 broken=max(broken,1);
 if(drops.length===0){
  expose(cx,cy,38,34,0,.85);
  if(hard)splitShell(cx,cy,32,1)
 }
 if(typeof injectColorDrops==='function')injectColorDrops(cx,cy,rgb,18,26);
 if(typeof trackPlaySession==='function')trackPlaySession();
 sfx('squish',.35);buzz(.32);
 if(scene&&body&&rgba)rebuild(Date.now());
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
 let nx=Math.ceil(S/step)+2,total=nx*nx,points=new Array(total);
 let pxs=new Float32Array(total),pys=new Float32Array(total),pws=new Float32Array(total);
 let pid=0;
 for(let j=-1;j<nx-1;j++)for(let i=-1;i<nx-1;i++,pid++){
  let px=(i+range(.1,.9))*step,py=(j+range(.09,.91))*step,pw=range(.74,1.25);
  pxs[pid]=px;pys[pid]=py;pws[pid]=pw;
  points[pid]={idx:pid,x:px,y:py,weight:pw,state:0,loose:false,minX:S,maxX:0,minY:S,maxY:0,cx:0,cy:0,count:0}
 }
 for(let k=0,y=0;y<S;y++){
  let row=floor(y/step)*nx;
  for(let x=0;x<S;x++,k++){
   let d=1e9,b=1e9,best=0,start=row+floor(x/step);
   for(let j=0;j<3;j++){
    let rs=start+j*nx;
    for(let i=0;i<3;i++){
     let id=rs+i,dx=x-pxs[id],dy=y-pys[id],r=dx*dx+dy*dy;
     if(r<d){b=d;d=r;best=id}else if(r<b)b=r
    }
   }
   cellIndexHi[k]=best;jointHi[k]=sqrt(b)-sqrt(d);
   let pt=points[best];
   shineSideHi[k]=pws[best]-.96;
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
 let sc=max(1,floor(D)),cv=makeCanvas(w*sc,h*sc);
 cv.width=w*sc;cv.height=h*sc;
 let cc=cv.getContext('2d'),imgData=cc.createImageData(w*sc,h*sc),out=imgData.data;
 let src=scene.data,sw=scene.food.el.width,sh=scene.food.el.height,tidx=tile.idx;
 let solid=0,sumR=0,sumG=0,sumB=0;
 for(let py=0;py<h*sc;py++){
  let ly=y0+py/sc,sy=clamp(floor(ly),0,S-1);
  let sv=clamp(ly*D,0,sh-1.001),sy0=sv|0,sty=sv-sy0,isty=1-sty;
  for(let px=0;px<w*sc;px++){
   let lx=x0+px/sc,sx=clamp(floor(lx),0,S-1);
   if(cellIndexHi[sy*S+sx]!==tidx)continue;
   // 4-tap premultiplied bilinear sampling from full Retina scene.data
   let su=clamp(lx*D,0,sw-1.001),sx0=su|0,stx=su-sx0,istx=1-stx;
   let q00=(sy0*sw+sx0)*4,q10=q00+4,q01=q00+sw*4,q11=q01+4;
   let w00=istx*isty,w10=stx*isty,w01=istx*sty,w11=stx*sty;
   let a00=src[q00+3],a10=src[q10+3],a01=src[q01+3],a11=src[q11+3];
   let aSum=a00*w00+a10*w10+a01*w01+a11*w11;
   if(aSum<42)continue;
   let invA=1/aSum;
   let r=(src[q00]*a00*w00+src[q10]*a10*w10+src[q01]*a01*w01+src[q11]*a11*w11)*invA;
   let g=(src[q00+1]*a00*w00+src[q10+1]*a10*w10+src[q01+1]*a01*w01+src[q11+1]*a11*w11)*invA;
   let b=(src[q00+2]*a00*w00+src[q10+2]*a10*w10+src[q01+2]*a01*w01+src[q11+2]*a11*w11)*invA;
   let edge=jointHi[sy*S+sx];
   // Smooth SDF anti-aliased boundary coverage — zero binary stair-step, zero white halo!
   let cov=clamp((edge+.25)/1.25,0,1);
   let outA=aSum*cov;
   if(outA<6)continue;
   solid++;sumR+=r;sumG+=g;sumB+=b;
   // Natural 3D shell-thickness edge shading derived purely from the shard's own color
   if(edge<1.9){
    let tRim=clamp(1-edge/1.9);
    let nx=lx-tile.cx,ny=ly-tile.cy,nd=hypot(nx,ny)||1;
    let lit=(nx*.65+ny*.75)/nd; // >0 bottom-right shadow, <0 top-left warm face
    let shade=lit>0?(1-tRim*.28):(.96+(1-tRim)*.04);
    r*=shade;g*=shade;b*=shade
   }
   let o=(py*w*sc+px)*4;
   out[o]=clamp(r,0,255);out[o+1]=clamp(g,0,255);out[o+2]=clamp(b,0,255);out[o+3]=clamp(outA,0,255)
  }
 }
 if(solid<24*sc)return null;
 cc.putImageData(imgData,0,0);
 return {img:cv,w,h,pad,ox:tile.cx-(x0+w*.5),oy:tile.cy-(y0+h*.5),cr:sumR/solid,cg:sumG/solid,cb:sumB/solid}
}
function spawnStuckShard(tile,impX=0,impY=0){
 if(stuckShards.length>=MAX_SHARDS)return;
 let dx=tile.cx-impX,dy=tile.cy-impY,dd=hypot(dx,dy)||1;
 if(isMini){
  if(!tile||!scene||!scene.data||tile.count<18)return;
  let src=scene.data,sw=scene.food.el.width,sh=scene.food.el.height;
  let sr=0,sg=0,sb=0,sa=0;
  for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
   let sx=clamp(floor((tile.cx+ox*4)*D),0,sw-1),sy=clamp(floor((tile.cy+oy*4)*D),0,sh-1);
   let q=(sy*sw+sx)*4,a=src[q+3];
   if(a<40)continue;
   sr+=src[q]*a;sg+=src[q+1]*a;sb+=src[q+2]*a;sa+=a
  }
  let cr=sa>0?sr/sa:210,cg=sa>0?sg/sa:165,cb=sa>0?sb/sa:110;
  let w=max(8,min(52,tile.maxX-tile.minX+2)),h=max(8,min(52,tile.maxY-tile.minY+2));
  let rx=w*.46,ry=h*.46,sides=5+floor(rand()*2),poly=[];
  for(let i=0;i<sides;i++){
   let a=i*TAU/sides+range(-.22,.22),rr=range(.72,1.08);
   poly.push(rx*rr*cos(a),ry*rr*sin(a))
  }
  poly.push('Z');
  let fillC='rgb('+(cr|0)+','+(cg|0)+','+(cb|0)+')';
  let rimC='rgb('+((cr*.72)|0)+','+((cg*.72)|0)+','+((cb*.72)|0)+')';
  stuckShards.push({
   tile,img:null,poly,fillC,rimC,x:tile.cx,y:tile.cy,
   vx:dx/dd*range(.6,2.1)+range(-.6,.6),
   vy:dy/dd*range(.6,2.1)+range(-.6,.6),
   rot:range(-.14,.14),vrot:range(-.04,.04),
   w,h,pad:0,ox:0,oy:0,sink:0,gooCoat:0,
   cr,cg,cb,grind:0,tier:0,scale:1,baseScale:1,alpha:1,reused:false
  });
  return
 }
 let sp=buildShardSprite(tile);
 if(!sp)return;
 stuckShards.push({
  tile,img:sp.img,x:tile.cx,y:tile.cy,
  vx:dx/dd*range(.6,2.1)+range(-.6,.6),
  vy:dy/dd*range(.6,2.1)+range(-.6,.6),
  rot:range(-.14,.14),vrot:range(-.04,.04),
  w:sp.w,h:sp.h,pad:sp.pad,ox:sp.ox,oy:sp.oy,sink:0,gooCoat:0,
  cr:sp.cr,cg:sp.cg,cb:sp.cb,grind:0,tier:0,scale:1,baseScale:1,alpha:1,reused:false
 })
}
function sampleSlimeVel(x,y){
 let gi=clamp(floor(x*.5),1,N-2),gj=clamp(floor(y*.5),1,N-2),k=gj*N+gi;
 let d=depth[k],vx=0,vy=0;
 if(d>.01){let invD=1/d;vx=velX[k]*invD;vy=velY[k]*invD}
 for(let p of fingers.values()){
  let dx=x-p.x,dy=y-p.y,sq=dx*dx+dy*dy;
  if(sq>8100)continue;
  let w=1-sqrt(sq)/90;w*=w;
  vx+=p.speedX*w*.45;vy+=p.speedY*w*.45;d+=w*p.depth*.5
 }
 _svOut.vx=vx;_svOut.vy=vy;_svOut.depth=d;
 return _svOut
}
let bodyReady=false,lastMiniDraw=0;
function clearAmbientTimer(){if(ambientTimer){clearTimeout(ambientTimer);ambientTimer=0}}
function startGame(id){
 clearAmbientTimer();lastMiniDraw=0;
 stretchStep=pairDistance=0;stopFeedback();fingers.clear();parts=[];ghosts=[];bubbles=[];sparkles=[];cameraFlash=0;cameraFlashed=false;bagTearAnim=0;bagTearStart=0;lastClink=lastBubbleSpawn=lastFuseInject=0;bodyReady=false;
 if(tornFilm&&tornFilm.el&&tornFilm.el.dispose)tornFilm.el.dispose();tornFilm=null;
 let disposed=new Set();
 for(let s of stuckShards)if(s.img&&s.img.dispose&&!disposed.has(s.img)){disposed.add(s.img);s.img.dispose()}
 stuckShards=[];slimeSpecks=[];jellyRipples=[];
 if(typeof clearToppings==='function')clearToppings();
 broken=opened=started=lastEmit=lastYield=snowTime=0;shake=dxBag=dyBag=angle=0;
 if(scene)for(let a of [scene.food,scene.baseFood,scene.back,scene.film])if(a&&a.el&&a.el.dispose)a.el.dispose();
 index=id;recipe=recipes[id];mode=recipe.mode;hard=hardModes.has(mode);
 let meta=getMeta(id);
 const bc=typeof BUILTIN_COUNT==='number'?BUILTIN_COUNT:300;
 if(id<bc){
  diyState.shellImg=null;diyState.innerImg=null;diyState.shellHex=''
 }else if(meta&&meta.series==='diy'){
  let cm=customMedia.get(id);
  diyState.shellHex='';diyState.shellImg=(cm&&cm.shellImg)||null;diyState.innerImg=(cm&&cm.innerImg)||null
 }
 bagOpen=(typeof noPouch!=='undefined')?noPouch.has(id):(id===26);
 scene=makeArt(id,D);scene.diyApplied=false;
 baseInside=interior(id);inside=baseInside;
 rebuildDiyTextures();
 scene.tiles=hard?shardMap():[];
 body=body||layer(1,B,B);rgba=rgba||pixels(body.c,B,B);
 if(!out32||out32.buffer!==rgba.data.buffer||out32.length!==B*B)out32=new Uint32Array(rgba.data.buffer);
 if(base32&&base32.length===out32.length)out32.set(base32);else rgba.data.fill(0);
 dirtyBlock.fill(0);
 fill=hexToRgb(diyState.fillHex||items[index][5]);
 marble=hasMarble(id)?{x:216,y:196,vx:0,vy:0,r:23,rot:0}:null;
 for(let f of [strain,cut,shearX,shearY,sink,stretchX,stretchY])f.fill(0);
 resetLiquid();
 if(marble){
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
 if(typeof trackPlaySession==='function')trackPlaySession()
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
 if(parts.length>MAX_PARTS)return;
 for(let i=0;i<n;i++){
 let t=rand()*TAU,d=r*range(.48,1.14),u=x+d*cos(t),v=y+d*sin(t),k=texel(u,v),s=scene.data;
 if(s[k+3]<100)continue;
 let color=dry?pick(['#bf7724','#ffdc82','#fff0bd','#a75b17']):'rgb('+s[k]+','+s[k+1]+','+s[k+2]+')';
 let [cr,cg,cb]=parseCssColorRgb(color);
 let darkC='rgb('+((cr*.68)|0)+','+((cg*.68)|0)+','+((cb*.68)|0)+')';
 let speed=range(1,4),sz=size*range(.28,1);
 let poly=[],count=3+floor(rand()*4);
 for(let j=0;j<count;j++){let a=j*TAU/count,rr=sz*range(.6,1.2);poly.push(rr*cos(a),rr*sin(a)*.78)}
 poly.push('Z');parts.push({x:u,y:v,vx:cos(t)*speed,vy:sin(t)*speed,t,spin:range(-.17,.17),color,darkC,poly,age:0,life:range(480,1160),stay:rand()<.49,sz})
 }
}
function fragmentsCustom(x,y,r,n,size,palette,ice=false){
 if(parts.length>MAX_PARTS_CUSTOM)return;
 for(let i=0;i<n;i++){
  let t=rand()*TAU,d=r*range(.25,1.08),u=x+d*cos(t),v=y+d*sin(t);
  let speed=range(1.2,4.4),sz=size*range(.32,1.08);
  let poly=[],count=ice?4:3+floor(rand()*4);
  for(let j=0;j<count;j++){let a=j*TAU/count+range(-.2,.2),rr=sz*range(.55,1.25);poly.push(rr*cos(a),rr*sin(a)*(ice?.88:.78))}
  poly.push('Z');
  let color=pick(palette),[cr,cg,cb]=parseCssColorRgb(color);
  let darkC='rgb('+((cr*.68)|0)+','+((cg*.68)|0)+','+((cb*.68)|0)+')';
  parts.push({x:u,y:v,vx:cos(t)*speed,vy:sin(t)*speed-(ice?.8:0),t,spin:range(-.21,.21),color,darkC,poly,age:0,life:range(520,1260),stay:rand()<.52,sz,ice})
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
 let discrete=['berries','tea','boba','honey','wine','fried','nuts','coconut','dumplings','halves','sticks','paw','tanghulu','ikura'].includes(mode)&&zones.length>0;
 let zr=z?z.r:r,zrY=z?z.rY:r;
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
 if((mode==='scallop'||mode==='crab')&&!opened&&!z&&zones.length>0)return;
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
 n=1;indent(x,y,zr*1.65,0,0,.81);
 if(mode==='coconut'){l=2;rad=16}
 break;
 case 'milk':case 'cake':
 n=first?1:0;break;
 case 'curd':case 'rice':case 'soup':
 n=expose(x,y,r*.85,r*.6,.4,.64);
 if(mode==='rice'&&x<208){l=0}else{l=mode==='soup'?10:4;rad=mode==='soup'?32:20}
 break;
 case 'citrus':
 if(!z){if(zones.length)return;n=expose(x,y,56,23,Math.atan2(y-216,x-216),.91);l=10;rad=22;break}
 if(z.burst)return;z.burst=true;
 n=expose(z.x,z.y,56,23,Math.atan2(z.y-216,z.x-216),.91);l=10;rad=22;break;
 case 'apple':n=expose(x,y,57,13,Math.atan2(y-216,x-216),.83);l=3;rad=14;break;
 case 'potato':
 n=expose(x,y,first?101:68,first?36:45,-.62,1);
 if(n>20)fragments(x,y,46,9,7);
 l=first?18:7;rad=24;dir=-.62;spread=1.3;break;
 case 'halves':n=expose(x,y,60,91,-.22,.75);l=21;rad=31;break;
 case 'nuts':n=splitShell(x,y,57,1,z);fragments(x,y,51,5,5);break;
 case 'tea':case 'boba':case 'wine':case 'honey':
 n=expose(x,y,zr*1.36,zrY*1.35,0,1);
 l=zr>20?10:4;rad=zr>20?23:13;delay=30;break;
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
 n=splitShell(x,y,zr*1.2,1,z)+expose(x,y,zr*1.1,zr*1.1,0,.95)+1;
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
 n=expose(x,y,zr*1.25,zrY*1.25,0,1)+1;
 l=9;rad=16;spread=3.14;delay=14;
 fragmentsCustom(x,y,zr*.9,6,4.5,['#ff8e2b','#ffbe5c','#e64f0c','#ffe6b0']);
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
 if(hasSparkle(index)&&mode!=='camera'&&mode!=='jelly')spawnSparkles(x,y,first?9:5,42,['#ffffff','#a6f4ff','#ffb3e6','#d5b0ff','#fff08c']);
 if(recipe&&recipe.hit==='crystal')spawnSparkles(x,y,first?8:4,36,['#f4feff','#b8f5ff','#7de8ff','#e3d7ff']);
 if(first||discrete||now-lastYield>154){
 feedback('crack',first||discrete?1:.6);lastYield=now;
 shake=hard?1.85:mode==='palm'?.96:.39
 }
}
function press(id,x,y,pressure=.5){
 if(x<18||x>414||y<18||y>414||fingers.size>=5||fingers.has(id))return;
 let now=Date.now();prime();
 if(typeof touchHapticPulse==='function')touchHapticPulse(.32);
 if(mode==='lotus'&&isBagged()&&y<68){toggleBag(true);return}
 feedback('press');
 fingers.set(id,{x,y,lx:x,ly:y,startX:x,startY:y,lastX:x,lastY:y,born:now,move:now,next:now+620,drag:0,pressure,depth:.08,open:false,vx:0,vy:0,speedX:0,speedY:0});
 if(marble){spawnBubbles(x,y,10,28,1.05);activeUntil=max(activeUntil,now+2800)}
 else if(isBagged()&&diyState.bubbles>0){spawnBubbles(x,y,diyState.bubbles>=2?9:4,24,diyState.bubbles>=2?1.08:.78);activeUntil=max(activeUntil,now+2200)}
 if(hasSparkle(index))spawnSparkles(x,y,4,26,['#ffffff','#a6f4ff','#ffb3e6','#d5b0ff','#fff08c']);
 if(recipe&&recipe.hit==='crystal')spawnSparkles(x,y,4,22,['#f4feff','#b8f5ff','#7de8ff','#e3d7ff']);
 if(recipe&&recipe.hit==='jelly'){if(jellyRipples.length>=6)jellyRipples.shift();jellyRipples.push({x,y,age:0,life:520,r0:16,r1:68})}
 lastMiniDraw=0;lastAction=now;wake()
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
 ghosts.push({...p,release:now});feedback('release');
 if(recipe&&recipe.hit==='jelly'){if(jellyRipples.length>=6)jellyRipples.shift();jellyRipples.push({x:p.x,y:p.y,age:0,life:560,r0:12,r1:76})}
 if(typeof touchHapticPulse==='function')touchHapticPulse(.18)
 }
 fingers.delete(id);lastMiniDraw=0;lastAction=now;wake()
}
function cancelAll(){
 clearAmbientTimer();fingers.clear();ghosts=[];stopFeedback();dxBag=dyBag=angle=shake=0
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
 if(marble&&dist>3){spawnBubbles(p.x,p.y,2,18,1.02);activeUntil=max(activeUntil,now+2600)}
 else if((mode==='jelly'||hasSparkle(index))&&dist>4&&rand()<(mode==='jelly'?.55:.42)){spawnSparkles(p.x,p.y,2,26,['#7af3f7','#c4b5fd','#ff9de2','#e6fbff','#fff08c'])}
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
 let nextParts=[];
 for(let a of parts){
  a.age+=dt;
  if(a.age<min(590,a.life)){
   a.x+=a.vx*h;a.y+=a.vy*h;
   let fr=(bagged?.88:.81)**h;
   a.vx*=fr;a.vy=a.vy*fr+(bagged?.095:.055)*h;a.t+=a.spin*h
  }
  if(!a.ice&&pts.length){
   let sv=sampleSlimeVel(a.x,a.y);
   if(sv.depth>.16){
    for(let p of pts){
     let dd=hypot(a.x-p.x,a.y-p.y);
     if(dd<54){
      a.fuse=(a.fuse||0)+(0.012+hypot(p.speedX,p.speedY)*.008)*p.depth*h;
      a.scale=max(.35,1-a.fuse*.55)
     }
    }
    if(a.fuse>=1){
     let [cr,cg,cb]=parseCssColorRgb(a.color);
     spawnSlimeSpecks(a.x,a.y,cr,cg,cb,2);
     if(typeof injectColorDrops==='function'&&now-lastFuseInject>55){lastFuseInject=now;injectColorDrops(a.x,a.y,[cr,cg,cb],1,14)}
     continue
    }
   }
  }
  if(bagged)confine(a,a.sz+2,h);
  else{
   let lo=16+a.sz*.4,hi=416-a.sz*.4;
   if(a.x<lo){a.x=lo;a.vx*=-.18}else if(a.x>hi){a.x=hi;a.vx*=-.18}
   if(a.y<lo){a.y=lo;a.vy*=-.18}else if(a.y>hi){a.y=hi;a.vy*=-.18}
  }
  if(a.stay||a.age<a.life)nextParts.push(a)
 }
 parts=nextParts;
 // Retina adhered crispy shards glide, grind finer, and fuse into glossy speckled slime!
 if(stuckShards.length){
  let visc=diyState.viscosity===undefined?1:diyState.viscosity;
  let grip=visc===2?.42:visc===1?.32:.2;
  let damp=(visc===2?.72:visc===1?.79:.86)**h;
  let nextShards=[];
  for(let s of stuckShards){
   let sv=sampleSlimeVel(s.x,s.y);
   if(sv.depth>.04||pts.length){
    s.vx+=(sv.vx-s.vx)*grip*h;
    s.vy+=(sv.vy-s.vy)*grip*h
   }
   let grindAdd=0;
   for(let p of pts){
    let dx=s.x-p.x,dy=s.y-p.y,dd=hypot(dx,dy);
    if(dd<62){
     let w=(1-dd/62)**2*p.depth;
     s.vx+=(p.speedX*.34+(dd>.2?dx/dd*.18:0))*w*h;
     s.vy+=(p.speedY*.34+(dd>.2?dy/dd*.18:0))*w*h;
     s.vrot+=((dx*p.speedY-dy*p.speedX)*.00085)*w*h;
     s.gooCoat=min(1,s.gooCoat+.018*h*p.depth);
     s.sink=min(1,s.sink+.02*h*p.depth);
     if(dd<58)grindAdd+=(.0045+hypot(p.speedX,p.speedY)*.0052)*p.depth*(sv.depth>.06?1.55:.85)*h
    }
   }
   s.grind+=grindAdd;
   s.vx*=damp;s.vy*=damp;s.vrot*=.84**h;
   s.x+=s.vx*h;s.y+=s.vy*h;s.rot+=s.vrot*h;
   let pad=max(s.w,s.h)*.32*(s.scale||1);
   if(bagged)confine(s,pad,h);
   else{
    let lo=20+pad*.5,hi=412-pad*.5;
    if(s.x<lo){s.x=lo;s.vx*=-.2}else if(s.x>hi){s.x=hi;s.vx*=-.2}
    if(s.y<lo){s.y=lo;s.vy*=-.2}else if(s.y>hi){s.y=hi;s.vy*=-.2}
   }
   if(s.tier===0&&s.grind>=.46){
    if(stuckShards.length+nextShards.length<MAX_SHARDS_SPLIT){
     let perp=s.rot+Math.PI*.5,off=max(4,s.w*.2);
     for(let side of [-1,1]){
      let sc2=range(.46,.58);
      nextShards.push({
       tile:s.tile,img:s.img,poly:s.poly,fillC:s.fillC,rimC:s.rimC,x:s.x+cos(perp)*off*side,y:s.y+sin(perp)*off*side,
       vx:s.vx+cos(perp)*side*range(.7,1.6),vy:s.vy+sin(perp)*side*range(.7,1.6),
       rot:s.rot+range(-.65,.65),vrot:range(-.1,.1),
       w:s.w,h:s.h,pad:s.pad,ox:s.ox,oy:s.oy,sink:min(1,s.sink+.18),gooCoat:min(1,s.gooCoat+.12),
       cr:s.cr,cg:s.cg,cb:s.cb,grind:0,tier:1,scale:sc2,baseScale:sc2,alpha:.96,reused:true
      })
     }
     continue
    }else{
     s.tier=1;s.grind=0;s.baseScale=.55;s.scale=.55
    }
   }else if(s.tier===1&&s.grind>=1){
    if(typeof injectColorDrops==='function'&&now-lastFuseInject>55){
     lastFuseInject=now;injectColorDrops(s.x,s.y,[s.cr,s.cg,s.cb],2,16)
    }
    spawnSlimeSpecks(s.x,s.y,s.cr,s.cg,s.cb,4+floor(rand()*3));
    continue
   }else if(s.tier===1&&s.grind>=.42){
    let u=clamp((s.grind-.42)/.58);
    s.alpha=1-u*.65;s.scale=max(.22,s.baseScale*(1-u*.45))
   }
   nextShards.push(s)
  }
  stuckShards=nextShards
 }
 if(slimeSpecks.length){
  let dampS=.84**h;
  for(let sp of slimeSpecks){
   let sv=sampleSlimeVel(sp.x,sp.y);
   if(sv.depth>.02||pts.length){sp.vx+=(sv.vx-sp.vx)*.36*h;sp.vy+=(sv.vy-sp.vy)*.36*h}
   sp.vx*=dampS;sp.vy*=dampS;sp.x+=sp.vx*h;sp.y+=sp.vy*h;
   if(bagged)confine(sp,sp.r+2,h);
   else{sp.x=clamp(sp.x,22,410);sp.y=clamp(sp.y,22,410)}
  }
 }
 if(typeof updateToppings==='function')updateToppings(now,dt,bagged,pts,sampleSlimeVel);
 // Ambient bubbles (ramune/marble fizz, snow, DIY fizzy pouch)
 if(bagged&&(marble||(mode==='snow'&&snowTime)||(diyState.bubbles>0&&(pts.length||now<activeUntil)))){
  let gap=marble?95:diyState.bubbles>=2?95:210;
  if(now-lastBubbleSpawn>gap&&bubbles.length<(marble?36:diyState.bubbles>=2?54:24)){
   lastBubbleSpawn=now;
   spawnBubbles(range(88,344),marble?range(290,362):range(316,362),marble||diyState.bubbles>=2?2:1,28,marble?1.05:diyState.bubbles>=2?1.08:.78)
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
 for(let jr of jellyRipples)jr.age+=dt;
 jellyRipples=jellyRipples.filter(jr=>jr.age<jr.life);
 if(cameraFlash>0)cameraFlash=max(0,cameraFlash-dt/380);
 if(bagTearAnim>0){
  bagTearAnim=max(0,1-(now-bagTearStart)/450);
  if(bagTearAnim===0&&tornFilm){if(tornFilm.el&&tornFilm.el.dispose)tornFilm.el.dispose();tornFilm=null}
 }
 if(marble){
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
 if(typeof hapticKick!=='undefined'&&hapticKick){
  let hd=Math.exp(-dt/42);
  hapticKick.x*=hd;hapticKick.y*=hd;hapticKick.scale*=hd;hapticKick.ring*=hd;
  if(hapticKick.ring<.002){hapticKick.x=hapticKick.y=hapticKick.scale=hapticKick.ring=0}
 }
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

function rebuildMini(now){
 let source=scene.data,output=rgba.data,w=scene.food.el.width,hSrc=scene.food.el.height,ratio=D;
 let snow=snowTime?clamp((now-snowTime-105)/570):0;
 let [red,green,blue]=fill;
 let egg=mode==='egg',bread=mode==='bun',nut=mode==='nuts',boba=mode==='boba'||mode==='tea',soft=recipe.flex>.8;
 let hasInnerImg=!!getActiveDiy(index).innerImg;
 let visc=diyState.viscosity===undefined?1:diyState.viscosity;
 let wetBoost=visc===0?.86:visc===2?1.18:1.05;
 let tiles=scene.tiles;
 if(!out32||out32.buffer!==output.buffer||out32.length!==B*B)out32=new Uint32Array(output.buffer);
 if(!bodyReady&&base32&&base32.length===out32.length){out32.set(base32);dirtyBlock.fill(0)}
 let minX=B,minY=B,maxX=0,maxY=0;
 let hasSnow=snow>0,bBase=base432,b32=base32,o32=out32;
 for(let y=8;y<B-8;y++){
  let ly=y<<1,rowOff=y*N;
  for(let x=8;x<B-8;x++){
   let k=rowOff+x,lx=x<<1,pi0=ly*S+lx;
   let active=hasSnow||depth[k]!==0||stretchX[k]!==0||stretchY[k]!==0||sink[k]!==0||cut[k]!==0;
   if(!active&&hard)active=tiles[cellIndexHi[pi0]].state!==0;
   if(!active){
    if(dirtyBlock[k]){
     o32[k]=b32[k];dirtyBlock[k]=0;
     if(x<minX)minX=x;if(x+1>maxX)maxX=x+1;
     if(y<minY)minY=y;if(y+1>maxY)maxY=y+1
    }
    continue
   }
   dirtyBlock[k]=1;
   if(x<minX)minX=x;if(x+1>maxX)maxX=x+1;
   if(y<minY)minY=y;if(y+1>maxY)maxY=y+1;
   let o=k<<2;
   let dx=stretchX[k],dy=stretchY[k];
   let u=lx+dx;if(u<2)u=2;else if(u>429)u=429;
   let v=ly+dy;if(v<2)v=2;else if(v>429)v=429;
   let pi=(v|0)*S+(u|0);
   let opening=cut[k],crack=0,light=1;
   if(hard){
    let cell=tiles[cellIndexHi[pi]];
    if(cell.state===2){
     opening=1;
     if(nut&&cell.weight<.96)opening=.12;
     else if((mode==='mint'||mode==='bar')&&cell.weight<.84)opening=.24
    }else if(cell.state===1){
     let edge=jointHi[pi],cr=1-edge*.88;
     if(cr>0)crack=cr*.34;
     light+=shineSideHi[pi]*.1
    }
    if(egg&&cell.state===2){
     if(tiles[cellIndexHi[pi-2]].state!==2||tiles[cellIndexHi[pi-S*2]].state!==2)light*=.78
    }
   }
   let z=depth[k],zMix=z,mixV=mixing[k],fm=foam[k],gl=gloss[k];
   if(hasSnow){
    let sxD=lx-216,syD=ly-216,t=(snow*297-sqrt(sxD*sxD+syD*syD)+fm*180)/46;
    if(t<0)t=0;else if(t>1)t=1;
    if(t>opening)opening=t;z+=t*(1+.65*gl)
   }
   let efRaw=(z+fm*(z*3<1?z*3:1)-.042)*3.75;
   let edgeFlow=efRaw<0?0:efRaw>1?1:efRaw;
   let wet=0,wr=0,wg=0,wb=0,ax=0,ay=0;
   if(edgeFlow>0){
    let pr=red,pg=green,pb=blue;
    if(zMix>.005){
     let invZ=1/(zMix>.001?zMix:.001);
     let sr=mixR[k]*invZ;if(sr<0)sr=0;else if(sr>255)sr=255;
     let sg=mixG[k]*invZ;if(sg<0)sg=0;else if(sg>255)sg=255;
     let sb=mixB[k]*invZ;if(sb<0)sb=0;else if(sb>255)sb=255;
     if(hasSnow){
      let sw=zMix/(z>.001?z:.001);if(sw>1)sw=1;
      pr=sr*sw+red*(1-sw);pg=sg*sw+green*(1-sw);pb=sb*sw+blue*(1-sw)
     }else{pr=sr;pg=sg;pb=sb}
    }
    let f=1.36/(.38+z*.3);
    ax=(depth[k+1]-depth[k-1])*f+.065*gl;
    ay=(depth[k+N]-depth[k-N])*f+.092*gl;
    let luma=(.85+.38*ax+.44*ay)/sqrt(1+ax*ax+ay*ay);
    if(luma<0)luma=0;else if(luma>1)luma=1;
    let l2=luma*luma,l4=l2*l2,l8=l4*l4,l16=l8*l8,l32=l16*l16,l64=l32*l32;
    let edgeFade=(edgeFlow-.12)/.44;if(edgeFade<0)edgeFade=0;else if(edgeFade>1)edgeFade=1;
    let mc=1-abs(z-.22)*4.4;if(mc<0)mc=0;
    let meniscus=mc*.14*edgeFade;
    let marble=mixV/(z>.01?z:.01);
    let pinpoint=l64*(.22+.12*marble+.08*gl);
    let oz=1-z;if(oz<0)oz=0;
    let shine=(l32*.76+pinpoint+l4*.12+meniscus+.08*oz+.02)*wetBoost;
    let val=.62+.4*luma+.16*marble+fm*.66+.09*gl;
    if(index===25)shine=.34+gl*.25;
    if(index===31||index===28||index===24)shine+=.16*marble;
    if(mode==='chicken'||mode==='tanghulu'||mode==='cornrib')shine+=.16;
    else if(mode==='melon'||mode==='ikura'||mode==='ramune')shine+=.2;
    else if(mode==='taro')shine+=.11;
    else if(mode==='jelly')shine+=.22+gl*.18;
    if(shine<0)shine=0;else if(shine>1)shine=1;
    shine*=edgeFade;
    let invS=1-shine;
    wr=pr*val*invS+255*shine;wg=pg*val*invS+253*shine;wb=pb*val*invS+242*shine;
    wet=edgeFlow;
    if(edgeFlow>.05&&edgeFlow<.42)light*=1-(edgeFlow-.05)*.22
   }
   let dent=sink[k],rel=(sink[k+1]-sink[k-1]+sink[k+N]-sink[k-N])*1.45;
   if(rel<-.22)rel=-.22;else if(rel>.26)rel=.26;
   let lm=1-dent*(bread?.29:soft?.18:.115)-rel-crack;
   light*=lm<.44?.44:lm>1.32?1.32:lm;
   let srcR=0,srcG=0,srcB=0,aSum=0;
   if(dx>-.08&&dx<.08&&dy>-.08&&dy<.08&&bBase){
    srcR=bBase[o];srcG=bBase[o+1];srcB=bBase[o+2];aSum=bBase[o+3]
   }else{
    let su=clamp(u*ratio,0,w-1.001),sv=clamp(v*ratio,0,hSrc-1.001);
    let sx0=su|0,sy0=sv|0,stx=su-sx0,sty=sv-sy0;
    let sw00=(1-stx)*(1-sty),sw10=stx*(1-sty),sw01=(1-stx)*sty,sw11=stx*sty;
    let q00=(sy0*w+sx0)*4,q10=q00+4,q01=q00+w*4,q11=q01+4;
    let a00=source[q00+3],a10=source[q10+3],a01=source[q01+3],a11=source[q11+3];
    aSum=a00*sw00+a10*sw10+a01*sw01+a11*sw11;
    if(aSum>.5){
     let invA=1/aSum;
     srcR=(source[q00]*a00*sw00+source[q10]*a10*sw10+source[q01]*a01*sw01+source[q11]*a11*sw11)*invA;
     srcG=(source[q00+1]*a00*sw00+source[q10+1]*a10*sw10+source[q01+1]*a01*sw01+source[q11+1]*a11*sw11)*invA;
     srcB=(source[q00+2]*a00*sw00+source[q10+2]*a10*sw10+source[q01+2]*a01*sw01+source[q11+2]*a11*sw11)*invA
    }
   }
   let a=aSum/255,cover=opening;
   if(!hard&&mode!=='potato'&&mode!=='spiral'&&mode!=='palm'&&!bread){
    cover=max(opening,mode==='fried'?1:mode==='berries'?.87:mode==='peach'?.91:1)
   }
   if(mode==='snow')cover=max(cover,snow);
   if(mode==='berries'||mode==='peach')cover=max(cover,.88);
   if(egg&&a<.66&&wet>0&&opened<2&&ly<282)wet*=.05;
   if(egg&&opened>1&&z>.27){
    let tile=tiles[cellIndexHi[pi]];
    if(tile&&tile.state===1&&ly>203&&z>.81&&tile.weight<1.17)tile.loose=true;
    if(tile&&tile.loose)cover=max(cover,clamp((z-.16)*2.7))
   }
   let blend=wet*(a>.55?cover:1);
   if((mode==='bar'||mode==='mint')&&opening<.3&&opening>0)blend*=.2;
   if(mode==='lotus')blend=0;
   let core=opening;
   if(egg&&core>.6&&stain[k]>.04)blend=max(blend,clamp(stain[k]*2.37));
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
    let shim=.5+.5*sin((lx+ly)*.08+now*.004);
    rr+=shim*18*core;gg+=cos((lx-ly)*.07)*.5*16*core;bb+=22*core
   }
   if(boba&&opening>0){rr-=opening*7;gg-=opening*9;bb-=opening*6}
   if(egg&&blend>.04){
    let gleam=max(0,.2*gl+.074*fm+.05)*blend;
    gg+=gleam*112;bb+=gleam*40
   }
   if(mode==='potato'&&opening>0){let grain=sin(.18*lx+.26*ly+gl*4)*7*opening;rr+=grain;gg+=grain}
   if(bread&&dent>.1){let grain=fm*165*dent;rr+=grain;gg+=grain;bb+=grain}
   output[o]=srcR*ink+rr;
   output[o+1]=srcG*ink+gg;
   output[o+2]=srcB*ink+bb;
   output[o+3]=max(aSum,255*blend)
  }
 }
 if(!bodyReady){
  body.c.putImageData(rgba,0,0);bodyReady=true
 }else if(maxX>minX&&maxY>minY){
  let rx=minX>0?minX-1:0,ry=minY>0?minY-1:0;
  let ex=maxX<B?maxX+1:B,ey=maxY<B?maxY+1:B;
  let rw=ex-rx,rh=ey-ry;
  if(rw*rh>=B*B*.65){
   body.c.putImageData(rgba,0,0)
  }else{
   try{
    let subIm=body.c.createImageData(rw,rh);
    let sub32=new Uint32Array(subIm.data.buffer);
    for(let row=0;row<rh;row++){
     let srcOff=(ry+row)*B+rx;
     sub32.set(o32.subarray(srcOff,srcOff+rw),row*rw)
    }
    body.c.putImageData(subIm,rx,ry)
   }catch(_){body.c.putImageData(rgba,0,0)}
  }
 }
}
function rebuild(now){
 let source=scene.data,output=rgba.data,w=scene.food.el.width,hSrc=scene.food.el.height,ratio=D;
 if(!broken&&!fingers.size&&!ghosts.length)return;
 stretchX.set(shearX);stretchY.set(shearY);sink.set(strain);
 for(let p of fingers.values())deform(p,p.depth);
 for(let p of ghosts){
 let elapsed=now-p.release;
 let f=mode==='bun'?Math.exp(-elapsed/246):mode==='jelly'?Math.exp(-elapsed/215)*cos(elapsed*.022):Math.exp(-elapsed/146)*cos(elapsed*.014);
 deform(p,p.depth*f)
 }
 if(B===N){rebuildMini(now);return}
 let snow=snowTime?clamp((now-snowTime-105)/570):0;
 let [red,green,blue]=fill;
 let egg=mode==='egg',bread=mode==='bun',nut=mode==='nuts',boba=mode==='boba'||mode==='tea',soft=recipe.flex>.8;
 let hasInnerImg=!!getActiveDiy(index).innerImg;
 let visc=diyState.viscosity===undefined?1:diyState.viscosity;
 let wetBoost=visc===0?.86:visc===2?1.18:1.05;
 let tiles=scene.tiles;
 if(!out32||out32.buffer!==output.buffer)out32=new Uint32Array(output.buffer);
 if(!bodyReady&&base32){out32.set(base32);dirtyBlock.fill(0)}
 let minX=S,minY=S,maxX=0,maxY=0;
 let hasSnow=snow>0,bBase=base432,b32=base32,o32=out32;
 for(let gy=8;gy<N-8;gy++){
  let y0=gy<<1,syOff=gy*N;
  for(let gx=8;gx<N-8;gx++){
   let k00=syOff+gx,k10=k00+1,k01=k00+N,k11=k01+1;
   let x0=gx<<1;
   let blockActive=hasSnow
    ||depth[k00]!==0||depth[k10]!==0||depth[k01]!==0||depth[k11]!==0
    ||stretchX[k00]!==0||stretchX[k10]!==0||stretchX[k01]!==0||stretchX[k11]!==0
    ||stretchY[k00]!==0||stretchY[k10]!==0||stretchY[k01]!==0||stretchY[k11]!==0
    ||sink[k00]!==0||sink[k10]!==0||sink[k01]!==0||sink[k11]!==0
    ||cut[k00]!==0||cut[k10]!==0||cut[k01]!==0||cut[k11]!==0;
   if(!blockActive&&hard){
    let r0=y0*S+x0,r1=r0+S;
    blockActive=tiles[cellIndexHi[r0]].state!==0||tiles[cellIndexHi[r0+1]].state!==0
     ||tiles[cellIndexHi[r1]].state!==0||tiles[cellIndexHi[r1+1]].state!==0
   }
   if(!blockActive){
    if(dirtyBlock[k00]){
     let r0=y0*S+x0,r1=r0+S;
     o32[r0]=b32[r0];o32[r0+1]=b32[r0+1];o32[r1]=b32[r1];o32[r1+1]=b32[r1+1];
     dirtyBlock[k00]=0;
     if(x0<minX)minX=x0;if(x0+2>maxX)maxX=x0+2;
     if(y0<minY)minY=y0;if(y0+2>maxY)maxY=y0+2
    }
    continue
   }
   dirtyBlock[k00]=1;
   if(x0<minX)minX=x0;if(x0+2>maxX)maxX=x0+2;
   if(y0<minY)minY=y0;if(y0+2>maxY)maxY=y0+2;
   let sdx0=stretchX[k00],sdx1=stretchX[k10],sdx2=stretchX[k01],sdx3=stretchX[k11];
   let sdy0=stretchY[k00],sdy1=stretchY[k10],sdy2=stretchY[k01],sdy3=stretchY[k11];
   let dp0=depth[k00],dp1=depth[k10],dp2=depth[k01],dp3=depth[k11];
   let mx0=mixing[k00],mx1=mixing[k10],mx2=mixing[k01],mx3=mixing[k11];
   let fm0=foam[k00],fm1=foam[k10],fm2=foam[k01],fm3=foam[k11];
   let gl0=gloss[k00],gl1=gloss[k10],gl2=gloss[k01],gl3=gloss[k11];
   let sk0=sink[k00],sk1=sink[k10],sk2=sink[k01],sk3=sink[k11];
   let mr0=mixR[k00],mr1=mixR[k10],mr2=mixR[k01],mr3=mixR[k11];
   let mg0=mixG[k00],mg1=mixG[k10],mg2=mixG[k01],mg3=mixG[k11];
   let mb0=mixB[k00],mb1=mixB[k10],mb2=mixB[k01],mb3=mixB[k11];
   let dGradX=depth[k00+1]-depth[k00-1],dGradY=depth[k00+N]-depth[k00-N];
   let relief=clamp((sink[k00+1]-sink[k00-1]+sink[k00+N]-sink[k00-N])*1.45,-.22,.26);
   for(let py=0;py<2;py++){
    let y=y0+py,rowOff=y*S;
    for(let px=0;px<2;px++){
     let x=x0+px,o=(rowOff+x)*4;
     let dx,dy,z,mixV,fm,gl,dent,srSum,sgSum,sbSum;
     if(py===0){
      if(px===0){dx=sdx0;dy=sdy0;z=dp0;mixV=mx0;fm=fm0;gl=gl0;dent=sk0;srSum=mr0;sgSum=mg0;sbSum=mb0}
      else{dx=(sdx0+sdx1)*.5;dy=(sdy0+sdy1)*.5;z=(dp0+dp1)*.5;mixV=(mx0+mx1)*.5;fm=(fm0+fm1)*.5;gl=(gl0+gl1)*.5;dent=(sk0+sk1)*.5;srSum=(mr0+mr1)*.5;sgSum=(mg0+mg1)*.5;sbSum=(mb0+mb1)*.5}
     }else{
      if(px===0){dx=(sdx0+sdx2)*.5;dy=(sdy0+sdy2)*.5;z=(dp0+dp2)*.5;mixV=(mx0+mx2)*.5;fm=(fm0+fm2)*.5;gl=(gl0+gl2)*.5;dent=(sk0+sk2)*.5;srSum=(mr0+mr2)*.5;sgSum=(mg0+mg2)*.5;sbSum=(mb0+mb2)*.5}
      else{dx=(sdx0+sdx1+sdx2+sdx3)*.25;dy=(sdy0+sdy1+sdy2+sdy3)*.25;z=(dp0+dp1+dp2+dp3)*.25;mixV=(mx0+mx1+mx2+mx3)*.25;fm=(fm0+fm1+fm2+fm3)*.25;gl=(gl0+gl1+gl2+gl3)*.25;dent=(sk0+sk1+sk2+sk3)*.25;srSum=(mr0+mr1+mr2+mr3)*.25;sgSum=(mg0+mg1+mg2+mg3)*.25;sbSum=(mb0+mb1+mb2+mb3)*.25}
     }
     let u=x+dx;if(u<2)u=2;else if(u>429)u=429;
     let v=y+dy;if(v<2)v=2;else if(v>429)v=429;
     let pi=(v|0)*S+(u|0);
     let ufx=u*.5,ufy=v*.5,ui=ufx|0,uy=ufy|0;
     let utx=ufx-ui,uty=ufy-uy,uitx=1-utx,uity=1-uty;
     let l00=uy*N+ui,l01=l00+N;
     let opening=cut[l00]*uitx*uity+cut[l00+1]*utx*uity+cut[l01]*uitx*uty+cut[l01+1]*utx*uty;
     let crack=0,light=1;
     if(hard){
      let cell=tiles[cellIndexHi[pi]];
      if(cell.state===2){
       opening=1;
       if(nut&&cell.weight<.96)opening=.12;
       else if((mode==='mint'||mode==='bar')&&cell.weight<.84)opening=.24
      }else if(cell.state===1){
       let edge=jointHi[pi],cr=1-edge*.88;
       if(cr>0)crack=cr*.34;
       light+=shineSideHi[pi]*.1
      }
      if(egg&&cell.state===2){
       if(tiles[cellIndexHi[pi-2]].state!==2||tiles[cellIndexHi[pi-S*2]].state!==2)light*=.78
      }
     }
     let zMix=z;
     if(hasSnow){
      let sxD=x-216,syD=y-216,t=(snow*297-sqrt(sxD*sxD+syD*syD)+fm*180)/46;
      if(t<0)t=0;else if(t>1)t=1;
      if(t>opening)opening=t;z+=t*(1+.65*gl)
     }
     let efRaw=(z+fm*(z*3<1?z*3:1)-.042)*3.75;
     let edgeFlow=efRaw<0?0:efRaw>1?1:efRaw;
     let wet=0,wr=0,wg=0,wb=0,ax=0,ay=0;
     if(edgeFlow>0){
      let pr=red,pg=green,pb=blue;
      if(zMix>.005){
       let invZ=1/(zMix>.001?zMix:.001);
       let sr=srSum*invZ;if(sr<0)sr=0;else if(sr>255)sr=255;
       let sg=sgSum*invZ;if(sg<0)sg=0;else if(sg>255)sg=255;
       let sb=sbSum*invZ;if(sb<0)sb=0;else if(sb>255)sb=255;
       if(hasSnow){
        let sw=zMix/(z>.001?z:.001);if(sw>1)sw=1;
        pr=sr*sw+red*(1-sw);pg=sg*sw+green*(1-sw);pb=sb*sw+blue*(1-sw)
       }else{pr=sr;pg=sg;pb=sb}
      }
      let f=1.36/(.38+z*.3);
      ax=dGradX*f+.065*gl;
      ay=dGradY*f+.092*gl;
      let luma=(.85+.38*ax+.44*ay)/sqrt(1+ax*ax+ay*ay);
      if(luma<0)luma=0;else if(luma>1)luma=1;
      let l2=luma*luma,l4=l2*l2,l8=l4*l4,l16=l8*l8,l32=l16*l16,l64=l32*l32;
      let edgeFade=(edgeFlow-.12)/.44;if(edgeFade<0)edgeFade=0;else if(edgeFade>1)edgeFade=1;
      let mc=1-abs(z-.22)*4.4;if(mc<0)mc=0;
      let meniscus=mc*.14*edgeFade;
      let marble=mixV/(z>.01?z:.01);
      let pinpoint=l64*(.22+.12*marble+.08*gl);
      let oz=1-z;if(oz<0)oz=0;
      let shine=(l32*.76+pinpoint+l4*.12+meniscus+.08*oz+.02)*wetBoost;
      let val=.62+.4*luma+.16*marble+fm*.66+.09*gl;
      if(index===25)shine=.34+gl*.25;
      if(index===31||index===28||index===24)shine+=.16*marble;
      if(mode==='chicken'||mode==='tanghulu'||mode==='cornrib')shine+=.16;
      else if(mode==='melon'||mode==='ikura'||mode==='ramune')shine+=.2;
      else if(mode==='taro')shine+=.11;
      else if(mode==='jelly')shine+=.22+gl*.18;
      if(shine<0)shine=0;else if(shine>1)shine=1;
      shine*=edgeFade;
      let invS=1-shine;
      wr=pr*val*invS+255*shine;wg=pg*val*invS+253*shine;wb=pb*val*invS+242*shine;
      wet=edgeFlow;
      if(edgeFlow>.05&&edgeFlow<.42)light*=1-(edgeFlow-.05)*.22
     }
     let lm=1-dent*(bread?.29:soft?.18:.115)-relief-crack;
     light*=lm<.44?.44:lm>1.32?1.32:lm;
     let srcR=0,srcG=0,srcB=0,aSum=0;
     if(dx>-.05&&dx<.05&&dy>-.05&&dy<.05&&bBase){
      srcR=bBase[o];srcG=bBase[o+1];srcB=bBase[o+2];aSum=bBase[o+3]
     }else{
      let su=clamp(u*ratio,0,w-1.001),sv=clamp(v*ratio,0,hSrc-1.001);
      let sx0=su|0,sy0=sv|0,stx=su-sx0,sty=sv-sy0;
      let sw00=(1-stx)*(1-sty),sw10=stx*(1-sty),sw01=(1-stx)*sty,sw11=stx*sty;
      let q00=(sy0*w+sx0)*4,q10=q00+4,q01=q00+w*4,q11=q01+4;
      let a00=source[q00+3],a10=source[q10+3],a01=source[q01+3],a11=source[q11+3];
      aSum=a00*sw00+a10*sw10+a01*sw01+a11*sw11;
      if(aSum>.5){
       let invA=1/aSum;
       srcR=(source[q00]*a00*sw00+source[q10]*a10*sw10+source[q01]*a01*sw01+source[q11]*a11*sw11)*invA;
       srcG=(source[q00+1]*a00*sw00+source[q10+1]*a10*sw10+source[q01+1]*a01*sw01+source[q11+1]*a11*sw11)*invA;
       srcB=(source[q00+2]*a00*sw00+source[q10+2]*a10*sw10+source[q01+2]*a01*sw01+source[q11+2]*a11*sw11)*invA
      }
     }
     let a=aSum/255;
     let cover=opening;
     if(!hard&&mode!=='potato'&&mode!=='spiral'&&mode!=='palm'&&!bread){
      cover=max(opening,mode==='fried'?1:mode==='berries'?.87:mode==='peach'?.91:1)
     }
     if(mode==='snow')cover=max(cover,snow);
     if(mode==='berries'||mode==='peach')cover=max(cover,.88);
     if(egg&&a<.66&&wet>0&&opened<2&&y<282)wet*=.05;
     if(egg&&opened>1&&z>.27){
      let tile=tiles[cellIndexHi[pi]];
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
     if(boba&&opening>0){rr-=opening*7;gg-=opening*9;bb-=opening*6}
     if(egg&&blend>.04){
      let gleam=max(0,.2*gl+.074*fm+.05)*blend;
      gg+=gleam*112;bb+=gleam*40
     }
     if(mode==='potato'&&opening>0){let grain=sin(.18*x+.26*y+gl*4)*7*opening;rr+=grain;gg+=grain}
     if(bread&&dent>.1){let grain=fm*165*dent;rr+=grain;gg+=grain;bb+=grain}
     output[o]=srcR*ink+rr;
     output[o+1]=srcG*ink+gg;
     output[o+2]=srcB*ink+bb;
     output[o+3]=max(aSum,255*blend)
    }
   }
  }
 }
 if(!bodyReady){
  body.c.putImageData(rgba,0,0);bodyReady=true
 }else if(maxX>minX&&maxY>minY){
  let rx=max(0,minX-1),ry=max(0,minY-1),rw=min(S,maxX+1)-rx,rh=min(S,maxY+1)-ry;
  try{body.c.putImageData(rgba,0,0,rx,ry,rw,rh)}catch(_){body.c.putImageData(rgba,0,0)}
 }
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
 if(isMini){
  c.globalAlpha*=.34;
  oval(c,x,y,46,44,'#5a3114');
  c.globalAlpha=clamp(force)*.58;
  shape(c,[x-16,y+16,'Q',x+6,y+28,x+28,y+10],null,'#fffef5',2.2);
  c.restore();return
 }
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
 if(isMini){
  let total=0;
  for(let k=0;k<4;k++){
   let load=max(walls[k].stretch,edgeLoad[k]);
   for(let p of fingers.values()){
    let gap=[p.y-52,380-p.x,380-p.y,p.x-50][k];
    load=max(load,clamp(1-gap/69)*p.depth)
   }
   if(load<.02)continue;
   total+=load;
   c.save();c.globalAlpha=load*.62;
   trace(c,20,k,k+1,10);paint(c,null,'#fffdf7b0',6);
   trace(c,25,k,k+1,10);paint(c,null,'#ffffffd4',1.8);
   c.restore()
  }
  if(drops.length||total>.05){
   c.save();c.globalAlpha=clamp(.14+total*.16,0,.38);
   shape(c,[96,264,'Q',212,172,332,126],null,'#fffdf4',3.2);
   shape(c,[114,296,'Q',226,226,338,162],null,'#fffef9',1.6);
   c.restore()
  }
  return
 }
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
function drawSlimeSpecks(c){
 if(!slimeSpecks.length)return;
 c.save();
 for(let sp of slimeSpecks){
  c.globalAlpha=sp.alpha;
  oval(c,sp.x,sp.y,sp.r,sp.r*.88,sp.color)
 }
 c.restore()
}
function drawStuckShards(c){
 if(!stuckShards.length)return;
 c.save();
 for(let s of stuckShards){
  let scSz=s.scale===undefined?1:s.scale,al=s.alpha===undefined?1:s.alpha;
  local(c,s.x,s.y,s.rot,()=>{
   if(scSz!==1)c.scale(scSz,scSz);
   let ox=-s.w*.5-s.ox,oy=-s.h*.5-s.oy;
   let lift=(1-s.sink)*1.8;
   c.globalAlpha=.14*al;
   oval(c,1.9,2.8+lift,s.w*.46,s.h*.37,'#211006');
   c.globalAlpha=.24*al;
   oval(c,1.1,1.6+lift*.8,s.w*.38,s.h*.3,'#2b1608');
   c.globalAlpha=al;
   if(s.img){
    c.drawImage(s.img,ox,oy,s.w,s.h)
   }else if(s.poly){
    shape(c,s.poly,s.fillC,s.rimC,.95)
   }
   if(s.gooCoat>.08){
    let sc=(typeof sampleSlimeColor==='function')?sampleSlimeColor(s.x,s.y):fill;
    let ga=clamp(.32+s.gooCoat*.16,0,.48);
    c.globalAlpha=al*s.gooCoat*.74;
    oval(c,0,0,s.w*.35,s.h*.29,'rgba('+(sc[0]|0)+','+(sc[1]|0)+','+(sc[2]|0)+','+ga+')');
    c.globalAlpha=al*min(.42,s.gooCoat*.36);
    shape(c,[-s.w*.18,-s.h*.08,'Q',-s.w*.02,-s.h*.2,s.w*.14,-s.h*.06],null,'#fffaf0',1.15)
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
 let sc=(typeof sampleSlimeColor==='function')?sampleSlimeColor((x+u)*.5,(y+v)*.5):fill;
 if(drops.length>0||diyState.fillHex||syrup)col='rgba('+(sc[0]|0)+','+(sc[1]|0)+','+(sc[2]|0)+','+(visc===2?.88:.78)+')';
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
function ensureBubbleSprite(){
 if(bubbleSprite||typeof makeCanvas!=='function')return bubbleSprite;
 try{
  let cv=makeCanvas(32,32);cv.width=32;cv.height=32;
  let cc=cv.getContext('2d');
  oval(cc,16,16,13,13,radial(cc,11.8,11.8,15,'#ffffffd4','#c4f6ff40','#8ee3fa1c'),'#eefeffcc',1.6);
  oval(cc,11.6,11.6,3.9,2.8,'#ffffffeb',null,0,-.6);
  bubbleSprite=cv
 }catch(_){bubbleSprite=null}
 return bubbleSprite
}
function drawBubbles(c){
 if(!bubbles.length)return;
 c.save();
 if(isMini){
  for(let b of bubbles){
   let fade=clamp(min(b.age/140,(b.life-b.age)/420));
   c.globalAlpha=fade*.8;
   oval(c,b.x,b.y,b.r,b.r,'#d4f8ff32','#eefeffcc',.9);
   oval(c,b.x-b.r*.34,b.y-b.r*.34,b.r*.28,b.r*.22,'#ffffffeb')
  }
  c.restore();return
 }
 let sp=ensureBubbleSprite();
 if(sp){
  for(let b of bubbles){
   let fade=clamp(min(b.age/140,(b.life-b.age)/420));
   let sz=b.r*2.46;
   c.globalAlpha=fade*.86;
   c.drawImage(sp,b.x-sz*.5,b.y-sz*.5,sz,sz)
  }
 }else{
  for(let b of bubbles){
   let fade=clamp(min(b.age/140,(b.life-b.age)/420));
   c.globalAlpha=fade*.86;
   oval(c,b.x,b.y,b.r,b.r,'#c4f6ff44','#eefeffcc',.9);
   oval(c,b.x-b.r*.34,b.y-b.r*.34,b.r*.3,b.r*.22,'#ffffffeb',null,0,-.6)
  }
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
function drawDarkGlow(c,now){
 let pulse=.5+.5*sin(now*.0026);
 let [r,g,b]=fill||[122,243,247];
 c.save();
 c.globalCompositeOperation='lighter';
 oval(c,216,214,164+pulse*18,158+pulse*16,radial(c,216,208,176+pulse*16,'rgba('+r+','+g+','+b+','+(.22+pulse*.14)+')','rgba(164,132,255,'+(.12+pulse*.09)+')','rgba('+r+','+g+','+b+',0)'));
 c.restore()
}
function pressureClip(c){
 const segs=isMini?10:68;
 c.beginPath();
 for(let k=0;k<4;k++){
 let wall=walls[k];
 for(let i=0;i<=segs;i++){
 let [x,y]=edge(k,i/segs),pos=k%2?y:x;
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
 let kx=(typeof hapticKick!=='undefined'&&level>0)?clamp(hapticKick.x,-2.5,2.5):0;
 let ky=(typeof hapticKick!=='undefined'&&level>0)?clamp(hapticKick.y,-2.5,2.5):0;
 let ks=(typeof hapticKick!=='undefined'&&level>0)?(1+hapticKick.scale):1;
 c.save();c.translate(216+dxBag+kx+shake*sin(now*.19),216+dyBag+ky+shake*cos(now*.14));c.rotate(angle);
 c.scale(ks,ks);
 if(fingers.size>=2){
 let [a,b]=fingers.values(),x=a.x-b.x,y=a.y-b.y;
 let stretch=clamp((hypot(x,y)-hypot(a.startX-b.startX,a.startY-b.startY))*.0004,-.052,.052),tilt=Math.atan2(y,x);
 c.rotate(tilt);c.scale(1+stretch,1-stretch*.66);c.rotate(-tilt)
 }
 c.scale(1+squeeze*.009+(edgeLoad[1]+edgeLoad[3])*.016,1-squeeze*.013+(edgeLoad[0]+edgeLoad[2])*.014);c.translate(-216,-216);
 let bagged=isBagged();
 if(bagged||index===0)c.drawImage(scene.back.el,0,0,S,S);
 let metaNow=getMeta(index),isDarkBg=typeof darkItems!=='undefined'&&darkItems.has(index);
 if(index===41||(metaNow&&metaNow.decor==='octopus'))drawJellyAura(c,now);
 else if(isDarkBg)drawDarkGlow(c,now);
 c.save();
 if(bagged)pressureClip(c)
 c.drawImage((bodyReady&&(broken||fingers.size||ghosts.length))?body.el:scene.food.el,0,0,S,S);
 drawSlimeSpecks(c);
 drawStuckShards(c);
 strands(c);
 for(let a of parts){
 local(c,a.x,a.y,a.t,()=>{
 let ps=a.scale===undefined?1:a.scale;
 if(ps!==1)c.scale(ps,ps);
 c.globalAlpha=(a.stay?.92:clamp((a.life-a.age)/310))*(a.ice?.84:1);
 let r=a.sz;
 if(a.ice){
  shape(c,a.poly,a.color,'rgba(165,228,248,.62)',.7)
 }else{
  let dc=a.darkC;
  if(!dc){let [cr,cg,cb]=parseCssColorRgb(a.color);dc=a.darkC='rgb('+((cr*.68)|0)+','+((cg*.68)|0)+','+((cb*.68)|0)+')'}
  shape(c,a.poly,a.color,dc,.65)
 }
 })
 }
 if(typeof drawToppings==='function')drawToppings(c,now);
 if(marble)drawMarble(c);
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
 if(jellyRipples.length){
  c.save();
  for(let jr of jellyRipples){
   let p=clamp(jr.age/jr.life),ease=1-(1-p)*(1-p),wob=sin(p*12)*.055*(1-p);
   let rx=(jr.r0+(jr.r1-jr.r0)*ease)*(1+wob),ry=(jr.r0+(jr.r1-jr.r0)*ease)*(1-wob);
   c.globalAlpha=(1-p)*.42;
   oval(c,jr.x,jr.y,rx,ry,null,isDarkBg?'#a8fbff':'#fff8f2',1.8*(1-p)+.5);
   c.globalAlpha=(1-p)*.18;
   oval(c,jr.x,jr.y,rx*.68,ry*.68,null,isDarkBg?'#d4c2ff':'#ffffff',1.1)
  }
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
 if(typeof hapticKick!=='undefined'&&level>0&&hapticKick.ring>.05){
  let e=1-hapticKick.ring;
  t.save();t.globalAlpha=hapticKick.ring*.46;
  oval(t,hapticKick.rx,hapticKick.ry,14+e*44,14+e*44,null,isDark?'#7af3f7':'#fff6e2',1.8*hapticKick.ring+.6);
  t.restore()
 }
 if(typeof drawShaker==='function')drawShaker(t,now)
}
function isTouchLayerEmpty(now){
 return !fingers.size&&!ghosts.length&&!(typeof hapticKick!=='undefined'&&level>0&&hapticKick.ring>.05)&&!(typeof activeTopping!=='undefined'&&activeTopping)&&!(typeof shakerState!=='undefined'&&now<shakerState.burstUntil)
}
let ticking=false;
function wake(){clearAmbientTimer();if(!ticking){ticking=true;requestAnimationFrame(frame)}}
function frame(){
 ticking=false;if(!playing())return;
 let now=Date.now(),dt=clamp(now-lastFrame,1,44);lastFrame=now;
 let shardsMoving=stuckShards.some(s=>abs(s.vx)+abs(s.vy)>.05);
 let topActive=typeof hasActiveToppings==='function'&&hasActiveToppings();
 let isDarkFrame=typeof darkItems!=='undefined'&&darkItems.has(index);
 let kickActive=typeof hapticKick!=='undefined'&&hapticKick.ring>.04;
 let marbleMoving=!!(marble&&(abs(marble.vx)+abs(marble.vy)>.05));
 let activeMotion=fingers.size||ghosts.length||pending.length||pockets.length||bubbles.length||sparkles.length||jellyRipples.length||cameraFlash>0||bagTearAnim>0||marbleMoving||shardsMoving||topActive||kickActive||now<activeUntil||now-lastAction<1420;
 let ambientOnly=!activeMotion&&(isDarkFrame||mode==='jelly');
 if(activeMotion){
  if(isMini&&now-lastMiniDraw<28){wake();return}
  lastMiniDraw=now;
  update(now,dt);redraw(now);wake()
 }else if(ambientOnly){
  redraw(now);
  ambientTimer=setTimeout(()=>{ambientTimer=0;if(playing())wake()},isMini?80:55)
 }else{
  update(now,dt);redraw(now)
 }
}

const info=api.getWindowInfo?api.getWindowInfo():api.getSystemInfoSync(),W=info.windowWidth||info.screenWidth,H=info.windowHeight||info.screenHeight;
const safe=info.safeArea||{},ratio=min(2,info.pixelRatio||1);
let topInset=safe.top||info.statusBarHeight||0,lower=max(0,H-(safe.bottom||H));
try{topInset=max(topInset,api.getMenuButtonBoundingClientRect().bottom||0)}catch(_){}
screenCanvas.width=Math.round(W*ratio);screenCanvas.height=Math.round(H*ratio);
const ui=screenCanvas.getContext('2d'),U=min(W/S,(H-topInset-lower)/753),origin=(W-U*S)*.5,top=topInset/U,h=(H-lower-topInset)/U;
const cy=top+h*.48,hy=top+max(54,h*.087),fy=top+h-45,gy=cy+min(266,(fy-cy+178)*.5);
const ink='#3b2417',green='#185449',paperColor='#fff9e9',dw=Math.round(min(540,W*1.1)),dh=Math.round(dw*H/max(1,W)),desk=layer(1,dw,dh);
let screenMode='play',hidden=false,tab=0,scroll=0,controls=new Map(),pressed='',thumbs=new Map(),longTimer,deskDark=false,deskDarkBuf=null;
D=1.5;
ui.scale(ratio*U,ratio*U);ui.translate(origin/U,0);ui.lineJoin='round';ui.lineCap='round';
function isDark(){return typeof darkItems!=='undefined'&&darkItems.has(index)}
function getW2Order(){return typeof wave2Order!=='undefined'?wave2Order:Array.from({length:min(18,max(0,items.length-24))},(_,i)=>24+i)}
function getTabList(){
 const base=[
  {label:'脆皮',ids:()=>[0,1,2,3,4,5]},
  {label:'奶糯',ids:()=>[6,7,8,9,10,11]},
  {label:'果香',ids:()=>[12,13,14,15,16,17]},
  {label:'混搭',ids:()=>[18,19,20,21,22,23]},
  {label:'第二弹',ids:()=>getW2Order()}
 ];
 if(items.length>42)base.push({label:'新品',ids:()=>Array.from({length:items.length-42},(_,i)=>42+i)});
 return base
}
function getTabIds(t){
 const list=getTabList(),entry=list[clamp(t,0,list.length-1)];
 return entry?entry.ids():[]
}
function getBadgeLabel(id){
 if(id>=42&&typeof getSeriesForItem==='function'){const s=getSeriesForItem(id);if(s)return s.label}
 return id>=24?'第二弹':''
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
  if(dark&&typeof darkWood==='function'&&!deskDarkBuf){deskDarkBuf=layer(1,dw,dh);darkWood(deskDarkBuf)}
 }
}
function base(){
 syncDesk();
 ui.drawImage(deskDark&&deskDarkBuf?deskDarkBuf.el:desk.el,-origin/U,0,W/U,H/U)
}
function redraw(now){
 if(hidden)return;
 if(screenMode==='album'){albumPage();return}
 let dark=isDark(),w2=getW2Order();
 base();hudButton(70,hy,'图鉴');hudButton(362,hy,'震动');
 if(index<24){
 textAt(('0'+(index+1)).slice(-2)+'  /  24',216,hy-18,15,dark?'#b8dce8':'#735038');
 shape(ui,[161,hy-18,184,hy-18,'M',248,hy-18,271,hy-18],null,dark?'#6be8f266':'#866649',1)
 }else{
 let badge=getBadgeLabel(index);
 let sids=index>=42&&typeof getSeriesForItem==='function'&&getSeriesForItem(index)?getSeriesForItem(index).ids():w2;
 let pos=sids.indexOf(index);
 let bw=max(52,badge.length*11.5+10),bf=badge.length>=5?9.5:10.5;
 textAt('再捏一颗',162-max(0,(bw-52)*.45),hy-19,14.5,dark?'#d6f6fc':green,true);
 local(ui,229,hy-20,-.069,()=>{rect(ui,-bw*.5,-9,bw,18,3,'#a33d27','#ffcf9b');textAt(badge,0,0,bf,'#fffae0',true)});
 textAt(String(pos>=0?pos+1:1).padStart(2,'0')+' / '+sids.length,290+max(0,(bw-52)*.45),hy-19,12.5,dark?'#9adce8':'#735038',true)
 }
 let title=items[index][0],tsize=title.length>=7?23:title.length>=6?26:index<24?29:31;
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
const gridTop=top+143;
function albumPage(){
 let dark=isDark(),tabList=getTabList(),ids=getTabIds(tab);
 base();button(61,top+41,50,50);
 shape(ui,[65,top+32,56,top+41,65,top+50],null,dark?'#6be8f2':green,2.4);
 textAt('捏捏图鉴',216,top+41,28,dark?'#e9fbff':ink,true);
 let done=ids.filter(i=>tried.has(i)).length;
 let totalDone=[...tried].filter(i=>i>=0&&i<items.length).length;
 let scoreText=(tab===4?done+' / '+ids.length:totalDone+' / '+items.length);
 textAt(scoreText,358,top+41,scoreText.length>=9?12.5:14,dark?'#8beaf5':'#a33e26');
 let count=tabList.length,step=count>5?64:76,x0=216-(count-1)*step*.5;
 for(let i=0;i<count;i++){
 let x=x0+i*step;
 if(i===tab)rect(ui,x-step*.46,top+86,step*.92,43,22,dark?'#1f7784':green);
 textAt(tabList[i].label,x,top+107,count>5?14.5:17,tab===i?'white':(dark?'#bcdde6':ink))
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
 textAt(items[id][0],x+88,y+206,15,id===index?(dark?'#6be8f2':green):(dark?'#e9fbff':ink),true);
 if(tried.has(id)){
 oval(ui,x+160,y+206,9,9,'#a93822');
 shape(ui,[x+155,y+206,x+159,y+210,x+165,y+202],null,'white',1.7)
 }
 }
 ui.restore()
}
function selectTab(t){
 if(t!==tab)for(let [id,el] of thumbs){if(el.dispose)el.dispose();thumbs.delete(id)}
 tab=clamp(t,0,getTabList().length-1);scroll=0;albumPage()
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
 if(name==='图鉴'){cancelAll();screenMode='album';selectTab(index>=42?5:index>=24?4:floor(index/6))}
 else if(name==='图鉴页'){
 if(y<top+78&&x<104){screenMode='play';refresh()}
 else if(y>=top+80&&y<gridTop){
  let count=getTabList().length,step=count>5?64:76,x0=216-(count-1)*step*.5;
  selectTab(clamp(Math.round((x-x0)/step),0,count-1))
 }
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
 let w2=getW2Order(),extra=Array.from({length:max(0,items.length-42)},(_,i)=>42+i),order=[...w2,...extra,...Array.from({length:24},(_,i)=>i)],pos=order.indexOf(index);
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
