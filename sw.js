/* Service worker: keeps the app on the device so it opens without internet.
   Page, scripts and styles: network first (updates arrive at once), cache when offline or slow.
   Libraries, icons, fonts: cache first. Firebase traffic is never touched. */
// The cache name has its own prefix: both apps live on annkka3.github.io and share Cache Storage, so a generic
// 'shell-' prefix would let one app's cleanup delete the other's cache.
const VERSION = 'v8';
const PREFIX = 'pp-shell-';
const CACHE = PREFIX + VERSION;
const CORE = ['family-v1.js',
  'index.html', 'config.js', 'store.js', 'manifest.webmanifest', 'css/style.css',
  'js/vocab.js', 'js/verbs_data.js', 'js/art_files.js', 'js/audio-manifest.js', 'js/audio.js', 'js/core.js', 'js/game.js', 'js/ui.js',
  'js/practice.js', 'js/grammar.js', 'js/words.js', 'js/school.js', 'js/parent.js', 'js/comics_data.js', 'js/comics.js', 'js/main.js?v=6',
  'data/grammar.json', 'data/school.enc.json',
  'vendor/firebase-app.js', 'vendor/firebase-auth.js', 'vendor/firebase-firestore.js',
  'icons/power-play-192.png', 'icons/icon-512.png', 'icons/power-play-180.png', 'icons/icon-maskable-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(path=>new Request(path,{cache:"reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function validResponse(req,res){
 if(!res||!res.ok||res.headers.get('content-length')==='0')return false;
 const path=new URL(req.url).pathname;
 if(/\.(js|css|json|webmanifest)$/.test(path)&&/text\/html/i.test(res.headers.get('content-type')||''))return false;
 return true;
}
const put=(req,res)=>{if(validResponse(req,res)||res?.type==='opaque'){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{})}return res};
const fromCache=req=>caches.open(CACHE).then(c=>c.match(req,{ignoreSearch:true})).then(res=>validResponse(req,res)?res:null);
async function networkFirst(req){
 const path=new URL(req.url).pathname;
 // Pages' directory URL may return an empty document. Use the actual entry file.
 const source=req.mode==='navigate'&&path.endsWith('/')?new Request(new URL('index.html',self.registration.scope),{cache:'no-cache'}):req;
 try{const res=await fetch(source);if(validResponse(source,res))return put(source,res)}catch(e){}
 const hit=await fromCache(source);if(hit)return hit;
 if(req.mode==='navigate'){
  const c=await caches.open(CACHE),index=await c.match('index.html');
  if(index&&index.ok)return index;
 }
 return Response.error();
}
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const url=new URL(req.url),same=url.origin===self.location.origin;
 const font=url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com';
 if(!same&&!font)return;
 if(same&&!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;
 const shell=same&&(req.mode==='navigate'||(/\.(html|js|css|webmanifest|json)$/.test(url.pathname)&&!url.pathname.includes('/vendor/'))||url.pathname.endsWith('/'));
 if(shell){e.respondWith(networkFirst(req));return}
 e.respondWith(fromCache(req).then(hit=>hit||fetch(req).then(res=>put(req,res))));
});
