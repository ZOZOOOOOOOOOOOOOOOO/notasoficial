const C='notas-v27';
const A=['./','js/janelas.js','index.html','css/style.css?v=27','js/config.js','js/supabase.js','js/music.js','js/island.js','js/app.js?v=24','css/bg.webp','css/bg.jpg','css/capa.webp','css/bg-blur.webp','js/imagens.js?v=26','favicon.svg','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{
  // cache:'reload' garante arquivos novos (não os guardados pelo cache HTTP do navegador)
  e.waitUntil(caches.open(C).then(c=>Promise.all(A.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()))
});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin||r.headers.has('range'))return;
  // páginas: rede primeiro (sempre a versão nova), cache só se estiver offline
  if(r.mode==='navigate'){
    e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put('index.html',cp));return res}).catch(()=>caches.match('index.html')));
    return;
  }
  // arquivos (js, css, imagens): responde do cache na hora e atualiza em segundo plano
  e.respondWith(caches.open(C).then(c=>c.match(r).then(m=>{
    const net=fetch(r).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res}).catch(()=>m);
    return m||net;
  })));
});
