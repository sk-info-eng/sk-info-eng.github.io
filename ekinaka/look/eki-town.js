/* The station as a person standing in it sees it: roofs, station buildings, ceilings, signs and the town.
   Data: st/town_<id>.json (town/make_town.py, from OpenStreetMap). THREE r128, metres, +Y up.
   Seen from above it dissolves (screen-door, no sorting), so the plan stays readable. */
(function(root){
  'use strict';
  const G=new THREE.Group();let U={value:0},CUT={value:0},key='',built=null,sky=null,BASE=null,ON=0;
  const clamp=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  // every material here shares one amount of presence
  function door(m,cut){m.onBeforeCompile=s=>{s.uniforms.uT=U;s.uniforms.uC=cut?CUT:{value:0};
      s.fragmentShader='uniform float uT,uC;\nfloat ekB(vec2 p){p=mod(floor(p),4.);float a=mod(p.x+p.y*2.,4.),b=mod(p.x*2.+p.y,4.);return (a*4.+b+.5)/16.;}\n'+
        s.fragmentShader.replace('void main() {','void main() {\n float ek=uT*(uC>0.?smoothstep(uC*.75,uC,1./gl_FragCoord.w):1.);if(ek<.999&&ekB(gl_FragCoord.xy)>=ek)discard;')};return m}
  // daylight reaches under the roofs: part of each surface's own colour is always there
  const lit=(o,k,cut)=>{const m=door(new THREE.MeshLambertMaterial(Object.assign({vertexColors:true,side:THREE.DoubleSide,color:0x7d7d7d},o)),cut),f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*'+(k||.95).toFixed(2)+';')};return m};
  function Buf(){const P=[],N=[],C=[],UV=[],I=[];const col=new THREE.Color();
    return{P,N,C,UV,I,
      quad(a,b,c,d,n,k,uv){const i=P.length/3;col.setHex(k);for(const v of [a,b,c,d]){P.push(v[0],v[1],v[2]);N.push(n[0],n[1],n[2]);C.push(col.r,col.g,col.b)}
        for(const v of uv||[[0,0],[0,0],[0,0],[0,0]])UV.push(v[0],v[1]);const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],w=(e[1]*f[2]-e[2]*f[1])*n[0]+(e[2]*f[0]-e[0]*f[2])*n[1]+(e[0]*f[1]-e[1]*f[0])*n[2];w>=0?I.push(i,i+1,i+2,i,i+2,i+3):I.push(i,i+2,i+1,i,i+3,i+2)},
      face(ring,holes,y,up,k,tile){const cl=r=>{let n=r.length;while(n>3&&r[0][0]===r[n-1][0]&&r[0][1]===r[n-1][1])n--;return n<r.length?r.slice(0,n):r};ring=cl(ring);holes=holes.map(cl);   /* three.js drops a closing point equal to the first one, which would shift every hole index after it: a cut stair opening was drawn shut */
        const v=ring.map(p=>new THREE.Vector2(p[0],p[1])),h=holes.map(r=>r.map(p=>new THREE.Vector2(p[0],p[1]))),i=P.length/3;let T;try{T=THREE.ShapeUtils.triangulateShape(v,h)}catch(e){return}
        col.setHex(k);for(const r of [ring,...holes])for(const p of r){P.push(p[0],y,p[1]);N.push(0,up,0);C.push(col.r,col.g,col.b);tile?UV.push(p[0]/tile,p[1]/tile):UV.push(.3,.3)}const V=ring.concat(...holes);for(const t of T){const [a,b,c]=t.map(j=>V[j]),w=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);(w<0)===(up>0)?I.push(i+t[0],i+t[1],i+t[2]):I.push(i+t[0],i+t[2],i+t[1])}},
      mesh(m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));
        g.setIndex(P.length/3>65535?new THREE.Uint32BufferAttribute(I,1):new THREE.Uint16BufferAttribute(I,1));return new THREE.Mesh(g,m)}}}
  const pts=a=>{const r=[];for(let i=0;i+1<a.length;i+=2)r.push([a[i],a[i+1]]);return r};
  const area=r=>{let s=0;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];s+=a[0]*b[1]-b[0]*a[1]}return s};
  function walls(B,r,y0,y1,k,hole,uvs){const ccw=(area(r)>0)!==!!hole;let run=0;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.02)continue;
      const s=ccw?1:-1,nx=(b[1]-a[1])/L*s,nz=-(b[0]-a[0])/L*s;B.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],[nx,0,nz],k,uvs&&[[run/uvs,0],[(run+L)/uvs,0],[(run+L)/uvs,(y1-y0)/3.6/uvs*uvs],[run/uvs,(y1-y0)/3.6]]);run+=L}}
  function box(B,x,y,z,w,h,d,r,k){const c=Math.cos(r),s=Math.sin(r),q=(a,b)=>[x+a*c+b*s,z-a*s+b*c],R=[q(-w/2,-d/2),q(w/2,-d/2),q(w/2,d/2),q(-w/2,d/2)];if(h<.1){B.quad(...R.map(p=>[p[0],y,p[1]]),[0,-1,0],k);return}walls(B,R,y,y+h,k);if(h>2.5)return;   /* a lamp shows its underside, a post its sides */
    B.quad(...R.map(p=>[p[0],y+h,p[1]]),[0,1,0],k);B.quad(...R.map(p=>[p[0],y,p[1]]),[0,-1,0],k)}
  function bar(B,a,b,w,h,k){const L=Math.hypot(b[0]-a[0],b[2]-a[2]);if(L<.05)return;const nx=-(b[2]-a[2])/L*w/2,nz=(b[0]-a[0])/L*w/2,p=(v,s,t)=>[v[0]+nx*s,v[1]+t,v[2]+nz*s];
    B.quad(p(a,-1,0),p(b,-1,0),p(b,1,0),p(a,1,0),[0,-1,0],k);B.quad(p(a,1,0),p(b,1,0),p(b,1,h),p(a,1,h),[nx*2/w,0,nz*2/w],k);B.quad(p(a,-1,0),p(b,-1,0),p(b,-1,h),p(a,-1,h),[-nx*2/w,0,-nz*2/w],k)}
  function paving(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,128,128);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=236+((i*7+j*11+i*j*5)%5)*5;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(i*32,j*32,32,32)}
    g.fillStyle='#fff';g.fillRect(34,34,28,28);g.strokeStyle='rgba(70,70,70,.24)';g.lineWidth=1.6;for(let i=0;i<4;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,128);g.moveTo(0,i*32);g.lineTo(128,i*32);g.stroke()}
    const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
  // four kinds of facade: small windows, long bands, glass, balconies
  function windows(k){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),R=(f,...a)=>{g.fillStyle=f;g.fillRect(...a)};R('#fff',0,0,64,64);
    if(k===4){R('#c9c5ba',0,0,64,64);R('#4b5a62',3,8,36,50);R('#7f929b',4,9,16,48);R('#6b7d86',21,9,17,48);R('#8d9da4',42,20,19,30);R('#e9dfc4',42,20,19,8);R('#b9553f',42,8,19,9);R('#5a4c40',3,56,36,3)}
    else if(k===1){R('#5f6d78',0,16,64,27);R('#8595a1',0,16,64,7);R('#d8dad9',0,16,2,27);R('#d8dad9',31,16,2,27);R('#dcdcd8',0,46,64,2)}
    else if(k===2){R('#7f97a8',0,0,64,64);R('#a3b8c5',0,4,64,20);R('#66808f',0,44,64,16);for(let i=0;i<4;i++)R('#d3dade',i*16,0,2,64);R('#d3dade',0,0,64,3)}
    else if(k===3){R('#66727a',5,8,54,34);R('#c9ced0',31,8,2,34);R('#eceae5',0,34,64,20);R('#b9b8b2',0,54,64,3);R('#a9a9a4',0,34,64,2)}
    else{R('#74818b',9,14,20,30);R('#74818b',35,14,20,30);R('#97a4ad',9,14,20,8);R('#97a4ad',35,14,20,8);R('#cfcfca',6,45,52,2)}
    const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
  function signs(S,Y,cut){if(!S.length)return null;const uniq=[],at=s=>{const k=s.k+'|'+s.t+'|'+(s.t2||'')+'|'+(s.s||'')+'|'+Math.round(s.w/s.h);let i=uniq.findIndex(u=>u.key===k);if(i<0){i=uniq.length;uniq.push({key:k,s})}return i},idx=S.map(at),bak=S.map(s=>s.k==='plat'&&s.s?at(Object.assign({},s,{s:s.s==='l'?'r':'l'})):s.k==='gate'&&/^[↑↓]/.test(s.t)?at(Object.assign({},s,{t:'',t2:'',c:[],s:'o'})):at(s));   /* an arrow is only true from the side it is read on */   /* the platform number stays on the track side of both faces */
    const n=uniq.length,cv=document.createElement('canvas'),rh=64;cv.width=1024;cv.height=THREE.MathUtils.ceilPowerOfTwo(Math.max(64,Math.ceil(n/2)*rh));const g=cv.getContext('2d'),UVR=[];
    uniq.forEach(({s},i)=>{const x=(i%2)*512,y=(i>>1)*rh,gate=s.k!=='plat';if(s.k==='clock'){g.fillStyle='#2b2b28';g.fillRect(x,y,512,rh);g.fillStyle='#e3dc3a';g.fillRect(x+22,y+3,468,58);g.save();g.translate(x+256,y+32);g.scale(8/(s.w/s.h),1);g.strokeStyle='#23231f';for(let i=0;i<12;i++){const a=i*Math.PI/6;g.lineWidth=2;g.beginPath();g.moveTo(Math.sin(a)*21,-Math.cos(a)*21);g.lineTo(Math.sin(a)*25,-Math.cos(a)*25);g.stroke()}g.lineWidth=4;g.beginPath();g.moveTo(-11,-7);g.lineTo(0,0);g.lineTo(9,-19);g.stroke();g.restore();UVR.push([x/1024,1-(y+rh)/cv.height,(x+512)/1024,1-y/cv.height]);return}g.fillStyle=s.k==='gate'?(s.s==='w'?'#f3f2ed':s.s==='y'?'#f3c41b':s.s==='o'?'#8d959b':'#00814a'):s.k==='store'?['#e9e6dc','#4c3a34','#34495a','#3d5648','#e4d9bd'][+s.s||0]:s.k==='name'||s.k==='st'?'#eef0ee':s.k==='mall'?'#dfeaee':'#24272b';g.fillRect(x,y,512,rh);if(s.k==='st'&&s.s==='l'){g.fillStyle='#b4b9ba';for(let i=0;i<6;i++)g.fillRect(x,y+7+i*10,512,3)}g.fillStyle=s.k==='store'?(['0','4'].includes(s.s)?'#33302c':'#f4f1e8'):s.k==='name'?'#2c4a40':s.k==='st'?'#0b6b41':s.k==='mall'?'#3b4a52':'#fff';g.textBaseline='middle';
      if(gate){if(s.s==='y'||s.s==='w')g.fillStyle='#17191b';g.textAlign='center';g.font='700 38px sans-serif';const en=s.t2||'',tw=g.measureText(s.t).width;g.font='500 22px sans-serif';const ew=en?g.measureText(en).width+18:0,sq=8/(s.w/s.h),k=Math.min(1,480/((tw+ew)*sq));g.save();g.translate(x+256,y+33);g.scale(k*sq,k);g.textAlign='left';g.font='700 38px sans-serif';g.fillText(s.t,-(tw+ew)/2,0);g.font='500 22px sans-serif';g.fillText(en,-(tw+ew)/2+tw+18,3);g.restore();(s.c||[]).forEach((v,j,a)=>{g.fillStyle='#'+(v+16777216).toString(16).slice(1);g.fillRect(x+512*j/a.length,y+56,512/a.length,8)})}
      else{g.font='700 50px sans-serif';g.textAlign=s.s==='r'?'right':s.s==='l'?'left':'center';g.fillText(s.t,x+(s.s==='r'?492:s.s==='l'?20:256),y+35,s.s?96:480);if(s.s){const q=x+(s.s==='l'?120:20);g.fillStyle='#0c0d0f';g.fillRect(q,y+26,372,32);g.textAlign='left';g.font='500 17px sans-serif';g.fillStyle='#e8e8e4';g.fillText(s.t2||'',q+4,y+13);g.fillStyle='#d98a2b';for(const [a,b,h] of [[8,96,33],[150,70,33],[262,90,33],[8,96,48],[150,70,48],[262,90,48]])g.fillRect(q+a,y+h,b,5)}}
      UVR.push([x/1024,1-(y+rh)/cv.height,(x+512)/1024,1-y/cv.height])});
    const B=Buf();S.forEach((s,i)=>{const [u0,v0,u1,v1]=UVR[idx[i]],c=Math.cos(s.r),q=Math.sin(s.r),y=Y(s.f)+s.y,w=s.w/2,t=.09;
      for(const f of [1,-1]){const [u0,v0,u1,v1]=UVR[(f>0?idx:bak)[i]],nx=q*f,nz=c*f,ax=c*f,az=-q*f,p=(a,h)=>[s.x+ax*a+nx*t,y+h,s.z+az*a+nz*t];B.quad(p(-w,0),p(w,0),p(w,s.h),p(-w,s.h),[nx,0,nz],0xffffff,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]])}
      const e=(a,h,n)=>[s.x+c*a+q*t*n,y+h,s.z-q*a+c*t*n],uv=[u0+.002,v1-.004],k=[uv,uv,uv,uv];for(const a of [-w,w])B.quad(e(a,0,-1),e(a,0,1),e(a,s.h,1),e(a,s.h,-1),[Math.sign(a)*c,0,-Math.sign(a)*q],0xffffff,k);B.quad(e(-w,0,-1),e(w,0,-1),e(w,0,1),e(-w,0,1),[0,-1,0],0xffffff,k)});
    const tx=new THREE.CanvasTexture(cv);tx.anisotropy=4;return B.mesh(door(new THREE.MeshBasicMaterial({map:tx,side:THREE.DoubleSide}),cut))}
  /* ---- hand-placed parts of one station front: thin roofs, glass stairs, facades, trees, an arcade gate, Sunplaza (T.nf, T.fac, T.arch, T.sun) ---- */
  const shade=(k,f)=>{const c=new THREE.Color(k).multiplyScalar(f);return Math.min(255,c.r*255)<<16|Math.min(255,c.g*255)<<8|Math.min(255,c.b*255)};
  function north(T,Y,S,CE){const B=Buf(),L=Buf(),W=Buf(),GL=Buf(),F=Buf(),FL=Buf(),y0=Y(T.ground),nf=T.nf||{};
    const nrm=(a,b,c)=>{const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...n)||1;return n.map(v=>v/l)};
    const qd=(K,a,b,c,d,k,n)=>{n=n||nrm(a,b,c);if(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])<1e-4)n=nrm(a,c,d);K.quad(a,b,c,d,n,k)};
    const bx=(K,x,z,y,w,h,d,r,k)=>{const c=Math.cos(r),s=Math.sin(r),q=(a,b)=>[x+a*c+b*s,z-a*s+b*c],R=[q(-w/2,-d/2),q(w/2,-d/2),q(w/2,d/2),q(-w/2,d/2)];walls(K,R,y,y+h,k);K.quad(...R.map(p=>[p[0],y+h,p[1]]),[0,1,0],k);if(y>y0+.3)K.quad(...R.map(p=>[p[0],y,p[1]]),[0,-1,0],shade(k,.8))};
    const cy=(K,x,z,y,r,h,k,n,r2)=>{n=n||10;r2=r2===undefined?r:r2;const p=(i,q,yy)=>[x+Math.cos(i*6.2832/n)*q,yy,z+Math.sin(i*6.2832/n)*q];for(let i=0;i<n;i++){const m=(i+.5)*6.2832/n;K.quad(p(i,r,y),p(i+1,r,y),p(i+1,r2,y+h),p(i,r2,y+h),[Math.cos(m),0,Math.sin(m)],k);if(r2>.02)K.quad([x,y+h,z],p(i,r2,y+h),p(i+1,r2,y+h),[x,y+h,z],[0,1,0],k)}};
    const cz=nf.cz===undefined?-1e9:nf.cz,pick=(m,z)=>z<cz?(m===1?FL:F):m===2?GL:m===1?L:B;
    for(const q of nf.q||[]){const v=i=>[q[2+i*3],y0+q[3+i*3],q[4+i*3]];qd(pick(q[0],q[4]),v(0),v(1),v(2),v(3),q[1])}
    for(const b of nf.b||[])bx(pick(b[0],b[3]),b[2],b[3],y0+b[4],b[5],b[6],b[7],b[8],b[1]);
    for(const c of nf.c||[])cy(B,c[1],c[2],y0+c[3],c[4],c[5],c[0],c[4]>.5?18:10);
    // a tree: trunk and clumps of leaves, darker underneath
    for(const [x,z,h,r,sd] of nf.t||[]){let s=sd*9301+49297;const R=()=>(s=(s*9301+49297)%233280)/233280,small=h<2;if(!small){cy(B,x,z,y0,.2,h*.5,0x5d4c3e,6,.12)}
      const n=small?3:13;for(let i=0;i<n;i++){const a=R()*6.283,e=R(),q=small?r*.35:r*(.15+.72*R())*(1-.45*e),cx=x+Math.cos(a)*q,cz=z+Math.sin(a)*q,cyy=y0+(small?h*.55:h*(.45+.42*e)),rr=(small?r*.75:r*(.34+.2*R())),K=0x3f6b35;
        const g=[],N=7,M=5;for(let j=0;j<=M;j++)for(let i2=0;i2<=N;i2++){const t=j/M*Math.PI,p=(i2%N)/N*6.283,w=rr*(1+.16*Math.sin((i2%N)*2.7+j*3.1+i));g.push([cx+Math.sin(t)*Math.cos(p)*w,cyy+Math.cos(t)*w*.85,cz+Math.sin(t)*Math.sin(p)*w])}
        for(let j=0;j<M;j++)for(let i2=0;i2<N;i2++){const a=g[j*(N+1)+i2],b=g[j*(N+1)+i2+1],c=g[(j+1)*(N+1)+i2+1],d=g[(j+1)*(N+1)+i2];const f=(1.22-.55*j/M)*(.8+.35*e)*(.88+.24*((i2*7+j*5+i*3)%5)/4),m=[(a[0]+c[0])/2-cx,(a[1]+c[1])/2-cyy,(a[2]+c[2])/2-cz],l=Math.hypot(...m)||1;B.quad(a,b,c,d,m.map(v=>v/l),shade(K,f))}}}
    // thin roofs: a sharp rim, a soffit that hangs lower inside, seams and round lamps
    for(const s of nf.s||[]){const r=pts(s.p),n=r.length,sg=area(r)>0?1:-1,h=(p,o)=>y0+s.y+(s.k?s.k*((s.z||0)-p[1]):0)+o,off=(d)=>r.map((b,i)=>{const a=r[(i+n-1)%n],c=r[(i+1)%n],u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]],lu=Math.hypot(...u)||1,lv=Math.hypot(...v)||1,n1=[-u[1]/lu*sg,u[0]/lu*sg],n2=[-v[1]/lv*sg,v[0]/lv*sg],m=1+n1[0]*n2[0]+n1[1]*n2[1],k=d/Math.max(.5,m);return[b[0]+(n1[0]+n2[0])*k,b[1]+(n1[1]+n2[1])*k]}),q=off(s.b);
      const flat=(R,o,up,k,K)=>{const T3=THREE.ShapeUtils.triangulateShape(R.map(p=>new THREE.Vector2(p[0],p[1])),[]);for(const t of T3){const v=t.map(j=>[R[j][0],h(R[j],o),R[j][1]]);(K||B).quad(v[0],v[1],v[2],v[2],[0,up,0],k)}};
      flat(r,s.t,1,0xaeb3b5);flat(q,0,-1,s.c||0xa9aeb0,L);
      for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n],c=q[i],d=q[(i+1)%n],P=(p,o)=>[p[0],h(p,o),p[1]];qd(L,P(c,0),P(d,0),P(b,s.t-.13),P(a,s.t-.13),s.c?shade(s.c,1.18):0xb9bec0,[0,-1,0]);qd(B,P(a,s.t-.13),P(b,s.t-.13),P(b,s.t),P(a,s.t),0xfafbfa)}
      const xs=q.map(p=>p[0]),zs=q.map(p=>p[1]),ins=(x,z,R)=>{let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++)if((R[i][1]>z)!==(R[j][1]>z)&&x<(R[j][0]-R[i][0])*(z-R[i][1])/(R[j][1]-R[i][1])+R[i][0])c=!c;return c},X0=Math.min(...xs),X1=Math.max(...xs),Z0=Math.min(...zs),Z1=Math.max(...zs);
      const seg=(x,z,dx,dz)=>{const a=[x,z],b=[x+dx,z+dz];if(!ins(a[0]+dx*.1,a[1]+dz*.1,q)||!ins(b[0]-dx*.1,b[1]-dz*.1,q))return;const w=.018,nx=dz?w:0,nz=dx?w:0,P=(p,i)=>[p[0]+nx*i,h(p,-.012),p[1]+nz*i];B.quad(P(a,-1),P(b,-1),P(b,1),P(a,1),[0,-1,0],0xaab0b2)};
      for(let x=X0+2;x<X1;x+=2.6)for(let z=Z0;z<Z1;z+=.8)seg(x,z,0,.8);
      for(let x=X0+3.3,i=0;x<X1;x+=5.2,i++)for(let z=Z0+1.6;z<Z1;z+=3.6)if(ins(x,z,q)&&ins(x+.4,z+.4,q)&&ins(x-.4,z-.4,q)){for(let k=0;k<8;k++){const a=k*.7854,b=a+.7854;L.quad([x,h([x,z],-.02),z],[x+Math.cos(a)*.17,h([x,z],-.02),z+Math.sin(a)*.17],[x+Math.cos(b)*.17,h([x,z],-.02),z+Math.sin(b)*.17],[x,h([x,z],-.02),z],[0,-1,0],0xfffdf0)}}}
    for(const [x,y,z,r,k,k2] of T.disc||[])for(const [q,c,o] of [[r,k,0],[r*.82,k2,.03],[r*.25,k,.05]])for(let i=0;i<20;i++){const a=i*.31416,b=a+.31416,p=t=>[x+Math.cos(t)*q,y0+y+Math.sin(t)*q,z+o];F.quad([x,y0+y,z+o],p(a),p(b),[x,y0+y,z+o],[0,0,1],c)}
    // the arcade: pointed ribs and pale glass down the street
    if(T.arch){const A=T.arch,w=A.w/2,H=A.y1-A.y0,N=10,f=(c,u,g,dy)=>[c[0]+u*(w+g),y0+A.y0+(H+g)*(1-Math.pow(Math.abs(u),1.9))+(dy||0),c[1]];A.ax.forEach((c,i)=>{const d=A.ax[i+1];
        for(let j=0;j<N;j++){const u=-1+2*j/N,v=u+2/N;if(d)qd(FL,f(c,u,0),f(c,v,0),f(d,v,0),f(d,u,0),shade(0xb9dcd4,.86+.16*(1-Math.abs(u+.1))-.012*Math.min(12,i)));
          for(const [g0,dz] of i?[[0,0]]:[[0,0],[.28,.25],[.56,.5]]){const e=.22,z=[c[0],c[1]+dz];qd(F,f(z,u,g0-.06),f(z,v,g0-.06),f(z,v,g0+e),f(z,u,g0+e),i?0x6f7f63:0xb3a24e,[0,0,1]);const y=[z[0],z[1]-.25];qd(F,f(z,u,g0-.06),f(z,v,g0-.06),f(y,v,g0-.06),f(y,u,g0-.06),i?0x5d6c54:0x8d8040,[0,-1,0])}}
        if(d)for(const s of [-1,1]){const a=f(c,s,0),b=f(d,s,0);qd(F,[a[0],a[1]-.35,a[2]],[b[0],b[1]-.35,b[2]],b,a,0x7b8a70,[-s,0,0]);
          if(i<30){const k=[0xb8a068,0xa2605a,0x5f7c92,0xdcdad0,0x6c8a76][(i*3+(s>0?1:0))%5],x=c[0]+s*(w-.05);bx(F,x-s*.35,c[1]-1.2,y0+3.3,.12,.7,.9,0,k)}}});
      const e=A.ax[0];for(const s of [-1,1])for(const r of [.42])for(let i=0;i<14;i++){const a=i*.4488,b=a+.4488,x=e[0]+s*2.25,y=y0+4.55,z=e[1]+.3;FL.quad([x,y,z],[x+Math.cos(a)*r,y+Math.sin(a)*r,z],[x+Math.cos(b)*r,y+Math.sin(b)*r,z],[x,y,z],[0,0,1],0xf7f2dc)}}
    // facades: the outline and the height are the map's, the windows, shops and boards are made up
    const inR=(x,z,p)=>{let q=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])q=!q;return q},PAL=[0xa8564c,0x54708f,0xb9a066,0x5f8470,0xe6e4dc,0xad7858,0x756a7f,0x3c4c60];
    for(const [bi,st,col,ns,bl] of T.fac||[]){const b=T.bld[bi],r=pts(b.slice(2)),ccw=area(r)>0?1:-1,Hh=Math.abs(b[0])*S,yb=y0-.05,yt=yb+Hh,g=4.3,nf2=Math.max(1,Math.round((Hh-g-1)/3.7)),fh=(Hh-g-1)/nf2;
      F.face(r,[],yt,1,0x8f9294);let ei=0;const xs=r.map(p=>p[0]),zs=r.map(p=>p[1]),cx=xs.reduce((a,v)=>a+v)/r.length,cz=zs.reduce((a,v)=>a+v)/r.length,ww=Math.max(...xs)-Math.min(...xs);
      bx(F,cx,cz,yt,Math.min(5,ww*.4),2.8,3.4,0,shade(col,.85));cy(F,cx+ww*.24,cz-1,yt,.9,2,0xc9cdcc,10);
      r.forEach((a,i)=>{const c=r[(i+1)%r.length],Lh=Math.hypot(c[0]-a[0],c[1]-a[1]);if(Lh<.6)return;const u=[(c[0]-a[0])/Lh,(c[1]-a[1])/Lh],n=[u[1]*ccw,-u[0]*ccw],mx=(a[0]+c[0])/2+n[0]*2.2,mz=(a[1]+c[1])/2+n[1]*2.2,open=!T.bld.some((o,j)=>j!==bi&&inR(mx,mz,o.slice(2)));
        const P=(s,y,o)=>[a[0]+u[0]*s+n[0]*o,yb+y,a[1]+u[1]*s+n[1]*o],N3=[n[0],0,n[1]],R=(K,s0,s1,h0,h1,o,k)=>K.quad(P(s0,h0,o),P(s1,h0,o),P(s1,h1,o),P(s0,h1,o),N3,k),
          BX=(K,s0,s1,h0,h1,o0,o1,k)=>{R(K,s0,s1,h0,h1,o1,k);K.quad(P(s0,h1,o0),P(s1,h1,o0),P(s1,h1,o1),P(s0,h1,o1),[0,1,0],shade(k,1.05));K.quad(P(s0,h0,o0),P(s1,h0,o0),P(s1,h0,o1),P(s0,h0,o1),[0,-1,0],shade(k,.65));K.quad(P(s0,h0,o0),P(s0,h0,o1),P(s0,h1,o1),P(s0,h1,o0),[-u[0],0,-u[1]],shade(k,.85));K.quad(P(s1,h0,o0),P(s1,h0,o1),P(s1,h1,o1),P(s1,h1,o0),[u[0],0,u[1]],shade(k,.85))};
        R(F,0,Lh,0,Hh,0,col);BX(F,0,Lh,Hh-.05,Hh+.55,-.25,.1,shade(col,.92));if(!open||Lh<2)return;const front=n[1]>.55||(n[0]<-.6&&cx>40)||(Math.abs(n[0])>.3&&cx<0&&n[0]<0),e=ei++;
        // street level: shop glass, lit inside, a coloured board above, an awning
        const m=Math.max(1,Math.round(Lh/4.6)),sw=Lh/m;R(F,0,Lh,0,.35,.03,0x77736c);for(let j=0;j<m;j++){const s0=j*sw+.18,s1=(j+1)*sw-.18,k=PAL[(bi*3+j*5+e)%8],lit=(j+bi)%4!==3;R(F,s0-.18,s0,0,g,.05,shade(col,.8));
            if(!lit){R(F,s0,s1,.2,3,.04,0x9ea3a4);for(let q=.5;q<3;q+=.28)R(F,s0,s1,q,q+.03,.05,0x83888a)}else{R(FL,s0,s1,.35,2.95,.04,[0xf2e3bd,0xe9ecdf,0xf5d9a6][(j+bi)%3]);for(let q=0;q<4;q++)R(F,s0+.15+q*(s1-s0)/4.2,s0+.15+(q+.62)*(s1-s0)/4.2,.55,1.1+.5*((q+j)%3),.05,[0x8a5a48,0x5b6a72,0xa58a56,0x5d7a60][(q+j*2+bi)%4]);
              for(let q=0;q<=3;q++)R(F,s0+(s1-s0)*q/3-.035,s0+(s1-s0)*q/3+.035,.35,2.95,.07,0x4a4e50);R(F,s0,s1,2.2,2.27,.07,0x4a4e50)}
            BX(F,s0-.1,s1+.1,3.15,3.95,0,.22,k);const w=s1-s0;for(let q=0;q<3;q++)R(F,s0+w*(.1+q*.2),s0+w*(.1+q*.2+.13),3.36,3.74,.235,k===0xe6e4dc||k===0xb9a066?0x333436:0xf6f6f2);R(F,s0+w*.72,s0+w*.92,3.48,3.62,.235,k===0xe6e4dc?0x8a8c8c:0xf0eee2);
            if((j+e+bi)%3===0){const q=shade(k,.9);F.quad(P(s0,3.12,.1),P(s1,3.12,.1),P(s1,2.65,1.1),P(s0,2.65,1.1),[0,1,0],q);R(F,s0,s1,2.45,2.65,1.1,shade(q,.85))}}
        // upper floors
        for(let q=0;q<nf2;q++){const h0=g+q*fh,w0=h0+fh*.24,w1=h0+fh*.82;
          if(st==='rib'){R(F,.5,Lh-.5,w0,w1,.03,0x5d6f7b);R(F,.5,Lh-.5,w1-.35,w1,.04,0x46545e);for(let s=.5;s<=Lh-.45;s+=1.5)R(F,s-.04,s+.04,w0,w1,.07,0xc3c8ca);BX(F,.4,Lh-.4,w0-.14,w0,0,.16,shade(col,1.06));for(let s=.5,z=0;s<Lh-2;s+=1.5,z++)if((z*7+q*5+bi)%6===0)R(F,s+.05,s+1.45,w0+.5,w1-.36,.05,0xd9dcd6)}
          else if(st==='gls'){R(F,.3,Lh-.3,h0+.25,h0+fh-.1,.03,(q+e)%2?0x6f8792:0x778f99);R(F,.3,Lh-.3,h0+.1,h0+.35,.06,0xb7c0c2);for(let s=.3;s<=Lh-.25;s+=1.25)R(F,s-.03,s+.03,h0,h0+fh,.07,0xccd3d4)}
          else{const k=Math.max(1,Math.floor((Lh-.5)/2.7)),d=Lh/k;for(let j=0;j<k;j++){const s0=j*d+d*.2,s1=(j+1)*d-d*.2;R(F,s0-.09,s1+.09,w0-.09,w1+.09,.03,shade(col,1.12));R(F,s0,s1,w0,w1,.05,0x566772);R(F,s0,s1,w1-.4,w1,.06,0x3f4c55);R(F,(s0+s1)/2-.03,(s0+s1)/2+.03,w0,w1,.07,0xc9cdcc);if((j*5+q*3+bi)%4===0)R(F,s0,(s0+s1)/2,w0,w1-.4,.06,0xd3d2c4);BX(F,s0-.15,s1+.15,w0-.2,w0-.09,0,.14,shade(col,.95))}}
          R(F,0,Lh,h0-.04,h0+.04,.02,shade(col,.82));
          if(front&&ns&&q<ns-1&&(q+bi)%2===0&&Lh>4){const k=PAL[(bi+q*3)%8],s1=Math.min(Lh-.4,Lh*(.55+.1*(q%3)));BX(F,.4,s1,h0+.12,h0+.95,.05,.2,k);for(let z=0;z<4;z++)R(F,.4+(s1-.4)*(.08+z*.16),.4+(s1-.4)*(.08+z*.16+.11),h0+.33,h0+.74,.22,k===0xe6e4dc||k===0xb9a066?0x333436:0xf6f6f2)}}
        if(st==='bay'&&front&&Lh>6){const s0=Lh*.62,s1=Lh*.9;BX(F,s0,s1,g+.6,Hh-1.6,0,.7,0x3d464d);for(let q=0;q<nf2;q++){R(F,s0,s1,g+q*fh+.35,g+q*fh+.75,.72,0xb7a094);for(const t of [.33,.66])R(F,s0+(s1-s0)*t-.03,s0+(s1-s0)*t+.03,g+.6,Hh-1.6,.73,0x6b757b)}}
        // a stack of boards sticking out at the corner
        if(front&&ns&&bl!==undefined&&Lh>3){const s=(bl==='l'?.35:Lh-.35),h0=g+.5,k=Math.min(ns+2,Math.floor((Hh-g-2)/1.75));for(let q=0;q<k;q++){const c2=PAL[(bi*5+q*3)%8],a0=P(s-.11,h0+q*1.75,.25),y=yb+h0+q*1.75,o0=.25,o1=1.3;for(const v of [-.11,.11])F.quad(P(s+v,h0+q*1.75,o0),P(s+v,h0+q*1.75,o1),P(s+v,h0+q*1.75+1.65,o1),P(s+v,h0+q*1.75+1.65,o0),[u[0]*Math.sign(v),0,u[1]*Math.sign(v)],c2);R(F,s-.11,s+.11,h0+q*1.75,h0+q*1.75+1.65,o1,shade(c2,.8));
            for(const v of [-.13,.13])for(let z=0;z<3;z++)F.quad(P(s+v,h0+q*1.75+.25+z*.45,.5),P(s+v,h0+q*1.75+.25+z*.45,1.05),P(s+v,h0+q*1.75+.52+z*.45,1.05),P(s+v,h0+q*1.75+.52+z*.45,.5),[u[0]*Math.sign(v),0,u[1]*Math.sign(v)],c2===0xe6e4dc||c2===0xb9a066?0x333436:0xf4f4ee)}}
        // one roof board
        if(front&&ns>=4&&n[1]>.5&&Lh>7){const k=PAL[(bi+1)%8],s0=Lh*.15,s1=Lh*.85;for(let s=s0;s<=s1;s+=(s1-s0)/4)R(F,s-.06,s+.06,Hh,Hh+1.3,-.5,0x5a5f61);BX(F,s0,s1,Hh+1.2,Hh+4.4,-.7,-.45,k);const w=s1-s0;for(let z=0;z<4;z++)R(F,s0+w*(.1+z*.21),s0+w*(.1+z*.21+.15),Hh+2,Hh+3.6,-.43,k===0xe6e4dc||k===0xb9a066?0x333436:0xf6f6f2)}
      })}
    // Nakano Sunplaza: two tall white fins, a leaning back, a sloped glass hall in front
    if(T.sun){const U2=T.sun,H=U2.H,o=U2.o,u=U2.u,e=[u[1],-u[0]],P=(w,s,y)=>[o[0]+e[0]*w+u[0]*s,y0+y,o[1]+e[1]*w+u[1]*s],pf=[[0,0],[-81,0],[-81,.1],[-52,.4],[-34,.72],[-26,1],[0,1]],back=t=>{for(let i=2;i<5;i++)if(t<=pf[i+1][1]||i===4){const a=pf[i],b=pf[i+1],k=Math.max(0,Math.min(1,(t-a[1])/(b[1]-a[1])));return t<.1?-81:a[0]+(b[0]-a[0])*k}};
      const M=22;for(const [w0,w1,top,so,c] of [[0,7.6,.985,0,0xf1f1ee],[41.6,48.7,1.03,0,0xf4f4f1],[7.6,41.6,.94,-2.2,0xe8e9e6]]){for(let i=0;i<M;i++){const a=top*i/M,b=top*(i+1)/M,sa=back(Math.min(1,a)),sb=back(Math.min(1,b));
          qd(F,P(w0,so,a*H),P(w1,so,a*H),P(w1,so,b*H),P(w0,so,b*H),c,[u[0],0,u[1]]);qd(F,P(w0,sa,a*H),P(w1,sa,a*H),P(w1,sb,b*H),P(w0,sb,b*H),c,[-u[0],.3,-u[1]]);
          for(const w of [w0,w1]){const sd=w===w0?-1:1;qd(F,P(w,so,a*H),P(w,sa,a*H),P(w,sb,b*H),P(w,so,b*H),shade(c,.93),[e[0]*sd,0,e[1]*sd]);if(so===0)qd(F,P(w+sd*.06,-1,b*H-.35),P(w+sd*.06,sb+1,b*H-.35),P(w+sd*.06,sb+1,b*H),P(w+sd*.06,-1,b*H),0xb9bcba,[e[0]*sd,0,e[1]*sd])}
          if(so&&i>4&&i<M-1){const mid=i>9&&i<13,h0=a*H+(mid?.5:1.6),h1=b*H-(mid?.3:1.4);for(let j=0;j<11;j++){const x0=w0+1.4+j*2.86;qd(F,P(x0,so+.08,h0),P(x0+(mid?2.4:2.1),so+.08,h0),P(x0+(mid?2.4:2.1),so+.08,h1),P(x0,so+.08,h1),mid?0x3f4c55:0x6d7a82,[u[0],0,u[1]])}}}
        qd(F,P(w0,so,top*H),P(w1,so,top*H),P(w1,back(1),top*H),P(w0,back(1),top*H),c,[0,1,0])}
      const g0=[4,26.5,5],g1=[38,26.5,5];for(let j=0;j<9;j++){const a=4+34*j/9,b=4+34*(j+1)/9;for(let i=0;i<5;i++){const t=i/5,v=(i+1)/5;qd(F,P(a+.12,26.5*(1-t),5+21*t),P(b-.12,26.5*(1-t),5+21*t),P(b-.12,26.5*(1-v)+.35,5+21*v-.3),P(a+.12,26.5*(1-v)+.35,5+21*v-.3),(i+j)%2?0x5f7374:0x687d7d,[u[0]*.6,.8,u[1]*.6])}}
      qd(F,P(4,26.4,4.9),P(38,26.4,4.9),P(38,0,25.8),P(4,0,25.8),0xc9cecb,[u[0]*.6,.8,u[1]*.6]);qd(F,P(3,26.6,3.6),P(39,26.6,3.6),P(39,26.6,5),P(3,26.6,5),0xf1f1ee,[u[0],0,u[1]]);qd(FL,P(4,25.5,.3),P(38,25.5,.3),P(38,25.5,3.6),P(4,25.5,3.6),0xb9c4bd,[u[0],0,u[1]]);
      for(const w of [3.4,38.6]){const sd=w<10?-1:1;qd(F,P(w,27,0),P(w,0,0),P(w,0,27.5),P(w,27,5.6),0xefefec,[e[0]*sd,0,e[1]*sd])}}
    const add=(K,m,cut)=>{if(!K.P.length)return;const o=K.mesh(m);if(cut)o.userData.open=1;o.name='north';G.add(o);return o};
    add(B,lit());add(L,door(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));add(F,lit({},0,true),1);add(FL,door(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),true),1);
    const gl=add(GL,lit({transparent:true,opacity:.42,depthWrite:false}));if(gl)gl.renderOrder=3}
  /* ---- inside of any station (town/naka.py): lit ceiling, full-height walls and shop fronts, cased pillars. Pictures are painted from data, no photos ---- */
  function paint(t,w,h,px,rep){const c=document.createElement('canvas');[c.width,c.height]=px;const g=c.getContext('2d'),sx=px[0]/w,sy=px[1]/h,hx=k=>'#'+(k+16777216).toString(16).slice(1);g.fillStyle=hx(t.bg);g.fillRect(0,0,c.width,c.height);
    for(const [k,x,y,a,b] of t.r){g.fillStyle=hx(k);g.fillRect(x*sx,c.height-(y+b)*sy,Math.max(1,a*sx),Math.max(1,b*sy))}
    for(const [k,x,y,q,s] of t.x||[]){g.fillStyle=hx(k);g.textAlign='center';g.textBaseline='middle';g.font='700 '+Math.round(q*sy)+'px sans-serif';g.fillText(s,x*sx,c.height-y*sy)}
    const m=new THREE.CanvasTexture(c);m.wrapS=m.wrapT=THREE.RepeatWrapping;m.anisotropy=8;return m}
  function inside(T,Y,TEF,lim){for(const [f,TE] of Object.entries(TEF)){const n=(T.tenf||{})[f]||T.ten,ca=Math.cos(n.a)/n.w,sa=Math.sin(n.a)/n.w;if(!TE.P.length)continue;   /* one ceiling picture per floor (T.tenf), or the same one everywhere */
      for(let i=0;i<TE.UV.length;i+=2){const x=TE.UV[i],z=TE.UV[i+1];TE.UV[i]=x*ca+z*sa;TE.UV[i+1]=z*ca-x*sa}const o=TE.mesh(door(new THREE.MeshBasicMaterial({map:paint(n,n.w,n.w,[n.px,n.px]),side:THREE.DoubleSide})));o.name='ten';G.add(o)}
    const HB=(T.hb||[]).map(r=>({0:r[0],p:r.slice(1)}));   /* stair openings: no band floats over them */
    const EB=Buf(),TJ=Buf(),TD=Buf(),K=T.ntex.map(Buf),h=T.ntex[0].h,face=(k,a,b,f,nx,nz,u0,u1)=>{const y=Y(f)+.02,t=Y(f)+Math.min(h,lim);K[k].quad([a[0],y,a[1]],[b[0],y,b[1]],[b[0],t,b[1]],[a[0],t,a[1]],[nx,0,nz],0xffffff,[[u0,0],[u1,0],[u1,1],[u0,1]])};
    for(const q of T.kb||[]){const P=pts(q.slice(3));let run=0,W=0;for(let i=0;i+1<P.length;i++){const l=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);if(l>=.05)W+=l}
      for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)continue;const nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L;
        for(const e of [1,-1]){const k=q[e>0?1:2],w=T.ntex[k].w,o=.06*e;face(k,[a[0]+nx*o,a[1]+nz*o],[b[0]+nx*o,b[1]+nz*o],q[0],nx*e,nz*e,...(e>0&&(T.ntex[k].x||[]).length?[(W-run)/w,(W-run-L)/w]:[run/w,(run+L)/w]));   /* 文字のある模様は、裏の面（e=1）を反対の端から数える。同じ向きに貼ると鏡文字になる（12.31 点検） */
          if(L>.6&&k!==4&&!HB.some(r=>r[0]===q[0]&&hit(r.p,{x:(a[0]+b[0])/2+nx*.3*e,z:(a[1]+b[1])/2+nz*.3*e}))){const y=Y(q[0])+.03,i=.07*e,m=.52*e;EB.quad([a[0]+nx*i,y,a[1]+nz*i],[b[0]+nx*i,y,b[1]+nz*i],[b[0]+nx*m,y,b[1]+nz*m],[a[0]+nx*m,y,a[1]+nz*m],[0,1,0],0x8c8a84)}}run+=L}}   /* a darker stone band along the foot of each wall */
    const up=(p,e,a0,a1,b0,b1)=>{const t=T.ntex[8],L=Math.hypot(e[0]-p[0],e[1]-p[1]);K[8].quad([p[0],a0,p[1]],[e[0],a1,e[1]],[e[0],b1,e[1]],[p[0],b0,p[1]],[(e[1]-p[1])/L,0,-(e[0]-p[0])/L],0xffffff,[[0,a0/t.h],[L/t.w,a1/t.h],[L/t.w,b1/t.h],[0,b0/t.h]])};
    for(const q of T.sw||[]){const y=Y(q[0])+.02;up([q[1],q[2]],[q[3],q[4]],y,y,y+q[5],y+q[6])}   /* the filled-in side under each flight */
    for(const q of T.sh||[]){const a=Y(q[0])+q[1],b=Y(q[2])+q[3];up([q[4],q[5]],[q[6],q[7]],a,a,b,b)}   /* above the ceiling, the stairwell up to the next floor */
    if((T.sk||[]).length){const B=Buf(),t=T.ntex[14];for(const q of T.sk){const L=Math.hypot(q[3]-q[1],q[4]-q[2]),y=Y(q[0])+.02,n=Math.max(1,Math.round(L/t.w));if(L>.05)B.quad([q[1],y,q[2]],[q[3],y,q[4]],[q[3],y+t.h,q[4]],[q[1],y+t.h,q[2]],[(q[4]-q[2])/L,0,-(q[3]-q[1])/L],0xffffff,[[0,0],[n,0],[n,1],[0,1]])}const o=B.mesh(lit({map:paint(t,t.w,t.h,t.px),transparent:true,opacity:.72,depthWrite:false},0,false));o.renderOrder=3;o.name='saku';G.add(o)}   /* glass rail round each opening in the floor */
    const col=(f,R)=>{const c=area(R)>0?1:-1,kd=T.ntex[13]&&Math.abs(Math.round(R[0][0]*3+R[0][1]*7))%4===0?13:7;for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.02)continue;face(L>.7?kd:7,a,b,f,(b[1]-a[1])/L*c,-(b[0]-a[0])/L*c,0,1)}};
    for(const q of T.kc||[])col(q[0],pts(q.slice(1)));
    const lv=T.nk||[];for(const [x,z,f] of root.__piers||[]){const e=.71;for(const g of lv)if(g<f&&g>=T.ground&&f-g<=2)col(g,[[x-e,z-e],[x+e,z-e],[x+e,z+e],[x-e,z+e]])}   /* the pillars that carry the tracks */
    for(const q of T.tj||[]){const P=pts(q.slice(1)),y=Y(q[0])+.035;for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)continue;const nx=(b[1]-a[1])/L*.15,nz=-(b[0]-a[0])/L*.15;TJ.quad([a[0]+nx,y,a[1]+nz],[b[0]+nx,y,b[1]+nz],[b[0]-nx,y,b[1]-nz],[a[0]-nx,y,a[1]-nz],[0,1,0],0xffffff,[[0,0],[L/.3,0],[L/.3,1],[0,1]])}
      P.forEach((a,i)=>{const b=P[i+1]||P[i-1],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=(b[0]-a[0])/L*.3,z=(b[1]-a[1])/L*.3,e=i&&P[i+1]?1:0,v=(s,t)=>[a[0]+x*s-z*t,y+.006,a[1]+z*s+x*t];TD.quad(v(-1,-1),v(1,-1),v(1,1),v(-1,1),[0,1,0],0xffffff,[[0,0],[2,0],[2,2],[0,2]])})}   /* guessed tactile line between gates and stairs: bars along it, dots where it turns or ends */
    for(const [b,n,t] of [[TJ,'tenji',{bg:0xe0ad2c,r:[0,1,2,3].map(i=>[0xf6cf58,.03,.025+i*.07,.24,.035])}],[TD,'tenten',{bg:0xe0ad2c,r:[0,1,2,3,4].flatMap(i=>[0,1,2,3,4].map(j=>[0xf6cf58,.015+i*.058,.015+j*.058,.03,.03]))}]])if(b.P.length){const o=b.mesh(lit({map:paint(t,.3,.3,[64,64]),polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6},0,false));o.name=n;G.add(o)}
    if(EB.P.length){const o=EB.mesh(lit({polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4},0,false));o.name='fuchi';G.add(o)}
    K.forEach((b,k)=>{if(!b.P.length)return;const t=T.ntex[k],em=t.e?{emissive:0xffffff,emissiveIntensity:.25,emissiveMap:paint({bg:0,r:t.e},t.w,t.h,t.px.map(v=>v/2))}:{},o=b.mesh(lit(Object.assign({map:paint(t,t.w,t.h,t.px)},em),0,k!==8));o.name='naka'+k;G.add(o)})}
  /* ---- painted walls (T.tex, T.kabe) and roofs lofted between rings (T.loft): shapes are data, one draw call per picture ---- */
  function renga(T,Y,S){const y0=Y(T.ground),hx=c=>'#'+(c+16777216).toString(16).slice(1);
    for(const [name,t] of Object.entries(T.tex||{})){const B=Buf(),K=(T.kabe||[]).filter(k=>k.t===name);if(!K.length)continue;
      const c=document.createElement('canvas');[c.width,c.height]=t.px;const g=c.getContext('2d'),sx=t.px[0]/t.w,sy=t.px[1]/t.h;g.fillStyle=hx(t.bg);g.fillRect(0,0,c.width,c.height);
      if(t.me){g.fillStyle='rgba(60,20,12,.16)';for(let y=0,i=0;y<c.height;y+=4,i++){g.fillRect(0,y,c.width,1);for(let x=(i%2)*6;x<c.width;x+=12)g.fillRect(x,y,1,4)}}
      for(const [k,x,y,w,h,m] of t.r){g.fillStyle=hx(k);const X=x*sx,Q=c.height-(y+h)*sy;if(m===1){g.beginPath();g.ellipse(X+w*sx/2,c.height-y*sy,w*sx/2,h*sy,0,Math.PI,0);g.fill()}else if(m===2){g.beginPath();g.ellipse(X+w*sx/2,Q+h*sy/2,w*sx/2,h*sy/2,0,0,7);g.fill()}else if(m===3){g.beginPath();g.moveTo(X,Q+h*sy);g.lineTo(X+w*sx/2,Q);g.lineTo(X+w*sx,Q+h*sy);g.fill()}else g.fillRect(X,Q,w*sx,h*sy)}
      for(const k of K){const P=pts(k.p),a=y0+k.y[0]*S,b=y0+k.y[1]*S,v0=k.y[0]/t.h,v1=k.y[1]/t.h,o=k.v||0;for(let i=0;i+1<P.length;i++){const p=P[i],q=P[i+1],L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<.05)continue;const n=k.n||Math.max(1,Math.round(L/t.w)),d=k.o||1;
          B.quad([p[0],a,p[1]],[q[0],a,q[1]],[q[0],b,q[1]],[p[0],b,p[1]],[(q[1]-p[1])/L*d,0,-(q[0]-p[0])/L*d],0xffffff,[[0,v0-o],[n,v0-o],[n,v1-o],[0,v1-o]])}}
      const m=new THREE.CanvasTexture(c);m.wrapS=m.wrapT=THREE.RepeatWrapping;m.anisotropy=8;const o=B.mesh(lit({map:m},0,true));o.userData.open=1;o.name='kabe';G.add(o)}
    const R=Buf();for(const l of T.loft||[]){const V=l.r.map(r=>pts(r.slice(1)).map(q=>[q[0],y0+r[0]*S,q[1]])),n=V[0].length;let cx=0,cz=0;for(const q of V[0]){cx+=q[0]/n;cz+=q[2]/n}
      for(let i=0;i+1<V.length;i++)for(let j=0;j<n;j++){const a=V[i][j],b=V[i][(j+1)%n],c=V[i+1][(j+1)%n],d=V[i+1][j],e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let N=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],L=Math.hypot(...N);if(L<1e-6)continue;
          const mx=(a[0]+b[0])/2-cx,mz=(a[2]+b[2])/2-cz,w=N[0]*mx+N[2]*mz<0||(Math.abs(N[0])+Math.abs(N[2])<1e-6&&N[1]<0)?-1:1;R.quad(a,b,c,d,N.map(v=>v/L*w),l.c[Math.min(i,l.c.length-1)]);
          if(l.e&&i>=(l.e[2]||0))bar(R,[a[0],a[1]+.02,a[2]],[d[0]+(Math.hypot(d[0]-a[0],d[2]-a[2])<.06?.06:0),d[1]+.02,d[2]],l.e[1],.22,l.e[0])}
      if(l.cap!==undefined){const t=V[V.length-1];R.face(t.map(q=>[q[0],q[2]]),[],t[0][1],1,l.cap)}}
    if(R.P.length){const o=R.mesh(lit({},0,true));o.userData.open=1;o.name='loft';G.add(o)}}
  const hit=(p,c)=>{let q=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>c.z)!==(p[j+1]>c.z)&&c.x<(p[j]-p[i])*(c.z-p[i+1])/(p[j+1]-p[i+1])+p[i])q=!q;return q};
  function clear(){G.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose()}});G.clear();built=null}
  root.EKI_TOWN={group:G,U,clear,
    eye(cam,Y,floors){if(!built||U.value<.6)return null;let f=null;for(const q of floors)if(Y(q)<=cam.position.y+.4&&(f===null||q>f))f=q;return f===null?null:{f}},
    build(T,Y,gap){clear();if(!T)return;const S=gap/6.5,CE=Buf(),TEF={},B=Buf(),L=Buf(),W=[0,1,2,3,4].map(Buf),h=(f,v)=>{if(typeof v==='number')return Y(f)+v;if(v[0]==='deck')return Y(v[1])-1.25;return Y(f)+v[0]+v[1]*S},lim=gap*.84;
      /* X: out of sight from under a ceiling: everything standing above the highest ceiling, platform roofs, wires */
      const X=Buf(),XL=Buf(),XC=Buf(),tf=T.ten?Math.max(...T.solid.filter(q=>q.t).map(q=>q.f)):1e9;
      for(const s of T.solid){const Q=s.f>tf?X:B;const r=pts(s.p),H=(s.h||[]).map(pts);let a=h(s.f,s.a),b=h(s.f,s.b);if(s.k==='c'){const d=Math.max(0,a-Y(s.f)-lim);a-=d;b-=d}if(b<=a)continue;if(s.k==='c'){(s.t&&T.ten?(TEF[(T.tenf||{})[s.f]?s.f:'*']=TEF[(T.tenf||{})[s.f]?s.f:'*']||Buf()):CE).face(r,H,a,-1,s.t&&T.ten?0xffffff:s.dk?0xb4b2aa:0xd4d4ce,s.t&&T.ten?1:0);CE.face(r,H,b,1,0x9b9d9c);continue}
        Q.face(r,H,b,1,s.c);s.l?L.face(r,H,a,-1,0xffffff):s.k==='r'?CE.face(r,H,a,-1,0xaeb4b5):Q.face(r,H,a,-1,s.c);walls(Q,r,a,b,s.c);H.forEach(q=>walls(Q,q,a,b,s.c,true))}
      for(const b of T.box){const lamp=b[8]<0,y=Math.min(b[3],b[3]>2.5?lim-.1:9);box(b[2]>tf?(lamp?XL:X):lamp?L:B,b[0],Y(b[2])+y,b[1],b[4],b[5],b[6],b[7],lamp?0xffffff:b[8])}
      // platform roofs: low along the middle, rising to the edges, on steel frames
      for(const r of T.roof){const n=r.s.length/3,yc=Y(r.f)+3.5,ye=yc+.75,[ux,uz]=r.u,v=(i,s,y)=>[r.s[i*3]-uz*r.s[i*3+2]*s,y,r.s[i*3+1]+ux*r.s[i*3+2]*s];
        for(let i=0;i<n;i++){const c=v(i,0,yc);for(const s of [-1,1]){const e=v(i,s,ye);bar(X,[c[0],c[1]-.24,c[2]],[e[0],e[1]-.2,e[2]],.18,.24,r.c?r.c[3]:0x74797b);
            if(i+1<n){const c2=v(i+1,0,yc),e2=v(i+1,s,ye);X.quad(c,e,e2,c2,[0,-1,0],r.c?r.c[0]:0xa5a59d);X.quad([c[0],c[1]+.12,c[2]],[e[0],e[1]+.12,e[2]],[e2[0],e2[1]+.12,e2[2]],[c2[0],c2[1]+.12,c2[2]],[0,1,0],r.c?r.c[1]:0x8d9294);
              X.quad(e,e2,[e2[0],e2[1]+.12,e2[2]],[e[0],e[1]+.12,e[2]],[-uz*s,0,ux*s],r.c?r.c[2]:0x6a6f71);
              if(r.s[i*3+2]>1.2){const m=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t],y=yc+.75*.42-.22,a=v(i,s*.42,y),b=v(i+1,s*.42,y);bar(XL,m(a,b,.22),m(a,b,.78),.2,.07,0xfffdeb);bar(X,m(a,b,.02),m(a,b,.98),.07,.05,0x8d9294)}   /* strip lights along the platform */
              for(const k of [.33,.62,.95]){const y=yc+.75*k-.1;bar(X,v(i,s*k,y),v(i+1,s*k,y),.09,.1,r.c?r.c[3]:0x868b8c)}
              if(i%2===0)bar(X,v(i,s*.62,yc+.2),v(i+1,s*.95,yc+.42),.07,.08,r.c?r.c[3]:0x868b8c)}}}}
      const SB=Buf();for(const b of T.sb||[])box(SB,b[0],Y(b[2])+Math.min(b[3],lim),b[1],b[4],b[5],b[6],b[7],b[8]);if(SB.P.length){const o=SB.mesh(lit({},0,true));o.userData.open=1;G.add(o)}   /* shop signs go when their wall goes */
      // roofed shopping street: a low vault on ribs, with a line of light down each side
      for(const r of T.arc||[]){const n=r.s.length/3,[ux,uz]=r.u,y0=Y(r.f)+5.4,K=[-1,-.72,-.38,0,.38,.72,1],hh=k=>1.9*Math.sqrt(Math.max(0,1-k*k*.94)),v=(i,k,d)=>[r.s[i*3]-uz*r.s[i*3+2]*k,y0+hh(k)+(d||0),r.s[i*3+1]+ux*r.s[i*3+2]*k];
        for(let i=0;i<n;i++){for(let q=0;q<6;q++){bar(B,v(i,K[q],-.16),v(i,K[q+1],-.16),.16,.16,0xaab0b0);if(i+1<n){const a=v(i,K[q]),b=v(i,K[q+1]),c=v(i+1,K[q+1]),d=v(i+1,K[q]);CE.quad(a,b,c,d,[0,-1,0],q===0||q===5?0xc3cbcd:0xe9ebe2);B.quad(a,b,c,d,[0,1,0],0xb9c0c0)}}
          if(i+1<n)for(const k of [-.8,.8]){const a=v(i,k,-.3),b=v(i+1,k,-.3);bar(L,a,b,.16,.08,0xfffdeb)}}}
      for(const w of T.wire||[]){const y=Y(w[0])+4.05,v=[];for(let i=1;i+1<w.length;i+=2)v.push([w[i],y,w[i+1]]);for(let i=0;i+1<v.length;i++){bar(B,v[i],v[i+1],.035,.035,0x3b3d3e);bar(B,[v[i][0],y+.85,v[i][2]],[v[i+1][0],y+.85,v[i+1][2]],.035,.035,0x3b3d3e)}}
      const NB=Buf();   /* plinths and shop bands go with their building, or they hang in the air when it gives way */
      const FS=new Set((T.fac||[]).map(f=>f[0]));if(T.sun)FS.add(T.sun.i);
      for(const [bi,b] of T.bld.entries()){if(FS.has(bi))continue;const r=pts(b.slice(2)),y0=Y(T.ground)-.9,y1=y0+Math.abs(b[0])*S;let yb=y0;if(b[0]<0){yb=Y(T.ground)+3.7;walls(NB,r,y0,y0+1.05,0x8f8c86);walls(W[4],r,y0+1.05,yb-.65,0xffffff,false,3.6);walls(NB,r,yb-.65,yb,[0xb7a68c,0x7f8f86,0xa98877,0x8c93a3,0xd0ccc0][Math.abs(Math.round(r[0][0]*7+r[0][1]*3))%5])}   /* shop fronts along the street, near the station */
        walls(W[b[1]>>>24],r,yb,y1,b[1]&0xffffff,false,3.2);X.face(r,[],y1,1,0x9b9d9c)}
      if(NB.P.length){const o=NB.mesh(lit({},0,true));o.userData.open=1;G.add(o)}
      const SH=Buf();for(const b of T.box)if(b[3]===0&&b[5]>1.2&&b[4]<4&&b[8]>=0){const c=Math.cos(b[7]),q=Math.sin(b[7]),y=Y(b[2])+.012;for(const e of [.1,.24,.42]){const w=b[4]/2+e,d=b[6]/2+e,p=(u,v)=>[b[0]+u*c+v*q,y,b[1]-u*q+v*c];SH.quad(p(-w,-d),p(w,-d),p(w,d),p(-w,d),[0,1,0],0x1c2024)}}
      // the same soft shadow at the foot of the hand-placed pillars, posts, trees and boxes
      const NF=T.nf||{},nz=NF.cz===undefined?-1e9:NF.cz,foot=(x,z,w,d,r,E)=>{if(z<nz)return;const c=Math.cos(r),q=Math.sin(r),y=Y(T.ground)+.135;for(const e of E){const p=(u,v)=>[x+u*(w/2+e)*c+v*(d/2+e)*q,y,z-u*(w/2+e)*q+v*(d/2+e)*c],k=.42,V=[p(-1,-k),p(-k,-1),p(k,-1),p(1,-k),p(1,k),p(k,1),p(-k,1),p(-1,k)];for(const i of [0,2,4,6])SH.quad(p(0,0),V[i],V[i+1],V[(i+2)%8],[0,1,0],0x1c2024)}};
      for(const c of NF.c||[])if(c[3]<.2)foot(c[1],c[2],c[4]*2,c[4]*2,0,[.08,.2,.36]);for(const t of NF.t||[])if(t[2]>2)foot(t[0],t[1],.4,.4,0,[t[3]*.35,t[3]*.7,t[3]*.95]);for(const b of NF.b||[])if(b[4]<.2&&b[6]>.4&&b[5]<9&&b[7]<4)foot(b[2],b[3],b[5],b[7],b[8],[.1,.24,.4]);
      if(SH.P.length){const o=SH.mesh(door(new THREE.MeshBasicMaterial({color:0x1c2024,transparent:true,opacity:.13,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6})));G.add(o)}
      G.add(B.mesh(lit()));
      for(const [q,m] of [[X,lit()],[XL,door(new THREE.MeshBasicMaterial({vertexColors:true}))],[XC,door(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}))]])if(q.P.length){const o=q.mesh(m);o.userData.out=1;G.add(o)}
      if(CE.P.length)G.add(CE.mesh(door(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}))));
      if(L.P.length)G.add(L.mesh(door(new THREE.MeshBasicMaterial({vertexColors:true}))));
      W.forEach((w,k)=>{if(w.P.length){const o=w.mesh(lit({map:windows(k)},0,true));o.userData.open=1;G.add(o)}});
      if(T.nf)north(T,Y,S,CE);
      if(T.ten)inside(T,Y,TEF,lim);
      if(T.kabe||T.loft)renga(T,Y,S);
      const onb=s=>s.k==='store'&&!s.e||s.k==='mall',sg=signs(T.sign.filter(s=>!onb(s)),Y),s2=signs(T.sign.filter(onb),Y,true);if(sg)G.add(sg);if(s2){s2.userData.open=1;G.add(s2)}   /* names on a wall go when the wall goes */
      const [x0,z0,x1,z1]=T.bbox,gp=Buf(),y=Y(T.ground)+(T.gy===undefined?-1.28:T.gy),m=700;gp.face([[x0-m,z0-m],[x1+m,z0-m],[x1+m,z1+m],[x0-m,z1+m]],(T.gh||[]).map(pts),y,1,0x8b8f92);const gm=gp.mesh(lit());gm.userData.open=1;G.add(gm);
      if(T.land&&T.land.length){const LB=Buf();for(const q of T.land)LB.face(pts(q.p),(q.h||[]).map(pts),Y(q.f===undefined?T.ground:q.f)+q.y,1,q.c,q.s?q.s:q.c===0x5c6064||q.y>.06?0:q.f===undefined?3.2:2.2);const m=lit({map:paving(),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),o=LB.mesh(m);o.userData.open=1;G.add(o)}
      const sk=new THREE.SphereGeometry(1500,24,12),c=[],p=sk.attributes.position,a=new THREE.Color(0xdfe7ec),b=new THREE.Color(0x7fa9cf),q=new THREE.Color();for(let i=0;i<p.count;i++){q.copy(a).lerp(b,Math.max(0,Math.min(1,p.getY(i)/900)));c.push(q.r,q.g,q.b)}sk.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
      sky=new THREE.Mesh(sk,door(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,depthWrite:false})));sky.renderOrder=-10;sky.userData.open=1;sky.frustumCulled=false;G.add(sky);
      built={tu:(T.tu||[]).map(q=>({a:Y(q[0])-.5,b:Y(q[1])+2,p:q.slice(2)})),rooms:T.solid.filter(q=>q.t).map(q=>({y:Y(q.f),p:q.p,h:q.h||[]})),T,rings:T.bld.map(b=>({y:Y(T.ground)-.9+Math.abs(b[0])*S,p:b.slice(2)})),gy:Y(T.ground),top:Y(T.top),gap}},
    // how much of it shows: all of it at eye height, nothing from above, nothing while looking at a level underground
    tick(cam,ctl,world,hemi){if(!built){G.visible=false;return 0}const c=cam.position,t=ctl.target,d=Math.hypot(c.x-t.x,c.y-t.y,c.z-t.z)||1,pitch=Math.asin(Math.max(-1,Math.min(1,(c.y-t.y)/d)))*57.3;
      let v=(1-clamp(pitch,9,24))*(1-clamp(d,90,170))*(1-clamp(c.y-built.top,8,30)),under=c.y<built.gy-1.2;   /* below ground there is no sky, no street */
      /* n: standing under a ceiling, where nothing above it is drawn. w: also on a flight between two floors; looking down a stair must not switch the station off */
      let n=false,w=false;if(built.T.ten)for(const q of built.rooms)if(c.y>q.y&&c.y<q.y+built.gap&&hit(q.p,c)){if(c.y<q.y+3.2&&!q.h.some(p=>hit(p,c))){w=true;if(t.y<q.y+6)n=true}}if(!w&&d<24&&built.tu.some(q=>c.y>q.a&&c.y<q.b&&hit(q.p,c)))w=true;
      if(w&&d<30)v=Math.max(v,1-clamp(d,18,30));
      if(w)under=false;   /* in a roofed passage the ceiling hides the street by itself, and up an exit stair the sky has to show */
      if(under!==built.under||n!==built.in){built.under=under;built.in=n;G.children.forEach(o=>{const u=o.userData;if(u.open)o.visible=!under;else if(u.out)o.visible=!under&&!n})}
      if(root.__town!==undefined)U.value=root.__town;else{let k=1;if(built.T.ten&&!w&&v>.004&&d>12)for(const q of built.rooms)if(t.y>q.y-1&&t.y<q.y+4.5&&c.y>q.y+3.3&&hit(q.p,t)){k=0;break}/* never rest half-drawn: a ceiling left as a screen of dots does not read as a room. It turns fully on or off, over about a quarter of a second */ const g=v*k;ON=g>.55?1:g<.45?0:ON;U.value+=Math.max(-.07,Math.min(.07,ON-U.value));if(Math.abs(U.value-ON)<.001)U.value=ON}G.visible=U.value>.004;
      /* town buildings standing between the eye and what it looks at give way; so does the one the eye is inside */
      if(G.visible){let far=clamp(d,32,60);if(far<1&&built.rings.some(b=>{if(c.y>b.y)return false;let q=false;const p=b.p;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>c.z)!==(p[j+1]>c.z)&&c.x<(p[j]-p[i])*(c.z-p[i+1])/(p[j+1]-p[i+1])+p[i])q=!q;return q}))far=1;CUT.value=Math.max(3,d*.95*far)}if(sky)sky.position.set(c.x,0,c.z);
      if(BASE===null)BASE=ctl.maxPolarAngle;ctl.maxPolarAngle=Math.max(BASE,BASE+(1.56-BASE)*(1-clamp(d,45,110)));   /* near, the view can come down to eye height */
      /* under a lit ceiling the light is warm white, not sky blue */
      if(hemi&&built.T.ten){const k=U.value>.5?(w?1:2):0;if(k!==(hemi.__k||0)){if(!hemi.__w)hemi.__w=[hemi.color.getHex(),hemi.groundColor.getHex()];hemi.color.setHex(k===1?0xfff3e2:hemi.__w[0]);hemi.groundColor.setHex(k===1?0xb9b2a6:k===2?0x86847e:hemi.__w[1]);hemi.__k=k;if(!k)hemi.__w=null}}   /* 1 = inside, 2 = outdoors at eye height: light thrown back by the ground, so the underside of a viaduct is not black */
      /* the map's see-through walls and dark pillars give way to the solid ones */
      if(built.T.ten){const on=U.value<=.5,L=built.T.nk||[];world.children.forEach(g=>{if(L.includes(+g.userData.f))g.children.forEach(o=>{if(o.name==='wall panels'||o.name==='column cladding')o.visible=on})})}
      const k=1-U.value;world.children.forEach(o=>{const q=o.userData;if(q&&(q.f==='bld'||q.town)){const on=k>.5;if(on!==(q.tw!==0)){if(!on){q.v0=o.visible;o.visible=false;q.tw=0}else{o.visible=q.v0;q.tw=1}}}});return U.value}
  };
})(window);
