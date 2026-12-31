// Runtime adapter for the private app. Only use behind an authentication gateway
// that supplies trusted user identity. The gateway also restricts access to the owner.
import {completeTask,validTask,providerFailure} from './provider.mjs'
const quotaSQL=`INSERT INTO ai_usage(slot,bucket,used) VALUES(?1,?2,1)
  ON CONFLICT(slot) DO UPDATE SET bucket=excluded.bucket,
  used=CASE WHEN ai_usage.bucket=excluded.bucket THEN ai_usage.used+1 ELSE 1 END
  WHERE ai_usage.bucket<excluded.bucket OR (ai_usage.bucket=excluded.bucket AND ai_usage.used<?3)
  RETURNING used`
const textHeaders={'cache-control':'private, no-store','x-content-type-options':'nosniff'}
const json=(obj,status=200)=>Response.json(obj,{status,headers:textHeaders})
const problem=(error,status)=>json({error},status)
async function boundedJSON(request){
  const maxBytes=49152
  if(!request.body||Number(request.headers.get('content-length'))>maxBytes)throw Error('Size')
  const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true})
  let bytes=0,text=''
  for(;;){
    const {done,value}=await reader.read()
    if(done)break
    bytes+=value.byteLength
    if(bytes>maxBytes){await reader.cancel();throw Error('Size')}
    text+=decoder.decode(value,{stream:true})
  }
  return JSON.parse(text+decoder.decode())
}
export async function tutorEndpoint(request,env,provider=completeTask){
  const url=new URL(request.url),kind=url.pathname.slice(5)
  if(!['tutor','chat','translate','realtime','review'].includes(kind))return problem('Not found',404)
  if(!request.headers.get('oai-authenticated-user-id'))return json({code:'signin',error:'برای استفاده از مدل آنلاین وارد حساب خصوصی شو.'},401)
  const ready=!!(env.OPENAI_API_KEY&&env.DB)
  if(kind==='tutor'&&request.method==='GET')return json({service:'lingobeat',ai:ready})
  if(kind==='tutor'||request.method!=='POST')return problem('Method not allowed',405)
  if(request.headers.get('origin')!==url.origin||!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return problem('Bad origin or content type',403)
  if(!ready)return problem('مدل آنلاین تنظیم نشده. مدل روی دستگاه رو انتخاب کن.',503)
  let data
  try{data=await boundedJSON(request)}catch{return problem('Invalid data',400)}
  if(!validTask(kind,data))return problem('پیام طولانی یا نامعتبره. متن رو کوتاه‌تر کن.',400)
  const now=Date.now()
  // Aggregate counters only. No chat, audio, user IDs or notes in the database.
  try{
    const limits=[['minute',60000,40],['day',86400000,500]]
    if(kind==='realtime')limits.push(['live-minute',60000,3],['live-day',86400000,20])
    for(const [slot,ms,max] of limits){
      const row=await env.DB.prepare(quotaSQL).bind(slot,Math.floor(now/ms),max).first()
      if(!row)return problem('ظرفیت فعلی سرویس تکمیل شده. بعداً امتحان کن.',429)
    }
  }catch{return problem('مدل آنلاین موقتاً در دسترس نیست. مدل روی دستگاه رو انتخاب کن.',503)}
  try{return json(await provider(kind,data,env.OPENAI_API_KEY,fetch,env.OPENAI_MODEL))}
  catch(err){const {status,...info}=providerFailure(err);return json(info,status)}
}
