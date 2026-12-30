import {createServer} from 'node:http'
import {promisify} from 'node:util'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {scrypt,randomBytes,randomUUID,createHash,timingSafeEqual} from 'node:crypto'
import {storage} from './storage.mjs'
import Learn from './learning.js'
import Intelligence from './intelligence.js'
import english from './english.js'

import {files,mime} from './assets.mjs'
const random=()=>randomBytes(32).toString('hex')
const digest=s=>createHash('sha256').update(s).digest('hex')
const derive=(pw,salt)=>promisify(scrypt)(pw,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})
const ttl=14*86400
const maxBody=2*1024*1024
const common={'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Cache-Control':'no-store','Permissions-Policy':'camera=(), microphone=(self), display-capture=(self)'}
function json(data,status=200,extra={}){return Response.json(data,{status,headers:{...common,...extra}})}
function error(message,status=400){return json({error:message},status)}
const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const str=(x,max)=>typeof x==='string'&&x.length<=max
function validTask(kind,data){
  if(kind==='translate')return Array.isArray(data.lines)&&data.lines.length>0&&data.lines.length<=4&&data.lines.every(x=>str(x,350)&&x.trim())
  return Object.hasOwn(english.levels,data.level)&&english.scenarios.some(s=>s[0]===data.topic)&&str(data.sentence,700)&&data.sentence.trim()&&
    Array.isArray(data.history)&&data.history.length<=6&&data.history.every(t=>record(t)&&(str(t.tutor,2000)||str(t.learner,700)))
}
export async function modelResult(kind,data,key,request=fetch) {
  const {prompt,schema}=Intelligence.spec(kind)
  const r=await request('https://api.openai.com/v1/responses',{
    method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-5.4-mini',store:false,instructions:prompt,input:JSON.stringify(data),
      max_output_tokens:1600,text:{format:{type:'json_schema',name:kind,schema,strict:true}}}),
    signal:AbortSignal.timeout(55000)
  })
  if(!r.ok)throw Error('Provider failed')
  const result=await r.json()
  const output=result.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')
  return Intelligence.validate(kind,data,JSON.parse(output.text))
}
export function application(db,{key=process.env.OPENAI_API_KEY,origin=process.env.APP_ORIGIN,provider=modelResult}={}){
  const ai=Boolean(key)
  const data=user=>({service:'lingobeat',ai,user:user?{username:user.username,version:user.version}:null,state:user?JSON.parse(user.state):null})
  return async function handle(request,ip='local'){
    const url=new URL(request.url),path=url.pathname
    if(!path.startsWith('/api/')){
      const file=path==='/'?'index.html':path.slice(1)
      if(!files.includes(file)||!['GET','HEAD'].includes(request.method))return error('Not found',404)
      const type=file.split('.').pop()
      if(type==='mp4'){
        const data=await readFile(new URL(file,import.meta.url))
        const headers={...common,'Content-Type':mime.mp4,'Accept-Ranges':'bytes','Content-Length':String(data.length)}
        const range=/^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range')||'')
        if(!range||request.method==='HEAD')return new Response(request.method==='HEAD'?null:data,{headers})
        const start=+range[1],end=Math.min(data.length-1,range[2]?+range[2]:data.length-1)
        if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+data.length}})
        return new Response(data.subarray(start,end+1),{status:206,headers:{...headers,'Content-Range':'bytes '+start+'-'+end+'/'+data.length,'Content-Length':String(end-start+1)}})
      }
      return new Response(request.method==='HEAD'?null:await readFile(new URL(file,import.meta.url)),{headers:{
        ...common,'Content-Type':mime[type],'Cache-Control':type==='webp'?'public, max-age=86400':'no-cache',
        'Content-Security-Policy':"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'wasm-unsafe-eval' https://esm.run https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; connect-src 'self' https: blob:; worker-src 'self' blob:; media-src 'self' blob:; img-src 'self' data: blob:"
      }})
    }
    const route=path.slice(5)
    if(request.method!==(route==='session'?'GET':route==='state'?'PUT':'POST'))return error('Method not allowed',405)
    const expected=origin||url.origin
    if(request.method!=='GET'&&(request.headers.get('origin')!==expected||!request.headers.get('content-type')?.startsWith('application/json')))return error('Invalid request origin or content type',403)
    const token=request.headers.get('cookie')?.match(/(?:^|;\s*)lb_session=([0-9a-f]{64})(?:;|$)/)?.[1]
    const secure=expected.startsWith('https://')?'; Secure':''
    const cookie=(v,age)=>({'Set-Cookie':`lb_session=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure}`})
    const user=token?await db.session(digest(token)):null
    if(route==='session')return json(data(user))
    let body
    try{const raw=await request.text();if(Buffer.byteLength(raw)>maxBody)return error('Too much data',413);body=JSON.parse(raw)}
    catch{return error('Invalid JSON')}
    if(!record(body))return error('Object expected')
    if(route==='logout'){
      if(token)await db.revoke(digest(token))
      return json(data(null),200,cookie('',0))
    }
    if(['login','register'].includes(route)){
      if(!(await db.limit('auth-'+digest(ip),20,60000)))return error('Please wait a minute and try again.',429)
      if(!str(body.username,30)||!/^[a-zA-Z0-9_]{3,30}$/.test(body.username)||!str(body.password,128)||body.password.length<10)return error('Use a valid username and a password of 10 or more characters.')
      let account
      const username=body.username.toLowerCase()
      if(route==='register'){
        const initial=body.state??{...Learn.fresh(),name:username.slice(0,24)}
        if(!Learn.validState(initial,english))return error('Invalid guest progress')
        const salt=random(),hash=await derive(body.password,salt)
        account=await db.create(randomUUID(),username,salt+'.'+hash.toString('hex'),initial)
        if(!account)return error('Username already in use',409)
      }else{
        account=await db.user(username)
        const [salt,expectedHash]=(account?.password||random()+'.'+'0'.repeat(128)).split('.')
        const check=await derive(body.password,salt)
        if(!timingSafeEqual(check,Buffer.from(expectedHash,'hex'))||!account)return error('Incorrect username or password',401)
      }
      if(token)await db.revoke(digest(token))
      const sid=random()
      await db.issue(account.id,digest(sid),Date.now()+ttl*1000)
      return json(data(account),200,cookie(sid,ttl))
    }
    if(!user)return error('Sign in to continue.',401)
    if(route==='state'){
      if(!Learn.validState(body.state,english)||!Number.isSafeInteger(body.version))return error('Invalid progress')
      const row=await db.write(user.id,body.version,body.state)
      return row?json(row):error('Changed on another device. Export unsaved notes before reloading.',409)
    }
    if(route==='chat'||route==='translate'){
      if(!ai)return error('Server AI is not configured.',503)
      if(!validTask(route,body)||JSON.stringify(body).length>14500)return error('Invalid task')
      if(!await db.limit(user.id,40,60000)||!await db.limit('all-ai',Number(process.env.AI_DAILY_LIMIT||500),86400000))return error('ظرفیت فعلی سرویس تکمیل شده. بعداً امتحان کن.',429)
      try{return json(await provider(route,body,key))}
      catch{return error('مدل پاسخی نداد. تنظیمات سرور رو بررسی کن یا مدل دستگاه رو انتخاب کن.',502)}
    }
    return error('Not found',404)
  }
}
async function start(){
  const port=Number(process.env.PORT||4173), host=process.env.HOST||'127.0.0.1'
  const origin=process.env.APP_ORIGIN
  if(host!=='127.0.0.1'&&!origin)throw Error('Set APP_ORIGIN for shared hosting.')
  const store=await storage(),handle=application(store)
  const server=createServer(async(req,res)=>{
    try{
      if(!origin&&!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host))return res.writeHead(403).end()
      let size=0;const chunks=[]
      for await(const chunk of req){
        size+=chunk.length
        if(size>maxBody)return res.writeHead(413).end()
        chunks.push(chunk)
      }
      const url=new URL(req.url,origin||'http://'+req.headers.host)
      if(url.origin!==(origin||'http://'+req.headers.host))return res.writeHead(403).end()
      const request=new Request(url,{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined})
      const response=await handle(request,req.socket.remoteAddress)
      res.writeHead(response.status,Object.fromEntries(response.headers))
      res.end(Buffer.from(await response.arrayBuffer()))
    }catch{res.writeHead(500).end('Request failed')}
  })
  server.requestTimeout=30000
  server.listen(port,host,()=>console.log('LingoBeat ready at '+(origin||'http://localhost:'+port)))
  const timer=setInterval(()=>store.clean().catch(()=>console.error('Cleanup failed')),3600000)
  timer.unref()
  const stop=()=>server.close(async()=>{clearInterval(timer);await store.close()})
  process.once('SIGINT',stop);process.once('SIGTERM',stop)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await start()
