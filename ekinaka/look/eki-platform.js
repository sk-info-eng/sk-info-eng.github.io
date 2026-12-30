/* Platform finishes and permanent way. All coordinates are metres, x/z in plan. */
(function () {
  'use strict';

  const list = a => Array.isArray(a) ? a : [];
  const valid = v => Number.isFinite(v) && Math.abs(v) < 100000;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const white = 0xffffff;

  // The same seeded surfaces can be used on all floors. Materials cannot.
  const surfaces = new WeakMap();
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d');
  }
  function texture(T, c, repeat) {
    const t = new T.CanvasTexture(c.canvas);
    if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }
  function paint(c, color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function dot(c, color, x, y, r) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fill();
  }
  function grain(c, random, amount) {
    const {width:w, height:h} = c.canvas;
    const pixels = c.getImageData(0, 0, w, h);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const d = (random() + random() - 1) * amount;
      for (let k = 0; k < 3; k++) pixels.data[i+k] += d;
    }
    c.putImageData(pixels, 0, 0);
  }

  // Jittered, periodic Voronoi chips. Distance to the second stone gives
  // a dark crevice, then a narrow broken facet on the sunward side.
  function crushedStone(c, random) {
    const size = c.canvas.width, n = 32, cell = size/n, stones = [];
    for (let i = 0; i < n*n; i++) {
      stones.push([random(), random(), 58+random()*67, random()*18-7, random()-.5]);
    }
    const image = c.createImageData(size, size);
    for (let y = 0, i = 0; y < size; y++) {
      for (let x = 0; x < size; x++, i += 4) {
        const u = x/cell, v = y/cell, a = Math.floor(u), b = Math.floor(v);
        let near = 9, next = 9, rock, dx, dy;
        for (let j = b-1; j <= b+1; j++) for (let k = a-1; k <= a+1; k++) {
          const r = stones[((j+n)%n)*n+(k+n)%n];
          const sx = u-k-r[0], sy = v-j-r[1], d = sx*sx+sy*sy;
          if (d < near) {
            next = near; near = d; rock = r; dx = sx; dy = sy;
          } else if (d < next) next = d;
        }
        const gap = next-near, light = -dy-dx*.6;
        const l = gap < .033 ? 33 : rock[2]+light*(gap < .115 ? 67 : 23)
          + (dy > dx*rock[4] ? -10 : 6) + (random()-.5)*30;
        image.data[i] = l+rock[3];
        image.data[i+1] = l;
        image.data[i+2] = l-rock[3]*.8;
        image.data[i+3] = 255;
      }
    }
    c.putImageData(image, 0, 0);
  }

  function surface(T, key, phone) {
    if (!surfaces.has(T)) surfaces.set(T, {});
    const cache = surfaces.get(T), id = key + (phone ? 'S' : 'L');
    if (cache[id]) return cache[id];
    let seed = 15611;
    const rand = () => ((seed = Math.imul(1664525, seed)+1013904223 >>> 0)/4294967296);
    const size = phone ? 256 : 512;
    const c = key === 'stud' ? canvas(128,128) : key === 'tie' ? canvas(size,64) : canvas(size,size);
    if (key === 'stone') {
      crushedStone(c, rand);
    } else if (key === 'tile') {
      const step = size/8;
      paint(c, '#77797a', 0,0,size,size);
      for (let i = 0; i < size; i += step) for (let j = 0; j < size; j += step) {
        const g = Math.round(188+rand()*17);
        paint(c, 'rgb('+(g+3)+','+g+','+(g-6)+')', i+1,j+1,step-1,step-1);
        paint(c, '#ece8dc', i+1,j+1,step-2,1);
        paint(c, '#a4a39c', i+1,j+step-1,step-1,1);
      }
      for (let i = 0; i < size*6; i++) {
        paint(c, i%2 ? '#736e632b' : '#fffbee66', rand()*size,rand()*size,1.5,1);
      }
      grain(c,rand,20);
    } else if (key === 'stud') {
      paint(c, '#ad6d0a', 0,0,128,128);
      paint(c, '#ffcb16', 1,1,125,125);
      paint(c, '#ffe55d', 1,1,125,2);
      for (let x = 14; x < 126; x += 25) for (let y = 14; y < 126; y += 25) {
        dot(c,'#c47907',x+1,y+2,8);
        dot(c,'#ffef84',x-1,y-1,7.6);
        dot(c,'#e99b00',x,y,7);
        dot(c,'#ffda29',x-.6,y-.8,5.9);
        dot(c,'#fff4af',x-2,y-3,1.8);
      }
      grain(c,rand,9);
    } else if (key === 'edge') {
      // Upper quarter is the non-slip nosing viewed from above. The rest
      // wraps down the fascia, drip recess and precast concrete wall.
      c.scale(size/512,size/512);
      paint(c,'#adafaa',0,0,512,512);
      for (let i = 0; i < 100; i++) {
        paint(c,'#3e393510',rand()*512,184,rand()*9,rand()*310);
      }
      paint(c,'#c2c1b8',0,0,512,128);
      paint(c,'#6f706d',0,2,512,5);
      for (let y = 13; y < 57; y += 8) {
        paint(c,'#88877e',0,y,512,3);
        paint(c,'#e1dfd2',0,y+3,512,2);
      }
      paint(c,'#777875',0,62,512,50);
      paint(c,'#fffef4',0,65,512,44);
      paint(c,'#5a5a54',0,123,512,5);
      paint(c,'#c6c7c3',0,128,512,55);
      paint(c,'#797975',0,176,512,10);
      paint(c,'#4d4b48',0,186,512,22);
      paint(c,'#77746e',0,208,512,10);
      for (let x = 0; x < 512; x += 256) {
        paint(c,'#555656',x,0,4,186);
        paint(c,'#ece8db',x+4,0,2,182);
        for (const y of [260,427]) {
          dot(c,'#ccc9c2',x+128,y+1,6);
          dot(c,'#716e6a',x+128,y,5);
        }
      }
      paint(c,'#646465',0,208,4,304);
      for (let y = 0; y < 90; y++) paint(c,'rgba(40,37,35,'+y/190+')',0,422+y,512,1);
      grain(c,rand,26);
    } else if (key === 'tie') {
      c.scale(size/512,1);
      paint(c,'#aaa59a',0,0,512,64);
      paint(c,'#d1caba',0,0,512,5);
      paint(c,'#716d65',0,58,512,6);
      for (const x of [96,416]) {
        paint(c,'#4b423a',x-37,5,74,54);
        paint(c,'#685b50',x-35,7,70,48);
        for (const s of [-1,1]) {
          const a = x+25*s;
          paint(c,'#3d3431',a-8,12,16,40);
          paint(c,'#a07856',a-6,14,12,35);
          dot(c,'#453b34',a,32,7);
          dot(c,'#c0b2a0',a-1,31,5);
        }
      }
      grain(c,rand,32);
    }
    return cache[id] = texture(T,c,true);
  }

  // Flat-shaded indexed quads, one buffer per finish per floor. A fresh
  // four vertices per face keeps the narrow steel facets crisp.
  class Batch {
    constructor() {
      this.p = []; this.uv = []; this.rgb = []; this.index = [];
    }
    vertex(a, u, v, col) {
      this.p.push(a[0],a[1],a[2]);
      this.uv.push(u,v);
      this.rgb.push(col>>16 & 255,col>>8 & 255,col & 255);
    }
    quad(a,b,c,d,col=white,u=0,v=0,U=1,V=1) {
      const i = this.p.length/3;
      this.vertex(a,u,v,col); this.vertex(b,U,v,col);
      this.vertex(c,U,V,col); this.vertex(d,u,V,col);
      this.index.push(i,i+1,i+2,i,i+2,i+3);
    }
    geometry(T) {
      const g = new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
      g.setAttribute('color',new T.Uint8BufferAttribute(this.rgb,3,true));
      g.setIndex(this.index);
      g.computeVertexNormals();
      return g;
    }
  }

  function direction(a,b) {
    const l = dist(a,b) || 1;
    return {x:(b.x-a.x)/l,z:(b.z-a.z)/l};
  }
  function joint(a,b) {
    // Both adjoining sections use this exact cross section, even on a bend.
    const k = 1/Math.max(.5,1+a.x*b.x+a.z*b.z);
    return {x:-(a.z+b.z)*k,z:(a.x+b.x)*k};
  }
  function offset(a,n,d,y) {
    return [a.x+n.x*d,y,a.z+n.z*d];
  }

  // Profile points are [lateral distance, height, colour of the next face].
  const steel = [
    [-.079,0,0x906950],[-.014,.042,0x78513c],[-.014,.115,0x493a33],
    [-.037,.132,0x967662],[-.037,.16,0xb4bdc4],[-.026,.172,0xfaffff],
    [.026,.172,0xb4bdc4],[.037,.16,0x8c6a56],[.037,.132,0x493a33],
    [.014,.115,0x78513c],[.014,.042,0x906950],[.079,0,0x48362b]
  ];
  const simpleSteel = [
    [-.076,0,0x986f52],[-.016,.04,0x78513c],[-.04,.135,0xafbdca],
    [-.04,.17,0xf4fbff],[.04,.17,0xafbdca],[.04,.135,0x78513c],
    [.016,.04,0x986f52],[.076,0,0x49382f]
  ];
  function railEnd(batch,section,reverse) {
    // Pair left/right profile vertices at each height, up to the crown.
    const last = section.length-1;
    for (let j = 0; j+1 < last-j; j++) {
      const k = last-j;
      const face = [section[j],section[j+1],section[k-1],section[k]];
      if (reverse) face.reverse();
      batch.quad(...face,0x77594b);
    }
  }
  function track(f, pts, ph, phone) {
    if (pts.length < 2) return;
    const path = [pts[0]];
    // Remove centimetre rounding noise on long resampled straights.
    for (let i = 1; i < pts.length-1; i++) {
      const a = path[path.length-1], b = pts[i], c = pts[i+1], t = direction(a,c);
      if (dist(a,c) < 22 && Math.abs((b.x-a.x)*t.z-(b.z-a.z)*t.x) < .009 &&
          (c.x-b.x)*t.x+(c.z-b.z)*t.z > 0 && (b.x-a.x)*t.x+(b.z-a.z)*t.z > 0) continue;
      path.push(b);
    }
    path.push(pts[pts.length-1]);
    const y = f.y-ph-.31, railY = y+.31;
    const bed = [[-1.69,0],[-1.29,.19],[1.29,.19],[1.69,0]];
    const profile = phone ? simpleSteel : steel;
    const dirs = [], normals = [];
    let length = 0;
    for (let i = 1; i < path.length; i++) {
      dirs.push(direction(path[i-1],path[i]));
      length += dist(path[i-1],path[i]);
    }
    for (let i = 0; i < path.length; i++) {
      normals.push(joint(dirs[i-1] || dirs[0],dirs[i] || dirs[i-1]));
    }
    const count = Math.max(1,Math.round(length/(phone ? .83 : .64)));
    const step = length/count;
    let run = 0, tie = step/2;
    for (let i = 0; i < dirs.length; i++) {
      const a = path[i], b = path[i+1], l = dist(a,b), t = dirs[i];
      const A = normals[i], B = normals[i+1];
      for (let j = 0; j < 3; j++) {
        const [u,h] = bed[j], [v,k] = bed[j+1];
        f.stone.quad(offset(a,A,u,y+h),offset(a,A,v,y+k),offset(b,B,v,y+k),offset(b,B,u,y+h),
          j===1 ? white : 0xc8c4bf,u/1.75,run/1.75,v/1.75,(run+l)/1.75);
      }
      for (const gauge of [-.72,.72]) {
        const section = (p,n) => profile.map(([d,h]) => offset(p,n,gauge+d,railY+h));
        const start = section(a,A), end = section(b,B);
        if (!i) railEnd(f.metal,start,true);
        if (i === dirs.length-1) railEnd(f.metal,end,false);
        for (let j = 0; j < profile.length; j++) {
          const k = (j+1)%profile.length;
          f.metal.quad(start[j],start[k],end[k],end[j],profile[j][2]);
        }
      }
      // One pitch for the entire path, never a pair of sleepers at a vertex.
      for (; tie < run+l; tie += step) {
        f.ties.push(a.x+(tie-run)*t.x,railY-.06,a.z+(tie-run)*t.z,t.x,t.z);
      }
      run += l;
    }
    for (const i of [0,path.length-1]) {
      const p = path[i], n = normals[i];
      const q = bed.map(([d,h]) => offset(p,n,d,y+h));
      if (i === 0) q.reverse();
      f.stone.quad(...q,0xaaa7a0,0,0,1.9,.15);
    }
  }

  function sleepers(T, f, mat, faces) {
    const batch = new Batch(), a = .124, b = 1.152;
    const ring = (w,h,l) => [[-w,h,-l],[-w,h,l],[w,h,l],[w,h,-l]];
    // Keep the fastening plates and bevel highlights in the top texture.
    const top = ring(a-.008,.06,b), base = ring(a,-.06,b);
    batch.quad(...top);
    for (let j = 0; j < 4 && faces > 1; j++) {
      if (faces === 3 && j%2) continue; // omit only the short ends
      const k = (j+1)%4;
      batch.quad(top[k],top[j],base[j],base[k],0xaaa79e,0,0,.11,.2);
    }
    const mesh = new T.InstancedMesh(batch.geometry(T),mat,f.ties.length/5);
    const m = new T.Matrix4();
    for (let i = 0; i < f.ties.length; i += 5) {
      const t = f.ties, x = t[i+3], z = t[i+4];
      m.set(x,0,-z,t[i], 0,1,0,t[i+1], z,0,x,t[i+2], 0,0,0,1);
      mesh.setMatrixAt(i/5,m);
    }
    return mesh;
  }

  function ring(raw, hole) {
    const poly = [];
    if (!Array.isArray(raw)) return null;
    for (let i = 0; i+1 < raw.length; i += 2) {
      const p = {x:raw[i],z:raw[i+1]};
      if (!valid(p.x) || !valid(p.z)) return null;
      if (!poly.length || dist(p,poly[poly.length-1]) > .001) poly.push(p);
    }
    if (poly.length > 2 && dist(poly[0],poly[poly.length-1]) < .001) poly.pop();
    if (poly.length < 3) return null;
    let area = 0;
    for (let i = 0, j = poly.length-1; i < poly.length; j = i++) {
      area += poly[j].x*poly[i].z-poly[j].z*poly[i].x;
    }
    if (Math.abs(area) < .001) return null;
    if ((area < 0) !== hole) poly.reverse();
    return poly;
  }

  function polygon(s) {
    const outer = ring(s.p,false);
    if (!outer) return null;
    const rings = [outer];
    for (const h of list(s.h)) {
      const r = ring(h,true);
      if (r) rings.push(r);
    }
    const far = a => outer.reduce((b,p) => dist(a,p) > dist(a,b) ? p : b);
    const a = far(outer[0]), b = far(a);
    // Keep longitudinal lettering upright from the same side of parallel tracks.
    let dir = direction(a,b);
    // The diameter of a rectangle is a diagonal. Average undirected edge
    // angles instead so tile joints and stud rows run parallel to the lip.
    let cos = 0, sin = 0, perimeter = 0;
    for (let i = 0, j = outer.length-1; i < outer.length; j = i++) {
      const d = direction(outer[j],outer[i]), len = dist(outer[j],outer[i]);
      cos += len*(d.x*d.x-d.z*d.z);
      sin += len*2*d.x*d.z;
      perimeter += len;
    }
    if (Math.hypot(cos,sin) > perimeter*.4) {
      const angle = Math.atan2(sin,cos)/2;
      dir = {x:Math.cos(angle),z:Math.sin(angle)};
    }
    if (Math.abs(dir.x) > Math.abs(dir.z) ? dir.x < 0 : dir.z > 0) {
      dir.x *= -1; dir.z *= -1;
    }
    const along = p => p.x*dir.x+p.z*dir.z;
    const across = p => p.z*dir.x-p.x*dir.z;
    let lo = Infinity, hi = -Infinity;
    const loops = rings.map(r => r.map(p => {
      const u = along(p);
      lo = Math.min(lo,u); hi = Math.max(hi,u);
      return {u,v:across(p)};
    }));
    return {rings,loops,dir,along,across,lo,hi};
  }

  function deck(T, poly, batch, y, scale) {
    // Triangulate at the same precision as the GPU so nearly collinear
    // survey points cannot swap sides after triangulation.
    const contours = poly.rings.map(r => r.map(p =>
      new T.Vector2(Math.fround(p.x),Math.fround(p.z))));
    let faces;
    try {
      faces = T.ShapeUtils.triangulateShape(contours[0],contours.slice(1));
    } catch (_) { return; }
    const i = batch.p.length/3;
    for (const r of poly.rings) for (const p of r) {
      batch.vertex([p.x,y,p.z],poly.along(p)/scale,poly.across(p)/scale,white);
    }
    for (const [a,b,c] of faces) batch.index.push(i+c,i+b,i+a);
  }

  // distance from a point to the outline of another platform on the same floor
  function nearOther(q, others) {
    let d = Infinity;
    for (const r of others) for (let i = 0, j = r.length-1; i < r.length; j = i++) {
      const a = r[j], b = r[i], x = b.x-a.x, z = b.z-a.z, L = x*x+z*z || 1e-9;
      const t = clamp(((q.x-a.x)*x+(q.z-a.z)*z)/L,0,1);
      d = Math.min(d,Math.hypot(q.x-a.x-x*t,q.z-a.z-z*t));
    }
    return d;
  }
  function coping(f, p, ph, others=[]) {
    const n = p.length, dirs = p.map((a,i) => direction(a,p[(i+1)%n]));
    const normals = dirs.map((d,i) => joint(dirs[(i+n-1)%n],d));
    // the coping stands 3 cm proud of the tiles (y+.092) it overlaps: at 1.3 cm the two faces fought in the depth buffer from afar
    // (点検: 床どうしが2cm以内で重なる, 難波 111)
    const y = f.y, top = y+.122;
    let u = 0;
    for (let i = 0; i < n; i++) {
      const j = (i+1)%n, a = p[i], b = p[j], na = normals[i], nb = normals[j];
      const end = u+dist(a,b)/2;
      // an edge shared with the next platform (Namba: 0 and 1・2 share their north end) is one floor, not a lip
      if (others.length && nearOther({x:(a.x+b.x)/2,z:(a.z+b.z)/2},others) < .3 && nearOther(a,others) < .3 && nearOther(b,others) < .3) { u = end; continue; }
      // The edge texture carries the recessed drip line on a single fascia.
      const band = (d,h,v,e,k,w,col) => f.edge.quad(
        offset(a,na,d,h),offset(b,nb,d,h),offset(b,nb,e,k),offset(a,na,e,k),col,u,v,end,w);
      band(.405,top,.753,-.055,top,.997,white);
      band(-.055,top,.745,-.016,y-ph,.003,0xe0ded9);
      u = end;
    }
  }

  // Signed distance also works for concave platforms and stair openings.
  function clearance(poly, node) {
    let inside = false, d = Infinity;
    for (const r of poly.rings) {
      for (let i = 0, j = r.length-1; i < r.length; j = i++) {
        const a = r[j], b = r[i], x = b.x-a.x, z = b.z-a.z;
        const u = node.x-a.x, v = node.z-a.z;
        if ((a.z > node.z) !== (b.z > node.z) && u < x*v/z) inside = !inside;
        const t = clamp((u*x+v*z)/(x*x+z*z),0,1);
        d = Math.min(d,Math.hypot(u-x*t,v-z*t));
      }
    }
    return inside ? -d : d;
  }

  // Cut perpendicular to the overall axis. Pairing intersections by parity
  // excludes holes. Follow the nearest span on either side to get local yaw.
  function slice(poly,u,near) {
    const cuts = [];
    for (const loop of poly.loops) {
      for (let i = 0, j = loop.length-1; i < loop.length; j = i++) {
        const a = loop[j], b = loop[i];
        if ((a.u > u) !== (b.u > u)) cuts.push(a.v+(b.v-a.v)*(u-a.u)/(b.u-a.u));
      }
    }
    cuts.sort((a,b) => a-b);
    let best, max = -Infinity;
    for (let i = 1; i < cuts.length; i += 2) {
      const w = cuts[i]-cuts[i-1], v = (cuts[i]+cuts[i-1])/2;
      const score = w-(near == null ? 0 : 2*Math.abs(near-v));
      if (w > .45 && score > max) { best = {w,v}; max = score; }
    }
    return best;
  }

  // A centred rectangle is inside if its centre is inside and no contour
  // segment meets it. Include the margin in the separating-axis tests.
  function fits(poly,x,z,dx,dz,a,b) {
    for (const ring of poly.rings) {
      let p = ring[ring.length-1];
      let u = (p.x-x)*dx+(p.z-z)*dz, v = (p.z-z)*dx-(p.x-x)*dz;
      for (const q of ring) {
        const s = (q.x-x)*dx+(q.z-z)*dz, t = (q.z-z)*dx-(q.x-x)*dz;
        if (Math.min(u,s) <= a && Math.max(u,s) >= -a &&
            Math.min(v,t) <= b && Math.max(v,t) >= -b &&
            Math.abs(u*t-v*s) <= a*Math.abs(t-v)+b*Math.abs(s-u)) return false;
        u = s; v = t;
      }
    }
    return true;
  }

  // A board or a painted number never stands on a stair or escalator that lands on the platform.
  function onFlight(x,z,r) {
    for (const F of (typeof window !== 'undefined' && window.__F) || []) {
      if (!F.high || F.e.t === 'elev') continue;
      const ax = F.x, az = F.z, bx = F.high.x, bz = F.high.z, vx = bx-ax, vz = bz-az, l2 = vx*vx+vz*vz || 1;
      const t = Math.max(0,Math.min(1,((x-ax)*vx+(z-az)*vz)/l2)), d = Math.hypot(x-ax-vx*t,z-az-vz*t);
      if (d < r+F.w/2) return true;
    }
    return false;
  }

  function placement(poly,u,mark) {
    const c = slice(poly,u);
    if (!c) return null;
    const left = slice(poly,u-2,c.v), right = slice(poly,u+2,c.v);
    const slope = left && right ? clamp((right.v-left.v)/4,-.65,.65) : 0;
    const d = poly.dir, k = Math.hypot(1,slope);
    const x = u*d.x-c.v*d.z, z = u*d.z+c.v*d.x;
    const dx = (d.x-d.z*slope)/k, dz = (d.z+d.x*slope)/k;
    // Local X runs across the platform. Local +Z faces oncoming walkers.
    const point = (a,y,b) => [x-dz*a-dx*b,y,z+dx*a-dz*b];
    const margin = mark ? .44 : .81;
    let w = Math.min(mark ? 5.25 : 4.05,c.w/k-2*margin-(mark ? .2 : .14));
    for (let tries = 0; tries < 6 && w >= 1.15; tries++, w *= .85) {
      const h = mark ? w/2.55 : .30;
      // Include the frame and both base plates in the clearance test.
      if (fits(poly,x,z,dx,dz,h/2+margin,w/2+margin+(mark ? 0 : .06)) && !onFlight(x,z,mark ? h/2 : w/2)) {
        return {point,w,h};
      }
    }
    return null;
  }

  function labels(D,N) {
    const raw = list(D.pois).filter(p => p && p.k === 'plat');
    if (raw.length) return raw.filter(p => p.ok && !p.dup).map(p => ({
      node:N['s'+p.n], ref:list(p.ref), ja:list(p.ln)[0], en:list(p.ln)[1]
    }));
    // preview.html merges the OSM geometry but leaves the POIs in addOsm().
    // Only accepted, non-duplicate platform nodes get k='plat' and PLN names.
    const result = [];
    for (const key of Object.keys(N)) {
      const n = N[key];
      if (!/^s\d+$/.test(key) || !n || n.k !== 'plat' || !Array.isArray(n.nm)) continue;
      const parts = String(n.nm[0] || '').match(/^(?:(.*?)\s+)?(?:(\S+)番線)?ホーム$/);
      if (!parts) continue;
      const en = String(n.nm[1] || '').replace(/(?:^|\s)Platform(?:\s+\S+)?$/,'');
      result.push({node:n,ref:parts[2] ? parts[2].split('・') : [],ja:parts[1],en});
    }
    return result;
  }

  const lineColours = {
    '山手線':'#8aca35', '京浜東北線':'#10b5ed', '中央線':'#ff7224',
    '中央・総武緩行線':'#f6cb19', '京葉線':'#df2455', '横須賀線':'#1675b9',
    '総武快速線':'#1874b8', '東海道線':'#f48628', '上野東京ライン':'#a883b7',
    '埼京線':'#00a78e', '南武線':'#ffd129', '横浜線':'#91c23e',
    '大阪環状線':'#e63e39', '東海道新幹線':'#1976c7', '山陽新幹線':'#1976c7',
    '東北新幹線':'#14a679', '丸ノ内線':'#f4343c', '銀座線':'#ff9c19',
    '半蔵門線':'#9980c9', '東西線':'#19afe2', '日比谷線':'#b5bec8',
    '千代田線':'#00b889', '副都心線':'#a56c46', '有楽町線':'#ceb365',
    '都営大江戸線':'#d13280', '都営浅草線':'#ef7882', '都営三田線':'#2786cd',
    '都営新宿線':'#98c54b', 'Osaka Metro御堂筋線':'#e52a3e'
  };
  function colours(ja) {
    const line = ja.replace(/JR|東京メトロ/g,'');
    if (lineColours[line]) return [lineColours[line]];
    return line.split('・').map(name => lineColours[name] || '#a9a9a9')
      .filter((color,i,a) => a.indexOf(color) === i);
  }

  function assign(D,N,floors) {
    const candidates = [];
    for (const label of labels(D,N)) {
      const n = label.node, floor = n && floors.get(n.f);
      if (!floor || !valid(n.x) || !valid(n.z)) continue;
      label.ref = label.ref.filter(v => typeof v === 'string' || Number.isFinite(v))
        .map(v => String(v).trim()).filter(v => v && !/^(tbd|undefined|null)$/i.test(v));
      label.ja = String(label.ja || '').trim();
      label.en = String(label.en || '').trim();
      if (label.en === label.ja) {
        label.en = ({'東海道新幹線':'Tokaido Shinkansen','東北新幹線':'Tohoku Shinkansen',
          '九州新幹線・山陽新幹線':'Kyushu & Sanyo Shinkansen',
          '近鉄京都線':'Kintetsu Kyoto Line','相鉄本線':'Sotetsu Main Line',
          'JR仙山線':'JR Senzan Line','東武スカイツリーライン・東京メトロ半蔵門線':
          'Tobu Skytree Line & Tokyo Metro Hanzomon Line'})[label.ja] || '';
      }
      if (!label.ref.length && !label.ja && !label.en) continue;
      const choices = [];
      for (const p of floor.platforms) {
        const distance = clearance(p,n);
        if (distance <= 6 && p.hi-p.lo > 2) choices.push({distance,p});
      }
      choices.sort((a,b) => a.distance-b.distance);
      if (choices.length) candidates.push({label,choices});
    }
    // At a terminus several outlines may share an end. Reserve unique
    // matches first, then seek a free alternative for competing labels.
    candidates.sort((a,b) => a.choices.length-b.choices.length ||
      a.choices[0].distance-b.choices[0].distance);
    const occupied = new Map();
    function reserve(item,seen) {
      for (const {p} of item.choices) {
        if (!occupied.has(p)) { occupied.set(p,item); return true; }
      }
      for (const {p} of item.choices) {
        if (seen.has(p)) continue;
        seen.add(p);
        if (reserve(occupied.get(p),seen)) { occupied.set(p,item); return true; }
      }
      return false;
    }
    for (const item of candidates) reserve(item,new Set());
    for (const [p,item] of occupied) p.label = item.label;
  }

  // Each 1024 × 512 cell holds both the illuminated board and its pavement
  // stencil. Gutters keep neighbouring text out of the first mip levels.
  function artwork(c,label) {
    const {ja,en,ref} = label, numbers = ref.join('・'), inks = colours(ja);
    const navy = '#102033', paper = '#fffef5';
    function text(str,x,y,size,width,color,weight) {
      if (!str) return;
      c.fillStyle = color;
      c.font = (weight || 700)+' '+size+'px Arial, "Yu Gothic", "Hiragino Kaku Gothic ProN", Meiryo, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(str,x,y,width);
    }
    function stripe(x,y,w,h) {
      inks.forEach((col,i) => paint(c,col,x,y+h*i/inks.length,w,h/inks.length+.3));
    }
    const hasLine = !!(ja || en);
    const sep = !numbers ? 0 : !hasLine ? 1024 : numbers.length > 3 ? 444 : ref.length > 1 ? 373 : 264;
    paint(c,paper,0,0,1024,256);
    if (numbers) {
      paint(c,navy,0,0,sep,256);
      text(numbers,sep/2,94,164,sep-34,paper,900);
      text('番線',sep/2,196,36,sep-26,paper);
    }
    if (hasLine) {
      const mid = (sep+1024)/2, max = 1024-sep-50;
      text(ja,mid,en ? 81 : 119,ja.length > 9 ? 73 : 90,max,navy,800);
      text(en,mid,ja ? 173 : 117,ja ? 47 : 72,max,'#23394d');
    }
    stripe(0,222,1024,30);

    if (!numbers) return;
    paint(c,navy,0,256,1024,256);
    paint(c,paper,12,264,1000,240);
    paint(c,navy,19,269,986,230);
    stripe(21,468,982,29);
    text(numbers,512,377,218,908,paper,900);
  }

  function atlas(T, entries, phone) {
    const scale = phone ? .5 : 1;
    const cols = entries.length > 1 ? 2 : 1;
    const rows = entries.length > 4 ? 4 : entries.length > 2 ? 2 : 1;
    const c = canvas(1024*cols*scale,512*rows*scale);
    c.scale(scale,scale);
    entries.forEach((p,i) => {
      const x = (i%cols)*1024, y = Math.floor(i/cols)*512;
      c.save();
      c.translate(x,y);
      artwork(c,p.label);
      c.restore();
      const rect = top => [(x+5)/(1024*cols),1-(y+top+251)/(512*rows),
        (x+1019)/(1024*cols),1-(y+top+5)/(512*rows)];
      p.face = rect(0); p.number = rect(256);
    });
    return texture(T,c,false);
  }

  function housing(batch,P,x,y,z,w,h,d,colour) {
    const a = x-w/2, b = x+w/2, l = y-h/2, u = y+h/2, f = z+d/2, r = z-d/2;
    const A = P(a,l,f), B = P(b,l,f), C = P(b,u,f), D = P(a,u,f);
    const E = P(a,l,r), F = P(b,l,r), G = P(b,u,r), H = P(a,u,r);
    batch.quad(A,B,C,D,colour); batch.quad(F,E,H,G,colour);
    batch.quad(E,A,D,H,colour); batch.quad(B,F,G,C,colour);
    batch.quad(D,C,G,H,colour); batch.quad(E,F,B,A,colour);
  }

  // A post never stands on the yellow tactile strip: on a narrow platform it
  // moves in under the board, step by step, until its foot is clear.
  function legAt(f,P,s,reach) {
    const onStrip = a => (f.strips || []).some(p => [-.14,.14].some(i => [-.17,.17].some(j => {
      const q = P(s*a+i,0,j); let hit = false;
      for (const g of p.rings) for (let k = 0, m = g.length-1; k < g.length; m = k++) {
        if (g[k].z > q[2] !== g[m].z > q[2] &&
          q[0] < (g[m].x-g[k].x)*(q[2]-g[k].z)/(g[m].z-g[k].z)+g[k].x) hit = !hit;
      }
      return hit;
    })));
    for (let a = reach; a >= .28; a -= .06) if (!onStrip(a)) return a;
    return reach;
  }

  function signs(f,poly,art,phone) {
    const span = poly.hi-poly.lo;
    const count = Math.max(1,Math.round(span/40)), step = span/count;
    let facing = -1;   /* reads upright from the east, the side the map opens on */
    for (let i = 0; i < count; i++) {
      const u = poly.lo+step*(i+.5);
      let board;
      for (const delta of [0,2,-2,5,-5]) {
        if (Math.abs(delta) < step*.44) board = placement(poly,u+delta,false);
        if (board) break;
      }
      if (board) {
        const {point:P} = board, w = Math.min(board.w,3.6), h = w/4;
        const y = f.y+Math.min(2.98,3.14-h/2);   /* the top stays under a 3.3 m ceiling, so the ceiling never cuts the letters */
        housing(f.metal,P,0,y,0,w+.10,h+.10,.19,0x29313b);
        for (const s of [-1,1]) {
          // Reverse the local horizontal axis for the rear face, never mirror text.
          const b = s*.099;
          art.quad(P(-s*w/2,y-h/2,b),P(s*w/2,y-h/2,b),
            P(s*w/2,y+h/2,b),P(-s*w/2,y+h/2,b),white,...poly.face);
          const x = s*legAt(f,P,s,w/2-.13), ground = f.y+.092, bottom = y-h/2-.05;
          housing(f.metal,P,x,(ground+bottom)/2,0,.085,bottom-ground,.085,0x939ca3);
          if (!phone) {
            housing(f.metal,P,x,ground+.023,0,.22,.046,.28,0x4f5962);
            housing(f.metal,P,x,bottom-.06,0,.135,.12,.14,0x606e7c);
          }
        }
        if (!phone) housing(f.metal,P,0,y+h/2+.035,0,w+.105,.025,.205,0xa9b3bd);
      }
      if (!poly.label.ref.length) continue;
      // Keep the ground legend clear of the board when looking straight down.
      const off = Math.min(10,step*.25);
      for (const delta of [off,-off,0]) {
        const mark = placement(poly,u+delta,true);
        if (!mark) continue;
        const {point:P,w,h} = mark, a = facing*w/2, b = facing*h/2, level = f.y+.115;
        art.quad(P(-a,level,b),P(a,level,b),P(a,level,-b),P(-a,level,-b),white,...poly.number);
        break;   /* every number reads the same way up, from the side the map opens on */
      }
    }
  }

  function build(ctx) {
    const {THREE:T,Y,phone=false} = ctx, D = ctx.D || {}, N = ctx.N || {};
    const ph = valid(ctx.PH) && ctx.PH > 0 ? ctx.PH : 1;
    const light = !!(ctx.TH && ctx.TH.light);
    const floors = new Map(), result = [];
    function floor(id) {
      if (!valid(id)) return null;
      if (floors.has(id)) return floors.get(id);
      const y = Y(id);
      if (!valid(y)) return null;
      const f = {id,y,platforms:[],ties:[],metal:new Batch(),stone:new Batch(),
        tile:new Batch(),edge:new Batch(),stud:new Batch()};
      floors.set(id,f);
      return f;
    }
    for (const r of list(D.rails)) {
      if (!Array.isArray(r) || r.length < 5) continue;
      const f = floor(r[0]);
      if (!f) continue;
      let path = [];
      for (let i = 1; i+1 < r.length; i += 2) {
        const p = {x:r[i],z:r[i+1]};
        const last = path[path.length-1];
        if (!valid(p.x) || !valid(p.z) || (last && dist(last,p) > 5000)) {
          track(f,path,ph,phone);
          path = [];
          continue;
        }
        if (!last || dist(last,p) > .01) path.push(p);
      }
      track(f,path,ph,phone);
    }
    const plats = list(D.spaces).filter(s => s && s.c === 'plat').map(s => ({s,f:floor(s.o),p:polygon(s)})).filter(o => o.f && o.p);
    for (const {f,p} of plats) {
      f.platforms.push(p);
      deck(T,p,f.tile,f.y+.092,3.6);
      const others = plats.filter(o => o.f === f && o.p !== p).map(o => o.p.rings[0]);
      for (const r of p.rings) coping(f,r,ph,others);
    }
    for (const s of list(D.tact)) {
      if (!s) continue;
      const f = floor(s.o), p = polygon(s);
      if (!p || !f) continue;
      deck(T,p,f.stud,f.y+.128,.30);
      (f.strips = f.strips || []).push(p);
    }
    assign(D,N,floors);

    // Budget across floors. Choose one shared sleeper silhouette per station
    // after counting the actual bends, deck triangles and sign assemblies.
    let remaining = phone ? 250000 : 500000, ties = 0;
    for (const f of floors.values()) {
      ties += f.ties.length/5;
      for (const batch of [f.stone,f.metal,f.tile,f.edge,f.stud]) remaining -= batch.index.length/3;
      for (const p of f.platforms) {
        if (p.label) remaining -= Math.max(1,Math.round((p.hi-p.lo)/40))*(phone ? 42 : 102);
      }
    }
    const faces = remaining >= ties*10 ? 5 : remaining >= ties*6 ? 3 : 1;
    for (const f of floors.values()) {
      const group = new T.Group();
      group.userData = {f:f.id};
      const material = (map,color,extra) => new T.MeshLambertMaterial({
        map,color,vertexColors:true,transparent:true,opacity:1,depthWrite:true,...extra
      });
      function add(mesh,name,order) {
        mesh.name = name;
        mesh.userData = {o:1};
        mesh.renderOrder = order;
        group.add(mesh);
      }
      function finish(batch,name,tint,order,extra) {
        if (!batch.index.length) return;
        const map = name === 'metal' ? null : surface(T,name,phone);
        add(new T.Mesh(batch.geometry(T),material(map,tint,extra)),name,order);
      }
      const labelled = f.platforms.filter(p => p.label);
      for (let i = 0; i < labelled.length; i += 8) {
        const page = labelled.slice(i,i+8), batch = new Batch();
        const map = atlas(T,page,phone);
        for (const p of page) signs(f,p,batch,phone);
        if (batch.index.length) {
          const mat = material(map,0x828282,{emissive:0x777777,emissiveMap:map,
            polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3});
          add(new T.Mesh(batch.geometry(T),mat),'platform signs',3);
        }
      }
      finish(f.stone,'stone',light ? 0xddd8cf : 0xaaa7a4,0);
      if (f.ties.length) {
        const mat = material(surface(T,'tie',phone),light ? 0xdedbd4 : 0xb9b5af);
        add(sleepers(T,f,mat,faces),'sleepers',0);
      }
      finish(f.metal,'metal',light ? 0xededed : 0xd8dce1,1);
      const overlay = units => ({polygonOffset:true,polygonOffsetFactor:-.5,polygonOffsetUnits:units});
      finish(f.tile,'tile',light ? 0xe5e4e2 : 0x9da2aa,1,overlay(-1));
      finish(f.edge,'edge',light ? 0xe7e6e3 : 0xc5cad0,2,overlay(-2));
      finish(f.stud,'stud',light ? 0xffedda : 0xffdfaa,3,overlay(-4));
      if (group.children.length) result.push(group);
    }
    return result;
  }

  window.EKI_PLATFORM = {build};
})();
