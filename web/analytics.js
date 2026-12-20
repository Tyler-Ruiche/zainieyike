// Invisible lightweight traffic analytics & owner-only dashboard (web only).
const ANALYTICS_NS = 'zainieyike-tyler-ruiche';
const ANALYTICS_API = 'https://abacus.jasoncameron.dev';
let playTracked = false;

function isAdminStatsUrl(){
 try{
  if(typeof location==='undefined')return false;
  return /(?:[?&#]|^)stats=tyler(?:&|$)/.test(location.search||'')
   || /(?:[?&#]|^)stats=tyler(?:&|$)/.test(location.hash||'');
 }catch(_){return false}
}
function isTrackableHost(){
 if(typeof mini!=='undefined'&&mini)return false;
 if(typeof location==='undefined'||isAdminStatsUrl())return false;
 if(location.protocol==='file:')return false;
 const h=location.hostname||'';
 if(!h||/^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(h))return false;
 return true
}
function localDateKey(d){
 return 'd_'+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')
}
function hitCounter(key){
 try{
  if(typeof fetch!=='function')return;
  fetch(ANALYTICS_API+'/hit/'+ANALYTICS_NS+'/'+encodeURIComponent(key),{mode:'cors',keepalive:true}).catch(()=>{})
 }catch(_){}
}
function fetchCounterRaw(key){
 if(typeof fetch!=='function')return Promise.resolve({value:0,failed:true});
 return fetch(ANALYTICS_API+'/get/'+ANALYTICS_NS+'/'+encodeURIComponent(key),{mode:'cors'})
  .then(res=>{
   if(res.status===404)return {value:0,failed:false};
   if(!res.ok)return {value:0,failed:true};
   return res.json().then(j=>({value:Number(j&&j.value)||0,failed:false})).catch(()=>({value:0,failed:true}))
  })
  .catch(()=>({value:0,failed:true}))
}
function getCounter(key){
 return fetchCounterRaw(key).then(r=>r.value)
}
function trackPlaySession(){
 if(playTracked)return;
 playTracked=true;
 if(isTrackableHost())hitCounter('play')
}
function mountStatsDashboard(){
 if(typeof document==='undefined'||!document.body||document.getElementById('statsPanel'))return;
 const dark=document.body.classList.contains('dark')
  ||(typeof darkItems!=='undefined'&&typeof index!=='undefined'&&darkItems.has(index));
 const bg=dark?'rgba(18,24,40,0.96)':'rgba(255,250,240,0.97)';
 const cardBg=dark?'rgba(255,255,255,0.06)':'rgba(255,255,255,0.88)';
 const border=dark?'rgba(107,232,242,0.24)':'rgba(120,89,52,0.22)';
 const ink=dark?'#e9fbff':'#2a1f18';
 const sub=dark?'rgba(218,242,250,0.68)':'rgba(74,53,36,0.66)';
 const accent=dark?'#6be8f2':'#16564d';
 const accent2=dark?'#ff8ba7':'#b34831';
 const barTrack=dark?'rgba(255,255,255,0.09)':'rgba(120,89,52,0.12)';

 const backdrop=document.createElement('div');
 backdrop.id='statsPanel';
 backdrop.style.cssText=[
  'position:fixed','inset:0','z-index:99999','display:flex','align-items:center','justify-content:center',
  'padding:16px','background:'+(dark?'rgba(8,11,20,0.72)':'rgba(46,32,20,0.44)'),
  'backdrop-filter:blur(8px)','-webkit-backdrop-filter:blur(8px)',
  'font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif','color:'+ink,
  'user-select:text','-webkit-user-select:text','touch-action:auto'
 ].join(';');
 for(const ev of ['pointerdown','pointermove','pointerup','touchstart','touchmove','wheel']){
  backdrop.addEventListener(ev,e=>e.stopPropagation(),{passive:true})
 }

 const box=document.createElement('div');
 box.style.cssText=[
  'width:min(460px,100%)','max-height:90dvh','overflow-y:auto','border-radius:18px',
  'background:'+bg,'border:1px solid '+border,
  'box-shadow:0 20px 54px rgba(0,0,0,'+(dark?'.55':'.28')+')',
  'padding:20px 18px 16px','box-sizing:border-box'
 ].join(';');

 const head=document.createElement('div');
 head.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px';
 const titleWrap=document.createElement('div');
 const hTitle=document.createElement('div');hTitle.textContent='隐形流量看板';
 hTitle.style.cssText='font:900 20px/1.2 "Songti SC",serif;letter-spacing:.04em';
 const hSub=document.createElement('div');hSub.textContent='仅自己可见 · '+ANALYTICS_NS;
 hSub.style.cssText='font-size:11px;margin-top:3px;color:'+sub;
 titleWrap.append(hTitle,hSub);
 const closeX=document.createElement('button');
 closeX.type='button';closeX.textContent='关闭';
 closeX.style.cssText='border:1px solid '+border+';background:'+cardBg+';color:'+ink+';border-radius:999px;padding:6px 12px;font-size:12px;cursor:pointer';
 head.append(titleWrap,closeX);

 const kpiGrid=document.createElement('div');
 kpiGrid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px';
 const kpiEls={};
 for(const [key,label] of [['pv','总浏览量 (PV)'],['uv','独立访客 (UV)'],['play','实际游玩次数'],['rate','游玩转化率']]){
  const card=document.createElement('div');
  card.style.cssText='background:'+cardBg+';border:1px solid '+border+';border-radius:12px;padding:11px 12px';
  const lbl=document.createElement('div');lbl.textContent=label;
  lbl.style.cssText='font-size:11px;color:'+sub+';margin-bottom:4px';
  const val=document.createElement('div');val.textContent='--';
  val.style.cssText='font:800 22px/1.15 ui-rounded,system-ui,sans-serif;color:'+(key==='rate'?accent2:accent);
  const note=document.createElement('div');note.textContent='';
  note.style.cssText='font-size:10px;color:'+sub+';margin-top:2px;min-height:13px';
  card.append(lbl,val,note);kpiGrid.append(card);
  kpiEls[key]={val,note}
 }

 const splitCard=document.createElement('div');
 splitCard.style.cssText='background:'+cardBg+';border:1px solid '+border+';border-radius:12px;padding:11px 12px;margin-bottom:14px';
 const splitHead=document.createElement('div');
 splitHead.style.cssText='display:flex;justify-content:space-between;font-size:12px;margin-bottom:7px;color:'+ink;
 const splitTitle=document.createElement('span');splitTitle.textContent='访客设备分布 (UV)';
 const splitNums=document.createElement('span');splitNums.textContent='手机 -- · 电脑 --';
 splitNums.style.cssText='font-size:11px;color:'+sub;
 splitHead.append(splitTitle,splitNums);
 const barOuter=document.createElement('div');
 barOuter.style.cssText='height:10px;border-radius:999px;background:'+barTrack+';overflow:hidden;display:flex';
 const mobBar=document.createElement('div');mobBar.style.cssText='height:100%;width:50%;background:'+accent+';transition:width .35s ease';
 const deskBar=document.createElement('div');deskBar.style.cssText='height:100%;width:50%;background:'+accent2+';transition:width .35s ease';
 barOuter.append(mobBar,deskBar);
 splitCard.append(splitHead,barOuter);

 const chartCard=document.createElement('div');
 chartCard.style.cssText='background:'+cardBg+';border:1px solid '+border+';border-radius:12px;padding:11px 12px;margin-bottom:14px';
 const chartTitle=document.createElement('div');chartTitle.textContent='近 7 天浏览量趋势';
 chartTitle.style.cssText='font-size:12px;margin-bottom:10px;color:'+ink;
 const chartWrap=document.createElement('div');
 chartWrap.style.cssText='display:grid;grid-template-columns:repeat(7,1fr);gap:6px;align-items:end;height:112px';
 chartCard.append(chartTitle,chartWrap);

 const status=document.createElement('div');
 status.style.cssText='font-size:11px;color:'+sub+';text-align:center;margin-bottom:12px;min-height:16px';
 status.textContent='正在读取统计数据…';

 const actions=document.createElement('div');
 actions.style.cssText='display:flex;gap:8px;justify-content:center;flex-wrap:wrap';
 const mkBtn=(txt,primary)=>{
  const b=document.createElement('button');b.type='button';b.textContent=txt;
  b.style.cssText=[
   'border-radius:999px','padding:8px 14px','font-size:12px','font-weight:700','cursor:pointer',
   primary?'border:none;background:'+accent+';color:'+(dark?'#0c1424':'#fff9ee')
    :'border:1px solid '+border+';background:'+cardBg+';color:'+ink
  ].join(';');
  return b
 };
 const refreshBtn=mkBtn('刷新数据',true);
 const copyBtn=mkBtn('复制查看链接',false);
 const doneBtn=mkBtn('关闭',false);
 actions.append(refreshBtn,copyBtn,doneBtn);

 box.append(head,kpiGrid,splitCard,chartCard,status,actions);
 backdrop.append(box);
 document.body.appendChild(backdrop);

 const closePanel=()=>{backdrop.remove()};
 closeX.onclick=closePanel;
 doneBtn.onclick=closePanel;
 backdrop.addEventListener('click',e=>{if(e.target===backdrop)closePanel()});

 copyBtn.onclick=()=>{
  const url=typeof location!=='undefined'&&location.origin&&location.origin!=='null'
   ?location.origin+location.pathname+'?stats=tyler':location.href;
  const finish=()=>{copyBtn.textContent='已复制 ✓';setTimeout(()=>{copyBtn.textContent='复制查看链接'},1500)};
  if(navigator.clipboard&&navigator.clipboard.writeText){
   navigator.clipboard.writeText(url).then(finish).catch(()=>{
    const ta=document.createElement('textarea');ta.value=url;ta.style.cssText='position:fixed;left:-9999px';
    document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(_){}ta.remove();finish()
   })
  }else{
   const ta=document.createElement('textarea');ta.value=url;ta.style.cssText='position:fixed;left:-9999px';
   document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(_){}ta.remove();finish()
  }
 };

 function loadData(){
  refreshBtn.disabled=true;
  status.textContent='正在读取实时数据…';
  const days=[];
  const now=new Date();
  for(let i=6;i>=0;i--){
   const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-i);
   days.push({key:localDateKey(d),label:String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),today:i===0})
  }
  const keys=['pv','uv','play','mob','desk',...days.map(x=>x.key)];
  Promise.all(keys.map(fetchCounterRaw)).then(results=>{
   refreshBtn.disabled=false;
   const anyFailed=results.some(r=>r.failed);
   const allFailed=results.every(r=>r.failed);
   const [pv,uv,play,mob,desk,...dayVals]=results.map(r=>r.value);
   kpiEls.pv.val.textContent=pv.toLocaleString();
   kpiEls.uv.val.textContent=uv.toLocaleString();
   kpiEls.play.val.textContent=play.toLocaleString();
   const pvRate=pv>0?((play/pv)*100).toFixed(1)+'%':'0.0%';
   const uvRate=uv>0?((play/uv)*100).toFixed(1)+'%':'0.0%';
   kpiEls.rate.val.textContent=pvRate;
   kpiEls.rate.note.textContent='按 UV: '+uvRate;

   const totalDev=mob+desk;
   const mobPct=totalDev>0?Math.round((mob/totalDev)*100):50;
   const deskPct=totalDev>0?100-mobPct:50;
   mobBar.style.width=(totalDev>0?mobPct:50)+'%';
   deskBar.style.width=(totalDev>0?deskPct:50)+'%';
   splitNums.textContent='手机 '+mob+(totalDev>0?' ('+mobPct+'%)':'')+' · 电脑 '+desk+(totalDev>0?' ('+deskPct+'%)':'');

   const peak=Math.max(1,...dayVals);
   chartWrap.innerHTML='';
   days.forEach((d,idx)=>{
    const v=dayVals[idx];
    const col=document.createElement('div');
    col.style.cssText='display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:3px';
    const num=document.createElement('div');num.textContent=String(v);
    num.style.cssText='font-size:10px;color:'+(d.today?accent2:sub)+';font-weight:'+(d.today?'700':'400');
    const bar=document.createElement('div');
    const h=Math.max(4,Math.round((v/peak)*72));
    bar.style.cssText='width:72%;max-width:28px;height:'+h+'px;border-radius:6px 6px 2px 2px;background:'+(d.today?accent2:accent)+';opacity:'+(v>0?'0.95':'0.25');
    const lbl=document.createElement('div');lbl.textContent=d.label;
    lbl.style.cssText='font-size:9px;color:'+sub+';white-space:nowrap';
    col.append(num,bar,lbl);chartWrap.append(col)
   });

   const ts=new Date();
   const clock=String(ts.getHours()).padStart(2,'0')+':'+String(ts.getMinutes()).padStart(2,'0')+':'+String(ts.getSeconds()).padStart(2,'0');
   if(allFailed)status.textContent='离线或统计接口暂不可达，当前显示 0（'+clock+'）';
   else if(anyFailed)status.textContent='部分计数暂不可达，其余已更新（'+clock+'）';
   else status.textContent='更新于 '+clock+' · 当前页不计入统计'
  })
 }
 refreshBtn.onclick=loadData;
 loadData()
}
if((typeof mini==='undefined'||!mini)&&typeof window!=='undefined'){
 setTimeout(()=>{
  try{
   if(isAdminStatsUrl()){mountStatsDashboard();return}
   if(!isTrackableHost())return;
   hitCounter('pv');
   hitCounter(localDateKey(new Date()));
   if(!read('v_uv')){
    write('v_uv','1');
    hitCounter('uv');
    hitCounter(/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'')?'mob':'desk')
   }
  }catch(_){}
 },600)
}
