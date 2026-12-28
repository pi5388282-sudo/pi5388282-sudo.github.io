const B64='macun-v1.4.apk.b64.txt';const CACHE='macun-apk-v1.4';
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('macun-apk-')&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})());});
function decode(text){
  const clean=text.replace(/\s/g,''),parts=[],CH=65536;
  for(let i=0;i<clean.length;i+=CH){
    const bin=atob(clean.slice(i,i+CH)),bytes=new Uint8Array(bin.length);
    for(let j=0;j<bin.length;j++)bytes[j]=bin.charCodeAt(j);
    parts.push(bytes);
  }
  return new Blob(parts,{type:'application/vnd.android.package-archive'});
}
async function notify(clientId,data){
  try{const c=clientId?await self.clients.get(clientId):null;
  if(c)c.postMessage(data);
  else{const all=await self.clients.matchAll();all.forEach(x=>x.postMessage(data));}}catch(e){}
}
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(!url.pathname.endsWith('/macun-school.apk'))return;
  e.respondWith((async()=>{
    try{
      const cache=await caches.open(CACHE);
      let text=null;
      const hit=await cache.match(B64);
      if(hit)text=await hit.text();
      if(!text){
        const res=await fetch(B64,{cache:'no-store'});
        if(!res.ok)throw new Error('http '+res.status);
        const total=+res.headers.get('content-length')||0;
        if(res.body&&res.body.getReader){
          const reader=res.body.getReader(),dec=new TextDecoder();let got=0;text='';
          for(;;){const r=await reader.read();if(r.done)break;
            got+=r.value.length;text+=dec.decode(r.value,{stream:true});
            if(total)notify(e.clientId,{type:'dl-progress',pct:Math.min(100,Math.round(got/total*100))});}
        }else text=await res.text();
        cache.put(B64,new Response(text,{headers:{'content-type':'text/plain'}}));
      }
      notify(e.clientId,{type:'dl-ready'});
      return new Response(decode(text),{headers:{
        'content-type':'application/vnd.android.package-archive',
        'content-disposition':'attachment; filename="macun-school.apk"'}});
    }catch(err){
      notify(e.clientId,{type:'dl-error'});
      return new Response('download failed, go back and tap backup download',{status:502,headers:{'content-type':'text/plain; charset=utf-8'}});
    }
  })());
});
