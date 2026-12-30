// Server only. Use one task contract for the Node service and the private web app.
import Intelligence from './intelligence.js'
import english from './english.js'

const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const exact=(x,keys)=>record(x)&&Object.keys(x).every(k=>keys.includes(k))
const str=(s,max)=>typeof s==='string'&&s.length<=max
export function validTask(kind,d) {
  if(!record(d)||JSON.stringify(d).length>14500)return false
  if(kind==='translate')return exact(d,['lines'])&&Array.isArray(d.lines)&&d.lines.length>0&&d.lines.length<=4&&d.lines.every(x=>str(x,350)&&x.trim())
  if(kind!=='chat'||!exact(d,['profile','level','topic','sentence','history']))return false
  const p=d.profile
  if(p!==undefined&&(!exact(p,['name','persona','style'])||!str(p.name,28)||!p.name.trim()||!str(p.persona,135)||!['warm','patient','direct','playful'].includes(p.style)))return false
  return str(d.level,2)&&Object.hasOwn(english.levels,d.level)&&english.scenarios.some(s=>s[0]===d.topic)&&
    str(d.sentence,700)&&!!d.sentence.trim()&&Array.isArray(d.history)&&d.history.length<=6&&
    d.history.every(t=>exact(t,['tutor','learner'])&&Object.keys(t).length===1&&(str(t.tutor,2000)||str(t.learner,700)))
}
export function providerFailure(err){
  if(err?.code==='balance')return {status:429,code:'balance',error:'اعتبار اوپن‌ای‌آی تموم شده. با مدل روی دستگاه ادامه بده یا بعد از شارژ دوباره امتحان کن.'}
  if(err?.code==='rate')return {status:429,code:'rate',error:'تعداد درخواست‌ها زیاده. کمی صبر کن و دوباره امتحان کن.'}
  if(err?.code==='access')return {status:503,code:'access',error:'دسترسی سرور به مدل تأیید نشد. فعلاً از مدل روی دستگاه استفاده کن.'}
  return {status:502,code:'upstream',error:'مدل جواب کاملی نداد. دوباره امتحان کن یا مدل روی دستگاه رو انتخاب کن.'}
}
export async function completeTask(kind,data,key,request=fetch,model='gpt-5.4-mini'){
  if(!key||!validTask(kind,data))throw Error('Invalid request')
  const {prompt,schema}=Intelligence.spec(kind)
  const r=await request('https://api.openai.com/v1/responses',{
    method:'POST',redirect:'error',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({model:model||'gpt-5.4-mini',store:false,instructions:prompt,input:JSON.stringify(data),
      max_output_tokens:1200,text:{format:{type:'json_schema',name:kind,schema,strict:true}}}),
    signal:AbortSignal.timeout(55000)
  })
  const result=await r.json().catch(()=>null)
  if(!r.ok){
    const code=['insufficient_quota','credit_balance_exhausted'].includes(result?.error?.code)?'balance':
      r.status===429?'rate':[401,403,404].includes(r.status)?'access':'upstream'
    throw Object.assign(Error('Provider unavailable'),{code})
  }
  if(result?.status&&result.status!=='completed')throw Error('Incomplete response')
  const output=result?.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')
  if(!output?.text)throw Error('No response')
  const parsed=Intelligence.validate(kind,data,JSON.parse(output.text))
  const fields=kind==='chat'?['reply','fa','correction','reason']:['lines']
  return Object.fromEntries(fields.map(k=>[k,parsed[k]]))
}
