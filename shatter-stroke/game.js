// Shatter Stroke — shared game script for /shatter-stroke/ (ja) and /shatter-stroke/en/ (en)
(()=>{
const JA=document.documentElement.lang=='ja';
const TX=JA?{
  pause:'一時停止',resume:'再開',sndOn:'音 ON',sndOff:'音 OFF',best:'ベスト ',newBest:'ベスト更新！',
  score:'スコア',lv:'レベル',orbs:'割った玉',longest:'最長一筆',bigStroke:'最大一撃',strokes:'ストローク数',
  levelUp:'LEVEL UP!',fever:'FEVER!!',timeUp:'TIME UP',mine:'ドカン！ −4秒',noInk:'インク切れ',
  copied:'コピーしました',copyFail:'下の文字を長押ししてコピーしてください',
  share:(s,n)=>`一筆パリンで ${s} 点（最長 ${n} 連）！ #ドパゲームズ`,
  startBest:b=>b?`ベスト ${b.toLocaleString()} 点`:''
}:{
  pause:'Pause',resume:'Resume',sndOn:'Sound ON',sndOff:'Sound OFF',best:'Best ',newBest:'New best!',
  score:'Score',lv:'Level',orbs:'Orbs shattered',longest:'Longest stroke',bigStroke:'Biggest stroke',strokes:'Strokes',
  levelUp:'LEVEL UP!',fever:'FEVER!!',timeUp:'TIME UP',mine:'BOOM! −4s',noInk:'Out of ink',
  copied:'Copied!',copyFail:'Press and hold the text below to copy it',
  share:(s,n)=>`I scored ${s} in Shatter Stroke (longest stroke: ${n})! #DopaGames`,
  startBest:b=>b?`Best: ${b.toLocaleString()}`:''
};
const $=id=>document.getElementById(id);
const cv=$('cv'),cx=cv.getContext('2d');
const W=480,H=780,FX=10,FY=128,FW=460,FH=640;
const COL=['#35e8ff','#ff4fd8','#9dff4f','#ffd23f','#a66bff'];
const R=Math.random,TAU=Math.PI*2,INK=950;
let VW=0,VH=0,SC=1,OX=0,OY=0,DPR=1;
function fit(){const r=cv.getBoundingClientRect();DPR=Math.min(2,devicePixelRatio||1);VW=r.width;VH=r.height;cv.width=VW*DPR;cv.height=VH*DPR;SC=Math.min(VW/W,VH/H);OX=(VW-W*SC)/2;OY=(VH-H*SC)/2}
new ResizeObserver(fit).observe(cv);

// ---------- glass orb sprites
function orbSprite(c,gold){const s=document.createElement('canvas');s.width=s.height=128;const g=s.getContext('2d');
  g.shadowColor=c;g.shadowBlur=20;const rg=g.createRadialGradient(50,44,6,64,64,46);
  rg.addColorStop(0,'rgba(255,255,255,.95)');rg.addColorStop(.25,c);rg.addColorStop(.85,c);rg.addColorStop(1,'rgba(0,0,0,.5)');
  g.fillStyle=rg;g.globalAlpha=gold?1:.88;g.beginPath();g.arc(64,64,46,0,TAU);g.fill();g.shadowBlur=0;g.globalAlpha=1;
  g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=3;g.beginPath();g.arc(64,64,44,0,TAU);g.stroke();
  g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.ellipse(48,42,14,8,-.6,0,TAU);g.fill();
  g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(82,84,6,0,TAU);g.fill();return s}
const SPR=COL.map(c=>orbSprite(c)),GOLD=orbSprite('#ffc400',1);

// ---------- audio
let AC=null,mute=false,lastT=0;
function tone(f,d,type='sine',v=.12,f2=0,delay=0){if(!AC||mute)return;const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02)}
function noise(d,v=.2,fq=900,hp){if(!AC||mute)return;const t=AC.currentTime,n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*d|0,AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(R()*2-1)*(1-i/a.length)**3;n.buffer=b;const f=AC.createBiquadFilter();f.type=hp?'highpass':'lowpass';f.frequency.value=fq;const g=AC.createGain();g.gain.value=v;n.connect(f).connect(g).connect(AC.destination);n.start(t)}
const PENTA=[0,2,4,7,9];const note=i=>{i=Math.max(0,Math.floor(i));return 330*2**((PENTA[i%5]+12*Math.floor(i/5))/12)};
function sfx(k,p=0){if(!AC||mute)return;
  if(k=='mark'){tone(note(4+Math.min(p,26)),.12,'sine',.07)}
  else if(k=='shatter'){const n=performance.now();if(n-lastT<14)return;lastT=n;noise(.12,.12,3500,1);tone(note(6+Math.min(p,28))*2,.14,'triangle',.06)}
  else if(k=='bomb'){noise(.45,.35,600);tone(150,.35,'sine',.3,40)}
  else if(k=='mine'){noise(.6,.45,400);tone(90,.5,'sawtooth',.2,30)}
  else if(k=='clock'){tone(1320,.08,'square',.05);tone(1760,.12,'square',.05,0,.08)}
  else if(k=='fin'){[0,4,7,12].forEach((s,i)=>tone(523*2**(s/12)*(1+Math.min(p,30)/60),.4,'triangle',.07,0,i*.05))}
  else if(k=='huge'){[0,4,7,11,14,19,24].forEach((s,i)=>tone(523*2**(s/12),.45,'sine',.08,0,i*.045));noise(.8,.15,6000,1)}
  else if(k=='lv'){[0,4,7,12].forEach((s,i)=>tone(523*2**(s/12),.35,'triangle',.08,0,i*.07))}
  else if(k=='fever'){tone(200,.8,'sawtooth',.06,1600);[0,4,7,12,16].forEach((s,i)=>tone(659*2**(s/12),.3,'square',.04,0,.3+i*.06))}
  else if(k=='low'){tone(880,.06,'square',.04)}
  else if(k=='over'){[7,4,0,-5].forEach((s,i)=>tone(440*2**(s/12),.3,'triangle',.08,0,i*.12))}}
const vib=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

// ---------- persistent
let best=0,meta={plays:0};
try{best=+localStorage.getItem('shatterBest')||0;const m=JSON.parse(localStorage.getItem('shatterMeta')||'null');if(m&&typeof m=='object')meta={plays:+m.plays||0}}catch(e){}

// ---------- state
let S=null;
function reset(){S={orbs:[],mines:[],score:0,disp:0,time:60,lv:1,broken:0,fever:0,feverT:0,
  draw:null,plays:[],pt:[],sh:[],tx:[],rings:[],shake:0,flash:0,red:0,ban:null,run:1,paused:0,t:0,slow:0,lowSec:99,
  longest:0,bigStroke:0,strokes:0};
  for(let i=0;i<target();i++)spawnOrb(true);for(let i=0;i<mineN();i++)spawnMine()}
const target=()=>72,mineN=()=>Math.min(9,1+S.lv);
function spawnOrb(init){for(let k=0;k<30;k++){const r=15+R()*13,x=FX+r+R()*(FW-2*r),y=FY+r+R()*(FH-2*r);
  if(S.orbs.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+r+2))continue;if(S.mines.some(m=>Math.hypot(m.x-x,m.y-y)<m.r+r+10))continue;
  const q=R(),t=q<.035?'bomb':q<.06?'gold':q<.085?'clock':'n';const a=R()*TAU,sp=6+R()*10;
  S.orbs.push({x,y,r,c:R()*5|0,t,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,m:0,sc:init?0:0,ph:R()*TAU,dead:0});return}}
function spawnMine(){for(let k=0;k<40;k++){const x=FX+30+R()*(FW-60),y=FY+30+R()*(FH-60);
  if(S.draw&&S.draw.path.some(p=>Math.hypot(p.x-x,p.y-y)<80))continue;
  if(S.orbs.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+20))continue;const a=R()*TAU,sp=22+S.lv*6;S.mines.push({x,y,r:15,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,rot:R()*TAU,sc:0});return}}

// ---------- fx helpers
function banner(s,c,big=1){S.ban={s,c,life:1.3,big}}
function txt(x,y,s,c,z=20){if(S.tx.length>50)S.tx.shift();S.tx.push({x,y,s,c,z,life:.9,vy:-70})}
function burst(x,y,c,n,sp,sz=1){for(let i=0;i<n;i++){if(S.pt.length>600)S.pt.shift();const a=R()*TAU,v=(.25+R())*sp;S.pt.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.3+R()*.45,c,r:(1.5+R()*2.5)*sz})}}
function shards(x,y,c,n,r){for(let i=0;i<n;i++){if(S.sh.length>500)S.sh.shift();const a=R()*TAU,v=120+R()*380;S.sh.push({x:x+Math.cos(a)*r*.4,y:y+Math.sin(a)*r*.4,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,rot:R()*TAU,vr:(R()-.5)*20,s:r*(.25+R()*.35),c,life:.6+R()*.5})}}
function ring(x,y,c,max,w=6){S.rings.push({x,y,c,r:4,max,life:.45,w})}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let t=l?((px-ax)*dx+(py-ay)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-ax-dx*t,py-ay-dy*t)}

// ---------- stroke
function begin(x,y){if(!S||!S.run||S.paused||S.draw)return;S.draw={path:[{x,y}],ink:0,seq:[],streak:0,mult:1,gold:0,x,y};touch(x,y,x,y)}
function extend(x,y){const d=S.draw;if(!d)return;const p=d.path[d.path.length-1];let L=Math.hypot(x-p.x,y-p.y);if(L<2)return;
  const fv=S.feverT>0;if(!fv&&d.ink+L>INK){const k=(INK-d.ink)/L;x=p.x+(x-p.x)*k;y=p.y+(y-p.y)*k;L=INK-d.ink}
  d.ink+=L;d.path.push({x,y});d.x=x;d.y=y;if(!touch(p.x,p.y,x,y))return;if(!fv&&d.ink>=INK-.5){txt(x,y-30,TX.noInk,'#b9aee6',16);release()}}
function touch(ax,ay,bx,by){const d=S.draw,fv=S.feverT>0;
  if(!fv)for(const m of S.mines){if(!m.dead&&m.sc>.6&&segDist(m.x,m.y,ax,ay,bx,by)<m.r+3){mineHit(m);return false}}
  for(const o of S.orbs){if(o.m||o.dead||o.sc<.6)continue;if(segDist(o.x,o.y,ax,ay,bx,by)<o.r+5){o.m=1;
    const prev=d.seq[d.seq.length-1];d.streak=prev&&prev.c==o.c&&o.t=='n'?d.streak+1:0;if(o.t=='gold')d.gold++;
    o.streak=d.streak;d.seq.push(o);sfx('mark',d.seq.length);o.pop=1;if(d.streak>=2)txt(o.x,o.y-o.r-6,'×'+(d.streak+1),COL[o.c],14+d.streak*1.5)}}
  if(fv)for(const m of S.mines){if(!m.dead&&m.sc>.6&&segDist(m.x,m.y,ax,ay,bx,by)<m.r+5&&!d.seq.includes(m)){m.dead=1;m.isMine=1;d.seq.push(m)}}
  return true}
function mineHit(m){const d=S.draw;S.draw=null;for(const o of d.seq){if(o.isMine)continue;o.m=0}
  sfx('mine');vib(120);S.shake=18;S.red=.5;S.time=Math.max(0,S.time-4);banner(TX.mine,'#ff4f6a');
  burst(m.x,m.y,'#ff4f6a',50,420,1.4);burst(m.x,m.y,'#ffd23f',30,300);ring(m.x,m.y,'#ff4f6a',160,10);
  S.mines.splice(S.mines.indexOf(m),1);setTimeout(()=>{if(S&&S.run)spawnMine()},1200)}
function release(){const d=S.draw;if(!d)return;S.draw=null;if(!d.seq.length)return;S.strokes++;
  S.plays.push({seq:d.seq,i:0,t:0,pts:0,gold:d.gold,x:d.x,y:d.y,n:d.seq.length});S.longest=Math.max(S.longest,d.seq.length)}
function shatter(pl,o,i){o.dead=1;const fv=S.feverT>0;
  if(o.isMine){S.mines.splice(S.mines.indexOf(o),1);burst(o.x,o.y,'#ff4f6a',30,380);shards(o.x,o.y,'#ff4f6a',10,o.r);ring(o.x,o.y,'#ff4f6a',120,8);sfx('bomb');S.shake=Math.max(S.shake,10);const p=500*S.lv;pl.pts+=p;setTimeout(()=>{if(S&&S.run)spawnMine()},1500);return}
  const c=o.t=='gold'?'#ffb800':COL[o.c];
  const p=Math.round(10*S.lv*(1+i*.25)*(1+(o.streak||0)*.5)*(fv?3:1));pl.pts+=p;S.broken++;
  shards(o.x,o.y,c,7,o.r);burst(o.x,o.y,c,8,200);burst(o.x,o.y,'#fff',3,260,.8);ring(o.x,o.y,c,o.r*2.2,4);
  sfx('shatter',i);S.shake=Math.max(S.shake,Math.min(9,2+i*.25));if(!fv)S.fever=Math.min(1,S.fever+.007);
  if(i%4==0)vib(8);
  if(o.t=='clock'){S.time=Math.min(99,S.time+3);txt(o.x,o.y,'+3s','#9dff4f',22);sfx('clock')}
  if(o.t=='bomb'){sfx('bomb');vib(40);S.shake=Math.max(S.shake,12);ring(o.x,o.y,'#fff',110,8);burst(o.x,o.y,'#ff8a3f',40,420,1.3);
    for(const u of S.orbs)if(!u.dead&&!u.m&&u.sc>.5&&Math.hypot(u.x-o.x,u.y-o.y)<105){u.m=1;u.streak=0;pl.seq.splice(pl.i+1+(R()*3|0),0,u)}}}
function finish(pl){const n=pl.seq.length;let tot=pl.pts*(pl.gold?2**pl.gold:1);const bonus=n>=5?Math.round(n*n*5*S.lv):0;tot+=bonus;S.score+=tot;S.bigStroke=Math.max(S.bigStroke,tot);
  txt(pl.x,pl.y-20,'+'+tot.toLocaleString(),n>=20?'#ffd23f':'#fff',Math.min(48,20+n*.9));if(pl.gold)txt(pl.x,pl.y+16,'GOLD ×'+2**pl.gold,'#ffb800',20);
  const gain=Math.max(0,n-4)*.18/(1+(S.lv-1)*.1);if(gain>.05&&S.feverT<=0){S.time=Math.min(99,S.time+gain);if(gain>=.7)txt(W/2+150,100,'+'+gain.toFixed(1)+'s','#9dff4f',18)}
  const L=n>=45?['DOPAMINE!!!','#ff4fd8']:n>=32?['INSANE!!','#ffd23f']:n>=22?['AMAZING!','#9dff4f']:n>=14?['GREAT!','#35e8ff']:null;
  if(L){banner(L[0],L[1],1+Math.min(.6,n/80));if(n>=22){sfx('huge');S.flash=.25;S.slow=.45;vib(70)}else sfx('fin',n)}else if(n>=5)sfx('fin',n);
  const nl=1+Math.floor(S.broken/90);if(nl>S.lv){S.lv=nl;if(S.feverT<=0)S.time=Math.min(99,S.time+4);sfx('lv');banner(TX.levelUp+' '+nl,'#9dff4f');while(S.mines.length<mineN())spawnMine()}
  if(S.fever>=1&&S.feverT<=0){S.feverT=8;S.fever=1;sfx('fever');banner(TX.fever,'#ff4fd8',1.5);S.flash=.4;vib(80)}}

// ---------- update
function update(rdt){let dt=rdt;if(S.slow>0){S.slow-=rdt;dt=rdt*.3}S.t+=dt;
  const fv=S.feverT>0;
  for(const o of S.orbs){o.sc=Math.min(1,o.sc+dt*3);if(o.pop)o.pop=Math.max(0,o.pop-dt*5);if(o.m||o.dead)continue;
    o.x+=o.vx*dt;o.y+=o.vy*dt;if(o.x<FX+o.r){o.x=FX+o.r;o.vx=Math.abs(o.vx)}if(o.x>FX+FW-o.r){o.x=FX+FW-o.r;o.vx=-Math.abs(o.vx)}if(o.y<FY+o.r){o.y=FY+o.r;o.vy=Math.abs(o.vy)}if(o.y>FY+FH-o.r){o.y=FY+FH-o.r;o.vy=-Math.abs(o.vy)}}
  // gentle separation
  const A=S.orbs;for(let i=0;i<A.length;i++){const a=A[i];if(a.dead)continue;for(let j=i+1;j<A.length;j++){const b=A[j];if(b.dead)continue;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),m=a.r+b.r+1;if(d<m&&d>0){const k=(m-d)/d*.5;if(!a.m){a.x-=dx*k*.5;a.y-=dy*k*.5}if(!b.m){b.x+=dx*k*.5;b.y+=dy*k*.5}}}}
  for(const m of S.mines){m.sc=Math.min(1,m.sc+dt*1.5);m.rot+=dt*2;if(m.dead)continue;m.x+=m.vx*dt;m.y+=m.vy*dt;if(m.x<FX+m.r||m.x>FX+FW-m.r)m.vx*=-1;if(m.y<FY+m.r||m.y>FY+FH-m.r)m.vy*=-1;m.x=Math.max(FX+m.r,Math.min(FX+FW-m.r,m.x));m.y=Math.max(FY+m.r,Math.min(FY+FH-m.r,m.y))}
  // mine collision with active stroke (mines drift into your line)
  if(S.draw&&!fv){const p=S.draw.path;for(const m of S.mines){if(m.dead||m.sc<.6)continue;for(let i=Math.max(1,p.length-400);i<p.length;i++){if(segDist(m.x,m.y,p[i-1].x,p[i-1].y,p[i].x,p[i].y)<m.r){mineHit(m);break}}if(!S.draw)break}}
  // playbacks
  for(const pl of S.plays){pl.t+=dt;let iv=Math.max(.016,.075*.92**pl.i);while(pl.t>=iv&&pl.i<pl.seq.length){pl.t-=iv;shatter(pl,pl.seq[pl.i],pl.i);pl.i++;iv=Math.max(.016,.075*.92**pl.i)}
    if(pl.i>=pl.seq.length){pl.done=1;finish(pl)}}
  S.plays=S.plays.filter(p=>!p.done);
  S.orbs=S.orbs.filter(o=>!o.dead);if(S.run){let k=0;while(S.orbs.length<target()&&k++<3)spawnOrb(false)}
  if(S.run){if(fv){S.feverT-=rdt;S.fever=Math.max(0,S.feverT/8);if(S.feverT<=0){S.feverT=0;S.fever=0}}else if(!S.slow||S.slow<=0)S.time-=rdt;
    if(S.time<10&&S.time>0){const s=Math.ceil(S.time);if(s<S.lowSec){S.lowSec=s;sfx('low')}}else S.lowSec=99;
    if(S.time<=0&&!S.plays.length){S.time=0;if(S.draw){release();return}over()}}
  for(const p of S.pt){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;p.life-=dt}S.pt=S.pt.filter(p=>p.life>0);
  for(const s of S.sh){s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=700*dt;s.rot+=s.vr*dt;s.life-=dt}S.sh=S.sh.filter(s=>s.life>0);
  for(const t of S.tx){t.y+=t.vy*dt;t.vy*=.92;t.life-=dt}S.tx=S.tx.filter(t=>t.life>0);
  for(const g of S.rings){g.life-=dt;g.r+=(g.max-g.r)*Math.min(1,dt*10)}S.rings=S.rings.filter(g=>g.life>0);
  S.disp+=(S.score-S.disp)*Math.min(1,dt*10);if(Math.abs(S.score-S.disp)<1)S.disp=S.score;
  S.shake=Math.max(0,S.shake-rdt*40);S.flash=Math.max(0,S.flash-rdt*1.6);S.red=Math.max(0,S.red-rdt*1.5);if(S.ban)S.ban.life-=rdt}

// ---------- draw
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
function drawMine(m){const k=m.sc,pul=1+.08*Math.sin(S.t*10);cx.save();cx.translate(m.x,m.y);cx.scale(k*pul,k*pul);cx.rotate(m.rot);
  cx.shadowColor='#ff2a4a';cx.shadowBlur=16;cx.fillStyle='#ff2a4a';cx.beginPath();for(let i=0;i<16;i++){const a=i/16*TAU,r=i%2?m.r*.7:m.r*1.25;cx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}cx.closePath();cx.fill();cx.shadowBlur=0;
  cx.fillStyle='#2a0610';cx.beginPath();cx.arc(0,0,m.r*.55,0,TAU);cx.fill();cx.fillStyle='#ff6a80';cx.beginPath();cx.arc(0,0,m.r*.25,0,TAU);cx.fill();cx.restore()}
function draw(){const d=DPR;cx.setTransform(d,0,0,d,0,0);
  const fv=S&&S.feverT>0;const bg=cx.createLinearGradient(0,0,0,VH);
  if(fv){const h=(S.t*120)%360;bg.addColorStop(0,`hsl(${h},70%,16%)`);bg.addColorStop(1,`hsl(${(h+80)%360},70%,9%)`)}else{bg.addColorStop(0,'#140a34');bg.addColorStop(1,'#05030f')}
  cx.fillStyle=bg;cx.fillRect(0,0,VW,VH);
  let sx=0,sy=0;if(S&&S.shake>0){sx=(R()-.5)*S.shake;sy=(R()-.5)*S.shake}
  cx.setTransform(d*SC,0,0,d*SC,d*(OX+sx*SC),d*(OY+sy*SC));
  if(!S)return;
  // HUD
  cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#fff';
  cx.font='400 44px "Dela Gothic One",sans-serif';cx.shadowColor='#35e8ff';cx.shadowBlur=18;cx.fillText(Math.round(S.disp).toLocaleString(),W/2,50);cx.shadowBlur=0;
  cx.font='800 14px "M PLUS 1p",sans-serif';cx.fillStyle='#b9aee6';cx.textAlign='left';cx.fillText('LV '+S.lv,FX+4,20);cx.textAlign='right';cx.fillText(TX.best+Math.max(best,S.score).toLocaleString(),FX+FW-4,20);
  const tf=Math.min(1,S.time/60),low=S.time<10&&!fv;cx.fillStyle='#1c1240';rr(FX,86,FW,15,7.5);cx.fill();
  cx.fillStyle=fv?`hsl(${(S.t*400)%360},100%,60%)`:low?(Math.sin(S.t*18)>0?'#ff4f6a':'#ff9a4f'):'#9dff4f';if(tf>0){rr(FX,86,Math.max(15,FW*tf),15,7.5);cx.fill()}
  cx.font='800 12px "M PLUS 1p",sans-serif';cx.fillStyle='#0b0620';cx.textAlign='left';cx.fillText(fv?'∞ FEVER '+S.feverT.toFixed(1)+'s':S.time.toFixed(1)+'s',FX+8,94);
  cx.fillStyle='#1c1240';rr(FX,107,FW,7,3.5);cx.fill();if(S.fever>0){const g=cx.createLinearGradient(FX,0,FX+FW,0);g.addColorStop(0,'#35e8ff');g.addColorStop(.5,'#ff4fd8');g.addColorStop(1,'#ffd23f');cx.fillStyle=g;rr(FX,107,Math.max(7,FW*S.fever),7,3.5);cx.fill()}
  // field
  cx.fillStyle='rgba(8,5,24,.6)';rr(FX,FY,FW,FH,16);cx.fill();cx.strokeStyle=fv?`hsl(${(S.t*300)%360},100%,60%)`:'#2c1f5c';cx.lineWidth=2;cx.stroke();
  // stroke
  const dr=S.draw;if(dr&&dr.path.length>1){cx.save();cx.lineCap='round';cx.lineJoin='round';cx.globalCompositeOperation='lighter';
    const h=(190+dr.seq.length*9)%360;cx.strokeStyle=`hsla(${h},100%,60%,.45)`;cx.lineWidth=16;cx.beginPath();dr.path.forEach((p,i)=>i?cx.lineTo(p.x,p.y):cx.moveTo(p.x,p.y));cx.stroke();
    cx.strokeStyle='#fff';cx.lineWidth=4;cx.stroke();cx.restore()}
  // orbs
  for(const o of S.orbs){const s=o.sc*(1+(o.pop||0)*.25)*(o.m?1+.07*Math.sin(S.t*20+o.ph):1),z=o.r*2*128/92*s;cx.drawImage(o.t=='gold'?GOLD:SPR[o.c],o.x-z/2,o.y-z/2,z,z);
    if(o.t=='bomb'){cx.fillStyle='#1a0a26';cx.beginPath();cx.arc(o.x,o.y,o.r*.5*s,0,TAU);cx.fill();cx.fillStyle=R()<.5?'#fff':'#ff8a3f';cx.beginPath();cx.arc(o.x+o.r*.35*s,o.y-o.r*.45*s,3+R()*2,0,TAU);cx.fill()}
    else if(o.t=='gold'){cx.save();cx.translate(o.x,o.y);cx.rotate(S.t*1.5);cx.fillStyle='#fff';cx.beginPath();for(let i=0;i<10;i++){const a=i/10*TAU-Math.PI/2,r=(i%2?.22:.52)*o.r*s;cx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}cx.closePath();cx.fill();cx.restore()}
    else if(o.t=='clock'){cx.strokeStyle='#fff';cx.lineWidth=2.5;cx.beginPath();cx.arc(o.x,o.y,o.r*.5*s,0,TAU);cx.moveTo(o.x,o.y);cx.lineTo(o.x,o.y-o.r*.38*s);cx.moveTo(o.x,o.y);cx.lineTo(o.x+o.r*.28*s,o.y);cx.stroke()}
    if(o.m){cx.strokeStyle='#fff';cx.lineWidth=3;cx.beginPath();cx.arc(o.x,o.y,o.r*s+3,0,TAU);cx.stroke()}}
  for(const m of S.mines)if(!m.dead)drawMine(m);
  // stroke counter at finger
  if(dr){const n=dr.seq.length,fvv=fv;cx.textAlign='center';if(n){cx.font=`400 ${22+Math.min(26,n)}px "Dela Gothic One",sans-serif`;cx.lineWidth=6;cx.strokeStyle='rgba(5,3,15,.85)';cx.strokeText(n+'',dr.x,dr.y-46);cx.fillStyle=`hsl(${(190+n*9)%360},100%,70%)`;cx.fillText(n+'',dr.x,dr.y-46)}
    if(!fvv){const k=1-dr.ink/INK;cx.strokeStyle='rgba(255,255,255,.18)';cx.lineWidth=5;cx.beginPath();cx.arc(dr.x,dr.y,24,0,TAU);cx.stroke();cx.strokeStyle=k<.25?'#ff4f6a':'#fff';cx.beginPath();cx.arc(dr.x,dr.y,24,-Math.PI/2,-Math.PI/2+TAU*k);cx.stroke()}}
  // fx
  cx.globalCompositeOperation='lighter';
  for(const g of S.rings){cx.globalAlpha=g.life/.45;cx.strokeStyle=g.c;cx.lineWidth=g.w*g.life/.45+1;cx.beginPath();cx.arc(g.x,g.y,g.r,0,TAU);cx.stroke()}
  for(const p of S.pt){cx.globalAlpha=Math.min(1,p.life*2.2);cx.fillStyle=p.c;cx.beginPath();cx.arc(p.x,p.y,p.r,0,TAU);cx.fill()}
  cx.globalCompositeOperation='source-over';
  for(const s of S.sh){cx.globalAlpha=Math.min(1,s.life*2);cx.save();cx.translate(s.x,s.y);cx.rotate(s.rot);cx.fillStyle=s.c;cx.beginPath();cx.moveTo(0,-s.s);cx.lineTo(s.s*.8,s.s*.6);cx.lineTo(-s.s*.6,s.s*.4);cx.closePath();cx.fill();cx.fillStyle='rgba(255,255,255,.5)';cx.beginPath();cx.moveTo(0,-s.s);cx.lineTo(s.s*.3,0);cx.lineTo(-s.s*.2,0);cx.fill();cx.restore()}
  cx.globalAlpha=1;cx.textAlign='center';
  for(const t of S.tx){const a=Math.min(1,t.life*2.5),pop=1+Math.max(0,t.life-.75)*2;cx.globalAlpha=a;cx.font=`400 ${t.z*pop}px "Dela Gothic One",sans-serif`;cx.lineWidth=5;cx.strokeStyle='rgba(5,3,15,.85)';cx.strokeText(t.s,t.x,t.y);cx.fillStyle=t.c;cx.fillText(t.s,t.x,t.y)}cx.globalAlpha=1;
  if(S.ban&&S.ban.life>0){const b=S.ban,a=Math.min(1,b.life*3),k=(1+Math.max(0,b.life-1.1)*3)*b.big;cx.globalAlpha=a;cx.font=`400 ${Math.round(40*k)}px "Dela Gothic One",sans-serif`;cx.lineWidth=8;cx.strokeStyle='rgba(5,3,15,.9)';cx.strokeText(b.s,W/2,FY+FH/2);cx.shadowColor=b.c;cx.shadowBlur=24;cx.fillStyle=b.c;cx.fillText(b.s,W/2,FY+FH/2);cx.shadowBlur=0;cx.globalAlpha=1}
  const fx=-OX/SC-40,fy=-OY/SC-40,fw=VW/SC+80,fh=VH/SC+80;
  if(S.flash>0){cx.globalAlpha=S.flash;cx.fillStyle='#fff';cx.fillRect(fx,fy,fw,fh);cx.globalAlpha=1}
  if(S.red>0){cx.globalAlpha=S.red*.6;cx.fillStyle='#ff1a3a';cx.fillRect(fx,fy,fw,fh);cx.globalAlpha=1}
  if(S.paused){cx.fillStyle='rgba(5,3,15,.7)';cx.fillRect(fx,fy,fw,fh);cx.fillStyle='#fff';cx.font='400 40px "Dela Gothic One",sans-serif';cx.fillText('PAUSE',W/2,H/2)}}

// ---------- loop
let prev=performance.now();
function loop(now){const dt=Math.max(0,Math.min(.05,(now-prev)/1000));prev=now;if(S&&!S.paused)update(dt);draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);

// ---------- input
function toW(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left-OX)/SC,(e.clientY-r.top-OY)/SC]}
cv.addEventListener('pointerdown',e=>{e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}const[x,y]=toW(e);begin(x,y)});
cv.addEventListener('pointermove',e=>{if(!S||!S.draw)return;const ev=e.getCoalescedEvents?e.getCoalescedEvents():[e];for(const q of(ev.length?ev:[e])){if(!S.draw)break;const[x,y]=toW(q);extend(x,y)}});
for(const k of['pointerup','pointercancel'])cv.addEventListener(k,()=>{if(S&&S.draw)release()});
function togglePause(){if(!S||!S.run)return;if(S.draw)release();S.paused=!S.paused;$('pz').textContent=S.paused?TX.resume:TX.pause}
$('pz').onclick=togglePause;
$('snd').onclick=()=>{mute=!mute;$('snd').textContent=mute?TX.sndOff:TX.sndOn};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S&&S.run&&!S.paused)togglePause()});
document.addEventListener('keydown',e=>{if(e.key=='p'||e.key=='P')togglePause();else if(e.key=='m'||e.key=='M')$('snd').click();
  else if((e.key==' '||e.key=='Enter'||e.key=='r'||e.key=='R')&&(!S||!S.run)&&document.activeElement.tagName!='BUTTON'){e.preventDefault();(started?restart:start)()}});

// ---------- flow
let started=false;
function start(){started=true;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}fit();reset();$('ovS').hidden=true;$('ovO').hidden=true;$('pz').textContent=TX.pause;banner('START!','#35e8ff')}
// ad break between games (AdSense H5 games ads). Without the ad library the game just restarts.
function restart(){const ok=window.adsbygoogle&&adsbygoogle.loaded===true&&typeof adBreak=='function';if(!ok||meta.plays%3){start();return}
  let done=false,shown=false;const go=()=>{if(done)return;done=true;start()};setTimeout(()=>{if(!shown)go()},2500);
  try{adBreak({type:'next',name:'restart',beforeAd(){shown=true;try{AC&&AC.suspend()}catch(e){}},afterAd(){try{AC&&AC.resume()}catch(e){}},adBreakDone:go})}catch(e){go()}}
$('go').onclick=start;$('re').onclick=restart;
let last=null;
function over(){S.run=0;sfx('over');banner(TX.timeUp,'#ff4fd8');const nb=S.score>best;if(nb)best=S.score;
  meta.plays++;try{localStorage.setItem('shatterBest',best);localStorage.setItem('shatterMeta',JSON.stringify(meta))}catch(e){}
  last={score:S.score,longest:S.longest};
  setTimeout(()=>{$('best').textContent=nb&&S.score>0?TX.newBest:TX.best+best.toLocaleString();
    $('stats').innerHTML=[[TX.score,S.score.toLocaleString()],[TX.lv,S.lv],[TX.orbs,S.broken],[TX.longest,S.longest],[TX.bigStroke,S.bigStroke.toLocaleString()],[TX.strokes,S.strokes]].map(a=>`<div>${a[0]}<b>${a[1]}</b></div>`).join('');
    $('cpm').textContent='';$('cpt').hidden=true;$('ovO').hidden=false;$('re').focus()},900)}
$('cp').onclick=async()=>{if(!last)return;const s=TX.share(last.score.toLocaleString(),last.longest)+' '+location.href.split('#')[0];
  try{await navigator.clipboard.writeText(s);$('cpm').textContent=TX.copied}catch(e){$('cpm').textContent=TX.copyFail;$('cpt').value=s;$('cpt').hidden=false;$('cpt').select()}};
$('bestS').textContent=TX.startBest(best);
// demo field behind the start screen
reset();S.run=0;
})();
