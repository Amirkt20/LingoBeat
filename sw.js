// Static public code only. Never cache requests for accounts, notes, models or learner uploads.
const BUILD='2.2.0-1'
const KEY='lingobeat-shell-'+BUILD
const ASSETS='index.html mark.svg styles.css icons.js english.js stories.js learning.js intelligence.js audio.js notebook-pdf.js app.js practice.js studio.js personal.js library.js play.js tutor-engine.js conversation.js character.js tutor-voice.js tutor.js speaking.js acoustics.js live.js practice-room.js exam.js start.js london.webp studio.webp covers.webp frames.webp icon-180.png icon-192.png icon-512.png app.webmanifest'.split(' ')
const MOVIES=['scene-0.mp4','scene-1.mp4','scene-2.mp4']
const base=new URL('./',self.location.href)
const urlFor=name=>new URL(name,base).href
async function keep(cache,name){
  const res=await fetch(urlFor(name==='index.html'?'':name),{cache:'reload'})
  if(!res.ok||res.redirected||res.status!==200||
    (name==='index.html'?!((await res.clone().text()).includes('LingoBeat')&&(await res.clone().text()).includes('library.js')):res.headers.get('Content-Type')?.includes('text/html')))throw Error('Asset unavailable')
  await cache.put(urlFor(name),res)
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(KEY)
  await Promise.all(ASSETS.map(name=>keep(cache,name)))
  await Promise.allSettled(MOVIES.map(name=>keep(cache,name)))
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('lingobeat-shell-')&&name!==KEY)await caches.delete(name)
  await self.clients.claim()
})()))
async function localAsset(request,name){
  const cache=await caches.open(KEY)
  const hit=await cache.match(urlFor(name))
  if(!hit)return fetch(request)
  const range=request.headers.get('Range')
  if(!range||!MOVIES.includes(name))return hit
  const m=/^bytes=(\d+)-(\d*)$/i.exec(range)
  if(!m)return fetch(request)
  const data=await hit.blob(),start=Number(m[1]),end=Math.min(m[2]?Number(m[2]):data.size-1,data.size-1)
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+data.size}})
  return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Content-Range':`bytes ${start}-${end}/${data.size}`}})
}
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url)
  if(r.method!=='GET'||u.origin!==base.origin||!u.pathname.startsWith(base.pathname)||u.search)return
  const name=u.pathname.slice(base.pathname.length)||'index.html'
  if(!ASSETS.includes(name)&&!MOVIES.includes(name))return
  e.respondWith(localAsset(r,name).catch(()=>fetch(r)))
})
