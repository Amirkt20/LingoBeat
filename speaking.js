// Shared speaking navigation, ephemeral audio capture and optional transcript review.
const speakingRoutes=['tutor','live','pronunciation','fluency','ielts']
function speakingTabs(){
  const titles=['Chat','Live','Pronunciation','Fluency','IELTS']
  return '<div class="speech-tabs" role="navigation" aria-label="Speaking practice">'+speakingRoutes.map((r,i)=>
    btn('go',titles[i],screenId===r?'selected':'',r,screenId===r?'aria-current="page"':'')).join('')+'</div>'
}
const clockText=s=>pad(Math.floor(Math.max(0,s)/60))+':'+pad(Math.floor(Math.max(0,s)%60))
const speechOnline=()=>hasAI&&(hostedAI||!!session)
const speechSelect=(id,label,pairs,value,disabled=false)=>`<label>${label}<select id="${id}" ${disabled?'disabled':''}>${pairs.map(([k,v])=>`<option value="${esc(k)}" ${String(k)===String(value)?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`
const speakingAccess=()=>isHosted()?cloudAccess():server?(hasAI?btn('account-speech','Sign in to use OpenAI','subtle'):fa('سرویس آنلاین روی این سرور تنظیم نشده.','hint')):
  '<a class="link" href="https://lingobeat-english.lankyrhino6.chatgpt.site/#live" target="_blank" rel="noopener noreferrer">Open private app for live voice ↗</a>'
actions['account-speech']=()=>accountDialog()
const microphone={
  async open(){
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)throw Error('میکروفون در این صفحه در دسترس نیست. نسخهٔ آنلاین رو در سافاری یا کروم باز کن.')
    try{return await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}})}
    catch{throw Error('میکروفون باز نشد. مجوز سایت و تنظیمات دستگاه رو بررسی کن و دوباره امتحان کن.')}
  },
  close(stream){stream?.getTracks().forEach(t=>{t.onended=null;t.stop()})},
  // The caller owns the stream. Each question gets its own independent container.
  capture(stream,onFailure){
    if(!window.MediaRecorder)throw Error('ضبط در این مرورگر پشتیبانی نمی‌شه.')
    const mime=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(t=>MediaRecorder.isTypeSupported?.(t))
    const rec=new MediaRecorder(stream,mime?{mimeType:mime}:{}),parts=[]
    let stopped=false,resolve,timeout
    const blob=new Promise(r=>resolve=r)
    rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
    rec.onstop=()=>{
      clearTimeout(timeout)
      resolve(new Blob(parts,{type:rec.mimeType||parts[0]?.type||mime}))
      if(!stopped)onFailure()
    }
    rec.onerror=()=>{resolve(null);if(!stopped)onFailure()}
    rec.start()
    return {stop(){
      if(!stopped){
        stopped=true
        timeout=setTimeout(()=>resolve(null),4000)
        if(rec.state!=='inactive')rec.stop()
      }
      return blob
    }}
  }
}
function speechProblem(e){
  return ({SHORT:'کمی بیشتر صحبت کن و بعد ضبط رو متوقف کن.',SILENCE:'صدایی پیدا نشد. فاصله از میکروفون و ورودی صدا رو بررسی کن.',LENGTH:'یک فایل کوتاه‌تر انتخاب کن.',DECODE:'فایل صدا باز نشد. دوباره ضبط کن یا فایل دیگه‌ای انتخاب کن.'})[e?.code]||
    (/[\u0600-\u06ff]/.test(e?.message)?e.message:'صدا پردازش نشد. فایل رو دوباره بررسی کن یا در سافاری و کروم به‌روز امتحان کن.')
}
function leaveSpeaking(){
  Live.stop('',false);Live.clear()
  Room.leave()
  Exam.leave()
  SpeechReview.clear()
}
window.addEventListener('pagehide',leaveSpeaking)
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return
  if(screenId==='live')Live.stop('تماس با رفتن به پس‌زمینه پایان یافت.')
  if(screenId==='ielts')Exam.suspend()
  if(['pronunciation','fluency'].includes(screenId))Room.suspend()
})
window.addEventListener('offline',()=>{if(screenId==='live')Live.stop('تماس به خاطر قطع اینترنت پایان یافت.')})

async function speechRequest(kind,data,controller,ms){
  const timer=setTimeout(()=>controller.abort(),ms)
  try{
    const response=await fetch('/api/'+kind,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:controller.signal,cache:'no-store',redirect:'error'})
    const value=await response.json()
    if(!response.ok){
      if(response.status===401&&isHosted())hostedAI=hasAI=false
      const err=Error(value.error||'ارتباط با سرویس برقرار نشد.')
      err.code=value.code
      throw err
    }
    return value
  }finally{clearTimeout(timer)}
}
const SpeechReview=(()=>{
  let job,report,error=''
  function clear(){job?.abort();job=report=null;error=''}
  function view(){
    if(!speechOnline())return speakingAccess()
    if(!report)return `<div class="stack">${btn('speech-review',icon('Sparkles',17)+(job?'Reviewing…':'Get AI feedback'),'subtle','',job?'disabled':'')}
      ${fa('فقط متن سؤال‌ها، جواب‌ها و زمان‌بندی موجود برای بازخورد به اوپن‌ای‌آی ارسال می‌شه. مصرف اعتبار داره.','hint')}${error?fa(error,'error'):''}</div>`
    return `<article class="stack"><h2>Coach review</h2>${['fluency','vocabulary','grammar','pronunciation'].map(key=>`<div><strong>${key[0].toUpperCase()+key.slice(1)}</strong>${fa(report[key])}</div>`).join('')}
      ${report.original?`<div class="correction"><span>Your words</span><p>${esc(report.original)}</p><span>Try saying</span><strong>${esc(report.improved)}</strong>${fa(report.explanation)}${btn('speech-example',icon('Volume2',17)+'Listen','link')}${btn('keep-feedback',icon('Bookmark',16)+'Save correction','link')}</div>`:''}
      <strong>Try this next</strong><p>${esc(report.drill)}</p>${btn('speech-drill','Practice this question '+icon('ArrowRight',17),'subtle')}</article>`
  }
  actions['keep-feedback']=()=>editNote({en:report.improved,memo:report.explanation},'Speaking')
  actions['speech-example']=()=>AudioLab.speak(report.improved,'en-US',.9)
  actions['speech-drill']=()=>showDialog('Start a new exercise?',fa('با خروج از این بخش صدا و متن تمرین قبلی پاک می‌شه. قبل از ادامه نکته‌های مهم رو ذخیره کن.')+btn('start-drill','Start fluency practice','primary',report.drill))
  actions['start-drill']=q=>{go('fluency');Room.prompt(q)}
  actions['speech-review']=async()=>{
    if(!speechOnline()||job)return
    const payload=screenId==='ielts'?Exam.payload():Live.payload()
    if(!payload.turns.length)return toast('اول متن دست‌کم یک جواب رو کامل کن.')
    const active=job=new AbortController()
    error='';redraw()
    try{
      const data=await speechRequest('review',payload,active,60000)
      if(active===job)report=data
    }catch(e){if(active===job)error=e.code?e.message:'بازخورد دریافت نشد. اتصال رو بررسی کن و دوباره امتحان کن.'}
    finally{if(active===job){job=null;redraw()}}
  }
  return {clear,view}
})()
