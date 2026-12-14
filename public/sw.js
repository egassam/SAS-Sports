// SAS Sports service worker (user, November 9, 2026: "Begin the pwa").
// It makes the site installable and shows an offline page when the phone has
// no connection. It never caches scores: the page, /api/*, /live/* and every
// other request go to the network exactly as they do without it. Only the
// offline page and the app icons are kept on the device.
const CACHE='sas-sports-shell-v2';
// Cloudflare serves public/offline.html at /offline (/offline.html redirects,
// and a redirected answer cannot stand in for a page).
const OFFLINE='/offline';
const PRECACHE=[OFFLINE,'/icons/icon-192.png','/icons/icon-512.png','/icons/apple-touch-icon.png'];

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(PRECACHE)).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key!==CACHE)await caches.delete(key);
    if(self.registration.navigationPreload)await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin)return;
  if(request.mode==='navigate'){
    // Network first, always: the page is served no-store so scores stay current.
    event.respondWith((async()=>{
      try{return (await event.preloadResponse)||await fetch(request)}
      catch{return (await caches.match(OFFLINE))||Response.error()}
    })());
    return;
  }
  if(url.pathname.startsWith('/icons/')){
    event.respondWith(caches.match(request).then(hit=>hit||fetch(request)));
  }
  // Everything else (scores, feeds, images) is left to the network.
});

// Push alerts (user, November 8, 2026: "Let's do push alerts next"): a
// favorite's game starting and its final score, sent by the Worker
// (src/push-alerts.mjs). Tapping one opens that team's page.
self.addEventListener('push',event=>{
  let data={};
  try{data=event.data?event.data.json():{}}catch{data={body:event.data?.text()||''}}
  event.waitUntil(self.registration.showNotification(data.title||'No SAS Sports',{
    body:data.body||'',icon:'/icons/icon-192.png',tag:data.tag||undefined,renotify:Boolean(data.tag),data:{url:data.url||'/'}
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const target=new URL(event.notification.data?.url||'/',self.location.origin).href;
  event.waitUntil((async()=>{
    const open=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const client of open){if('navigate' in client&&'focus' in client){try{await client.focus();const moved=await client.navigate(target);if(moved)return moved}catch{}}}
    return self.clients.openWindow(target);
  })());
});
