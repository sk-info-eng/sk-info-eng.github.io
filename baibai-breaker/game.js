// 倍々ブレイカー / Baibai Breaker — shared game code. Page text comes from window.BBL (set by each language page).
{
const cv=document.getElementById('cv'),$=id=>document.getElementById(id),L=window.BBL;let cx=cv.getContext('2d');
const WW=480,WH=780,COLS=10,ROWS=9,GX=12,GY=70,CW=(WW-24)/COLS,CH=26,PY=WH-56,SPD=470,CAP=600;
let VW=0,VH=0,SC=1,OX=0,OY=0,DSC=1;
let RS=2; // render-scale cap; lowered to 1.5 only as a last resort when even the light mode stays slow
function fit(){const r=cv.getBoundingClientRect(),d=Math.min(RS,devicePixelRatio||1);VW=r.width;VH=r.height;cv.width=VW*d;cv.height=VH*d;SC=Math.min(VW/WW,VH/WH);OX=(VW-WW*SC)/2;OY=(VH-WH*SC)/2;cx.setTransform(d,0,0,d,0,0);DSC=d*SC}
const ro=new ResizeObserver(fit);ro.observe(cv);
let R=Math.random;const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;let S=null,AC=null,mute=false,best=0,last=null;
try{best=+localStorage.getItem('baibaiBest')||0}catch(e){}
const STARS=Array.from({length:90},()=>({x:R()*480,y:R()*780,z:.2+R()*.8}));
const TI=[[25,'NICE!','#35e8ff'],[50,'GREAT!!','#9dff4f'],[200,'GODLIKE!!!','#ff4fd8'],[350,'BEYOND!!!!','#ffffff']];
const GC={'×2':'#35e8ff','+3':'#9dff4f','×3':'#ff4fd8','×5':'#ffd23f'};
const ITEMS=['SPLIT','WIDE','FIRE','+10','LASER','SHIELD'],IB={SPLIT:'SPLIT ×3!',WIDE:'WIDE PADDLE',FIRE:'FIRE BALL!','+10':'+10 BALLS',LASER:'LASER!!',SHIELD:'SHIELD!'};
const BD=()=>1+lv('bossd')*.15,ID=()=>1+lv('itemd')*.15; // boss damage / item duration upgrades
let DAILY=null,LM=0;const DM=k=>!!DAILY&&DAILY.mod===k; // daily challenge (seeded run with one rule change)
let VIB=true,CTL='abs',BGMON=true;try{VIB=localStorage.getItem('baibaiVib')!=='0';CTL=localStorage.getItem('baibaiCtl')||'abs';BGMON=localStorage.getItem('baibaiBgm')!=='0'}catch(e){}
function vib(p){if(VIB&&navigator.vibrate&&S&&!S.demo)try{navigator.vibrate(p)}catch(e){}}
const IDL=2.5,IDS=2.5; // paddle left still: starts shrinking after IDL s, gone after IDL+IDS s
// ---- sound
const ls={};
let OUT=null,NB=null;function out(){if(!OUT){OUT=AC.createDynamicsCompressor();OUT.connect(AC.destination)}return OUT}
function noise(d,v,f,q){if(!AC||mute)return;if(!NB){NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const a=NB.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=R()*2-1}
const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=NB;fl.type='bandpass';fl.frequency.setValueAtTime(f,t);fl.frequency.exponentialRampToValueAtTime(Math.max(60,f*.25),t+d);fl.Q.value=q||1;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl);fl.connect(g);g.connect(out());s.start(t);s.stop(t+d+.02)}
function tone(f,d,ty,v,sl){if(!AC||mute)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=ty;o.frequency.setValueAtTime(f,t);if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(40,f*sl),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(out());o.start(t);o.stop(t+d+.02)}
function arp(a,gap,ty,v){a.forEach((f,i)=>setTimeout(()=>tone(f,.14,ty,v),i*gap))}
function sfx(k,n){if(S&&S.demo)return;const t=performance.now(),gap={beat:500,clutch:300,ret:60,hit:28,brk:35,gate:45,fw:70,tick:28,warn:450,big:200,ting:40,warp:80,zap:90,gateBig:120,nova:300,mega:300,gather:300}[k]||60;if(ls[k]&&t-ls[k]<gap)return;ls[k]=t;
if(k=='hit')tone(330+Math.min(S.rate,160)*7,.05,'square',.03);
else if(k=='brk'){const f=520+Math.min(S.rate,160)*9;tone(f,.08,'triangle',.05,1.5);tone(f*1.5,.06,'sine',.025,1.5)}
else if(k=='gate')tone(600+Math.min(n||0,40)*25,.1,'sine',.06,2);
else if(k=='boom'){tone(80,.4,'sawtooth',.1,.3);noise(.5,.35,1800,.7)}
else if(k=='big'){tone(60,.9,'sawtooth',.14,.25);tone(120,.6,'square',.06,.3);noise(1,.5,2500,.5);arp([1047,1319,1568,2093],50,'square',.04)}
else if(k=='fw'){noise(.4,.2,2600+R()*1500,.8);tone(700+R()*900,.3,'sine',.035,.4)}
else if(k=='tier'){arp([784,1047,1319,1568,2093],40,'square',.05);noise(.4,.15,5000,.6)}
else if(k=='tick')tone(1100+Math.min(n||0,40)*30,.05,'square',.025);
else if(k=='warn')tone(880,.08,'square',.035);
else if(k=='wake')tone(440,.14,'sine',.06,2.5);
else if(k=='start'){noise(.7,.18,900,.6);tone(220,.45,'sine',.07,4)}
else if(k=='item')arp([660,880,1320],50,'square',.05);
else if(k=='clear'){arp([523,659,784,1047,1319,1568,2093],55,'square',.06);setTimeout(()=>{for(const f of[523,659,784,1047])tone(f,1.1,'triangle',.06)},420);tone(65,1.3,'sawtooth',.11,.5);noise(1.3,.3,6000,.4)}
else if(k=='lose'){tone(220,.5,'sawtooth',.07,.3);noise(.3,.15,600,.8)}
else if(k=='ting')tone(1900,.05,'triangle',.025,.8);
else if(k=='warp')tone(300,.18,'sine',.06,4);
else if(k=='zap'){tone(1400,.06,'sawtooth',.025,.3)}
else if(k=='boss'){arp([220,0,220,0,220],120,'square',.06);tone(55,1.2,'sawtooth',.12,.8)}
else if(k=='ready')arp([880,1320,1760],55,'square',.05);
else if(k=='gather'){tone(180,.6,'sawtooth',.08,6);noise(.6,.25,500,.5)}
else if(k=='mega'){tone(55,.9,'square',.13,.5);noise(.7,.35,1200,.5);arp([523,784,1047,1568],45,'square',.05)}
else if(k=='gateBig'){const p=Math.pow(1.26,(n||1)-1);tone(320*p,.35,'square',.08,3);tone(480*p,.3,'triangle',.05,2);noise(.35,.25,3200,.6)}
else if(k=='beat'){tone(62,.16,'sine',.16,.6);setTimeout(()=>tone(56,.14,'sine',.12,.6),140)}
else if(k=='clutch')arp([1047,1568,2093],40,'square',.05);
else if(k=='ret')tone(520,.12,'square',.05,1.8);
else if(k=='nova'){noise(1.4,.55,1500,.4);tone(38,1.4,'sawtooth',.17,.5);tone(76,1,'square',.07,.4);arp([1047,1319,1568,2093,2637,3136],45,'square',.05)}
else if(k=='melt')arp([392,523,659,784,1047,1319,1568,2093],45,'square',.05)}
// ---- setup
function buildStage(s){const R0=R;if(DAILY)R=rng(DAILY.seed+s*7919);const g=[];const top=2+s*2.6+s*s*.35,bs=s%5==0;
for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){if(s<3&&r>=ROWS-(3-s)*2||bs&&r>=4){g.push(null);continue}if(R()<.08){g.push(null);continue}if((s>=4||DM('steel'))&&!bs&&R()<(DM('steel')?.12:.045)){g.push({hp:1,mh:1,t:4,fl:0});continue}
const q=R();const gl=.07+lv('luck')*.015+(DM('gold')?.08:0),t=q<gl?1:q<gl+.08?2:0;const hp=t==1?1:Math.max(1,Math.round(top*(.35+.65*(1-r/ROWS))*(.6+R()*.6)));g.push({hp,mh:hp,t,fl:0})}
if(s>=3&&!bs){const nb=s>=6?2:1,cs=[];for(let k=0;k<nb;k++){let c0;do{c0=R()*(COLS-1)|0}while(cs.some(c=>Math.abs(c-c0)<2));cs.push(c0);const r0=1+k*2,hp=Math.round(top*(18+s*2)),o={hp,mh:hp,t:3,fl:0,boss:1,c0,r0};for(const[dr,dc]of[[0,0],[0,1],[1,0],[1,1]])g[(r0+dr)*COLS+c0+dc]=o}}
S.fu=null;S.ms=0;S.grid=g;S.top=top;S.off=0;S.ts=0;S.sm=1;S.en=[];S.bl=[];S.enT=3;S.stun=0;S.bossSt=bs;S.bm=[];
S.po=s>=5&&s%2==1?[{x:50+R()*70,y:300+R()*90,c:'#35e8ff'},{x:WW-50-R()*70,y:330+R()*90,c:'#ff4fd8'}]:null;
if(bs){const hp=Math.round((260+s*70)*(DM('core')?1.5:1));S.en.push({k:'core',x:WW/2,y:240,vx:55,r:40,hp,mh:hp,fl:0,t:0,cd:2.2,a:0,in:1})}
const ks=[['×2',140,520],['+3',110,430]];if(s>=3)ks.push(['×3',100,610]);if(s>=5)ks.push(['×2',90,360]);if(s>=7)ks.push(['×5',64,475,1.6]);for(let j=0;j<C('g_add');j++)ks.push(['×2',110,j?565:395]);if(C('g_up')>=1)ks.forEach(k=>{if(k[0]=='×2')k[0]='×3'});if(C('g_up')>=2)ks.forEach(k=>{if(k[0]=='+3')k[0]='×3'});if(DM('gates'))ks.forEach(k=>k[1]*=1.35);
S.gates=ks.map((k,i)=>({id:i,k:k[0],w:k[1]*(1+lv('gate')*.08)*(1+C('g_wide')*.25),y:k[2],x:R()*(WW-k[1]*(1+lv('gate')*.08)*(1+C('g_wide')*.25)),v:(70+s*12)*(k[3]||1)*(1-C('g_wide')*.2)*(R()<.5?-1:1),pulse:0}));R=R0}
function reset(){S={st:1,lives:3+lv('life'),score:0,balls:[],pt:[],tx:[],caps:[],px:WW/2,pw:96,wide:0,fire:0,hold:1,holdT:2.5,t:0,hits:[],rate:0,maxB:1,maxR:0,shake:0,flash:0,ban:null,clear:0,run:1,paused:0,melt:0,bricks:0,rg:[],hm:[],cl:null,slowT:0,slowK:1,tier:0,idle:0,mv:0,lpx:WW/2,pk:1,bgp:0,sp:0,np:0,pf:0,rf:0,pi:0,nm:1,cards:{},fg:0,fu:null,pick:null,laser:0,shield:0,shF:0,lzT:0,bm:[],grz:0};buildStage(1);S.balls=trio()}
function newBall(x,y,a){return{x,y,vx:Math.cos(a)*SPD,vy:Math.sin(a)*SPD,gc:{}}}
function trio(){const n=(DM('many')?10:3)+lv('balls');return Array.from({length:n},(_,i)=>newBall(S.px,PY-8,-Math.PI/2+(i/(n-1)-.5)*(.7+n*.04)))}
// ---- input
const keys={};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=1;if(S&&S.pick&&'123'.includes(k)&&k.length==1){const c=S.pick[+k-1];if(c)nextStage(c[0]);return}if((k=='f'||k=='shift'||k=='enter')&&S&&S.run&&!S.demo){fuseBtn();e.preventDefault()}if(k==' '&&S&&S.run){launch();e.preventDefault()}if(k=='p')togglePause()});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});
function toW(e){const r=cv.getBoundingClientRect();return (e.clientX-r.left-OX)/SC}
let lastX=0;const rel=e=>CTL=='rel'&&e.pointerType!='mouse';
cv.addEventListener('contextmenu',e=>{e.preventDefault();if(S&&S.run&&!S.demo)fuseBtn()});
cv.addEventListener('pointerdown',e=>{if(!S||!S.run||S.demo)return;if(e.button==2)return;{const r=cv.getBoundingClientRect(),wx=toW(e),wy=(e.clientY-r.top-OY)/SC;if((wx-FBX)**2+(wy-FBY)**2<(FBR+10)**2){fuseBtn();return}}lastX=toW(e);if(!(S.stun>0)&&!rel(e))S.px=clampN(lastX,S.pw/2,WW-S.pw/2);launch()});
cv.addEventListener('pointermove',e=>{if(!S||!S.run||S.paused||S.stun>0||S.demo)return;if(e.pointerType=='mouse'||e.buttons||e.pressure>0){const x=toW(e);S.px=clampN(rel(e)?S.px+(x-lastX)*1.6:x,S.pw/2,WW-S.pw/2);lastX=x}});
function launch(){if(S.hold){S.hold=0;for(const b of S.balls){const a=-Math.PI/2+(R()-.5)*.5;b.vx=Math.cos(a)*SPD;b.vy=Math.sin(a)*SPD}}}
function togglePause(){if(!S||!S.run||S.demo)return;S.paused=!S.paused;$('pz').textContent=S.paused?L.resume:L.pause}
$('pz').onclick=togglePause;$('snd').onclick=()=>{mute=!mute;$('snd').textContent=mute?L.sndOff:L.sndOn};
function start(mode){LM=mode=mode?1:0;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}
DAILY=mode?daily():null;fit();reset();$('ovS').hidden=true;$('ovO').hidden=true;banner(DAILY?'DAILY':'STAGE 1',DAILY?'#ffd23f':'#35e8ff');if(DAILY)txt(WW/2,WH*.45+44,L.MOD[DAILY.mod],'#ffd23f',16);bgmStart()}
// ---- ad break between games (AdSense H5 games ads). Without the ad library the game just restarts.
function restart(){const ok=window.adsbygoogle&&adsbygoogle.loaded===true;if(!ok){start(LM);return}
let done=false,shown=false;const go=()=>{if(done)return;done=true;start(LM)};
setTimeout(()=>{if(!shown)go()},2500);
try{adBreak({type:'next',name:'restart',beforeAd(){shown=true;try{AC&&AC.suspend()}catch(e){}},afterAd(){try{AC&&AC.resume()}catch(e){}},adBreakDone:go})}catch(e){go()}}
$('go').onclick=()=>start(0);$('re').onclick=restart;
// ---- helpers
function clampN(v,a,b){return Math.max(a,Math.min(b,v))}
function banner(s,c){S.ban={s,c,life:1.4}}
function txt(x,y,s,c,z){if(S.tx.length>40)S.tx.shift();S.tx.push({x,y,s,c,z,life:.7})}
function addP(p){if(S.pt.length<800)S.pt.push(p);else{S.pi=(S.pi+1)%800;S.pt[S.pi]=p}}
function burst(x,y,c,n,sp,gr,lf){for(let i=0;i<n;i++){const a=R()*6.283,v=(.3+R())*sp;addP({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:(lf||.3)+R()*.4,c,r:1.5+R()*2.5,g:gr||0})}}
function spark(x,y,c,n){for(let i=0;i<n;i++){const a=R()*6.283,v=150+R()*200;addP({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.12+R()*.18,c,r:1+R()*1.2,g:0})}}
const rainbow=()=>`hsl(${(R()*24|0)*15},100%,`;
function ring(x,y,c,sp,life,w){if(S.rg.length>40)S.rg.shift();S.rg.push({x,y,c,r:4,sp:sp*10,life,ml:life,w})}
function slow(k,t){if(RM)return;S.slowK=Math.min(S.slowT>0?S.slowK:1,k);S.slowT=Math.max(S.slowT,t)}
function FXP(){return Math.min(1,30/(S.rate+10))}
function bigBoom(x,y,c){burst(x,y,c,90,420,0,.5);burst(x,y,'#ffffff',30,260);ring(x,y,c,60,.7,9);ring(x,y,'#ffffff',38,.5,4);ring(x,y,c,22,.9,3);S.shake=Math.max(S.shake,22);S.flash=Math.max(S.flash,.45);S.bgp=1;slow(.3,.5);sfx('big')}
function firework(){const x=60+R()*(WW-120),y=110+R()*300,c=rainbow()+'62%)';for(let i=0;i<46;i++){const a=i/46*6.283,v=150+R()*70;addP({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.8+R()*.5,c,r:1.6+R()*1.6,g:170})}burst(x,y,'#ffffff',8,90);ring(x,y,c,30,.5,3);sfx('fw')}
function cell(x,y){const c=Math.floor((x-GX)/CW),r=Math.floor((y-GY-S.off)/CH);if(c<0||c>=COLS||r<0||r>=ROWS)return -1;const i=r*COLS+c;return S.grid[i]&&S.grid[i].hp>0?i:-1}
function hue(b){if(b.t==4)return'#7f8aa8';if(b.t==3)return'#a64dff';if(b.t==1)return'#ffd23f';if(b.t==2)return'#2a2f45';const q=Math.round(Math.min(1,b.hp/S.top)*48)/48;return`hsl(${(190+q*140).toFixed(1)},90%,${(60-q*12).toFixed(1)}%)`} // 49 shades, so glow sprites can be cached
function center(i){const b=S.grid[i];if(b&&b.boss)return[GX+(b.c0+1)*CW,GY+S.off+(b.r0+1)*CH];return[GX+(i%COLS+.5)*CW,GY+S.off+(Math.floor(i/COLS)+.5)*CH]}
function damage(i,d){const b=S.grid[i];if(!b||b.hp<=0)return;if(b.t==4){if(R()<.25){const[x,y]=center(i);spark(x,y,'#cfd8ff',2)}sfx('ting');return}b.hp-=b.t==3?d*BD():d;b.fl=.06;S.hits.push(S.t);const m=1+Math.floor(S.rate/50);S.score+=d*S.st*m;sfx('hit');if(R()<FXP()*.6){const[x,y]=center(i);spark(x,y,hue(b),2)}
if(b.hp<=0){const[x,y]=center(i),bc=hue({hp:b.mh,t:b.t});burst(x,y,bc,14,240);if(R()<FXP())ring(x,y,bc,24,.35,3);S.shake=Math.max(S.shake,Math.min(5,2+S.rate/40));S.bgp=Math.min(1,S.bgp+.06);if(R()<FXP()*.4)txt(x,y,'+'+(b.mh*10*S.st*m).toLocaleString(),'#ffffff',12);S.score+=b.mh*10*S.st*m;S.bricks++;sfx('brk');fuseGain(.0025);if(C('brick_ball')&&!S.fu&&S.balls.length<CAP&&R()<C('brick_ball')*.12)S.balls.push(newBall(x,y,R()*6.283));
if(C('chain_boom')&&CB<80&&R()<C('chain_boom')*.3){CB++;const cc=i%COLS,cr=Math.floor(i/COLS);ring(x,y,'#ff8a3f',18,.25,2);for(const[dc,dr]of[[1,0],[-1,0],[0,1],[0,-1]]){const nc=cc+dc,nr=cr+dr;if(nc>=0&&nc<COLS&&nr>=0&&nr<ROWS)damage(nr*COLS+nc,1)}}
if(b.t==1){S.caps.push({x,y,k:ITEMS[R()*ITEMS.length|0]})}
if(b.t==3){bigBoom(x,y,'#c77dff');banner('BOSS DOWN!','#c77dff');S.caps.push({x:x-24,y,k:'SPLIT'},{x:x+24,y,k:ITEMS[1+R()*(ITEMS.length-1)|0]})}
if(b.t==2){sfx('boom');S.shake=Math.max(S.shake,12);burst(x,y,'#ff8a3f',36,340);burst(x,y,'#ffe08a',12,160);ring(x,y,'#ff8a3f',30,.4,6);S.flash=Math.max(S.flash,.08);txt(x,y,'BOOM!','#ff8a3f',20);const c=i%COLS,r=Math.floor(i/COLS);
for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const cc=c+dc,rr=r+dr;if((dc||dr)&&cc>=0&&cc<COLS&&rr>=0&&rr<ROWS)damage(rr*COLS+cc,3+S.st*2)}}}}
function multiply(b,g){const n=g.k=='×2'?1:g.k=='×3'?2:g.k=='×5'?4:3,sp=Math.hypot(b.vx,b.vy);let made=0;
for(let j=0;j<n;j++){if(S.balls.length>=CAP){S.score+=50*S.st;continue}const a=Math.atan2(b.vy,b.vx)+(R()-.5)*.9;const nb={x:b.x,y:b.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,gc:Object.assign({},b.gc)};S.balls.push(nb);made++}
g.pulse=.25;if(made){S.np=1;fuseGain(.003*made/Math.sqrt(S.balls.length/10+1));sfx('gate',S.balls.length/10);if(R()<(S.balls.length>100?.03:.3)){const gc=GC[g.k];ring(b.x,g.y,gc,16,.3,2);spark(b.x,g.y,gc,3)}if(R()<(S.balls.length>100?.03:.25))txt(b.x,g.y-14,g.k,GC[g.k],18)}}
function item(k){sfx('item');S.flash=.2;ring(S.px,PY,'#ffd23f',40,.5,5);burst(S.px,PY,'#ffd23f',24,260);banner(IB[k],'#ffd23f');
if(k=='SPLIT'){const L=S.balls.length;for(let i=0;i<L;i++){const b=S.balls[i];for(let j=0;j<2;j++){if(S.balls.length>=CAP)break;const a=Math.atan2(b.vy,b.vx)+(j?.5:-.5);S.balls.push({x:b.x,y:b.y,vx:Math.cos(a)*SPD,vy:Math.sin(a)*SPD,gc:Object.assign({},b.gc)})}}}
else if(k=='WIDE')S.wide=12*ID();else if(k=='FIRE')S.fire=6*ID();else if(k=='LASER'){S.laser=6*ID();S.lzT=0;ach('laser')}else if(k=='SHIELD')S.shield=10*ID();
else for(let j=0;j<10&&S.balls.length<CAP;j++)S.balls.push(newBall(S.px,PY-10,-Math.PI/2+(j-4.5)*.12))}
function over(){S.run=0;
M.rec=(M.rec||[]).concat([{s:S.score,st:S.st,b:S.maxB,d:Date.now(),y:DAILY?1:0}]).sort((a,b)=>b.s-a.s).slice(0,10);
if(DAILY){ach('daily');try{const o=JSON.parse(localStorage.getItem('baibaiDaily')||'{}');if(o.d!==DAILY.day||S.score>(o.best||0))localStorage.setItem('baibaiDaily',JSON.stringify({d:DAILY.day,best:Math.max(o.d===DAILY.day?o.best||0:0,S.score)}))}catch(e){}}
if(S.score>best){best=S.score;try{localStorage.setItem('baibaiBest',best)}catch(e){}}
last={score:S.score,st:S.st,maxB:S.maxB,maxR:S.maxR,mm:S.mm||0,bd:Object.keys(S.cards||{}).map(k=>CI[k]).join('')};$('best').textContent=S.score>=best?L.newBest:L.best+' '+best.toLocaleString();
$('stats').innerHTML=[[L.st_score,S.score.toLocaleString()],[L.st_stage,S.st],[L.st_maxB,S.maxB],[L.st_maxR,S.maxR],[L.st_fus,S.nf||0],[L.st_mega,(S.mm||0).toLocaleString()],[L.st_best,best.toLocaleString()]].map(a=>`<div>${a[0]}<b>${a[1]}</b></div>`).join('');
{const own=Object.entries(S.cards||{});$('build').textContent=own.length?L.build+own.map(([k,v])=>CI[k]+' '+L.CARDS[k][0]+(v>1?' Lv'+v:'')).join(' / '):''}$('cpm').textContent='';$('cpt').hidden=true;$('ovO').hidden=false;$('re').focus();const e=Math.max(1,(S.st-1)*12+Math.floor(S.bricks/15)+Math.floor(S.maxB/25));M.c+=e;M.runs=(M.runs||0)+1;saveM();$('earn').textContent=TX.earn.replace('{e}',e).replace('{c}',M.c);showDaily()}
$('cp').onclick=async()=>{const r=last;if(!r)return;const s=L.share(r)+' '+location.origin+location.pathname;
try{await navigator.clipboard.writeText(s);$('cpm').textContent=L.copied}catch(e){$('cpt').hidden=false;$('cpt').value=s;$('cpt').select();$('cpm').textContent=L.copyManual}};
// ---- meta progression: medals earned each run buy permanent upgrades
const TX=L.TX;
const UPG=[{k:'balls',max:5,base:40,v:l=>(3+l)+TX.ball},{k:'paddle',max:5,base:30,v:l=>Math.round((96+l*6)/96*100)+'%'},{k:'gate',max:5,base:35,v:l=>(100+l*8)+'%'},
{k:'luck',max:5,base:30,v:l=>(7+l*1.5)+'%'},{k:'armor',max:5,base:25,v:l=>(.8*(1-l*.15)).toFixed(2)+TX.sec},{k:'slow',max:5,base:35,v:l=>(100-l*6)+'%'},{k:'life',max:2,base:150,v:l=>3+l},
{k:'itemd',max:5,base:40,v:l=>(100+l*15)+'%'},{k:'bossd',max:5,base:45,v:l=>(100+l*15)+'%'}];
let M={c:0,lv:{},rec:[],en:0,skin:'neon',own:{}};try{const o=JSON.parse(localStorage.getItem('baibaiMeta')||'null');if(o&&typeof o=='object')M={c:Math.max(0,Math.floor(+o.c||0)),runs:+o.runs||0,lv:o.lv&&typeof o.lv=='object'?o.lv:{},rec:Array.isArray(o.rec)?o.rec.slice(0,10):[],en:+o.en||0,skin:typeof o.skin=='string'?o.skin:'neon',own:o.own&&typeof o.own=='object'?o.own:{}}}catch(e){}
function lv(k){if(DAILY)return 0;const u=UPG.find(x=>x.k==k);return Math.max(0,Math.min(u?u.max:0,Math.floor(+M.lv[k]||0)))}
const cost=u=>Math.round(u.base*Math.pow(1.7,lv(u.k)));
function saveM(){try{localStorage.setItem('baibaiMeta',JSON.stringify(M))}catch(e){}}
function showCoins(){const t=TX.have.replace('{c}',M.c);$('coinS').textContent=t;$('coinU').textContent=t}
function renderUp(){showCoins();$('upH').textContent=TX.hint;$('upL').innerHTML=UPG.map(u=>{const l=lv(u.k),mx=l>=u.max,c=cost(u),n=TX.names[u.k];
return `<div><b>${n[0]} <span>${TX.lv} ${l}/${u.max}</span><small>${n[1]}${L.colon}${u.v(l)}${mx?'':' → '+u.v(l+1)}</small></b><button type="button" data-k="${u.k}" ${mx||M.c<c?'disabled':''}>${mx?TX.max:TX.buy+' '+c}</button></div>`}).join('');renderSkins()}
$('upL').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;const u=UPG.find(x=>x.k==b.dataset.k);if(!u||lv(u.k)>=u.max)return;const c=cost(u);if(M.c<c)return;M.c-=c;M.lv[u.k]=lv(u.k)+1;saveM();renderUp();sfx('item')});
let upFrom=null;function openUp(from){upFrom=from;$(from).hidden=true;renderUp();$('ovU').hidden=false;$('upX').focus()}
$('upB').onclick=()=>openUp('ovS');$('upB2').onclick=()=>openUp('ovO');$('upX').onclick=()=>{$('ovU').hidden=true;$(upFrom||'ovS').hidden=false;showCoins()};
showCoins();
const SKINS=[{id:'neon',cost:0,ball:'#e9fbff',glow:'#35e8ff',trail:'rgba(120,215,255,.32)',pad:['#35e8ff','#ff4fd8']},{id:'gold',cost:150,ball:'#fff3c4',glow:'#ffd23f',trail:'rgba(255,210,63,.32)',pad:['#ffd23f','#ff8a3f']},
{id:'sakura',cost:250,ball:'#ffe6f5',glow:'#ff7ac8',trail:'rgba(255,122,200,.32)',pad:['#ff9ad5','#ffffff']},{id:'toxic',cost:350,ball:'#efffd8',glow:'#9dff4f',trail:'rgba(157,255,79,.3)',pad:['#9dff4f','#35e8ff']},{id:'void',cost:600,ball:'#e2d2ff',glow:'#a64dff',trail:'rgba(166,77,255,.36)',pad:['#a64dff','#ff4f4f']}];
const SK=()=>SKINS.find(k=>k.id==M.skin&&(k.cost==0||M.own[k.id]))||SKINS[0];
function renderSkins(){$('skinL').innerHTML=SKINS.map(k=>{const own=k.cost==0||M.own[k.id],on=SK().id==k.id;return `<button type="button" data-s="${k.id}" class="${on?'on':''}" ${!own&&M.c<k.cost?'disabled':''}><i style="background:${k.glow};box-shadow:0 0 10px ${k.glow}"></i>${L.SKIN[k.id]}<small>${on?L.equipped:own?L.equip:'🪙 '+k.cost}</small></button>`}).join('')}
$('skinL').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(!b)return;const k=SKINS.find(x=>x.id==b.dataset.s);if(!k)return;if(!(k.cost==0||M.own[k.id])){if(M.c<k.cost)return;M.c-=k.cost;M.own[k.id]=1;sfx('item')}M.skin=k.id;saveM();renderUp()});
// ---- achievements (each pays medals once)
const ACH=[['b100',30],['b300',60],['b600',120],['melt',40],['st5',40],['st10',80],['st15',150],['core',100],['en10',50],['grz50',50],['nomiss',80],['laser',20],['score1m',100],['daily',30],['fusion',30],['mega1000',150],['cards5',40],['allgates',80],['clutch',40]];
let AH={};try{const o=JSON.parse(localStorage.getItem('baibaiAch')||'{}');if(o&&typeof o=='object')AH=o}catch(e){}
function ach(id){if(AH[id]||!S||S.demo)return;const a=ACH.find(x=>x[0]==id);if(!a)return;AH[id]=1;try{localStorage.setItem('baibaiAch',JSON.stringify(AH))}catch(e){}M.c+=a[1];saveM();(S.toast=S.toast||[]).push({s:'🏆 '+L.ACH[id][0]+'  +'+a[1],life:3});sfx('tier')}
function achChk(){const n=S.balls.length;if(n>=100)ach('b100');if(n>=300)ach('b300');if(n>=600)ach('b600');if(S.st>=5)ach('st5');if(S.st>=10)ach('st10');if(S.st>=15)ach('st15');if(S.score>=1e6)ach('score1m');if(S.grz>=50)ach('grz50');if(S.st>=5&&S.nm)ach('nomiss')}
function renderAch(){const d=n=>new Date(n).toLocaleDateString();
$('recL').innerHTML=(M.rec||[]).length?M.rec.map((r,i)=>`<li><b>${i+1}</b><span>${r.s.toLocaleString()}</span><small>${L.recLine(r)}${r.y?' · DAILY':''} · ${d(r.d)}</small></li>`).join(''):`<li class="none">${L.noRec}</li>`;
$('achL').innerHTML=ACH.map(a=>`<div class="${AH[a[0]]?'got':''}"><b>${AH[a[0]]?'🏆':'🔒'} ${L.ACH[a[0]][0]}</b><small>${L.ACH[a[0]][1]} · +${a[1]}</small></div>`).join('');$('achC').textContent=L.achCount(ACH.filter(a=>AH[a[0]]).length,ACH.length)}
let achFrom=null;function openAch(from){achFrom=from;$(from).hidden=true;renderAch();$('ovA').hidden=false;$('achX').focus()}
$('achB').onclick=()=>openAch('ovS');$('achB2').onclick=()=>openAch('ovO');$('achX').onclick=()=>{$('ovA').hidden=true;$(achFrom||'ovS').hidden=false};
// ---- daily challenge: same stages and one rule change for everyone on the same day
const MODS=['gates','fast','gold','many','steel'];
function hashS(t){let h=2166136261;for(const ch of t)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0}
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function daily(){const n=new Date(),day=n.getFullYear()+'-'+(n.getMonth()+1)+'-'+n.getDate(),h=hashS('baibai'+day);return{day,seed:h,mod:MODS[h%MODS.length]}}
function showDaily(){const d=daily();let b=0;try{const o=JSON.parse(localStorage.getItem('baibaiDaily')||'{}');if(o.d===d.day)b=o.best||0}catch(e){}$('dailyI').textContent=L.dailyInfo(L.MOD[d.mod],b)}
showDaily();$('dailyB').onclick=()=>start(1);
// ---- settings: vibration, touch control, music
function showSet(){$('vibB').textContent=VIB?L.vibOn:L.vibOff;$('ctlB').textContent=CTL=='rel'?L.ctlRel:L.ctlAbs;$('bgm').textContent=BGMON?L.bgmOn:L.bgmOff}
$('vibB').onclick=()=>{VIB=!VIB;try{localStorage.setItem('baibaiVib',VIB?'1':'0')}catch(e){}showSet();if(VIB&&navigator.vibrate)try{navigator.vibrate(20)}catch(e){}};
$('ctlB').onclick=()=>{CTL=CTL=='rel'?'abs':'rel';try{localStorage.setItem('baibaiCtl',CTL)}catch(e){}showSet()};
$('bgm').onclick=()=>{BGMON=!BGMON;try{localStorage.setItem('baibaiBgm',BGMON?'1':'0')}catch(e){}showSet();if(BGMON)bgmStart()};showSet();
// ---- background music: an original synth loop scheduled ahead on the audio clock
let BG=null;const PROG=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],mf=n=>440*Math.pow(2,(n-69)/12);
function bgmOut(){if(!BG.g){BG.g=AC.createGain();BG.g.gain.value=.55;BG.g.connect(out())}return BG.g}
function bn(f,t,d,ty,v,sl){const o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(sl)o.frequency.exponentialRampToValueAtTime(f*sl,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(bgmOut());o.start(t);o.stop(t+d+.03)}
function hat(t,v){if(!NB)noise(.01,.0001,1000);if(!NB)return;const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;fl.type='highpass';fl.frequency.value=7000;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.05);s.connect(fl);fl.connect(g);g.connect(bgmOut());s.start(t,Math.random()*.5);s.stop(t+.06)}
function duck(t){if(!AC||!BG||!BG.g)return;const g=BG.g.gain,n=AC.currentTime;g.cancelScheduledValues(n);g.setValueAtTime(g.value,n);g.linearRampToValueAtTime(.1,n+.06);g.linearRampToValueAtTime(.55,n+t)}
function bgmStart(){if(!AC)return;BG=BG||{step:0,next:0,iv:0};if(BG.iv)return;BG.next=AC.currentTime+.1;BG.iv=setInterval(bgmTick,40)}
function bgmTick(){if(!BGMON||!S||!S.run||S.demo){clearInterval(BG.iv);BG.iv=0;return}const st=60/132/4;if(S.paused||mute||AC.state!='running'){BG.next=AC.currentTime+.1;return}
while(BG.next<AC.currentTime+.15){const t=BG.next,i=BG.step%16,bar=(BG.step>>4)%4,ch=PROG[bar],hot=S.balls.length>60||S.melt>0;
if(i%4==0)bn(150,t,.16,'sine',.22,.3);if([0,3,6,8,11,14].includes(i))bn(mf(ch[0]-24),t,.12,'triangle',.11);
bn(mf(ch[i%3]+(hot?24:12)),t,.07,'square',hot?.022:.014);if(i%2==1&&(hot||i%4==3))hat(t,hot?.05:.03);if(S.melt>0&&i%8==4)bn(mf(ch[2]+24),t,.25,'sawtooth',.03);
BG.next+=st;BG.step++}}
// ---- danmaku enemies (original designs: hex pod / star spinner / triangle sniper)
const EN={core:{c:'#ff4f4f'},pod:{c:'#35e8ff',r:18,hp:25,hs:12},spin:{c:'#ff4fd8',r:20,hp:40,hs:14},snipe:{c:'#ffd23f',r:17,hp:30,hs:12}};
function spawnEn(){const ks=['pod'];if(S.st>=4)ks.push('spin');if(S.st>=6)ks.push('snipe');const k=ks[R()*ks.length|0],d=EN[k],hp=Math.round(d.hp+S.st*d.hs),l=R()<.5;
S.en.push({k,x:l?-24:WW+24,y:250+R()*190,vx:l?70:-70,r:d.r,hp,mh:hp,fl:0,t:0,cd:1.2,a:R()*6.28,in:0});txt(l?60:WW-60,232,'WARNING','#ff4f4f',16)}
function shoot(x,y,a,sp,c){if(S.bl.length<260)S.bl.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,c,g:0})}
function enemies(dt){if(S.st>=2&&!S.bossSt){S.enT-=dt;const mx=S.st>=6?3:S.st>=4?2:1;if(S.enT<=0&&S.en.length<mx){spawnEn();S.enT=Math.max(5,10-S.st*.4)}}
for(const e of S.en){e.t+=dt;e.fl-=dt;e.x+=e.vx*dt;e.y+=Math.sin(e.t*1.3)*14*dt;if(e.x>e.r&&e.x<WW-e.r)e.in=1;if(!e.in)continue;
if(e.x<e.r){e.x=e.r;e.vx=Math.abs(e.vx)}if(e.x>WW-e.r){e.x=WW-e.r;e.vx=-Math.abs(e.vx)}e.cd-=dt;if(e.cd>0)continue;
if(e.k=='core'){const sp=130+S.st*3,ph=(e.t/5|0)%3,rage=e.hp<e.mh*.5?.75:1;
if(ph==0){const o=R()*6.28;for(let j=0;j<14;j++)shoot(e.x,e.y,o+j*.449,sp,'#ff4f4f');e.cd=1.5*rage}
else if(ph==1){e.a+=.33;for(let j=0;j<3;j++)shoot(e.x,e.y,e.a+j*2.094,sp*1.05,'#ff9a3f');e.cd=.11*rage}
else{const ap=Math.atan2(PY-e.y,S.px-e.x);for(let j=-3;j<=3;j++)shoot(e.x,e.y,ap+j*.13,sp*1.4,'#ffd23f');e.cd=1.1*rage}}
else if(e.k=='pod'){const o=R()*6.28;for(let j=0;j<10;j++)shoot(e.x,e.y,o+j*.628,120+S.st*4,EN.pod.c);e.cd=2.6}
else if(e.k=='spin'){if(e.t%4<2){e.a+=.42;shoot(e.x,e.y,e.a,140+S.st*4,EN.spin.c);shoot(e.x,e.y,e.a+Math.PI,140+S.st*4,EN.spin.c)}e.cd=.1}
else{const ap=Math.atan2(PY-e.y,S.px-e.x);for(let j=-2;j<=2;j++)shoot(e.x,e.y,ap+j*.16,200+S.st*5,EN.snipe.c);e.cd=2.2}}
for(let i=S.bl.length;i--;){const q=S.bl[i];q.x+=q.vx*dt;q.y+=q.vy*dt;const dx=Math.abs(q.x-S.px);
if(q.y>=PY-3&&q.y<=PY+14&&dx<=S.pw/2+2){S.bl.splice(i,1);S.stun=.8*(1-lv('armor')*.15);S.shake=Math.max(S.shake,10);sfx('lose');vib(30);txt(S.px,PY-22,'STUN!','#ff4f4f',18);continue}
if(!q.g&&Math.abs(q.y-PY)<22&&dx<S.pw/2+24){q.g=1;S.grz++;fuseGain(.012);if(C('graze_ball'))for(let j=0;j<2&&!S.fu&&S.balls.length<CAP;j++)S.balls.push(newBall(S.px,PY-10,-Math.PI/2+(R()-.5)*1.2));S.score+=20*S.st;if(R()<.5)txt(q.x,q.y-12,'GRAZE','#c9f2ff',12)}
if(q.y>WH+10||q.y<-10||q.x<-10||q.x>WW+10){S.bl[i]=S.bl[S.bl.length-1];S.bl.pop()}}}
function hitEn(b){for(const e of S.en){if(e.hp<=0)continue;const dx=b.x-e.x,dy=b.y-e.y,d2=dx*dx+dy*dy,rr2=(e.r+4)*(e.r+4);if(d2>=rr2)continue;
if(!(S.fire>0)){const d=Math.sqrt(d2)||1,nx=dx/d,ny=dy/d,dot=b.vx*nx+b.vy*ny;if(dot<0){b.vx-=2*dot*nx;b.vy-=2*dot*ny}b.x=e.x+nx*(e.r+4);b.y=e.y+ny*(e.r+4)}
hurtEn(e,S.fire>0?3:1);return}}
function hurtEn(e,d){e.hp-=e.k=='core'?d*BD():d;e.fl=.06;S.hits.push(S.t);const m=1+Math.floor(S.rate/50);S.score+=d*S.st*m;sfx('hit');if(e.hp>0)return;
const c=EN[e.k].c;bigBoom(e.x,e.y,c);vib(e.k=='core'?[40,40,90]:25);fuseGain(.2);if(!S.demo){M.en=(M.en||0)+1;if(M.en>=10)ach('en10')}S.score+=e.mh*20*S.st*m;
const n=S.bl.length;for(const q of S.bl)burst(q.x,q.y,'#ffd23f',1,60);S.score+=n*10*S.st;S.bl=[];
txt(e.x,e.y-10,n?'CANCEL +'+(n*10*S.st).toLocaleString():'DOWN!','#ffd23f',18);
let k=0;for(;k<15&&S.balls.length<CAP;k++)S.balls.push(newBall(e.x,e.y,-Math.PI/2+(R()-.5)*2.4));if(k)txt(e.x,e.y+14,'+'+k+' BALLS','#9dff4f',16);S.en=S.en.filter(x=>x.hp>0);
if(e.k=='core'){banner('CORE DOWN!!','#ff4f4f');S.flash=.6;S.shake=30;ach('core');S.score+=S.st*5000;for(let i=0;i<S.grid.length;i++){const b=S.grid[i];if(b&&b.hp>0&&b.t!=4){S.score+=b.mh*10*S.st;b.hp=0;const[x,y]=center(i);burst(x,y,hue(b),8,260)}}}}
// ---- build cards: after every stage pick 1 of 3; each run grows its own way of multiplying
const CARDS=[['g_up',3,2],['g_add',2,2],['g_wide',1,2],['pad_split',2,3],['wall_split',2,3],['brick_ball',2,3],['chain_boom',2,2],['graze_ball',3,1],['heavy',1,2],['fuse_fast',2,2],['nova',3,1],['mega_long',2,2],['magnet',1,2],['slow',1,2],['heal',1,9]]; // id, rarity, max level
const C=id=>S&&S.cards&&S.cards[id]||0;let CB=0;
const CI={g_up:'⏫',g_add:'➕',g_wide:'↔️',pad_split:'🏓',wall_split:'↩️',brick_ball:'🎁',chain_boom:'💥',graze_ball:'✨',heavy:'🔩',fuse_fast:'⚛️',nova:'🌟',mega_long:'⏳',magnet:'🧲',slow:'⚓',heal:'❤️'};
let TUT={};try{TUT=JSON.parse(localStorage.getItem('baibaiTut')||'{}')||{}}catch(e){}function tut(k){if(!TUT[k]){TUT[k]=1;try{localStorage.setItem('baibaiTut',JSON.stringify(TUT))}catch(e){}}}
function offer(){const rnd=DAILY?rng(DAILY.seed+S.st*31):Math.random,pool=CARDS.filter(c=>C(c[0])<c[2]&&!(c[0]=='heal'&&S.lives>=3+lv('life'))),out=[];
while(out.length<3&&pool.length){const w=pool.map(c=>c[1]==1?6:c[1]==2?3:1.3),tot=w.reduce((a,b)=>a+b,0);let x=rnd()*tot,k=0;while(k<w.length-1&&x>w[k]){x-=w[k];k++}out.push(pool.splice(k,1)[0])}return out}
function openCards(){const o=offer();if(S.demo||!o.length){nextStage(o.length?o[R()*o.length|0][0]:null);return}S.pick=o;
$('cardL').innerHTML=o.map((c,i)=>`<button type="button" class="card r${c[1]}" data-c="${c[0]}" style="animation-delay:${i*.09}s"><em>${i+1}</em><i>${CI[c[0]]}</i><span>${L.rar[c[1]]}${c[0]!='heal'?` · Lv ${C(c[0])} → ${C(c[0])+1}${c[2]>1?' / '+c[2]:''}`:''}</span><b>${L.CARDS[c[0]][0]}</b><small>${L.CARDS[c[0]][1]}</small></button>`).join('');
const own=Object.entries(S.cards);$('cardNow').textContent=own.length?L.build+own.map(([k,v])=>CI[k]+' '+L.CARDS[k][0]+(v>1?' Lv'+v:'')).join(' / '):'';$('ovC').hidden=false;sfx('ready');setTimeout(()=>{const b=$('cardL').querySelector('button');b&&b.focus()},50)}
$('cardL').addEventListener('click',e=>{const b=e.target.closest('button[data-c]');if(b&&S&&S.pick)nextStage(b.dataset.c)});
function nextStage(id){$('ovC').hidden=true;S.pick=null;if(id){S.cards[id]=C(id)+1;if(id=='heal')S.lives=Math.min(3+lv('life'),S.lives+1);sfx('item');if(Object.keys(S.cards).length>=5)ach('cards5')}
S.st++;buildStage(S.st);S.balls=trio();S.hold=1;S.holdT=2.5;S.caps=[];S.cl=null;S.hm=[];if(S.bossSt){banner('BOSS STAGE','#ff4f4f');sfx('boss')}else{banner('STAGE '+S.st,'#35e8ff');sfx('start')}ring(WW/2,WH*.45,'#35e8ff',50,.7,6)}
function wsplit(b){if(C('wall_split')&&R()<C('wall_split')*.06&&S.balls.length<CAP)S.balls.push({x:b.x,y:b.y,vx:b.vx,vy:-b.vy,gc:{}})}
// ---- FUSION: pull every ball into one mega ball. Gates multiply the number it carries; it pierces everything, eats bullets,
// and finally bursts back into that many balls (SUPERNOVA). Tap the button again to detonate early, wherever you want.
const FBX=WW-42,FBY=WH-36,FBR=25;
function fuseGain(v){if(S.fu||S.hold||S.demo&&S.fg>=1)return;const was=S.fg>=1;S.fg=Math.min(1,S.fg+v*(1+C('fuse_fast')*.5));if(!was&&S.fg>=1){sfx('ready');txt(FBX-40,FBY-42,'FUSION READY!','#ffd23f',14);vib(20)}}
function fuseBtn(){if(!S||!S.run||S.paused||S.pick)return;if(S.fu&&S.fu.ph=='m')nova();else fuse()}
function fuse(){if(S.fu||S.hold||S.clear>0||S.fg<1||S.balls.length<8)return;const n=S.balls.length,x=clampN(S.px,60,WW-60),y=PY-110,step=Math.max(1,Math.ceil(n/160)),pts=[];
for(let j=0;j<n;j+=step){const b=S.balls[j];pts.push({x:b.x,y:b.y,vx:b.vx*.4,vy:b.vy*.4})}S.fg=0;S.nf=(S.nf||0)+1;duck(1.3);S.fu={ph:'g',t:0,x,y,n,pts,gc:{},tr:[],r:4,dn:n,pop:0,gk:0};if(!S.demo)tut('fuse');S.balls=[];slow(.4,.6);sfx('gather');S.bgp=1;banner('FUSION!!','#ffd23f');ach('fusion');vib([20,30,20])}
const MEGA_MAX=99999,megaR=n=>Math.min(46,9+Math.sqrt(n)*1.25);
function fusionUpd(dt){const f=S.fu;f.t+=dt;
if(f.ph=='g'){let left=0;for(const q of f.pts){const dx=f.x-q.x,dy=f.y-q.y,d=Math.hypot(dx,dy)||1;const sw=d>40?700:0;q.vx+=(dx/d*1500-dy/d*sw-q.vx)*Math.min(1,dt*9);q.vy+=(dy/d*1500+dx/d*sw-q.vy)*Math.min(1,dt*9);q.x+=q.vx*dt;q.y+=q.vy*dt;if(d>16)left++}f.r=4+f.t*30;
if(f.t>.6||!left){f.ph='m';f.t=0;f.pts=null;const a=-Math.PI/2+(R()-.5)*.6;f.vx=Math.cos(a)*SPD*.72;f.vy=Math.sin(a)*SPD*.72;f.life=f.ml=7+C('mega_long')*3;bigBoom(f.x,f.y,'#ffd23f');sfx('mega');S.shake=26}return}
f.life-=dt;f.r+=(megaR(f.n)-f.r)*Math.min(1,dt*8);f.dn+=(f.n-f.dn)*Math.min(1,dt*9);if(Math.abs(f.n-f.dn)<1)f.dn=f.n;f.pop=Math.max(0,f.pop-dt*3);f.x+=f.vx*dt;f.y+=f.vy*dt;const r=f.r;f.tr.push(f.x,f.y);if(f.tr.length>28)f.tr.splice(0,2);
if(f.x<r){f.x=r;f.vx=Math.abs(f.vx)}if(f.x>WW-r){f.x=WW-r;f.vx=-Math.abs(f.vx)}if(f.y<r+GY-20){f.y=r+GY-20;f.vy=Math.abs(f.vy)}
if(f.vy>0&&S.pk>0&&f.y+r>=PY&&f.y<PY+12&&Math.abs(f.x-S.px)<=S.pw/2+r){const o=clampN((f.x-S.px)/(S.pw/2+r),-1,1),a=-Math.PI/2+o,sp=Math.hypot(f.vx,f.vy);f.vx=Math.cos(a)*sp;f.vy=Math.sin(a)*sp;f.y=PY-r;S.pf=.15;sfx('ret');S.shake=Math.max(S.shake,7);burst(f.x,PY,'#ffd23f',12,240);const gn=Math.max(1,Math.round(f.n*.05));f.n=Math.min(MEGA_MAX,f.n+gn);f.pop=Math.max(f.pop,.4);txt(f.x,PY-r-18,'RETURN +'+gn.toLocaleString(),'#9dff4f',15)}
if(f.y>WH-r){f.y=WH-r;f.vy=-Math.abs(f.vy);const lost=Math.ceil(f.n*.25);f.n=Math.max(1,f.n-lost);txt(f.x,WH-50,'LEAK -'+lost,'#ff4f4f',20);sfx('lose');S.shake=16;vib(50)}
for(const g of S.gates){if(Math.abs(f.y-g.y)<r&&f.x>=g.x-r*.4&&f.x<=g.x+g.w+r*.4&&!f.gc[g.id]){f.gc[g.id]=1;const k=g.k,o=f.n;f.n=Math.min(MEGA_MAX,k=='+3'?f.n+3:f.n*(+k.slice(1)));g.pulse=.5;
ring(f.x,g.y,GC[k],55,.6,9);ring(f.x,g.y,'#ffffff',30,.4,4);burst(f.x,g.y,GC[k],34,340);txt(f.x,g.y-34,k+'  '+o.toLocaleString()+' → '+f.n.toLocaleString(),GC[k],22);f.gk++;sfx('gateBig',f.gk);S.shake=Math.max(S.shake,16);S.flash=Math.max(S.flash,.12);S.hst=RM?0:.07;slow(.45,.3);f.pop=1;S.efc=GC[k];S.eft=.5;vib(25);if(f.n>=1000)ach('mega1000');
if(S.gates.every(q=>f.gc[q.id])){f.n=Math.min(MEGA_MAX,f.n*2);banner('ALL GATES ×2!!','#9dff4f');ring(f.x,f.y,'#9dff4f',70,.8,10);S.flash=.35;f.life+=2;ach('allgates')}}}
const c0=Math.max(0,Math.floor((f.x-r-GX)/CW)),c1=Math.min(COLS-1,Math.floor((f.x+r-GX)/CW)),r0=Math.max(0,Math.floor((f.y-r-GY-S.off)/CH)),r1=Math.min(ROWS-1,Math.floor((f.y+r-GY-S.off)/CH)),dmg=Math.round(3+Math.sqrt(f.n))*(1+C('heavy'));
f.mt=f.mt||{};for(let y=r0;y<=r1;y++)for(let x=c0;x<=c1;x++){const i=y*COLS+x,b=S.grid[i];if(!b||b.hp<=0||f.mt[i]>S.t)continue;f.mt[i]=S.t+.08;if(b.t==4){b.t=0;b.hp=b.mh=1}damage(i,dmg)}
for(const e of S.en){const dx=e.x-f.x,dy=e.y-f.y;if(dx*dx+dy*dy<(e.r+r)**2&&!(e.mt>S.t)){e.mt=S.t+.1;hurtEn(e,dmg)}}
for(let i=S.bl.length;i--;){const q=S.bl[i],dx=q.x-f.x,dy=q.y-f.y;if(dx*dx+dy*dy<(r+6)**2){S.bl[i]=S.bl[S.bl.length-1];S.bl.pop();f.n=Math.min(MEGA_MAX,f.n+1);S.score+=30*S.st;if(R()<.3)spark(q.x,q.y,'#ffd23f',2)}}
if(f.life<=0)nova()}
function nova(){const f=S.fu;S.fu=null;S.mm=Math.max(S.mm||0,f.n);duck(1.8);S.nv={x:f.x,y:f.y,t:0,b2:0};if(!S.demo)tut('gate');const tot=Math.round(f.n*(1+C('nova')*.5)),n=Math.min(CAP,tot),ex=tot-n;
for(let j=0;j<n;j++){const a=j/n*6.283+R()*.04;S.balls.push({x:f.x,y:f.y,vx:Math.cos(a)*SPD,vy:Math.sin(a)*SPD,gc:{}})}
if(ex>0){S.score+=ex*20*S.st;txt(f.x,f.y+44,'OVERFLOW +'+(ex*20*S.st).toLocaleString(),'#ffd23f',16)}S.score+=Math.min(f.n,600)*20*S.st;
for(let i=0;i<S.grid.length;i++){const b=S.grid[i];if(!b||b.hp<=0)continue;const[x,y]=center(i);if((x-f.x)**2+(y-f.y)**2<110*110)damage(i,Math.round(6+Math.sqrt(f.n)*1.5))}
bigBoom(f.x,f.y,'#ffd23f');['#ffd23f','#ff4fd8','#35e8ff','#ffffff'].forEach((c,k)=>ring(f.x,f.y,c,44+k*18,.9+k*.12,11-k*2));burst(f.x,f.y,'#ffd23f',60,520,0,.6);
S.flash=RM?.2:.85;S.shake=36;slow(.2,.65);banner('SUPERNOVA!!','#ffd23f');sfx('nova');vib([60,40,140]);txt(f.x,f.y-30,'×'+tot.toLocaleString(),'#ffffff',30)}
// ---- laser: hitscan beams from both paddle ends, stopped by the first brick or enemy above
function zap(x){const c=Math.floor((x-GX)/CW);let hy=-10,hi=-1,he=null;if(c>=0&&c<COLS)for(let r=ROWS;r--;){const i=r*COLS+c,b=S.grid[i];if(b&&b.hp>0){hy=GY+S.off+(r+1)*CH;hi=i;break}}
for(const e of S.en)if(e.hp>0&&Math.abs(x-e.x)<e.r&&e.y+e.r*.6>hy&&e.y<PY){hy=e.y+e.r*.6;he=e;hi=-1}
if(he)hurtEn(he,2);else if(hi>=0)damage(hi,2);if(S.bm.length>24)S.bm.shift();S.bm.push({x,y:hy,life:.09});sfx('zap')}
// ---- portals: a ball entering one ring comes out of the other, keeping its direction
function portal(b,now){if(b.pc>now)return;for(let k=0;k<2;k++){const p=S.po[k],dx=b.x-p.x,dy=b.y-p.y;if(dx*dx+dy*dy<240){const q=S.po[1-k],sp=Math.hypot(b.vx,b.vy)||1;b.x=q.x+b.vx/sp*18;b.y=q.y+b.vy/sp*18;b.pc=now+.6;q.f=.25;p.f=.25;if(R()<FXP()*.5)spark(q.x,q.y,q.c,3);sfx('warp');return}}}
// ---- difficulty: blocks descend toward the red line, balls speed up
const DL=PY-130;
function lowRow(){for(let i=S.grid.length;i--;){const b=S.grid[i];if(b&&b.hp>0&&b.t!=4)return Math.floor(i/COLS)}return -1}
function descend(dt){S.ts+=dt;S.off+=(4+S.st*1.6)*(1+S.ts/35)*(1-lv('slow')*.06)*(1-C('slow')*.15)*dt;S.sm=Math.min(1.45,1+(S.st-1)*.04+S.ts*.005)*(DM('fast')?1.2:1);const lo=lowRow();
if(lo>=0&&GY+S.off+(lo+1)*CH>=DL){S.lives--;S.nm=0;vib(70);sfx('lose');S.shake=22;S.flash=.3;S.rf=1;slow(.35,.4);banner('DANGER!','#ff4f4f');S.off=0;S.ts=0;if(S.lives<=0){over();return 1}}}
// ---- update
function upd(dt){S.t+=dt;CB=0;
if(S.demo){S.lives=99;S.idle=0;if(S.hold)launch();if(S.fg>=1)fuse();let tx=WW/2,by=-1;for(const b of S.balls)if(b.vy>0&&b.y>by){by=b.y;tx=b.x}S.px+=clampN(tx-S.px,-520*dt,520*dt);if(S.st>4){reset();S.demo=1}}
S.stun=Math.max(0,(S.stun||0)-dt);if(!S.stun){if(keys.arrowleft||keys.a)S.px-=520*dt;if(keys.arrowright||keys.d)S.px+=520*dt}
S.px=clampN(S.px,1,WW-1);
// anti-idle: a paddle left still shrinks and then vanishes, so the game cannot be cleared without playing
if(!S.hold&&!(S.clear>0)){S.mv=S.mv*Math.pow(.25,dt)+Math.abs(S.px-S.lpx);if(S.mv>=24){if(S.idle>IDL)sfx('wake'),burst(S.px,PY+6,'#35e8ff',18,220),txt(S.px,PY-26,'OK!','#9dff4f',16);S.idle=0;S.mv=0}else{S.idle+=dt;if(S.idle>1.5)sfx('warn')}}else if(S.idle<IDL){S.idle=0;S.mv=0}S.lpx=S.px;
S.pk=Math.max(0,Math.min(1,1-(S.idle-IDL)/IDS));
S.pw=((S.wide>0?150:96)+lv('paddle')*6)*Math.max(.04,S.pk);S.px=clampN(S.px,S.pw/2,WW-S.pw/2);S.wide=Math.max(0,S.wide-dt);S.fire=Math.max(0,S.fire-dt);S.laser=Math.max(0,(S.laser||0)-dt);S.shield=Math.max(0,(S.shield||0)-dt);S.shF=Math.max(0,(S.shF||0)-dt);
{let h=0;const H=S.hits;while(h<H.length&&H[h]<S.t-1)h++;if(h)H.splice(0,h)}S.rate=S.hits.length;S.maxR=Math.max(S.maxR,S.rate);
if(S.rate>=100&&S.melt<=0){S.melt=6;ach('melt');banner('MELTDOWN!!','#ffd23f');sfx('melt');S.flash=.3;ring(WW/2,WH*.45,'#ffd23f',55,.8,8)}S.melt-=dt;
{const tn=S.tier;if(tn<TI.length&&S.rate>=TI[tn][0]){S.tier=tn+1;if(!S.ban||S.ban.life<.7)banner(TI[tn][1],TI[tn][2]);sfx('tier');S.flash=Math.max(S.flash,.15);ring(WW/2,WH*.45,TI[tn][2],45,.6,6);ring(WW/2,WH*.45,'#ffffff',25,.45,3)}else if(tn>0&&S.rate<TI[tn-1][0]*.4)S.tier=tn-1}
for(const g of S.gates){g.x+=g.v*dt;if(g.x<0){g.x=0;g.v=Math.abs(g.v)}if(g.x+g.w>WW){g.x=WW-g.w;g.v=-Math.abs(g.v)}g.pulse=Math.max(0,g.pulse-dt)}
if(S.clear>0){S.clear-=dt;if(S.clear<=0){S.clear=0;openCards()}fx(dt);return}
if(!S.hold){if(descend(dt))return;enemies(dt);if(S.laser>0&&!(S.stun>0)&&S.pk>0){S.lzT-=dt;if(S.lzT<=0){S.lzT=.12;zap(S.px-S.pw/2+6);zap(S.px+S.pw/2-6)}}}
if(S.hold){for(const b of S.balls){b.x=S.px;b.y=PY-8}} // no auto-launch: nothing happens until the player acts
else{const now=S.t,pl=S.px-S.pw/2,pr=S.px+S.pw/2,MG=C('magnet');
for(let i=S.balls.length;i--;){const b=S.balls[i];const nx=b.x+b.vx*dt*S.sm,ny=b.y+b.vy*dt*S.sm;const ci=cell(nx,ny);
if(ci>=0){if(S.fire>0&&S.grid[ci].t!=4){damage(ci,3+C('heavy'));b.x=nx;b.y=ny}else{const hx=cell(nx,b.y)>=0,hy=cell(b.x,ny)>=0;if(hx&&!hy)b.vx=-b.vx;else if(hy&&!hx)b.vy=-b.vy;else{b.vx=-b.vx;b.vy=-b.vy}damage(ci,1+C('heavy'))}}
else{for(const g of S.gates){if((b.y-g.y)*(ny-g.y)<=0&&b.y!==ny&&nx>=g.x&&nx<=g.x+g.w&&(b.gc[g.id]||0)<now){b.gc[g.id]=now+.7;multiply(b,g)}}b.x=nx;b.y=ny;if(S.po)portal(b,now)}
if(b.x<4){b.x=4;b.vx=Math.abs(b.vx);wsplit(b)}if(b.x>WW-4){b.x=WW-4;b.vx=-Math.abs(b.vx);wsplit(b)}if(b.y<4){b.y=4;b.vy=Math.abs(b.vy)}
if(b.vy>0&&S.pk>0&&b.y>=PY-4&&b.y<=PY+12&&b.x>=pl-4&&b.x<=pr+4){S.pf=.1;if(R()<FXP()*.4)spark(b.x,PY,'#9ff6ff',2);const o=clampN((b.x-S.px)/(S.pw/2),-1,1),a=-Math.PI/2+o*1.05+(R()-.5)*.08;b.vx=Math.cos(a)*SPD;b.vy=Math.sin(a)*SPD;b.y=PY-5;if(S.balls.length<=2&&Math.abs(o)>.72&&!(S.clT>S.t)&&!S.demo){S.clT=S.t+1.5;txt(b.x,PY-26,'CLUTCH!','#ffd23f',20);burst(b.x,PY,'#ffd23f',16,260);slow(.35,.3);sfx('clutch');vib(20);S.cln=(S.cln||0)+1;if(S.cln>=3)ach('clutch')}if(C('pad_split')&&S.balls.length<CAP&&R()<C('pad_split')*.12){const a2=a+(R()<.5?-.35:.35);S.balls.push({x:b.x,y:PY-5,vx:Math.cos(a2)*SPD,vy:Math.sin(a2)*SPD,gc:{}})}}
if(MG&&b.vy>0&&b.y>PY-170&&b.y<PY-4){b.vx+=clampN(S.px-b.x,-90,90)*MG*dt*5;const k=SPD/Math.hypot(b.vx,b.vy);b.vx*=k;b.vy*=k}
if(S.shield>0&&b.vy>0&&b.y>=WH-20&&b.y<=WH-4){b.vy=-Math.abs(b.vy);b.y=WH-20;S.shF=.12}
if(Math.abs(b.vy)<SPD*.22){b.vy=(b.vy<0?-1:1)*SPD*.25;const k=Math.sqrt(SPD*SPD-b.vy*b.vy);b.vx=(b.vx<0?-1:1)*k}
if(S.en.length)hitEn(b);
if(b.y>WH+10){S.balls[i]=S.balls[S.balls.length-1];S.balls.pop()}}
S.maxB=Math.max(S.maxB,S.balls.length);if(!S.demo)achChk();
{const MS=[50,100,200,400,600],m=MS[S.ms||0];if(m&&!S.fu&&S.balls.length>=m){S.ms=(S.ms||0)+1;const c=['#35e8ff','#9dff4f','#ff4fd8','#ffd23f','#ffffff'][S.ms-1];ring(WW/2,26,c,40,.6,6);txt(WW/2,74,m+' BALLS!',c,22);S.np=1;sfx('tier')}}
S.lb=S.balls.length==1&&!S.fu&&!S.clear&&!S.demo;if(S.lb){S.hb=(S.hb||0)-dt;if(S.hb<=0){S.hb=.75;sfx('beat')}}else S.hb=0;
if(S.fu)fusionUpd(dt);
if(!S.balls.length&&!S.fu){S.lives--;S.nm=0;vib(70);sfx('lose');S.shake=18;S.rf=1;if(S.lives<=0){over();return}banner('MISS','#ff4fd8');S.balls=trio();S.hold=1;S.holdT=2.5}}
for(let i=S.caps.length;i--;){const c=S.caps[i];c.y+=170*dt;if(S.pk>0&&c.y>=PY-6&&c.y<=PY+14&&Math.abs(c.x-S.px)<=S.pw/2+12){S.caps.splice(i,1);item(c.k)}else if(c.y>WH+20)S.caps.splice(i,1)}
for(const b of S.grid)if(b)b.fl-=dt;
if(!S.grid.some(b=>b&&b.hp>0&&b.t!=4)&&!S.en.some(e=>e.k=='core')){for(let i=0;i<S.grid.length;i++){const b=S.grid[i];if(b&&b.hp>0){b.hp=0;const[x,y]=center(i);burst(x,y,'#cfd8ff',6,200)}}if(S.fu){const f=S.fu;S.fu=null;for(let j=0,m=Math.min(CAP-S.balls.length,f.n);j<m;j++)S.balls.push({x:f.x,y:f.y,vx:(R()-.5)*700,vy:(R()-.5)*700,gc:{}})}
const nb=S.balls.length,bonus=nb*100*S.st;S.score+=bonus;S.cl={t:0,bonus,nb,fw:.45};S.ban=null;sfx('clear');S.flash=.7;S.shake=Math.max(S.shake,22);S.bgp=1;slow(.25,.7);S.clear=3.6;
['#35e8ff','#ff4fd8','#ffd23f','#9dff4f'].forEach((c,k)=>ring(WW/2,WH*.42,c,32+k*14,.8+k*.15,8-k));
const step=Math.max(1,Math.ceil(nb/160));for(let j=0;j<nb;j+=step){const b=S.balls[j];S.hm.push({x:b.x,y:b.y,vx:b.vx*.7,vy:b.vy*.7,c:rainbow()+'66%)',d:R()*.35})}
for(const e of S.en)burst(e.x,e.y,EN[e.k].c,40,300);for(const q of S.bl)spark(q.x,q.y,'#ffd23f',1);S.en=[];S.bl=[];S.balls=[]}
fx(dt)}
function fx(dt){const dr=Math.pow(.92,dt*60);for(let i=S.pt.length;i--;){const q=S.pt[i];q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.g){q.vy+=q.g*dt;q.vx*=.985;q.vy*=.985}else{q.vx*=dr;q.vy*=dr}q.life-=dt;if(q.life<=0){S.pt[i]=S.pt[S.pt.length-1];S.pt.pop()}}
for(let i=S.rg.length;i--;){const q=S.rg[i];q.r+=q.sp*dt*(q.life/q.ml+.3);q.life-=dt;if(q.life<=0)S.rg.splice(i,1)}
for(const q of STARS){q.y+=(30+Math.min(S.rate,300)*3)*q.z*dt;if(q.y>WH){q.y-=WH;q.x=R()*WW}}
if(S.cl){const c=S.cl;c.t+=dt;if(c.t>c.fw&&c.t<3){c.fw+=.2+R()*.12;firework()}}
for(let i=S.hm.length;i--;){const q=S.hm[i];if(q.d>0){q.d-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=.94;q.vy*=.94;continue}const dx=70-q.x,dy=40-q.y,d=Math.hypot(dx,dy)||1;
q.vx+=(dx/d*1100-q.vx)*Math.min(1,dt*7);q.vy+=(dy/d*1100-q.vy)*Math.min(1,dt*7);q.x+=q.vx*dt;q.y+=q.vy*dt;if(d<22){S.hm[i]=S.hm[S.hm.length-1];S.hm.pop();S.sp=1;sfx('tick',S.hm.length/4);if(S.pt.length<600)spark(70,40,q.c,2)}}
S.bgp=Math.max(0,S.bgp-dt*2.5);S.sp=Math.max(0,S.sp-dt*5);S.np=Math.max(0,S.np-dt*6);S.pf=Math.max(0,S.pf-dt);S.rf=Math.max(0,S.rf-dt*1.5);
for(let i=S.bm.length;i--;){const q=S.bm[i];q.life-=dt;if(q.life<=0)S.bm.splice(i,1)}if(S.po)for(const p of S.po)p.f=Math.max(0,(p.f||0)-dt);S.eft=Math.max(0,(S.eft||0)-dt);
if(S.nv){const v=S.nv;v.t+=dt;if(!v.b2&&v.t>.28){v.b2=1;burst(v.x,v.y,'#ffffff',40,600,0,.5);ring(v.x,v.y,'#ffffff',80,.6,6);ring(v.x,v.y,'#ff4fd8',60,.8,4);S.shake=Math.max(S.shake,20);sfx('boom')}if(v.t>.9)S.nv=null}
for(let i=S.tx.length;i--;){const q=S.tx[i];q.y-=40*dt;q.life-=dt;if(q.life<=0)S.tx.splice(i,1)}
if(S.ban){S.ban.life-=dt;if(S.ban.life<=0)S.ban=null}S.shake*=Math.pow(.002,dt);S.flash=Math.max(0,S.flash-dt*1.4)}
// ---- draw
// device-pixel sprites: drawn 1:1 at whole-pixel positions instead of being rescaled every frame
let DA=1,DE=0,DF=0,nsN=0,nsA=0;const NSB=new Map(),NSG=new Map(),NSL=new Map(),NSS=[NSB,NSG,NSL];
function nspr(M,c,w,mk){const n=Math.max(2,Math.round(w*DA/2)*2);let m=M.get(c);if(!m){m=[];M.set(c,m)}let k=m[n];if(k)return k;
if(++nsN>1600){for(const q of NSS)q.clear();nsN=1;m=[];M.set(c,m)}k=document.createElement('canvas');k.width=k.height=n;mk(k.getContext('2d'),n,c);return m[n]=k}
function devMode(){const m=cx.getTransform();DA=DSC; // taken from fit(), not from the matrix: float noise there would flush the caches
DE=m.e;DF=m.f;if(DA!==nsA){for(const q of NSS)q.clear();nsN=0;nsA=DA}cx.setTransform(1,0,0,1,0,0)}
function blit(c,x,y){const h=c.width/2;cx.drawImage(c,Math.round(DE+x*DA-h),Math.round(DF+y*DA-h))}
const mkBall=(g,n,c)=>{g.fillStyle=c;g.beginPath();g.arc(n/2,n/2,n/2,0,6.283);g.fill()};
const mkGlow=(g,n,c)=>{const h=n/2,gr=g.createRadialGradient(h,h,0,h,h,h);gr.addColorStop(0,'#ffffff');gr.addColorStop(.25,c);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,n,n)};
const mkBl=(g,n,c)=>{const h=n/2;g.fillStyle=c;g.globalAlpha=.6;g.beginPath();g.arc(h,h,h*.9,0,6.283);g.fill();g.globalAlpha=1;g.fillStyle='#fff';g.beginPath();g.arc(h,h,h*.45,0,6.283);g.fill()};
const glowN=(c,w)=>nspr(NSG,c,w,mkGlow);
const GLS={};let glsN=0;function glow(c){let k=GLS[c];if(k)return k;if(++glsN>200){for(const q in GLS)delete GLS[q];glsN=1}k=document.createElement('canvas');k.width=k.height=32;const g=k.getContext('2d'),gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'#ffffff');gr.addColorStop(.25,c);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,32,32);return GLS[c]=k}
function drawMega(){const f=S.fu,r=f.r,sk=SK();cx.save();cx.globalCompositeOperation='lighter';
for(let j=0;j<f.tr.length;j+=2){const a=j/f.tr.length;cx.globalAlpha=a*.35;cx.fillStyle=sk.glow;cx.beginPath();cx.arc(f.tr[j],f.tr[j+1],r*(.4+a*.6),0,6.283);cx.fill()}
cx.globalAlpha=.9;const z=r*5.5;cx.drawImage(glow('#ffd23f'),f.x-z/2,f.y-z/2,z,z);cx.globalAlpha=.6;const z2=r*3.4;cx.drawImage(glow(sk.glow),f.x-z2/2,f.y-z2/2,z2,z2);cx.restore();
cx.save();cx.translate(f.x,f.y);cx.fillStyle='#fffbe8';cx.beginPath();cx.arc(0,0,r*.78,0,6.283);cx.fill();cx.lineWidth=3;cx.strokeStyle=sk.glow;cx.stroke();
if(f.ph=='m'){cx.lineWidth=3;cx.strokeStyle='rgba(255,210,63,.9)';cx.beginPath();cx.arc(0,0,r+6,-Math.PI/2,-Math.PI/2+6.283*Math.max(0,f.life/f.ml));cx.stroke();
cx.rotate(S.t*4);cx.fillStyle='#fff';for(let j=0;j<6;j++){const a=j*1.047;cx.beginPath();cx.arc(Math.cos(a)*(r+12),Math.sin(a)*(r+12),2.2,0,6.283);cx.fill()}cx.rotate(-S.t*4);
const t=Math.round(f.dn).toLocaleString();cx.font=`400 ${Math.round(Math.max(12,Math.min(r*.7,30)))}px "Dela Gothic One",sans-serif`;cx.textAlign='center';cx.textBaseline='middle';const fw=cx.measureText(t).width,zz=Math.min(1,r*1.4/fw)*(1+f.pop*.6);cx.scale(zz,zz);cx.lineWidth=5;cx.strokeStyle='#3a2600';cx.strokeText(t,0,1);cx.fillStyle='#ff8a3f';cx.fillText(t,0,1)}cx.restore()}
function drawFuseBtn(){if(S.hold&&!S.fu&&S.fg<=0)return;const rd=S.fg>=1,m=S.fu&&S.fu.ph=='m';cx.save();cx.translate(FBX,FBY);if(rd&&!m){const k=1+.07*Math.sin(S.t*9);cx.scale(k,k)}
if(rd||m){cx.globalCompositeOperation='lighter';cx.globalAlpha=.5+.3*Math.sin(S.t*8);const z=FBR*4;cx.drawImage(glow(m?'#ff4fd8':'#ffd23f'),-z/2,-z/2,z,z);cx.globalCompositeOperation='source-over';cx.globalAlpha=1}
cx.fillStyle='rgba(3,8,23,.75)';cx.beginPath();cx.arc(0,0,FBR,0,6.283);cx.fill();cx.lineWidth=2;cx.strokeStyle='rgba(255,255,255,.25)';cx.stroke();
cx.lineWidth=4;cx.strokeStyle=m?'#ff4fd8':'#ffd23f';cx.beginPath();cx.arc(0,0,FBR-3,-Math.PI/2,-Math.PI/2+6.283*(m?1:S.fg));cx.stroke();
cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle=rd||m?'#fff':'#9fb2dc';cx.font='400 '+(m?11:10)+'px "Dela Gothic One",sans-serif';cx.fillText(m?'NOVA':rd?'FUSE':Math.floor(S.fg*100)+'%',0,0);cx.restore()}
function drawClear(){const c=S.cl,t=c.t,s=S.clear<.5?S.clear/.5:1;cx.save();cx.globalAlpha=s;cx.translate(WW/2,WH*.42);
cx.globalCompositeOperation='lighter';for(let j=0;j<12;j++){cx.fillStyle=`hsla(${(j*30+t*120)%360},100%,60%,.07)`;cx.beginPath();cx.moveTo(0,0);const a=j*.5236+t*.6;cx.arc(0,0,620,a,a+.22);cx.closePath();cx.fill()}
cx.globalCompositeOperation='source-over';const w='STAGE CLEAR!!';cx.font='400 48px "Dela Gothic One",sans-serif';cx.textAlign='left';cx.textBaseline='middle';
const ws=[...w].map(ch=>cx.measureText(ch).width),tw=ws.reduce((a,b)=>a+b,0),sc=Math.min(1,(WW-30)/tw);cx.scale(sc,sc);let x=-tw/2;
[...w].forEach((ch,i)=>{const p=Math.max(0,Math.min(1,(t-i*.045)/.32));if(p>0){const e=1+2.7*Math.pow(p-1,3)+1.7*Math.pow(p-1,2),y=(1-e)*-140+Math.sin(t*6+i*.7)*4;
cx.lineWidth=9;cx.strokeStyle='#030817';cx.strokeText(ch,x,y);cx.fillStyle=`hsl(${(i*28+t*260)%360},100%,66%)`;cx.fillText(ch,x,y)}x+=ws[i]});
cx.textAlign='center';const k=Math.max(0,Math.min(1,(t-.5)/1.4)),shown=Math.round(c.bonus*k);
if(t>.4){cx.font='800 26px "M PLUS 1p",sans-serif';cx.lineWidth=6;cx.strokeStyle='#030817';const by=62/sc,str='BALL BONUS +'+shown.toLocaleString();cx.strokeText(str,0,by);cx.fillStyle='#ffd23f';cx.fillText(str,0,by);
cx.font='800 15px "M PLUS 1p",sans-serif';const s2=c.nb+' × 100 × '+S.st;cx.strokeText(s2,0,by+30);cx.fillStyle='#e9fbff';cx.fillText(s2,0,by+30)}
cx.restore()}
const VG={};function vig(c){if(VG[c])return VG[c];const k=document.createElement('canvas');k.width=96;k.height=156;const g=k.getContext('2d'),gr=g.createRadialGradient(48,78,40,48,78,100);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,c);g.fillStyle=gr;g.fillRect(0,0,96,156);return VG[c]=k}
// banner text with its blurred glow, rendered once per banner at device resolution (shadowBlur every frame is slow on phones)
let BI=null;function banImg(b){const a=DSC;if(BI&&BI.s===b.s&&BI.c===b.c&&BI.a===a)return BI.im;
const f='400 52px "Dela Gothic One",sans-serif';cx.save();cx.font=f;const bw=cx.measureText(b.s).width;cx.restore();const ww=bw+80,wh=52+80,k=document.createElement('canvas');k.width=Math.ceil(ww*a);k.height=Math.ceil(wh*a);
const g=k.getContext('2d');g.scale(a,a);g.font=f;g.textAlign='center';g.textBaseline='middle';g.lineWidth=8;g.strokeStyle='#030817';g.strokeText(b.s,ww/2,wh/2);g.shadowColor=b.c;g.shadowBlur=24;g.fillStyle=b.c;g.fillText(b.s,ww/2,wh/2);
k.ww=ww;k.wh=wh;k.bw=bw;BI={s:b.s,c:b.c,a,im:k};return k}
// moving diagonal shine inside a rounded bar (gates, paddle)
function sheen(x,y,w,h,r,ph){const sx=x-24+((ph%1+1)%1)*(w+48);cx.save();rr(x,y,w,h,r);cx.clip();cx.fillStyle='rgba(255,255,255,.38)';cx.beginPath();cx.moveTo(sx,y);cx.lineTo(sx+12,y);cx.lineTo(sx+4,y+h);cx.lineTo(sx-8,y+h);cx.fill();cx.restore()}
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
function drawBoss(b){const x=GX+b.c0*CW,y=GY+S.off+b.r0*CH,w=CW*2,h=CH*2;cx.fillStyle=b.fl>0?'#fff':'#6a1bc4';rr(x+1.5,y+1.5,w-3,h-3,8);cx.fill();
if(!(b.fl>0)){cx.fillStyle=gloss(cx,y,h);cx.fill()}cx.strokeStyle='#ff4fd8';cx.lineWidth=2.5;rr(x+1.5,y+1.5,w-3,h-3,8);cx.stroke();cx.strokeStyle='rgba(255,255,255,.45)';cx.lineWidth=1;rr(x+5,y+5,w-10,h-10,5);cx.stroke();
cx.fillStyle='#ffd23f';for(const[sx,sy]of[[x+6,y+6],[x+w-6,y+6],[x+6,y+h-6],[x+w-6,y+h-6]]){cx.beginPath();cx.arc(sx,sy,1.8,0,6.283);cx.fill()}
cx.fillStyle='#2a0a4a';cx.fillRect(x+7,y+h-12,w-14,6);cx.fillStyle='#ff4fd8';cx.fillRect(x+7,y+h-12,(w-14)*Math.max(0,b.hp/b.mh),6);
cx.fillStyle='#fff';cx.font='400 12px "Dela Gothic One",sans-serif';cx.fillText('BOSS',x+w/2,y+13);cx.font='800 13px "M PLUS 1p",sans-serif';cx.fillText(Math.ceil(b.hp),x+w/2,y+28);cx.font='800 12px "M PLUS 1p",sans-serif'}
function drawCore(e){const hit=e.fl>0;cx.save();cx.translate(e.x,e.y);cx.lineWidth=3;
cx.save();cx.rotate(e.t*1.2);cx.strokeStyle='#ff4fd8';for(let j=0;j<6;j++){cx.beginPath();cx.arc(0,0,e.r+9,j*1.047,j*1.047+.6);cx.stroke()}cx.restore();
cx.save();cx.rotate(-e.t*.5);cx.beginPath();for(let j=0;j<8;j++){const a=j*.785+.39;cx.lineTo(Math.cos(a)*e.r,Math.sin(a)*e.r)}cx.closePath();cx.fillStyle=hit?'#5c1236':'#2a0820';cx.fill();cx.strokeStyle=hit?'#ffb3c0':'#ff4f4f';cx.stroke();cx.restore();
const p=.55+.15*Math.sin(e.t*6);cx.fillStyle=hit?'#ff8a9a':'#ff4f4f';cx.beginPath();cx.arc(0,0,e.r*.42*p/.55,0,6.283);cx.fill();
const ap=Math.atan2(PY-e.y,S.px-e.x);cx.fillStyle='#fff';cx.beginPath();cx.arc(Math.cos(ap)*e.r*.18,Math.sin(ap)*e.r*.18,e.r*.14,0,6.283);cx.fill();cx.restore();
cx.fillStyle='rgba(0,0,0,.55)';cx.fillRect(60,62,WW-120,7);cx.fillStyle='#ff4f4f';cx.fillRect(60,62,(WW-120)*Math.max(0,e.hp/e.mh),7);cx.fillStyle='#fff';cx.font='400 11px "Dela Gothic One",sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText('CORE',WW/2,58)}
function drawEn(){for(const e of S.en){if(e.k=='core'){drawCore(e);continue}const c=EN[e.k].c;cx.save();cx.translate(e.x,e.y);cx.fillStyle=e.fl>0?'#fff':c;cx.strokeStyle='#fff';cx.lineWidth=2;cx.save();cx.beginPath();
if(e.k=='pod'){cx.rotate(e.t*.8);for(let j=0;j<6;j++){const a=j*1.047;cx.lineTo(Math.cos(a)*e.r,Math.sin(a)*e.r)}}
else if(e.k=='spin'){cx.rotate(e.t*3);for(let j=0;j<8;j++){const a=j*.785,q=j%2?e.r*.45:e.r;cx.lineTo(Math.cos(a)*q,Math.sin(a)*q)}}
else{cx.moveTo(0,e.r);cx.lineTo(-e.r,-e.r*.7);cx.lineTo(e.r,-e.r*.7)}
cx.closePath();cx.fill();cx.stroke();cx.restore();cx.fillStyle='#07122b';cx.beginPath();cx.arc(0,0,e.r*.38,0,6.283);cx.fill();
const ap=Math.atan2(PY-e.y,S.px-e.x);cx.fillStyle='#fff';cx.beginPath();cx.arc(Math.cos(ap)*e.r*.16,Math.sin(ap)*e.r*.16,e.r*.17,0,6.283);cx.fill();
cx.fillStyle='rgba(0,0,0,.5)';cx.fillRect(-e.r,-e.r-10,e.r*2,4);cx.fillStyle=c;cx.fillRect(-e.r,-e.r-10,e.r*2*Math.max(0,e.hp/e.mh),4);cx.restore()}}
let BGC=null,SCS='',SCV=-1;
// static backdrop (gradient + row lines) is rendered once and copied; only MELTDOWN's colour-cycling one is drawn live
function bgPaint(c,h0){const melt=h0!==220,g=c.createLinearGradient(0,0,0,WH);g.addColorStop(0,`hsl(${h0},60%,${melt?16:11}%)`);g.addColorStop(1,`hsl(${(h0+40)%360},70%,5%)`);c.fillStyle=g;c.fillRect(0,0,WW,WH);
c.strokeStyle='rgba(53,232,255,.07)';c.lineWidth=1;c.beginPath();for(let y=GY;y<WH;y+=CH){c.moveTo(0,y);c.lineTo(WW,y)}c.stroke()}
const HZ=500; // horizon of the floor grid
function decoPaint(c){for(const[x,y,r,col]of[[70,230,230,'255,79,216'],[420,400,270,'53,232,255'],[250,720,220,'140,80,255']]){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},.14)`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
let g=c.createLinearGradient(0,HZ-40,0,HZ+40);g.addColorStop(0,'rgba(255,79,216,0)');g.addColorStop(.5,'rgba(255,79,216,.22)');g.addColorStop(1,'rgba(255,79,216,0)');c.fillStyle=g;c.fillRect(0,HZ-40,WW,80);
c.save();c.beginPath();c.rect(0,HZ,WW,WH-HZ);c.clip();c.lineWidth=1;
for(let k=-10;k<=10;k++){c.strokeStyle=`rgba(255,79,216,${.2-Math.abs(k)*.009})`;c.beginPath();c.moveTo(WW/2+k*14,HZ);c.lineTo(WW/2+k*110,WH);c.stroke()}
for(let k=1;k<=11;k++){const t=k/11,y=HZ+(WH-HZ)*t*t;c.strokeStyle=`rgba(53,232,255,${.05+t*.2})`;c.beginPath();c.moveTo(0,y);c.lineTo(WW,y);c.stroke()}c.restore();
g=c.createLinearGradient(0,0,0,WH);g.addColorStop(0,'#35e8ff');g.addColorStop(.55,'#a64dff');g.addColorStop(1,'#ff4fd8');c.strokeStyle=g;
c.globalAlpha=.14;c.lineWidth=10;c.beginPath();c.moveTo(0,GY-14);c.lineTo(0,WH);c.moveTo(WW,GY-14);c.lineTo(WW,WH);c.stroke();
c.globalAlpha=.7;c.lineWidth=2;c.beginPath();c.moveTo(1,GY-14);c.lineTo(1,WH);c.moveTo(WW-1,GY-14);c.lineTo(WW-1,WH);c.stroke();
g=c.createLinearGradient(0,0,WW,0);g.addColorStop(0,'rgba(53,232,255,0)');g.addColorStop(.5,'rgba(53,232,255,.55)');g.addColorStop(1,'rgba(255,79,216,0)');c.globalAlpha=1;c.strokeStyle=g;c.lineWidth=1;c.beginPath();c.moveTo(0,GY-14);c.lineTo(WW,GY-14);c.stroke()}
let DEC=null;function decoCanvas(){if(DEC&&DEC.a===DA)return DEC;DEC=document.createElement('canvas');DEC.width=Math.ceil(WW*DA);DEC.height=Math.ceil(WH*DA);DEC.a=DA;const g=DEC.getContext('2d');g.scale(DA,DA);decoPaint(g);return DEC}
// brick layer: each brick is redrawn into an off-screen layer only when its hp/flash/state changes, and the layer is copied each frame
function gloss(c,y,h){const g=c.createLinearGradient(0,y+1.5,0,y+h-1.5);g.addColorStop(0,'rgba(255,255,255,.42)');g.addColorStop(.42,'rgba(255,255,255,.06)');g.addColorStop(.5,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,24,.42)');return g}
let BK=null;function brick(b,i){if(b.boss){if(i==b.r0*COLS+b.c0)drawBoss(b);return}const x=GX+(i%COLS)*CW,y=GY+S.off+Math.floor(i/COLS)*CH;cx.fillStyle=b.fl>0?'#fff':hue(b);rr(x+1.5,y+1.5,CW-3,CH-3,5);cx.fill();
if(!(b.fl>0)){cx.fillStyle=gloss(cx,y,CH);cx.fill();cx.strokeStyle=b.t==2?'rgba(255,138,63,.35)':'rgba(255,255,255,.5)';cx.lineWidth=1;rr(x+2.5,y+2.5,CW-5,CH-5,4);cx.stroke();
cx.fillStyle='rgba(255,255,255,.55)';cx.fillRect(x+6,y+3.5,CW-12,1.2);cx.fillStyle='rgba(0,0,0,.25)';cx.fillRect(x+5,y+CH-4,CW-10,1.2)}
if(b.t==2){cx.strokeStyle='#ff8a3f';cx.lineWidth=2;rr(x+1.5,y+1.5,CW-3,CH-3,5);cx.stroke();cx.fillStyle='#ff8a3f';cx.fillText('B',x+CW/2,y+CH/2+1)}
else if(b.t==1){cx.fillStyle='#5a3b00';cx.fillText('?',x+CW/2,y+CH/2+1)}
else if(b.t==4){cx.strokeStyle='rgba(20,26,44,.55)';cx.lineWidth=1.5;cx.beginPath();for(let k=-1;k<4;k++){cx.moveTo(x+6+k*11,y+CH-4);cx.lineTo(x+14+k*11,y+4)}cx.stroke();cx.fillStyle='#e6ecff';for(const[sx,sy]of[[x+5,y+CH/2],[x+CW-5,y+CH/2]]){cx.beginPath();cx.arc(sx,sy,1.6,0,6.283);cx.fill()}}
else{cx.fillStyle='#07122b';cx.fillText(b.hp,x+CW/2,y+CH/2+1)}}
function sig(b,i){if(!b||b.hp<=0)return -1;if(b.boss&&i!=b.r0*COLS+b.c0)return -2;return b.hp*2+(b.fl>0?1:0)}
function drawBricks(){const wt=cx.getTransform();devMode();
if(!BK||BK.a!==DA||BK.grid!==S.grid||BK.fv!==fontV){const k=BK&&BK.a===DA?BK.k:document.createElement('canvas');if(k.width!==Math.ceil(WW*DA)){k.width=Math.ceil(WW*DA);k.height=Math.ceil((ROWS*CH+4)*DA)}BK={k,g:k.getContext('2d'),a:DA,grid:S.grid,fv:fontV,s:new Array(S.grid.length).fill(-1),all:1}}
const g=BK.g,so=S.off,mc=cx;S.off=0;cx=g;g.setTransform(DA,0,0,DA,0,-GY*DA);g.textAlign='center';g.textBaseline='middle';g.font='800 12px "M PLUS 1p",sans-serif';
if(BK.all){g.clearRect(0,GY,WW,ROWS*CH+4);BK.all=0}
for(let i=0;i<S.grid.length;i++){const b=S.grid[i],s=sig(b,i);if(s===BK.s[i])continue;const o=BK.s[i];BK.s[i]=s;
if(o>=0){const big=b&&b.boss,n=big?2:1;g.clearRect(GX+(big?b.c0:i%COLS)*CW,GY+(big?b.r0:Math.floor(i/COLS))*CH,CW*n,CH*n)}
if(s>=0)brick(b,i)}
cx=mc;S.off=so;cx.drawImage(BK.k,Math.round(DE),Math.round(DF+(GY+S.off)*DA));cx.setTransform(wt)}

function draw(){if(!VW)return;const melt=S&&S.melt>0;
cx.fillStyle='#030817';cx.fillRect(0,0,VW,VH);cx.save();cx.translate(OX,OY);cx.scale(SC,SC);
if(S&&S.shake>.3&&!RM)cx.translate((R()-.5)*S.shake,(R()-.5)*S.shake);
if(melt){bgPaint(cx,(S.t*160)%360);const wt=cx.getTransform();devMode();cx.drawImage(decoCanvas(),Math.round(DE),Math.round(DF));cx.setTransform(wt)}else{const wt=cx.getTransform();devMode();if(!BGC||BGC.a!==DA){BGC=document.createElement('canvas');BGC.width=Math.ceil(WW*DA);BGC.height=Math.ceil(WH*DA);BGC.a=DA;const g=BGC.getContext('2d');g.scale(DA,DA);bgPaint(g,220);decoPaint(g)}cx.drawImage(BGC,Math.round(DE),Math.round(DF));cx.setTransform(wt)}
if(!S){cx.restore();return}
{const v=(30+Math.min(S.rate,300)*3)*.035;cx.strokeStyle=melt?`hsla(${(S.t*300)%360},100%,75%,.55)`:'rgba(190,225,255,.45)';cx.lineWidth=1.6;cx.beginPath();for(const q of LQ?[]:STARS){cx.moveTo(q.x,q.y);cx.lineTo(q.x,q.y-1-v*q.z)}cx.stroke()}
if(S.bgp>0){cx.fillStyle=`rgba(120,60,255,${S.bgp*.16})`;cx.fillRect(0,0,WW,WH)}
cx.textAlign='center';cx.textBaseline='middle';cx.font='800 12px "M PLUS 1p",sans-serif';
drawBricks();
{const lo=lowRow(),d=lo<0?999:DL-(GY+S.off+(lo+1)*CH),a=d<160?.3+.6*(1-d/160)*(.6+.4*Math.sin(S.t*12)):.18;cx.strokeStyle=`rgba(255,79,79,${a})`;cx.lineWidth=2;cx.setLineDash([8,6]);cx.beginPath();cx.moveTo(0,DL);cx.lineTo(WW,DL);cx.stroke();cx.setLineDash([])}
for(const gt of S.gates){const c=GC[gt.k];cx.globalAlpha=.25+gt.pulse*2;cx.fillStyle=c;rr(gt.x,gt.y-9,gt.w,18,9);cx.fill();cx.globalAlpha=1;cx.strokeStyle=c;cx.lineWidth=2;rr(gt.x,gt.y-9,gt.w,18,9);cx.stroke();sheen(gt.x,gt.y-9,gt.w,18,9,S.t*1.1+gt.id*.37);if(S.fu&&S.fu.ph=='m'){if(S.fu.gc[gt.id]){cx.fillStyle='rgba(3,8,23,.6)';rr(gt.x,gt.y-9,gt.w,18,9);cx.fill();cx.fillStyle='#9dff4f';cx.font='800 15px "M PLUS 1p",sans-serif';cx.fillText('✓',gt.x+gt.w-13,gt.y+1)}else{cx.globalAlpha=.45+.45*Math.sin(S.t*10);cx.strokeStyle=c;cx.lineWidth=3;rr(gt.x-5,gt.y-14,gt.w+10,28,14);cx.stroke();cx.globalAlpha=1}}
cx.fillStyle='#fff';for(const ex of[gt.x+4,gt.x+gt.w-4]){cx.beginPath();cx.arc(ex,gt.y,2.2,0,6.283);cx.fill()}
cx.font='400 15px "Dela Gothic One",sans-serif';cx.lineWidth=4;cx.strokeStyle='#030817';cx.strokeText(gt.k,gt.x+gt.w/2,gt.y+1);cx.fillStyle='#fff';cx.fillText(gt.k,gt.x+gt.w/2,gt.y+1)}
for(const c of S.caps){const cw=c.k.length>4?56:44;cx.fillStyle='#ffd23f';rr(c.x-cw/2,c.y-9,cw,18,9);cx.fill();cx.fillStyle='#5a3b00';cx.font='800 11px "M PLUS 1p",sans-serif';cx.fillText(c.k,c.x,c.y+1)}
if(S.po)for(const p of S.po){cx.save();cx.translate(p.x,p.y);cx.rotate(S.t*(p.c=='#35e8ff'?3:-3));cx.strokeStyle=p.c;cx.lineWidth=3+p.f*10;for(let j=0;j<3;j++){cx.beginPath();cx.arc(0,0,15,j*2.094,j*2.094+1.4);cx.stroke()}cx.fillStyle='rgba(3,8,23,.85)';cx.beginPath();cx.arc(0,0,10,0,6.283);cx.fill();cx.restore()}
drawEn();cx.globalCompositeOperation='lighter';
for(const q of S.bm){const a=q.life/.09;cx.globalAlpha=a;cx.strokeStyle='#ff4f6a';cx.lineWidth=7;cx.beginPath();cx.moveTo(q.x,PY);cx.lineTo(q.x,q.y);cx.stroke();cx.strokeStyle='#ffffff';cx.lineWidth=2;cx.stroke()}cx.globalAlpha=1;if(S.bl.length){const wt=cx.getTransform();devMode();for(const q of S.bl)blit(nspr(NSL,q.c,14,mkBl),q.x,q.y);cx.setTransform(wt)}
for(const q of S.rg){const a=q.life/q.ml;cx.globalAlpha=a;cx.strokeStyle=q.c;cx.lineWidth=Math.max(.5,q.w*a);cx.beginPath();cx.arc(q.x,q.y,q.r,0,6.283);cx.stroke()}
const wt=cx.getTransform();devMode();for(const q of S.pt){cx.globalAlpha=Math.min(1,Math.max(0,q.life*1.6));blit(glowN(q.c,q.r*4.5),q.x,q.y)}cx.globalAlpha=1;cx.setTransform(wt);
{const fr=S.fire>0;cx.strokeStyle=fr?'rgba(255,140,60,.45)':SK().trail;cx.lineWidth=3;cx.beginPath();const ts=Math.ceil(S.balls.length/140);for(let i=0;i<(LQ?0:S.balls.length);i+=ts){const b=S.balls[i];cx.moveTo(b.x,b.y);cx.lineTo(b.x-b.vx*.035*S.sm,b.y-b.vy*.035*S.sm)}cx.stroke();
devMode();if(S.balls.length<=220){const gs=glowN(fr?'#ff8a3f':SK().glow,18);cx.globalAlpha=.55;for(const b of S.balls)blit(gs,b.x,b.y);cx.globalAlpha=1}}
for(const q of S.hm)blit(glowN(q.c,18),q.x,q.y);
const bs=nspr(NSB,S.fire>0?'#ff9a3f':SK().ball,8,mkBall);for(const b of S.balls)blit(bs,b.x,b.y);
if(S.fu&&S.fu.pts){const gg=glowN('#ffd23f',16);for(const q of S.fu.pts)blit(gg,q.x,q.y);cx.setTransform(wt);cx.globalAlpha=.22;cx.strokeStyle='#ffd23f';cx.lineWidth=1.5;cx.beginPath();for(const q of S.fu.pts){cx.moveTo(q.x,q.y);cx.lineTo(q.x+(S.fu.x-q.x)*.35,q.y+(S.fu.y-q.y)*.35)}cx.stroke();cx.globalAlpha=1;devMode()}
cx.setTransform(wt);cx.globalCompositeOperation='source-over';
{const pw=S.pw,pl=S.px-pw/2,ia=S.idle>IDL?.45+.4*Math.abs(Math.sin(S.t*14)):1;
if(S.pk>0){cx.globalCompositeOperation='lighter';cx.globalAlpha=.35+S.pf*3;cx.drawImage(glow(S.stun>0?'#6b7390':S.fg>=1&&!S.fu?'#ffd23f':'#ff4fd8'),pl-14,PY-18,pw+28,48);cx.globalCompositeOperation='source-over';cx.globalAlpha=ia;
const pg=cx.createLinearGradient(pl,0,pl+pw,0);pg.addColorStop(0,SK().pad[0]);pg.addColorStop(1,SK().pad[1]);cx.fillStyle=S.stun>0?'#6b7390':S.pf>.05?'#ffffff':pg;rr(pl,PY,pw,12,Math.min(6,pw/2));cx.fill();if(pw>20){cx.fillStyle='rgba(255,255,255,.5)';cx.fillRect(pl+8,PY+2,pw-16,2);if(!(S.stun>0)){sheen(pl,PY,pw,12,Math.min(6,pw/2),S.t*.8);cx.fillStyle='#fff';for(const ex of[pl+5,pl+pw-5]){cx.beginPath();cx.arc(ex,PY+6,2.4,0,6.283);cx.fill()}}}cx.globalAlpha=1}
else{cx.strokeStyle='rgba(255,79,79,.6)';cx.setLineDash([4,5]);cx.lineWidth=2;rr(S.px-48,PY,96,12,6);cx.stroke();cx.setLineDash([])}
if(S.idle>1.5){cx.textAlign='center';cx.textBaseline='middle';cx.font='400 22px "Dela Gothic One",sans-serif';cx.globalAlpha=.6+.4*Math.sin(S.t*16);cx.lineWidth=5;cx.strokeStyle='#030817';cx.strokeText('MOVE!',S.px,PY-30);cx.fillStyle='#ff4f4f';cx.fillText('MOVE!',S.px,PY-30);cx.globalAlpha=1;
if(S.pk<1){cx.fillStyle='#26315a';cx.fillRect(S.px-40,PY+18,80,5);cx.fillStyle='#ff4f4f';cx.fillRect(S.px-40,PY+18,80*S.pk,5)}}}
for(const q of S.tx){cx.globalAlpha=Math.min(1,q.life*2.5);cx.font=`800 ${Math.round(q.z*(q.life>.6?1+(q.life-.6)*6:1))}px "M PLUS 1p",sans-serif`;cx.lineWidth=4;cx.strokeStyle='#030817';cx.strokeText(q.s,q.x,q.y);cx.fillStyle=q.c;cx.fillText(q.s,q.x,q.y)}cx.globalAlpha=1;
// HUD
cx.textAlign='left';cx.textBaseline='top';cx.font='800 14px "M PLUS 1p",sans-serif';cx.fillStyle='#9fb2dc';cx.fillText('STAGE '+S.st,12,10);
cx.font=`800 ${Math.round(22*(1+S.sp*.3))}px "M PLUS 1p",sans-serif`;cx.fillStyle=S.sp>.5?'#ffffff':'#ffd23f';if(SCV!==S.score){SCV=S.score;SCS=S.score.toLocaleString()}cx.fillText(SCS,12,28);
for(let i=0;i<3+lv('life');i++){cx.fillStyle=i<S.lives?'#ff4fd8':'#26315a';cx.beginPath();cx.arc(WW-20-i*20,20,7,0,6.283);cx.fill()}
const n=S.balls.length+(S.fu?S.fu.n:0);cx.textAlign='center';cx.font=`400 ${Math.round(Math.min(44,20+Math.log2(n+1)*3.5)*(1+S.np*.18))}px "Dela Gothic One",sans-serif`;cx.fillStyle=S.fu||n>=CAP?'#ffd23f':'#e9fbff';cx.fillText((S.fu?'MEGA ':'')+(S.fu?Math.round(S.fu.dn)+S.balls.length:n).toLocaleString()+L.ballsHud,WW/2,8);
if(S.rate>=10){cx.textAlign='right';cx.font='800 14px "M PLUS 1p",sans-serif';cx.fillStyle=S.rate>=100?'#ffd23f':'#35e8ff';cx.fillText(S.rate+' HIT/s  ×'+(1+Math.floor(S.rate/50)),WW-12,34)}
{let tl='';for(const[k,v]of[['FIRE',S.fire],['WIDE',S.wide],['LASER',S.laser],['SHIELD',S.shield]])if(v>0)tl+=k+' '+v.toFixed(1)+'s  ';if(tl){cx.textAlign='left';cx.font='800 12px "M PLUS 1p",sans-serif';cx.fillStyle='#ff9a3f';cx.fillText(tl,12,PY+22)}}
if(S.shield>0){const a=S.shield<2?.4+.4*Math.abs(Math.sin(S.t*14)):.85;cx.globalAlpha=a*.3;cx.strokeStyle='#35e8ff';cx.lineWidth=10+S.shF*40;cx.beginPath();cx.moveTo(0,WH-12);cx.lineTo(WW,WH-12);cx.stroke();cx.globalAlpha=a;cx.lineWidth=2.5;cx.strokeStyle='#bff8ff';cx.stroke();cx.globalAlpha=1}
if(S.hold&&!S.clear){cx.textAlign='center';cx.textBaseline='middle';cx.font='800 16px "M PLUS 1p",sans-serif';cx.fillStyle='#e9fbff';cx.fillText(L.launch,WW/2,PY-60)}
if(S.nv){const v=S.nv,a=1-v.t/.9;cx.save();cx.globalCompositeOperation='lighter';cx.translate(v.x,v.y);cx.rotate(v.t*.8);for(let j=0;j<16;j++){cx.fillStyle=`hsla(${(j*22.5+v.t*200)%360},100%,65%,${.16*a})`;cx.beginPath();cx.moveTo(0,0);cx.arc(0,0,900,j*.3927,j*.3927+.12);cx.closePath();cx.fill()}cx.restore()}
if(S.fu)drawMega();
drawFuseBtn();
{const own=Object.keys(S.cards||{});if(own.length){cx.textAlign='left';cx.textBaseline='middle';cx.font='13px sans-serif';cx.globalAlpha=.85;cx.fillText(own.map(k=>CI[k]+(S.cards[k]>1?S.cards[k]:'')).join(' '),8,WH-11);cx.globalAlpha=1}}
if(!S.demo&&!S.paused){cx.textAlign='center';cx.textBaseline='middle';const bob=Math.sin(S.t*8)*5;
if(S.fg>=1&&!S.fu&&!TUT.fuse&&!S.hold){cx.font='800 15px "M PLUS 1p",sans-serif';cx.lineWidth=4;cx.strokeStyle='#030817';cx.strokeText(L.tFuse,FBX-70,FBY-58+bob);cx.fillStyle='#ffd23f';cx.fillText(L.tFuse,FBX-70,FBY-58+bob);cx.fillStyle='#ffd23f';cx.beginPath();cx.moveTo(FBX-6,FBY-30+bob);cx.lineTo(FBX-22,FBY-44+bob);cx.lineTo(FBX-2,FBY-46+bob);cx.fill()}
if(S.fu&&S.fu.ph=='m'&&!TUT.gate){const ty=Math.abs(S.fu.y-WH*.36)<90?WH*.6:WH*.36;cx.font='800 17px "M PLUS 1p",sans-serif';cx.lineWidth=5;cx.strokeStyle='#030817';cx.globalAlpha=.7+.3*Math.sin(S.t*6);cx.strokeText(L.tGate,WW/2,ty);cx.fillStyle='#ffffff';cx.fillText(L.tGate,WW/2,ty);cx.font='800 13px "M PLUS 1p",sans-serif';cx.strokeText(L.tGate2,WW/2,ty+24);cx.fillStyle='#ffd23f';cx.fillText(L.tGate2,WW/2,ty+24);cx.globalAlpha=1}}
if(S.lb&&!S.hold){cx.globalAlpha=(RM?.3:.3+.25*Math.sin(S.t*8.4));cx.drawImage(vig('#ff2840'),0,0,WW,WH);cx.globalAlpha=1;cx.textAlign='center';cx.textBaseline='middle';cx.font='400 16px "Dela Gothic One",sans-serif';cx.fillStyle='#ff4f6a';cx.fillText('LAST BALL',WW/2,PY-80)}
if(S.eft>0){cx.globalAlpha=S.eft*1.4;cx.drawImage(vig(S.efc),0,0,WW,WH);cx.globalAlpha=1}
if(S.cl&&S.clear>0)drawClear();
if(S.toast&&S.toast.length){const q=S.toast[0];q.life-=1/60;if(q.life<=0)S.toast.shift();else{cx.save();cx.globalAlpha=Math.min(1,q.life*2,(3-q.life)*4);cx.font='800 14px "M PLUS 1p",sans-serif';cx.textAlign='center';cx.textBaseline='middle';const w=cx.measureText(q.s).width+28;cx.fillStyle='rgba(20,14,0,.85)';rr(WW/2-w/2,86,w,28,14);cx.fill();cx.strokeStyle='#ffd23f';cx.lineWidth=1.5;cx.stroke();cx.fillStyle='#ffd23f';cx.fillText(q.s,WW/2,101);cx.restore()}}
if(S.ban){const b=S.ban,k=b.life>1.2?(1.4-b.life)/.2:1,ov=b.life>1.2?1+(1-k)*.8:1,im=banImg(b),z=Math.min((.6+.4*k)*ov,(WW-24)/im.bw);cx.save();cx.globalAlpha=Math.min(1,b.life*2);
cx.drawImage(im,WW/2-im.ww*z/2,WH*.45-im.wh*z/2,im.ww*z,im.wh*z);cx.restore()}
if(S.rf>0){cx.globalAlpha=Math.min(1,S.rf*.8);cx.drawImage(vig('#ff2840'),0,0,WW,WH)}else if(S.tier>0&&!LQ){cx.globalAlpha=Math.max(0,.25+S.tier*.12+.12*Math.sin(S.t*10));cx.drawImage(vig(TI[S.tier-1][2]),0,0,WW,WH)}cx.globalAlpha=1;
if(S.flash>0){cx.fillStyle=`rgba(255,255,255,${RM?Math.min(.15,S.flash):S.flash})`;cx.fillRect(0,0,WW,WH)}
if(S.paused){cx.fillStyle='#000a';cx.fillRect(0,0,WW,WH);cx.fillStyle='#fff';cx.textAlign='center';cx.textBaseline='middle';cx.font='400 40px "Dela Gothic One",sans-serif';cx.fillText('PAUSE',WW/2,WH/2);{const own=Object.entries(S.cards||{});cx.font='800 14px "M PLUS 1p",sans-serif';own.forEach(([k,v],i)=>{cx.fillStyle='#d6e2ff';cx.fillText(CI[k]+' '+L.CARDS[k][0]+(v>1?' Lv'+v:''),WW/2,WH/2+46+i*22)})}}
cx.restore()}
let fontV=0;try{document.fonts.addEventListener('loadingdone',()=>{fontV++;BI=null})}catch(e){}
// adaptive quality: if frames get slow, drop the heaviest decorations (trails, stars, vignette)
let lt=0,fa=.016,LQ=0,slowT=0;function loop(t){const rd=Math.min(.033,(t-lt)/1000||0);lt=t;if(rd>0){fa+=(rd-fa)*.03;if(fa>.021)LQ=1;else if(fa<.0175)LQ=0;
if(RS>1.5&&LQ&&fa>.026&&S&&S.run&&!S.paused){slowT+=rd;if(slowT>2){RS=1.5;fit();fa=.02}}else slowT=0}if(S&&S.hst>0){S.hst-=rd}else if(S&&S.run&&!S.paused&&!S.pick){let dt=rd;if(S.slowT>0){S.slowT-=rd;dt*=S.slowK}upd(dt)}draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
reset();S.demo=1; // attract-mode demo behind the title screen
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S&&S.run&&!S.paused)togglePause()});
}
