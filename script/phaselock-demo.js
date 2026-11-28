/* Phase lock box interactive demo. Markup lives in phaselock(-cn).html (#how-it-works figure + #pl-dialog).
   Simulated spectra; device figures from the product page. Styles: styles/phaselock-demo.css */
(function(){
const DLG=document.getElementById("pl-dialog"),FIG=document.getElementById("how-it-works");
if(!DLG||!FIG) return;
const I18N={
zh:{figEyebrow:"互动演示",openFull:"展开完整演示 ▶",figCap:"相位锁定装置的输入与输出：激光 TRIG 与斩波 REF 输入盒子，OUT 触发相机。悬停或点击器件查看说明。",close:"关闭",title:"锁相盒子工作原理",lede:"斩波器让泵浦光一开一关，锁相盒子保证相机采集的第一帧永远是“有泵浦”，差减得到 ΔA，再用时间戳检查有没有丢帧。",
repLbl:"重复频率 f",pump:"泵浦 pump",probe:"探测 probe（白光）",chopper:"斩波器 f/2",sample:"样品",camera:"光谱仪 + 相机",
wLaser:"激光触发 TRIG（BNC 2–5 V）",wChop:"斩波 REF",boxSub:"延迟 ≤ 20 ns",wOut:"相机触发 OUT（5 V）",
step:"单步 ▶|",restart:"重新开始采集",lockOn:"锁相：开",lockOff:"锁相：关",tsOn:"时间戳校验：开",tsOff:"时间戳校验：关",drop:"注入丢帧",
speed:"速度",rate:"激光",timing:"脉冲时序",spec:"光谱与 ΔA",logT:"帧记录（时间戳校验）",runs:"每次采集结果：",play:"播放",pause:"暂停",
foot:"示意动画：光谱与噪声为模拟数据。器件参数取自产品页：触发延迟 ≤ 20 ns，激光频率 ≤ 200 kHz，BNC 输入 2–5 V，输出 5 V，Type-C 供电与控制，LabVIEW sub-VI。",
rows:["探测光","泵浦光（斩波后）","激光 TRIG","斩波 REF","锁相 OUT","相机帧","Δt"],grpOpt:"光信号 · 高斯脉冲",grpEle:"电信号 · TTL 电平",legOpt:"光信号：飞秒脉冲（高斯包络）",legEle:"电信号：TTL 电平（0 / 5 V）",
st:["全部","① 激光脉冲","② 斩波","③ 触发输入","④ 锁相起始","⑤ 相机采集","⑥ 差减 ΔA","⑦ 时间戳"],
cap:["每次采集 10 对（20 帧）ON/OFF，完成后自动开始下一次。点上面的步骤逐个看，试试关掉锁相、或注入一次丢帧。",
"<b>激光</b>以重复频率 f 输出飞秒脉冲，分束为<b>泵浦</b>（绿）和<b>探测</b>（橙）两路，在样品处重合。",
"<b>斩波器</b>以 f/2 转动：泵浦脉冲一个通过、一个被挡住。斩波器同时输出参考电平 REF，高电平 = 泵浦通过。",
"激光 TRIG 与斩波 REF 两路 BNC 信号进入<b>锁相盒子</b>，盒子实时判断每个脉冲有没有泵浦，输入到输出延迟 ≤ 20 ns。",
"按下采集后，盒子<b>等待下一个“有泵浦”的脉冲</b>才开始输出 20 个触发（10 对），所以第一帧永远是 ON，之后 ON / OFF 严格交替。锁相关闭时盒子不输出电平，相机不会被触发。",
"相机每收到一个 OUT 触发采一张探测光谱：ON 帧受泵浦影响，OFF 帧是参考。",
"每对帧计算 <b>ΔA = −log₁₀(I<sub>on</sub>/I<sub>off</sub>)</b>，多对平均后噪声下降，得到 TA 光谱（负峰为基态漂白）。",
"每帧带时间戳，相邻帧间隔应为 1/f。间隔变成 2/f 说明<b>丢帧</b>，按时间戳重新判断 ON/OFF，坏的一对丢弃，符号不会错。"],
tips:{tipLaser:"飞秒激光，重复频率 f（本装置支持 ≤ 200 kHz）。每个脉冲同时输出一个 TRIG 电信号。",tipChopper:"斩波器频率 f/2：交替挡住泵浦。它的 REF 输出告诉盒子当前是开还是关。",
tipSample:"泵浦激发样品，探测光读出吸收变化。",tipCamera:"高速相机/光谱仪：每个 OUT 触发采一帧光谱，带时间戳发到电脑。",
tipTrig:"激光同步信号，BNC 输入 2–5 V。",tipRef:"斩波器参考信号：高 = 泵浦通过。",
tipBox:"锁相盒子：结合 TRIG 和 REF，保证输出的第一个触发对应有泵浦的脉冲。Type-C 供电和控制，LabVIEW 2012+。",tipOut:"输出 5 V 触发给相机，只在锁定后开始。"},
on:"ON",off:"OFF",dropped:"丢帧!",gap:"Δt = 2/f → 检测到丢帧",orphan:"孤立帧，已丢弃",flip:"相位反转：ΔA 符号错了",ok:"相位正确",wait:"等待有泵浦的脉冲…",noTrig:"无触发，不采集",doneT:"10 对采集完成",lockOffMsg:"锁相关闭：盒子不输出电平，相机不触发",frames:"触发",
bLock:"锁相",bOn:"开",bOff:"关",pairs:"已平均",pairU:"对",
legOn:"I(有泵浦)",legOff:"I(无泵浦)",legDA:"ΔA 平均 (mOD)",legTrue:"真实",nm:"波长 (nm)",idle:"未采集",acq:"采集中"},
en:{figEyebrow:"Interactive demo",openFull:"Open full demo ▶",figCap:"Phase lock device input and output: laser TRIG and chopper REF go into the box, OUT triggers the camera. Hover or tap a part for details.",close:"Close",title:"How the Phase Lock Box works",lede:"The chopper switches the pump on and off. The phase lock box makes sure the camera's first frame is always pump-on, so ON − OFF gives the right ΔA, and timestamps catch any dropped frame.",
repLbl:"rep. rate f",pump:"pump",probe:"probe (white light)",chopper:"chopper f/2",sample:"sample",camera:"Spectrometer + camera",
wLaser:"Laser TRIG (BNC 2–5 V)",wChop:"Chopper REF",boxSub:"delay ≤ 20 ns",wOut:"Camera trigger OUT (5 V)",
step:"Step ▶|",restart:"Restart acquisition",lockOn:"Lock: on",lockOff:"Lock: off",tsOn:"Timestamp check: on",tsOff:"Timestamp check: off",drop:"Drop a frame",
speed:"Speed",rate:"Laser",timing:"Pulse sequence",spec:"Spectra and ΔA",logT:"Frame log (timestamp check)",runs:"Result of each run:",play:"Play",pause:"Pause",
foot:"Illustration only: spectra and noise are simulated. Device figures from the product page: trigger delay ≤ 20 ns, laser rate ≤ 200 kHz, BNC input 2–5 V, output 5 V, Type-C power and control, LabVIEW sub-VI.",
rows:["Probe light","Pump (after chopper)","Laser TRIG","Chopper REF","Lock OUT","Camera","Δt"],grpOpt:"Optical · Gaussian pulses",grpEle:"Electrical · TTL levels",legOpt:"Optical: fs pulse (Gaussian envelope)",legEle:"Electrical: TTL level (0 / 5 V)",
st:["Overview","① Laser","② Chopper","③ Inputs","④ Lock start","⑤ Camera","⑥ ΔA","⑦ Timestamps"],
cap:["Each acquisition is 10 ON/OFF pairs (20 frames), then the next one starts. Step through the stages above, or try switching the lock off or dropping a frame.",
"The <b>laser</b> fires femtosecond pulses at rate f. A beam splitter makes a <b>pump</b> (green) and a <b>probe</b> (orange) that overlap on the sample.",
"The <b>chopper</b> runs at f/2, so every other pump pulse is blocked. Its REF output is high when the pump passes.",
"The laser TRIG and chopper REF go into the <b>phase lock box</b> over BNC. It knows for each pulse whether the pump is on, with ≤ 20 ns input-to-output delay.",
"After you start, the box <b>waits for the next pump-on pulse</b>, then outputs 20 triggers (10 pairs). Frame 1 is always ON, then ON and OFF strictly alternate. With the lock off the box outputs no level, so the camera is never triggered.",
"Each OUT trigger makes the camera record one probe spectrum: ON frames see the pump, OFF frames are the reference.",
"Each pair gives <b>ΔA = −log₁₀(I<sub>on</sub>/I<sub>off</sub>)</b>. Averaging many pairs lowers the noise and gives the TA spectrum (the dip is ground-state bleach).",
"Every frame carries a timestamp, spaced 1/f apart. A 2/f gap means a <b>dropped frame</b>: ON/OFF is re-assigned from the timestamp and the broken pair is thrown away, so the sign stays right."],
tips:{tipLaser:"Femtosecond laser at rep. rate f (the box supports ≤ 200 kHz). Each pulse also gives a TRIG signal.",tipChopper:"Chopper at f/2 blocks every other pump pulse. Its REF output tells the box open or closed.",
tipSample:"The pump excites the sample; the probe reads the change in absorption.",tipCamera:"Fast camera / spectrometer: one spectrum per OUT trigger, sent to the PC with a timestamp.",
tipTrig:"Laser sync signal, BNC input 2–5 V.",tipRef:"Chopper reference: high = pump passes.",
tipBox:"Phase lock box: combines TRIG and REF so the first output trigger is a pump-on pulse. Type-C power and control, LabVIEW 2012+.",tipOut:"5 V trigger to the camera, starts only once locked."},
on:"ON",off:"OFF",dropped:"dropped!",gap:"Δt = 2/f → frame dropped",orphan:"orphan frame discarded",flip:"Phase flipped: ΔA has the wrong sign",ok:"Phase correct",wait:"waiting for a pump-on pulse…",noTrig:"no trigger, idle",doneT:"10 pairs done",lockOffMsg:"Lock off: no output level, camera not triggered",frames:"triggers",
bLock:"Lock",bOn:"on",bOff:"off",pairs:"averaged",pairU:"pairs",
legOn:"I (pump on)",legOff:"I (pump off)",legDA:"mean ΔA (mOD)",legTrue:"true",nm:"wavelength (nm)",idle:"idle",acq:"acquiring"}};
const lang=(document.documentElement.lang||"en").toLowerCase().indexOf("zh")===0?"zh":"en";
const $=id=>document.getElementById(id);
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const TOK={};
const css=n=>TOK[n]||(TOK[n]=getComputedStyle(FIG).getPropertyValue(n).trim());

/* ---------- state ---------- */
const S={t:0,playing:!reduce,speed:.7,rateKHz:1,lock:true,ts:true,dropNext:false,stage:0,
  armT:0,started:false,nextK:0,frames:[],ghosts:[],pend:null,ts0:null,acqIdx:0,
  sum:null,cnt:0,lastOn:null,lastOff:null,runs:[],log:[]};
const NL=80, LAM=[...Array(NL)].map((_,i)=>450+i*300/(NL-1));
const g=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
const TRUE=LAM.map(l=>-12e-3*g(l,600,22)+6e-3*g(l,515,38));         // true ΔA (OD)
const I0=LAM.map(l=>0.25+0.75*g(l,590,140));
const pumpOn=k=>k%2===0;
const NFRAMES=20;                   // one demo acquisition = 10 ON/OFF pairs            // chopper open on even pulses
function randn(){return Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*Math.PI*Math.random())}

function restart(){
  if(S.cnt>3) S.runs.push(avgAt600()<0 && S.cnt===NFRAMES/2);
  if(S.runs.length>16) S.runs.shift();
  Object.assign(S,{armT:S.t,started:false,done:false,doneT:0,nOut:0,nextK:Math.floor(S.t)+1,frames:[],ghosts:[],pend:null,ts0:null,acqIdx:0,
    sum:new Array(NL).fill(0),cnt:0,lastOn:null,lastOff:null,log:[]});
  drawRuns();
}
function avgAt600(){const i=LAM.findIndex(l=>l>=600);return S.cnt?S.sum[i]/S.cnt:0}

/* camera decides per laser pulse k whether to take a frame */
function onPulse(k){
  if(!S.lock) return {off:true};                 // lock off: box outputs no level, camera never triggers
  if(S.done) return {done:true};
  if(!S.started){
    if(!pumpOn(k)) return {wait:true};
    S.started=true;
  }
  if(++S.nOut>=NFRAMES){S.done=true;S.doneT=k;}
  if(S.dropNext){S.dropNext=false;S.ghosts.push(k);S.acqIdx++;addLog(`#${String(S.acqIdx).padStart(3," ")}  k=${k}  ${T("dropped")}`,"bad");return {drop:true};}
  const f={k,ts:k/S.rateKHz,truth:pumpOn(k),idx:S.frames.length};
  f.I=LAM.map((l,i)=>I0[i]*(f.truth?Math.pow(10,-TRUE[i]):1)*(1+0.004*randn()));
  S.frames.push(f);S.acqIdx++;
  process(f);
  return {frame:f};
}
function process(f){
  const P=1/S.rateKHz;let label,n;
  if(S.ts0===null) S.ts0=f.ts;
  if(S.ts){n=Math.round((f.ts-S.ts0)/P);label=n%2===0;}
  else {n=f.idx;label=f.idx%2===0;}
  f.label=label;
  const prev=S.frames[f.idx-1];
  let gapTxt="";
  if(prev){const dt=f.ts-prev.ts; f.dt=dt; if(dt>P*1.5){f.gap=true;gapTxt=S.ts?"  ⚠ "+T("gap"):"";}}
  const tsStr=(f.ts-S.ts0).toFixed(S.rateKHz>=100?3:S.rateKHz>=10?2:1).padStart(8," ");
  addLog(`#${String(S.acqIdx).padStart(3," ")}  t=${tsStr} ms  ${label?T("on"):T("off")}${gapTxt}`,f.gap&&S.ts?"bad":(label?"on":"off"));
  if(label){ if(S.pend && S.ts) addLog("     "+T("orphan"),"bad"); S.pend={f,n}; return;}
  if(!S.pend) { if(S.ts) addLog("     "+T("orphan"),"bad"); return;}
  if(S.ts && S.pend.n!==n-1){addLog("     "+T("orphan"),"bad");S.pend=null;return;}
  const a=S.pend.f;S.pend=null;
  for(let i=0;i<NL;i++) S.sum[i]+=-Math.log10(a.I[i]/f.I[i]);
  S.cnt++;S.lastOn=a.I;S.lastOff=f.I;
}
function addLog(s,c){S.log.push([s,c]);if(S.log.length>80)S.log.shift();logDirty=true;}
let logDirty=true;

/* ---------- scene ---------- */
const svgNS="http://www.w3.org/2000/svg";
const paths={pump:$("p-pump"),probe:$("p-probe"),laser:$("w-laser"),out:$("w-out"),data:$("w-data")};
const len={};for(const k in paths) len[k]=paths[k].getTotalLength();
const CHOP_AT=130/len.pump;           // chopper position along pump path (x=330)
const pools={circle:[],path:[]};
function el(tag){const e=pools[tag].pop()||document.createElementNS(svgNS,tag);e.removeAttribute("opacity");e.removeAttribute("stroke-dasharray");e.removeAttribute("stroke-dashoffset");$("pulses").appendChild(e);return e}
function ptAt(p,u){u=Math.max(0,Math.min(1,u));return paths[p].getPointAtLength(u*len[p])}
function place(e,p,u){const pt=ptAt(p,u);e.setAttribute("cx",pt.x);e.setAttribute("cy",pt.y)}
function dot(color,r){const c=el("circle");c.setAttribute("r",r);c.setAttribute("fill",color);c.setAttribute("stroke","none");c.setAttribute("class","");return c}
/* optical: femtosecond pulse drawn as a Gaussian envelope riding on the beam */
function gauss(p,u,color,amp,op){
  const L=len[p],pos=Math.max(0,Math.min(1,u))*L;
  const P=paths[p].getPointAtLength(pos),Q=paths[p].getPointAtLength(Math.min(L,pos+1)),R0=paths[p].getPointAtLength(Math.max(0,pos-1));
  let tx=Q.x-R0.x,ty=Q.y-R0.y;const m=Math.hypot(tx,ty)||1;tx/=m;ty/=m;
  let nx=ty,ny=-tx; if(ny>0||(ny===0&&nx>0)){nx=-nx;ny=-ny;}   // bump points up / left
  let d="";for(let s=-14;s<=14;s+=2){const h=amp*Math.exp(-((s/4.5)**2));const x=P.x+tx*s+nx*h,y=P.y+ty*s+ny*h;d+=(s===-14?"M":"L")+x.toFixed(1)+" "+y.toFixed(1);}
  d+="Z";
  const e=el("path");e.setAttribute("d",d);e.setAttribute("fill",color);e.setAttribute("stroke",color);e.setAttribute("stroke-width","1");
  e.setAttribute("class","pulse");e.style.color=color;if(op!==undefined)e.setAttribute("opacity",op);
  const c=dot("#fff",1.8);c.setAttribute("cx",P.x+nx*amp*0.35);c.setAttribute("cy",P.y+ny*amp*0.35);c.setAttribute("opacity",op===undefined?.9:op);
}
/* electrical: a TTL level segment travelling along the cable (the wire itself turns high) */
function level(p,u,color,seg){
  const L=len[p],head=Math.max(0,Math.min(1,u))*L;
  const e=el("path");e.setAttribute("d",paths[p].getAttribute("d"));e.setAttribute("fill","none");e.setAttribute("stroke",color);
  e.setAttribute("stroke-width","4");e.setAttribute("stroke-linecap","butt");e.setAttribute("class","");
  e.setAttribute("stroke-dasharray",`${seg} ${L+seg}`);e.setAttribute("stroke-dashoffset",String(-(head-seg)));
}
// blades: closed sectors 90-180 and 270-360 (clockwise from top)
(function(){const R=34;const pt=a=>[R*Math.sin(a*Math.PI/180),-R*Math.cos(a*Math.PI/180)];
  let d="";for(const s of [90,270]){const [x1,y1]=pt(s),[x2,y2]=pt(s+90);d+=`M0 0 L${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2} Z`;}$("blades").setAttribute("d",d)})();

const live=[];   // events in flight
function spawn(k){
  const ev={k,res:null};
  ev.res=onPulse(k);
  live.push(ev);
}
function renderScene(){
  const t=S.t;
  // chopper rotation: beam at wheel top (y=90 is 28px above centre: close enough to rim)
  const a=((t+0.5)*90)%180;
  $("wheel").setAttribute("transform",`translate(330 118) rotate(${-a})`);
  const refHi=pumpOn(Math.round(t));
  $("w-chop").classList.toggle("hi",refHi);
  $("armled").setAttribute("fill",!S.lock||S.done?css("--wire"):S.started?css("--ok"):(Math.floor(t*4)%2?css("--probe"):css("--wire")));
  $("camstate").textContent=!S.lock?T("noTrig"):S.done?T("doneT"):!S.started?T("wait"):`${T("acq")} ${S.nOut}/${NFRAMES}`;
  for(const c of [...$("pulses").children]){pools[c.tagName==="path"?"path":"circle"].push(c);c.remove();}
  const cP=css("--pump"),cR=css("--probe"),cA=css("--elec"),cB=css("--bad");
  for(let i=live.length-1;i>=0;i--){
    const ev=live[i],u=t-ev.k;
    if(u>1.0){live.splice(i,1);continue;}
    const tr=Math.min(1,u/0.7);
    if(tr<1) gauss("probe",tr,cR,11);
    if(pumpOn(ev.k)){ if(tr<1) gauss("pump",tr,cP,13); }
    else if(tr<CHOP_AT+0.03){ gauss("pump",Math.min(tr,CHOP_AT-0.02),cP,13,tr>CHOP_AT-0.03?0.25:1); }
    if(u<0.45) level("laser",u/0.45,cA,26);
    if(ev.res && (ev.res.frame||ev.res.drop) && u>0.45 && u<0.8) level("out",(u-0.45)/0.35,ev.res.drop?cB:cA,26);
    if(ev.res && ev.res.frame && u>0.8) level("data",(u-0.8)/0.2,css("--sig"),18);
  }
  const flash=live.some(ev=>ev.res&&ev.res.frame&&S.t-ev.k>0.7&&S.t-ev.k<0.85);
  $("cambox").style.stroke=flash?css("--accent"):"";
  $("cambox").style.strokeWidth=flash?3:"";
}

/* ---------- timing diagram ---------- */
function renderTiming(){
  const X0=130,nowX=960,px=58,t=S.t;
  const x=k=>nowX-(t-k)*px;
  const rows=[40,72,124,156,188,222,252],R=I18N[lang].rows;
  const cA=css("--elec"),cS=css("--sub"),cP=css("--pump"),cR=css("--probe"),cB=css("--bad"),cL=css("--line");
  let s=`<rect x="0" y="8" width="${nowX}" height="78" rx="8" fill="var(--optband)"/><rect x="0" y="96" width="${nowX}" height="104" rx="8" fill="var(--eleband)"/>`;
  s+=`<text x="8" y="19" class="small" style="font-weight:600;fill:var(--ink)">${T("grpOpt")}</text><text x="8" y="108" class="small" style="font-weight:600;fill:var(--ink)">${T("grpEle")}</text>`;
  R.forEach((r,i)=>s+=`<text x="8" y="${rows[i]+4}" class="small">${r}</text>`);
  const k0=Math.floor(t-(nowX-X0)/px)-1,k1=Math.floor(t);
  const vis=k=>x(k)>X0+12&&k<=t;
  // optical rows: Gaussian pulses
  const g=(xx,base,amp)=>{let d="";for(let q=-12;q<=12;q+=1.5){d+=(q===-12?"M":"L")+(xx+q).toFixed(1)+" "+(base-amp*Math.exp(-((q/3.6)**2))).toFixed(1);}return d;};
  for(let i of [0,1]) s+=`<line x1="${X0}" x2="${nowX}" y1="${rows[i]+12}" y2="${rows[i]+12}" stroke="${cL}"/>`;
  let dPr="",dPu="",dBl="";
  for(let k=k0;k<=k1;k++){if(!vis(k))continue;const xx=x(k);dPr+=g(xx,rows[0]+12,26);(pumpOn(k)?(dPu+=g(xx,rows[1]+12,26)):(dBl+=g(xx,rows[1]+12,26)));}
  s+=`<path d="${dPr}" fill="${cR}" fill-opacity=".55" stroke="${cR}" stroke-width="1.5"/><path d="${dPu}" fill="${cP}" fill-opacity=".55" stroke="${cP}" stroke-width="1.5"/><path d="${dBl}" fill="none" stroke="${cS}" stroke-dasharray="2 2" opacity=".6"/>`;
  // electrical rows: TTL levels (baseline = 0 V, raised = 5 V)
  const hi=v=>v-12, lo=v=>v+12, w=0.28*px;
  const train=(row,ks)=>{let d=`M${X0} ${lo(row)}`;for(const k of ks){const xx=x(k);d+=`L${xx} ${lo(row)}V${hi(row)}H${Math.min(nowX,xx+w)}V${lo(row)}`;}return d+`L${nowX} ${lo(row)}`;};
  const ks=[];for(let k=k0;k<=k1;k++) if(vis(k)) ks.push(k);
  s+=`<path d="${train(rows[2],ks)}" stroke="${cA}" stroke-width="2" fill="none"/>`;
  let d="",first=true;
  for(let k=k0;k<=k1+1;k++){const xa=Math.max(X0,x(k-0.5)),xb=Math.min(nowX,x(k+0.5));if(xb<=X0||xa>=nowX)continue;const y=pumpOn(k)?hi(rows[3]):lo(rows[3]);d+=(first?`M${xa} ${y}`:`L${xa} ${y}`)+`L${xb} ${y}`;first=false;}
  s+=`<path d="${d}" stroke="${cA}" stroke-width="2" fill="none"/>`;
  const outs=S.frames.map(f=>f.k).concat(S.ghosts).filter(vis).sort((a,b)=>a-b);
  s+=`<path d="${train(rows[4],outs)}" stroke="${cA}" stroke-width="2" fill="none"/>`;
  for(const k of S.ghosts) if(vis(k)){const xx=x(k);s+=`<path d="M${xx} ${lo(rows[4])}V${hi(rows[4])}H${xx+w}V${lo(rows[4])}" stroke="${cB}" stroke-width="2.5" fill="none"/>`;}
  // arm marker
  const xa=x(S.armT);if(xa>X0) s+=`<line x1="${xa}" x2="${xa}" y1="8" y2="266" stroke="${cS}" stroke-dasharray="4 3"/><text x="${xa+4}" y="${rows[5]-14}" class="small">START</text>`;
  // camera frames + Δt
  const all=S.frames.map(f=>({k:f.k,f})).concat(S.ghosts.map(k=>({k,ghost:true})));
  for(const e of all){if(!vis(e.k))continue;const xx=x(e.k)+w/2;
    if(e.ghost){s+=`<rect x="${xx-22}" y="${rows[5]-12}" width="44" height="24" rx="6" fill="none" stroke="${cB}" stroke-dasharray="3 3"/><text x="${xx}" y="${rows[5]+4}" text-anchor="middle" class="small" style="fill:${cB}">✕</text>`;continue;}
    const f=e.f,wrong=f.label!==f.truth;
    s+=`<rect x="${xx-22}" y="${rows[5]-12}" width="44" height="24" rx="6" fill="${f.truth?cP:cS}" opacity="${f.truth?.9:.35}" stroke="${wrong?cB:"none"}" stroke-width="2"/>
        <text x="${xx}" y="${rows[5]+4}" text-anchor="middle" style="font-size:11px;font-weight:600;fill:${f.truth?"#fff":"var(--ink)"}">${f.label?"ON":"OFF"}</text>`;
    if(f.dt!==undefined){const gap=f.gap;s+=`<text x="${xx-px/2}" y="${rows[6]+4}" text-anchor="middle" class="small" style="fill:${gap?cB:cS};font-weight:${gap?700:400}">${gap?"2/f ⚠":"1/f"}</text>`;}
  }
  s+=`<line x1="${nowX}" x2="${nowX}" y1="8" y2="266" stroke="${cA}" stroke-width="1"/>`;
  $("timing").innerHTML=s;
}

/* ---------- spectra canvas ---------- */
const cv=$("cv"),ctx=cv.getContext("2d");
function renderSpec(){
  const dpr=Math.min(2,window.devicePixelRatio||1),W=cv.clientWidth,H=Math.round(W*0.66);
  if(cv.width!==Math.round(W*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.height=H+"px";}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
  const ink=css("--ink"),sub=css("--sub"),line=css("--line");
  const L=40,Rr=W-10,top1=8,h1=H*0.32,top2=h1+34,h2=H-top2-28;
  const xs=l=>L+(l-450)/300*(Rr-L);
  ctx.font="11px "+css("--font");ctx.lineWidth=1;
  // panel 1: intensities
  ctx.strokeStyle=line;ctx.strokeRect(L,top1,Rr-L,h1);
  const draw=(arr,yf,col,dash)=>{ctx.beginPath();ctx.setLineDash(dash||[]);ctx.strokeStyle=col;ctx.lineWidth=1.8;arr.forEach((v,i)=>{const X=xs(LAM[i]),Y=yf(v);i?ctx.lineTo(X,Y):ctx.moveTo(X,Y)});ctx.stroke();ctx.setLineDash([]);};
  if(S.lastOn){const y=v=>top1+h1-(v/1.05)*h1;draw(S.lastOff,y,sub);draw(S.lastOn,y,css("--pump"));}
  ctx.fillStyle=css("--pump");ctx.fillText(T("legOn"),L+8,top1+14);ctx.fillStyle=sub;ctx.fillText(T("legOff"),L+90,top1+14);
  // panel 2: ΔA
  const lim=18,y2=v=>top2+h2/2-(v*1000/lim)*(h2/2);
  ctx.strokeStyle=line;ctx.strokeRect(L,top2,Rr-L,h2);
  ctx.beginPath();ctx.moveTo(L,y2(0));ctx.lineTo(Rr,y2(0));ctx.stroke();
  ctx.fillStyle=sub;[-15,0,15].forEach(v=>ctx.fillText(String(v),6,y2(v/1000)+4));
  draw(TRUE,y2,sub,[4,4]);
  if(S.cnt){const avg=S.sum.map(v=>v/S.cnt);const bad=avgAt600()>0;draw(avg,y2,bad?css("--bad"):css("--accent"));}
  ctx.fillStyle=css("--accent");ctx.fillText(T("legDA"),L+8,top2+14);ctx.fillStyle=sub;ctx.fillText("--- "+T("legTrue"),L+120,top2+14);
  [450,525,600,675,750].forEach(l=>ctx.fillText(l,xs(l)-10,H-12));
  ctx.fillText(T("nm"),Rr-80,H-1);
  // badges
  const flip=S.cnt>2&&avgAt600()>0;
  $("badges").innerHTML=`<span class="badge ${S.lock?"":"bad"}">${S.lock?T("bLock")+": "+T("bOn"):T("lockOffMsg")}</span>
   <span class="badge">${T("frames")} ${S.nOut}/${NFRAMES}</span>
   <span class="badge">${T("pairs")} ${S.cnt}/${NFRAMES/2} ${T("pairU")}</span>
   ${S.cnt>2?`<span class="badge ${flip?"bad":"ok"}">${flip?T("flip"):T("ok")}</span>`:""}`;
}
function drawRuns(){
  const el=$("runs");el.innerHTML=`<span>${T("runs")}</span>`+S.runs.map(ok=>`<span class="run" style="background:${ok?css("--ok"):css("--bad")}">${ok?"✓":"✕"}</span>`).join("");
}

/* ---------- UI ---------- */
function T(k){return I18N[lang][k]}
const STAGE_HL=[[],["g-laser","g-pump","g-probe","g-sample"],["g-chopper","g-pump","g-ref"],["g-trig","g-ref","g-box"],["g-box","g-out"],["g-camera","g-out","g-probe","g-sample"],["g-camera"],["g-camera"]];
function setStage(i){
  S.stage=i;
  [...$("stages").children].forEach((b,j)=>b.setAttribute("aria-pressed",j===i));
  $("caption").innerHTML=I18N[lang].cap[i];
  const sc=$("scene");sc.classList.toggle("focus",i>0);
  sc.querySelectorAll(".grp").forEach(g=>g.classList.toggle("hl",STAGE_HL[i].includes(g.id)));
  $("c-timing").style.outline=[2,3,4,7].includes(i)?`2px solid ${css("--accent")}`:"";
  $("c-spec").style.outline=[5,6].includes(i)?`2px solid ${css("--accent")}`:"";
  $("c-log").style.outline=i===7?`2px solid ${css("--accent")}`:"";
}
function applyLang(){
  document.querySelectorAll("[data-i18n]").forEach(el=>{const v=I18N[lang][el.dataset.i18n];if(typeof v==="string")el.textContent=v;});
  $("stages").innerHTML=I18N[lang].st.map((s,i)=>`<button class="stage" aria-pressed="false">${s}</button>`).join("");
  [...$("stages").children].forEach((b,i)=>b.onclick=()=>{setStage(i);ga("phaselock_demo_stage",{stage:i});});
  setButtons();setStage(S.stage);drawRuns();
}
function setButtons(){
  $("play").textContent=S.playing?T("pause"):T("play");
  $("lock").textContent=S.lock?T("lockOn"):T("lockOff");$("lock").classList.toggle("on",S.lock);
  $("tscheck").textContent=S.ts?T("tsOn"):T("tsOff");$("tscheck").classList.toggle("on",S.ts);
}
$("play").onclick=()=>{S.playing=!S.playing;setButtons();};
$("step").onclick=()=>{S.playing=false;setButtons();advance(1);};
$("restart").onclick=()=>{restart();ga("phaselock_demo_restart");};
$("lock").onclick=()=>{S.lock=!S.lock;setButtons();restart();ga("phaselock_demo_lock_toggle",{lock:S.lock?"on":"off"});};
$("tscheck").onclick=()=>{S.ts=!S.ts;setButtons();restart();};
$("drop").onclick=()=>{S.dropNext=true;ga("phaselock_demo_drop_frame");};
$("speed").onchange=e=>S.speed=+e.target.value;
$("rate").onchange=e=>{S.rateKHz=+e.target.value;restart();};

// tooltips
const tip=$("tip");
document.querySelectorAll("[data-tip]").forEach(el=>{
  const show=e=>{tip.textContent=I18N[lang].tips[el.dataset.tip];tip.style.opacity=1;const x=Math.max(8,Math.min(e.clientX+12,innerWidth-270));tip.style.left=x+"px";tip.style.top=(e.clientY+14)+"px";};
  el.addEventListener("pointermove",show);el.addEventListener("pointerdown",show);
  el.addEventListener("pointerleave",()=>tip.style.opacity=0);
});

/* ---------- loop ---------- */
function advance(dt){
  const t1=S.t+dt;
  for(let k=Math.floor(S.t)+1;k<=Math.floor(t1);k++){
    if(S.done && S.lock && k>S.doneT+4) restart();   // pause 4 pulses, then start the next 10-pair acquisition
    if(k>=S.nextK) spawn(k);
  }
  S.t=t1;
}
let last=performance.now();
function frame(now){
  const dt=Math.min(0.1,(now-last)/1000);last=now;
  if(!DLG.open && !figVisible){requestAnimationFrame(frame);return;}   // off screen: pause
  if(S.playing) advance(dt*S.speed);
  renderScene();
  if(!DLG.open){requestAnimationFrame(frame);return;}
  renderTiming();renderSpec();
  if(logDirty){$("log").innerHTML=S.log.map(([s,c])=>`<span class="${c}">${s.replace(/</g,"&lt;")}</span>`).join("\n");$("log").scrollTop=1e6;logDirty=false;}
  requestAnimationFrame(frame);
}
/* ---------- inline figure <-> dialog ---------- */
function ga(name,p){try{if(window.gtag)window.gtag("event",name,p||{});}catch(e){}}
const SCENE=$("scene"),HOME=$("pl-scene-home"),SLOT=$("pl-scene-slot");
let figVisible=true;
if("IntersectionObserver" in window) new IntersectionObserver(es=>{figVisible=es[0].isIntersecting;}).observe(FIG);
function openDemo(){
  if(DLG.open) return;
  SLOT.appendChild(SCENE);DLG.appendChild(tip);
  if(DLG.showModal) DLG.showModal(); else DLG.setAttribute("open","");
  setStage(0);logDirty=true;ga("phaselock_demo_open");
}
function onClose(){
  HOME.appendChild(SCENE);document.body.appendChild(tip);tip.style.opacity=0;setStage(0);
  if(location.hash==="#how-it-works") history.replaceState(null,"",location.pathname+location.search);
}
document.querySelectorAll(".pl-open").forEach(b=>b.addEventListener("click",()=>{if(location.hash!=="#how-it-works")history.replaceState(null,"","#how-it-works");openDemo();}));
$("pl-close").addEventListener("click",()=>DLG.close());
DLG.addEventListener("close",onClose);
DLG.addEventListener("click",e=>{if(e.target===DLG)DLG.close();});   // click on backdrop
const fromHash=()=>{if(location.hash==="#how-it-works")openDemo();};
window.addEventListener("hashchange",fromHash);
document.body.appendChild(tip);

S.t=0.3;restart();
if(!S.playing){advance(6);} // reduced motion: show a filled still frame
applyLang();
fromHash();
requestAnimationFrame(frame);
})();
