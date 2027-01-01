// Studiepilot offline: sidan hämtas från nätet först (nya versioner direkt) och från cache när nätet saknas eller är långsamt.
// Filer med hash i namnet (3D-staden) ändras aldrig: cache först, och när en ny version sparas tas den gamla bort.
// Övriga filer visas från cache och uppdateras i bakgrunden till nästa gång.
// Ljud hämtas med Range-anrop på iPhone; de går direkt till nätet, annars kan uppspelningen gå sönder.
const C='sp-v1',HASH=/-[0-9a-f]{10}(\.\w+)$/,stam=u=>new URL(u).pathname.replace(HASH,'$1');
// Typsnitten hämtas redan vid installationen, så att appen ser rätt ut utan nät även i vyer som inte öppnats.
const TYP=['archivo','barlow-400','barlow-500','barlow-600','caveat','inter','jetbrains-mono','roboto-mono','saira-condensed-600','saira-condensed-700','saira-condensed-800'].map(n=>n+'.woff2');
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(TYP)).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range')||/\.mp3$/.test(u.pathname))return;
  const fast=HASH.test(u.pathname),spara=async res=>{const c=await caches.open(C);await c.put(r,res);
    if(fast)for(const k of await c.keys())if(k.url!==r.url&&HASH.test(new URL(k.url).pathname)&&stam(k.url)===stam(r.url))await c.delete(k)};
  const net=()=>fetch(r).then(res=>{if(res.status===200)e.waitUntil(spara(res.clone()).catch(()=>{}));return res}); // full lagring får inte stoppa sidan
  // Långsamt nät: efter 2,5 s visas den sparade sidan. Den nya sparas ändå och visas nästa gång.
  if(r.mode==='navigate'){const spar=()=>caches.match(r).then(x=>x||caches.match('./')),n=net();n.catch(()=>{});e.waitUntil(n.catch(()=>{}));
    return e.respondWith(Promise.race([n,new Promise(ok=>setTimeout(()=>spar().then(x=>x?ok(x):0),2500))]).catch(()=>spar().then(x=>x||Response.error())))}
  e.respondWith(caches.match(r).then(x=>{if(!x)return net();if(!fast)e.waitUntil(net().catch(()=>{}));return x}))});
