// Dopa Blast — shared game script for /dopa-blast/ (ja) and /dopa-blast/en/ (en)
(()=>{
const JA=document.documentElement.lang=='ja';
const TX=JA?{
  pause:'一時停止',resume:'再開',sndOn:'音 ON',sndOff:'音 OFF',best:'ベスト ',newBest:'ベスト更新！',
  score:'スコア',lv:'レベル',maxCombo:'最大コンボ',maxChain:'最大チェイン',bigMove:'最大一撃',tiles:'消したブロック',
  shuffle:'シャッフル！',levelUp:'LEVEL UP!',fever:'FEVER!!',timeUp:'TIME UP',
  copied:'コピーしました',copyFail:'下の文字を長押ししてコピーしてください',
  share:(s,l)=>`ドパ・ブラストで ${s} 点（レベル${l}）！ #ドパゲームズ`,
  startBest:b=>b?`ベスト ${b.toLocaleString()} 点`:''
}:{
  pause:'Pause',resume:'Resume',sndOn:'Sound ON',sndOff:'Sound OFF',best:'Best ',newBest:'New best!',
  score:'Score',lv:'Level',maxCombo:'Max combo',maxChain:'Max chain',bigMove:'Biggest blast',tiles:'Blocks cleared',
  shuffle:'SHUFFLE!',levelUp:'LEVEL UP!',fever:'FEVER!!',timeUp:'TIME UP',
  copied:'Copied!',copyFail:'Press and hold the text below to copy it',
  share:(s,l)=>`I scored ${s} in Dopa Blast (level ${l})! #DopaGames`,
  startBest:b=>b?`Best: ${b.toLocaleString()}`:''
};
const $=id=>document.getElementById(id);
const cv=$('cv'),cx=cv.getContext('2d');
const W=480,H=780,COLS=8,ROWS=10,CS=56,BX=(W-COLS*CS)/2,BY=150,BW=COLS*CS,BH=ROWS*CS;
const COL=['#35e8ff','#ff4fd8','#9dff4f','#ffd23f','#a66bff'];
const R=Math.random,TAU=Math.PI*2;
let VW=0,VH=0,SC=1,OX=0,OY=0,DPR=1;
function fit(){const r=cv.getBoundingClientRect();DPR=Math.min(2,devicePixelRatio||1);VW=r.width;VH=r.height;cv.width=VW*DPR;cv.height=VH*DPR;SC=Math.min(VW/W,VH/H);OX=(VW-W*SC)/2;OY=(VH-H*SC)/2}
new ResizeObserver(fit).observe(cv);

// ---------- tile sprites (pre-rendered with glow)
const SPR=COL.map(c=>{const s=document.createElement('canvas');s.width=s.height=128;const g=s.getContext('2d');
  const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
  g.shadowColor=c;g.shadowBlur=18;g.fillStyle=c;rr(14,14,100,100,22);g.fill();g.shadowBlur=0;
  const gr=g.createLinearGradient(0,14,0,114);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(.45,'rgba(255,255,255,.08)');gr.addColorStop(1,'rgba(0,0,0,.35)');
  g.fillStyle=gr;rr(14,14,100,100,22);g.fill();
  g.fillStyle='rgba(255,255,255,.7)';rr(28,22,44,12,6);g.fill();
  g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=3;rr(16,16,96,96,20);g.stroke();
  return s});

// ---------- audio
let AC=null,mute=false,lastTick=0;
function tone(f,d,type='sine',v=.12,f2=0,delay=0){if(!AC||mute)return;const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02)}
function noise(d,v=.2,fq=900){if(!AC||mute)return;const t=AC.currentTime,n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*d,AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(R()*2-1)*(1-i/a.length)**2;n.buffer=b;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=fq;const g=AC.createGain();g.gain.value=v;n.connect(f).connect(g).connect(AC.destination);n.start(t)}
const PENTA=[0,2,4,7,9];const note=i=>{i=Math.max(0,Math.floor(i));return 440*2**((PENTA[i%5]+12*Math.floor(i/5))/12)};
function sfx(k,p=0){if(!AC||mute)return;
  if(k=='tick'){const n=performance.now();if(n-lastTick<28)return;lastTick=n;tone(note(5+Math.min(p,24)),.09,'triangle',.07)}
  else if(k=='pop'){tone(note(7+Math.min(p,20)),.16,'square',.05);tone(note(10+Math.min(p,20)),.22,'sine',.08,0,.04)}
  else if(k=='bomb'){noise(.45,.35,700);tone(160,.35,'sine',.3,40)}
  else if(k=='rocket'){tone(300,.3,'sawtooth',.06,1800);noise(.25,.15,3000)}
  else if(k=='prism'){for(let i=0;i<6;i++)tone(note(12+i*2),.25,'triangle',.07,0,i*.05);noise(.5,.12,5000)}
  else if(k=='make'){tone(note(10),.12,'triangle',.08);tone(note(14),.2,'triangle',.08,0,.07)}
  else if(k=='buzz'){tone(110,.18,'square',.06,80)}
  else if(k=='lv'){[0,4,7,12].forEach((s,i)=>tone(523*2**(s/12),.35,'triangle',.08,0,i*.07))}
  else if(k=='fever'){tone(200,.8,'sawtooth',.06,1600);[0,4,7,12,16].forEach((s,i)=>tone(659*2**(s/12),.3,'square',.04,0,.3+i*.06))}
  else if(k=='low'){tone(880,.06,'square',.04)}
  else if(k=='over'){[7,4,0,-5].forEach((s,i)=>tone(440*2**(s/12),.3,'triangle',.08,0,i*.12))}
  else if(k=='cheer'){[0,4,7,11,14,19].forEach((s,i)=>tone(523*2**(s/12),.3,'sine',.07,0,i*.04))}}
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

// ---------- persistent
let best=0,meta={plays:0,tiles:0};
try{best=+localStorage.getItem('dopaBlastBest')||0;const m=JSON.parse(localStorage.getItem('dopaBlastMeta')||'null');if(m&&typeof m=='object')meta={plays:+m.plays||0,tiles:+m.tiles||0}}catch(e){}

// ---------- state
let S=null;
const idx=(r,c)=>r*COLS+c;
function newTile(){return{c:R()*S.nc|0,s:0,y:0,vy:2,sc:1,ph:R()*TAU}}
function reset(){S={G:new Array(ROWS*COLS).fill(null),nc:5,score:0,disp:0,time:60,lv:1,cleared:0,combo:0,lastMove:-9,fever:0,feverT:0,
  q:[],qt:0,mv:null,pt:[],tx:[],rings:[],beams:[],bolts:[],shake:0,flash:0,ban:null,run:1,paused:0,t:0,idle:0,hover:-1,
  maxCombo:0,maxChain:0,bigMove:0,lowSec:99,hint:null};
  for(let c=0;c<COLS;c++)for(let r=0;r<ROWS;r++){const t=newTile();t.y=r-ROWS-1.5-c*.15;S.G[idx(r,c)]=t}
  ensureMoves(true)}

function group(r,c){const t=S.G[idx(r,c)];if(!t||t.s)return[];const out=[],seen=new Set([idx(r,c)]),st=[[r,c]];
  while(st.length){const[a,b]=st.pop();out.push([a,b]);for(const[dr,dc]of[[1,0],[-1,0],[0,1],[0,-1]]){const rr=a+dr,cc=b+dc;if(rr<0||rr>=ROWS||cc<0||cc>=COLS)continue;const i=idx(rr,cc);if(seen.has(i))continue;const u=S.G[i];if(u&&!u.s&&u.c==t.c){seen.add(i);st.push([rr,cc])}}}
  return out}
function hasMove(){for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const t=S.G[idx(r,c)];if(!t)continue;if(t.s)return true;
  const a=c+1<COLS&&S.G[idx(r,c+1)],b=r+1<ROWS&&S.G[idx(r+1,c)];if(a&&!a.s&&a.c==t.c||b&&!b.s&&b.c==t.c)return true}return false}
function ensureMoves(silent){let n=0;while(!hasMove()&&n++<20){for(const t of S.G)if(t&&!t.s)t.c=R()*S.nc|0}if(n&&!silent){banner(TX.shuffle,'#fff');sfx('make')}}
function bestGroup(){let b=null;const seen=new Set();for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const i=idx(r,c);if(seen.has(i))continue;const g=group(r,c);g.forEach(([a,b2])=>seen.add(idx(a,b2)));if(g.length>=2&&(!b||g.length>b.length))b=g}return b}

// ---------- geometry / fx helpers
const cxp=c=>BX+c*CS+CS/2,cyp=r=>BY+r*CS+CS/2;
function banner(s,c,big=1){S.ban={s,c,life:1.3,big}}
function txt(x,y,s,c,z=20){if(S.tx.length>40)S.tx.shift();S.tx.push({x,y,s,c,z,life:.9,vy:-60})}
function burst(x,y,c,n,sp,sz=1){for(let i=0;i<n;i++){if(S.pt.length>700)S.pt.shift();const a=R()*TAU,v=(.25+R())*sp;S.pt.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-sp*.25,life:.35+R()*.5,ml:.85,c,r:(2+R()*3)*sz,sq:R()<.4})}}
function ring(x,y,c,max,w=6){S.rings.push({x,y,c,r:4,max,life:.45,w})}

// ---------- moves
function startMove(r,c){const now=S.t;if(now-S.lastMove<2.4)S.combo++;else S.combo=1;S.lastMove=now;S.maxCombo=Math.max(S.maxCombo,S.combo);
  S.mv={n:0,chain:0,x:cxp(c),y:cyp(r),pts:0};S.qt=0;S.idle=0;S.hint=null}
function sched(r,c,d,src){S.q.push({t:S.qt+d,r,c,src})}
function tap(r,c){if(!S||!S.run||S.paused||S.mv)return;const t=S.G[idx(r,c)];if(!t)return;
  if(t.s){startMove(r,c);sched(r,c,0);return}
  const g=group(r,c);
  if(g.length<2){sfx('buzz');buzz(20);t.sc=.7;S.shake=Math.max(S.shake,4);S.time=Math.max(0,S.time-1);txt(cxp(c),cyp(r),'-1s','#ff5a6e',18);S.combo=0;return}
  startMove(r,c);const n=g.length;
  const sp=n>=10?3:n>=7?2:n>=5?1:0;
  for(const[a,b]of g){if(sp&&a==r&&b==c)continue;const d=Math.hypot(a-r,b-c);sched(a,b,d*.035)}
  if(sp){t.s=sp;t.sc=1.7;sfx('make');ring(cxp(c),cyp(r),COL[t.c],70,8);S.mv.n++;S.cleared++;}
  if(S.feverT>0)bombArea(r,c,true,.08);
  sfx('pop',S.combo)}
function bombArea(r,c,skipSelf,d0=0){for(let dr=-2;dr<=2;dr++)for(let dc=-2;dc<=2;dc++){const m=Math.abs(dr)+Math.abs(dc);if(m>2||(skipSelf&&!m))continue;const rr=r+dr,cc=c+dc;if(rr<0||rr>=ROWS||cc<0||cc>=COLS)continue;sched(rr,cc,d0+m*.05)}}
function destroy(r,c){const i=idx(r,c),t=S.G[i];if(!t)return;S.G[i]=null;const x=cxp(c),y=BY+t.y*CS+CS/2,col=COL[t.c];
  const mult=(1+(S.combo-1)*.25)*(S.feverT>0?3:1);const p=Math.round(10*S.lv*mult);S.score+=p;S.mv.pts+=p;S.mv.n++;S.cleared++;
  burst(x,y,col,9,220);sfx('tick',S.mv.n/2);
  if(!S.feverT)S.fever=Math.min(1,S.fever+.0085);
  if(t.s){S.mv.chain++;S.maxChain=Math.max(S.maxChain,S.mv.chain);if(S.mv.chain>1)txt(x,y-20,'CHAIN ×'+S.mv.chain,'#fff',22+Math.min(14,S.mv.chain*2));
    if(t.s==1){bombArea(r,c,true,.06);sfx('bomb');buzz(35);S.shake=Math.max(S.shake,11);ring(x,y,col,150,10);ring(x,y,'#fff',110,4);burst(x,y,'#fff',30,420,1.3);burst(x,y,col,30,320,1.2)}
    else if(t.s==2){for(let k=1;k<Math.max(ROWS,COLS);k++){for(const[dr,dc]of[[k,0],[-k,0],[0,k],[0,-k]]){const rr=r+dr,cc=c+dc;if(rr>=0&&rr<ROWS&&cc>=0&&cc<COLS)sched(rr,cc,.04+k*.035)}}
      sfx('rocket');buzz(25);S.shake=Math.max(S.shake,8);S.beams.push({x,y,c:col,life:.5});burst(x,y,'#fff',20,380)}
    else{for(let rr=0;rr<ROWS;rr++)for(let cc=0;cc<COLS;cc++){const u=S.G[idx(rr,cc)];if(u&&u.c==t.c){const d=.1+R()*.35;sched(rr,cc,d);S.bolts.push({x1:x,y1:y,x2:cxp(cc),y2:BY+u.y*CS+CS/2,c:col,life:.35+d})}}
      sfx('prism');buzz(60);S.shake=Math.max(S.shake,15);S.flash=.35;ring(x,y,'#fff',260,12);burst(x,y,col,60,520,1.4)}}}
function endMove(){const m=S.mv;S.mv=null;const n=m.n;
  const bonus=Math.round(n*n*2*S.lv*(S.feverT>0?3:1));S.score+=bonus;const tot=m.pts+bonus;S.bigMove=Math.max(S.bigMove,tot);
  txt(m.x,m.y,'+'+tot.toLocaleString(),n>=20?'#ffd23f':'#fff',Math.min(46,18+n*.9));
  if(S.combo>=2)txt(m.x,m.y+30,S.combo+' COMBO','#35e8ff',16+Math.min(16,S.combo));
  const gain=(Math.max(0,n-2)*.2+m.chain*.7)/(1+(S.lv-1)*.12);
  if(gain>=.05&&S.feverT<=0){S.time=Math.min(99,S.time+gain);if(gain>=.8)txt(W/2+150,112,'+'+gain.toFixed(1)+'s','#9dff4f',18)}
  const L=n>=60?['DOPAMINE!!!','#ff4fd8']:n>=40?['INSANE!!','#ffd23f']:n>=25?['AMAZING!','#9dff4f']:n>=14?['GREAT!','#35e8ff']:null;
  if(L){banner(L[0],L[1],1+Math.min(.6,n/100));if(n>=25){sfx('cheer');S.flash=Math.max(S.flash,.2)}}
  gravity();
  const nl=1+Math.floor(S.cleared/150);if(nl>S.lv){S.lv=nl;if(S.feverT<=0)S.time=Math.min(99,S.time+4);sfx('lv');banner(TX.levelUp+' '+nl,'#9dff4f');burst(W/2,BY+BH/2,'#9dff4f',60,500)}
  if(S.fever>=1&&S.feverT<=0){S.feverT=8;S.fever=1;sfx('fever');banner(TX.fever,'#ff4fd8',1.5);S.flash=.4;buzz(80)}
  ensureMoves(false)}
function gravity(){for(let c=0;c<COLS;c++){let w=ROWS-1;for(let r=ROWS-1;r>=0;r--){const t=S.G[idx(r,c)];if(t){if(w!=r){S.G[idx(w,c)]=t;S.G[idx(r,c)]=null}w--}}
  const empty=w+1;for(let r=w;r>=0;r--){const t=newTile();t.y=r-empty-.4;t.vy=3;
    if(R()<(S.feverT>0?.06:.012))t.s=1;S.G[idx(r,c)]=t}}}

// ---------- update
function update(dt){S.t+=dt;
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const t=S.G[idx(r,c)];if(!t)continue;if(t.y<r){t.vy+=75*dt;t.y+=t.vy*dt;if(t.y>=r){t.y=r;t.vy=t.vy>6?-t.vy*.18:0;if(t.vy<0)t.sc=.88}}else if(t.vy<0){t.vy+=75*dt;t.y+=t.vy*dt;if(t.y>=r){t.y=r;t.vy=0}}else t.y=r;
    t.sc+=(1-t.sc)*Math.min(1,dt*14)}
  if(S.mv){S.qt+=dt;S.q.sort((a,b)=>a.t-b.t);while(S.q.length&&S.q[0].t<=S.qt){const e=S.q.shift();destroy(e.r,e.c)}if(!S.q.length)endMove()}
  if(S.run){if(S.feverT>0){S.feverT-=dt;S.fever=Math.max(0,S.feverT/8);if(S.feverT<=0){S.feverT=0;S.fever=0}}
    else S.time-=dt;
    if(S.time<10&&S.time>0){const s=Math.ceil(S.time);if(s<S.lowSec){S.lowSec=s;sfx('low')}}else S.lowSec=99;
    if(S.time<=0&&!S.mv){S.time=0;over()}
    S.idle+=dt;if(S.idle>4&&!S.hint&&!S.mv)S.hint=bestGroup()}
  S.combo=S.t-S.lastMove<2.4?S.combo:0;
  S.disp+=(S.score-S.disp)*Math.min(1,dt*10);if(Math.abs(S.score-S.disp)<1)S.disp=S.score;
  for(const p of S.pt){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.vx*=.98;p.life-=dt}S.pt=S.pt.filter(p=>p.life>0);
  for(const t of S.tx){t.y+=t.vy*dt;t.vy*=.92;t.life-=dt}S.tx=S.tx.filter(t=>t.life>0);
  for(const g of S.rings){g.life-=dt;g.r+=(g.max-g.r)*Math.min(1,dt*10)}S.rings=S.rings.filter(g=>g.life>0);
  for(const b of S.beams)b.life-=dt;S.beams=S.beams.filter(b=>b.life>0);
  for(const b of S.bolts)b.life-=dt;S.bolts=S.bolts.filter(b=>b.life>0);
  S.shake=Math.max(0,S.shake-dt*40);S.flash=Math.max(0,S.flash-dt*1.6);if(S.ban)S.ban.life-=dt}

// ---------- draw
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
function drawSpecial(t,x,y,s){const k=s*(1+.06*Math.sin(S.t*8+t.ph));cx.save();cx.translate(x,y);cx.scale(k,k);
  if(t.s==1){cx.fillStyle='#120a26';cx.beginPath();cx.arc(0,3,15,0,TAU);cx.fill();cx.strokeStyle='#fff';cx.lineWidth=2.5;cx.stroke();
    cx.strokeStyle='#ffd23f';cx.lineWidth=3;cx.beginPath();cx.moveTo(6,-9);cx.quadraticCurveTo(12,-18,18,-15);cx.stroke();
    cx.fillStyle=R()<.5?'#fff':'#ff8a3f';cx.beginPath();cx.arc(18,-15,3+R()*2.5,0,TAU);cx.fill()}
  else if(t.s==2){cx.strokeStyle='#fff';cx.lineWidth=4;cx.lineCap='round';cx.beginPath();cx.moveTo(-17,0);cx.lineTo(17,0);cx.moveTo(0,-17);cx.lineTo(0,17);cx.stroke();
    cx.fillStyle='#fff';for(const a of[0,1,2,3]){cx.save();cx.rotate(a*Math.PI/2);cx.beginPath();cx.moveTo(21,0);cx.lineTo(13,-6);cx.lineTo(13,6);cx.fill();cx.restore()}}
  else{cx.rotate(S.t*2);const g=cx.createLinearGradient(-16,-16,16,16);COL.forEach((c,i)=>g.addColorStop(i/4,c));cx.fillStyle=g;cx.beginPath();cx.moveTo(0,-19);cx.lineTo(16,0);cx.lineTo(0,19);cx.lineTo(-16,0);cx.closePath();cx.fill();cx.strokeStyle='#fff';cx.lineWidth=2.5;cx.stroke()}
  cx.restore()}
function draw(){const d=DPR;cx.setTransform(d,0,0,d,0,0);cx.fillStyle='#05030f';cx.fillRect(0,0,VW,VH);
  let sx=0,sy=0;if(S&&S.shake>0){sx=(R()-.5)*S.shake;sy=(R()-.5)*S.shake}
  // background (full canvas, screen space)
  const fv=S&&S.feverT>0;const bg=cx.createLinearGradient(0,0,0,VH);
  if(fv){const h=(S.t*120)%360;bg.addColorStop(0,`hsl(${h},70%,16%)`);bg.addColorStop(1,`hsl(${(h+80)%360},70%,10%)`)}else{bg.addColorStop(0,'#160a38');bg.addColorStop(1,'#07051a')}
  cx.fillStyle=bg;cx.fillRect(0,0,VW,VH);
  cx.setTransform(d*SC,0,0,d*SC,d*(OX+sx*SC),d*(OY+sy*SC));
  if(!S)return;
  // HUD
  cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#fff';
  cx.font='400 46px "Dela Gothic One",sans-serif';cx.shadowColor='#ff4fd8';cx.shadowBlur=18;cx.fillText(Math.round(S.disp).toLocaleString(),W/2,52);cx.shadowBlur=0;
  cx.font='800 14px "M PLUS 1p",sans-serif';cx.fillStyle='#b9aee6';cx.textAlign='left';cx.fillText('LV '+S.lv,BX,22);cx.textAlign='right';cx.fillText(TX.best+Math.max(best,S.score).toLocaleString(),BX+BW,22);
  // time bar
  const tw=BW,tf=Math.min(1,S.time/60);cx.fillStyle='#1c1240';rr(BX,96,tw,16,8);cx.fill();
  const low=S.time<10&&!fv;cx.fillStyle=fv?`hsl(${(S.t*400)%360},100%,60%)`:low?(Math.sin(S.t*18)>0?'#ff4f6a':'#ff9a4f'):'#9dff4f';
  if(tf>0){rr(BX,96,Math.max(16,tw*tf),16,8);cx.fill()}
  cx.font='800 13px "M PLUS 1p",sans-serif';cx.fillStyle='#0b0620';cx.textAlign='left';cx.fillText(fv?'∞ FEVER':S.time.toFixed(1)+'s',BX+8,104.5);
  // combo
  if(S.combo>=2){const k=1-(S.t-S.lastMove)/2.4;cx.textAlign='right';cx.font=`400 ${18+Math.min(14,S.combo)}px "Dela Gothic One",sans-serif`;cx.fillStyle=`hsl(${190+S.combo*12},100%,65%)`;cx.fillText(S.combo+' COMBO',BX+BW,132);
    cx.fillStyle='rgba(255,255,255,.25)';cx.fillRect(BX+BW-120,142,120,3);cx.fillStyle='#fff';cx.fillRect(BX+BW-120,142,120*Math.max(0,k),3)}
  // board
  cx.fillStyle='rgba(10,6,30,.75)';rr(BX-8,BY-8,BW+16,BH+16,18);cx.fill();cx.strokeStyle=fv?`hsl(${(S.t*300)%360},100%,60%)`:'#2c1f5c';cx.lineWidth=2;cx.stroke();
  cx.save();rr(BX-6,BY-6,BW+12,BH+12,16);cx.clip();
  const hov=S.hover>=0&&!S.mv?group(Math.floor(S.hover/COLS),S.hover%COLS):[];const hs=new Set(hov.length>=2?hov.map(([a,b])=>idx(a,b)):[]);
  const hint=S.hint?new Set(S.hint.map(([a,b])=>idx(a,b))):null;const hp=.5+.5*Math.sin(S.t*7);
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const i=idx(r,c),t=S.G[i];if(!t)continue;const x=cxp(c),y=BY+t.y*CS+CS/2;if(y<BY-CS)continue;
    let s=t.sc*(hs.has(i)?1.08:1)*(hint&&hint.has(i)?1+hp*.08:1);const z=64*s;cx.drawImage(SPR[t.c],x-z/2,y-z/2,z,z);
    if(hs.has(i)||hint&&hint.has(i)){cx.globalAlpha=hs.has(i)?.25:hp*.3;cx.fillStyle='#fff';rr(x-25*s,y-25*s,50*s,50*s,11*s);cx.fill();cx.globalAlpha=1}
    if(t.s)drawSpecial(t,x,y,s)}
  cx.restore();
  // fx
  cx.globalCompositeOperation='lighter';
  for(const b of S.beams){const a=b.life/.5;cx.fillStyle=b.c;cx.globalAlpha=a;cx.fillRect(BX,b.y-14*a,BW,28*a);cx.fillRect(b.x-14*a,BY,28*a,BH);cx.fillStyle='#fff';cx.fillRect(BX,b.y-4*a,BW,8*a);cx.fillRect(b.x-4*a,BY,8*a,BH)}
  for(const b of S.bolts){cx.globalAlpha=Math.min(1,b.life*3);cx.strokeStyle=b.c;cx.lineWidth=3;cx.beginPath();cx.moveTo(b.x1,b.y1);const n=5;for(let i=1;i<n;i++){const k=i/n;cx.lineTo(b.x1+(b.x2-b.x1)*k+(R()-.5)*16,b.y1+(b.y2-b.y1)*k+(R()-.5)*16)}cx.lineTo(b.x2,b.y2);cx.stroke()}
  for(const g of S.rings){cx.globalAlpha=g.life/.45;cx.strokeStyle=g.c;cx.lineWidth=g.w*g.life/.45+1;cx.beginPath();cx.arc(g.x,g.y,g.r,0,TAU);cx.stroke()}
  for(const p of S.pt){cx.globalAlpha=Math.min(1,p.life/p.ml*1.5);cx.fillStyle=p.c;if(p.sq){cx.fillRect(p.x-p.r,p.y-p.r,p.r*2,p.r*2)}else{cx.beginPath();cx.arc(p.x,p.y,p.r,0,TAU);cx.fill()}}
  cx.globalAlpha=1;cx.globalCompositeOperation='source-over';
  cx.textAlign='center';
  for(const t of S.tx){const a=Math.min(1,t.life*2.5),pop=1+Math.max(0,t.life-.75)*2;cx.globalAlpha=a;cx.font=`400 ${t.z*pop}px "Dela Gothic One",sans-serif`;cx.lineWidth=5;cx.strokeStyle='rgba(5,3,15,.85)';cx.strokeText(t.s,t.x,t.y);cx.fillStyle=t.c;cx.fillText(t.s,t.x,t.y)}cx.globalAlpha=1;
  // fever gauge
  const fy=BY+BH+26;cx.fillStyle='#1c1240';rr(BX,fy,BW,14,7);cx.fill();
  if(S.fever>0){const g=cx.createLinearGradient(BX,0,BX+BW,0);g.addColorStop(0,'#35e8ff');g.addColorStop(.5,'#ff4fd8');g.addColorStop(1,'#ffd23f');cx.fillStyle=g;rr(BX,fy,Math.max(14,BW*S.fever),14,7);cx.fill()}
  cx.font='800 12px "M PLUS 1p",sans-serif';cx.fillStyle=S.fever>.9||fv?'#fff':'#b9aee6';cx.textAlign='center';cx.fillText(fv?'FEVER ×3  — '+S.feverT.toFixed(1)+'s':'FEVER',W/2,fy+30);
  // banner
  if(S.ban&&S.ban.life>0){const b=S.ban,a=Math.min(1,b.life*3),k=(1+Math.max(0,b.life-1.1)*3)*b.big;cx.globalAlpha=a;cx.font=`400 ${Math.round(40*k)}px "Dela Gothic One",sans-serif`;cx.lineWidth=8;cx.strokeStyle='rgba(5,3,15,.9)';cx.strokeText(b.s,W/2,BY+BH/2);cx.shadowColor=b.c;cx.shadowBlur=24;cx.fillStyle=b.c;cx.fillText(b.s,W/2,BY+BH/2);cx.shadowBlur=0;cx.globalAlpha=1}
  if(S.flash>0){cx.globalAlpha=S.flash;cx.fillStyle='#fff';cx.fillRect(-OX/SC-40,-OY/SC-40,VW/SC+80,VH/SC+80);cx.globalAlpha=1}
  if(S.paused){cx.fillStyle='rgba(5,3,15,.7)';cx.fillRect(-OX/SC,-OY/SC,VW/SC,VH/SC);cx.fillStyle='#fff';cx.font='400 40px "Dela Gothic One",sans-serif';cx.fillText('PAUSE',W/2,H/2)}}

// ---------- loop
let prev=performance.now();
function loop(now){const dt=Math.min(.05,(now-prev)/1000);prev=now;if(S&&!S.paused)update(dt);draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);

// ---------- input
function toCell(e){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left-OX)/SC,y=(e.clientY-r.top-OY)/SC;const c=Math.floor((x-BX)/CS),rw=Math.floor((y-BY)/CS);return c>=0&&c<COLS&&rw>=0&&rw<ROWS?[rw,c]:null}
cv.addEventListener('pointerdown',e=>{e.preventDefault();const p=toCell(e);if(p)tap(p[0],p[1])});
cv.addEventListener('pointermove',e=>{if(!S||e.pointerType!='mouse')return;const p=toCell(e);S.hover=p?idx(p[0],p[1]):-1});
cv.addEventListener('pointerleave',()=>{if(S)S.hover=-1});
function togglePause(){if(!S||!S.run)return;S.paused=!S.paused;$('pz').textContent=S.paused?TX.resume:TX.pause}
$('pz').onclick=togglePause;
$('snd').onclick=()=>{mute=!mute;$('snd').textContent=mute?TX.sndOff:TX.sndOn};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S&&S.run&&!S.paused)togglePause()});
document.addEventListener('keydown',e=>{if(e.key=='p'||e.key=='P')togglePause();else if(e.key=='m'||e.key=='M')$('snd').click();
  else if((e.key==' '||e.key=='Enter'||e.key=='r'||e.key=='R')&&(!S||!S.run)&&document.activeElement.tagName!='BUTTON'){e.preventDefault();(S?restart:start)()}});

// ---------- flow
function start(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}fit();reset();$('ovS').hidden=true;$('ovO').hidden=true;$('pz').textContent=TX.pause;banner('START!','#35e8ff')}
// ad break between games (AdSense H5 games ads). Without the ad library the game just restarts.
function restart(){const ok=window.adsbygoogle&&adsbygoogle.loaded===true&&typeof adBreak=='function';if(!ok||meta.plays%3){start();return}
  let done=false,shown=false;const go=()=>{if(done)return;done=true;start()};setTimeout(()=>{if(!shown)go()},2500);
  try{adBreak({type:'next',name:'restart',beforeAd(){shown=true;try{AC&&AC.suspend()}catch(e){}},afterAd(){try{AC&&AC.resume()}catch(e){}},adBreakDone:go})}catch(e){go()}}
$('go').onclick=start;$('re').onclick=restart;
let last=null;
function over(){S.run=0;sfx('over');banner(TX.timeUp,'#ff4fd8');const nb=S.score>best;if(nb){best=S.score}
  meta.plays++;meta.tiles+=S.cleared;try{localStorage.setItem('dopaBlastBest',best);localStorage.setItem('dopaBlastMeta',JSON.stringify(meta))}catch(e){}
  last={score:S.score,lv:S.lv};
  setTimeout(()=>{$('best').textContent=nb&&S.score>0?TX.newBest:TX.best+best.toLocaleString();
    $('stats').innerHTML=[[TX.score,S.score.toLocaleString()],[TX.lv,S.lv],[TX.tiles,S.cleared],[TX.maxCombo,S.maxCombo],[TX.maxChain,S.maxChain],[TX.bigMove,S.bigMove.toLocaleString()]].map(a=>`<div>${a[0]}<b>${a[1]}</b></div>`).join('');
    $('cpm').textContent='';$('cpt').hidden=true;$('ovO').hidden=false;$('re').focus()},900)}
$('cp').onclick=async()=>{if(!last)return;const s=TX.share(last.score.toLocaleString(),last.lv)+' '+location.href.split('#')[0];
  try{await navigator.clipboard.writeText(s);$('cpm').textContent=TX.copied}catch(e){$('cpm').textContent=TX.copyFail;$('cpt').value=s;$('cpt').hidden=false;$('cpt').select()}};
$('bestS').textContent=TX.startBest(best);
// demo board behind the start screen
reset();S.run=0;
})();
