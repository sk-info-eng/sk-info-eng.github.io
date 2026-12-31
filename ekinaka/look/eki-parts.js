/* Station furniture and vertical circulation. THREE r128, metres, +Y up. */
(function (root) {
  'use strict';

  const PI = Math.PI, sides = [-1, 1], white = 0xffffff;
  const ink = 0x17242d, steel = 0x9daeb7, silver = 0xd8e1e3, rubber = 0x15191f;
  const yellow = 0xffca18, brass = 0xd4ab61, granite = 0x636364;
  const valid = x => Number.isFinite(x) && Math.abs(x) < 1e6;
  const position = p => p && valid(p.f) && valid(p.x) && valid(p.z);
  const list = a => Array.isArray(a) ? a : [];
  const nameOf = m => String(m.ja || m.en || '').trim().slice(0, 96);

  // All opaque parts of a floor use one atlas. UVs on plain metal sample
  // a single white texel. Preserve a gutter around each printed surface.
  function rect(x, y, w, h, pad = 4) {
    return [(x + pad) / 1024, 1 - (y + h - pad) / 1024,
      (x + w - pad) / 1024, 1 - (y + pad) / 1024];
  }
  const plain = rect(128, 128, 0, 0, 0);
  const tile = {
    soffit: rect(0,0,144,112), riser: rect(144,0,112,64), comb: rect(144,64,112,48),
    step: rect(256, 0, 768, 96), rib: rect(256, 96, 768, 72),
    stair: rect(256, 168, 768, 104), dots: rect(0, 272, 768, 96),
    landing: rect(0, 368, 512, 144), metal: rect(768, 272, 256, 240),
    go: rect(0, 144, 128, 128), stop: rect(128, 144, 128, 128),
    ic: rect(512, 368, 144, 144), arrow: rect(656, 368, 112, 144)
  };
  const atlasCache = new WeakMap();
  function atlas(T, phone, names) {
    if (typeof document === 'undefined' || !T.CanvasTexture) return {};
    const key = JSON.stringify([phone, names]);
    let cache = atlasCache.get(T);
    if (!cache) atlasCache.set(T, cache = new Map());
    if (cache.has(key)) return cache.get(key);
    const k = phone ? 0.5 : 1;
    function canvas() {
      const el = document.createElement('canvas');
      el.width = el.height = k * 1024;
      const g = el.getContext('2d');
      if (g) g.scale(k, k);
      return g;
    }
    const g = canvas();
    if (!g) return {};
    const fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const circle = (c, x, y, r) => {
      g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 2 * PI); g.fill();
    };
    const poly = (c, xy) => {
      g.beginPath(); g.moveTo(xy[0], xy[1]);
      for (let i = 2; i < xy.length; i += 2) g.lineTo(xy[i], xy[i+1]);
      g.closePath(); g.fillStyle = c; g.fill();
    };
    const gradient = (x, w, colors) => {
      const m = g.createLinearGradient(x, 0, x+w, 0);
      colors.forEach((c,i) => m.addColorStop(i/(colors.length-1), c));
      return m;
    };
    fill('#fff', 0, 0, 1024, 1024);
    // Reserve the white sample at (128,128) for unprinted parts.
    fill(gradient(0,144,['#a5acaf','#e4e6e4','#d9dedd','#a5acaf']),0,0,144,112);
    for (let y=4;y<112;y+=21) {
      fill('#788389',0,y,144,1.5); fill('#fff',0,y+1.5,144,1);
    }
    fill('#99948a',144,0,112,64); fill('#514c40',144,0,112,12);
    fill('#ffca18',144,64,112,48);
    for (let x=148;x<252;x+=4) fill('#605d47',x,68,2,26);
    // Cast aluminium cleats, contrasting riser and safety demarcations.
    fill('#879096', 256, 0, 768, 96);
    fill('#545f65', 256, 96, 768, 72);
    for (let x = 256; x < 1024; x += phone ? 12 : 6) {
      fill('#253038', x, 0, phone ? 5 : 2.5, 168);
      fill('#e1e7e4', x+3, 0, 1.5, 96);
      fill('#99a3a6', x+3, 100, 1.5, 66);
    }
    fill('#ffce13', 256, 0, 768, 13);
    fill('#ffd320', 256, 0, 22, 96); fill('#ffd320', 1002, 0, 22, 96);
    fill('#ecac10', 256, 93, 768, 15);
    // Speckled stone, grout, brass-edged double carborundum strip.
    let seed = 314159;
    const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
    fill('#a5a198', 256, 168, 768, 104);
    for (let i = 0; i < 2200; i++)
      fill(i%2 ? '#938f86' : '#b9b5ab', 258+rand()*760, 170+rand()*98, rand()*3, 1.5);
    for (let i = 1; i < 4; i++) fill('#77746c', 260+i*190, 168, 1.6, 104);
    fill('#8b7958', 256, 172, 768, 22);
    fill('#ebe0c0', 256, 174, 768, 18);
    for (const y of [175, 184]) fill('#343a3b', 256, y, 768, 7);
    fill('#f5deb1',256,168,768,7);
    fill('#f8bd0e', 0, 272, 768, 96);
    for (let i = 0; i < 8; i++) {
      fill('#bd850c', 4+95*i, 272, 2, 96);
      for (let j = 0; j < 25; j++) {
        const x = 15+95*i+18*(j%5), y = 284+18*Math.floor(j/5);
        circle('#ac7308', x, y+2, 5.6); circle('#ffda39', x, y, 5.5);
        circle('#fff597', x-1, y-1.5, 3.5);
      }
    }
    fill('#949fa3', 0, 368, 512, 144);
    for (let x = 0; x < 512; x += 8) {
      fill('#626d71', x, 368, 3, 144); fill('#d5dada', x+3, 368, 1.5, 144);
    }
    for (const y of [375, 502]) fill('#323e44', 0, y, 512, 3);
    for (const x of [22, 490]) for (const y of [390, 490]) circle('#39464d', x, y, 4);
    fill(gradient(768,256,['#839299','#cdd5d6','#fcfaf3','#b9c6ca','#91a4ad','#dae1e0']),
      768,272,256,240);
    for (let i = 0; i < 420; i++)
      fill('rgba(56,68,70,.07)',768+rand()*178,274+rand()*234,rand()*74,1);
    // Generic indicators only. No operator-specific graphic marks.
    fill('#07141b', 0,144,256,128);
    poly('#46ff93',[18,195,65,195,65,171,109,208,65,245,65,221,18,221]);
    circle('#fa363b',192,208,49); fill('#fff',156,198,72,20);
    fill('#0b2539',512,368,144,144);
    const halo = g.createRadialGradient(584,440,8,584,440,68);
    ['#efffff','#8cf9ff','#2399ff','#0865ce','#102d4a'].forEach((c,i)=>halo.addColorStop(i/4,c));
    circle(halo,584,440,68); circle('#c5ffff',584,440,50); circle('#0776df',584,440,45);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 47px sans-serif'; g.fillStyle = '#fff'; g.fillText('IC',584,443);
    fill('#102932',656,368,112,144);
    poly('#59ffa9',[712,384,754,439,728,439,728,494,696,494,696,439,670,439]);
    const glow = canvas();
    if (glow) {
      glow.fillStyle = '#000'; glow.fillRect(0,0,1024,1024);
      for (const [x,y,w,h] of [[0,144,256,128],[512,368,256,144]])
        glow.drawImage(g.canvas,x*k,y*k,w*k,h*k,x,y,w,h);
      glow.drawImage(g.canvas,0,0,144*k,112*k,0,0,144,112);
    }
    // A four-tread repeat for distant portions of long mobile flights.
    if (phone) {
      for (let i=0;i<4;i++) {
        const y=516+i*30;
        for (const [src,dst,h] of [[172,y,96],[4,y+128,88]]) {
          g.drawImage(g.canvas,260*k,src*k,760*k,h*k,0,dst,1024,20);
          fill(src===172?'#847d72':'#515d64',0,dst+20,1024,8);
          fill(src===172?'#514c40':'#ffca18',0,dst+28,1024,2);
        }
      }
    }
    // Keep the lettering in proportion even at a station with one plaque.
    const labels = new Map(), cols = names.length>16?4:2;
    const start=phone?768:512;
    const rows = Math.max(cols*2, Math.ceil(names.length/cols)), h = (1024-start)/rows, w = 1024/cols;
    names.forEach((name,i) => {
      const x = i%cols*w, y = start + Math.floor(i/cols)*h, pad = Math.min(h*0.07,8);
      fill('#282722',x,y,w,h);
      fill('#d4b478',x+pad,y+pad,w-2*pad,h-2*pad);
      fill('#36332c',x+pad*1.4,y+pad*1.4,w-2.8*pad,h-2.8*pad);
      g.fillStyle = '#fff0c8'; g.font = 'bold '+h*0.55+'px "Yu Gothic",sans-serif';
      g.fillText(name,x+w/2,y+h/2+1,w*0.91);
      labels.set(name,rect(x,y,w,h,pad/2));
    });
    const result = {map:new T.CanvasTexture(g.canvas), labels};
    if (glow) result.emissiveMap = new T.CanvasTexture(glow.canvas);
    // Keep the empty (route) sheet and the latest station, per resolution.
    for (const [id,v] of cache) if (v.labels.size && names.length && v.map.image.width === k*1024)
      cache.delete(id);
    cache.set(key,result);
    return result;
  }

  // Indexed, flat-shaded quads. Pack RGB, normals and UVs to keep even
  // hundreds of flights affordable. No temporary THREE objects per step.
  class Batch {
    constructor() {
      this.count = 0;
      this.resize(1024);
    }
    resize(n) {
      for (const [key, Type, stride] of [
        ['p',Float32Array,3],['n',Int8Array,3],['c',Uint8Array,3],['uv',Uint16Array,2]
      ]) {
        const next = new Type(n*stride);
        if (this[key]) next.set(this[key]);
        this[key] = next;
      }
      this.capacity = n;
    }
    // w widens the local x axis (a flight drawn at its real width).
    frame(x,y,z,s=0,c=1,w=1) {
      this.x=x; this.y=y; this.z=z; this.sin=s; this.cos=c; this.w=w;
      return this;
    }
    quad(a,b,c,d,color,uv=plain) {
      const ax=b[0]-a[0], ay=b[1]-a[1], az=b[2]-a[2];
      const bx=d[0]-a[0], by=d[1]-a[1], bz=d[2]-a[2];
      const W=this.w||1, nx=(ay*bz-az*by)/W, ny=az*bx-ax*bz, nz=ax*by-ay*bx;
      const len=Math.sqrt(nx*nx+ny*ny+nz*nz);
      if (!(len>1e-10)) return;
      if (this.count===this.capacity) this.resize(this.capacity*2);
      const C=this.cos, S=this.sin, fac=127/len;
      const X=Math.round((nx*C+nz*S)*fac), Y=Math.round(ny*fac), Z=Math.round((nz*C-nx*S)*fac);
      for (let i=0;i<4;i++) {
        const v=i===0?a:i===1?b:i===2?c:d, j=this.count*3, k=this.count*2;
        this.p[j]=this.x+v[0]*W*C+v[2]*S;
        this.p[j+1]=this.y+v[1]; this.p[j+2]=this.z+v[2]*C-v[0]*W*S;
        this.n[j]=X; this.n[j+1]=Y; this.n[j+2]=Z;
        this.c[j]=color>>16; this.c[j+1]=color>>8; this.c[j+2]=color;
        this.uv[k]=uv[i===1||i===2?2:0]*65535; this.uv[k+1]=uv[i<2?1:3]*65535;
        this.count++;
      }
    }
    mesh(T, sheet, opacity, order) {
      const g=new T.BufferGeometry(), n=this.count;
      const idx = n<65536 ? new Uint16Array(n*1.5) : new Uint32Array(n*1.5);
      for (let i=0,j=0;i<n;i+=4) {
        idx[j++]=i; idx[j++]=i+1; idx[j++]=i+2; idx[j++]=i; idx[j++]=i+2; idx[j++]=i+3;
      }
      g.setIndex(new T.BufferAttribute(idx,1));
      const attr=(key,data,size,norm)=>g.setAttribute(key,new T.BufferAttribute(data.slice(0,n*size),size,norm));
      attr('position',this.p,3,false); attr('normal',this.n,3,true); attr('color',this.c,3,true);
      const opt={vertexColors:true,side:T.DoubleSide,transparent:true,opacity,depthWrite:opacity>=0.5};
      if (sheet && sheet.map) {
        attr('uv',this.uv,2,true); opt.map=sheet.map;
        if (sheet.emissiveMap) { opt.emissiveMap=sheet.emissiveMap; opt.emissive=0x888888; }
      }
      const mesh=new T.Mesh(g,new T.MeshLambertMaterial(opt));
      mesh.userData.o=opacity; mesh.renderOrder=order;
      return mesh;
    }
    top(x,y,z,w,l,col,uv,reverse=false) {
      const a=w/2*(reverse?-1:1), b=l/2*(reverse?-1:1);
      this.quad([x-a,y,z+b],[x+a,y,z+b],[x+a,y,z-b],[x-a,y,z-b],col,uv);
    }
    face(x,y,z,w,h,col,uv) {
      const a=w/2,b=h/2;
      this.quad([x-a,y-b,z],[x+a,y-b,z],[x+a,y+b,z],[x-a,y+b,z],col,uv);
    }
    // A box sheared vertically along its length also forms a stair stringer.
    box(x,y,z,w,h,l,col,rise=0,underside=false) {
      const u=x-w/2,v=x+w/2,f=z-l/2,b=z+l/2,lo=y-h/2-rise/2,hi=lo+h;
      const A=[u,lo,f],B=[v,lo,f],C=[v,hi,f],D=[u,hi,f];
      const E=[u,lo+rise,b],F=[v,lo+rise,b],G=[v,hi+rise,b],H=[u,hi+rise,b];
      this.quad(B,A,D,C,col); this.quad(E,F,G,H,col);
      this.quad(A,E,H,D,col); this.quad(F,B,C,G,col);
      this.quad(H,G,C,D,col);
      if (underside) this.quad(A,B,F,E,white,tile.soffit);
      else this.quad(A,B,F,E,col);
    }
  }

  // Extrude a section along a polyline. Sections are lists of XYZ points.
  function join(b,a,d,col,closed=true) {
    for (let i=0;i<a.length-(closed?0:1);i++) {
      const j=(i+1)%a.length;
      b.quad(a[i],a[j],d[j],d[i],col);
    }
  }
  function ring(n,fn) {
    const pts=[];
    for (let i=0;i<n;i++) { const a=2*PI*i/n; pts.push(fn(Math.cos(a),Math.sin(a),i)); }
    return pts;
  }
  // Sweep a round/oval rail through (z,y) points including the end returns.
  function rail(b,x,path,rx,ry,col,n) {
    let prev;
    path.forEach(([z,y],i)=>{
      const a=path[Math.max(0,i-1)], d=path[Math.min(path.length-1,i+1)];
      const dz=d[0]-a[0],dy=d[1]-a[1],l=Math.hypot(dz,dy)||1;
      const section=ring(n,(u,v)=>[x+rx*u,y+ry*v*dz/l,z-ry*v*dy/l]);
      if (prev) join(b,prev,section,col);
      prev=section;
    });
  }
  // Keep a front strip at the entrance even on mobile.
  function post(b,x,y,z,w,h,d,col,phone) {
    const lo=y-h/2,hi=y+h/2;
    if (!phone || (d>0.03 && z===0)) b.face(x,y,z,w,h,col);
    b.quad([x,lo,z+d/2],[x,lo,z-d/2],[x,hi,z-d/2],[x,hi,z+d/2],col);
  }
  function steps(b,R,H,n,phone,esc) {
    const dz=R/n,dy=H/n,w=esc?1.22:2.4;
    const repeat=rect(0,esc?640:512,1024,128);
    // Keep the first and last steps in relief, including any remainder.
    for (let i=0;i<n;i++) {
      const y=(i+1)*dy,z=i*dz;
      if (phone && i>=8 && i+4<=n-8) {
        const end=(i+4)*dz,top=(i+4)*dy;
        b.quad([-w/2,top,end],[w/2,top,end],[w/2,i*dy,z],[-w/2,i*dy,z],white,repeat);
        i+=3;
      } else {
        b.face(0,y-dy/2,z,-w,dy,white,esc?tile.rib:tile.riser);
        b.top(0,y,z+dz/2,w,dz,white,esc?tile.step:tile.stair);
      }
    }
  }
  function stripe(b,x,y,R,H,h,col) {
    b.quad([x,y,0],[x,y+H,R],[x,y+H+h,R],[x,y+h,0],col);
  }
  function inside(r,x,z) {
    let hit=false;
    for (let i=0,j=r.length-2;i+1<r.length;j=i,i+=2) {
      if ((r[i+1]>z)!==(r[j+1]>z) &&
          x<r[i]+(z-r[i+1])*(r[j]-r[i])/(r[j+1]-r[i+1])) hit=!hit;
    }
    return hit;
  }
  function tactile(b,z,y,f,platforms) {
    const x=b.x+z*b.sin, worldZ=b.z+z*b.cos;
    const raised=platforms.some(p=>p.o===f && inside(p.p,x,worldZ) &&
      !list(p.h).some(h=>inside(list(h),x,worldZ)));
    // The flight origin is 5 cm below the concourse. The platform
    // finish reaches +.092, within the top 6 mm of the warning tile.
    const base=y+0.05+(raised?0.08:0);
    b.box(0,base+0.008,z,2.4,0.016,0.31,0xb78825);
    b.top(0,base+0.018,z,2.4,0.31,white,tile.dots);
  }
  // Lanes for a flight steeper than 40 degrees over its run: an odd count, so the lowest lane starts at the low end.
  // Only where floors are drawn at their real heights (window.__FOLD, Tokyo/Shinjuku), or where real flights keep their mapped ends (D.fold, Namba/Akihabara, up to 5 lanes): at 9 m a floor, a steep
  // flight is an artefact of the spacing and is kept as one flight.
  function foldLanes(R,H,e) {
    const pick=window.__FOLDSET&&e&&window.__FOLDSET.has(e.a+'|'+e.b);
    if (!(window.__FOLD||pick) || !(R>0)) return 1;
    // an escalator is one straight flight up to 50 degrees, a stair up to 45: the slope comes from the drawn floor heights, and one real flight must not look like three
    if (e && H<=R*(e.t==='esc'?1.2:1.0) && !(window.__NOUNF&&window.__NOUNF.has(e.a+'|'+e.b))) return 1;   // -98: except where the one flight's low end would sit over a walking line on the same floor (D.nounf)
    let k=Math.ceil(H/(R*Math.tan(40*PI/180)));
    if (k<=1) return 1;
    if (k%2===0) k++;
    return Math.min(k,window.__FOLDMAX||3);
  }
  window.foldLanes=foldLanes;
  function stairs(b,R,H,n,phone,accent,fl,platforms) {
    const dy=H/n;
    b.box(0,H/2-0.12,R/2,2.4,0.22,R,0xaaa9a5,H,true);
    steps(b,R,H,n,phone,false);
    for (const s of sides) {
      const x=1.24*s;
      b.box(x,H/2+dy*0.5,R/2,0.105,dy+0.39,R,0x8c867e,H);
      if (!phone) b.box(x,H/2+dy+0.2,R/2,0.12,0.04,R,silver,H);
      stripe(b,x+s*0.059,0.02,R,H,0.11,accent);
      const posts=Math.min(60,Math.max(2,Math.ceil(R/(phone?3.2:2.05))));
      for (let i=0;i<=posts;i++) {
        const u=i/posts, y=H*u, z=R*u;
        post(b,x,y+0.60,z,0.052,0.84,0.052,steel,phone);
      }
      for (const y of [0.69,1.02]) {
        const r=y>0.9?0.042:0.031;
        rail(b,x,phone || y<0.9?[[0,y],[R,H+y]]:[[-0.3,y-0.10],[-0.25,y],[0,y],[R,H+y],
          [R+0.25,H+y],[R+0.3,H+y-0.10]],
          r,r,y>0.9?0xcf9750:silver,phone?4:5);
      }
    }
    tactile(b,-0.46,0,fl[0],platforms);
    tactile(b,R+0.46,H,fl[1],platforms);
  }

  function escalator(b,glass,R,H,n,phone,dir,accent) {
    b.box(0,H/2-0.19,R/2,1.3,0.365,R,0x929fa6,H,true);
    steps(b,R,H,n,phone,true);
    const segments=phone?4:6;
    for (const s of sides) {
      const x=0.69*s;
      b.box(x,H/2-0.06,R/2,0.16,0.56,R,steel,H);
      if (!phone) b.box(x,H/2+0.21,R/2,0.169,0.055,R,ink,H);
      stripe(b,x+s*0.086,-0.002,R,H,0.134,accent);
      glass.quad([x,0.22,0],[x,H+0.22,R],[x,H+1.01,R],[x,1.01,0],0x93e7df);
      if (!phone) b.box(x,H/2+0.951,R/2,0.055,0.043,R,silver,H);
      const panels=Math.max(1,Math.min(36,Math.round(R/(phone?4.8:2.4))));
      for (let i=0;i<=panels;i++)
        post(b,x,0.59+i*H/panels,i*R/panels,0.039,0.75,0.023,0x68888e,phone);
      const path=[];
      // Return wheels are concentric with the rounded end panes. Trace
      // the belt continuously from the bottom skirt to the top skirt.
      for (const end of sides) {
        const z=end<0?0:R, y=end<0?0:H, cz=z+end*0.27;
        b.box(x,y+0.045,z+end*0.205,0.16,0.39,0.41,steel);
        glass.quad([x,y+0.235,z],[x,y+0.235,cz],[x,y+1,cz],[x,y+1,z],0x94dedc);
        let last;
        if (end>0) path.push([z,y+1.02]);
        for (let i=0;i<=segments;i++) {
          const a=PI*(end<0?1-i/segments:i/segments);
          const u=end*Math.sin(a),v=Math.cos(a);
          path.push([cz+0.39*u,y+0.63+0.39*v]);
          const p=[x,y+0.63+0.37*v,cz+0.37*u];
          if (last) {
            const mid=[x,y+0.63,cz];
            glass.quad(last,p,mid,mid,0x94dedc);
          }
          last=p;
        }
        if (end<0) path.push([z,y+1.02]);
        if (!phone) b.box(x,y+0.248,cz,0.132,0.08,0.14,rubber);
      }
      if (phone) {
        // Two ribbons follow the rounded return, one across the belt
        // and one through its centre for the side elevation.
        for (let i=1;i<path.length;i++) {
          const [z,y]=path[i-1], [v,u]=path[i];
          b.quad([x-.063,y,z],[x+.063,y,z],[x+.063,u,v],[x-.063,u,v],rubber);
          b.quad([x,y-.045,z],[x,y+.045,z],[x,u+.045,v],[x,u-.045,v],rubber);
        }
      } else rail(b,x,path,0.063,0.045,rubber,5);
    }
    for (const s of sides) {
      const z=s<0?0:R,y=(s<0?0:H)+0.155;
      b.box(0,y-0.078,z+s*0.52,1.3,0.15,1.04,ink);
      b.top(0,y,z+s*0.58,1.25,0.9,white,tile.landing);
      b.top(0,y+0.001,z+s*0.078,1.23,0.146,white,tile.comb,s>0);
      // Canvas up points toward local -Z. A positive direction travels +Z.
      if (dir) b.top(0,y+0.004,z+s*0.56,0.34,0.44,white,tile.arrow,dir>0);
    }
  }

  function elevator(b,glass,H,phone,accent) {
    const top=H+2.48;
    // One continuous glazed shaft, with a clear opening at each landing.
    for (const s of sides) {
      const x=s*1.155;
      glass.quad([x,0,-1.15],[x,0,1.15],[x,top,1.15],[x,top,-1.15],0x70b5e7);
      for (const z of [-1.155,1.155]) b.box(x,top/2,z,0.09,top,0.09,0x596e84);
      b.box(s*0.956,top/2,-0.12,0.065,top,0.089,steel);
      if (!phone) b.box(x+s*0.046,top/2,1.155,0.012,top,0.045,silver);
    }
    glass.face(0,top/2,-1.15,-2.29,top,0x669dcd);
    if (H>2.48) glass.face(0,(H+2.48)/2,1.15,2.29,H-2.48,0x93cff9);
    glass.top(0,top,0,2.28,2.28,0xc3e7ff);
    const hoops=Math.min(36,Math.ceil(H/(phone?5:3.1)));
    for (let i=0;i<=hoops;i++) {
      const y=2.42+i*H/hoops;
      for (const s of sides) {
        if (phone) {
          const x=s*1.15;
          b.quad([x,y-.045,-1.15],[x,y-.045,1.15],[x,y+.045,1.15],[x,y+.045,-1.15],steel);
          b.face(0,y,x,2.31,.09,steel);
          continue;
        }
        b.box(s*1.15,y,0,0.099,0.09,2.31,steel);
        b.box(0,y,s*1.15,2.31,0.09,0.099,steel);
      }
    }
    // Car, guide shoes and suspension cables. The car is parked below.
    for (const y of [0.1,2.24]) b.box(0,y,0,1.78,0.13,1.82,ink);
    b.box(0,2.32,0,1.59,0.04,1.58,silver);
    b.box(0,1.18,-0.847,1.71,2.05,0.08,0xd7e5ee);
    for (const s of sides) {
      b.box(s*0.855,1.17,0,0.067,2.09,1.69,0xadbcc1);
      b.box(s*0.89,1.17,0,0.025,0.17,1.72,accent);
      b.box(s*0.16,(top+2.35)/2,0,0.031,top-2.35,0.031,ink);
    }
    // Only the two stops supplied by the edge are served. Do not infer
    // doors on intervening storeys from the distance between the stops.
    for (const y of [0,H]) {
      b.box(0,y+0.052,0,2.4,0.105,2.4,0x536277);
      b.box(0,y+1.22,1.115,2.22,2.29,0.115,ink);
      for (const s of sides) {
        if (phone) {
          b.face(s*0.913,y+1.2,1.211,0.407,2.22,0x687b8e);
          b.face(s*0.348,y+1.14,1.214,0.68,2.064,white,tile.metal);
          continue;
        }
        b.box(s*0.913,y+1.2,1.176,0.407,2.22,0.07,0x687b8e);
        b.box(s*0.348,y+1.14,1.186,0.68,2.064,0.053,silver);
        b.face(s*0.348,y+1.14,1.214,0.677,2.06,white,tile.metal);
        b.box(s*0.716,y+1.14,1.216,0.044,2.09,0.038,silver);
        b.face(s*0.364,y+1.53,1.216,0.18,0.59,ink);
        b.face(s*0.364,y+1.53,1.218,0.141,0.55,0x4c7788);
        b.face(s*0.348,y+0.27,1.217,0.671,0.028,0x87989e);
      }
      b.box(0,y+2.313,1.175,2.23,0.255,0.08,accent);
      b.face(0,y+2.31,1.217,0.42,0.182,ink);
      b.box(0.944,y+1.065,1.224,0.153,0.368,0.046,ink);
      for (const [x,h,z,w] of [[0,2.31,1.22,0.11],[0.944,1.07,1.25,0.092]]) {
        const sign=y===0?1:-1;
        b.quad([x-w/2,y+h-sign*w/3,z],[x+w/2,y+h-sign*w/3,z],
          [x+0.005,y+h+sign*w/3,z],[x-0.005,y+h+sign*w/3,z],0x87ffef);
      }
      b.box(0,y+0.093,1.22,1.54,0.035,0.2,steel);
    }
  }

  function estimate(group,frame,type,R,H,col) {
    const b=group.estimate || (group.estimate=new Batch());
    b.frame(...frame);
    const lines=group.lines || (group.lines={p:[],c:[]});
    function dashed(a,d) {
      const l=Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]);
      const n=Math.max(1,Math.min(360,Math.round(l/0.62)));
      for (let i=0;i<n;i++) for (const t of [(i+0.08)/n,(i+0.72)/n]) {
        const x=a[0]+(d[0]-a[0])*t,z=a[2]+(d[2]-a[2])*t;
        lines.p.push(b.x+b.cos*x+b.sin*z,b.y+a[1]+(d[1]-a[1])*t,b.z+b.cos*z-b.sin*x);
        lines.c.push(col>>16,(col>>8)&255,col&255);
      }
    }
    const loop=p=>p.forEach((v,i)=>dashed(v,p[(i+1)%p.length]));
    if (type==='elev') {
      const corners=y=>[[-1.2,y,-1.2],[1.2,y,-1.2],[1.2,y,1.2],[-1.2,y,1.2]];
      const a=corners(0),d=corners(H);
      join(b,a,d,col); loop(a); loop(d); a.forEach((v,i)=>dashed(v,d[i]));
    } else {
      const w=type==='stairs'?1.2:0.65;
      const p=[[-w,0,0],[-w,H,R],[w,H,R],[w,0,0]];
      b.quad(...p,col); loop(p);
    }
  }

  // The ends of a gate have a small radius across the casing and a much
  // larger radius in side elevation, with a continuous dark reader bezel.
  function cabinet(b,left,right,phone,way) {
    const arc=phone?1:2;
    function outline(y,w,l,r) {
      const points=[];
      for (let j=0;j<4;j++) for (let i=0;i<=arc;i++) {
        const a=PI/2*(j+i/arc);
        points.push([(j===0||j===3?w-r:r-w)+r*Math.cos(a),y,
          (j<2?l-r:r-l)+r*Math.sin(a)]);
      }
      return points;
    }
    let prev=outline(0,0.108,0.683,0.045);
    function band(y,w,l,r,c) {
      const row=outline(y,w,l,r);
      join(b,prev,row,c); prev=row;
    }
    band(0.135,0.108,0.683,0.045,ink);
    if (!phone) band(0.18,0.131,0.747,0.081,0x65757b);
    band(0.685,0.131,0.747,0.081,0xb7c4c6);
    band(0.744,0.133,0.758,0.082,0x167b70);
    band(0.897,0.133,0.758,0.082,ink);
    if (!phone) band(0.978,0.132,0.719,0.078,0x2b373d);
    band(1.025,0.13,0.625,0.07,0x405058);
    if (!phone) band(1.053,0.112,0.514,0.052,silver);
    band(1.061,0.093,0.488,0.04,ink);
    for (let i=1;i<prev.length-2;i+=2)
      b.quad(prev[0],prev[i],prev[i+1],prev[i+2],ink);
    for (const s of sides) {
      const ok=!way || way===s;   // a two-way gate never tells either side 'no entry'; a one-way gate does on the wrong side
      // Inclined touch surface, card slot and reversible lane indicators.
      const screen=(w,y0,y1,z0,z1,c,uv)=>{
        b.quad([-s*w,y0,s*z0],[s*w,y0,s*z0],[s*w,y1,s*z1],[-s*w,y1,s*z1],c,uv);
      };
      screen(0.1,0.999,1.079,0.712,0.421,0x152332);
      screen(0.09,1.014,1.073,0.681,0.466,white,tile.ic);
      b.face(0,0.822,0.76*s,0.149*s,0.148,white,ok?tile.go:tile.stop);
      b.top(0,1.064,0.28*s,0.136,0.14,white,ok?tile.go:tile.stop);
      b.face(0,0.646,s*0.751,s*0.134,0.058,ink);
      b.face(0,0.646,s*0.759,s*0.114,0.014,0xffcc42);
      if (!phone) {
        const x=s*0.132;
        const trim=(y,z,h,w,c,offset=0)=>{
          const u=x+s*offset;
          b.quad([u,y-h/2,z+w/2],[u,y-h/2,z-w/2],[u,y+h/2,z-w/2],[u,y+h/2,z+w/2],c);
        };
        for (const z of [-0.249,0.249]) {
          b.quad([x,0.251,z+0.161],[x,0.251,z-0.161],
            [x,0.673,z-0.161],[x,0.673,z+0.161],0xc0ccce,tile.metal);
        }
        for (let i=0;i<4;i++)
          trim(0.289+i*0.021,0.284,0.009,0.176,0x43565b,0.002);
        b.box(0,1.069,0.145*s,0.137,0.019,0.039,steel);
        b.top(0,1.08,0.145*s,0.112,0.012,rubber);
        for (const z of [-0.43,0.43]) {
          trim(0.431,z,0.5,0.009,0x79898d);
          trim(0.592,z,0.077,0.109,ink,0.002);
        }
        trim(0.222,0,0.041,1.26,0x8999a1);
      }
      const gap=s<0?left:right;
      if (!gap) continue;
      // Only the red edge is exposed in the recessed flap slot.
      const x=s*0.135, lip=s*0.138;
      b.quad([x,.345,.062],[x,.345,-.062],[x,.795,-.062],[x,.795,.062],ink);
      b.quad([lip,.371,.032],[lip,.371,-.032],[lip,.769,-.032],[lip,.769,.032],0xd3454c);
    }
  }
  function gates(w,getFloor,phone,oneway) {
    if (!Array.isArray(w) || w.length<5 || !valid(w[0])) return;
    const segments=[];
    let length=0;
    for (let i=1;i+3<w.length;i+=2) {
      const x=w[i],z=w[i+1],dx=w[i+2]-x,dz=w[i+3]-z;
      if (![x,z,w[i+2],w[i+3]].every(valid)) return;
      const l=Math.hypot(dx,dz);
      if (l<1e-5) continue;
      segments.push({x,z,start:length,end:length+l,c:dx/l,s:-dz/l});
      length+=l;
    }
    if (length<0.6 || length>1000) return;
    const floor=getFloor(w[0]);
    if (!floor) return;
    // Absorb the remainder at the ends rather than narrowing the wide lane.
    const n=Math.max(1,Math.floor(1+(length-1.166)/0.826));
    const wide=Math.min(1.166,length);
    const pitch=n===1?0:Math.min(0.89,(length-wide)/(n-1));
    const margin=(length-wide-(n-1)*pitch)/2;
    const mx=(w[1]+w[w.length-2])/2, mz=(w[2]+w[w.length-1])/2;
    const way=(list(oneway).find(q=>q[0]===w[0] && Math.hypot(q[1]-mx,q[2]-mz)<1)||[])[3]||0;   // D.gld: [floor,x,z,+1|-1], the side that may enter
    let j=0;
    for (let i=0;i<=n;i++) {
      const d=margin+(i?wide+(i-1)*pitch:0);
      while (j<segments.length-1 && segments[j].end<d-1e-6) j++;
      const seg=segments[j], t=d-seg.start;
      let c=seg.c,s=seg.s;
      if (j+1<segments.length && Math.abs(d-seg.end)<1e-6) {
        const a=c+segments[j+1].c, z=s+segments[j+1].s, l=Math.hypot(a,z);
        if (l>1e-5) {c=a/l;s=z/l;}
      }
      const b=floor.solid.frame(seg.x+t*seg.c,floor.y,seg.z-t*seg.s,s,c);
      cabinet(b,i?(i===1?wide:pitch)-0.266:0,i<n?(i?pitch:wide)-0.266:0,phone,way);
    }
  }

  // Landmark vocabulary. Profiles are [height, radius, optional colour].
  function lathe(b,x,y,z,profile,col,n=16,depth=1) {
    let last;
    for (const [h,r,c] of profile) {
      const row=ring(n,(u,v)=>[x+r*u,y+h,z+r*v*depth]);
      if (last) join(b,last,row,c||col);
      last=row;
    }
  }
  function ellipsoid(b,x,y,z,rx,ry,rz,col,n=12) {
    const profile=[];
    for (let i=0;i<=8;i++) {
      const a=PI*(i/8-0.5);
      profile.push([ry*Math.sin(a),rx*Math.max(0.001,Math.cos(a))]);
    }
    lathe(b,x,y,z,profile,col,n,rz/rx);
  }
  // A tapered rod or sculptural limb, using an orthonormal section.
  function rod(b,p,q,r0,r1,col,n=8) {
    let x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2];
    const l=Math.hypot(x,y,z);
    if (l<1e-6) return;
    x/=l; y/=l; z/=l;
    const d=Math.hypot(x,z),u=d?[z/d,0,-x/d]:[1,0,0];
    const v=[y*u[2],z*u[0]-x*u[2],-y*u[0]];
    const row=(a,r)=>ring(n,(c,s)=>a.map((k,i)=>k+r*(u[i]*c+v[i]*s)));
    const A=row(p,r0),B=row(q,r1);
    join(b,A,B,col);
    for (let i=0;i<n;i++) {
      b.quad(A[i],A[(i+1)%n],p,p,col); b.quad(B[i],B[(i+1)%n],q,q,col);
    }
  }
  function hoop(b,x,y,z,r,t,col,n=32,tilt=0) {
    const C=Math.cos(tilt),S=Math.sin(tilt);
    let prev;
    for (let i=0;i<=n;i++) {
      const a=i*2*PI/n,c=Math.cos(a),s=Math.sin(a);
      const row=ring(7,(u,v)=>[x+(r+t*u)*c*C-t*v*S,y+(r+t*u)*s,z+(r+t*u)*c*S+t*v*C]);
      if (prev) join(b,prev,row,col);
      prev=row;
    }
  }
  function plaque(b,uv,y,z,w,h) {
    b.box(0,y,z,w+0.046,h+0.04,0.05,brass);
    b.face(0,y,z+0.027,w,h,uv?white:0x433c31,uv);
  }
  function bell(b,uv,clock,phone) {
    const n=phone?16:32;
    lathe(b,0,0,0,[[0,1.65],[0.08,1.68],[0.13,1.68,brass],[0.31,1.58],
      [0.35,1.54,silver],[0.35,0.001,0x485964]],granite,n);
    for (const x of [-1.22,1.22]) for (const z of [-0.86,0.86]) {
      lathe(b,x,0.35,z,[[0,0.115],[0.14,0.115],[0.19,0.068,brass],
        [2.96,0.068,silver],[3.06,0.115,brass]],ink,8);
    }
    for (const s of sides) {
      b.box(0,3.42,0.86*s,2.64,0.15,0.13,steel);
      b.box(1.22*s,3.42,0,0.14,0.15,1.77,steel);
    }
    b.box(0,3.44,0,0.23,0.19,1.8,silver);
    if (clock) {
      rod(b,[0,2.04,-0.11],[0,2.04,0.11],1,1,ink,n);
      hoop(b,0,2.04,0.11,1,0.058,brass,n);
      for (let i=0;i<12;i++) {
        const a=PI*i/6,p=r=>[Math.sin(a)*r,2.04+Math.cos(a)*r,0.127];
        rod(b,p(0.76),p(0.9),0.025,0.025,brass,5);
      }
      rod(b,[0,2.04,0.15],[-0.41,2.32,0.15],0.048,0.026,silver);
      rod(b,[0,2.04,0.16],[0.62,2.41,0.16],0.034,0.019,silver);
      b.box(0,3.21,0,0.12,0.4,0.12,brass);
    } else {
      hoop(b,0,3.135,0,0.194,0.051,brass,20);
      lathe(b,0,1.21,0,[[0.21,0.024],[0.18,0.68],[0,0.965,0x65717f],
        [0.035,1.035],[0.11,1.035],[0.15,0.95,0xa3b6c2],[0.24,0.88],
        [0.29,0.87,0x91a0b2],[0.48,0.738],[0.84,0.625],[1.26,0.578],
        [1.38,0.56,steel],[1.51,0.496],[1.64,0.35],[1.72,0.155],[1.72,0.001]],0xe3ebee,n);
      rod(b,[0,1.08,0],[0,1.55,0],0.049,0.044,ink);
      ellipsoid(b,0,1.065,0,0.145,0.154,0.145,brass);
    }
    b.box(0,0.502,1.194,1.12,0.332,0.149,ink);
    plaque(b,uv,0.508,1.27,1.05,0.249);
  }
  function wheels(b,uv,phone,single) {
    const w=single?2.24:5.74, n=phone?48:96;
    b.box(0,0.17,0,w,0.34,2.38,granite);
    for (const s of sides) b.box(0,0.379,s*0.757,w,0.09,0.142,steel);
    for (const x of single?[0]:[-1.84,0,1.84]) {
      rod(b,[x,1.307,-0.98],[x,1.307,0.98],0.174,0.174,0x354048,12);
      for (const s of sides) {
        const z=s*0.756;
        hoop(b,x,1.307,z,0.795,0.091,ink,n);
        hoop(b,x,1.307,z+s*0.059,0.858,0.035,silver,n);
        const spokes=phone?10:16;
        for (let i=0;i<spokes;i++) {
          const a=2*PI*i/spokes;
          rod(b,[x,1.307,z],[x+0.78*Math.cos(a),1.307+0.78*Math.sin(a),z],0.061,0.036,ink,5);
        }
        rod(b,[x,1.307,z],[x,1.307,z+s*0.165],0.22,0.196,steel);
        rod(b,[x+0.24,1.04,z],[x+0.24,1.04,s*1.01],0.106,0.096,brass);
      }
    }
    if (!single) for (const s of sides) {
      b.box(0.24,1.04,s*0.948,3.74,0.132,0.07,0xa63525);
      b.box(0.24,1.04,s*0.989,3.67,0.039,0.012,silver);
    }
    plaque(b,uv,0.177,1.207,1.52,0.246);
  }

  const bronze=0x76604a, patina=0x427369;
  function figure(b,x,y,z,k,lean,col) {
    const p=(a,h,d=0)=>[x+(a+lean*h)*k,y+h*k,z+d*k];
    const limb=(a,d,r,s)=>rod(b,a,d,r*k,s*k,col);
    for (const s of sides) {
      limb(p(s*0.115,0.01,0.08*s),p(s*0.091,0.79),0.066,0.108);
      limb(p(s*0.214,1.235),p(s*0.257,0.964,0.066),0.076,0.056);
      limb(p(s*0.257,0.964,0.066),p(s*0.143,0.789,0.188),0.056,0.044);
    }
    limb(p(0,0.685),p(0,1.254),0.19,0.225);
    limb(p(0,1.252),p(0,1.398),0.225,0.069);
    ellipsoid(b,...p(0,1.526,0.035),0.135*k,0.177*k,0.151*k,col);
  }
  function animal(b,elephant) {
    if (elephant) {
      ellipsoid(b,0,1.395,-0.17,0.466,0.486,0.555,patina);
      for (const s of sides) {
        ellipsoid(b,s*0.302,1.674,0.269,0.27,0.305,0.09,patina);
        for (const z of [-0.43,0.16]) rod(b,[s*0.24,0.823,z],[s*0.24,1.342,z],0.12,0.148,patina);
      }
      ellipsoid(b,0,1.636,0.356,0.329,0.333,0.28,patina);
      rod(b,[0,1.643,0.535],[0,1.06,0.66],0.128,0.067,patina);
      rod(b,[0,1.06,0.66],[0.16,1.145,0.74],0.067,0.057,patina);
      return;
    }
    // Seated animal, faceted ears and a curved tail. No portrait details.
    ellipsoid(b,0,1.054,-0.131,0.286,0.26,0.352,bronze);
    rod(b,[0,1.047,-0.09],[0,1.61,0.163],0.262,0.155,bronze,12);
    ellipsoid(b,0,1.702,0.181,0.198,0.208,0.215,bronze);
    rod(b,[0,1.686,0.272],[0,1.672,0.498],0.131,0.066,bronze);
    for (const s of sides) {
      rod(b,[s*0.115,1.803,0.162],[s*0.166,2.004,0.143],0.096,0.009,bronze,5);
      rod(b,[s*0.125,0.842,0.293],[s*0.135,1.367,0.136],0.053,0.078,bronze);
      ellipsoid(b,s*0.125,0.863,0.333,0.067,0.055,0.107,bronze);
    }
    rail(b,0.19,[[-0.2,1.041],[-0.451,1.056],[-0.57,1.22],[-0.504,1.351],[-0.38,1.342]],
      0.069,0.069,bronze,8);
  }
  function sculpture(b,uv,name,phone) {
    b.box(0,0.075,0,1.562,0.15,1.415,0x444546);
    b.box(0,0.447,0,1.299,0.594,1.219,granite);
    b.box(0,0.745,0,1.341,0.035,1.251,brass);
    b.box(0,0.799,0,1.441,0.073,1.32,0x393e3c);
    plaque(b,uv,0.46,0.625,1.049,0.27);
    if (/犬|ハチ公|dog|hachiko|ゾウ|象|elephant/i.test(name)) {
      animal(b,/ゾウ|象|elephant/i.test(name));
    } else if (/母子|家族|こども|二人|family|children|mother|two in/i.test(name)) {
      figure(b,-0.328,0.832,0,1.026,0.091,patina);
      figure(b,0.29,0.832,0.109,/二人|two in/i.test(name)?0.945:0.609,-0.105,bronze);
    } else if (/西郷|母里|先生|女神|少年|旅人|人物|博士|銅像|翁|侍|将軍|大黒|人形|ドレス|samurai|travell?er/i.test(name)) {
      figure(b,0,0.832,0,1.123,0.038,bronze);
    } else {
      // A few neutral studies in cast metal. Name determines the rhythm
      // of the planes, never the costume, face or silhouette of a character.
      const seed=Array.from(name).reduce((v,c)=>(v*31+c.codePointAt(0))>>>0,0);
      if (/リング|ring|sundial/i.test(name) || seed%3===0) {
        hoop(b,0,1.599,0,0.699,0.082,patina,phone?16:32,0.41);
        hoop(b,0,1.528,0,0.58,0.078,brass,phone?16:32,-0.734);
        ellipsoid(b,0,0.928,0,0.318,0.19,0.29,bronze);
      } else {
        const n=phone?7:15;
        for (const s of sides) {
          let prev;
          for (let i=0;i<=n;i++) {
            const t=i/n,a=(1.12+seed%4*0.203)*PI*t;
            const r=0.172+0.199*Math.sin(t*PI), w=0.156*(1.06-t*t);
            const row=ring(5,(c,v)=>[s*(r*Math.cos(a)+w*c),0.825+t*(1.619+0.225*s),
              s*(r*Math.sin(a)+w*v)]);
            if (prev) join(b,prev,row,s<0?patina:brass);
            prev=row;
          }
        }
      }
    }
  }
  function landmark(b,m,sheet,phone) {
    const label=nameOf(m), uv=sheet.labels && sheet.labels.get(label);
    const name=label+' '+String(m.en||'');
    if (m.t==='bell') bell(b,uv,/時計|clock/i.test(name),phone);
    else if (m.t==='wheel' || (m.t==='statue' && /車輪|wheel/i.test(name)))
      wheels(b,uv,phone,m.t==='statue');
    else if (m.t==='statue') sculpture(b,uv,name,phone);
    else if (m.t==='eye') {
      b.box(0,1.823,-0.251,5.965,3.642,0.258,0x283e49);
      const n=phone?12:24;
      for (let i=0;i<n;i++) {
        const strip=j=>{
          const a=PI*j/n;
          return [2.784*Math.cos(a),1.79,1.061*Math.sin(a)];
        };
        const [x,y,r]=strip(i),[u,,v]=strip(i+1);
        const p=[x,y-r,0], q=[u,y-v,0], a=[u,y+v,0], d=[x,y+r,0];
        if (i===0) b.quad(q,a,d,p,0xa9cfd4);
        else b.quad(p,q,a,d,i%2?0xbadad8:0xe7f1e6);
      }
      rod(b,[0,1.8,0.01],[0,1.8,0.11],0.839,0.812,0x267273,n);
      hoop(b,0,1.8,0.135,0.77,0.046,brass,n);
      ellipsoid(b,0,1.8,0.155,0.485,0.485,0.15,ink);
      ellipsoid(b,-0.188,2.02,0.29,0.102,0.102,0.033,silver);
      plaque(b,uv,0.369,-0.08,1.721,0.347);
    } else if (m.t==='stone') {
      b.box(0,0.128,0,1.677,0.256,1.008,0x595857);
      b.box(0,0.296,0,1.536,0.08,0.897,0xa8a39a);
      const outline=z=>[[-0.635,0.325,z],[0.625,0.325,z],[0.556,1.68,z],
        [0.218,1.975,z],[-0.303,1.915,z],[-0.592,1.753,z]];
      const a=outline(-0.222),d=outline(0.222);
      join(b,a,d,0x877f72);
      for (const row of [a,d]) {
        b.quad(row[0],row[1],row[2],row[5],0x4a5051);
        b.quad(row[5],row[2],row[3],row[4],0x4a5051);
      }
      plaque(b,uv,1.199,0.234,0.993,0.322);
    }
  }

  function assemble(ctx,one) {
    const {THREE:T,N={},Y,TH={},D={}}=ctx;
    if (!T || typeof Y!=='function') return [];
    const phone=!!ctx.phone, all=one===undefined;
    const platforms=list(D.spaces).filter(p=>p && p.c==='plat' && Array.isArray(p.p));
    const marks=all?list(D.marks).filter(m=>position(m)&&
      ['bell','wheel','statue','stone','eye'].includes(m.t)):[];
    const names=Array.from(new Set(marks.map(nameOf).filter(Boolean)));
    const sheet=atlas(T,phone,names), groups=new Map();
    function group(key,data,y) {
      let g=groups.get(key);
      if (!g) {
        g={data,y,solid:new Batch()};
        groups.set(key,g);
      }
      return g;
    }
    const floor=f=>{
      const y=Y(f);
      return valid(y)?group(f,{f},y):null;
    };
    for (const e of all?list(ctx.E):[one]) {
      if (!e || !['stairs','esc','elev'].includes(e.t)) continue;
      // D.hideflt: a real flight whose mapped ends are too close to draw (an 80-degree board); its openings' edges still show
      if (window.__HIDEF && window.__HIDEF.has(e.a+'|'+e.b)) continue;
      // 12.30 -64 折れ線の段: a stair whose source line bends (index fsplit, D.fshape) is drawn piece by piece; the flat pieces are landings
      const SP=window.fsplit?window.fsplit(e):null, RA=N[e.a], RB=N[e.b];
      for (const pc of (SP||[null])) {
      const A=pc?pc.A:RA, B=pc?pc.B:RB;
      if (pc&&pc.flat) { if (pc.skip) continue;
        if (!position(A)||!position(B)) continue;
        const yl=Y(A.f), L=Math.hypot(B.x-A.x,B.z-A.z); if (!valid(yl)||L<0.05) continue;
        let fw0=0; const lo0=Y(RA.f)<Y(RB.f)?RA:RB, hi0=lo0===RA?RB:RA;
        if (window.__FLT) for (const q of window.__FLT) if (Math.hypot(q[0]-lo0.x,q[1]-lo0.z)<0.3&&Math.hypot(q[2]-hi0.x,q[3]-hi0.z)<0.3) { fw0=q[4]; break; }
        const w0=2.4*(fw0?Math.min(3,Math.max(0.45,fw0/2.4)):1), gl=group(lo0.f+'|'+hi0.f,{f:'vall',fl:[lo0.f,hi0.f]},Y(lo0.f));
        if (pc.hull) { const b=gl.solid.frame(0,yl,0), Q=pc.hull, n=Q.length, q=(k,y)=>[Q[k%n][0],y,Q[k%n][1]];
          for (let i=1;i<n-1;i++) { b.quad(q(0,0),q(i+1,0),q(i,0),q(i,0),0xaaa9a5); b.quad(q(0,-0.2),q(i,-0.2),q(i+1,-0.2),q(i+1,-0.2),0xaaa9a5); }
          for (let i=0;i<n;i++) b.quad(q(i,-0.2),q(i,0),q(i+1,0),q(i+1,-0.2),0xaaa9a5);
          for (const r of pc.rail||[]) { const l=Math.hypot(r[2]-r[0],r[3]-r[1]), c=gl.solid.frame(r[0],yl,r[1],(r[2]-r[0])/l,(r[3]-r[1])/l), m=Math.max(1,Math.round(l/1.2));
            c.box(0,1,l/2,0.07,0.07,l,0xcf9750); c.box(0,0.55,l/2,0.04,0.04,l,0xd8e1e3); for (let i=0;i<=m;i++) c.box(0,0.5,0.04+(l-0.08)*i/m,0.05,1,0.05,0x9daeb7); }
        } else gl.solid.frame(A.x,yl,A.z,(B.x-A.x)/L,(B.z-A.z)/L).box((pc.m0-pc.m1)/2,-0.1,L/2,pc.m0+pc.m1,0.2,L+pc.hw*2,0xaaa9a5);
        continue;
      }
      if (!position(A) || !position(B) || A.f===B.f) continue;
      const ya=Y(A.f),yb=Y(B.f);
      if (!valid(ya) || !valid(yb) || Math.abs(ya-yb)<1e-4) continue;
      const low=ya<yb?A:B,high=low===A?B:A,H=Math.abs(yb-ya);
      /* 12.30 -68: a piece of a bent stair goes in the group of its whole stair (floors of its two ends), not one group per piece: the pieces' made-up
         heights (fsplit) gave each piece its own mesh (東京 +43・新宿 +48 draw calls), and floor fading did not know them */
      const l0=pc?(Y(RA.f)<Y(RB.f)?RA:RB):low, h0=pc?(l0===RA?RB:RA):high;
      const g=group(l0.f+'|'+h0.f,{f:'vall',fl:[l0.f,h0.f]},Math.min(ya,yb));
      // Reproduce vertGeo's origin, minimum run, and near-vertical fallback.
      let x=low.x,z=low.z,s=0,c=1,R=0;
      if (e.t!=='elev') {
        const dx=high.x-x,dz=high.z-z,l=Math.hypot(dx,dz);
        R=Math.max(l<0.5?0:l,H*(window.STEEP??0.8),1.2);
        // Anchor the flight at its top: it meets the upper floor at the node, any extra run lands on the lower floor.
        if (l<0.5) { s=1; c=0; x=high.x-R/2; z=high.z; }
        else { s=dx/l; c=dz/l; x=high.x-s*R; z=high.z-c*R; }
      }
      // PLATEAU width and step count where this flight matches one (conn/plateau_heights.py).
      let fw=0,fn=0;
      { const lw0=pc?(Y(RA.f)<Y(RB.f)?RA:RB):low, hw0=pc?(lw0===RA?RB:RA):high;
      if (e.t!=='elev' && window.__FLT) for (const q of window.__FLT)
        if (Math.hypot(q[0]-lw0.x,q[1]-lw0.z)<0.3 && Math.hypot(q[2]-hw0.x,q[3]-hw0.z)<0.3) { fw=q[4]; fn=q[5]; break; } }
      if (pc&&fn) fn=Math.max(3,Math.round(fn*H/Math.abs(Y(RA.f)-Y(RB.f))));   /* a piece has its share of the steps */
      const wk=fw?Math.min(3,Math.max(0.45,fw/(e.t==='stairs'?2.4:1.3))):1;
      const frame=[x,Math.min(ya,yb)-(e.t==='elev'?0:0.05),z,s,c,wk];
      const col=TH[e.t] ?? (e.t==='stairs'?0xe28b35:e.t==='esc'?0x1cbba4:0x367bc9);
      if (e.est) estimate(g,frame,e.t,R,H,col);   // the orange dashes mark it as estimated; the flight itself is still drawn, so it does not hang as a bare line
      // The endpoints, width and pitch of the complete flight stay fixed.
      const n=fn?Math.max(3,Math.min(phone?80:116,phone?Math.round(fn*0.6):fn)):Math.max(6,Math.min(phone?80:116,Math.round(H/(phone?0.32:0.29))));
      // route(): dir 2 starts at A, dir 1 at B, even if B is lower.
      const from=e.dir===2?A:e.dir===1?B:null, edir=from?(from===low?1:-1):0;
      const k=e.t==='elev'||pc?1:foldLanes(R,H,e);   /* a piece of a bent stair is never split into lanes */
      if (k===1) {
        const b=g.solid.frame(...frame);
        if (e.t==='stairs') stairs(b,R,H,n,phone,col,g.data.fl,platforms);
        else {
          const glass=(g.glass || (g.glass=new Batch())).frame(...frame);
          if (e.t==='elev') elevator(b,glass,H,phone,col);
          else escalator(b,glass,R,H,n,phone,edir,col);
        }
        continue;
      }
      // Too steep for one flight over the map's run: the same two ends, joined by k flights that turn back at
      // landings (a switchback), side by side across the line between the ends. Lane k-1 ends at the top node.
      const h=H/k, lw=(e.t==='stairs'?2.4:1.3)*wk+0.3, nk=Math.max(3,Math.round(n/k));
      for (let i=0;i<k;i++) {
        const q=(i-(k-1)/2)*lw, fwd=(k-1-i)%2===0, y=frame[1]+i*h;
        const ox=(fwd?x:high.x)+c*q, oz=(fwd?z:high.z)-s*q;
        const fr=[ox,y,oz,fwd?s:-s,fwd?c:-c,wk];
        const b=g.solid.frame(...fr);
        if (e.t==='stairs') stairs(b,R,h,nk,phone,col,g.data.fl,platforms);
        else escalator(b,(g.glass || (g.glass=new Batch())).frame(...fr),R,h,nk,phone,edir,col);
        if (i<k-1) {
          // landing where lane i ends and lane i+1 starts
          const ex=(fwd?high.x:x)+c*(q+lw/2), ez=(fwd?high.z:z)-s*(q+lw/2);
          g.solid.frame(ex,y+h,ez,s,c).box(0,-0.1,fwd?0.75:-0.75,2*lw,0.2,1.5,0xaaa9a5);
        }
      }
      }
    }
    if (all) {
      for (const w of list(D.gl)) gates(w,floor,phone,D.gld);
      // ticket machines: [f,x0,z0,x1,z1,count], a row of cabinets along x0,z0 -> x1,z1 (json tvm)
      for (const t of list(D.tvm)) {
        if (!Array.isArray(t) || t.length<6 || !t.slice(1,6).every(valid)) continue;
        const g=floor(t[0]); if (!g) continue;
        const dx=t[3]-t[1], dz=t[4]-t[2], l=Math.hypot(dx,dz)||1, c=dx/l, sn=-dz/l, n=Math.max(1,Math.min(20,t[5]|0));
        for (let k=0;k<n;k++) {
          const u=(k+0.5)/n, b=g.solid.frame(t[1]+dx*u,g.y,t[2]+dz*u,sn,c), w=Math.min(0.78,l/n-0.04);
          b.box(0,0.85,0,w,1.7,0.62,0x2e4f7a);
          b.box(0,1.12,0.32,w*0.7,0.42,0.02,0x9cc7ea);
        }
      }
      for (const m of marks) {
        const g=floor(m.f);
        if (g) landmark(g.solid.frame(m.x,g.y,m.z),m,sheet,phone);
      }
    }
    const result=[];
    for (const g of groups.values()) {
      const obj=new T.Group();
      obj.userData=g.data;
      const order=all?2:3;
      if (g.solid.count) obj.add(g.solid.mesh(T,sheet,1,order));
      if (g.glass) obj.add(g.glass.mesh(T,null,TH.light?0.35:0.3,order+0.1));
      if (g.estimate) obj.add(g.estimate.mesh(T,null,0.19,order+0.1));
      if (g.lines) {
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(g.lines.p,3));
        geo.setAttribute('color',new T.Uint8BufferAttribute(g.lines.c,3,true));
        const mat=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0.88,depthWrite:false});
        const lines=new T.LineSegments(geo,mat);
        lines.userData.o=mat.opacity; lines.renderOrder=order+0.2; obj.add(lines);
      }
      if (obj.children.length) result.push(obj);
    }
    return result;
  }

  root.EKI_PARTS={
    build(ctx) { return assemble(ctx); },
    flight(e,ctx) { return e?assemble(ctx,e):[]; }
  };
})(window);
