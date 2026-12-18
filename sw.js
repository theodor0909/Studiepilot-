// Studiepilot offline: sidan hämtas från nätet först (nya versioner direkt) och från cache när nätet saknas.
// Ljud hämtas med Range-anrop på iPhone; de går direkt till nätet, annars kan uppspelningen gå sönder.
const C='sp-v1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range')||/\.mp3$/.test(u.pathname))return;
  const net=()=>fetch(r).then(res=>{if(res.status===200){const c=res.clone();caches.open(C).then(x=>x.put(r,c))}return res});
  e.respondWith(r.mode==='navigate'?net().catch(()=>caches.match(r).then(x=>x||caches.match('./'))):caches.match(r).then(x=>x||net()))});
