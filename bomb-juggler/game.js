// Bomb Juggler — shared game script for /bomb-juggler/ (ja) and /bomb-juggler/en/ (en)
(()=>{
'use strict';
const JA=document.documentElement.lang=='ja';
const $=id=>document.getElementById(id);
const cv=$('cv'),cx0=cv.getContext('2d');let cx=cx0;
const W=480,H=800,DL=560,GND=745,VMAX=250,KICK=470;
const R=Math.random,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let VW=0,VH=0,SC=1,OX=0,OY=0,DPR=1;const PERF={cap:2,n:0,sum:0};
function fit(){const r=cv.getBoundingClientRect();DPR=Math.min(PERF.cap,devicePixelRatio||1);VW=r.width;VH=r.height;cv.width=VW*DPR;cv.height=VH*DPR;SC=Math.min(VW/W,VH/H);OX=(VW-W*SC)/2;OY=(VH-H*SC)/2}
const ro=new ResizeObserver(fit);ro.observe(cv);

// ================= text =================
const TX=JA?{
  pause:'一時停止',resume:'再開',sndOn:'音 ON',sndOff:'音 OFF',best:'ベスト ',newBest:'ベスト更新！',
  score:'スコア',reached:'到達',popped:'空で爆発',maxChain:'最大チェイン',bosses:'ボス撃破',coinsGot:'獲得コイン',
  clear:'WAVE CLEAR!',hit:'被害！',shield:'バリアが守った！',heart:'ライフ回復！',over:'GAME OVER',
  boss:'BOSS',bossDown:'BOSS 撃破！',worldClear:n=>`ワールド${n} クリア！`,loop:n=>`${n}周目 — 爆弾が強くなった`,
  pick:'パークを1つ選ぼう',reroll:n=>`引き直す（残り${n}）`,lv:'Lv',max:'MAX',coins:'コイン',
  coinsLine:(c,e)=>`+${e} コイン（所持 ${c}）`,startLine:(b,c,w)=>[b?`ベスト ${b.toLocaleString()} 点`:'',w?`最高到達 ${w}`:'',`コイン ${c}`].filter(Boolean).join(' ・ '),
  copied:'コピーしました',copyFail:'下の文字を長押ししてコピーしてください',
  share:(s,w)=>`ボムジャグラーで ${s} 点（${w} まで到達）！ #ドパゲームズ`,
  worlds:['ネオンの街','夕焼けの港','雪の山里','軌道ステーション'],
  events:{meteor:'流星群！小さな爆弾が大量に降ってくる',gold:'ゴールドラッシュ！金の爆弾でコイン大量',wind:'強風注意！爆弾が流される',fog:'濃霧！爆弾が見えにくい'},
  bossNames:['ギガUFO','爆撃飛行船','メカ怪鳥','宇宙戦艦ドレッド'],
  hintFirst:'落ちてくる爆弾をタップ！',coinWord:'コイン'
}:{
  pause:'Pause',resume:'Resume',sndOn:'Sound ON',sndOff:'Sound OFF',best:'Best ',newBest:'New best!',
  score:'Score',reached:'Reached',popped:'Sky blasts',maxChain:'Max chain',bosses:'Bosses beaten',coinsGot:'Coins earned',
  clear:'WAVE CLEAR!',hit:'Hit!',shield:'Shield held!',heart:'Life restored!',over:'GAME OVER',
  boss:'BOSS',bossDown:'BOSS DOWN!',worldClear:n=>`WORLD ${n} CLEAR!`,loop:n=>`Loop ${n}: bombs got tougher`,
  pick:'Pick one perk',reroll:n=>`Reroll (${n} left)`,lv:'Lv',max:'MAX',coins:'Coins',
  coinsLine:(c,e)=>`+${e} coins (you have ${c})`,startLine:(b,c,w)=>[b?`Best: ${b.toLocaleString()}`:'',w?`Furthest: ${w}`:'',`Coins: ${c}`].filter(Boolean).join(' · '),
  copied:'Copied!',copyFail:'Press and hold the text below to copy it',
  share:(s,w)=>`I scored ${s} in Bomb Juggler (reached ${w})! #DopaGames`,
  worlds:['Neon City','Sunset Harbor','Snowy Village','Orbit Station'],
  events:{meteor:'Meteor shower! Tons of tiny bombs',gold:'Gold rush! Gold bombs drop coins',wind:'Strong wind! Bombs drift sideways',fog:'Thick fog! Bombs are hard to see'},
  bossNames:['Giga UFO','Bomber Blimp','Mecha Bird','Dread Warship'],
  hintFirst:'Tap the falling bombs!',coinWord:'coins'
};

// ================= perks (in-run) & upgrades (permanent) =================
const PERKS=[
  {id:'blast',max:5,ja:['爆風拡大','爆発の範囲 +18%'],en:['Bigger blast','Explosion radius +18%']},
  {id:'kick',max:4,ja:['パワーキック','打ち上げの強さ +10%'],en:['Power kick','Kick strength +10%']},
  {id:'fuse',max:4,ja:['長い導火線','導火線 +12%'],en:['Long fuse','Fuses last 12% longer']},
  {id:'shield',max:9,ja:['バリア','街への被害を1回防ぐ'],en:['Shield','Blocks one hit to the city']},
  {id:'heal',max:9,ja:['応急修理','ライフ +1'],en:['Repair','Restore 1 life']},
  {id:'maxhp',max:2,ja:['城壁強化','最大ライフ +1、ライフ +1'],en:['Fortify','Max life +1 and heal 1']},
  {id:'chain',max:5,ja:['連鎖マスター','連鎖の得点 +30%'],en:['Chain master','Chain points +30%']},
  {id:'float',max:3,ja:['ふわふわ','爆弾の落下が 10% 遅くなる'],en:['Feather fall','Bombs fall 10% slower']},
  {id:'turret',max:4,ja:['迎撃タレット','線を越えた爆弾を自動で打ち上げる（レベルで連射が速く）'],en:['Auto turret','Kicks bombs that cross the line (faster with levels)']},
  {id:'shock',max:3,ja:['余震','爆風で周りの爆弾を高く押し上げる +50%'],en:['Aftershock','Blasts push nearby bombs 50% higher']},
  {id:'splash',max:3,ja:['ワイドタップ','タップした近くの爆弾も一緒に打ち上げる'],en:['Wide tap','Kicks nearby bombs too']},
  {id:'greed',max:5,ja:['黄金の指','コイン +25%'],en:['Golden touch','Coins +25%']},
  {id:'medic',max:2,ja:['連鎖ヒール','ライフ回復に必要な連鎖 −1'],en:['Chain heal','Heal with 1 fewer chain']},
];
const UPG=[
  {id:'hp',max:2,cost:[150,600],ja:['最大ライフ','最初から最大ライフ +1'],en:['Max life','Start with +1 max life']},
  {id:'sh',max:3,cost:[80,250,700],ja:['初期バリア','最初からバリアを1つ持つ'],en:['Starting shield','Start with +1 shield']},
  {id:'kk',max:5,cost:[60,140,300,600,1100],ja:['キック力','打ち上げの強さ +5%'],en:['Kick power','Kick strength +5%']},
  {id:'bl',max:5,cost:[60,140,300,600,1100],ja:['火薬','爆発の範囲 +6%'],en:['Gunpowder','Explosion radius +6%']},
  {id:'cn',max:5,cost:[100,250,500,900,1500],ja:['集金','コイン +20%'],en:['Collector','Coins +20%']},
  {id:'rr',max:3,cost:[120,400,1000],ja:['引き直し','パーク選択の引き直し +1回'],en:['Reroll','+1 perk reroll per run']},
  {id:'tu',max:1,cost:[900],ja:['初期タレット','迎撃タレット Lv1 から開始'],en:['Starter turret','Start with Auto turret Lv1']},
  {id:'ch',max:1,cost:[1200],ja:['4択パーク','パークの選択肢が4つになる'],en:['Perk choices','See 4 perks instead of 3']},
];
const pt=o=>JA?o.ja:o.en;

// ================= bomb types =================
const TY={
  n:{c:'#35e8ff',r:19,kick:1,boom:72,pts:100},
  b:{c:'#ffd23f',r:25,kick:.9,boom:118,pts:250},
  h:{c:'#9aa3c7',r:22,kick:.62,boom:80,pts:200,grav:1.3},
  s:{c:'#ff4fd8',r:21,kick:1,boom:72,pts:150},
  q:{c:'#ff4f6a',r:17,kick:1.1,boom:66,pts:180},
  p:{c:'#9dff4f',r:19,kick:1,boom:72,pts:160},
  a:{c:'#c0c8e0',r:22,kick:.75,boom:80,pts:220},
  m:{c:'#a66bff',r:21,kick:1,boom:76,pts:220},
  g:{c:'#e0e8ff',r:19,kick:1,boom:72,pts:200},
  i:{c:'#7fd8ff',r:20,kick:1,boom:90,pts:200},
  c:{c:'#ffb800',r:18,kick:1.05,boom:70,pts:120},
  t:{c:'#ff8a3f',r:15,kick:1.15,boom:58,pts:90,grav:1.2},
  L:{c:'#ff7ab8',r:18,kick:1,boom:0,pts:0,grav:.45},
};
const POOL=[ // per world: types in play
  ['n','n','n','n','b','q'],
  ['n','n','n','b','h','s','p','a'],
  ['n','n','b','h','s','q','p','a','m','g'],
  ['n','n','b','h','s','q','p','a','m','g','i'],
];

// ================= audio =================
let AC=null,mute=false;
function tone(f,d,type='sine',v=.12,f2=0,delay=0){if(!AC||mute)return;const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02)}
let NB=null;
function noise(d,v=.2,fq=900,hp,delay=0){if(!AC||mute)return;if(!NB){NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const a=NB.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=R()*2-1}
  const t=AC.currentTime+delay,n=AC.createBufferSource();n.buffer=NB;const f=AC.createBiquadFilter();f.type=hp?'highpass':'lowpass';f.frequency.value=fq;const g=AC.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);n.connect(f).connect(g).connect(AC.destination);n.start(t,R()*1.4,d+.05)}
const PENTA=[0,2,4,7,9];const note=i=>{i=Math.max(0,Math.floor(i));return 262*2**((PENTA[i%5]+12*Math.floor(i/5))/12)};
let lastBoom=0,lastKick=0;
function sfx(k,p=0){if(!AC||mute)return;
  if(k=='kick'){const n=performance.now();if(n-lastKick<25)return;lastKick=n;tone(note(5+Math.min(p,18)),.13,'square',.05,note(7+Math.min(p,18)));tone(note(10+Math.min(p,18)),.1,'sine',.06)}
  else if(k=='boom'){const n=performance.now();if(n-lastBoom<35)return;lastBoom=n;noise(.5,.26,900);tone(130,.3,'sine',.2,45);tone(note(10+Math.min(p,22)),.35,'triangle',.07)}
  else if(k=='crack')noise(.25,.1,5000,1,.12);
  else if(k=='city'){noise(.9,.5,350);tone(90,.7,'sawtooth',.18,30);tone(660,.15,'square',.05,0,.1);tone(520,.15,'square',.05,0,.28)}
  else if(k=='shield'){tone(400,.4,'sine',.12,1200);noise(.3,.1,3000,1)}
  else if(k=='beep')tone(1500,.05,'square',.03);
  else if(k=='heart')[0,4,7,12].forEach((s,i)=>tone(784*2**(s/12),.2,'sine',.08,0,i*.06));
  else if(k=='clear')[0,4,7,12,16,19].forEach((s,i)=>tone(523*2**(s/12),.3,'triangle',.08,0,i*.07));
  else if(k=='split')tone(700,.15,'sawtooth',.05,1400);
  else if(k=='clank'){tone(900,.08,'square',.06,400);noise(.08,.1,4000,1)}
  else if(k=='coin'){tone(1320,.06,'square',.04);tone(1980,.12,'square',.04,0,.05)}
  else if(k=='laser')tone(1800,.15,'sawtooth',.04,300);
  else if(k=='bosshit'){tone(220,.2,'square',.1,110);noise(.2,.2,1500)}
  else if(k=='bossin'){tone(60,1.2,'sawtooth',.15,120);[0,3,6].forEach((s,i)=>tone(220*2**(s/12),.3,'square',.05,0,.4+i*.2))}
  else if(k=='bossdie'){noise(1.5,.5,500);tone(80,1.2,'sine',.3,30);[0,4,7,12,16,19,24].forEach((s,i)=>tone(523*2**(s/12),.4,'triangle',.08,0,.5+i*.08))}
  else if(k=='pick')tone(880,.1,'triangle',.08,1320);
  else if(k=='over')[7,4,0,-5,-12].forEach((s,i)=>tone(392*2**(s/12),.4,'triangle',.09,0,i*.16));
  else if(k=='event'){tone(300,.25,'square',.05,600);tone(600,.25,'square',.05,900,.2)}
  else if(k=='freeze'){tone(2000,.3,'sine',.06,800);noise(.3,.08,6000,1)}}
const vib=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

// ================= persistence =================
let best=0,meta={plays:0,coins:0,up:{},bestW:0,bestLabel:''};
try{best=+localStorage.getItem('bombJugglerBest')||0;const m=JSON.parse(localStorage.getItem('bombJugglerMeta')||'null');
  if(m&&typeof m=='object')meta={plays:+m.plays||0,coins:Math.max(0,Math.floor(+m.coins||0)),up:m.up&&typeof m.up=='object'?m.up:{},bestW:+m.bestW||0,bestLabel:typeof m.bestLabel=='string'?m.bestLabel:''}}catch(e){}
function save(){try{localStorage.setItem('bombJugglerBest',best);localStorage.setItem('bombJugglerMeta',JSON.stringify(meta))}catch(e){}}
const ul=id=>Math.min(+meta.up[id]||0,UPG.find(u=>u.id==id).max);

// ================= scenery per world =================
const THEMES=[
  {sky:['#0a0626','#1d0c3e','#2a0f3a'],line:'rgba(255,79,106,.6)'},
  {sky:['#2a0b3d','#b8325a','#ff9a4f'],line:'rgba(255,255,255,.7)'},
  {sky:['#03122e','#123a6b','#4b7bb5'],line:'rgba(255,79,106,.7)'},
  {sky:['#000006','#0a0a2a','#1a0b33'],line:'rgba(53,232,255,.6)'},
];
let SCN=null;
function genScene(w){const s={w,parts:[],stars:Array.from({length:80},()=>({x:R()*W,y:R()*DL,r:R()*1.4+.3,p:R()*TAU})),snow:[]};
  let x=-10;
  if(w==0){while(x<W+10){const bw=26+R()*44,h=50+R()*120,win=[];for(let yy=GND-h+10;yy<GND-12;yy+=14)for(let xx=x+6;xx<x+bw-8;xx+=11)if(R()<.55)win.push([xx,yy,R()<.15?'#ff4fd8':R()<.3?'#35e8ff':'#ffd23f']);s.parts.push({k:'bld',x,w:bw,h,win});x+=bw+2}}
  else if(w==1){while(x<W+10){const k=R()<.35?'crane':R()<.5?'ship':'ware';const bw=k=='ship'?80+R()*40:k=='crane'?36:40+R()*30,h=k=='crane'?150+R()*40:k=='ship'?45:50+R()*40;
      const win=[];for(let xx=x+8;xx<x+bw-8;xx+=13)if(R()<.6&&k!='crane')win.push([xx,GND-h*.6,'#ffd23f']);s.parts.push({k,x,w:bw,h,win});x+=bw+6}}
  else if(w==2){for(let i=0;i<5;i++)s.parts.push({k:'mtn',x:-60+i*130+R()*30,w:220+R()*80,h:140+R()*90,win:[]});x=10;while(x<W){const bw=34+R()*20,h=34+R()*16;s.parts.push({k:'cabin',x,w:bw,h,win:[[x+bw/2-3,GND-h*.6,'#ffd23f']]});x+=bw+20+R()*40}
    s.snow=Array.from({length:60},()=>({x:R()*W,y:R()*H,v:20+R()*40,p:R()*TAU}))}
  else{s.planet={x:360+R()*60,y:180+R()*80,r:80+R()*40,h:200+R()*140};while(x<W+10){const bw=40+R()*50,h=30+R()*70,win=[];for(let xx=x+6;xx<x+bw-6;xx+=9)if(R()<.7)win.push([xx,GND-h+8,R()<.5?'#35e8ff':'#a66bff']);s.parts.push({k:'mod',x,w:bw,h,win});x+=bw+14}}
  s.ver=0;return s}
const BG={c:document.createElement('canvas'),key:''};
function drawStatic(){const w=SCN.w,th=THEMES[w];
  cx.setTransform(DPR,0,0,DPR,0,0);const bg=cx.createLinearGradient(0,0,0,VH);bg.addColorStop(0,th.sky[0]);bg.addColorStop(.7,th.sky[1]);bg.addColorStop(1,th.sky[2]);cx.fillStyle=bg;cx.fillRect(0,0,VW,VH);
  cx.setTransform(DPR*SC,0,0,DPR*SC,DPR*OX,DPR*OY);
  if(w!=1)for(const s of SCN.stars){cx.globalAlpha=(.35+.5*Math.abs(Math.sin(s.p)))*(w==2?.6:1);cx.fillStyle='#fff';cx.fillRect(s.x,s.y,s.r,s.r)}cx.globalAlpha=1;
  if(w==1){cx.fillStyle='rgba(255,220,150,.35)';cx.beginPath();cx.arc(W*.7,DL-40,70,0,TAU);cx.fill()}
  if(w==3&&SCN.planet){const p=SCN.planet,g=cx.createRadialGradient(p.x-p.r*.4,p.y-p.r*.4,5,p.x,p.y,p.r);g.addColorStop(0,`hsl(${p.h},70%,65%)`);g.addColorStop(1,`hsl(${p.h+30},60%,18%)`);cx.fillStyle=g;cx.beginPath();cx.arc(p.x,p.y,p.r,0,TAU);cx.fill();
    cx.strokeStyle=`hsla(${p.h},80%,75%,.5)`;cx.lineWidth=3;cx.beginPath();cx.ellipse(p.x,p.y,p.r*1.6,p.r*.35,-.3,0,TAU);cx.stroke()}
  const dg=cx.createLinearGradient(0,DL,0,GND);dg.addColorStop(0,'rgba(255,79,106,.10)');dg.addColorStop(1,'rgba(255,79,106,0)');cx.fillStyle=dg;cx.fillRect(0,DL,W,GND-DL);
  for(const p of SCN.parts){const dm=p.dmg;
    if(p.k=='bld'||p.k=='ware'||p.k=='mod'||p.k=='cabin'){cx.fillStyle=dm?'#1a0c1c':w==1?'#2a0f2a':w==2?'#3a2a3a':w==3?'#14142e':'#120a28';cx.fillRect(p.x,GND-p.h,p.w,p.h+60);
      if(p.k=='cabin'){cx.fillStyle='#e8f2ff';cx.beginPath();cx.moveTo(p.x-6,GND-p.h);cx.lineTo(p.x+p.w/2,GND-p.h-18);cx.lineTo(p.x+p.w+6,GND-p.h);cx.fill()}
      else{cx.fillStyle=w==3?'#35e8ff':'#2c1f5c';cx.fillRect(p.x,GND-p.h,p.w,2)}}
    else if(p.k=='crane'){cx.strokeStyle=dm?'#3a1a1a':'#3a1534';cx.lineWidth=5;cx.beginPath();cx.moveTo(p.x+18,GND);cx.lineTo(p.x+18,GND-p.h);cx.lineTo(p.x+70,GND-p.h);cx.moveTo(p.x+18,GND-p.h+20);cx.lineTo(p.x-20,GND-p.h);cx.stroke();cx.fillStyle='#ff4f6a';cx.fillRect(p.x+66,GND-p.h-4,5,5)}
    else if(p.k=='ship'){cx.fillStyle=dm?'#1a0c1c':'#2a0f2a';cx.beginPath();cx.moveTo(p.x,GND-p.h*.5);cx.lineTo(p.x+p.w,GND-p.h*.5);cx.lineTo(p.x+p.w-12,GND);cx.lineTo(p.x+12,GND);cx.fill();cx.fillRect(p.x+p.w*.3,GND-p.h,p.w*.3,p.h*.5)}
    else if(p.k=='mtn'){cx.fillStyle='#16294d';cx.beginPath();cx.moveTo(p.x,GND);cx.lineTo(p.x+p.w/2,GND-p.h);cx.lineTo(p.x+p.w,GND);cx.fill();cx.fillStyle='#e8f2ff';cx.beginPath();cx.moveTo(p.x+p.w/2,GND-p.h);cx.lineTo(p.x+p.w/2-p.w*.12,GND-p.h*.78);cx.lineTo(p.x+p.w/2+p.w*.12,GND-p.h*.78);cx.fill()}
    for(const wd of p.win){cx.fillStyle=wd[2];cx.globalAlpha=.55+.3*Math.sin(wd[0]*1.7+wd[1]);cx.fillRect(wd[0],wd[1],5,6)}cx.globalAlpha=1}
  cx.fillStyle=w==1?'#1a0a2a':w==2?'#dfe8f5':'#07040f';cx.fillRect(-60,GND,W+120,H-GND+80)}
function drawBG(sx,sy){const key=SCN.w+'|'+cv.width+'|'+cv.height+'|'+SCN.ver;
  if(BG.key!==key){BG.key=key;BG.c.width=cv.width;BG.c.height=cv.height;cx=BG.c.getContext('2d');drawStatic();cx=cx0}
  cx.setTransform(1,0,0,1,0,0);if(sx||sy){cx.fillStyle=THEMES[SCN.w].sky[0];cx.fillRect(0,0,cv.width,cv.height)}
  cx.drawImage(BG.c,Math.round(sx*SC*DPR),Math.round(sy*SC*DPR))}
function drawDynamic(t){const w=SCN.w,th=THEMES[w];
  cx.strokeStyle=th.line;cx.lineWidth=2;cx.setLineDash([10,8]);cx.lineDashOffset=-t*20;cx.beginPath();cx.moveTo(0,DL);cx.lineTo(W,DL);cx.stroke();cx.setLineDash([]);
  if(w==1){cx.fillStyle='rgba(255,154,79,.25)';for(let i=0;i<6;i++)cx.fillRect(W*.7-40+Math.sin(t+i)*20,GND+8+i*8,80-i*8,2)}
  if(w==2){cx.fillStyle='#fff';cx.globalAlpha=.7;for(const f of SCN.snow)cx.fillRect(f.x+Math.sin(t+f.p)*8,f.y,2,2);cx.globalAlpha=1}}

// ================= state =================
let S=null;
function newRun(){const hpMax=3+ul('hp');
  S={b:[],pt:[],tx:[],rings:[],q:[],lasers:[],score:0,disp:0,hp:hpMax,hpMax,shield:ul('sh'),world:0,wave:0,loop:0,
    toSpawn:0,spawnT:0,gap:0,state:'play',run:1,paused:0,t:0,shake:0,flash:0,red:0,slow:0,ban:null,sub:null,
    popped:0,maxChain:0,bosses:0,coinsRun:0,chainId:0,chains:{},dead:0,perk:{},rerolls:ul('rr'),boss:null,ev:null,wind:0,turretT:0,first:1,cleared:0};
  if(ul('tu'))S.perk.turret=1;
  SCN=genScene(0);nextWave()}
const P=id=>S?S.perk[id]||0:0;
const diff=()=>S.loop*22+S.world*5+S.wave;
function cfg(){const d=diff();return{count:Math.round(4+d*1.3),iv:Math.max(.42,1.9-d*.06),fuse:Math.max(2.5,5.6-d*.08)*(1+P('fuse')*.12),grav:Math.min(1.35,.82+d*.022)*(1-P('float')*.1)}}
function label(){return `${S.loop?S.loop+1+'-':''}${S.world+1}-${S.wave}`}
function nextWave(){S.wave++;if(S.wave>5){S.wave=1;S.world++;if(S.world>3){S.world=0;S.loop++;S.sub={s:TX.loop(S.loop+1),life:3}}SCN=genScene(S.world)}
  S.ev=null;S.wind=0;S.gap=0;S.cleared=0;
  if(S.wave==5){S.toSpawn=0;startBoss();return}
  const c=cfg();S.toSpawn=c.count;S.total=c.count;S.spawnT=1.4;
  if((S.world>0||S.loop>0)&&S.wave>1&&R()<.3){const e=['meteor','gold','wind','fog'][R()*4|0];S.ev=e;S.sub={s:TX.events[e],life:3};sfx('event');
    if(e=='meteor'){S.toSpawn=S.total=Math.round(c.count*1.6)}if(e=='wind')S.wind=(R()<.5?-1:1)*(50+diff()*2)}
  banner(`${TX.worlds[S.world]}  ${label()}`,'#35e8ff',.8)}
function spawn(t,x,y,vx,vy,fuse){const c=cfg();if(!t){const pool=POOL[Math.min(3,S.world+(S.loop?3:0))];t=pool[R()*pool.length|0];
    if(S.ev=='meteor')t='t';else if(S.ev=='gold'&&R()<.45)t='c';else if(R()<.04)t='c'}
  const T=TY[t];const f=fuse||(t=='q'?c.fuse*.6:t=='t'?c.fuse*.8:c.fuse)*(.9+R()*.25);
  const b={t,x:x??30+R()*(W-60),y:y??-30,vx:vx??(R()-.5)*60,vy:vy??30+R()*30,r:T.r,fuse:f,mf:f,j:0,rot:R()*TAU,sq:0,beep:0,shell:t=='a'?1:0,chute:t=='p'?1:0,frz:0,ph:R()*TAU};
  S.b.push(b);return b}

// ================= boss =================
const BOSS=[
  {hp:9,r:58,y:150,drop:1.7,types:['n','n','q']},
  {hp:13,r:64,y:160,drop:2,types:['s','b','n']},
  {hp:16,r:52,y:165,drop:1.3,types:['q','h','n','p']},
  {hp:20,r:70,y:150,drop:1.5,types:['m','a','i','n']},
];
function startBoss(){const k=S.world,B=BOSS[k];const hp=Math.round(B.hp*(1+S.loop*.6));
  S.boss={k,x:W/2,y:-120,ty:B.y,hp,mhp:hp,t:0,dropT:2.5,hurt:0,dying:0,r:B.r,enter:1};
  banner(TX.boss+'! '+TX.bossNames[k],'#ff4f6a',1);sfx('bossin');S.shake=10;vib(100)}
function updBoss(dt){const B=S.boss,cf=BOSS[B.k];B.t+=dt;B.hurt=Math.max(0,B.hurt-dt*4);
  if(B.dying){B.dying-=dt;B.y+=40*dt;if(R()<.5)burst(B.x+(R()-.5)*B.r*2,B.y+(R()-.5)*B.r,['#ffd23f','#ff8a3f','#fff'],14,260,{life:.6});if(R()<.15){sfx('boom',R()*20);S.shake=Math.max(S.shake,8)}
    if(B.dying<=0){burst(B.x,B.y,['#ffd23f','#ff4fd8','#35e8ff','#fff','#9dff4f'],260,700,{even:1,life:1.4,g:50,r:3,tr:1});ring(B.x,B.y,'#fff',260,14,.8);S.flash=.6;S.shake=26;
      const pts=5000*(S.world+1)*(1+S.loop);S.score+=pts;txt(B.x,B.y+40,'+'+pts.toLocaleString(),'#ffd23f',34);addCoins(Math.round((40+S.world*20)*(1+S.loop)*coinMult()),B.x,B.y+60);
      S.boss=null;S.bosses++;for(const b of S.b)if(!b.gone&&b.t!='L')S.q.push({t:.1+R()*.5,b,cid:++S.chainId,free:1});
      banner(TX.worldClear(S.world+1),'#9dff4f',1.2);sfx('clear');S.gap=2.6;S.bossDone=1}
    return}
  if(B.enter){B.y+=(B.ty-B.y)*Math.min(1,dt*2);if(Math.abs(B.y-B.ty)<2)B.enter=0}
  const L=1+S.loop*.25;
  if(B.k==0)B.x=W/2+Math.sin(B.t*.8*L)*150;
  else if(B.k==1){B.x=W/2+Math.sin(B.t*.45)*120;B.y=B.ty+Math.sin(B.t*1.3)*10}
  else if(B.k==2){B.x=W/2+Math.sin(B.t*1.3*L)*160;if(!B.enter)B.y=B.ty+Math.sin(B.t*2.6)*40}
  else B.x=W/2+Math.sin(B.t*.6)*100;
  if(B.enter)return;
  B.dropT-=dt;if(B.dropT<=0){const rage=B.hp<B.mhp/2;B.dropT=cf.drop*(rage?.75:1)/L*(.85+R()*.3);
    const n=B.k==1&&rage?3:B.k==3&&rage?2:1;for(let i=0;i<n;i++){const t=cf.types[R()*cf.types.length|0];spawn(t,B.x+(i-(n-1)/2)*40,B.y+B.r*.6,(i-(n-1)/2)*60+(R()-.5)*40,60)}
    burst(B.x,B.y+B.r*.6,'#ff4f6a',10,150,{life:.3})}}
function hurtBoss(x,y,rad,n){const B=S.boss;if(!B||B.dying||B.enter)return;const d=Math.hypot(B.x-x,(B.y-y)*1.3);if(d>rad+B.r)return;
  const dmg=1+(n>=3?1:0);B.hp-=dmg;B.hurt=1;sfx('bosshit');S.shake=Math.max(S.shake,10);txt(B.x+(R()-.5)*60,B.y-B.r-10,'HIT!','#ff4f6a',22+n*2);burst(B.x,B.y,'#fff',20,300,{life:.4});
  if(B.hp<=0){B.hp=0;B.dying=2;sfx('bossdie');banner(TX.bossDown,'#ffd23f',1.4);S.slow=1.2;vib(300)}}
function drawBoss(){const B=S.boss;if(!B)return;cx.save();cx.translate(B.x+(B.dying?(R()-.5)*8:0),B.y);const hf=B.hurt>0&&Math.sin(S.t*60)>0;const t=S.t;
  cx.shadowColor=hf?'#fff':'#ff4f6a';cx.shadowBlur=24;
  if(B.k==0){cx.fillStyle=hf?'#fff':'#5a6488';cx.beginPath();cx.ellipse(0,0,B.r*1.25,B.r*.42,0,0,TAU);cx.fill();cx.shadowBlur=0;
    cx.fillStyle='rgba(53,232,255,.6)';cx.beginPath();cx.ellipse(0,-B.r*.25,B.r*.55,B.r*.5,0,Math.PI,TAU);cx.fill();
    for(let i=0;i<7;i++){const a=t*3+i*TAU/7;cx.fillStyle=Math.sin(a)>0?'#ffd23f':'#ff4fd8';cx.beginPath();cx.arc(Math.cos(a)*B.r,B.r*.08,5,0,TAU);cx.fill()}
    cx.fillStyle='#9dff4f';cx.beginPath();cx.arc(-12,-B.r*.38,6,0,TAU);cx.arc(12,-B.r*.38,6,0,TAU);cx.fill()}
  else if(B.k==1){cx.fillStyle=hf?'#fff':'#b8325a';cx.beginPath();cx.ellipse(0,-10,B.r*1.4,B.r*.6,0,0,TAU);cx.fill();cx.shadowBlur=0;
    cx.strokeStyle='rgba(255,255,255,.3)';cx.lineWidth=2;for(let i=-2;i<=2;i++){cx.beginPath();cx.ellipse(0,-10,B.r*1.4*Math.abs(Math.cos(i*.5)),B.r*.6,0,0,TAU);cx.stroke()}
    cx.fillStyle='#2a0f2a';cx.fillRect(-30,B.r*.45,60,22);cx.fillStyle='#ffd23f';for(let i=0;i<4;i++)cx.fillRect(-24+i*14,B.r*.45+7,8,7);
    cx.fillStyle='#ff4fd8';cx.beginPath();cx.moveTo(B.r*1.3,-10);cx.lineTo(B.r*1.65,-40);cx.lineTo(B.r*1.65,20);cx.fill();
    cx.save();cx.translate(-B.r*1.45,-10);cx.rotate(t*20);cx.fillStyle='#fff';cx.fillRect(-2,-16,4,32);cx.restore()}
  else if(B.k==2){const fl=Math.sin(t*12)*.5;cx.fillStyle=hf?'#fff':'#4b7bb5';
    for(const s of[-1,1]){cx.save();cx.scale(s,1);cx.rotate(fl*.4);cx.beginPath();cx.moveTo(10,0);cx.lineTo(B.r*1.7,-20);cx.lineTo(B.r*1.5,8);cx.lineTo(B.r*1.2,4);cx.lineTo(B.r*.9,14);cx.closePath();cx.fill();cx.restore()}
    cx.beginPath();cx.ellipse(0,0,B.r*.75,B.r*.5,0,0,TAU);cx.fill();cx.shadowBlur=0;cx.fillStyle='#ffd23f';cx.beginPath();cx.moveTo(B.r*.6,-6);cx.lineTo(B.r*1.05,4);cx.lineTo(B.r*.6,12);cx.fill();
    cx.fillStyle='#ff4f6a';cx.beginPath();cx.arc(B.r*.35,-8,7,0,TAU);cx.fill();cx.fillStyle='#fff';cx.beginPath();cx.arc(B.r*.37,-10,2.5,0,TAU);cx.fill()}
  else{cx.fillStyle=hf?'#fff':'#3a3f66';cx.beginPath();cx.moveTo(-B.r*1.6,0);cx.lineTo(-B.r*1.1,-B.r*.45);cx.lineTo(B.r*1.2,-B.r*.45);cx.lineTo(B.r*1.7,0);cx.lineTo(B.r*1.2,B.r*.4);cx.lineTo(-B.r*1.1,B.r*.4);cx.closePath();cx.fill();cx.shadowBlur=0;
    cx.fillStyle='#14142e';cx.fillRect(-B.r*.5,-B.r*.8,B.r,B.r*.4);for(let i=0;i<6;i++){cx.fillStyle=Math.sin(t*4+i)>0?'#35e8ff':'#a66bff';cx.fillRect(-B.r+i*B.r*.38,-4,10,6)}
    cx.strokeStyle=`rgba(166,107,255,${.3+.2*Math.sin(t*5)})`;cx.lineWidth=3;cx.beginPath();cx.ellipse(0,0,B.r*1.9,B.r*.75,0,0,TAU);cx.stroke()}
  cx.restore();
  if(!B.dying){const bw=260,bx=W/2-bw/2,by=96;cx.fillStyle='rgba(0,0,0,.5)';cx.fillRect(bx,by,bw,10);cx.fillStyle='#ff4f6a';cx.fillRect(bx,by,bw*B.hp/B.mhp,10);cx.strokeStyle='#fff';cx.lineWidth=1;cx.strokeRect(bx,by,bw,10);
    cx.font='800 12px "M PLUS 1p",sans-serif';cx.fillStyle='#fff';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(TX.bossNames[B.k],W/2,by+22)}}

// ================= fx helpers =================
function banner(s,c,big=1){S.ban={s,c,life:1.5,big}}
function txt(x,y,s,c,z=20){if(S.tx.length>40)S.tx.shift();S.tx.push({x,y,s,c,z,life:1,vy:-60})}
function burst(x,y,c,n,sp,o={}){for(let i=0;i<n;i++){if(S.pt.length>700)S.pt.shift();const a=R()*TAU,v=(o.even?.85+R()*.15:.2+R())*sp;S.pt.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:(o.life||.8)*(.6+R()*.6),ml:o.life||.8,c:Array.isArray(c)?c[R()*c.length|0]:c,r:(o.r||2.2)*(.6+R()*.8),g:o.g??120,drag:o.drag??.96,tr:o.tr})}}
function ring(x,y,c,max,w=6,life=.45){S.rings.push({x,y,c,r:4,max,life,ml:life,w})}
const coinMult=()=>(1+P('greed')*.25)*(1+ul('cn')*.2);
function addCoins(n,x,y){if(n<=0)return;S.coinsRun+=n;txt(x,y+24,'+'+n+' '+TX.coinWord,'#ffb800',15);sfx('coin')}

// ================= actions =================
function kick(b,fromX,power=1,silent){const T=TY[b.t];
  if(b.shell){b.shell=0;b.vy=Math.min(b.vy,-160);sfx('clank');burst(b.x,b.y,'#c0c8e0',14,220,{life:.4,g:300});txt(b.x,b.y-b.r-8,JA?'パキッ':'CRACK','#c0c8e0',14);b.sq=1;return}
  if(b.chute){b.chute=0;txt(b.x,b.y-b.r-8,'!','#9dff4f',16)}
  if(b.y>DL-8&&S)b.clutch=1;
  b.j++;const kp=KICK*T.kick*(1+P('kick')*.1+ul('kk')*.05)*(1+Math.min(.15,b.j*.02))*power;
  b.vy=-kp;b.vx=clamp((b.x-fromX)*7+b.vx*.3,-220,220);b.sq=1;
  if(!silent){sfx('kick',b.j);vib(10)}burst(b.x,b.y+b.r,['#fff',T.c],10,160,{life:.35,g:300});ring(b.x,b.y,T.c,b.r+22,3,.25);
  if(b.j>=3)txt(b.x,b.y-b.r-10,'×'+b.j,T.c,16+Math.min(14,b.j))}
function tapAt(x,y){if(!S||!S.run||S.paused||S.state!='play')return;let hit=null,bd=1e9;
  for(const b of S.b){if(b.gone)continue;const d=Math.hypot(b.x-x,b.y-y);if(d<b.r+26&&d<bd){bd=d;hit=b}}
  if(!hit)return;S.first=0;
  if(hit.t=='L'){hit.gone=1;burst(hit.x,hit.y,['#ff7ab8','#fff'],40,300,{life:.7});if(S.hp<S.hpMax){S.hp++;banner(TX.heart,'#ff7ab8',.8)}else{const p=500*(diff()+1);S.score+=p;txt(hit.x,hit.y,'+'+p,'#ff7ab8',22)}sfx('heart');vib(30);return}
  if(hit.t=='s'&&!hit.split){hit.split=1;sfx('split');burst(hit.x,hit.y,'#ff4fd8',18,260);
    for(const s of[-1,1])spawn('n',hit.x+s*12,hit.y,s*140+hit.vx*.3,-KICK*.85,hit.fuse);hit.gone=1;return}
  kick(hit,x);
  if(P('splash'))for(const o of S.b){if(o===hit||o.gone||o.t=='L')continue;if(Math.hypot(o.x-hit.x,o.y-hit.y)<45+P('splash')*25)kick(o,hit.x,.85,1)}}
const PAL={n:['#35e8ff','#9dff4f','#fff'],b:['#ffd23f','#fff','#ff8a3f'],q:['#ff4f6a','#ffd23f','#fff'],h:['#c9d2ff','#fff','#35e8ff'],s:['#ff4fd8','#fff','#a66bff'],p:['#9dff4f','#fff','#35e8ff'],a:['#ffffff','#c0c8e0','#35e8ff'],m:['#a66bff','#ff4fd8','#fff'],g:['#e0e8ff','#a66bff','#fff'],i:['#7fd8ff','#fff','#c9f4ff'],c:['#ffb800','#ffd23f','#fff'],t:['#ff8a3f','#ffd23f','#fff']};
function explode(b,cid,free){if(b.gone)return;b.gone=1;const T=TY[b.t];
  if(b.t=='L'){burst(b.x,b.y,'#ff7ab8',20,200);return}
  if(b.y>DL&&!free){cityHit(b);return}
  S.popped++;const ch=S.chains[cid]||(S.chains[cid]={n:0,pts:0,x:b.x,y:b.y,t:0});ch.n++;ch.t=0;
  const rad=T.boom*(1+P('blast')*.18+ul('bl')*.06);
  const hb=1+Math.max(0,(DL-b.y)/DL)*1.5;const pts=Math.round(T.pts*(diff()+1)*.5*Math.max(1,b.j)*ch.n*(1+P('chain')*.3)*hb);S.score+=pts;ch.pts+=pts;
  S.maxChain=Math.max(S.maxChain,ch.n);
  const cn=Math.round((b.t=='c'?10:1+Math.floor(ch.n/2))*coinMult());if(cn)addCoins(cn,b.x,b.y);
  const pal=PAL[b.t]||PAL.n;
  burst(b.x,b.y,pal,b.t=='b'?110:70,rad*3.3,{even:1,life:1,g:60,drag:.94,r:2.4,tr:1});burst(b.x,b.y,'#fff',14,140,{life:.25});
  ring(b.x,b.y,pal[0],rad,8);ring(b.x,b.y,'#fff',rad*.6,3,.25);
  S.shake=Math.max(S.shake,5+ch.n*1.5);S.flash=Math.max(S.flash,.05+Math.min(.2,ch.n*.03));sfx('boom',ch.n*2);sfx('crack');vib(ch.n>1?25:12);
  txt(b.x,b.y-10,'+'+pts.toLocaleString(),ch.n>=3?'#ffd23f':'#fff',Math.min(34,16+ch.n*3));
  if(ch.n>=2)txt(b.x,b.y+22,'CHAIN ×'+ch.n,pal[0],18+Math.min(16,ch.n*2));
  hurtBoss(b.x,b.y,rad,ch.n);
  if(b.clutch){const cb=Math.round(pts*.5)+200*(diff()+1);S.score+=cb;txt(b.x,b.y-40,'CLUTCH! +'+cb.toLocaleString(),'#9dff4f',20);addCoins(Math.round(2*coinMult()),b.x,b.y-20)}
  if(b.t=='i'){sfx('freeze');ring(b.x,b.y,'#c9f4ff',rad*2.2,4,.6)}
  for(const o of S.b){if(o.gone||o===b)continue;const d=Math.hypot(o.x-b.x,o.y-b.y)||1;
    if(d<rad+o.r){if(o.t=='L')continue;S.q.push({t:.07,b:o,cid,free})}
    else if(b.t=='m'&&d<rad*2.8){const k=1-d/(rad*2.8);o.vx+=(b.x-o.x)/d*260*k;o.vy+=(b.y-o.y)/d*260*k-80*k}
    else if(d<rad*2.2){const k=1-d/(rad*2.2);o.vy=Math.min(o.vy,o.vy-260*k*(1+P('shock')*.5));o.vx+=(o.x-b.x)/d*120*k;if(b.t=='i')o.frz=2}}}
function cityHit(b){if(S.dead)return;
  if(S.shield>0){S.shield--;sfx('shield');banner(TX.shield,'#35e8ff',.8);ring(b.x,GND,'#35e8ff',220,10,.7);burst(b.x,DL+20,['#35e8ff','#fff'],50,300,{life:.6});S.shake=10;return}
  S.hp--;S.shake=22;S.red=.6;sfx('city');vib(200);banner(TX.hit,'#ff4f6a',.9);
  burst(b.x,Math.min(b.y,GND-10),['#ff8a3f','#ff4f6a','#ffd23f'],90,420,{life:1,g:260});ring(b.x,b.y,'#ff4f6a',180,12,.6);
  for(const p of SCN.parts)if(Math.abs(p.x+p.w/2-b.x)<90){p.dmg=1;p.win=p.win.filter(()=>R()<.5)}SCN.ver++;
  if(S.hp<=0)gameOver()}
function finishChain(ch){if(ch.n>=4){const L=ch.n>=10?['DOPAMINE!!!','#ff4fd8']:ch.n>=7?['INSANE!!','#ffd23f']:ch.n>=5?['AMAZING!','#9dff4f']:['GREAT!','#35e8ff'];banner(L[0],L[1],1+Math.min(.5,ch.n/20));S.slow=Math.max(S.slow,.5);sfx('clear')}
  if(ch.n>=6-P('medic')&&S.hp<S.hpMax&&!S.dead){S.hp++;txt(ch.x,ch.y+50,'+1 LIFE','#ff7ab8',24);sfx('heart')}}

// ================= perk pick =================
let offer=[];
function perkPick(){S.state='pick';const pool=PERKS.filter(p=>P(p.id)<p.max&&!(p.id=='heal'&&S.hp>=S.hpMax));
  const n=3+ul('ch');offer=[];const tmp=pool.slice();while(offer.length<n&&tmp.length)offer.push(tmp.splice(R()*tmp.length|0,1)[0]);
  if(!offer.length){S.state='play';nextWave();return}
  $('pkL').innerHTML=offer.map((p,i)=>`<button type="button" data-i="${i}"><b>${pt(p)[0]}</b><small>${pt(p)[1]}</small><span>${TX.lv} ${P(p.id)} → ${P(p.id)+1}</span></button>`).join('');
  $('pkR').textContent=TX.reroll(S.rerolls);$('pkR').hidden=S.rerolls<=0;$('pkT').textContent=TX.pick;
  $('ovP').hidden=false;setTimeout(()=>{const f=$('pkL').querySelector('button');f&&f.focus()},50)}
$('pkL').onclick=e=>{const bt=e.target.closest('button');if(!bt||!S||S.state!='pick')return;const p=offer[+bt.dataset.i];if(!p)return;
  S.perk[p.id]=P(p.id)+1;if(p.id=='shield')S.shield++;if(p.id=='heal')S.hp=Math.min(S.hpMax,S.hp+1);if(p.id=='maxhp'){S.hpMax++;S.hp++}
  sfx('pick');$('ovP').hidden=true;S.state='play';nextWave()};
$('pkR').onclick=()=>{if(!S||S.rerolls<=0)return;S.rerolls--;perkPick()};

// ================= update =================
function update(rdt){let dt=rdt;if(S.slow>0){S.slow-=rdt;dt*=.35}S.t+=dt;
  if(S.sub)S.sub.life-=rdt;
  if(S.run&&S.state=='play'){
    if(S.boss)updBoss(dt);
    else if(S.toSpawn>0){S.spawnT-=dt;if(S.spawnT<=0){S.toSpawn--;const c=cfg();S.spawnT=c.iv*(.75+R()*.5)*(S.ev=='meteor'?.45:1);
      if(R()<.045&&S.hp<S.hpMax)spawn('L');else spawn();
      if(diff()>=4&&R()<.12+Math.min(.2,diff()*.008)&&S.toSpawn>0){S.toSpawn--;spawn()}}}
    else if(S.toSpawn==0&&!S.b.some(b=>!b.gone&&b.t!='L')&&!S.q.length){
      if(!S.cleared){S.cleared=1;if(S.bossDone){S.bossDone=0}else{const bonus=(diff()+1)*150*S.hp;S.score+=bonus;banner(TX.clear,'#9dff4f');txt(W/2,DL-60,'+'+bonus.toLocaleString(),'#9dff4f',26);sfx('clear');S.gap=1.6}}
      S.gap-=dt;if(S.gap<=0){S.toSpawn=-1;perkPick()}}
    if(P('turret')){S.turretT-=dt;if(S.turretT<=0){const tg=S.b.filter(b=>!b.gone&&b.t!='L'&&b.y>DL-10&&b.vy>0).sort((a,b)=>b.y-a.y)[0];
      if(tg){S.turretT=Math.max(.9,4.2-P('turret')*.8);S.lasers.push({x1:W/2,y1:GND-8,x2:tg.x,y2:tg.y,life:.2});sfx('laser');kick(tg,tg.x,.9,1)}}}
  }
  for(const e of S.q)e.t-=dt;const due=S.q.filter(e=>e.t<=0);S.q=S.q.filter(e=>e.t>0);for(const e of due)explode(e.b,e.cid,e.free);
  const c=cfg();
  for(const b of S.b){if(b.gone)continue;const T=TY[b.t];if(b.frz>0)b.frz-=dt;const dtb=dt*(b.frz>0?.35:1);
    const g=210*c.grav*(T.grav||1)*(b.chute?.3:1);
    b.vy=Math.min(VMAX*Math.min(1.2,c.grav)*((T.grav||1)>1?1.25:1)*(b.chute?.35:1),b.vy+g*dtb);b.vx+=S.wind*dtb*.6;if(b.chute)b.vx+=Math.sin(S.t*2+b.ph)*30*dtb;
    b.x+=b.vx*dtb;b.y+=b.vy*dtb;b.vx*=.995;b.rot+=b.vx*dtb*.02;b.sq=Math.max(0,b.sq-dt*5);
    if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx)*.8}if(b.x>W-b.r){b.x=W-b.r;b.vx=-Math.abs(b.vx)*.8}if(b.y<b.r+4&&b.vy<0){b.y=b.r+4;b.vy=Math.abs(b.vy)*.3}
    if(b.t=='L'){if(b.y>GND+30)b.gone=1;continue}
    if(S.run&&S.state=='play'){b.fuse-=dtb;if(b.fuse<1.2){const s=Math.ceil(b.fuse*5);if(s!=b.beep){b.beep=s;if(b.y<GND)sfx('beep')}}
      if(b.fuse<=0)explode(b,++S.chainId);
      else if(b.y+b.r>=GND){b.y=GND-b.r;explode(b,++S.chainId)}}
    if(!b.gone&&b.y>0&&R()<.3)S.pt.push({x:b.x+Math.cos(b.rot-1.2)*b.r,y:b.y+Math.sin(b.rot-1.2)*b.r,vx:(R()-.5)*40,vy:-20-R()*30,life:.25,ml:.25,c:R()<.5?'#ffd23f':'#fff',r:1.5,g:0,drag:.95})}
  S.b=S.b.filter(b=>!b.gone);
  for(const k in S.chains){const ch=S.chains[k];ch.t+=dt;if(ch.t>.25&&!S.q.some(e=>e.cid==k)){finishChain(ch);delete S.chains[k]}}
  for(const p of S.pt){p.vx*=p.drag;p.vy=p.vy*p.drag+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}S.pt=S.pt.filter(p=>p.life>0);
  for(const t of S.tx){t.y+=t.vy*dt;t.vy*=.93;t.life-=dt}S.tx=S.tx.filter(t=>t.life>0);
  for(const g of S.rings){g.life-=dt;g.r+=(g.max-g.r)*Math.min(1,dt*12)}S.rings=S.rings.filter(g=>g.life>0);
  for(const l of S.lasers)l.life-=dt;S.lasers=S.lasers.filter(l=>l.life>0);
  if(SCN.w==2)for(const f of SCN.snow){f.y+=f.v*dt;if(f.y>GND){f.y=-5;f.x=R()*W}}
  S.disp+=(S.score-S.disp)*Math.min(1,dt*10);if(Math.abs(S.score-S.disp)<1)S.disp=S.score;
  S.shake=Math.max(0,S.shake-rdt*40);S.flash=Math.max(0,S.flash-rdt*1.8);S.red=Math.max(0,S.red-rdt*1.2);if(S.ban)S.ban.life-=rdt}

// ================= draw =================
function heart(x,y,s,c){cx.fillStyle=c;cx.beginPath();cx.moveTo(x,y+s*.35);cx.bezierCurveTo(x-s,y-s*.35,x-s*.45,y-s,x,y-s*.45);cx.bezierCurveTo(x+s*.45,y-s,x+s,y-s*.35,x,y+s*.35);cx.fill()}
const SPR={};let sprK=0;
function bombSpr(t,blink){const k=SC*DPR;if(k!==sprK){for(const x in SPR)delete SPR[x];sprK=k}const key=t+(blink?1:0);if(SPR[key])return SPR[key];
  const T=TY[t],r=T.r,size=Math.ceil((r+20)*2*k),s=document.createElement('canvas');s.width=s.height=size;const g=s.getContext('2d');g.setTransform(k,0,0,k,size/2,size/2);
  g.shadowColor=blink?'#ff4f6a':T.c;g.shadowBlur=(blink?26:14)*k;
  const gr=g.createRadialGradient(-r*.35,-r*.4,2,0,0,r);gr.addColorStop(0,blink?'#ff8a9a':t=='c'?'#fff3b0':t=='i'?'#e8fbff':'#4a4f6e');gr.addColorStop(1,t=='c'?'#b07800':t=='i'?'#2a6b8a':t=='h'||t=='a'?'#2a2e40':'#10101e');
  g.fillStyle=gr;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.shadowBlur=0;
  g.strokeStyle=T.c;g.lineWidth=3;g.beginPath();g.arc(0,0,r-1.5,0,TAU);g.stroke();
  if(t=='h'){g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;for(const a of[-.5,.5]){g.beginPath();g.arc(0,0,r*.7,a+1,a+2.1);g.stroke()}}
  if(t=='s'){g.strokeStyle='#ff4fd8';g.lineWidth=2;g.beginPath();g.moveTo(0,-r);g.lineTo(0,r);g.stroke()}
  if(t=='m'){g.strokeStyle='#a66bff';g.lineWidth=4;g.beginPath();g.arc(0,2,r*.45,Math.PI,TAU);g.stroke();g.fillStyle='#ff4f6a';g.fillRect(-r*.55,0,6,6);g.fillStyle='#35e8ff';g.fillRect(r*.45-4,0,6,6)}
  if(t=='i'){g.strokeStyle='#fff';g.lineWidth=2;for(let i=0;i<3;i++){const a=i*Math.PI/3;g.beginPath();g.moveTo(Math.cos(a)*r*.5,Math.sin(a)*r*.5);g.lineTo(-Math.cos(a)*r*.5,-Math.sin(a)*r*.5);g.stroke()}}
  g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(-r*.38,-r*.42,r*.22,r*.12,-.6,0,TAU);g.fill();
  return SPR[key]=s}
function drawBomb(b){const T=TY[b.t],k=b.fuse/b.mf,warn=b.fuse<1.2;
  let alpha=1;if(b.t=='g')alpha=.12+.88*Math.max(0,Math.sin(S.t*2.4+b.ph))**2;if(S.ev=='fog'&&b.y<DL-40)alpha*=.3;
  if(b.y<-b.r){const ix=clamp(b.x,12,W-12);cx.globalAlpha=.85;cx.fillStyle=T.c;cx.beginPath();cx.moveTo(ix,8);cx.lineTo(ix-8,22);cx.lineTo(ix+8,22);cx.fill();cx.globalAlpha=1;return}
  cx.save();cx.globalAlpha=alpha;cx.translate(b.x,b.y);
  if(b.chute){cx.strokeStyle='rgba(255,255,255,.6)';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(-b.r*.8,-b.r*.3);cx.lineTo(-b.r*1.6,-b.r*2.4);cx.moveTo(b.r*.8,-b.r*.3);cx.lineTo(b.r*1.6,-b.r*2.4);cx.stroke();
    cx.fillStyle='#9dff4f';cx.beginPath();cx.arc(0,-b.r*2.4,b.r*1.7,Math.PI,TAU);cx.fill();cx.fillStyle='rgba(255,255,255,.7)';cx.beginPath();cx.moveTo(0,-b.r*2.4);cx.arc(0,-b.r*2.4,b.r*1.7,Math.PI*1.33,Math.PI*1.66);cx.closePath();cx.fill()}
  cx.scale(1+b.sq*.25,1-b.sq*.2);
  if(b.t=='L'){heart(0,4,b.r*1.35,'rgba(255,122,184,.35)');heart(0,4,b.r*1.2,'#ff7ab8');cx.strokeStyle='rgba(255,255,255,.5)';cx.beginPath();cx.moveTo(0,b.r*.6);cx.lineTo(0,b.r*2.2);cx.stroke();cx.restore();return}
  const sp=bombSpr(b.t,warn&&Math.sin(S.t*40)>0),z=sp.width/(SC*DPR);cx.drawImage(sp,-z/2,-z/2,z,z);
  if(b.shell){cx.strokeStyle='#e8eeff';cx.lineWidth=4;cx.beginPath();for(let i=0;i<6;i++){const a=i/6*TAU+b.rot;cx.moveTo(Math.cos(a)*(b.r+2),Math.sin(a)*(b.r+2));cx.arc(0,0,b.r+2,a,a+.7)}cx.stroke()}
  if(b.frz>0){cx.fillStyle='rgba(180,240,255,.35)';cx.beginPath();cx.arc(0,0,b.r+4,0,TAU);cx.fill()}
  const fc=k>.5?'#9dff4f':k>.25?'#ffd23f':'#ff4f6a';cx.lineWidth=4;
  cx.strokeStyle=fc;cx.beginPath();cx.arc(0,0,b.r+7,-Math.PI/2,-Math.PI/2+TAU*Math.max(0,k));cx.stroke();
  if(b.j>0&&b.t!='m'&&b.t!='i'){cx.fillStyle='#fff';cx.font=`400 ${Math.round(b.r*.85)}px "Dela Gothic One",sans-serif`;cx.textAlign='center';cx.textBaseline='middle';cx.fillText(b.j,0,2)}
  cx.restore()}
function drawParticles(){const G=new Map();
  for(const p of S.pt){const ab=Math.ceil(Math.min(1,p.life/p.ml*1.6)*4);if(ab<=0)continue;const key=p.c+(p.tr?'T'+Math.max(1,Math.round(p.r)):'D')+ab;let a=G.get(key);if(!a){a=[];a.ab=ab;a.tr=p.tr;a.c=p.c;a.lw=Math.max(1,Math.round(p.r));G.set(key,a)}a.push(p)}
  for(const a of G.values()){cx.globalAlpha=a.ab/4;
    if(a.tr){cx.strokeStyle=a.c;cx.lineWidth=a.lw;cx.beginPath();for(const p of a){cx.moveTo(p.x,p.y);cx.lineTo(p.x-p.vx*.05,p.y-p.vy*.05)}cx.stroke()}
    else{cx.fillStyle=a.c;for(const p of a)cx.fillRect(p.x-p.r,p.y-p.r,p.r*2,p.r*2)}}}
let FOG=null;
function draw(){const d=DPR;if(!SCN)SCN=genScene(0);
  let sx=0,sy=0;if(S&&S.shake>0){sx=(R()-.5)*S.shake;sy=(R()-.5)*S.shake}
  drawBG(sx,sy);cx.setTransform(d*SC,0,0,d*SC,d*(OX+sx*SC),d*(OY+sy*SC));
  drawDynamic(S?S.t:performance.now()/1000);
  if(!S)return;
  if(P('turret')){cx.fillStyle='#35e8ff';cx.fillRect(W/2-12,GND-14,24,14);cx.beginPath();cx.arc(W/2,GND-14,10,Math.PI,TAU);cx.fill();cx.fillStyle=S.turretT<=0?'#9dff4f':'#ff4f6a';cx.fillRect(W/2-3,GND-10,6,4)}
  if(S.shield>0){cx.strokeStyle=`rgba(53,232,255,${.25+.1*Math.sin(S.t*3)})`;cx.lineWidth=3;cx.beginPath();cx.ellipse(W/2,GND,W*.62,GND-DL+30,0,Math.PI,TAU);cx.stroke()}
  drawBoss();
  for(const b of S.b)if(!b.gone)drawBomb(b);
  cx.globalCompositeOperation='lighter';
  for(const l of S.lasers){cx.globalAlpha=l.life/.2;cx.strokeStyle='#35e8ff';cx.lineWidth=4;cx.beginPath();cx.moveTo(l.x1,l.y1);cx.lineTo(l.x2,l.y2);cx.stroke()}
  for(const g of S.rings){cx.globalAlpha=g.life/g.ml;cx.strokeStyle=g.c;cx.lineWidth=g.w*g.life/g.ml+1;cx.beginPath();cx.arc(g.x,g.y,g.r,0,TAU);cx.stroke()}
  drawParticles();
  cx.globalAlpha=1;cx.globalCompositeOperation='source-over';
  if(S.ev=='fog'){const fg=FOG||(FOG=cx.createLinearGradient(0,60,0,DL));if(!fg.ok){fg.ok=1;fg.addColorStop(0,'rgba(200,210,230,.5)');fg.addColorStop(1,'rgba(200,210,230,0)')}cx.fillStyle=fg;cx.fillRect(0,60,W,DL-60)}
  if(S.wind){cx.strokeStyle='rgba(255,255,255,.25)';cx.lineWidth=1.5;for(let i=0;i<10;i++){const y=(i*67+S.t*30)%DL,x=((S.t*S.wind*3+i*97)%W+W)%W;cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+Math.sign(S.wind)*40,y);cx.stroke()}}
  cx.textAlign='center';cx.textBaseline='middle';
  for(const q of S.tx){const a=Math.min(1,q.life*2.5),pop=1+Math.max(0,q.life-.85)*2.5;cx.globalAlpha=a;cx.font=`400 ${q.z*pop}px "Dela Gothic One",sans-serif`;cx.lineWidth=5;cx.strokeStyle='rgba(5,3,15,.85)';cx.strokeText(q.s,q.x,q.y);cx.fillStyle=q.c;cx.fillText(q.s,q.x,q.y)}cx.globalAlpha=1;
  // HUD
  cx.font='400 34px "Dela Gothic One",sans-serif';cx.lineWidth=6;cx.strokeStyle='rgba(255,79,216,.45)';cx.strokeText(Math.round(S.disp).toLocaleString(),W/2,34);cx.fillStyle='#fff';cx.fillText(Math.round(S.disp).toLocaleString(),W/2,34);
  cx.font='800 14px "M PLUS 1p",sans-serif';cx.fillStyle='#e0d8ff';cx.textAlign='left';cx.fillText(label(),14,20);
  cx.fillStyle='#ffb800';cx.beginPath();cx.arc(19,42,5,0,TAU);cx.fill();cx.fillText(''+(meta.coins+S.coinsRun),30,42);
  cx.textAlign='right';cx.fillStyle='#b9aee6';cx.fillText(TX.best+Math.max(best,S.score).toLocaleString(),W-14,20);
  for(let i=0;i<S.hpMax;i++)heart(W-22-i*23,64,10,i<S.hp?'#ff4f6a':'rgba(255,255,255,.18)');
  for(let i=0;i<S.shield;i++){cx.fillStyle='#35e8ff';cx.beginPath();cx.arc(W-22-i*16,84,5.5,0,TAU);cx.fill()}
  if(!S.boss&&S.toSpawn>=0&&S.state=='play'&&S.total){const left=S.toSpawn+S.b.filter(b=>b.t!='L').length;cx.fillStyle='rgba(255,255,255,.12)';cx.fillRect(W/2-70,62,140,4);cx.fillStyle='#9dff4f';cx.fillRect(W/2-70,62,140*clamp(1-left/S.total,0,1),4)}
  if(S.first&&S.run){cx.globalAlpha=.6+.4*Math.sin(S.t*5);cx.font='800 18px "M PLUS 1p",sans-serif';cx.fillStyle='#fff';cx.textAlign='center';cx.fillText(TX.hintFirst,W/2,DL-30);cx.globalAlpha=1}
  if(S.sub&&S.sub.life>0){cx.globalAlpha=Math.min(1,S.sub.life*2);cx.font='800 16px "M PLUS 1p",sans-serif';cx.textAlign='center';cx.lineWidth=5;cx.strokeStyle='rgba(5,3,15,.9)';cx.strokeText(S.sub.s,W/2,H*.36+44);cx.fillStyle='#ffd23f';cx.fillText(S.sub.s,W/2,H*.36+44);cx.globalAlpha=1}
  if(S.ban&&S.ban.life>0){const b=S.ban,a=Math.min(1,b.life*3),k=(1+Math.max(0,b.life-1.3)*3)*b.big;cx.globalAlpha=a;cx.textAlign='center';cx.font=`400 ${Math.round(34*k)}px "Dela Gothic One",sans-serif`;cx.lineWidth=8;cx.strokeStyle='rgba(5,3,15,.9)';cx.strokeText(b.s,W/2,H*.36);cx.shadowColor=b.c;cx.shadowBlur=24;cx.fillStyle=b.c;cx.fillText(b.s,W/2,H*.36);cx.shadowBlur=0;cx.globalAlpha=1}
  const fx=-OX/SC-40,fy=-OY/SC-40,fw=VW/SC+80,fh=VH/SC+80;
  if(S.flash>0){cx.globalAlpha=S.flash;cx.fillStyle='#fff';cx.fillRect(fx,fy,fw,fh);cx.globalAlpha=1}
  if(S.red>0){cx.globalAlpha=S.red*.55;cx.fillStyle='#ff1a3a';cx.fillRect(fx,fy,fw,fh);cx.globalAlpha=1}
  if(S.paused){cx.fillStyle='rgba(5,3,15,.7)';cx.fillRect(fx,fy,fw,fh);cx.fillStyle='#fff';cx.textAlign='center';cx.font='400 40px "Dela Gothic One",sans-serif';cx.fillText('PAUSE',W/2,H/2)}}

// ================= loop & input =================
let prev=performance.now();
function loop(now){const raw=now-prev,dt=Math.max(0,Math.min(.05,raw/1000));prev=now;
  if(S&&S.run&&!S.paused&&raw<250){PERF.sum+=raw;if(++PERF.n>=90){if(PERF.sum/PERF.n>21&&PERF.cap>1){PERF.cap=Math.max(1,PERF.cap-.35);fit()}PERF.n=PERF.sum=0}}if(S&&!S.paused)update(dt);draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
function toW(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left-OX)/SC,(e.clientY-r.top-OY)/SC]}
cv.addEventListener('pointerdown',e=>{e.preventDefault();const[x,y]=toW(e);tapAt(x,y)});
function togglePause(){if(!S||!S.run||S.state!='play')return;S.paused=!S.paused;$('pz').textContent=S.paused?TX.resume:TX.pause}
$('pz').onclick=togglePause;
$('snd').onclick=()=>{mute=!mute;$('snd').textContent=mute?TX.sndOff:TX.sndOn};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S&&S.run&&!S.paused&&S.state=='play')togglePause()});
document.addEventListener('keydown',e=>{if(e.key=='p'||e.key=='P')togglePause();else if(e.key=='m'||e.key=='M')$('snd').click();
  else if((e.key==' '||e.key=='Enter')&&(!S||!S.run)&&document.activeElement.tagName!='BUTTON'&&$('ovU').hidden){e.preventDefault();(started?restart:start)()}});

// ================= flow & menus =================
let started=false,shopFrom='ovS';
function start(){started=true;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}fit();newRun();for(const id of['ovS','ovO','ovU','ovP'])$(id).hidden=true;$('pz').textContent=TX.pause}
// ad break between games (AdSense H5 games ads). Without the ad library the game just restarts.
function restart(){const ok=window.adsbygoogle&&adsbygoogle.loaded===true&&typeof adBreak=='function';if(!ok||meta.plays%3){start();return}
  let done=false,shown=false;const go=()=>{if(done)return;done=true;start()};setTimeout(()=>{if(!shown)go()},2500);
  try{adBreak({type:'next',name:'restart',beforeAd(){shown=true;try{AC&&AC.suspend()}catch(e){}},afterAd(){try{AC&&AC.resume()}catch(e){}},adBreakDone:go})}catch(e){go()}}
$('go').onclick=start;$('re').onclick=restart;
function shop(from){shopFrom=from;$(from).hidden=true;renderShop();$('ovU').hidden=false}
function renderShop(){$('coinU').textContent=TX.coins+' '+meta.coins;
  $('upL').innerHTML=UPG.map(u=>{const l=ul(u.id),mx=l>=u.max,c=mx?0:u.cost[l];return`<div><b>${pt(u)[0]} <span>${TX.lv} ${l}/${u.max}</span></b><small>${pt(u)[1]}</small><button type="button" data-id="${u.id}" ${mx||meta.coins<c?'disabled':''}>${mx?TX.max:c+' '+TX.coinWord}</button></div>`}).join('')}
$('upL').onclick=e=>{const bt=e.target.closest('button');if(!bt)return;const u=UPG.find(x=>x.id==bt.dataset.id);if(!u)return;const l=ul(u.id);if(l>=u.max)return;const c=u.cost[l];if(meta.coins<c)return;
  meta.coins-=c;meta.up[u.id]=l+1;save();sfx('coin');renderShop();info()};
$('upB').onclick=()=>shop('ovS');$('upB2').onclick=()=>shop('ovO');$('upX').onclick=()=>{$('ovU').hidden=true;$(shopFrom).hidden=false};
function info(){$('startInfo').textContent=TX.startLine(best,meta.coins,meta.bestLabel)}
let last=null;
function gameOver(){S.dead=1;S.run=0;S.slow=1.2;sfx('over');banner(TX.over,'#ff4f6a',1.3);
  for(const b of S.b)if(!b.gone){burst(b.x,b.y,['#ff8a3f','#ff4f6a'],30,300);b.gone=1}
  const nb=S.score>best;if(nb)best=S.score;meta.plays++;const earned=S.coinsRun;meta.coins+=earned;S.coinsRun=0;
  const prog=S.loop*20+S.world*5+S.wave;if(prog>meta.bestW){meta.bestW=prog;meta.bestLabel=label()}save();
  last={score:S.score,label:label()};
  setTimeout(()=>{$('best').textContent=nb&&S.score>0?TX.newBest:TX.best+best.toLocaleString();$('earn').textContent=TX.coinsLine(meta.coins,earned);
    $('stats').innerHTML=[[TX.score,S.score.toLocaleString()],[TX.reached,label()],[TX.popped,S.popped],[TX.maxChain,S.maxChain],[TX.bosses,S.bosses],[TX.coinsGot,earned]].map(a=>`<div>${a[0]}<b>${a[1]}</b></div>`).join('');
    $('cpm').textContent='';$('cpt').hidden=true;$('ovO').hidden=false;$('re').focus();info()},1500)}
$('cp').onclick=async()=>{if(!last)return;const s=TX.share(last.score.toLocaleString(),last.label)+' '+location.href.split('#')[0];
  try{await navigator.clipboard.writeText(s);$('cpm').textContent=TX.copied}catch(e){$('cpm').textContent=TX.copyFail;$('cpt').value=s;$('cpt').hidden=false;$('cpt').select()}};
info();
if(/[?&]debug\b/.test(location.search))window.__bj={S:()=>S,meta:()=>meta,go:(w,v)=>{S.world=w;S.wave=v-1;S.toSpawn=0;S.b=[];S.boss=null;SCN=genScene(w);nextWave()}};
})();
