// CORE は版ごとに入れかえる。動画と声(MEDIA)は大きいので、版が変わっても残す(中身を変えた時は、ファイル名を変える)
const CORE="english-learning-v1.7.3",MEDIA="mio-media-1",FILES=["./","index.html","data.js?v=173","app.js?v=173","face.json?v=173","seam.json?v=173","manifest.webmanifest","icon-mio2-192.png","install-qr.svg?v=110"];
self.addEventListener("install",e=>e.waitUntil((async()=>{
  const c=await caches.open(CORE);await c.addAll(FILES.map(u=>new Request(u,{cache:"reload"})));
  // 前の作り(0.x)と、動かなかった 1.3.1 からの切りかえだけは、聞かずに入れかえる
  if((await caches.keys()).some(k=>k.startsWith("english-learning-v0.")||k==="english-learning-v1.3.1"))await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if((k.startsWith("english-learning-")&&k!==CORE)||(k.startsWith("mio-media-")&&k!==MEDIA))await caches.delete(k);
  // 1.5.0 までの大きい動画(c/)は消して、スマホの空きをもどす。今は縮めた動画(m/)を使う
  const m=await caches.open(MEDIA);for(const r of await m.keys())if(/\/c\/[a-z0-9]+\.mp4$/.test(new URL(r.url).pathname))await m.delete(r);
  await self.clients.claim();
})()));
self.addEventListener("message",e=>{if(e.data&&e.data.type==="SKIP_WAITING")self.skipWaiting()});
// 音声の再生は「一部だけください」と頼んでくるので、保存した物から切り出して返す
const part=async(res,range)=>{const m=/bytes=(\d+)-(\d*)/.exec(range||"");if(!m)return res;const b=await res.blob(),a=+m[1],z=m[2]?Math.min(+m[2],b.size-1):b.size-1;
  if(a>=b.size)return new Response(null,{status:416,headers:{"Content-Range":`bytes */${b.size}`}});
  return new Response(b.slice(a,z+1),{status:206,headers:{"Content-Type":res.headers.get("Content-Type")||"audio/mpeg","Content-Length":String(z-a+1),"Content-Range":`bytes ${a}-${z}/${b.size}`,"Accept-Ranges":"bytes"}})};
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
  if(/\/(m|v)\/[a-z0-9_]+\.mp[34]$/.test(u.pathname)){e.respondWith((async()=>{
    const c=await caches.open(MEDIA),key=u.origin+u.pathname;let r=await c.match(key);
    if(!r){r=await fetch(key);if(r.status!==200)return r;e.waitUntil(c.put(key,r.clone()).catch(()=>{}))}
    return part(r,e.request.headers.get("range"))})());return}
  e.respondWith((async()=>{const c=await caches.open(CORE),h=await c.match(e.request);if(h)return h;
    try{return await fetch(e.request)}catch(x){if(e.request.mode==="navigate")return(await c.match("index.html"))||Response.error();throw x}})())});
