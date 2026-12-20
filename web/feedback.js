let level=Number(read('level')||2),soundOn=read('sound')!=='0',lastBuzz=-1e5,lastNoise=-1e5,lastCrack=-1e5,lastPress=-1e5,beatLog=[],pending=[],context,bank={},failed=false;
let lastMotion=-1e5,previous={},activeClips=[],audioVoices=new Set();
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
 hapticKick.x=hapticKick.y=hapticKick.scale=hapticKick.ring=0;
 if(mini){
 for(let a of Object.values(bank))try{a.stop();if(a.destroy)a.destroy()}catch(_){}
 bank={}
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
