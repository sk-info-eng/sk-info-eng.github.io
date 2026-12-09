// Bomb Juggler — shared game script for /bomb-juggler/ (ja) and /bomb-juggler/en/ (en)
(()=>{
'use strict';
const JA=document.documentElement.lang=='ja';
const $=id=>document.getElementById(id);
const cv=$('cv'),cx0=cv.getContext('2d');let cx=cx0;
const W=480,H=800,DL=560,GND=745,VMAX=250,KICK=470;
let RNG=Math.random;const R=()=>RNG(),TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let VW=0,VH=0,SC=1,OX=0,OY=0,DPR=1;const PERF={cap:2,n:0,sum:0};
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const today=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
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
  hintFirst:'落ちてくる爆弾をタップ！',coinWord:'コイン',
  od:'OVERDRIVE!',odReady:'タップで必殺技！',streak:'連続',msClear:'MISSION CLEAR!',king:'キング爆弾！',
  chars:{hanabi:['花火師','必殺：8秒間、空をタップした場所が大爆発'],ninja:['忍者','必殺：7秒間スローモーション。キック力 +10%'],doc:['博士','必殺：全部の爆弾を打ち上げて一斉に大連鎖。導火線 +10%'],guard:['守護者','1回のミスを許すバリア付き。必殺：6秒間、街を完全ガード'],hime:['連鎖姫','連鎖の得点 +50%。必殺：7秒間、爆発の範囲が2倍']},
  locked:c=>`${c} コインで解放`,skull:'ドクロ！触っちゃダメ',crow:'カラスを撃退！',syn:'シナジー発動！',synHint:(a,n)=>`★ ${a} と組むと「${n}」`,throwT:'スロー！',
  modes:{story:['ストーリー','4ワールドとボス'],endless:['エンドレス','どこまで耐えられるか'],daily:['デイリー','日替わりルール']},dailyRule:'今日のルール：',dailyBest:'今日のベスト ',endBest:'エンドレス最高 ',skins:'花火スキン',
  rules:['落下が速い（+25%）','爆弾が全部「分裂爆弾」','ライフ1、そのかわり得点3倍','ずっと強風','タレットLv3から開始、爆弾が2倍','ドクロ爆弾が大量','キング爆弾だらけ'],
  skinN:{neon:'ネオン',sakura:'サクラ',gold:'黄金',star:'星屑',rainbow:'レインボー'},skinD:{neon:'定番のネオン花火',sakura:'爆弾が桜色に、花びらが舞う',gold:'黄金の爆弾、小判が降る',star:'夜空色の爆弾、星がきらめく',rainbow:'七色の花火と星'},sel:'使用中',use:'選ぶ',msTitle:'ミッション（達成でコイン）',
  ms:{chain5:'空で5連鎖を出す',chain8:'空で8連鎖を出す',clutch3:'CLUTCHを1回のプレイで3回',boss1:'ボスを倒す',pop60:'1回のプレイで空で60個爆発',w2:'ワールド2に到達',w3:'ワールド3に到達',od2:'必殺技を1回のプレイで2回使う',streak30:'ノーミスで30連続',king1:'キング爆弾を空で爆発させる',gold3:'金の爆弾を3個空で爆発'}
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
  hintFirst:'Tap the falling bombs!',coinWord:'coins',
  od:'OVERDRIVE!',odReady:'Tap for your special!',streak:'streak',msClear:'MISSION CLEAR!',king:'KING BOMB!',
  chars:{hanabi:['Fireworker','Special: for 8s, tapping the sky makes a big blast'],ninja:['Ninja','Special: 7s of slow motion. Kick +10%'],doc:['Professor','Special: launches every bomb for a giant chain. Fuses +10%'],guard:['Guardian','Starts with a shield that forgives one miss. Special: 6s full city guard'],hime:['Chain Princess','Chain points +50%. Special: 7s of double blast radius']},
  locked:c=>`Unlock for ${c} coins`,skull:"Skull! Don't touch",crow:'Crow down!',syn:'SYNERGY!',synHint:(a,n)=>`★ With ${a}: "${n}"`,throwT:'THROW!',
  modes:{story:['Story','4 worlds and bosses'],endless:['Endless','How long can you last?'],daily:['Daily','New rule every day']},dailyRule:"Today's rule: ",dailyBest:"Today's best ",endBest:'Endless best ',skins:'Firework skins',
  rules:['Bombs fall 25% faster','Every bomb is a split bomb','1 life, but points x3','Strong wind all the time','Start with Turret Lv3, double bombs','Lots of skull bombs','King bombs everywhere'],
  skinN:{neon:'Neon',sakura:'Sakura',gold:'Gold',star:'Stardust',rainbow:'Rainbow'},skinD:{neon:'Classic neon fireworks',sakura:'Pink bombs, falling petals',gold:'Golden bombs, raining coins',star:'Night-sky bombs, twinkling stars',rainbow:'Seven-color fireworks and stars'},sel:'Selected',use:'Select',msTitle:'Missions (earn coins)',
  ms:{chain5:'Get a 5-chain in the sky',chain8:'Get an 8-chain in the sky',clutch3:'3 CLUTCH saves in one run',boss1:'Beat a boss',pop60:'60 sky blasts in one run',w2:'Reach World 2',w3:'Reach World 3',od2:'Use your special twice in one run',streak30:'30 in a row with no hits',king1:'Blast a King Bomb in the sky',gold3:'Blast 3 gold bombs in the sky'}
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
  {id:'bolt',max:4,ja:['雷撃','空で爆発すると、近くの爆弾に雷が飛んで誘爆（確率 Lv×25%）'],en:['Lightning','Sky blasts may zap a nearby bomb (25% per level)']},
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
const CHARS=[{id:'hanabi',cost:0,c:'#ff4fd8',odT:8},{id:'ninja',cost:600,c:'#9dff4f',odT:7},{id:'guard',cost:800,c:'#ffd23f',odT:6},{id:'hime',cost:1000,c:'#ff7ab8',odT:7},{id:'doc',cost:1400,c:'#35e8ff',odT:.01}];
const SKINS=[{id:'neon',cost:0},{id:'sakura',cost:300,pal:['#ffb3d9','#fff','#ff7ab8','#ffd6ec'],sh:'petal',body:['#7a3a64','#2a0a20'],glow:'#ff7ab8'},{id:'gold',cost:500,pal:['#ffd23f','#fff3b0','#ffb800','#fff'],sh:'coin',body:['#ffe9a0','#6b4a00'],glow:'#ffd23f'},{id:'star',cost:650,pal:['#ffffff','#b8c8ff','#35e8ff','#fff3b0'],sh:'star',body:['#3a4a8a','#0a0e2a'],glow:'#b8c8ff'},{id:'rainbow',cost:900,sh:'star',body:['#5a4a8a','#120a2a'],glow:'#ff4fd8'}];
const SYN=[
  {id:'bigchain',a:'blast',b:'chain',ja:'大連鎖花火',en:'Mega chain'},
  {id:'fork',a:'bolt',b:'chain',ja:'分岐雷',en:'Forked lightning'},
  {id:'spread',a:'turret',b:'splash',ja:'拡散レーザー',en:'Spread laser'},
  {id:'regen',a:'shield',b:'heal',ja:'再生バリア',en:'Regen shield'},
  {id:'updraft',a:'shock',b:'float',ja:'上昇気流',en:'Updraft'},
  {id:'longj',a:'kick',b:'fuse',ja:'ロングジャグル',en:'Long juggle'},
];
const SYND={bigchain:['連鎖が続くほど爆発が大きくなる','Blasts grow with every chain step'],fork:['雷が2つに分かれて飛ぶ','Lightning forks to 2 targets'],spread:['タレットが2発撃ち、連射も速い','Turret fires twice, faster'],regen:['ウェーブごとにバリア +1（最大3）','+1 shield each wave (max 3)'],updraft:['爆風の押し上げ2倍、押された爆弾の導火線が伸びる','Double push, pushed bombs get longer fuses'],longj:['打ち上げるたび導火線 +0.35秒','Each kick adds 0.35s to the fuse']};
const MS={chain5:[5,60],chain8:[8,150],clutch3:[3,80],boss1:[1,120],pop60:[60,80],w2:[1,100],w3:[1,200],od2:[2,70],streak30:[30,90],king1:[1,100],gold3:[3,70]};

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
  x:{c:'#ff2a4a',r:19,kick:1,boom:50,pts:0},
  o:{c:'#8890a8',r:24,kick:.75,boom:0,pts:300,grav:1.1},
  k:{c:'#ffd23f',r:34,kick:.42,boom:175,pts:900,grav:.8},
  L:{c:'#ff7ab8',r:18,kick:1,boom:0,pts:0,grav:.45},
};
const POOL=[ // per world: types in play
  ['n','n','n','n','b','q'],
  ['n','n','n','b','h','s','p','a'],
  ['n','n','b','h','s','q','p','a','m','g'],
  ['n','n','b','h','s','q','p','a','m','g','i'],
];
const SKULL=[0,.04,.06,.08];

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
  else if(k=='fever'){noise(.6,.25,2500,1);[0,4,7,12,16,19,24].forEach((s,i)=>tone(392*2**(s/12),.25,'sawtooth',.05,0,i*.04));tone(80,.8,'sine',.25,40)}
  else if(k=='nova'){noise(1.4,.55,600);tone(55,1.2,'sine',.35,25);tone(1200,.6,'sawtooth',.05,200);[0,7,12,19,24].forEach((s,i)=>tone(262*2**(s/12),.6,'triangle',.07,0,.05+i*.05))}
  else if(k=='heat'){tone(220*2**(p/6),.18,'sawtooth',.045,440*2**(p/6))}
  else if(k=='hb'){tone(70,.12,'sine',.28,45);tone(62,.14,'sine',.22,40,.16)}
  else if(k=='trick'){[0,7,12].forEach((s,i)=>tone(988*2**(s/12),.12,'square',.035,0,i*.045))}
  else if(k=='freeze'){tone(2000,.3,'sine',.06,800);noise(.3,.08,6000,1)}}
// ---- adaptive music: layers join as the run heats up
const MUS={on:0,next:0,step:0,bar:0,g:null,timer:0};
// per-world songs: key, scale, chord roots per bar (semitones), 64-step lead (0-9,a,b = scale index, '.' = rest)
const SONGS=[
  {key:0,sc:[0,2,4,7,9],bars:[0,-3,-7,-5],bpm:126,wave:'square',
   lead:'4.6.7.6.4...2.4.5.4.2.0.2.......4.6.7.9.7.6.4...2.4.5.4.2.0.....'},
  {key:-2,sc:[0,2,4,7,9],bars:[0,-5,-3,-7],bpm:116,wave:'triangle',
   lead:'7...6.4.5...4.2.4...2.0.2.4.....7...9.7.6...4.5.4.2.0.2.0.......'},
  {key:3,sc:[0,2,4,7,9],bars:[0,-7,-3,-5],bpm:120,wave:'sine',
   lead:'9.7.9.a.9.7.6...7.6.4.6.4.2.....4.6.7.9.a.9.7...6.4.2.4.2.......'},
  {key:-3,sc:[0,3,5,7,10],bars:[0,-4,-2,-7],bpm:134,wave:'sawtooth',
   lead:'5.5.7.5.4.2.4...5.7.9.7.5.......7.7.9.a.9.7.5.4.2.4.5.4.2.......'},
];
const PROG=[[0,7,12],[-3,4,9],[-7,0,5],[-5,2,7]];
function mt(f,d,type,v,t,dest){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(dest);o.start(t);o.stop(t+d+.03)}
function mn(d,v,fq,t,dest,hp){if(!NB){NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const a=NB.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}const n=AC.createBufferSource();n.buffer=NB;const f=AC.createBiquadFilter();f.type=hp?'highpass':'lowpass';f.frequency.value=fq;const g=AC.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);n.connect(f).connect(g).connect(dest);n.start(t,Math.random()*1.4,d+.05)}
function musLevel(){if(!S||!S.run)return -1;if(S.fvT>0)return 4;if(S.boss)return 3;return S.streak>=25||S.odT>0?3:S.streak>=10?2:1}
function musTick(){if(!AC||!S||!S.run||S.paused||S.state!='play'){MUS.next=0;return}
  if(!MUS.g){MUS.g=AC.createGain();MUS.g.connect(AC.destination)}MUS.g.gain.value=mute?0:.55;
  const lv=musLevel(),SG=SONGS[SCN?SCN.w:0],bpm=SG.bpm+(lv>=4?22:lv>=3?10:0),st=60/bpm/4;if(!MUS.next||MUS.next<AC.currentTime-.2)MUS.next=AC.currentTime+.05;
  while(MUS.next<AC.currentTime+.12){const t=MUS.next,i=MUS.step%16,bar=(MUS.step>>4)%4,cr=SG.bars[bar]+SG.key,ch=[cr,cr+7,cr+12],root=110*2**(cr/12),D=MUS.g;
    const lc=SG.lead[MUS.step%64];if(lc&&lc!='.'){const d=parseInt(lc,36),f=262*2**((SG.key+SG.sc[d%5]+12*Math.floor(d/5))/12);mt(f,st*2.2,SG.wave,SG.wave=='sawtooth'||SG.wave=='square'?.03:.06,t,D);if(lv>=3)mt(f*2,st*1.6,'triangle',.025,t,D)}
    else if(lv>=2&&i%2==0)mt(262*2**((SG.key+SG.sc[(MUS.step*3)%5])/12)*2,st*.7,'sine',.018,t,D);
    if(i%4==0)mt(root,st*3.5,'triangle',.11,t,D);if(i%8==6)mt(root*1.5,st*1.5,'triangle',.07,t,D);
    if(lv>=2){if(i%4==0){mt(150,.12,'sine',.28,t,D);mt(60,.15,'sine',.22,t,D)}if(i%2==1)mn(.03,.05,7000,t,D,1)}
    if(lv>=3){const arp=[0,1,2,1][i%4],o=i%8<4?2:4;mt(220*2**(ch[arp]/12)*o/2,st*.9,'square',.026,t,D);if(i%8==4)mn(.12,.12,1800,t,D)}
    if(lv>=4){mt(440*2**(ch[(i*2)%3]/12)*2,st*.6,'sawtooth',.02,t,D);if(i%4==2)mn(.05,.07,9000,t,D,1)}
    MUS.next+=st;MUS.step++}}
setInterval(musTick,30);
const vib=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

// ================= persistence =================
let best=0,meta={plays:0,coins:0,up:{},bestW:0,bestLabel:'',chars:['hanabi'],char:'hanabi',ms:[],tut:0,skins:['neon'],skin:'neon',mode:'story',endBest:0,daily:{d:0,best:0}};
try{best=+localStorage.getItem('bombJugglerBest')||0;const m=JSON.parse(localStorage.getItem('bombJugglerMeta')||'null');
  if(m&&typeof m=='object')meta={plays:+m.plays||0,coins:Math.max(0,Math.floor(+m.coins||0)),up:m.up&&typeof m.up=='object'?m.up:{},bestW:+m.bestW||0,bestLabel:typeof m.bestLabel=='string'?m.bestLabel:'',chars:Array.isArray(m.chars)?m.chars.filter(c=>CHARS.some(x=>x.id==c)):['hanabi'],char:CHARS.some(x=>x.id==m.char)?m.char:'hanabi',ms:Array.isArray(m.ms)?m.ms.filter(k=>MS[k]):[],tut:m.tut?1:0,skins:Array.isArray(m.skins)?m.skins.filter(k=>SKINS.some(x=>x.id==k)):['neon'],skin:SKINS.some(x=>x.id==m.skin)?m.skin:'neon',mode:['story','endless','daily'].includes(m.mode)?m.mode:'story',endBest:+m.endBest||0,daily:m.daily&&typeof m.daily=='object'?{d:+m.daily.d||0,best:+m.daily.best||0}:{d:0,best:0}}}catch(e){}
if(!meta.skins.includes('neon'))meta.skins.unshift('neon');if(!meta.skins.includes(meta.skin))meta.skin='neon';
if(!meta.chars.includes('hanabi'))meta.chars.unshift('hanabi');if(!meta.chars.includes(meta.char))meta.char='hanabi';
function fillMs(){const pool=Object.keys(MS).filter(k=>!meta.ms.includes(k));while(meta.ms.length<3&&pool.length)meta.ms.push(pool.splice(R()*pool.length|0,1)[0])}fillMs();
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
function newRun(){const mode=meta.mode,rule=mode=='daily'?today()%7:-1;RNG=mode=='daily'?mulberry(today()):Math.random;const hpMax=rule==2?1:3+ul('hp');
  S={b:[],pt:[],tx:[],rings:[],q:[],lasers:[],score:0,disp:0,hp:hpMax,hpMax,shield:ul('sh'),world:0,wave:0,loop:0,
    toSpawn:0,spawnT:0,gap:0,state:'play',run:1,paused:0,t:0,shake:0,flash:0,red:0,slow:0,ban:null,sub:null,
    popped:0,maxChain:0,bosses:0,coinsRun:0,chainId:0,chains:{},dead:0,perk:{},rerolls:ul('rr'),boss:null,ev:null,wind:0,turretT:0,first:1,cleared:0,char:meta.char,od:0,odT:0,odUses:0,streak:0,bestStreak:0,cnt:{clutch:0,king:0,gold:0},msDone:[],mode,rule,et:0,nextPerk:40,syn:{},en:[],crowT:8,drag:null,fv:0,fvT:0,tut:meta.tut||mode!='story'?-1:0,hbT:0,pop:0,hs:0,zoom:0,zx:240,zy:400,tricks:0,kl:[],trk:[]};
  if(ul('tu'))S.perk.turret=1;if(rule==4)S.perk.turret=3;if(S.char=='guard')S.shield++;
  SCN=genScene(0);if(mode=='story')nextWave();else{S.toSpawn=1e9;S.total=0;S.spawnT=1.5;if(rule==3)S.wind=70;banner(mode=='daily'?TX.dailyRule+TX.rules[rule]:TX.modes.endless[0],'#35e8ff',.7);if(mode=='daily')S.sub={s:TX.dailyRule+TX.rules[rule],life:4}}}
const P=id=>S?S.perk[id]||0:0;
const diff=()=>S.mode!='story'?1+S.et/14:S.loop*22+S.world*5+S.wave;
function cfg(){const d=diff();return{count:Math.round(4+d*1.3),iv:Math.max(.42,1.9-d*.06),fuse:Math.max(2.5,5.6-d*.08)*(1+P('fuse')*.12+(S&&S.char=='doc'?.1:0)),grav:Math.min(1.35,.82+d*.022)*(1-P('float')*.1)*(S&&S.rule==0?1.25:1)}}
function label(){if(S.mode!='story'){const t=S.et|0;return `${t/60|0}:${String(t%60).padStart(2,'0')}`}return `${S.loop?S.loop+1+'-':''}${S.world+1}-${S.wave}`}
function nextWave(){S.wave++;if(S.wave>5){S.wave=1;S.world++;if(S.world>3){S.world=0;S.loop++;S.sub={s:TX.loop(S.loop+1),life:3}}SCN=genScene(S.world)}
  S.ev=null;S.wind=0;S.gap=0;S.cleared=0;checkMs();
  if(S.wave==5){S.toSpawn=0;startBoss();return}
  const c=cfg();S.toSpawn=c.count;S.total=c.count;S.spawnT=1.4;
  if((S.world>0||S.loop>0)&&S.wave>1&&R()<.3){const e=['meteor','gold','wind','fog'][R()*4|0];S.ev=e;S.sub={s:TX.events[e],life:3};sfx('event');
    if(e=='meteor'){S.toSpawn=S.total=Math.round(c.count*1.6)}if(e=='wind')S.wind=(R()<.5?-1:1)*(50+diff()*2)}
  banner(`${TX.worlds[S.world]}  ${label()}`,'#35e8ff',.8)}
function spawn(t,x,y,vx,vy,fuse){const c=cfg();if(!t){const wi=S.mode=='story'?Math.min(3,S.world+(S.loop?3:0)):Math.min(3,Math.floor(S.et/45));const pool=POOL[wi];t=pool[R()*pool.length|0];
    if(S.ev=='meteor')t='t';else if(S.ev=='gold'&&R()<.45)t='c';else if(R()<(S.rule==5?.22:SKULL[wi]))t='x';else if(wi>=1&&R()<.07)t='o';else if(R()<.04)t='c';
    if(S.rule==1&&t!='x')t='s';if(S.rule==6&&R()<.25)t='k'}
  const T=TY[t];const f=t=='o'?1e9:fuse||(t=='q'?c.fuse*.6:t=='t'?c.fuse*.8:t=='k'?c.fuse*1.5:c.fuse)*(.9+R()*.25);
  const b={t,x:x??30+R()*(W-60),y:y??-30,vx:vx??(R()-.5)*60,vy:vy??30+R()*30,r:T.r,fuse:f,mf:f,j:0,rot:R()*TAU,sq:0,beep:0,shell:t=='a'?1:0,chute:t=='p'?1:0,frz:0,ph:R()*TAU,hits:t=='o'?2:0};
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
      S.boss=null;S.bosses++;checkMs();for(const b of S.b)if(!b.gone&&b.t!='L')S.q.push({t:.1+R()*.5,b,cid:++S.chainId,free:1});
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
function hitstop(t,z,x,y){S.hs=Math.max(S.hs,t);if(z>S.zoom){S.zoom=z;S.zx=x;S.zy=y}}
function banner(s,c,big=1){S.ban={s,c,life:1.5,big}}
function txt(x,y,s,c,z=20){if(S.tx.length>40)S.tx.shift();S.tx.push({x,y,s,c,z,life:1,vy:-60})}
function burst(x,y,c,n,sp,o={}){for(let i=0;i<n;i++){if(S.pt.length>700)S.pt.shift();const a=R()*TAU,v=(o.even?.85+R()*.15:.2+R())*sp;S.pt.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:(o.life||.8)*(.6+R()*.6),ml:o.life||.8,c:Array.isArray(c)?c[R()*c.length|0]:c,r:(o.r||2.2)*(.6+R()*.8),g:o.g??120,drag:o.drag??.96,tr:o.tr,sh:o.sh,a:R()*TAU})}}
function ring(x,y,c,max,w=6,life=.45){S.rings.push({x,y,c,r:4,max,life,ml:life,w})}
const coinMult=()=>(1+P('greed')*.25)*(1+ul('cn')*.2);
function addCoins(n,x,y){if(n<=0)return;S.coinsRun+=n;txt(x,y+24,'+'+n+' '+TX.coinWord,'#ffb800',15);sfx('coin')}

// ================= actions =================
function kick(b,fromX,power=1,silent){const T=TY[b.t];
  if(b.t=='o'){if(b.knock)return;b.hits--;b.sq=1;sfx('clank');S.shake=Math.max(S.shake,7);vib(30);
    if(b.hits>0){b.vy=-230;b.vx*=.4;burst(b.x,b.y,['#c0c8e0','#fff'],16,240,{life:.4,g:300});txt(b.x,b.y-b.r-10,JA?'ゴンッ！ あと1回':'CLANG! 1 more','#c0c8e0',16);return}
    b.knock=1;b.vy=-1150;b.vx=(b.x<W/2?-1:1)*(300+R()*120);const pts=Math.round(TY.o.pts*(diff()+1)*streakMult());S.score+=pts;S.streak++;
    txt(b.x,b.y-b.r-10,(JA?'ホームラン！ +':'HOME RUN! +')+pts,'#ffd23f',20);burst(b.x,b.y,['#ffd23f','#fff','#c0c8e0'],46,420,{life:.6});ring(b.x,b.y,'#fff',90,6,.35);addCoins(Math.round(2*coinMult()),b.x,b.y);sfx('clear');return}
  if(b.shell){b.shell=0;b.vy=Math.min(b.vy,-160);sfx('clank');burst(b.x,b.y,'#c0c8e0',14,220,{life:.4,g:300});txt(b.x,b.y-b.r-8,JA?'パキッ':'CRACK','#c0c8e0',14);b.sq=1;return}
  if(b.chute){b.chute=0;txt(b.x,b.y-b.r-8,'!','#9dff4f',16)}
  if(b.y>DL-8&&S)b.clutch=1;
  b.j++;const kp=KICK*T.kick*(1+P('kick')*.1+ul('kk')*.05+(S.char=='ninja'?.1:0))*(1+Math.min(.15,b.j*.02))*power;
  b.vy=-kp;b.vx=clamp((b.x-fromX)*7+b.vx*.3,-220,220);b.sq=1;if(S.syn.longj)b.fuse=Math.min(b.mf+1,b.fuse+.35);
  if(!silent){sfx('kick',b.j);vib(10)}burst(b.x,b.y+b.r,['#fff',T.c],10,160,{life:.35,g:300});ring(b.x,b.y,T.c,b.r+22,3,.25);
  const h=heat(b);if(h>=2&&b.t!='L'){const H=HEAT[h];txt(b.x,b.y-b.r-12,h>=5?'MAX!':h==4?(JA?'あと1回でSUPERNOVA！':'1 more: SUPERNOVA!'):H.ja,H.c,15+h*2);sfx('heat',h);ring(b.x,b.y,H.c,b.r+30+h*6,3+h,.3);if(h>=4)S.shake=Math.max(S.shake,3+h)}
  if(!silent)trickKick(b)}
// ---- tricks: style moves feed the fever gauge
function trick(name,x,y,c='#35e8ff',fv=.07){S.tricks++;S.cnt.trick=(S.cnt.trick||0)+1;const pts=Math.round(150*(diff()+1)*streakMult()*(S.fvT>0?3:1));S.score+=pts;
  if(S.fvT<=0){S.fv=Math.min(1,S.fv+fv);if(S.fv>=1)startFever()}S.trk.push({s:name,c,life:1.6});if(S.trk.length>4)S.trk.shift();txt(x,y,name+' +'+pts.toLocaleString(),c,17);sfx('trick')}
function tutStep(n){if(S.tut==n){S.tut++;sfx('pick');if(S.tut>=4){S.tut=-1;meta.tut=1;save();banner(JA?'準備完了！':'READY!','#9dff4f',.8)}}}
function trickKick(b){if(b.j>=2)tutStep(1);if(heat(b)>=3)tutStep(2);const now=S.t;S.kl=S.kl.filter(k=>now-k.t<.28&&k.b!==b);S.kl.push({t:now,b});
  if(S.kl.length==2)trick(JA?'ダブル':'DOUBLE',b.x,b.y-50,'#9dff4f',.035);else if(S.kl.length==3)trick(JA?'トリプル！':'TRIPLE!',b.x,b.y-50,'#ffd23f',.12);else if(S.kl.length>=4)trick(JA?'千手観音！！':'THOUSAND HANDS!!',b.x,b.y-50,'#ff4fd8',.18);
  if(b.y>DL-8)trick(JA?'ギリギリ！':'CLUTCH!',b.x,b.y-60,'#ff4f6a',.08);b.sky=0}
function msProg(k){const [goal]=MS[k];if(!S)return 0;
  return k=='chain5'||k=='chain8'?S.maxChain:k=='clutch3'?S.cnt.clutch:k=='boss1'?S.bosses:k=='pop60'?S.popped:k=='w2'?(S.world>=1||S.loop?1:0):k=='w3'?(S.world>=2||S.loop?1:0):k=='od2'?S.odUses:k=='streak30'?S.bestStreak:k=='king1'?S.cnt.king:k=='gold3'?S.cnt.gold:0}
function checkMs(){if(!S||S.dead)return;for(const k of meta.ms){if(S.msDone.includes(k))continue;if(msProg(k)>=MS[k][0]){S.msDone.push(k);const c=MS[k][1];S.coinsRun+=c;S.sub={s:TX.msClear+' '+TX.ms[k]+' +'+c+' '+TX.coinWord,life:3};sfx('clear')}}}
const ODB={x:44,y:GND+28,r:24};
function odActive(){return S.odT>0}
function activateOD(){if(S.od<1||S.odT>0||S.state!='play')return;S.od=0;S.odUses++;const ch=CHARS.find(c=>c.id==S.char);
  banner(TX.od,ch.c,1.4);S.flash=.4;S.shake=14;sfx('fever');vib(120);burst(ODB.x,ODB.y,[ch.c,'#fff'],60,500,{life:.8});
  const cd=CHARS.find(c=>c.id==S.char);if(S.char!='doc')S.odT=cd.odT;
  else{S.odT=.01;S.slow=1;const cid=++S.chainId;for(const b of S.b){if(b.gone||b.t=='L'||b.t=='o')continue;b.shell=0;b.chute=0;b.j++;b.vy=-480-R()*120;b.vx=(W/2-b.x)*1.1+(R()-.5)*60;b.fuse=1.1+R()*.45;b.mf=Math.max(b.mf,b.fuse)}
    for(let i=0;i<20;i++)S.pt.push({x:R()*W,y:GND,vx:0,vy:-600-R()*300,life:.6,ml:.6,c:'#35e8ff',r:2,g:0,drag:1,tr:1})}
  checkMs()}
function skyBlast(x,y){const f={t:'n',x,y,j:2,r:1,gone:0,rm:1.25};explode(f,++S.chainId,1)}
function swipe(x,y){const d=S&&S.drag;if(!d||d.done||d.b.gone)return;const dx=x-d.x,dy=y-d.y,L=Math.hypot(dx,dy);if(L<28)return;if(performance.now()-d.t>350){S.drag=null;return}
  d.done=1;tutStep(3);const b=d.b,sp=KICK*1.05;b.vx=dx/L*sp;b.vy=dy/L*sp;b.thrown=1.2;txt(b.x,b.y-b.r-14,TX.throwT,'#35e8ff',16);sfx('split');
  for(let i=0;i<8;i++)S.pt.push({x:b.x,y:b.y,vx:-dx/L*200+(R()-.5)*80,vy:-dy/L*200+(R()-.5)*80,life:.3,ml:.3,c:'#35e8ff',r:2,g:0,drag:.9,tr:1})}
function killCrow(e){e.dead=1;S.score+=Math.round(400*(diff()+1));txt(e.x,e.y,TX.crow,'#fff',18);burst(e.x,e.y,['#2a2238','#555','#fff'],30,260,{life:.6,g:200});sfx('clank');vib(20);addCoins(Math.round(3*coinMult()),e.x,e.y);
  if(e.carry&&!e.carry.gone){const b=e.carry;b.carried=null;kick(b,b.x,1,1)}e.carry=null}
function updCrows(dt){if(S.state!='play')return;const allow=S.mode=='story'?(S.world>=1||S.loop>0)&&!S.boss:S.et>50;
  if(allow){S.crowT-=dt;if(S.crowT<=0){S.crowT=9+R()*8-Math.min(5,diff()*.1);const dir=R()<.5?1:-1;S.en.push({x:dir>0?-30:W+30,y:140+R()*220,vx:dir*(70+R()*40),vy:0,carry:null,t:0})}}
  for(const e of S.en){if(e.dead)continue;e.t+=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;
    if(!e.carry){for(const b of S.b){if(b.gone||b.carried||b.t=='x'||b.t=='k'||b.t=='L'||b.t=='o')continue;if(Math.hypot(b.x-e.x,b.y-e.y)<b.r+16){e.carry=b;b.carried=e;e.vy=70;e.vx*=.8;sfx('beep');txt(e.x,e.y-24,JA?'盗まれた！':'Stolen!','#ff4f6a',14);break}}}
    else{const b=e.carry;if(b.gone){e.carry=null}else{b.x=e.x;b.y=e.y+22;b.vx=e.vx;b.vy=e.vy;if(e.y>DL-30){b.carried=null;e.carry=null;e.vy=-120}}}
    if(e.x<-60||e.x>W+60||e.y<-60)e.dead=1}
  S.en=S.en.filter(e=>!e.dead)}
function drawCrows(){for(const e of S.en){cx.save();cx.translate(e.x,e.y);cx.scale(e.vx<0?-1:1,1);const f=Math.sin(e.t*16)*.6;
  cx.fillStyle='#1a1426';cx.beginPath();cx.ellipse(0,0,16,9,0,0,TAU);cx.fill();
  cx.beginPath();cx.moveTo(-4,-2);cx.lineTo(-14,-16*Math.cos(f)-4);cx.lineTo(6,-3);cx.fill();cx.beginPath();cx.moveTo(-4,2);cx.lineTo(-12,10*Math.cos(f)+4);cx.lineTo(6,3);cx.fill();
  cx.beginPath();cx.arc(14,-4,7,0,TAU);cx.fill();cx.fillStyle='#ffd23f';cx.beginPath();cx.moveTo(19,-5);cx.lineTo(27,-2);cx.lineTo(19,0);cx.fill();cx.fillStyle='#ff4f6a';cx.fillRect(15,-7,3,3);
  cx.strokeStyle='rgba(255,79,106,.8)';cx.lineWidth=2;cx.beginPath();cx.arc(0,0,24,0,TAU);cx.stroke();cx.restore()}}
function tapAt(x,y){if(!S||!S.run||S.paused||S.state!='play')return;let hit=null,bd=1e9;
  if(S.od>=1&&!odActive()&&Math.hypot(x-ODB.x,y-ODB.y)<ODB.r+16){activateOD();return}
  for(const b of S.b){if(b.gone)continue;const d=Math.hypot(b.x-x,b.y-y);if(d<b.r+26&&d<bd){bd=d;hit=b}}
  for(const e of S.en){if(!e.dead&&Math.hypot(e.x-x,e.y-y)<30&&(!hit||Math.hypot(e.x-x,e.y-y)<bd)){killCrow(e);return}}
  if(!hit){if(odActive()&&S.char=='hanabi'&&y<DL){skyBlast(x,y);S.first=0}else ring(x,y,'rgba(255,255,255,.5)',26,2,.25);return}S.first=0;
  if(hit.t=='x'){hit.gone=1;burst(hit.x,hit.y,['#ff2a4a','#fff'],40,300,{life:.6});banner(TX.skull,'#ff2a4a',.9);const keep=S.shield;S.shield=0;cityHit(hit);S.shield=keep;return}
  if(hit.t=='L'){hit.gone=1;burst(hit.x,hit.y,['#ff7ab8','#fff'],40,300,{life:.7});if(S.hp<S.hpMax){S.hp++;banner(TX.heart,'#ff7ab8',.8)}else{const p=500*(diff()+1);S.score+=p;txt(hit.x,hit.y,'+'+p,'#ff7ab8',22)}sfx('heart');vib(30);return}
  if(hit.t=='s'&&!hit.split){hit.split=1;sfx('split');burst(hit.x,hit.y,'#ff4fd8',18,260);
    for(const s of[-1,1])spawn('n',hit.x+s*12,hit.y,s*140+hit.vx*.3,-KICK*.85,hit.fuse);hit.gone=1;return}
  kick(hit,x);tutStep(0);S.drag={b:hit,x,y,t:performance.now(),done:0};
  if(P('splash'))for(const o of S.b){if(o===hit||o.gone||o.t=='L')continue;if(Math.hypot(o.x-hit.x,o.y-hit.y)<45+P('splash')*25)kick(o,hit.x,.85,1)}}
const HEAT=[null,null,{c:'#ffd23f',ja:'WARM',en:'WARM'},{c:'#ff8a3f',ja:'HOT!',en:'HOT!'},{c:'#ff4f6a',ja:'BLAZING!!',en:'BLAZING!!'},{c:'#ffffff',ja:'SUPERNOVA!!!',en:'SUPERNOVA!!!'}];
const heat=b=>Math.min(5,b.j||0);
const PAL={n:['#35e8ff','#9dff4f','#fff'],b:['#ffd23f','#fff','#ff8a3f'],q:['#ff4f6a','#ffd23f','#fff'],h:['#c9d2ff','#fff','#35e8ff'],s:['#ff4fd8','#fff','#a66bff'],p:['#9dff4f','#fff','#35e8ff'],a:['#ffffff','#c0c8e0','#35e8ff'],m:['#a66bff','#ff4fd8','#fff'],g:['#e0e8ff','#a66bff','#fff'],i:['#7fd8ff','#fff','#c9f4ff'],c:['#ffb800','#ffd23f','#fff'],t:['#ff8a3f','#ffd23f','#fff'],k:['#ffd23f','#ff4fd8','#35e8ff','#fff','#9dff4f']};
function explode(b,cid,free){if(b.gone||b.t=='o')return;b.gone=1;const T=TY[b.t];
  if(b.t=='L'){burst(b.x,b.y,'#ff7ab8',20,200);return}
  if(b.t=='x'){burst(b.x,b.y,['#ff2a4a','#2a0610'],24,200,{life:.5});return}
  if(b.y>DL&&!free){cityHit(b);return}
  S.popped++;const ch=S.chains[cid]||(S.chains[cid]={n:0,pts:0,x:b.x,y:b.y,t:0});ch.n++;ch.t=0;
  const rad=T.boom*(1+P('blast')*.18+ul('bl')*.06)*(b.rm||1)*(odActive()?(S.char=='hime'?2:1.4):1)*(S.syn.bigchain?1+Math.min(.6,(ch.n-1)*.1):1)*(S.fvT>0?1.7:1)*(1+heat(b)*.12)*(heat(b)>=5?1.35:1);
  if(heat(b)>=5&&!b.rm){banner('SUPERNOVA!!!','#fff',1.1);sfx('nova');S.flash=.6;S.shake=22;hitstop(.13,.14,b.x,b.y);vib(160);if(S.fvT<=0){S.fv=Math.min(1,S.fv+.3);if(S.fv>=1)startFever()}S.cnt.nova=(S.cnt.nova||0)+1;
    for(let i=0;i<90;i++){const a=i/90*TAU*3,v=120+i*6;S.pt.push({x:b.x,y:b.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1.3,ml:1.3,c:`hsl(${i*12%360},100%,70%)`,r:3,g:30,drag:.96,tr:1})}ring(b.x,b.y,'#fff',rad*1.8,14,.7)}
  else if(heat(b)>=4)hitstop(.06,.06,b.x,b.y);
  if(S.fvT>0){ring(b.x,b.y,`hsl(${R()*360|0},100%,65%)`,rad*1.5,8,.5);S.shake=Math.max(S.shake,8)}
  if(!b.rm){S.streak++;S.bestStreak=Math.max(S.bestStreak,S.streak);if(!odActive())S.od=Math.min(1,S.od+.022+ch.n*.004);if(S.od>=1&&!S.odRdy){S.odRdy=1;sfx('heart');S.sub={s:TX.odReady,life:2.5}}
    if(b.t=='k')S.cnt.king++;if(b.t=='c')S.cnt.gold++;if(b.clutch)S.cnt.clutch++}
  const sm=streakMult()*(odActive()?2:1)*(S.fvT>0?3:1);
  const hb=1+Math.max(0,(DL-b.y)/DL)*1.5;const pts=Math.round(T.pts*(diff()+1)*.5*Math.max(1,b.j)*ch.n*(1+P('chain')*.3+(S.char=='hime'?.5:0))*hb*sm*(S.rule==2?3:1));S.score+=pts;ch.pts+=pts;S.pop=Math.min(.45,S.pop+Math.min(.25,pts/20000+.03));
  S.maxChain=Math.max(S.maxChain,ch.n);
  const cn=b.rm?0:Math.round((b.t=='c'?10:b.t=='k'?25:1+Math.floor(ch.n/2))*coinMult());if(cn)addCoins(cn,b.x,b.y);
  const sk=SKINS.find(k=>k.id==meta.skin);const pal=meta.skin=='rainbow'||S.fvT>0?[0,1,2,3].map(()=>`hsl(${R()*360|0},100%,65%)`):sk&&sk.pal?sk.pal:PAL[b.t]||PAL.n;
  burst(b.x,b.y,pal,b.t=='b'?110:70,rad*3.3,{even:1,life:1,g:60,drag:.94,r:2.4,tr:1});if(sk&&sk.sh)burst(b.x,b.y,pal,26,rad*2.2,{life:1.4,g:sk.sh=='petal'?50:110,drag:.95,r:sk.sh=='petal'?4:3.4,sh:sk.sh});burst(b.x,b.y,'#fff',14,140,{life:.25});
  ring(b.x,b.y,pal[0],rad,8);ring(b.x,b.y,'#fff',rad*.6,3,.25);
  S.shake=Math.max(S.shake,5+ch.n*1.5);S.flash=Math.max(S.flash,.05+Math.min(.2,ch.n*.03));sfx('boom',ch.n*2);sfx('crack');vib(ch.n>1?25:12);
  txt(b.x,b.y-10,'+'+pts.toLocaleString(),ch.n>=3?'#ffd23f':'#fff',Math.min(34,16+ch.n*3));
  if(ch.n>=2)txt(b.x,b.y+22,'CHAIN ×'+ch.n,pal[0],18+Math.min(16,ch.n*2));
  hurtBoss(b.x,b.y,rad,ch.n);
  if(b.clutch){const cb=Math.round(pts*.5)+200*(diff()+1);S.score+=cb;txt(b.x,b.y-40,'CLUTCH! +'+cb.toLocaleString(),'#9dff4f',20);addCoins(Math.round(2*coinMult()),b.x,b.y-20)}
  if(b.t=='i'){sfx('freeze');ring(b.x,b.y,'#c9f4ff',rad*2.2,4,.6)}
  if(P('bolt')&&!b.rm&&R()<P('bolt')*.25){const tg=S.b.filter(o=>!o.gone&&o!==b&&o.t!='x'&&o.t!='L'&&o.t!='o'&&o.y<DL&&Math.hypot(o.x-b.x,o.y-b.y)<200).sort((u,v)=>Math.hypot(u.x-b.x,u.y-b.y)-Math.hypot(v.x-b.x,v.y-b.y)).slice(0,S.syn.fork?2:1);
    for(const o of tg){S.q.push({t:.12,b:o,cid,free});S.lasers.push({x1:b.x,y1:b.y,x2:o.x,y2:o.y,life:.25,c:'#ffd23f',zz:1});sfx('laser')}}
  if(b.t=='k'){banner(TX.king,'#ffd23f',1.3);S.flash=.35;S.slow=Math.max(S.slow,.6);burst(b.x,b.y,PAL.k,160,700,{even:1,life:1.3,g:40,r:3,tr:1})}
  checkMs();
  for(const o of S.b){if(o.gone||o===b)continue;const d=Math.hypot(o.x-b.x,o.y-b.y)||1;
    if(d<rad+o.r){if(o.t=='L')continue;if(o.t=='o'){if(!o.knock){o.vy=Math.min(o.vy,-320);o.vx+=(o.x-b.x)/d*160}continue}S.q.push({t:.07,b:o,cid,free})}
    else if(b.t=='m'&&d<rad*2.8){const k=1-d/(rad*2.8);o.vx+=(b.x-o.x)/d*260*k;o.vy+=(b.y-o.y)/d*260*k-80*k}
    else if(d<rad*2.2){const k=1-d/(rad*2.2);o.vy=Math.min(o.vy,o.vy-260*k*(1+P('shock')*.5)*(S.syn.updraft?2:1));if(S.syn.updraft&&o.t!='x')o.fuse=Math.min(o.mf+1,o.fuse+.3);o.vx+=(o.x-b.x)/d*120*k;if(b.t=='i')o.frz=2}}}
function cityHit(b){if(S.dead)return;
  if(S.odT>0&&S.char=='guard'){ring(b.x,DL,'#ffd23f',200,10,.6);burst(b.x,DL,['#ffd23f','#fff'],40,300,{life:.5});sfx('shield');return}
  if(S.shield>0){S.shield--;sfx('shield');banner(TX.shield,'#35e8ff',.8);ring(b.x,GND,'#35e8ff',220,10,.7);burst(b.x,DL+20,['#35e8ff','#fff'],50,300,{life:.6});S.shake=10;return}
  S.hp--;S.streak=0;S.shake=22;S.red=.6;sfx('city');vib(200);banner(TX.hit,'#ff4f6a',.9);
  burst(b.x,Math.min(b.y,GND-10),['#ff8a3f','#ff4f6a','#ffd23f'],90,420,{life:1,g:260});ring(b.x,b.y,'#ff4f6a',180,12,.6);
  for(const p of SCN.parts)if(Math.abs(p.x+p.w/2-b.x)<90){p.dmg=1;p.win=p.win.filter(()=>R()<.5)}SCN.ver++;
  if(S.hp<=0)gameOver()}
const streakMult=()=>1+Math.min(4,Math.floor(S.streak/10)*.5);
function startFever(){S.fv=0;S.fvT=6;hitstop(.1,.1,240,400);banner('FEVER!!','#ff4fd8',1.7);S.sub={s:JA?'スロー＆巨大爆発＆得点3倍！':'Slow-mo, giant blasts, points x3!',life:2.5};S.flash=.55;S.shake=18;sfx('fever');vib(220);
  for(let i=0;i<5;i++)ring(W/2,400,`hsl(${i*70},100%,65%)`,240+i*60,10,.6+i*.1)}
function finishChain(ch){if(ch.n>=5)hitstop(.05+Math.min(.07,ch.n*.006),Math.min(.12,ch.n*.012),ch.x,ch.y);if(ch.n>=2&&S.fvT<=0&&!S.dead){S.fv=Math.min(1,S.fv+(ch.n-1)*.06);if(S.fv>=1)startFever()}
  if(ch.n>=4){const L=ch.n>=10?['DOPAMINE!!!','#ff4fd8']:ch.n>=7?['INSANE!!','#ffd23f']:ch.n>=5?['AMAZING!','#9dff4f']:['GREAT!','#35e8ff'];banner(L[0],L[1],1+Math.min(.5,ch.n/20));S.slow=Math.max(S.slow,.5);sfx('clear')}
  if(ch.n>=6-P('medic')&&S.hp<S.hpMax&&!S.dead){S.hp++;txt(ch.x,ch.y+50,'+1 LIFE','#ff7ab8',24);sfx('heart')}}

// ================= perk pick =================
let offer=[];
function perkPick(){S.state='pick';const pool=PERKS.filter(p=>P(p.id)<p.max&&!(p.id=='heal'&&S.hp>=S.hpMax));
  const n=3+ul('ch');offer=[];const tmp=pool.slice();while(offer.length<n&&tmp.length)offer.push(tmp.splice(R()*tmp.length|0,1)[0]);
  if(!offer.length){S.state='play';if(S.mode=='story')nextWave();return}
  $('pkL').innerHTML=offer.map((p,i)=>{const sy=SYN.filter(q=>(q.a==p.id&&P(q.b))||(q.b==p.id&&P(q.a))).filter(q=>!S.syn[q.id]).map(q=>{const other=PERKS.find(x=>x.id==(q.a==p.id?q.b:q.a));return`<em>${TX.synHint(pt(other)[0],JA?q.ja:q.en)}</em>`}).join('');return`<button type="button" data-i="${i}"><b>${pt(p)[0]}</b><small>${pt(p)[1]}</small>${sy}<span>${TX.lv} ${P(p.id)} → ${P(p.id)+1}</span></button>`}).join('');
  $('pkR').textContent=TX.reroll(S.rerolls);$('pkR').hidden=S.rerolls<=0;$('pkT').textContent=TX.pick;
  $('ovP').hidden=false;setTimeout(()=>{const f=$('pkL').querySelector('button');f&&f.focus()},50)}
$('pkL').onclick=e=>{const bt=e.target.closest('button');if(!bt||!S||S.state!='pick')return;const p=offer[+bt.dataset.i];if(!p)return;
  S.perk[p.id]=P(p.id)+1;if(p.id=='shield')S.shield++;if(p.id=='heal')S.hp=Math.min(S.hpMax,S.hp+1);if(p.id=='maxhp'){S.hpMax++;S.hp++}
  for(const q of SYN)if(!S.syn[q.id]&&P(q.a)&&P(q.b)){S.syn[q.id]=1;S.synMsg={s:TX.syn+' '+(JA?q.ja:q.en),d:SYND[q.id][JA?0:1]}}
  sfx('pick');$('ovP').hidden=true;S.state='play';if(S.synMsg){banner(S.synMsg.s,'#ffd23f',.8);S.sub={s:S.synMsg.d,life:3};S.synMsg=null;sfx('clear')}if(S.mode=='story')nextWave()};
$('pkR').onclick=()=>{if(!S||S.rerolls<=0)return;S.rerolls--;perkPick()};

// ================= update =================
function update(rdt){if(S.tut>=0&&S.mode=='story'&&(S.wave>=4||S.world>0)){S.tut=-1;meta.tut=1;save()}if(S.run&&S.state=='play'&&S.hp==1&&S.shield<=0&&!S.paused){S.hbT-=rdt;if(S.hbT<=0){S.hbT=.85;sfx('hb')}}S.zoom=Math.max(0,S.zoom-rdt*.5);if(S.hs>0){S.hs-=rdt;S.shake=Math.max(0,S.shake-rdt*20);return}let dt=rdt;if(S.slow>0){S.slow-=rdt;dt*=.35}if(S.odT>0&&S.state=='play'){S.odT-=rdt;if(S.odT<=0){S.odT=0;S.odRdy=0}else if(S.char=='ninja')dt*=.3}if(S.fvT>0&&S.state=='play'){S.fvT-=rdt;if(S.fvT<=0)S.fvT=0;else if(!(S.char=='ninja'&&S.odT>0))dt*=.55}S.t+=dt;
  if(S.sub)S.sub.life-=rdt;
  if(S.run&&S.state=='play'){
    updCrows(dt);
    if(S.mode!='story'){S.et+=dt;const wv=Math.min(3,Math.floor(S.et/45));if(wv!=SCN.w){SCN=genScene(wv);banner(TX.worlds[wv],'#35e8ff',.8)}
      if(S.et>=S.nextPerk){S.nextPerk+=40;perkPick();return}}
    if(S.boss)updBoss(dt);
    else if(S.toSpawn>0){S.spawnT-=dt;if(S.spawnT<=0){S.toSpawn--;const c=cfg();S.spawnT=c.iv*(.75+R()*.5)*(S.ev=='meteor'?.45:1);
      if(S.rule==4)spawn();if(R()<.045&&S.hp<S.hpMax&&S.rule!=2)spawn('L');else if(diff()>=3&&R()<.035&&!S.b.some(b=>b.t=='k'))spawn('k');else spawn();
      if(diff()>=4&&R()<.12+Math.min(.2,diff()*.008)&&S.toSpawn>0){S.toSpawn--;spawn()}}}
    else if(S.toSpawn==0&&!S.b.some(b=>!b.gone&&b.t!='L'&&b.t!='x')&&!S.q.length){
      if(!S.cleared){S.cleared=1;S.odRdy=S.od>=1?1:0;if(S.syn.regen)S.shield=Math.min(3,S.shield+1);if(S.bossDone){S.bossDone=0}else{const bonus=(diff()+1)*150*S.hp;S.score+=bonus;banner(TX.clear,'#9dff4f');txt(W/2,DL-60,'+'+bonus.toLocaleString(),'#9dff4f',26);sfx('clear');S.gap=1.6}}
      S.gap-=dt;if(S.gap<=0){S.toSpawn=-1;perkPick()}}
    if(P('turret')){S.turretT-=dt;if(S.turretT<=0){const tgs=S.b.filter(b=>!b.gone&&b.t!='L'&&b.t!='x'&&b.y>DL-10&&b.vy>0).sort((a,b)=>b.y-a.y).slice(0,S.syn.spread?2:1);
      if(tgs.length){S.turretT=Math.max(.7,4.2-P('turret')*.8)*(S.syn.spread?.7:1);for(const tg of tgs){S.lasers.push({x1:W/2,y1:GND-8,x2:tg.x,y2:tg.y,life:.2});kick(tg,tg.x,.9,1)}sfx('laser')}}}
  }
  for(const e of S.q)e.t-=dt;const due=S.q.filter(e=>e.t<=0);S.q=S.q.filter(e=>e.t>0);for(const e of due)explode(e.b,e.cid,e.free);
  const c=cfg();
  for(const b of S.b){if(b.gone)continue;const T=TY[b.t];if(b.carried){if(S.run&&S.state=='play')b.fuse-=dt;if(b.fuse<=0)explode(b,++S.chainId);continue}if(b.frz>0)b.frz-=dt;
    if(b.thrown>0){b.thrown-=dt;if((b.x<=b.r+1||b.x>=W-b.r-1)&&!b.bank)b.bank=1;for(const o of S.b){if(o===b||o.gone||o.t=='L'||o.t=='x')continue;if(Math.hypot(o.x-b.x,o.y-b.y)<o.r+b.r){b.thrown=0;if(o.t=='o'){kick(o,b.x);b.vy=-200;b.vx*=-.5;break}const cid=++S.chainId;if(b.bank)trick(JA?'バンクショット！':'BANK SHOT!',b.x,b.y-40,'#ffd23f',.14);else if(b.y<300)trick(JA?'スナイプ！':'SNIPE!',b.x,b.y-40,'#35e8ff',.1);else trick(JA?'ヒット':'HIT',b.x,b.y-40,'#9dff4f',.05);explode(b,cid);if(!o.gone)S.q.push({t:.05,b:o,cid});break}}if(b.gone)continue}const dtb=dt*(b.frz>0?.35:1);
    if(b.knock){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=300*dt;b.rot+=dt*25;if(R()<.6)S.pt.push({x:b.x,y:b.y,vx:0,vy:0,life:.3,ml:.3,c:'#ffd23f',r:3,g:0,drag:1});if(b.y<-80||b.x<-80||b.x>W+80)b.gone=1;continue}
    const g=210*c.grav*(T.grav||1)*(b.chute?.3:1)*(1+heat(b)*.07);
    if(!b.sky&&b.vy<0&&b.y<70&&b.j){b.sky=1;trick(JA?'スカイハイ':'SKY HIGH',b.x,b.y+60,'#35e8ff',.05)}
    if(heat(b)>=3&&S.pt.length<420&&R()<.3+heat(b)*.1)S.pt.push({x:b.x+(R()-.5)*b.r,y:b.y+(R()-.5)*b.r,vx:(R()-.5)*30,vy:-60-R()*60,life:.35,ml:.35,c:HEAT[heat(b)].c,r:2.5,g:-40,drag:.95})
    b.vy=Math.min(VMAX*Math.min(1.2,c.grav)*((T.grav||1)>1?1.25:1)*(b.chute?.35:1),b.vy+g*dtb);b.vx+=S.wind*dtb*.6;if(b.chute)b.vx+=Math.sin(S.t*2+b.ph)*30*dtb;
    b.x+=b.vx*dtb;b.y+=b.vy*dtb;b.vx*=.995;b.rot+=b.vx*dtb*.02;b.sq=Math.max(0,b.sq-dt*5);
    if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx)*.8}if(b.x>W-b.r){b.x=W-b.r;b.vx=-Math.abs(b.vx)*.8}if(b.y<b.r+4&&b.vy<0){b.y=b.r+4;b.vy=Math.abs(b.vy)*.3}
    if(b.t=='L'){if(b.y>GND+30)b.gone=1;continue}
    if(b.t=='o'){if(b.y+b.r>=GND&&S.run&&S.state=='play'){b.gone=1;S.shake=18;burst(b.x,GND,['#c0c8e0','#ff8a3f','#fff'],50,360,{life:.6});sfx('clank');cityHit(b)}continue}
    if(S.run&&S.state=='play'){b.fuse-=dtb;if(b.fuse<1.2){const s=Math.ceil(b.fuse*5);if(s!=b.beep){b.beep=s;if(b.y<GND)sfx('beep')}}
      if(b.fuse<=0)explode(b,++S.chainId);
      else if(b.y+b.r>=GND){b.y=GND-b.r;if(b.t=='x'){b.gone=1;burst(b.x,b.y,'#ff2a4a',14,150,{life:.4})}else explode(b,++S.chainId)}}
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
function bombSpr(t,blink){const k=SC*DPR;if(k!==sprK){for(const x in SPR)delete SPR[x];sprK=k}const key=t+(blink?1:0)+meta.skin;const SK=SKINS.find(q=>q.id==meta.skin)||{};const skinOK=SK.body&&!'cixko'.includes(t);if(SPR[key])return SPR[key];
  const T=TY[t],r=T.r,size=Math.ceil((r+20)*2*k),s=document.createElement('canvas');s.width=s.height=size;const g=s.getContext('2d');g.setTransform(k,0,0,k,size/2,size/2);
  g.shadowColor=blink?'#ff4f6a':skinOK&&t=='n'?SK.glow:T.c;g.shadowBlur=(blink?26:14)*k;
  const gr=g.createRadialGradient(-r*.35,-r*.4,2,0,0,r);gr.addColorStop(0,blink?'#ff8a9a':t=='c'?'#fff3b0':t=='i'?'#e8fbff':skinOK?SK.body[0]:'#4a4f6e');gr.addColorStop(1,t=='c'?'#b07800':t=='i'?'#2a6b8a':skinOK?SK.body[1]:t=='h'||t=='a'?'#2a2e40':'#10101e');
  g.fillStyle=gr;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.shadowBlur=0;
  g.strokeStyle=T.c;g.lineWidth=3;g.beginPath();g.arc(0,0,r-1.5,0,TAU);g.stroke();
  if(t=='h'){g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;for(const a of[-.5,.5]){g.beginPath();g.arc(0,0,r*.7,a+1,a+2.1);g.stroke()}}
  if(t=='s'){g.strokeStyle='#ff4fd8';g.lineWidth=2;g.beginPath();g.moveTo(0,-r);g.lineTo(0,r);g.stroke()}
  if(t=='m'){g.strokeStyle='#a66bff';g.lineWidth=4;g.beginPath();g.arc(0,2,r*.45,Math.PI,TAU);g.stroke();g.fillStyle='#ff4f6a';g.fillRect(-r*.55,0,6,6);g.fillStyle='#35e8ff';g.fillRect(r*.45-4,0,6,6)}
  if(t=='i'){g.strokeStyle='#fff';g.lineWidth=2;for(let i=0;i<3;i++){const a=i*Math.PI/3;g.beginPath();g.moveTo(Math.cos(a)*r*.5,Math.sin(a)*r*.5);g.lineTo(-Math.cos(a)*r*.5,-Math.sin(a)*r*.5);g.stroke()}}
  g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(-r*.38,-r*.42,r*.22,r*.12,-.6,0,TAU);g.fill();
  return SPR[key]=s}
function drawBomb(b){const T=TY[b.t],k=b.fuse/b.mf,warn=b.fuse<1.2;
  if(b.t=='o'&&b.y>=-b.r){cx.save();cx.translate(b.x,b.y);cx.rotate(b.rot);cx.scale(1+b.sq*.2,1-b.sq*.15);const r=b.r;
    const gr=cx.createRadialGradient(-r*.35,-r*.4,2,0,0,r);gr.addColorStop(0,'#eef2ff');gr.addColorStop(.35,'#8890a8');gr.addColorStop(1,'#2a2e40');cx.fillStyle=gr;cx.beginPath();cx.arc(0,0,r,0,TAU);cx.fill();
    cx.fillStyle='#4a4f6e';for(let i=0;i<6;i++){const a=i/6*TAU;cx.beginPath();cx.arc(Math.cos(a)*r*.68,Math.sin(a)*r*.68,2.6,0,TAU);cx.fill()}
    if(b.hits<2){cx.strokeStyle='#1a1c28';cx.lineWidth=2.5;cx.beginPath();cx.moveTo(-r*.5,-r*.6);cx.lineTo(-r*.1,-r*.15);cx.lineTo(-r*.3,r*.2);cx.lineTo(r*.15,r*.55);cx.stroke()}
    cx.restore();if(!b.knock){cx.fillStyle='#fff';cx.font='400 13px "Dela Gothic One",sans-serif';cx.textAlign='center';cx.fillText('×'+b.hits,b.x,b.y-b.r-8)}return}
  let alpha=1;if(b.t=='g')alpha=.12+.88*Math.max(0,Math.sin(S.t*2.4+b.ph))**2;if(S.ev=='fog'&&b.y<DL-40)alpha*=.3;
  if(b.y<-b.r){const ix=clamp(b.x,12,W-12);cx.globalAlpha=.85;cx.fillStyle=T.c;cx.beginPath();cx.moveTo(ix,8);cx.lineTo(ix-8,22);cx.lineTo(ix+8,22);cx.fill();cx.globalAlpha=1;return}
  cx.save();cx.globalAlpha=alpha;cx.translate(b.x,b.y);
  if(b.chute){cx.strokeStyle='rgba(255,255,255,.6)';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(-b.r*.8,-b.r*.3);cx.lineTo(-b.r*1.6,-b.r*2.4);cx.moveTo(b.r*.8,-b.r*.3);cx.lineTo(b.r*1.6,-b.r*2.4);cx.stroke();
    cx.fillStyle='#9dff4f';cx.beginPath();cx.arc(0,-b.r*2.4,b.r*1.7,Math.PI,TAU);cx.fill();cx.fillStyle='rgba(255,255,255,.7)';cx.beginPath();cx.moveTo(0,-b.r*2.4);cx.arc(0,-b.r*2.4,b.r*1.7,Math.PI*1.33,Math.PI*1.66);cx.closePath();cx.fill()}
  cx.scale(1+b.sq*.25,1-b.sq*.2);
  if(b.t=='L'){heart(0,4,b.r*1.35,'rgba(255,122,184,.35)');heart(0,4,b.r*1.2,'#ff7ab8');cx.strokeStyle='rgba(255,255,255,.5)';cx.beginPath();cx.moveTo(0,b.r*.6);cx.lineTo(0,b.r*2.2);cx.stroke();cx.restore();return}
  const hh=heat(b);if(hh>=3){const H=HEAT[hh],pr=b.r+6+hh*3+Math.sin(S.t*20+b.ph)*2;cx.fillStyle=hh>=5?`hsla(${(S.t*600)%360|0},100%,60%,.55)`:H.c;cx.globalAlpha=alpha*(.18+hh*.07);cx.beginPath();cx.arc(0,0,pr,0,TAU);cx.fill();cx.globalAlpha=alpha;if(hh>=4)cx.translate((R()-.5)*hh*.6,(R()-.5)*hh*.6)}
  const sp=bombSpr(b.t,warn&&Math.sin(S.t*40)>0),z=sp.width/(SC*DPR);cx.drawImage(sp,-z/2,-z/2,z,z);
  if(b.t=='x'){cx.fillStyle='#fff';cx.beginPath();cx.arc(0,-2,b.r*.55,0,TAU);cx.fill();cx.fillRect(-b.r*.32,b.r*.2,b.r*.64,b.r*.35);cx.fillStyle='#2a0610';cx.beginPath();cx.arc(-b.r*.22,-3,b.r*.16,0,TAU);cx.arc(b.r*.22,-3,b.r*.16,0,TAU);cx.fill()}
  if(b.t=='k'){cx.fillStyle='#ffd23f';cx.beginPath();cx.moveTo(-16,-b.r+2);cx.lineTo(-18,-b.r-16);cx.lineTo(-8,-b.r-6);cx.lineTo(0,-b.r-20);cx.lineTo(8,-b.r-6);cx.lineTo(18,-b.r-16);cx.lineTo(16,-b.r+2);cx.closePath();cx.fill();cx.fillStyle='#ff4fd8';cx.beginPath();cx.arc(0,-b.r-8,3,0,TAU);cx.fill()}
  if(b.shell){cx.strokeStyle='#e8eeff';cx.lineWidth=4;cx.beginPath();for(let i=0;i<6;i++){const a=i/6*TAU+b.rot;cx.moveTo(Math.cos(a)*(b.r+2),Math.sin(a)*(b.r+2));cx.arc(0,0,b.r+2,a,a+.7)}cx.stroke()}
  if(b.frz>0){cx.fillStyle='rgba(180,240,255,.35)';cx.beginPath();cx.arc(0,0,b.r+4,0,TAU);cx.fill()}
  const fc=k>.5?'#9dff4f':k>.25?'#ffd23f':'#ff4f6a';cx.lineWidth=4;
  cx.strokeStyle=fc;cx.beginPath();cx.arc(0,0,b.r+7,-Math.PI/2,-Math.PI/2+TAU*Math.max(0,k));cx.stroke();
  if(b.j>0&&b.t!='x'&&b.t!='L'&&b.t!='o'){const n=Math.min(5,b.j),pr=b.r+15;for(const on of[1,0]){cx.beginPath();for(let i=on?0:n;i<(on?n:5);i++){const a=-Math.PI/2+(i-2)*.42,x=Math.cos(a)*pr,y=Math.sin(a)*pr,r=on?3.6:2.4;cx.moveTo(x+r,y);cx.arc(x,y,r,0,TAU)}cx.fillStyle=on?HEAT[Math.max(2,n)].c:'rgba(255,255,255,.22)';cx.fill()}}
  if(b.j>0&&b.t!='m'&&b.t!='i'&&b.t!='x'){cx.fillStyle='#fff';cx.font=`400 ${Math.round(b.r*.85)}px "Dela Gothic One",sans-serif`;cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle=hh>=2?HEAT[hh].c:'#fff';cx.fillText(b.j,0,2)}
  cx.restore()}
function drawParticles(){const G=new Map();
  for(const p of S.pt){const ab=Math.ceil(Math.min(1,p.life/p.ml*1.6)*4);if(ab<=0)continue;const key=p.c+(p.sh||(p.tr?'T'+Math.max(1,Math.round(p.r)):'D'))+ab;let a=G.get(key);if(!a){a=[];a.ab=ab;a.tr=p.tr;a.sh=p.sh;a.c=p.c;a.lw=Math.max(1,Math.round(p.r));G.set(key,a)}a.push(p)}
  for(const a of G.values()){cx.globalAlpha=a.ab/4;
    if(a.sh){cx.fillStyle=a.c;cx.beginPath();for(const p of a){const r=p.r,an=p.a+p.life*6;
        if(a.sh=='petal'){cx.moveTo(p.x+Math.cos(an)*r*1.8,p.y+Math.sin(an)*r*1.8);cx.ellipse(p.x,p.y,r*1.8,r*.9,an,0,TAU)}
        else if(a.sh=='coin'){const w=Math.abs(Math.sin(p.life*14+p.a))*r+.6;cx.moveTo(p.x+w,p.y);cx.ellipse(p.x,p.y,w,r,0,0,TAU)}
        else{for(let k=0;k<8;k++){const rr=k%2?r*.4:r*1.6,aa=an+k*Math.PI/4;k?cx.lineTo(p.x+Math.cos(aa)*rr,p.y+Math.sin(aa)*rr):cx.moveTo(p.x+Math.cos(aa)*rr,p.y+Math.sin(aa)*rr)}cx.closePath()}}cx.fill()}
    else if(a.tr){cx.strokeStyle=a.c;cx.lineWidth=a.lw;cx.beginPath();for(const p of a){cx.moveTo(p.x,p.y);cx.lineTo(p.x-p.vx*.05,p.y-p.vy*.05)}cx.stroke()}
    else{cx.fillStyle=a.c;for(const p of a)cx.fillRect(p.x-p.r,p.y-p.r,p.r*2,p.r*2)}}}
let FOG=null;
function draw(){const d=DPR;if(!SCN)SCN=genScene(0);
  let sx=0,sy=0;if(S&&S.shake>0){sx=(R()-.5)*S.shake;sy=(R()-.5)*S.shake}
  drawBG(sx,sy);cx.setTransform(d*SC,0,0,d*SC,d*(OX+sx*SC),d*(OY+sy*SC));
  drawDynamic(S?S.t:performance.now()/1000);
  if(!S)return;
  cx.save();if(S.zoom>0){const z=1+S.zoom,zx=clamp(S.zx,120,360),zy=clamp(S.zy,200,600);cx.translate(zx,zy);cx.scale(z,z);cx.translate(-zx,-zy)}
  if(P('turret')){cx.fillStyle='#35e8ff';cx.fillRect(W/2-12,GND-14,24,14);cx.beginPath();cx.arc(W/2,GND-14,10,Math.PI,TAU);cx.fill();cx.fillStyle=S.turretT<=0?'#9dff4f':'#ff4f6a';cx.fillRect(W/2-3,GND-10,6,4)}
  if(S.odT>0&&S.char=='guard'){cx.fillStyle=`rgba(255,210,63,${.12+.06*Math.sin(S.t*10)})`;cx.beginPath();cx.ellipse(W/2,GND,W*.75,GND-DL+40,0,Math.PI,TAU);cx.fill()}
  if(S.shield>0){cx.strokeStyle=`rgba(53,232,255,${.25+.1*Math.sin(S.t*3)})`;cx.lineWidth=3;cx.beginPath();cx.ellipse(W/2,GND,W*.62,GND-DL+30,0,Math.PI,TAU);cx.stroke()}
  drawBoss();drawCrows();
  for(const b of S.b)if(!b.gone)drawBomb(b);
  cx.globalCompositeOperation='lighter';
  for(const l of S.lasers){cx.globalAlpha=Math.min(1,l.life/.2);cx.strokeStyle=l.c||'#35e8ff';cx.lineWidth=l.zz?3:4;cx.beginPath();cx.moveTo(l.x1,l.y1);if(l.zz)for(let i=1;i<6;i++)cx.lineTo(l.x1+(l.x2-l.x1)*i/6+(R()-.5)*18,l.y1+(l.y2-l.y1)*i/6+(R()-.5)*18);cx.lineTo(l.x2,l.y2);cx.stroke()}
  for(const g of S.rings){cx.globalAlpha=g.life/g.ml;cx.strokeStyle=g.c;cx.lineWidth=g.w*g.life/g.ml+1;cx.beginPath();cx.arc(g.x,g.y,g.r,0,TAU);cx.stroke()}
  drawParticles();
  cx.globalAlpha=1;cx.globalCompositeOperation='source-over';
  if(S.ev=='fog'){const fg=FOG||(FOG=cx.createLinearGradient(0,60,0,DL));if(!fg.ok){fg.ok=1;fg.addColorStop(0,'rgba(200,210,230,.5)');fg.addColorStop(1,'rgba(200,210,230,0)')}cx.fillStyle=fg;cx.fillRect(0,60,W,DL-60)}
  if(S.wind){cx.strokeStyle='rgba(255,255,255,.25)';cx.lineWidth=1.5;for(let i=0;i<10;i++){const y=(i*67+S.t*30)%DL,x=((S.t*S.wind*3+i*97)%W+W)%W;cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+Math.sign(S.wind)*40,y);cx.stroke()}}
  cx.textAlign='center';cx.textBaseline='middle';
  for(const q of S.tx){const a=Math.min(1,q.life*2.5),pop=1+Math.max(0,q.life-.85)*2.5;cx.globalAlpha=a;cx.font=`400 ${q.z*pop}px "Dela Gothic One",sans-serif`;cx.lineWidth=5;cx.strokeStyle='rgba(5,3,15,.85)';cx.strokeText(q.s,q.x,q.y);cx.fillStyle=q.c;cx.fillText(q.s,q.x,q.y)}cx.globalAlpha=1;
  cx.restore();
  if(S.run&&S.hp==1&&S.shield<=0){const a=.25+.2*Math.max(0,Math.sin(S.t*7.4));cx.strokeStyle=`rgba(255,40,70,${a})`;cx.lineWidth=26;cx.strokeRect(-OX/SC-6,-OY/SC-6,VW/SC+12,VH/SC+12);cx.lineWidth=10;cx.strokeStyle=`rgba(255,40,70,${a*.6})`;cx.strokeRect(-OX/SC+14,-OY/SC+14,VW/SC-28,VH/SC-28)}
  for(let i=0;i<S.trk.length;i++){const q=S.trk[i];q.life-=1/60;if(q.life<=0)continue;cx.globalAlpha=Math.min(1,q.life*2);cx.font='400 14px "Dela Gothic One",sans-serif';cx.textAlign='right';cx.fillStyle=q.c;cx.fillText(q.s,W-14,130+i*20)}S.trk=S.trk.filter(q=>q.life>0);cx.globalAlpha=1;cx.textAlign='center';
  if(S.fvT>0){cx.globalAlpha=.13+.07*Math.sin(S.t*14);cx.fillStyle=`hsl(${(S.t*240)%360|0},100%,60%)`;cx.fillRect(-OX/SC,-OY/SC,VW/SC,VH/SC);cx.globalAlpha=1;
    cx.font='400 22px "Dela Gothic One",sans-serif';cx.fillStyle=`hsl(${(S.t*300)%360|0},100%,70%)`;cx.fillText('FEVER ×3',W/2,108)}
  {const x0=86,x1=W-22,y=772,f=S.fvT>0?S.fvT/6:S.fv;cx.fillStyle='rgba(10,6,30,.8)';cx.fillRect(x0-2,y-7,x1-x0+4,14);cx.fillStyle='rgba(255,255,255,.12)';cx.fillRect(x0,y-5,x1-x0,10);
    const gg=cx.createLinearGradient(x0,0,x1,0);gg.addColorStop(0,'#ff4fd8');gg.addColorStop(.5,'#ffd23f');gg.addColorStop(1,'#35e8ff');cx.fillStyle=S.fvT>0?`hsl(${(S.t*400)%360|0},100%,62%)`:gg;cx.fillRect(x0,y-5,(x1-x0)*f,10);
    cx.font='400 11px "Dela Gothic One",sans-serif';cx.textAlign='left';cx.fillStyle='#fff';cx.fillText(S.fvT>0?'FEVER!!':(JA?'フィーバー（連鎖でたまる）':'FEVER (fill with chains)'),x0,y-14);cx.textAlign='center'}
  if(S.odT>0){const ch=CHARS.find(c=>c.id==S.char);cx.globalAlpha=.10+.06*Math.sin(S.t*(S.char=='ninja'?3:12));cx.fillStyle=ch.c;cx.fillRect(-OX/SC,-OY/SC,VW/SC,VH/SC);cx.globalAlpha=1}
  {const ch=CHARS.find(c=>c.id==S.char),rdy=S.od>=1&&!odActive();cx.save();cx.translate(ODB.x,ODB.y);if(rdy)cx.scale(1+.08*Math.sin(S.t*8),1+.08*Math.sin(S.t*8));
    cx.fillStyle='rgba(10,6,30,.85)';cx.beginPath();cx.arc(0,0,ODB.r,0,TAU);cx.fill();
    cx.strokeStyle='rgba(255,255,255,.18)';cx.lineWidth=5;cx.beginPath();cx.arc(0,0,ODB.r-3,0,TAU);cx.stroke();
    const f=odActive()?S.odT/CHARS.find(c=>c.id==S.char).odT:S.od;cx.strokeStyle=rdy?'#fff':ch.c;cx.beginPath();cx.arc(0,0,ODB.r-3,-Math.PI/2,-Math.PI/2+TAU*f);cx.stroke();
    if(rdy){cx.globalCompositeOperation='lighter';cx.fillStyle=ch.c;cx.globalAlpha=.5+.3*Math.sin(S.t*8);cx.beginPath();cx.arc(0,0,ODB.r-6,0,TAU);cx.fill();cx.globalAlpha=1;cx.globalCompositeOperation='source-over'}
    cx.fillStyle='#fff';cx.font='400 13px "Dela Gothic One",sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText('OD',0,1);cx.restore()}
  if(S.streak>=10){const m=streakMult();cx.font='800 13px "M PLUS 1p",sans-serif';cx.textAlign='center';cx.fillStyle=m>=3?'#ffd23f':'#9dff4f';cx.fillText(`×${m.toFixed(1)}  ${S.streak} ${TX.streak}`,W/2,80)}
  // HUD
  S.pop=Math.max(0,S.pop-1/60*1.6);cx.save();cx.translate(W/2,34);cx.scale(1+S.pop,1+S.pop);cx.font='400 34px "Dela Gothic One",sans-serif';cx.lineWidth=6;cx.strokeStyle=S.pop>.15?'rgba(255,210,63,.7)':'rgba(255,79,216,.45)';cx.strokeText(Math.round(S.disp).toLocaleString(),0,0);cx.fillStyle='#fff';cx.fillText(Math.round(S.disp).toLocaleString(),0,0);cx.restore();
  cx.font='800 14px "M PLUS 1p",sans-serif';cx.fillStyle='#e0d8ff';cx.textAlign='left';cx.fillText(label(),14,20);
  cx.fillStyle='#ffb800';cx.beginPath();cx.arc(19,42,5,0,TAU);cx.fill();cx.fillText(''+(meta.coins+S.coinsRun),30,42);
  cx.textAlign='right';cx.fillStyle='#b9aee6';cx.fillText(TX.best+Math.max(best,S.score).toLocaleString(),W-14,20);
  for(let i=0;i<S.hpMax;i++)heart(W-22-i*23,64,10,i<S.hp?'#ff4f6a':'rgba(255,255,255,.18)');
  for(let i=0;i<S.shield;i++){cx.fillStyle='#35e8ff';cx.beginPath();cx.arc(W-22-i*16,84,5.5,0,TAU);cx.fill()}
  if(S.mode=='story'&&!S.boss&&S.toSpawn>=0&&S.state=='play'&&S.total){const left=S.toSpawn+S.b.filter(b=>b.t!='L'&&b.t!='x').length;cx.fillStyle='rgba(255,255,255,.12)';cx.fillRect(W/2-70,62,140,4);cx.fillStyle='#9dff4f';cx.fillRect(W/2-70,62,140*clamp(1-left/S.total,0,1),4)}
  if(S.tut>=0&&S.run&&S.state=='play'){const T4=JA?['落ちてくる爆弾をタップして打ち上げよう','同じ爆弾をもう一度打ち上げよう（ヒートアップ）','3回打ち上げてHOT！にしよう。5回でSUPERNOVA','タップした指をそのまま弾いて、爆弾を投げてみよう']:['Tap a falling bomb to launch it','Launch the same bomb again (heat up)','Launch it 3 times to make it HOT! 5 = SUPERNOVA','Tap and flick to throw a bomb'];
    const q=T4[S.tut];cx.font='800 15px "M PLUS 1p",sans-serif';const w=cx.measureText(q).width+28;cx.fillStyle='rgba(10,6,30,.82)';cx.strokeStyle='#35e8ff';cx.lineWidth=2;cx.beginPath();if(cx.roundRect)cx.roundRect(W/2-w/2,128,w,34,17);else cx.rect(W/2-w/2,128,w,34);cx.fill();cx.stroke();
    cx.fillStyle='#fff';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(q,W/2,146);cx.font='400 11px "Dela Gothic One",sans-serif';cx.fillStyle='#35e8ff';cx.fillText(`GUIDE ${S.tut+1}/4`,W/2,118)}
  if(S.first&&S.run&&S.tut<0){cx.globalAlpha=.6+.4*Math.sin(S.t*5);cx.font='800 18px "M PLUS 1p",sans-serif';cx.fillStyle='#fff';cx.textAlign='center';cx.fillText(TX.hintFirst,W/2,DL-30);cx.globalAlpha=1}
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
cv.addEventListener('pointermove',e=>{if(!S||!S.drag)return;const[x,y]=toW(e);swipe(x,y)});
for(const k of['pointerup','pointercancel'])cv.addEventListener(k,()=>{if(S)S.drag=null});
function togglePause(){if(!S||!S.run||S.state!='play')return;S.paused=!S.paused;$('pz').textContent=S.paused?TX.resume:TX.pause}
$('pz').onclick=togglePause;
$('snd').onclick=()=>{mute=!mute;$('snd').textContent=mute?TX.sndOff:TX.sndOn};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S&&S.run&&!S.paused&&S.state=='play')togglePause()});
document.addEventListener('keydown',e=>{if((e.key==' '||e.key=='Shift')&&S&&S.run&&S.state=='play'&&!S.paused){e.preventDefault();activateOD();return}if(e.key=='p'||e.key=='P')togglePause();else if(e.key=='m'||e.key=='M')$('snd').click();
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
  $('skT').textContent=TX.skins;$('skL').innerHTML=SKINS.map(k=>{const own=meta.skins.includes(k.id),sel=meta.skin==k.id;return`<button type="button" data-k="${k.id}" class="${sel?'on':''}" ${!own&&meta.coins<k.cost?'disabled':''}><b>${TX.skinN[k.id]}</b><small>${TX.skinD[k.id]}</small><span>${sel?TX.sel:own?TX.use:k.cost+' '+TX.coinWord}</span></button>`}).join('');
  $('upL').innerHTML=UPG.map(u=>{const l=ul(u.id),mx=l>=u.max,c=mx?0:u.cost[l];return`<div><b>${pt(u)[0]} <span>${TX.lv} ${l}/${u.max}</span></b><small>${pt(u)[1]}</small><button type="button" data-id="${u.id}" ${mx||meta.coins<c?'disabled':''}>${mx?TX.max:c+' '+TX.coinWord}</button></div>`}).join('')}
$('upL').onclick=e=>{const bt=e.target.closest('button');if(!bt)return;const u=UPG.find(x=>x.id==bt.dataset.id);if(!u)return;const l=ul(u.id);if(l>=u.max)return;const c=u.cost[l];if(meta.coins<c)return;
  meta.coins-=c;meta.up[u.id]=l+1;save();sfx('coin');renderShop();info()};
$('skL').onclick=e=>{const bt=e.target.closest('button');if(!bt)return;const k=SKINS.find(x=>x.id==bt.dataset.k);if(!k)return;if(!meta.skins.includes(k.id)){if(meta.coins<k.cost)return;meta.coins-=k.cost;meta.skins.push(k.id);sfx('clear')}else sfx('pick');meta.skin=k.id;save();renderShop();info()};
$('upB').onclick=()=>shop('ovS');$('upB2').onclick=()=>shop('ovO');$('upX').onclick=()=>{$('ovU').hidden=true;$(shopFrom).hidden=false};
function info(){$('startInfo').textContent=TX.startLine(best,meta.coins,meta.bestLabel);
  $('chL').innerHTML=CHARS.map(c=>{const own=meta.chars.includes(c.id),sel=meta.char==c.id,nm=TX.chars[c.id];return`<button type="button" data-c="${c.id}" class="${sel?'on':''}" style="--cc:${c.c}" ${!own&&meta.coins<c.cost?'disabled':''}><b>${nm[0]}</b><small>${nm[1]}</small><span>${sel?TX.sel:own?TX.use:TX.locked(c.cost)}</span></button>`}).join('');
  $('mdL').innerHTML=['story','endless','daily'].map(m=>`<button type="button" data-m="${m}" class="${meta.mode==m?'on':''}"><b>${TX.modes[m][0]}</b><small>${m=='daily'?TX.rules[today()%7]:TX.modes[m][1]}</small><span>${m=='endless'&&meta.endBest?TX.endBest+meta.endBest.toLocaleString():m=='daily'&&meta.daily.d==today()&&meta.daily.best?TX.dailyBest+meta.daily.best.toLocaleString():''}</span></button>`).join('');
  $('msL').innerHTML=`<p>${TX.msTitle}</p>`+meta.ms.map(k=>`<div>${TX.ms[k]} <span>+${MS[k][1]}</span></div>`).join('')}
$('mdL').onclick=e=>{const bt=e.target.closest('button');if(!bt)return;meta.mode=bt.dataset.m;save();sfx('pick');info()};
$('chL').onclick=e=>{const bt=e.target.closest('button');if(!bt)return;const c=CHARS.find(x=>x.id==bt.dataset.c);if(!c)return;
  if(!meta.chars.includes(c.id)){if(meta.coins<c.cost)return;meta.coins-=c.cost;meta.chars.push(c.id);sfx('clear')}else sfx('pick');meta.char=c.id;save();info()};
let last=null;
function gameOver(){S.dead=1;S.run=0;S.slow=1.2;sfx('over');banner(TX.over,'#ff4f6a',1.3);
  for(const b of S.b)if(!b.gone){burst(b.x,b.y,['#ff8a3f','#ff4f6a'],30,300);b.gone=1}
  checkMs();const msView=meta.ms.map(k=>({k,done:S.msDone.includes(k),p:Math.min(msProg(k),MS[k][0]),g:MS[k][0]}));meta.ms=meta.ms.filter(k=>!S.msDone.includes(k));fillMs();
  const prevBest=S.mode=='story'?best:S.mode=='endless'?meta.endBest:(meta.daily.d==today()?meta.daily.best:0);const nb=S.score>best;if(nb)best=S.score;meta.plays++;const earned=S.coinsRun;meta.coins+=earned;S.coinsRun=0;
  if(S.mode=='story'){const prog=S.loop*20+S.world*5+S.wave;if(prog>meta.bestW){meta.bestW=prog;meta.bestLabel=label()}}
  else if(S.mode=='endless')meta.endBest=Math.max(meta.endBest,S.score);
  else{if(meta.daily.d!=today())meta.daily={d:today(),best:0};meta.daily.best=Math.max(meta.daily.best,S.score)}
  RNG=Math.random;save();
  const bar=n=>'🟥🟧🟨🟩🟦🟪'.slice(0,2*Math.min(6,n))||'⬛';const dd=String(today());
  last={score:S.score,label:label(),text:S.mode=='daily'?(JA?`ボムジャグラー デイリー ${dd.slice(0,4)}/${+dd.slice(4,6)}/${+dd.slice(6)}\n${TX.dailyRule}${TX.rules[S.rule]}\n🎆 ${S.score.toLocaleString()} 点（${label()} 生存）\n連鎖 ${bar(Math.ceil(S.maxChain/2))} ${S.maxChain}\nトリック ${S.tricks} / SUPERNOVA ${S.cnt.nova||0}\n#ボムジャグラー #ドパゲームズ`:`Bomb Juggler Daily ${dd.slice(0,4)}-${dd.slice(4,6)}-${dd.slice(6)}\n${TX.dailyRule}${TX.rules[S.rule]}\n🎆 ${S.score.toLocaleString()} (survived ${label()})\nChain ${bar(Math.ceil(S.maxChain/2))} ${S.maxChain}\nTricks ${S.tricks} / SUPERNOVA ${S.cnt.nova||0}\n#BombJuggler #DopaGames`):TX.share(S.score.toLocaleString(),label())};
  setTimeout(()=>{$('best').textContent=nb&&S.score>0?TX.newBest:TX.best+best.toLocaleString();$('earn').textContent=TX.coinsLine(meta.coins,earned);
    $('stats').innerHTML=[[TX.score,S.score.toLocaleString()],[TX.reached,label()],[TX.popped,S.popped],[TX.maxChain,S.maxChain],[JA?'最高連続':'Best streak',S.bestStreak],[JA?'トリック':'Tricks',S.tricks],['SUPERNOVA',S.cnt.nova||0],[TX.coinsGot,earned]].map(a=>`<div>${a[0]}<b>${a[1]}</b></div>`).join('');
    $('msO').innerHTML=msView.map(m=>`<div class="${m.done?'done':''}">${m.done?'✓ ':''}${TX.ms[m.k]} <span>${m.done?'+'+MS[m.k][1]:m.p+'/'+m.g}</span></div>`).join('');
    const gap=prevBest-S.score;$('gap').textContent=prevBest&&gap>0?(JA?`${S.mode=='story'?'ベスト':S.mode=='endless'?'エンドレス最高':'今日のベスト'}まであと ${gap.toLocaleString()} 点`:`${gap.toLocaleString()} short of your best`):prevBest&&S.score>prevBest?(JA?`ベストを ${(S.score-prevBest).toLocaleString()} 点更新！`:`Beat your best by ${(S.score-prevBest).toLocaleString()}!`):'';
    const tips=JA?{chain:'コツ：爆弾が集まったところで1つを爆発させると連鎖しやすい',heat:'コツ：同じ爆弾を5回打ち上げるとSUPERNOVA。爆発の範囲がとても大きくなる',trick:'コツ：2つの爆弾をほぼ同時にタップすると「ダブル」。トリックでフィーバーがたまる',od:'コツ：左下のODが光ったらタップ。ピンチのときこそ必殺技',low:'コツ：赤線より上で爆発させればセーフ。低い爆弾から先に打ち上げよう'}:{chain:'Tip: blow up a bomb inside a cluster to start a chain',heat:'Tip: launch one bomb 5 times for a SUPERNOVA with a huge radius',trick:'Tip: tap two bombs almost at once for a DOUBLE. Tricks fill FEVER',od:'Tip: tap OD (bottom left) when it glows. Save it for emergencies',low:'Tip: anything above the red line is safe. Launch the lowest bomb first'};
    $('tip').textContent=S.popped<15?tips.low:!(S.cnt.nova)?tips.heat:S.maxChain<5?tips.chain:S.tricks<8?tips.trick:tips.od;
    $('cpm').textContent='';$('cpt').hidden=true;$('ovO').hidden=false;$('re').focus();info()},1500)}
$('cp').onclick=async()=>{if(!last)return;const s=last.text+'\n'+location.href.split(/[?#]/)[0];
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text:s});return}catch(e){}}
  try{await navigator.clipboard.writeText(s);$('cpm').textContent=TX.copied}catch(e){$('cpm').textContent=TX.copyFail;$('cpt').value=s;$('cpt').hidden=false;$('cpt').select()}};
info();
if(/[?&]debug\b/.test(location.search))window.__bj={S:()=>S,meta:()=>meta,go:(w,v)=>{S.world=w;S.wave=v-1;S.toSpawn=0;S.b=[];S.boss=null;SCN=genScene(w);nextWave()}};
})();
