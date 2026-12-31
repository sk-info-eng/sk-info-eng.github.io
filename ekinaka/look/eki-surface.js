/* Concourse stonework, panel cladding and landings. Plan coordinates are x,z. */
(function () {
  'use strict';
  const list = a => Array.isArray(a) ? a : [];
  const valid = n => Number.isFinite(n) && Math.abs(n) < 100000;
  const cache = new WeakMap();

  // Only maps survive a change of station. Each floor owns its materials.
  function finish(T, kind, phone, height) {
    let maps = cache.get(T);
    if (!maps) cache.set(T, maps = new Map());
    const stone = kind === 'stone', column = kind === 'column';
    const key = kind + '/' + phone + '/' + height;
    if (maps.has(key)) return maps.get(key);
    const canvas = document.createElement('canvas');
    const w = canvas.width = (stone ? 1024 : 256) / (phone ? 2 : 1);
    const h = canvas.height = stone ? w : w*2;
    const c = canvas.getContext('2d');
    let seed = 18791;
    const rand = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296);
    const rect = (color,x,y,a,b) => {
      c.fillStyle = color;
      c.fillRect(x,y,a,b);
    };
    if (stone) {
      // Eight 600 mm slabs per repeat. A narrow recessed joint and two
      // differently lit arrises keep the grid legible at grazing angles.
      const s = w/8, bevel = s/128;
      rect('#838786',0,0,w,h);
      for (let y=0;y<h;y+=s) for (let x=0;x<w;x+=s) {
        const v = Math.round(218+rand()*16);
        rect('#b0b2ae',x+bevel,y+bevel,s-bevel,s-bevel);
        rect('#faf9f4',x+bevel,y+bevel,s-2*bevel,s-2*bevel);
        rect('rgb('+v+','+v+','+(v-2)+')',x+2*bevel,y+2*bevel,s-3*bevel,s-3*bevel);
        // Cloudy mineral inclusions below the finer chips.
        for (let j=0;j<14;j++) {
          const r = s*(.04+rand()*.15);
          const u=x+r+rand()*(s-2*r), t=y+r+rand()*(s-2*r);
          const g=c.createRadialGradient(u,t,0,u,t,r);
          g.addColorStop(0,rand()<.5?'rgba(94,89,82,.09)':'rgba(255,255,255,.28)');
          g.addColorStop(1,'rgba(210,210,210,0)');
          rect(g,u-r,t-r,2*r,2*r);
        }
      }
      if (!phone) for (let i=0;i<18000;i++) {
        const x=rand()*w, y=rand()*h, r=.4+rand()**3*2.1;
        c.fillStyle=rand()<.54?'rgba(80,76,69,.24)':'rgba(255,255,255,.72)';
        c.beginPath();
        c.moveTo(x-r,y); c.lineTo(x,y-r*.8); c.lineTo(x+r,y+r*.3);
        c.lineTo(x-r*.3,y+r); c.fill();
      }
    } else {
      // One panel in U, full wall height in V. Dimensions measured from floor.
      function band(a,b,color) {
        const top = Math.round(h*(1-b/height));
        rect(color,0,top,w,Math.max(1,Math.round(h*(1-a/height))-top));
      }
      const glaze = c.createLinearGradient(0,0,w,0);
      ['#d0d4d4','#f1f0ea','#faf9f4','#e8e9e6','#d9dddc'].forEach((v,i)=>glaze.addColorStop(i/4,v));
      rect(glaze,0,0,w,h);
      const foot = column ? .46 : .79;
      band(0,foot,'#818e96');
      band(0,.145,'#404d56');
      band(.145,.16,'#c1ccd0');
      band(foot-.055,foot,'#505d68');
      band(foot,foot+.02,'#fafcfa');
      band(foot+.02,foot+.034,'#9da7ac');
      if (column) {
        band(1.49,1.71,'#687c87');
        band(1.51,1.69,'#fff5cf');
        band(1.54,1.66,'#fffef6');
      } else {
        band(2.06,2.071,'#a8aeae');
        band(2.071,2.08,'#ffffff');
      }
      band(height-.105,height-.085,'#727f89');
      band(height-.085,height-.065,'#ffffff');
      band(height-.065,height,'#adb9bf');
      rect('#757f83',0,0,Math.max(1,w/100),h);
      rect('rgba(255,255,255,.7)',Math.ceil(w/100),0,1,h);
    }
    const img=c.getImageData(0,0,w,h), data=img.data;
    for (let i=0;i<data.length;i+=4) {
      const d=(rand()+rand()-1)*(stone?18:5);
      data[i]+=d; data[i+1]+=d; data[i+2]+=d;
    }
    c.putImageData(img,0,0);
    const map=new T.CanvasTexture(canvas);
    map.wrapS=T.RepeatWrapping;
    if (stone) map.wrapT=T.RepeatWrapping;
    map.anisotropy=phone?2:4;
    maps.set(key,map);
    return map;
  }

  class Batch {
    constructor() {
      this.p=[]; this.n=[]; this.uv=[]; this.c=[]; this.i=[];
    }
    vertex(a,y,nx,ny,nz,u,v,color) {
      this.p.push(a.x,y,a.y);
      this.n.push(nx,ny,nz);
      this.uv.push(u,v);
      this.c.push(color>>16,(color>>8)&255,color&255);
    }
    // Rings run counterclockwise in plan, holes clockwise.
    side(a,b,bottom,top,u,v,lo,hi,color,na,nb) {
      const i=this.p.length/3;
      this.vertex(a,bottom,na.x,0,na.y,u,lo,color);
      this.vertex(a,top,na.x,0,na.y,u,hi,color);
      this.vertex(b,top,nb.x,0,nb.y,v,hi,color);
      this.vertex(b,bottom,nb.x,0,nb.y,v,lo,color);
      this.i.push(i,i+1,i+2,i,i+2,i+3);
    }
    geometry(T) {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
      g.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true));
      g.setIndex(this.i);
      return g;
    }
  }

  function ring(T,raw,hole) {
    if (!Array.isArray(raw)||raw.length<6||raw.length%2) return null;
    const r=[];
    for (let i=0;i<raw.length;i+=2) {
      if (!valid(raw[i])||!valid(raw[i+1])) return null;
      // Triangulate at the same precision as the GPU position buffer.
      const p=new T.Vector2(Math.fround(raw[i]),Math.fround(raw[i+1]));
      if (!r.length||p.distanceToSquared(r[r.length-1])>1e-8) r.push(p);
    }
    if (r.length>1&&r[0].distanceToSquared(r[r.length-1])<1e-8) r.pop();
    const area=T.ShapeUtils.area(r);
    if (r.length<3||Math.abs(area)<1e-6) return null;
    if ((area<0)!==hole) r.reverse();
    return r;
  }

  function inside(r,x,z) {
    let hit=false;
    for (let i=0,j=r.length-1;i<r.length;j=i++) {
      const a=r[i], b=r[j];
      if ((a.y>z)!==(b.y>z)&&x<(b.x-a.x)*(z-a.y)/(b.y-a.y)+a.x) hit=!hit;
    }
    return hit;
  }
  function register(f,rings) {
    let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
    for (const p of rings[0]) {
      l=Math.min(l,p.x); r=Math.max(r,p.x); t=Math.min(t,p.y); b=Math.max(b,p.y);
    }
    f.bounds.push({l,t,r,b,rings});
  }
  function covered(f,x,z) {
    return f.bounds.some(q=>{
      if (x<q.l-1.5||x>q.r+1.5||z<q.t-1.5||z>q.b+1.5) return false;
      const test=(u,v)=>inside(q.rings[0],u,v)&&!q.rings.some((r,i)=>i&&inside(r,u,v));
      return test(x,z)||test(x-1.2,z)||test(x+1.2,z)||test(x,z-1.2)||test(x,z+1.2);
    });
  }

  function build(ctx) {
    const {THREE:T,D={},N={},E,Y,TH={},phone=false}=ctx;
    const H=valid(ctx.WH)&&ctx.WH>0?ctx.WH:2.6;
    const day=TH.light, floors=new Map(), out=[];let MK=null;
    function floor(id) {
      if (!valid(id)) return null;
      if (!floors.has(id)) {
        const y=Y(id);
        if (!valid(y)) return null;
        floors.set(id,{id,y,base:new Batch(),dark:new Batch(),rooms:new Batch(),wall:new Batch(),
          col:new Batch(),bounds:[],lines:[],colors:[]});
      }
      return floors.get(id);
    }
    function line(f,a,b,y,color,weight=1) {
      f.lines.push(a.x,y,a.y,b.x,y,b.y);
      for (let i=0;i<2;i++) f.colors.push(color>>16,(color>>8)&255,color&255,Math.round(255*weight));
    }
    const walk=day?0xdad8d0:0xaaa9a5;
    const palette={
      base:D.estCorrV?(day?0x8d9298:0x6f6e6a):(day?0xcacac5:0x999da0),   /* 12.29: where conn/est_corr.py laid estimated floors along the walks (東京・新宿), the building outline itself is darker: the shape of the floor there is not in the data, and the walkable passages stand out from it. 12.29 -53 点検 iro_1: night 343a42 → 6f6e6a (beside the passages it looked like black holes; still darker than them) */
      out:day?0xb9bcbd:0x5d6368,walk,landing:walk,est:day?0xd6d2c4:0x9d9a90,   /* estimated floor: close to the walkway colour (点検 12.29: the brown hid tracks and walks); its dashed rim marks it */
      
      shop:day?0xdab990:0xb49070,other:day?0xbac5c7:0x8c99a3,
      wc:day?0xb6dce6:0x81afc3,stairs:day?0xa6aaac:0x797f87,
      esc:day?0x9fa7aa:0x747f84,elev:day?0xa2adb6:0x798894
    };
    function solid(f,rings,k) {
      const column=k==='column', base=k==='base', out=k==='out', flat=k==='walk'||k==='landing'||k==='est'||out;
      const depth=column?H:out?.04:base?1.2:(k==='esc'||k==='stairs')?.06:
        (k==='shop'||k==='wc'||k==='elev')?.12:.25;
      const top=f.y+(column?H:base?-.05:out?-.08:flat?0:.02+depth), bottom=top-depth;
      const batch=column?f.col:base&&D.estCorrV?f.dark:base||flat?f.base:f.rooms;
      let faces;
      try { faces=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)); }
      catch (_) { return; }
      if (!faces.length) return;
      const span=k==='wc'?1.2:4.8;
      for (const up of [true,false]) {
        const start=batch.p.length/3;
        for (const r of rings) for (const p of r) {
          const tiled=up&&!column&&!out;
          batch.vertex(p,up?top:bottom,0,up?1:-1,0,tiled?p.x/span:.5,tiled?-p.y/span:.5,
            up?(column?0xc2cbd0:palette[k]):0x646f79);
        }
        for (const [a,b,c] of faces) batch.i.push(start+a,start+(up?c:b),start+(up?b:c));
      }
      for (const r of rings) {
        const n=r.length, normals=[], lengths=[];
        let perimeter=0;
        for (let i=0;i<n;i++) {
          const a=r[i], b=r[(i+1)%n], d=a.distanceTo(b);
          lengths.push(d); perimeter+=d;
          normals.push(new T.Vector2((b.y-a.y)/d,(a.x-b.x)/d));
        }
        const smooth=column&&n>=7;
        const joints=smooth?normals.map((p,i)=>{
          const q=normals[(i+n-1)%n];
          return p.dot(q)>.45?p.clone().add(q).normalize():null;
        }):[];
        let u=0;
        for (let i=0;i<n;i++) {
          const j=(i+1)%n,a=r[i],b=r[j],normal=normals[i];
          if (out) { u+=lengths[i]; continue; }
          if (column) {
            const v=u+lengths[i]*Math.max(1,Math.round(perimeter/1.05))/perimeter;
            batch.side(a,b,bottom,top,smooth?u:0,smooth?v:Math.max(1,Math.round(lengths[i])),0,1,
              0xffffff,joints[i]||normal,joints[j]||normal);
            u=v;
          } else {
            // Cut fascia with a brushed metal lip. No raised curb across doors.
            const trim=top-Math.min(.095,depth*.55);
            const strip=(l,h,color)=>batch.side(a,b,l,h,.04,.04,.04,.04,color,normal,normal);
            strip(bottom,trim,base?0x626e7d:0x849099);
            strip(trim,phone?top:top-.018,0x48545e);
            if (!phone) strip(top-.018,top,0xd2d7d5);
            if (!flat||k==='landing') line(f,a,b,top+.012,base?TH.wall:TH.line2,base?.66:.55);
          }
        }
      }
    }
    for (const base of [true,false]) for (const s of list(base?D.floors:D.spaces)) {
      if (!s) continue;
      const f=floor(s.o), r=ring(T,s.p,false);
      if (!f||!r) continue;
      const rings=[r,...list(s.h).map(h=>ring(T,h,true)).filter(Boolean)];
      register(f,rings);
      if (!base&&s.c==='plat') continue;
      // outside the station (out:1, conn/outdoor.py): a flat street surface, no fascia and no slab under it
      const k=s.out?'out':base?'base':['walk','shop','other','wc','esc','stairs','elev','est'].includes(s.c)?s.c:'other';
      solid(f,rings,k);
      if (k==='est') for (const q of rings) for (let i=0;i<q.length;i++) {   // dashed rim, 1 m on / 0.8 m off
        const a=q[i], c=q[(i+1)%q.length], d=a.distanceTo(c);
        for (let t=0;t<d;t+=1.8) line(f,a.clone().lerp(c,t/d),a.clone().lerp(c,Math.min(1,(t+1)/d)),f.y+.05,day?0xa8842e:0xd9b45a,.8);
      }
    }
    for (const c of list(D.cols)) {
      if (!Array.isArray(c)) continue;
      const f=floor(c[0]),r=ring(T,c.slice(1),false);
      if (f&&r) solid(f,[r],'column');
    }

    function paths(rows,wall,hh) {
      for (const w of list(rows)) {
        if (!Array.isArray(w)) continue;
        const f=floor(w[0]);
        if (!f) continue;
        let u=0;
        for (let i=1;i+3<w.length;i+=2) {
          if (![w[i],w[i+1],w[i+2],w[i+3]].every(valid)) continue;
          const a=new T.Vector2(w[i],w[i+1]), b=new T.Vector2(w[i+2],w[i+3]);
          const d=a.distanceTo(b);
          if (d<(wall?.05:.001)) continue;
          if (!wall) {
            line(f,a,b,f.y+.1,TH.tread,.73);
            continue;
          }
          const dir=b.clone().sub(a).normalize(), right=new T.Vector2(dir.y,-dir.x);
          const corner=(p,end,side)=>p.clone().addScaledVector(dir,end*.06).addScaledVector(right,side*.07);
          const p=corner(a,-1,1),q=corner(b,1,1),r=corner(b,1,-1),s=corner(a,-1,-1);
          const batch=f.wall, y=f.y+(hh||H), v=u+d/1.2;
          const side=(l,h,n,x,z)=>batch.side(l,h,f.y,y,x,z,0,1,0xffffff,n,n);
          side(p,q,right,u-.05,v+.05);
          side(q,r,dir,.4,.52);
          side(r,s,right.clone().negate(),v+.05,u-.05);
          side(s,p,dir.clone().negate(),.4,.52);
          const start=batch.p.length/3;
          for (const pt of [p,s,r,q]) batch.vertex(pt,y,0,1,0,.5,.5,day?0xaab6bf:0xcbd6de);
          batch.i.push(start,start+1,start+2,start,start+2,start+3);
          line(f,a,b,y+.01,TH.wtop,1);
          u=v;
        }
      }
    }
    paths(D.walls,true);
    paths(D.curbs,true,.18);   // pavement kerbs (conn/outdoor.py --wallsonly)
    paths(D.treads,false);

    const WALKN=new Set();for (const e of list(E)) if (e&&e.t==='walk') {WALKN.add(e.a);WALKN.add(e.b);}
    const WSEG=list(E).filter(e=>e&&e.t==='walk'&&N[e.a]&&N[e.b]&&N[e.a].f===N[e.b].f).map(e=>[N[e.a],N[e.b]]);
    function walkIn(f,poly,n0,ux,uz) {   // does a walk on floor f cross the polygon? (sampled every 0.3 m; a walk from the pad's own node n0 is left out unless it heads back over the flight (ux,uz: up the flight))
      const inP=(px,pz)=>{let c=false;for(let i=0,j=poly.length-2;i<poly.length-1;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if(((zi>pz)!==(zj>pz))&&px<(xj-xi)*(pz-zi)/(zj-zi)+xi)c=!c;}return c;};
      for (const [a,b] of WSEG) { if (a.f!==f) continue; if (a===n0||b===n0) { const o=a===n0?b:a,vx=o.x-n0.x,vz=o.z-n0.z; if (vx*ux+vz*uz>-0.3*Math.hypot(vx,vz)) continue; } const L=Math.hypot(b.x-a.x,b.z-a.z),k=Math.max(1,Math.ceil(L/.3));
        for (let i=0;i<=k;i++) if (inP(a.x+(b.x-a.x)*i/k,a.z+(b.z-a.z)*i/k)) return true; }
      return false;
    }
    const FLS=list(E).filter(e=>e&&(e.t==='stairs'||e.t==='esc')&&N[e.a]&&N[e.b]&&N[e.a].f!==N[e.b].f);
    function over(n,qx,qz) {   // does a flight pass under the 3.4 m pad at node n, between 0.3 m and 3.45 m below its floor?
      const yn=Y(n.f);
      for (const g of FLS) {
        const a=N[g.a],b=N[g.b];if (a===n||b===n) continue;
        const dx=b.x-a.x,dz=b.z-a.z,L2=dx*dx+dz*dz;if (L2<1) continue;
        for (const [cx,cz] of [[0,0],[-1.7,-1.7],[1.7,-1.7],[1.7,1.7],[-1.7,1.7]]) {
          const px=qx+cx,pz=qz+cz,t=((px-a.x)*dx+(pz-a.z)*dz)/L2;if (t<0||t>1) continue;
          if (Math.hypot(a.x+dx*t-px,a.z+dz*t-pz)>1.3) continue;
          const d=yn-(Y(a.f)+(Y(b.f)-Y(a.f))*t);if (d>0.3&&d<3.45) return true;
        }
      }
      return false;
    }
    const seen=new Set();
    for (const e of list(E)) {
      if (!e||!['stairs','esc','elev'].includes(e.t)) continue;
      const a=N[e.a],b=N[e.b];
      if (!a||!b||a.f===b.f||![a.x,a.z,a.f,b.x,b.z,b.f].every(valid)) continue;
      for (const n of [a,b]) {
        const {x,z}=n, f=floor(n.f), key=[n.f,Math.round(x),Math.round(z)].join('|');
        if (!f||seen.has(key)||covered(f,x,z)) continue;
        if (!WALKN.has(n.id)&&over(n,x,z)) continue;   // 12.29 -51: the pad of a dead end (no walk from it) would hang over another flight that runs below it (heads hit it: 東京 t60-t257 under the pad of s324). Where a walk starts there, the pad stays: it carries the walk
        seen.add(key);
        const sq=[[x-1.7,z-1.7],[x+1.7,z-1.7],[x+1.7,z+1.7],[x-1.7,z+1.7],[x-1.7,z-1.7]];
        let o=n===a?b:a; const PCL=window.polygonClipping;
        { const sp=window.fsplit?window.fsplit(e):null; if (sp) { const pc=n===a?sp[0]:sp[sp.length-1], q=n===a?pc.B:pc.A; o={x:q.x,z:q.z,f:o.f}; } }   /* 12.30 -64: a bent stair (fsplit) leaves this end along its first piece, not toward its other end */
        let polys=[[sq]];
        // 12.29 -51: at the top of a flight, the part of the pad over the flight's own last steps is left out (it hung 1.7 m back over them and heads hit it).
        // Up to 0.5 m stays under the end so the end stands on it (less on a steep flight: at most 0.3 m below the pad). The rest of the pad stays: walks leave it to every side
        if (e.t!=='elev'&&n.f>o.f&&PCL&&!FLS.some(g=>g!==e&&(g.a===n.id||g.b===n.id)&&N[g.a===n.id?g.b:g.a].f>n.f)) {   /* not where another flight goes on up from this end: its foot stands on the pad */
          const L=Math.hypot(x-o.x,z-o.z);
          if (L>1) {
            const ux=(x-o.x)/L,uz=(z-o.z)/L,dh=Math.abs(Y(a.f)-Y(b.f))||1,back=Math.min(.5,.3*L/dh),hw=1.0;   /* the middle 2 m of the flight: walks leaving the pad beside the flight keep their floor */
            const P=(l,q)=>[x+ux*l-uz*q,z+uz*l+ux*q];let band=[P(-back,-hw),P(-2.6,-hw),P(-2.6,hw),P(-back,hw),P(-back,-hw)];
            { const wide=[P(-back,-1.8),P(-2.6,-1.8),P(-2.6,1.8),P(-back,1.8),P(-back,-1.8)]; if (!walkIn(n.f,wide,n,ux,uz)) band=wide; }   /* 12.30 -56: where no walk uses the strips beside the flight, they go too (新宿 1F (-18.5,92): a thin floor stuck out over the hole without a rail) */
            if (!walkIn(n.f,band,n,ux,uz)) try { polys=PCL.difference([sq],[band]); } catch (_) { polys=[[sq]]; }   /* 12.29 -53: not where a walk crosses the band (新宿 s520–s526: walks between three stair tops lost their floor) */
          }
        }
        // 12.30 -64: the other bent stairs (fsplit) that go down from this pad in their own direction get their band too (東京 t274: t191 and t192, t32: t31 and t33)
        if (PCL&&window.fsplit&&!FLS.some(g=>(g.a===n.id||g.b===n.id)&&N[g.a===n.id?g.b:g.a].f>n.f)) for (const g of FLS) {
          if (g===e||g.t!=='stairs'||(g.a!==n.id&&g.b!==n.id)) continue; const sp=window.fsplit(g); if (!sp) continue;
          const atA=g.a===n.id, q=atA?sp[0].B:sp[sp.length-1].A, of=N[atA?g.b:g.a].f; if (!(n.f>of)) continue;
          const L=Math.hypot(x-q.x,z-q.z); if (L<=1) continue;
          const ux=(x-q.x)/L,uz=(z-q.z)/L,dh=Math.abs(Y(N[g.a].f)-Y(N[g.b].f))||1,back=Math.min(.5,.3*L/dh);
          const P=(l,qq)=>[x+ux*l-uz*qq,z+uz*l+ux*qq];let band=[P(-back,-1),P(-2.6,-1),P(-2.6,1),P(-back,1),P(-back,-1)];
          { const wide=[P(-back,-1.8),P(-2.6,-1.8),P(-2.6,1.8),P(-back,1.8),P(-back,-1.8)]; if (!walkIn(n.f,wide,n,ux,uz)) band=wide; }
          if (!walkIn(n.f,band,n,ux,uz)) try { polys=PCL.difference(polys,[band]); } catch (_) {}
        }
        // 12.30 -64: a later piece of a bent stair from this pad that turns back under it (東京 t32-t33: down 1.6 m, then back under the pad) takes the strip where it runs 0.3–3.45 m below the pad
        if (PCL&&window.fsplit) { const yn=Y(n.f); for (const g of FLS) {
          if (g.t!=='stairs'||(g.a!==n.id&&g.b!==n.id)) continue; const sp=window.fsplit(g); if (!sp) continue;
          for (const pc of sp) { if (pc.flat||pc.A===n||pc.B===n) continue;
            const ga=pc.A,gb=pc.B,dx=gb.x-ga.x,dz=gb.z-ga.z,L=Math.hypot(dx,dz); if (L<0.5) continue;
            const ya=Y(ga.f),dy=Y(gb.f)-ya; if (Math.abs(dy)<1e-6) continue;
            const tA=(yn-0.3-ya)/dy,tB=(yn-3.45-ya)/dy,t0=Math.max(0,Math.min(tA,tB)),t1=Math.min(1,Math.max(tA,tB)); if (t1-t0<0.01) continue;
            const ux=dx/L,uz=dz/L,hw=1.5,Q=(t,q)=>[ga.x+dx*t-uz*q,ga.z+dz*t+ux*q], quad=[Q(t0,-hw),Q(t1,-hw),Q(t1,hw),Q(t0,hw),Q(t0,-hw)];
            if (walkIn(n.f,quad,null,0,0)) continue;
            try { polys=PCL.difference(polys,[quad]); } catch (_) {}
          } } }
        for (const pg of polys) {
          const rs=pg.map((r,k)=>ring(T,r.slice(0,-1).flat(),k>0)).filter(Boolean);
          if (rs.length) solid(f,rs,'landing');
        }
      }
    }
    window.__landings=seen.size;

    // a few steps on one floor (a 'stairs' link whose ends are on the same level): draw the nosings across the way
    // so the short flight is visible (yellow edge lines every 0.3 m over the link, 2.4 m wide)
    for (const e of list(E)) {
      if (!e||(e.t!=='stairs'&&e.t!=='esc')) continue;   // an escalator on one floor (a moving ramp in the data) gets the same marks, grey
      const a=N[e.a],b=N[e.b];
      if (!a||!b||a.f!==b.f||![a.x,a.z,b.x,b.z].every(valid)) continue;
      const f=floor(a.f), L=Math.hypot(b.x-a.x,b.z-a.z);
      if (!f||L<0.6||L>25) continue;   // up to 25 m (scan 12.28: flights on one floor up to 18 m drew nothing)
      const ux=(b.x-a.x)/L, uz=(b.z-a.z)/L, w=e.t==='esc'?0.6:1.2, px=-uz*w, pz=ux*w, n=Math.max(3,Math.min(30,Math.round(L/0.6)));
      for (let i=0;i<=n;i++) {
        const t=L*(0.15+0.7*i/n), cx=a.x+ux*t, cz=a.z+uz*t;
        line(f,new T.Vector2(cx-px,cz-pz),new T.Vector2(cx+px,cz+pz),f.y+.03,e.t==='esc'?0xb9c3cc:0xf2c200,.95);
      }
      for (const sd of [-1,1]) line(f,new T.Vector2(a.x+ux*L*.15+sd*px,a.z+uz*L*.15+sd*pz),new T.Vector2(a.x+ux*L*.85+sd*px,a.z+uz*L*.85+sd*pz),f.y+.03,0xd2d7d5,.9);
    }

    /* 12.31: gentle ramps between two floors. D.saka: {p:[x,z,…], a:[x,z,floor], b:[x,z,floor]} rises evenly from a to b */
    for (const q of list(D.saka)) {
      const f=floor(q.a[2]), g=floor(q.b[2]); if (!f||!g) continue;
      let r=[]; for (let i=0;i<q.p.length;i+=2) r.push(new T.Vector2(q.p[i],q.p[i+1]));
      if (T.ShapeUtils.area(r)<0) r.reverse();
      const P=f.base.p, n=P.length, dx=q.b[0]-q.a[0], dz=q.b[1]-q.a[1], L=dx*dx+dz*dz;
      solid(f,[r],'walk');
      for (let i=n;i<P.length;i+=3) P[i+1]+=(g.y-f.y)*Math.max(0,Math.min(1,((P[i]-q.a[0])*dx+(P[i+2]-q.a[1])*dz)/L));
    }
    for (const f of floors.values()) {
      const group=new T.Group();
      group.userData={f:f.id};
      function add(mesh,name,order) {
        mesh.name=name;
        mesh.renderOrder=order;
        mesh.userData={o:mesh.material.opacity};
        group.add(mesh);
      }
      function mesh(batch,kind,name,opacity,order) {
        if (!batch.i.length) return;
        const material=new T.MeshLambertMaterial({
          map:finish(T,kind,phone,H),vertexColors:true,transparent:true,opacity,
          emissive:kind==='stone'?0x030303:day?0x151515:0x232325
        });
        add(new T.Mesh(batch.geometry(T),material),name,order);
      }
      if (f.dark.i.length) add(new T.Mesh(f.dark.geometry(T),new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.97})),'concourse',0);   /* 名前は前と同じ concourse（床として扱う物は変えない。見た目だけ）。 形が資料に無い所: タイルの模様を付けない（床に見えないように） */
      for (const [o,x,z,w] of list(D.mikan)) if (o===f.id) {   // [階,x,z,文字の幅m]
        if (!MK) {MKC=document.createElement('canvas');MKC.width=512;MKC.height=128;MKD=day;MK=MK0=new T.CanvasTexture(MKC);relabel()}
        const m=new T.Mesh(new T.PlaneGeometry(w,w/4),new T.MeshBasicMaterial({map:MK,transparent:true,opacity:.8,depthWrite:false}));m.rotation.x=-Math.PI/2;m.rotation.z=.3;m.position.set(x,f.y+.01,z);add(m,'no floor data text',.5);
      }
      mesh(f.base,'stone','concourse',.97,0);
      mesh(f.rooms,'stone','room floors',.95,1);
      mesh(f.col,'column','column cladding',.9,2);
      mesh(f.wall,'wall','wall panels',TH.wo??.5,2);
      if (f.lines.length) {
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(f.lines,3));
        g.setAttribute('color',new T.Uint8BufferAttribute(f.colors,4,true));
        const m=new T.LineBasicMaterial({vertexColors:true,opacity:.75,transparent:true,depthWrite:false});
        add(new T.LineSegments(g,m),'surface outlines',2.2);
      }
      if (group.children.length) out.push(group);
    }
    return out;
  }
  // 12.29 -48: 「形は未収録」の文字は4言語。言語を変えた時は index の言語の切り替えから relabel() で描き直す（地図は作り直さない）
  let MKC=null,MKD=false,MK0=null;
  const MKT={ja:'形は未収録',en:'Layout not mapped',zh:'形状未收录',ko:'형태 미수록'};
  function relabel(){if(!MKC)return;const q=MKC.getContext('2d'),L0=(typeof L!=='undefined'&&MKT[L])?L:'ja';q.clearRect(0,0,512,128);q.font=(L0==='en'?'600 60px':'600 76px')+' sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillStyle=MKD?'#4a5058':'#aeb8c4';q.fillText(MKT[L0],256,66);if(MK0)MK0.needsUpdate=true}
  window.EKI_SURFACE={build,relabel};
})();
