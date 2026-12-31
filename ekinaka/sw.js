// Offline cache. The version changes whenever any file changes, so a new deploy replaces the old cache.
const V='ekinaka-d0c101890f-h101',FILES=["./", "index.html", "manifest.webmanifest", "lib/three.min.js", "lib/OrbitControls.js", "look/polygon-clipping.min.js", "look/eki-surface.js", "look/eki-platform.js", "look/eki-parts.js", "look/eki-town.js", "tokyo.json", "shinjuku.json", "shinyokohama.json", "osm_shinjuku.json", "osm_shinyokohama.json", "osm_tokyo.json", "st/town_tokyo.json", "st/town_nakano.json", "st/town_shinjuku.json", "st/town_akihabara.json", "st/town_namba.json", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===location.origin){
    // own files: use the network when there is one (to pick up updates), else the cache
    e.respondWith(fetch(r.mode==='navigate'?r.url:r,{cache:'no-cache'}).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))));
  }else if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    // web fonts: cache first
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put(r,c));return res})));
  }});
