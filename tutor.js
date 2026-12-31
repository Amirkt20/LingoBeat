// Tutor chat and audio are session-scoped. Only the character and study progress persist.
let tutorMode='device',preparing=false,preparedHere=false,startup='',setupError='',workId=0
let tutorJob=null
const tutorLabels={device:'On-device AI',guided:'Guided practice',local:'Qwen AI',server:'OpenAI'}
const coachReady=()=>tutorMode!=='device'||SpeakingModel.ready()
function newChat(scenario=0){
  const [,q,faText]=course.scenarios[scenario]
  const intro=scenario===0?"Hi, I'm "+Coach.current().name+'. ':''
  return {scenario,turns:[{reply:intro+q,fa:scenario===0?'سلام! '+faText:faText}],draft:'',busy:false,error:''}
}
let chat=newChat()
function endTutor(){
  VoiceSession.end()
  if(tutorJob){tutorJob.abort();tutorJob=null}
  if(chat.busy&&chat.turns.at(-1)?.user)chat.draft=chat.turns.pop().user
  chat.busy=false
}
function changeTopic(scenario){
  endTutor()
  chat=newChat(scenario)
  redraw()
}
function tutorModeButton(){
  return btn('tutor-modes',icon('Sparkles',17)+tutorLabels[tutorMode]+icon('ChevronDown',15),'subtle engine','',chat.busy||preparing?'disabled':'')
}
function tutorModes(){
  VoiceSession.end()
  const item=(key,ico,message)=>btn('pick-tutor',icon(ico)+`<span><strong>${tutorLabels[key]}</strong><small>${message}</small></span>`,'choice '+(tutorMode===key?'selected':''),key)
  showDialog('Conversation engine',`<div class="choices" data-cloud-choice>
    ${item('device','AudioLines','Free conversation with LFM2.5. Runs here, with up to 237 MB on first use. No API key.')}
    ${hasAI?item('server','Cloud','Send your tutor profile, selected topic, text and recent turns to the configured OpenAI service. Server usage may be billed.'):cloudAccess()}
    ${item('local','Laptop','Optional WebGPU model with a Persian translation of each response. Several hundred MB to 1 GB.')}
    ${item('guided','MessagesSquare','Preset questions and common grammar rules. No generative AI or download.')}
  </div><p class="hint" id="dialog-progress" role="status"></p>
  ${preparedHere||SpeakingModel.ready()?btn('forget-tutor','Remove downloaded conversation model','link'):''}`)
}
async function pickTutor(v){
  if(v==='server'&&(!hasAI||(!session&&!hostedAI)))return accountDialog()
  if(preparing||modelLoading||chat.busy||!Object.hasOwn(tutorLabels,v))return
  if(v==='local'){
    modelLoading=true
    try{await Intelligence.webModel(report,isPhone())}
    catch(e){return fail(Error(friendlyError(e)))}
    finally{modelLoading=false;report('')}
  }
  tutorMode=v;setupError='';chat.error='';chat.cloudProblem=false
  closeDialog();redraw()
}
function tutorProgress(label){
  startup=label
  const p=$('#setup-label')
  if(p)p.textContent=label
}
async function setupTutor(file=null){
  if(preparing||chat.busy)return false
  if(coachReady())return true
  const id=++workId
  preparing=true;setupError='';startup='Opening model…';redraw()
  try{
    await SpeakingModel.prepare(tutorProgress,file)
    if(workId!==id)return false
    preparedHere=await SpeakingModel.cached()
    return true
  }catch(e){
    if(workId===id)setupError=/[\u0600-\u06ff]/.test(e.message)?e.message:'موتور مکالمه اجرا نشد. تب‌های اضافی رو ببند و در سافاری یا کروم جدید دوباره باز کن.'
    return false
  }finally{
    if(id===workId){
      preparing=false;startup=''
      if(screenId==='tutor')redraw()
    }
  }
}
function setupBox(){
  if(coachReady())return ''
  return `<div class="coach-install">
    ${preparing?`<div class="setup-line"><span class="meter"></span><strong id="setup-label" role="status">${esc(startup)}</strong>${btn('cancel-tutor','Cancel','link')}</div>`:
    `${btn('setup-tutor',icon(preparedHere?'Play':'Download',18)+(preparedHere?'Load AI tutor':'Set up AI tutor'),'primary full')}
    ${fa(preparedHere?'مدل روی دستگاهت ذخیره شده.':'بار اول تا ۲۳۷ مگابایت دانلود می‌شه. کلید یا اشتراک جدا لازم نیست.','muted')}
    ${hasAI?btn('tutor-modes',icon('Cloud',16)+'Use OpenAI instead','link'):isHosted()&&!checkingCloud?btn('tutor-modes',icon('Cloud',16)+'Check OpenAI access','link'):''}
    ${setupError?fa(setupError,'error')+`<div class="row"><a href="${SpeakingModel.modelURL}" target="_blank" rel="noopener noreferrer">Download model</a>${btn('import-model','Open model file','link')}<input type="file" id="model-input" accept=".gguf" hidden></div>`:''}`}
  </div>`
}
function correctionCard(t,i){
  return `<section class="correction"><span>${icon('PencilLine',16)} Try saying</span>
      <strong>${esc(t.correction)}</strong>${fa(t.reason)}
      <div class="row">${btn('save-correction',icon('Bookmark',15)+'Save correction','link',i)}${round('play-coach','Volume2','Play correction',t.correction)}</div></section>`
}
function chatBubble(t,i){
  if(t.user)return `<div class="bubble user" dir="auto">${esc(t.user)}</div>`
  return `<div class="tutor-line"><div class="bubble bot">
    ${t.correction&&Coach.current().feedback==='now'?correctionCard(t,i):''}
    <p>${esc(t.reply)}</p>${t.fa?fa(t.fa):''}
    <div class="row">${round('play-coach','Volume2','Listen',t.reply)}${round('save-chat','Bookmark','Save to notebook',i)}
    ${t.fa?'':btn('explain-reply',icon('Languages',16)+'فارسی','link',i)}</div>
  </div></div>`
}
function voiceControls(){
  const {inCall,manual,phase}=VoiceSession.status()
  const busy=chat.busy||preparing
  const active=phase!=='idle'
  if(!coachReady())return setupBox()
  if(inCall)return (phase==='speaking'?btn('turn-mic',icon('Mic',18)+'Interrupt tutor','primary full'):'')+btn('voice-end',icon('MicOff',19)+'End voice chat','danger full')
  if(busy)return btn('voice-end',icon('X',17)+'Stop reply','subtle full')
  if(phase==='next')return btn('voice-end',icon('MicOff',19)+'End voice chat','danger full')
  if(active)return btn('turn-mic',icon(phase==='recording'||phase==='listening'?'Check':'X',19)+(['recording','listening'].includes(phase)?'Finish turn':'Stop'),'subtle full')
  return btn('voice-start',icon(manual?'Mic':'AudioLines',21)+(manual?'Record a message':'Start voice chat'),'primary full')
}
function displayVoice(){
  const el=$('#coach-stage')
  if(!el)return
  const {phase,live,problem}=VoiceSession.status()
  el.setAttribute('data-phase',phase)
  const hint=$('#coach-state')
  if(hint)hint.textContent=({idle:coachReady()?'Ready to talk':'Quick setup',next:'Your turn',thinking:'Thinking…',waiting:'Opening mic…',transcribing:'Transcribing…',recording:'Recording…',listening:'Listening…',speaking:'Speaking…'})[phase]
  const controls=$('#voice-cta')
  if(controls&& !preparing&&coachReady())controls.innerHTML=voiceControls()
  const mic=$('#turn-button')
  if(mic){
    mic.disabled=chat.busy||preparing
    const listening=phase==='listening'||phase==='recording'
    const label=listening?'Finish your turn':phase==='speaking'?'Interrupt tutor':'Speak one turn'
    mic.setAttribute('aria-label',label)
    mic.setAttribute('title',label)
    mic.setAttribute('aria-pressed',String(listening))
    mic.innerHTML=icon(listening?'Check':phase==='speaking'?'MicOff':'Mic',20)
  }
  const msg=$('#live-words')
  if(msg){
    msg.hidden=!(problem||live)
    msg.innerHTML=(problem?fa(problem,'error'):'')+(live?`<p dir="auto">${esc(live)}</p>`:'')+
      (problem?btn('voice-settings','Voice options','link'):'')
  }
}
function chatStatus(){
  return `<div class="voice-help">${btn('voice-settings',icon('SlidersHorizontal',16)+'Voice options','link')}<span>${(VoiceSession.status().manual?'Local transcription · 40 s per turn':'Your browser may process dictation online.')}</span></div>`
}
views.tutor=()=>{
  const c=Coach.current()
  const locked=chat.busy||preparing?'disabled':''
  const role=Coach.styles[c.style]+' · '+state.level
  const reviewCount=chat.turns.filter(t=>t.correction).length
  return heading('AI Tutor','Speak English at your own pace. Review corrections in Persian.',tutorModeButton())+speakingTabs()+
  `<div class="talk-layout">
  <section class="panel stage" id="coach-stage" data-phase="idle">
    <div class="coach-card">
      <div class="stage-face">${Coach.portrait(c)}</div>
      <div class="coach-info">
        <h2 dir="auto">${esc(c.name)}</h2>
        <p class="muted">${esc(role)}</p>
        <div class="voice-readout"><span class="soundwave" aria-hidden="true">${'<i></i>'.repeat(5)}</span><span id="coach-state" role="status">Ready to talk</span></div>
      </div>
      ${btn('create-coach',icon('SlidersHorizontal',17)+'<span>Customize</span>','customize subtle','',locked+' aria-label="Customize tutor"')}
    </div>
    <div id="voice-cta">${voiceControls()}</div>
    ${chatStatus()}
  </section>
  <section class="panel chat tutor-chat">
    <div class="chat-head"><label>Topic<select aria-label="Topic" id="topic" ${locked}>${course.scenarios.map(([topic],i)=>`<option value="${i}" ${chat.scenario===i?'selected':''}>${esc(topic)}</option>`).join('')}</select></label>
    <div class="row">${round('autoplay',state.autoplay?'Volume2':'VolumeX',state.autoplay?'Mute spoken replies':'Speak replies automatically')+round('reset-chat','RotateCcw','Start over')}
    ${btn('session-review',icon('ListChecks',18)+'Review'+(reviewCount?' · '+reviewCount:''),'link','',locked)}</div></div>
    <div id="chat-log" role="log">${chat.turns.map(chatBubble).join('')}
      ${chat.busy?`<p class="hint" id="model-progress">${esc(modelReport||'Thinking…')}</p>`:''}
      ${chat.error?`<div role="alert">${fa(chat.error,'error')}${chat.cloudProblem?`<div class="row">${btn('pick-tutor','Use on-device AI','subtle','device')}${btn('pick-tutor','Guided practice','link','guided')}${isHosted()&&!hostedAI?btn('tutor-modes','Check OpenAI access','link'):''}</div>`:''}</div>`:''}
    </div>
    ${tutorMode==='guided'?fa('تمرین با سؤال‌های آماده، بدون تولید جواب با هوش مصنوعی.','hint'):''}
    <div id="live-words" aria-live="polite" hidden></div>
    <form novalidate id="message" class="composer">
      ${btn('turn-mic',icon('Mic',20),'round speak','',`id="turn-button" aria-label="Speak one turn" ${locked}`)}
      <input placeholder="Type a message…" aria-label="Message" name="text" autocomplete="off" maxlength="700" value="${esc(chat.draft)}" ${locked} required>
      <button class="send" aria-label="Send" ${locked}>${icon('SendHorizontal',20)}</button>
    </form>
  </section></div>`
}
async function sendMessage(value,spoken=false){
  const text=String(value||'').trim().slice(0,700),current=chat
  if(!text||chat.busy||preparing)return
  if(/^(?:save (?:this|that)(?: to (?:my )?notes)?|یادداشت کن|ذخیره کن)[.!]?$/i.test(text)){
    VoiceSession.end()
    const last=chat.turns.findLast(t=>!t.user)
    chat.draft='';redraw()
    editNote(last.correction?{en:last.correction,memo:last.reason}:{en:last.reply,fa:last.fa},'AI Tutor');return
  }
  if(!coachReady()){
    chat.draft=text
    if(!await setupTutor()||screenId!=='tutor'||chat!==current)return
  }
  const c=Coach.current(),topic=course.scenarios[chat.scenario][0]
  const memory=chat.turns.slice(chat.story?-5:-6).map(t=>t.user?{learner:t.user}:{tutor:t.reply})
  const story=chat.story?.lines.map(x=>x.en).join(' ')
  const turn=(chat.turns.length-1)/2
  const controller=tutorJob=new AbortController()
  const valid=()=>chat===current&&tutorJob===controller&&!controller.signal.aborted
  const limit=setTimeout(()=>{if(valid()){endTutor();chat.error='مدل دیر جواب داد. جمله‌ات حفظ شده، دوباره بفرست.';redraw()}},70000)
  const profile={name:c.name,style:c.style,persona:c.persona}
  spoken=spoken||!!chat.recordedDraft;chat.recordedDraft=false
  chat.cloudProblem=false
  chat.turns.push({user:text,spoken});chat.draft='';chat.busy=true;chat.error='';report('')
  VoiceSession.thinking();redraw()
  let reply
  try{
    const basic=Intelligence.guided(text,chat.scenario,turn)
    if(tutorMode==='device'){
      const generated=await SpeakingModel.answer({profile,story,history:memory,level:state.level,topic,sentence:text},controller.signal)
      reply={...basic,reply:generated,fa:''}
    }else if(tutorMode==='guided')reply=basic
    else{
      if(story)memory.unshift({tutor:'Story for our discussion. '+story})
      reply=await Intelligence.ask(tutorMode,'chat',{history:memory,level:state.level,topic,sentence:text,profile},report,controller.signal)
      if(tutorMode!=='server'&&!reply.correction&&basic.correction)Object.assign(reply,{correction:basic.correction,reason:basic.reason})
    }
    if(!valid())return
    if(tutorMode!=='server'&&/\b(?:what(?:'s| is) your name|who are you|your name please)\b/i.test(text)){
      const follow=reply.reply.match(/(?:^|[.!]\s+)([^.!?]+\?)/)?.[1]?.trim()
      reply.reply="I'm "+c.name+'. '+(follow&&!/your name is|who are you/i.test(follow)?follow:"What shall we talk about?")
      reply.fa=''
    }
    if(c.feedback==='off'||Learn.normal(reply.correction||'')===Learn.normal(text)){reply.correction='';reply.reason=''}
    chat.turns.push(reply)
    Learn.award(state,'chat-'+Learn.day()+'-'+Math.min(15,turn),3);save()
  }catch(err){
    if(!valid())return
    reply=null
    if(chat.turns.at(-1)?.user)chat.turns.pop()
    chat.draft=text;chat.recordedDraft=spoken;chat.error=friendlyError(err);chat.cloudProblem=tutorMode==='server'
    if(chat.cloudProblem&&isHosted()&&['unavailable','signin'].includes(err.code))hostedAI=hasAI=false
    VoiceSession.end()
  }finally{
    clearTimeout(limit)
    if(valid()){
      tutorJob=null;current.busy=false
      if(screenId==='tutor'){
        redraw()
        if(!spoken&&!isPhone())$('#message input')?.focus({preventScroll:true})
        if(reply)VoiceSession.finishReply(reply.reply)
      }
    }
  }
}
forms.message=d=>sendMessage(d.get('text'))

function voiceSettings(){
  VoiceSession.end()
  const {manual}=VoiceSession.status()
  showDialog('Voice options',`<div class="choices">
    ${VoiceSession.recognition()?btn('dictation-mode',icon('Mic')+'<span><strong>Browser dictation</strong><small>Speak hands-free with automatic turns. Audio may be handled by the browser’s voice service.</small></span>','choice '+(!manual?'selected':''),'browser'):''}
    ${btn('dictation-mode',icon('Headphones')+'<span><strong>Local recording</strong><small>Tap to record and tap again to finish. Check your words before sending. Whisper downloads about 40 MB on first use.</small></span>','choice '+(manual?'selected':''),'local')}
    ${btn('audio-message',icon('FileAudio')+'<span><strong>Open voice message</strong><small>Choose a short recording up to 8 MB. Transcribed on this device.</small></span>','choice')}
    <input id="voice-file" type="file" accept="audio/*,.wav,.m4a,.mp3" hidden>
    ${btn('create-coach',icon('SlidersHorizontal')+'Choose a voice or speaking speed','link')}
  </div>${fa('اگر میکروفون کار نکرد، ضبط محلی رو امتحان کن یا روی میکروفونِ کیبورد گوشی بزن و جمله رو بگو.','muted')}`)
}
function reviewSession(){
  VoiceSession.end()
  const turns=chat.turns.filter(t=>t.user)
  const mistakes=chat.turns.flatMap((t,i)=>t.correction?[{t,i}]:[])
  const words=turns.filter(t=>t.spoken).reduce((n,t)=>n+t.user.trim().split(/\s+/).length,0)
  showDialog('Session review',`<div class="session-counts"><div><strong>${turns.length}</strong> replies</div><div><strong>${words}</strong> words spoken</div><div><strong>${mistakes.length}</strong> suggestions</div></div>
    ${mistakes.length?`<div class="stack">${mistakes.map(({t,i})=>`<div class="review-item"><p>${esc(chat.turns[i-1].user)}</p>${correctionCard(t,i)}</div>`).join('')}</div>`:fa(Coach.current().feedback==='off'?'اصلاح جمله‌ها در تنظیمات مربی خاموشه.':turns.length?'تا اینجا پیشنهادی برای اصلاح ثبت نشده.':'برای شروع به سؤال مربی جواب بده.','muted')}
    ${fa('اصلاح‌ها براساس متن گفتارن. این تمرین برای تلفظ نمره نمی‌ده.','hint')}`,true)
}
async function translateTurn(t){
  if(!t||t.fa||chat.busy)return
  const owner=chat
  VoiceSession.end()
  showDialog('Persian translation',`<p>${esc(t.reply)}</p><p class="hint" id="translation-report" role="status">Preparing translator…</p>`)
  try{
    const translated=await AudioLab.persian(t.reply,progress=>{const e=$('#translation-report');if(e)e.textContent=progress})
    if(chat!==owner)return
    t.fa=translated
    if($('#translation-report'))closeDialog()
    if(screenId==='tutor')redraw()
  }catch{if($('#translation-report'))fail(Error('ترجمه روی دستگاه کامل نشد. اینترنت و فضای خالی دستگاه رو بررسی کن.'))}
}
Object.assign(actions,{
  'tutor-modes':tutorModes,'pick-tutor':pickTutor,
  'setup-tutor':()=>setupTutor(),
  'cancel-tutor':()=>{workId++;SpeakingModel.stop();preparing=false;startup='';redraw()},
  'import-model':()=>$('#model-input').click(),
  'forget-tutor':()=>showDialog('Remove model?',`<p>This clears only the downloaded conversation model and engine from this browser. You can download them again later.</p><div class="row">${btn('close','Cancel','subtle')}${btn('remove-tutor','Remove download','danger')}</div>`),
  'remove-tutor':async()=>{await SpeakingModel.forget();preparedHere=false;closeDialog();redraw()},
  'voice-start':()=>{if(!chat.busy&&coachReady())VoiceSession.call()},
  'voice-end':()=>{endTutor();redraw();if(Coach.current().feedback==='end'&&chat.turns.some(t=>t.correction))reviewSession()},
  'turn-mic':async()=>{
    if(chat.busy||preparing)return
    if(!coachReady()){if(await setupTutor())toast('Tutor ready. Tap the microphone to speak.');return}
    VoiceSession.once()
  },
  'voice-settings':()=>{if(!chat.busy&&!preparing)voiceSettings();else toast('Finish the current task first.')},
  'dictation-mode':m=>{VoiceSession.useRecording(m==='local');closeDialog();redraw()},
  'audio-message':()=>$('#voice-file').click(),
  'session-review':reviewSession,
  'play-coach':text=>{if(!chat.busy){VoiceSession.end();VoiceSession.speak(text)}},
  'story-talk':()=>{
    const b=reading.book
    endTutor();chat=newChat(5)
    chat.story=b
    chat.turns[0]={reply:'How would you describe “'+b.title+'” to a friend?',fa:'این داستان رو چطور برای یک دوست تعریف می‌کنی؟'}
    go('tutor')
  },
  'reset-chat':()=>{if(chat.turns.length>1||chat.draft)showDialog('Start over?',`<p>This clears this conversation. Your tutor and saved notes stay.</p><div class="row">${btn('close','Cancel','subtle')}${btn('confirm-reset','Start over','primary')}</div>`);else changeTopic(chat.scenario);VoiceSession.end()},
  'confirm-reset':()=>{closeDialog();changeTopic(chat.scenario)},
  autoplay:()=>{state.autoplay=!state.autoplay;save();if(!state.autoplay)VoiceSession.end();redraw()},
  'save-chat':i=>{VoiceSession.end();const t=chat.turns[i];editNote({en:t.reply,fa:t.fa},'AI Tutor')},
  'save-correction':i=>{VoiceSession.end();const t=chat.turns[i];editNote({en:t.correction,memo:t.reason},'AI Tutor')},
  'explain-reply':i=>{
    VoiceSession.end()
    showDialog('Translate this reply?',`<p>${esc(chat.turns[i].reply)}</p>${fa('مترجم فارسی روی دستگاه اجرا می‌شه و بار اول حدود ۶۴۰ مگابایت دانلود داره.','muted')}${btn('translate-reply','Translate on this device','primary full',i)}`)
  },
  'translate-reply':i=>translateTurn(chat.turns[i])
})
document.addEventListener('change',e=>{
  if(e.target.id==='model-input'&&e.target.files[0])setupTutor(e.target.files[0])
  if(e.target.id==='voice-file'&&e.target.files[0]){
    const f=e.target.files[0];closeDialog()
    VoiceSession.transcribe(f)
  }
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&screenId==='tutor')VoiceSession.end()
})
// Cache lookup never starts a model download.
if(typeof globalThis.caches!=='undefined')SpeakingModel.cached().then(available=>{
  preparedHere=available
  if(available&&screenId==='tutor'&&!preparing&&!coachReady()){
    const area=$('#voice-cta');if(area)area.innerHTML=setupBox()
  }
})
