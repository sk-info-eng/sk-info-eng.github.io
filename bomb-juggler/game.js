// Bomb Juggler — shared game script for /bomb-juggler/ (ja) and /bomb-juggler/en/ (en)
(()=>{
const JA=document.documentElement.lang=='ja';
const TX=JA?{
  pause:'一時停止',resume:'再開',sndOn:'音 ON',sndOff:'音 OFF',best:'ベスト ',newBest:'ベスト更新！',
  score:'スコア',wave:'ウェーブ',popped:'打ち上げ',maxChain:'最大チェイン',maxJuggle:'最大リフト',bestBlast:'最大一発',
  clear:n=>`WAVE ${n} CLEAR!`,waveN:n=>`WAVE ${n}`,hit:'街に被害！',heart:'ライフ回復！',over:'GAME OVER',
  copied:'コピーしました',copyFail:'下の文字を長押ししてコピーしてください',
  share:(s,w)=>`ボムジャグラーで ${s} 点（ウェーブ${w}）！ #ドパゲームズ`,
  startBest:b=>b?`ベスト ${b.toLocaleString()} 点`:''
}:{
  pause:'Pause',resume:'Resume',sndOn:'Sound ON',sndOff:'Sound OFF',best:'Best ',newBest:'New best!',
  score:'Score',wave:'Wave',popped:'Sky blasts',maxChain:'Max chain',maxJuggle:'Max juggle',bestBlast:'Best blast',
  clear:n=>`WAVE ${n} CLEAR!`,waveN:n=>`WAVE ${n}`,hit:'City hit!',heart:'Life restored!',over:'GAME OVER',
  copied:'Copied!',copyFail:'Press and hold the text below to copy it',
  share:(s,w)=>`I scored ${s} in Bomb Juggler (wave ${w})! #DopaGames`,
  startBest:b=>b?`Best: ${b.toLocaleString()}`:''
};
const $=id=>document.getElementById(id);
const cv=$('cv'),cx=cv.getContext('2d');
const W=480,H=800,DL=560,GND=745,G=210,VMAX=250,KICK=470;
const R=Math.random,TAU=Math.PI*2;
let VW=0,VH=0,SC=1,OX=0,OY=0,DPR=1;
function fit(){const r=cv.getBoundingClientRect();DPR=Math.min(2,devicePixelRatio||1);VW=r.width;VH=r.height;cv.width=VW*DPR;cv.height=VH*DPR;SC=Math.min(VW/W,VH/H);OX=(VW-W*SC)/2;OY=(VH-H*SC)/2}
new ResizeObserver(fit).observe(cv);

// bomb types: n normal, b big, h heavy, s split, q quick, L life
const TY={n:{c:'#35e8ff',r:19,kick:1,boom:72,pts:100},b:{c:'#ffd23f',r:25,kick:.9,boom:118,pts:250},h:{c:'#9aa3c7',r:22,kick:.62,boom:80,pts:200},
  s:{c:'#ff4fd8',r:21,kick:1,boom:72,pts:150},q:{c:'#ff4f6a',r:17,kick:1.1,boom:66,pts:180},L:{c:'#ff7ab8',r:18,kick:1,boom:0,pts:0}};

// city skyline (static)
const CITY=[];{let x=-10;while(x<W+10){const w=26+R()*44,h=50+R()*120;const win=[];for(let yy=GND-h+10;yy<GND-12;yy+=14)for(let xx=x+6;xx<x+w-8;xx+=11)if(R()<.55)win.push([xx,yy,R()<.15?'#ff4fd8':R()<.3?'#35e8ff':'#ffd23f']);CITY.push({x,w,h,win,dmg:0});x+=w+2}}
const STARS=Array.from({length:70},()=>({x:R()*W,y:R()*DL,r:R()*1.4+.3,p:R()*TAU}));

// ---------- audio
let AC=null,mute=false;
function tone(f,d,type='sine',v=.12,f2=0,delay=0){if(!AC||mute)return;const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02)}
function noise(d,v=.2,fq=900,hp){if(!AC||mute)return;const t=AC.currentTime,n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*d|0,AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(R()*2-1)*(1-i/a.length)**2.5;n.buffer=b;const f=AC.createBiquadFilter();f.type=hp?'highpass':'lowpass';f.frequency.value=fq;const g=AC.createGain();g.gain.value=v;n.connect(f).connect(g).connect(AC.destination);n.start(t)}
const PENTA=[0,2,4,7,9];const note=i=>{i=Math.max(0,Math.floor(i));return 262*2**((PENTA[i%5]+12*Math.floor(i/5))/12)};
let lastBoom=0;
function sfx(k,p=0){if(!AC||mute)return;
  if(k=='kick'){tone(note(5+Math.min(p,18)),.13,'square',.06,note(7+Math.min(p,18)));tone(note(10+Math.min(p,18)),.1,'sine',.06)}
  else if(k=='boom'){const n=performance.now();if(n-lastBoom<35)return;lastBoom=n;noise(.5,.28,900);tone(130,.3,'sine',.22,45);tone(note(10+Math.min(p,20)),.35,'triangle',.07)}
  else if(k=='crack'){noise(.25,.12,5000,1)}
  else if(k=='city'){noise(.9,.5,350);tone(90,.7,'sawtooth',.18,30);tone(660,.15,'square',.05,0,.1);tone(520,.15,'square',.05,0,.28)}
  else if(k=='beep'){tone(1500,.05,'square',.035)}
  else if(k=='heart'){[0,4,7,12].forEach((s,i)=>tone(784*2**(s/12),.2,'sine',.08,0,i*.06))}
  else if(k=='clear'){[0,4,7,12,16,19].forEach((s,i)=>tone(523*2**(s/12),.3,'triangle',.08,0,i*.07))}
  else if(k=='split'){tone(700,.15,'sawtooth',.05,1400)}
  else if(k=='over'){[7,4,0,-5,-12].forEach((s,i)=>tone(392*2**(s/12),.4,'triangle',.09,0,i*.16))}}
const vib=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

// ---------- persistent
let best=0,meta={plays:0};
try{best=+localStorage.getItem('bombJugglerBest')||0;const m=JSON.parse(localStorage.getItem('bombJugglerMeta')||'null');if(m&&typeof m=='object')meta={plays:+m.plays||0}}catch(e){}

// ---------- state
let S=null;
function reset(){S={b:[],pt:[],tx:[],rings:[],q:[],score:0,disp:0,hp:3,wave:0,toSpawn:0,spawnT:0,gap:2,run:1,paused:0,t:0,
  shake:0,flash:0,red:0,slow:0,ban:null,popped:0,maxChain:0,maxJuggle:0,bestBlast:0,chainId:0,chains:{},dead:0};nextWave()}
function wcfg(n){return{count:4+n*2,iv:Math.max(.55,1.7-n*.11),fuse:Math.max(2.7,5-n*.15),pool:['n','n','n'].concat(n>=2?['b']:[],n>=3?['h']:[],n>=4?['s']:[],n>=5?['q']:[],n>=6?['b','h','s','q']:[])}}
function nextWave(){S.wave++;const c=wcfg(S.wave);S.toSpawn=c.count;S.spawnT=1.2;banner(TX.waveN(S.wave),'#35e8ff')}
function spawn(t,x,y,vx,vy,fuse){const c=wcfg(S.wave);t=t||c.pool[R()*c.pool.length|0];if(!t)t='n';const T=TY[t];
  const f=fuse||(t=='q'?c.fuse*.6:c.fuse)*(.9+R()*.25);
  S.b.push({t,x:x??30+R()*(W-60),y:y??-30,vx:vx??(R()-.5)*60,vy:vy??30+R()*30,r:T.r,fuse:f,mf:f,j:0,rot:R()*TAU,sq:0,beep:0})}

// ---------- fx helpers
function banner(s,c,big=1){S.ban={s,c,life:1.4,big}}
function txt(x,y,s,c,z=20){if(S.tx.length>40)S.tx.shift();S.tx.push({x,y,s,c,z,life:1,vy:-60})}
function burst(x,y,c,n,sp,o={}){for(let i=0;i<n;i++){if(S.pt.length>900)S.pt.shift();const a=R()*TAU,v=(o.even?.85+R()*.15:.2+R())*sp;S.pt.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:(o.life||.8)*(.6+R()*.6),ml:o.life||.8,c:Array.isArray(c)?c[R()*c.length|0]:c,r:(o.r||2.2)*(.6+R()*.8),g:o.g??120,drag:o.drag??.96,tr:o.tr})}}
function ring(x,y,c,max,w=6,life=.45){S.rings.push({x,y,c,r:4,max,life,ml:life,w})}

// ---------- actions
function tapAt(x,y){if(!S||!S.run||S.paused)return;let hit=null,bd=1e9;
  for(const b of S.b){const d=Math.hypot(b.x-x,b.y-y);if(d<b.r+24&&d<bd){bd=d;hit=b}}
  if(!hit)return;const T=TY[hit.t];
  if(hit.t=='L'){hit.gone=1;burst(hit.x,hit.y,['#ff7ab8','#fff'],40,300,{life:.7});if(S.hp<3){S.hp++;banner(TX.heart,'#ff7ab8')}else{S.score+=500*S.wave;txt(hit.x,hit.y,'+'+(500*S.wave),'#ff7ab8',22)}sfx('heart');vib(30);return}
  if(hit.t=='s'&&!hit.split){hit.split=1;sfx('split');burst(hit.x,hit.y,'#ff4fd8',18,260);
    for(const s of[-1,1])spawn('n',hit.x+s*12,hit.y,s*140+hit.vx*.3,-KICK*.85,hit.fuse);hit.gone=1;return}
  hit.j++;S.maxJuggle=Math.max(S.maxJuggle,hit.j);
  hit.vy=-KICK*T.kick*(1+Math.min(.15,hit.j*.02));hit.vx=Math.max(-220,Math.min(220,(hit.x-x)*7+hit.vx*.3));hit.sq=1;
  sfx('kick',hit.j);vib(10);burst(hit.x,hit.y+hit.r,['#fff',T.c],10,160,{life:.35,g:300});ring(hit.x,hit.y,T.c,hit.r+22,3,.25);
  if(hit.j>=3)txt(hit.x,hit.y-hit.r-10,'×'+hit.j,T.c,16+Math.min(14,hit.j))}
function explode(b,chain,cid){if(b.gone)return;b.gone=1;const T=TY[b.t];
  if(b.t=='L'){burst(b.x,b.y,'#ff7ab8',20,200);return}
  const low=b.y>DL;
  if(low){cityHit(b);return}
  S.popped++;const ch=S.chains[cid]||(S.chains[cid]={n:0,pts:0,x:b.x,y:b.y,t:0});ch.n++;ch.t=0;
  const hb=1+Math.max(0,(DL-b.y)/DL)*1.5;const pts=Math.round(T.pts*S.wave*Math.max(1,b.j)*ch.n*hb);S.score+=pts;ch.pts+=pts;
  S.bestBlast=Math.max(S.bestBlast,pts);S.maxChain=Math.max(S.maxChain,ch.n);
  const pal=b.t=='b'?['#ffd23f','#fff','#ff8a3f']:b.t=='q'?['#ff4f6a','#ffd23f','#fff']:b.t=='h'?['#c9d2ff','#fff','#35e8ff']:b.t=='s'?['#ff4fd8','#fff','#a66bff']:['#35e8ff','#9dff4f','#fff'];
  burst(b.x,b.y,pal,b.t=='b'?110:70,T.boom*3.3,{even:1,life:1,g:60,drag:.94,r:2.4,tr:1});burst(b.x,b.y,'#fff',14,140,{life:.25});
  ring(b.x,b.y,pal[0],T.boom,8);ring(b.x,b.y,'#fff',T.boom*.6,3,.25);
  S.shake=Math.max(S.shake,5+ch.n*1.5);S.flash=Math.max(S.flash,.06+Math.min(.2,ch.n*.03));sfx('boom',ch.n*2);setTimeout(()=>sfx('crack'),120);vib(ch.n>1?25:12);
  txt(b.x,b.y-10,'+'+pts.toLocaleString(),ch.n>=3?'#ffd23f':'#fff',Math.min(34,16+ch.n*3));
  if(ch.n>=2)txt(b.x,b.y+22,'CHAIN ×'+ch.n,pal[0],18+Math.min(16,ch.n*2));
  for(const o of S.b){if(o.gone||o===b)continue;const d=Math.hypot(o.x-b.x,o.y-b.y);
    if(d<T.boom+o.r){if(o.t=='L'){continue}S.q.push({t:.07,b:o,cid})}
    else if(d<T.boom*2.2){const k=1-d/(T.boom*2.2);o.vy=Math.min(o.vy,o.vy-260*k);o.vx+=(o.x-b.x)/d*120*k}}}
function cityHit(b){if(S.dead)return;S.hp--;S.shake=22;S.red=.6;sfx('city');vib(200);banner(TX.hit,'#ff4f6a');
  burst(b.x,Math.min(b.y,GND-10),['#ff8a3f','#ff4f6a','#ffd23f'],90,420,{life:1,g:260});ring(b.x,b.y,'#ff4f6a',180,12,.6);
  for(const c of CITY)if(Math.abs(c.x+c.w/2-b.x)<90){c.dmg=1;c.win=c.win.filter(()=>R()<.5)}
  if(S.hp<=0)gameOver()}
function finishChain(ch){if(ch.n>=4){const L=ch.n>=10?['DOPAMINE!!!','#ff4fd8']:ch.n>=7?['INSANE!!','#ffd23f']:ch.n>=5?['AMAZING!','#9dff4f']:['GREAT!','#35e8ff'];banner(L[0],L[1],1+Math.min(.5,ch.n/20));S.slow=Math.max(S.slow,.5);sfx('clear')}
  if(ch.n>=6&&S.hp<3){S.hp++;txt(ch.x,ch.y+50,'+1 ♥','#ff7ab8',26);sfx('heart')}}

// ---------- update
function update(rdt){let dt=rdt;if(S.slow>0){S.slow-=rdt;dt*=.35}S.t+=dt;
  if(S.run){
    if(S.toSpawn>0){S.spawnT-=dt;if(S.spawnT<=0){S.toSpawn--;const c=wcfg(S.wave);S.spawnT=c.iv*(.75+R()*.5);
      if(S.wave>=2&&R()<.05)spawn('L');else spawn();
      if(S.wave>=4&&R()<.18&&S.toSpawn>0){S.toSpawn--;spawn()}}}
    else if(S.toSpawn==0&&!S.b.some(b=>!b.gone&&b.t!='L')&&!S.q.length){S.gap-=dt;if(S.gap<=0){S.gap=2;const bonus=S.wave*300*S.hp;S.score+=bonus;banner(TX.clear(S.wave),'#9dff4f');txt(W/2,DL-60,'+'+bonus.toLocaleString(),'#9dff4f',26);sfx('clear');setTimeout(()=>{if(S&&S.run)nextWave()},1400);S.toSpawn=-1}}
  }
  for(const e of S.q)e.t-=dt;const due=S.q.filter(e=>e.t<=0);S.q=S.q.filter(e=>e.t>0);for(const e of due)explode(e.b,1,e.cid);
  for(const b of S.b){if(b.gone)continue;b.vy=Math.min(VMAX*(b.t=='h'?1.25:1),b.vy+G*(b.t=='h'?1.3:b.t=='L'?.45:1)*dt);b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=.995;b.rot+=b.vx*dt*.02;b.sq=Math.max(0,b.sq-dt*5);
    if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx)*.8}if(b.x>W-b.r){b.x=W-b.r;b.vx=-Math.abs(b.vx)*.8}if(b.y<b.r+4&&b.vy<0){b.y=b.r+4;b.vy=Math.abs(b.vy)*.3}
    if(b.t=='L'){if(b.y>GND+30)b.gone=1;continue}
    if(S.run){b.fuse-=dt;if(b.fuse<1.2){const s=Math.ceil(b.fuse*5);if(s!=b.beep){b.beep=s;if(b.y<GND)sfx('beep')}}
      if(b.fuse<=0){explode(b,0,++S.chainId)}
      else if(b.y+b.r>=GND){b.y=GND-b.r;explode(b,0,++S.chainId)}}
    if(!b.gone&&b.fuse>0&&R()<.5)S.pt.push({x:b.x+Math.cos(b.rot-1.2)*b.r,y:b.y+Math.sin(b.rot-1.2)*b.r,vx:(R()-.5)*40,vy:-20-R()*30,life:.25,ml:.25,c:R()<.5?'#ffd23f':'#fff',r:1.5,g:0,drag:.95})}
  S.b=S.b.filter(b=>!b.gone);
  for(const k in S.chains){const ch=S.chains[k];ch.t+=dt;if(ch.t>.25&&!S.q.some(e=>e.cid==k)){finishChain(ch);delete S.chains[k]}}
  for(const p of S.pt){p.vx*=p.drag;p.vy=p.vy*p.drag+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}S.pt=S.pt.filter(p=>p.life>0);
  for(const t of S.tx){t.y+=t.vy*dt;t.vy*=.93;t.life-=dt}S.tx=S.tx.filter(t=>t.life>0);
  for(const g of S.rings){g.life-=dt;g.r+=(g.max-g.r)*Math.min(1,dt*12)}S.rings=S.rings.filter(g=>g.life>0);
  S.disp+=(S.score-S.disp)*Math.min(1,dt*10);if(Math.abs(S.score-S.disp)<1)S.disp=S.score;
  S.shake=Math.max(0,S.shake-rdt*40);S.flash=Math.max(0,S.flash-rdt*1.8);S.red=Math.max(0,S.red-rdt*1.2);if(S.ban)S.ban.life-=rdt}

// ---------- draw
function heart(x,y,s,c){cx.fillStyle=c;cx.beginPath();cx.moveTo(x,y+s*.35);cx.bezierCurveTo(x-s,y-s*.35,x-s*.45,y-s,x,y-s*.45);cx.bezierCurveTo(x+s*.45,y-s,x+s,y-s*.35,x,y+s*.35);cx.fill()}
function drawBomb(b){const T=TY[b.t],k=b.fuse/b.mf,warn=b.fuse<1.2;cx.save();cx.translate(b.x,b.y);
  const sx=1+b.sq*.25,sy=1-b.sq*.2;cx.scale(sx,sy);
  if(b.t=='L'){cx.shadowColor='#ff7ab8';cx.shadowBlur=18;heart(0,4,b.r*1.2,'#ff7ab8');cx.shadowBlur=0;cx.strokeStyle='rgba(255,255,255,.5)';cx.beginPath();cx.moveTo(0,b.r*.6);cx.lineTo(0,b.r*2.2);cx.stroke();cx.restore();return}
  const blink=warn&&Math.sin(S.t*40)>0;
  cx.shadowColor=blink?'#ff4f6a':T.c;cx.shadowBlur=blink?26:14;
  const g=cx.createRadialGradient(-b.r*.35,-b.r*.4,2,0,0,b.r);g.addColorStop(0,blink?'#ff8a9a':'#4a4f6e');g.addColorStop(1,b.t=='h'?'#2a2e40':'#10101e');cx.fillStyle=g;cx.beginPath();cx.arc(0,0,b.r,0,TAU);cx.fill();cx.shadowBlur=0;
  cx.strokeStyle=T.c;cx.lineWidth=3;cx.beginPath();cx.arc(0,0,b.r-1.5,0,TAU);cx.stroke();
  if(b.t=='h'){cx.strokeStyle='rgba(255,255,255,.35)';cx.lineWidth=2;for(const a of[-.5,.5]){cx.beginPath();cx.arc(0,0,b.r*.7,a+1,a+2.1);cx.stroke()}}
  if(b.t=='s'){cx.strokeStyle='#ff4fd8';cx.lineWidth=2;cx.beginPath();cx.moveTo(0,-b.r);cx.lineTo(0,b.r);cx.stroke()}
  // fuse ring
  const fc=k>.5?'#9dff4f':k>.25?'#ffd23f':'#ff4f6a';cx.strokeStyle='rgba(255,255,255,.12)';cx.lineWidth=4;cx.beginPath();cx.arc(0,0,b.r+7,0,TAU);cx.stroke();
  cx.strokeStyle=fc;cx.beginPath();cx.arc(0,0,b.r+7,-Math.PI/2,-Math.PI/2+TAU*k);cx.stroke();
  cx.fillStyle='rgba(255,255,255,.75)';cx.beginPath();cx.ellipse(-b.r*.38,-b.r*.42,b.r*.22,b.r*.12,-.6,0,TAU);cx.fill();
  if(b.j>0){cx.fillStyle='#fff';cx.font=`400 ${Math.round(b.r*.85)}px "Dela Gothic One",sans-serif`;cx.textAlign='center';cx.textBaseline='middle';cx.fillText(b.j,0,2)}
  cx.restore()}
function draw(){const d=DPR;cx.setTransform(d,0,0,d,0,0);
  const bg=cx.createLinearGradient(0,0,0,VH);bg.addColorStop(0,'#0a0626');bg.addColorStop(.7,'#1d0c3e');bg.addColorStop(1,'#2a0f3a');cx.fillStyle=bg;cx.fillRect(0,0,VW,VH);
  let sx=0,sy=0;if(S&&S.shake>0){sx=(R()-.5)*S.shake;sy=(R()-.5)*S.shake}
  cx.setTransform(d*SC,0,0,d*SC,d*(OX+sx*SC),d*(OY+sy*SC));
  const t=S?S.t:0;
  for(const s of STARS){cx.globalAlpha=.4+.4*Math.sin(t*2+s.p);cx.fillStyle='#fff';cx.fillRect(s.x,s.y,s.r,s.r)}cx.globalAlpha=1;
  // danger line
  cx.strokeStyle='rgba(255,79,106,.55)';cx.lineWidth=2;cx.setLineDash([10,8]);cx.lineDashOffset=-t*20;cx.beginPath();cx.moveTo(0,DL);cx.lineTo(W,DL);cx.stroke();cx.setLineDash([]);
  const dg=cx.createLinearGradient(0,DL,0,GND);dg.addColorStop(0,'rgba(255,79,106,.10)');dg.addColorStop(1,'rgba(255,79,106,0)');cx.fillStyle=dg;cx.fillRect(0,DL,W,GND-DL);
  // city
  for(const c of CITY){cx.fillStyle=c.dmg?'#1a0c1c':'#120a28';cx.fillRect(c.x,GND-c.h,c.w,c.h+60);cx.fillStyle='#2c1f5c';cx.fillRect(c.x,GND-c.h,c.w,2);
    for(const w of c.win){cx.fillStyle=w[2];cx.globalAlpha=.55+.3*Math.sin(t*1.5+w[0]);cx.fillRect(w[0],w[1],5,6)}cx.globalAlpha=1}
  cx.fillStyle='#07040f';cx.fillRect(-40,GND,W+80,H-GND+60);
  if(!S)return;
  // bombs
  for(const b of S.b)if(!b.gone)drawBomb(b);
  // fx
  cx.globalCompositeOperation='lighter';
  for(const g of S.rings){cx.globalAlpha=g.life/g.ml;cx.strokeStyle=g.c;cx.lineWidth=g.w*g.life/g.ml+1;cx.beginPath();cx.arc(g.x,g.y,g.r,0,TAU);cx.stroke()}
  for(const p of S.pt){const a=Math.min(1,p.life/p.ml*1.6);cx.globalAlpha=a;cx.fillStyle=p.c;
    if(p.tr){cx.strokeStyle=p.c;cx.lineWidth=p.r;cx.beginPath();cx.moveTo(p.x,p.y);cx.lineTo(p.x-p.vx*.05,p.y-p.vy*.05);cx.stroke()}else{cx.beginPath();cx.arc(p.x,p.y,p.r,0,TAU);cx.fill()}}
  cx.globalAlpha=1;cx.globalCompositeOperation='source-over';
  cx.textAlign='center';cx.textBaseline='middle';
  for(const q of S.tx){const a=Math.min(1,q.life*2.5),pop=1+Math.max(0,q.life-.85)*2.5;cx.globalAlpha=a;cx.font=`400 ${q.z*pop}px "Dela Gothic One",sans-serif`;cx.lineWidth=5;cx.strokeStyle='rgba(5,3,15,.85)';cx.strokeText(q.s,q.x,q.y);cx.fillStyle=q.c;cx.fillText(q.s,q.x,q.y)}cx.globalAlpha=1;
  // HUD
  cx.font='400 40px "Dela Gothic One",sans-serif';cx.fillStyle='#fff';cx.shadowColor='#ff4fd8';cx.shadowBlur=16;cx.fillText(Math.round(S.disp).toLocaleString(),W/2,44);cx.shadowBlur=0;
  cx.font='800 14px "M PLUS 1p",sans-serif';cx.fillStyle='#b9aee6';cx.textAlign='left';cx.fillText(TX.wave+' '+S.wave,14,20);cx.textAlign='right';cx.fillText(TX.best+Math.max(best,S.score).toLocaleString(),W-14,20);
  for(let i=0;i<3;i++)heart(W-26-i*30,52,13,i<S.hp?'#ff4f6a':'rgba(255,255,255,.15)');
  if(S.ban&&S.ban.life>0){const b=S.ban,a=Math.min(1,b.life*3),k=(1+Math.max(0,b.life-1.2)*3)*b.big;cx.globalAlpha=a;cx.textAlign='center';cx.font=`400 ${Math.round(38*k)}px "Dela Gothic One",sans-serif`;cx.lineWidth=8;cx.strokeStyle='rgba(5,3,15,.9)';cx.strokeText(b.s,W/2,H*.36);cx.shadowColor=b.c;cx.shadowBlur=24;cx.fillStyle=b.c;cx.fillText(b.s,W/2,H*.36);cx.shadowBlur=0;cx.globalAlpha=1}
  const fx=-OX/SC-40,fy=-OY/SC-40,fw=VW/SC+80,fh=VH/SC+80;
  if(S.flash>0){cx.globalAlpha=S.flash;cx.fillStyle='#fff';cx.fillRect(fx,fy,fw,fh);cx.globalAlpha=1}
  if(S.red>0){cx.globalAlpha=S.red*.55;cx.fillStyle='#ff1a3a';cx.fillRect(fx,fy,fw,fh);cx.globalAlpha=1}
  if(S.paused){cx.fillStyle='rgba(5,3,15,.7)';cx.fillRect(fx,fy,fw,fh);cx.fillStyle='#fff';cx.textAlign='center';cx.font='400 40px "Dela Gothic One",sans-serif';cx.fillText('PAUSE',W/2,H/2)}}

// ---------- loop
let prev=performance.now();
function loop(now){const dt=Math.max(0,Math.min(.05,(now-prev)/1000));prev=now;if(S&&!S.paused)update(dt);draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);

// ---------- input
function toW(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left-OX)/SC,(e.clientY-r.top-OY)/SC]}
cv.addEventListener('pointerdown',e=>{e.preventDefault();const[x,y]=toW(e);tapAt(x,y)});
function togglePause(){if(!S||!S.run)return;S.paused=!S.paused;$('pz').textContent=S.paused?TX.resume:TX.pause}
$('pz').onclick=togglePause;
$('snd').onclick=()=>{mute=!mute;$('snd').textContent=mute?TX.sndOff:TX.sndOn};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S&&S.run&&!S.paused)togglePause()});
document.addEventListener('keydown',e=>{if(e.key=='p'||e.key=='P')togglePause();else if(e.key=='m'||e.key=='M')$('snd').click();
  else if((e.key==' '||e.key=='Enter'||e.key=='r'||e.key=='R')&&(!S||!S.run)&&document.activeElement.tagName!='BUTTON'){e.preventDefault();(started?restart:start)()}});

// ---------- flow
let started=false;
function start(){started=true;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}fit();for(const c of CITY)c.dmg=0;reset();$('ovS').hidden=true;$('ovO').hidden=true;$('pz').textContent=TX.pause}
// ad break between games (AdSense H5 games ads). Without the ad library the game just restarts.
function restart(){const ok=window.adsbygoogle&&adsbygoogle.loaded===true&&typeof adBreak=='function';if(!ok||meta.plays%3){start();return}
  let done=false,shown=false;const go=()=>{if(done)return;done=true;start()};setTimeout(()=>{if(!shown)go()},2500);
  try{adBreak({type:'next',name:'restart',beforeAd(){shown=true;try{AC&&AC.suspend()}catch(e){}},afterAd(){try{AC&&AC.resume()}catch(e){}},adBreakDone:go})}catch(e){go()}}
$('go').onclick=start;$('re').onclick=restart;
let last=null;
function gameOver(){S.dead=1;S.run=0;S.slow=1.2;sfx('over');banner(TX.over,'#ff4f6a',1.3);
  for(const b of S.b)if(!b.gone){burst(b.x,b.y,['#ff8a3f','#ff4f6a'],30,300);b.gone=1}
  const nb=S.score>best;if(nb)best=S.score;meta.plays++;try{localStorage.setItem('bombJugglerBest',best);localStorage.setItem('bombJugglerMeta',JSON.stringify(meta))}catch(e){}
  last={score:S.score,wave:S.wave};
  setTimeout(()=>{$('best').textContent=nb&&S.score>0?TX.newBest:TX.best+best.toLocaleString();
    $('stats').innerHTML=[[TX.score,S.score.toLocaleString()],[TX.wave,S.wave],[TX.popped,S.popped],[TX.maxChain,S.maxChain],[TX.maxJuggle,S.maxJuggle],[TX.bestBlast,S.bestBlast.toLocaleString()]].map(a=>`<div>${a[0]}<b>${a[1]}</b></div>`).join('');
    $('cpm').textContent='';$('cpt').hidden=true;$('ovO').hidden=false;$('re').focus()},1400)}
$('cp').onclick=async()=>{if(!last)return;const s=TX.share(last.score.toLocaleString(),last.wave)+' '+location.href.split('#')[0];
  try{await navigator.clipboard.writeText(s);$('cpm').textContent=TX.copied}catch(e){$('cpm').textContent=TX.copyFail;$('cpt').value=s;$('cpt').hidden=false;$('cpt').select()}};
$('bestS').textContent=TX.startBest(best);
if(/[?&]debug\b/.test(location.search))window.__bj=()=>S;
})();
