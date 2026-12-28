'use strict';
const PREFIX='mesples-formation-pilote-';
const CACHE=PREFIX+'v3';
const ASSETS=['./','./index.html','./audit.html','./suivi.html','./compte-rendu.html','./app.css','./app.js','./jspdf.umd.min.js','./pdf.js','./manifest.webmanifest','./logo.jpg','./icon-180.png','./icon-192.png','./icon-512.png'];
const PATHS=new Set(ASSETS.map(path=>new URL(path,self.registration.scope).pathname));
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(ASSETS.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));await self.skipWaiting();})());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{await Promise.all((await caches.keys()).filter(name=>name.startsWith(PREFIX)&&name!==CACHE).map(name=>caches.delete(name)));await self.clients.claim();})());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin||!PATHS.has(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    // Version cohérente des outils, renouvelée avec le service worker.
    const cached=await cache.match(url.origin+url.pathname);
    if(cached)return cached;
    return fetch(event.request);
  })());
});
