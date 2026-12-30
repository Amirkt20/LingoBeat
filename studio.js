let mode='guided', modelLoading=false, modelReport=''
const engineLabel=()=>({guided:'Guided practice',local:'On-device AI',server:'Server AI'})[mode]
function engineButton(){return btn('engine',icon('Sparkles',17)+engineLabel()+icon('ChevronDown',15),'subtle engine')}
function report(value){
  modelReport=value
  if($('#model-progress'))$('#model-progress').textContent=value
  if($('#dialog-progress'))$('#dialog-progress').textContent=value
}
function engineDialog(){
  showDialog('Choose a tutor',`<p class="muted">Pick how your conversations and translations are processed.</p>
    <div class="choices">
      ${btn('set-engine',icon('MessagesSquare')+'<span><strong>Guided practice</strong><small>Offline prompts, common mistake checks and course translations. No generative AI.</small></span>','choice '+(mode==='guided'?'selected':''),'guided')}
      ${btn('set-engine',icon('Laptop')+`<span><strong>On-device AI</strong><small>English conversation and Persian translation. ${isPhone()?'Compact model on mobile. Several hundred MB on first use.':'First use downloads about 1 GB from model hosts.'} Requires WebGPU and a compatible browser.</small></span>`,'choice '+(mode==='local'?'selected':''),'local',modelLoading?'disabled':'')}
      ${hasAI?btn('set-engine',icon('Cloud')+'<span><strong>Server AI</strong><small>Send the text of this task and recent turns to the configured OpenAI service. Sign in first.</small></span>','choice '+(mode==='server'?'selected':''),'server'):''}
    </div><p id="dialog-progress" class="hint" role="status">${modelLoading?esc(modelReport):''}</p>
    ${fa('در حالت تمرینی فقط چند خطای رایج بررسی می‌شه. برای گفت‌وگوی آزاد یا ترجمهٔ متن جدید، مدل هوش مصنوعی رو فعال کن.','hint')}`)
}
function friendlyError(err){
  if(err.name==='NotAllowedError')return 'دسترسی داده نشد. مجوز میکروفون یا اشتراک صدای تب رو بررسی کن.'
  if(err.name==='NotSupportedError'||err.name==='EncodingError')return 'فرمت صوتی پشتیبانی نمی‌شه. فایل صوتی دیگری امتحان کن.'
  if(err.name==='TimeoutError')return 'پاسخ سرویس طول کشید. دوباره امتحان کن.'
  if(/[\u0600-\u06ff]/.test(err.message))return err.message
  return 'ارتباط با مدل برقرار نشد. اینترنت، مرورگر و فضای دستگاه رو بررسی کن یا حالت تمرینی رو انتخاب کن.'
}
actions.engine=engineDialog
actions['set-engine']=async v=>{
  if(v==='server'&&!session)return accountDialog()
  if(modelLoading||chat.busy||music.busy)return fail(new Error('Please wait for the current task to finish.'))
  if(v==='local'){
    modelLoading=true
    const el=$('#dialog [data-id="local"]')
    el.disabled=true
    try{await Intelligence.webModel(report,isPhone())}
    catch(e){el.disabled=false;fail(new Error(friendlyError(e)));return}
    finally{modelLoading=false;report('')}
  }
  mode=v;closeDialog()
  if(screenId==='music'){preserveAudio();music.cache.clear();music.error=''}
  render();toast(engineLabel())
}
function newChat(scenario=0){
  const [,reply,fa]=course.scenarios[scenario]
  return {scenario,turns:[{reply,fa}],draft:'',busy:false,error:''}
}
let chat=newChat()
function chatBubble(t,i){
  if(t.user)return `<div class="bubble user" dir="auto">${esc(t.user)}</div>`
  return `<div class="tutor-line"><span class="bot-icon">${icon('AudioLines',22)}</span><div class="bubble bot">
    ${t.correction?`<div class="correction"><span>${icon('PencilLine',16)} Suggested correction</span>
      <strong>${esc(t.correction)}</strong>${fa(t.reason)}
      ${btn('save-correction',icon('Bookmark',15)+'Save correction','link',i)}${round('say','Volume2','Play correction',t.correction)}</div>`:''}
    <p>${esc(t.reply)}</p>${fa(t.fa)}
    <div class="row">${round('say','Volume2','Listen',t.reply)}${round('save-chat','Bookmark','Save to notebook',i)}</div>
  </div></div>`
}
views.tutor=()=>heading('AI Tutor','Speak or type in English. Get feedback in Persian.',engineButton())+
  `<section class="panel chat">
    <div class="chat-head"><label>Topic <select id="topic" ${chat.busy?'disabled':''}>${course.scenarios.map(([topic],i)=>`<option value="${i}" ${chat.scenario===i?'selected':''}>${esc(topic)}</option>`).join('')}</select></label>
    <div class="row">${round('autoplay',state.autoplay?'Volume2':'VolumeX',state.autoplay?'Mute spoken replies':'Speak replies automatically')+round('reset-chat','RotateCcw','Start over')}</div></div>
    <div id="chat-log" role="log">${chat.turns.map(chatBubble).join('')}
      ${chat.busy?`<p class="hint" id="model-progress">${esc(modelReport||'Thinking…')}</p>`:''}
      ${chat.error?fa(chat.error,'error'):''}
    </div>
    ${mode==='guided'?`<div class="guided">${fa('تمرین با سؤال‌های آماده و اصلاح خطاهای رایج')}${btn('engine','Enable AI','link')}</div>`:''}
    <form novalidate id="message" class="composer">
      ${round('talk','Mic','Speak and send a message','','speak')}
      <input placeholder="Type a message…" aria-label="Message" name="text" autocomplete="off" maxlength="700" value="${esc(chat.draft)}" ${chat.busy?'disabled':''} required>
      <button class="send" aria-label="Send" ${chat.busy?'disabled':''}>${icon('SendHorizontal',20)}</button>
    </form>
  </section>
  <div class="hint">Tap the mic to dictate and send. Browser dictation may process audio online. Save a reply with the bookmark or type “save this”.</div>`
async function sendMessage(value){
  const text=value.trim(), current=chat
  if(!text||chat.busy)return
  if(/^(?:save (?:this|that)(?: to (?:my )?notes)?|یادداشت کن|ذخیره کن)[.!]?$/i.test(text)){
    const last=chat.turns.findLast(t=>!t.user)
    chat.draft='';redraw()
    editNote(last.correction?{en:last.correction,memo:last.reason}:{en:last.reply,fa:last.fa},'AI Tutor');return
  }
  const memory=chat.turns.slice(chat.story?-5:-6).map(t=>t.user?{learner:t.user}:{tutor:t.reply})
  if(chat.story)memory.unshift({tutor:'Story for our discussion. '+chat.story.lines.map(x=>x.en).join(' ')})
  const turn=(chat.turns.length-1)/2
  chat.turns.push({user:text});chat.draft='';chat.busy=true;chat.error='';report('');redraw()
  try{
    const reply=mode==='guided'?Intelligence.guided(text,chat.scenario,turn):
      await Intelligence.ask(mode,'chat',{history:memory,level:state.level,topic:course.scenarios[chat.scenario][0],sentence:text},report)
    if(current!==chat)return
    chat.turns.push(reply)
    Learn.award(state,'chat-'+Learn.day()+'-'+Math.min(15,turn),3);save()
    if(state.autoplay&&screenId==='tutor'&&window.speechSynthesis)AudioLab.speak(reply.reply,course.voice,state.speed)
  }catch(err){
    if(current!==chat)return
    chat.turns.pop();chat.draft=text;chat.error=friendlyError(err)
  }finally{
    current.busy=false
    if(screenId==='tutor'&&current===chat){render();$('#message input')?.focus({preventScroll:true})}
  }
}
forms.message=d=>sendMessage(d.get('text'))
Object.assign(actions,{
  'story-talk':()=>{
    const b=reading.book
    chat=newChat(5)
    chat.story=b
    chat.turns[0]={reply:'How would you describe “'+b.title+'” to a friend?',fa:'این داستان رو چطور برای یک دوست تعریف می‌کنی؟'}
    go('tutor')
  },
  'reset-chat':()=>{AudioLab.cancel();chat=newChat(chat.scenario);redraw()},
  autoplay:()=>{state.autoplay=!state.autoplay;save();if(!state.autoplay)AudioLab.cancel();redraw()},
  talk:(_,el)=>{if(!chat.busy)dictate(el,sendMessage)},
  'save-chat':i=>{const t=chat.turns[i];editNote({en:t.reply,fa:t.fa},'AI Tutor')},
  'save-correction':i=>{const t=chat.turns[i];editNote({en:t.correction,memo:t.reason},'AI Tutor')}
})
function emptyMusic(){return {phase:'',cache:new Map(),captured:false,file:null,url:'',name:'',segments:[],lyrics:'',pairs:[],busy:false,recording:null,loop:-1,time:0,error:''}}
let music=emptyMusic()
const stamp=s=>Math.floor((s||0)/60)+':'+pad(Math.floor((s||0)%60))
function preserveAudio(){
  const p=$('#track')
  if(p){music.time=p.currentTime;p.pause()}
}
function leaveMusic(){
  preserveAudio()
  music.recording?.stop(true);music.recording=null
  music.loop=-1
}
function clearTrack(){
  leaveMusic()
  if(music.url)URL.revokeObjectURL(music.url)
  music=emptyMusic()
}
function bindTrack(){
  const audio=$('#track')
  if(!audio)return
  if(music.time)audio.onloadedmetadata=()=>{audio.currentTime=music.time}
  audio.ontimeupdate=()=>{
    music.time=audio.currentTime
    const line=music.pairs[music.loop]
    if(line&&audio.currentTime>=(line.end??audio.duration)-0.07)audio.currentTime=line.start
    $$('.lyric').forEach((el,i)=>{
      const seg=music.pairs[i]
      el.classList.toggle('now',seg.start!=null&&music.time>=seg.start&&music.time<(seg.end??Infinity))
    })
  }
  audio.onended=()=>{if(music.loop!==-1){audio.currentTime=music.pairs[music.loop].start;audio.play().catch(fail)}}
}
function songLine(c,i){
  return `<div class="phrase lyric">${c.start!=null&&music.url?btn('cue',icon('Play',13,'filled')+stamp(c.start),'cue',i):round('say','Volume2','Hear phrase',c.en,'tint')}
    <div><strong>${esc(c.en)}</strong>${fa(c.fa)}</div>
    ${c.start!=null&&music.url?round('loop','Repeat2','Loop this line',i,music.loop===i?'tint':''):''}
    ${round('save-line','Bookmark','Save to notebook',i)}</div>`
}
function musicProblem(){
  if(!music.error)return ''
  const code=music.errorCode
  const alternate=music.phase==='speech'&&!['SILENCE','SHORT','DECODE','LENGTH','SIZE'].includes(code)
  return `<div class="lab-error" role="alert">${fa(music.error,'error')}
    <small>${music.phase==='speech'?'Speech recognition':'Persian translation'} · ${esc(code)}</small>
    ${music.detail?`<details><summary>Technical details</summary><code>${esc(music.detail)}</code></details>`:''}
    <div class="row">${alternate?btn('light','Try smaller model','subtle')+(AudioLab.supportsTrack()?btn('browser-prompt','Use browser speech','subtle'):''):''}
      ${music.phase==='translation'?btn('translate','Retry translation','subtle')+btn('external-prompt','Open in Google Translate','link'):''}</div></div>`
}
function musicControls(){
  const disabled=music.busy||music.recording?'disabled':''
  const canTab=typeof navigator!=='undefined'&&!!navigator.mediaDevices?.getDisplayMedia&&!isPhone()
  const voice=music.recording
  const ext=music.file?.type?.includes('mp4')?'m4a':music.file?.type?.includes('ogg')?'ogg':'webm'
  return `<section class="panel padded source">
    <div class="source-art"><span class="art art-0"></span></div>
    <h2>${music.url?'Your audio':'Choose your audio'}</h2>
    ${voice?`<p class="hint">Recording audio · up to 3 minutes</p>${btn('stop','<i class="record-dot"></i> Stop recording','subtle full')}`:`
      ${music.url?`<strong dir="auto">${esc(music.name)}</strong><audio id="track" controls src="${esc(music.url)}"></audio>
        ${music.captured?`<a class="link" href="${esc(music.url)}" download="LingoBeat-recording.${ext}">${icon('Download',16)} Save recording</a>`:''}
        ${btn('translate-audio',icon('Languages',18)+'Translate recording','primary full','',disabled)}
        ${btn('transcribe','Transcribe only','link','',disabled)}
        ${AudioLab.supportsTrack()?btn('browser-prompt','Use browser speech','link','',disabled):''}`:
        fa(!canTab?'فایل صوتی رو از گوشی باز کن یا با میکروفون از یک دستگاه دیگه ضبط کن. ضبط مستقیم صدای اپ‌های دیگه روی این دستگاه در دسترس نیست.':'از بخشی که خواننده می‌خونه حدود ۱۵ تا ۳۰ ثانیه ضبط کن. برای آهنگ داخل مرورگر، تب پخش و اشتراک صدای اون رو انتخاب کن.','muted')}
      <input type="file" id="upload" accept="audio/*,.wav,.mp3,.m4a,.webm,.ogg,.flac" hidden>
      ${btn('upload',icon('Upload',18)+(music.url?'Change audio':'Open audio'),(music.url?'subtle':'primary')+' full','',disabled)}
      <div class="row">${btn('capture',icon('Mic',18)+'Mic','subtle','mic',disabled)}${canTab?btn('capture',icon('MonitorUp',18)+'Tab audio','subtle','tab',disabled):''}</div>`}
    <p class="hint">Use audio you have permission to share. Record up to 3 min, or open a file up to 24 MB and 10 min. Save a recording before closing this page.</p>
    ${!music.file?btn('sample','Try original sample lines '+icon('ArrowRight',17),'link','',disabled):''}
  </section>`
}
views.music=()=>{
  const locked=music.busy||music.recording?'disabled':''
  const translator=mode==='guided'?'Local Persian':engineLabel()
  const t=btn('music-mode',icon('Languages',17)+translator+icon('ChevronDown',15),'subtle engine','',locked)
  return heading('Music Lab','Turn your own English audio into a bilingual lesson.',t)+
    `<div class="music-layout">${musicControls()}
    <section class="panel padded editor">
      <div class="section-head"><h2>Lyrics</h2>${btn('clear-music','Clear','link','',locked)}</div>
      <div class="lab-steps">
        <span class="${music.phase==='speech'&&music.busy?'current':music.lyrics?'done':''}">1 · English transcript</span>
        <span class="${music.phase==='translation'&&music.busy?'current':music.pairs.length?'done':''}">2 · Persian translation</span>
      </div>
      ${music.busy?`<p role="status" id="model-progress">${esc(modelReport)}</p>`:''}
      ${musicProblem()}
      <textarea style="resize:none" id="lyrics" aria-label="Lyrics" maxlength="12000" rows="7" placeholder="Paste your own English lines, or choose audio to get started…" ${locked}>${esc(music.lyrics)}</textarea>
      <div class="toolbar"><span class="muted">English ${icon('ArrowRight',15)} <span lang="fa">فارسی</span></span>
        ${btn('translate',icon('Languages',18)+'Translate','primary','',locked)}</div>
      ${music.pairs.length?`<div class="translations"><div class="tip song-quiz"><span>Test your listening</span>${btn('cloze',icon('ListChecks',17)+'Fill the gaps','subtle')}</div><div class="phrases">${music.pairs.map(songLine).join('')}</div></div>`:''}
      ${fa('قبل از ترجمه می‌تونی کلمات رو اصلاح کنی. اگر تعداد خط‌ها ثابت بمونه، زمان پخش هر خط حفظ می‌شه.','hint')}
      ${fa('بار اول، تشخیص صدا حدود ۹۰ مگابایت دانلود داره.'+(mode==='guided'?' مترجم فارسی حدود ۶۴۰ مگابایت دیگه دانلود می‌کنه. نیازی به فعال‌کردن مربی نیست.':mode==='server'?' متن برای ترجمه به سرویس هوش مصنوعی سرور فرستاده می‌شه.':''),'hint')}
    </section></div>`
}
function addFile(blob,name,captured=false){
  if(!blob.size||blob.size>24*1024*1024){redraw();return toast('ضبط خالیه یا حجم فایل بیشتر از ۲۴ مگابایته.')}
  clearTrack();music.file=blob;music.name=name;music.captured=captured;music.url=URL.createObjectURL(blob);redraw()
}
async function musicTask(phase,work){
  if(music.busy||music.recording||modelLoading)return false
  const current=music
  current.busy=true;current.phase=phase;current.error='';current.loop=-1
  preserveAudio();report(phase==='speech'?'Reading audio…':'Preparing translation…');redraw()
  const update=value=>{if(current===music&&screenId==='music')report(value)}
  try{
    await work(current,update)
    return current===music
  }catch(e){
    current.errorCode=e.code&&typeof e.code==='string'?e.code:e.name||'Error'
    const detail=e.cause?.message||e.message||''
    current.detail=/[\u0600-\u06ff]/.test(detail)?'':detail.slice(0,320)
    current.error=/[\u0600-\u06ff]/.test(e.message)?e.message:phase==='speech'?
      'تبدیل ضبط به متن انجام نشد. جزئیات خطا رو ببین یا از روش دیگه استفاده کن.':
      'ترجمهٔ فارسی کامل نشد. متن انگلیسی حفظ شده. دوباره امتحان کن.'
    return false
  }finally{
    current.busy=false
    if(current===music&&screenId==='music'){preserveAudio();redraw()}
  }
}
function transcriptRows(){
  return music.lyrics.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
}
async function translate(){
  const rows=transcriptRows()
  if(!rows.length){
    if(music.file)return fromAudio(isPhone()?'light':'normal',true)
    return toast('اول یک ضبط یا چند خط انگلیسی وارد کن.')
  }
  if(music.lyrics.length>12000||rows.length>150||rows.some(r=>r.length>350))return toast('حداکثر ۱۵۰ خط با ۳۵۰ حرف در هر خط وارد کن.')
  const lookup=new Map([...course.sample,...course.units.flatMap(u=>u.cards.map(c=>[c.en,c.fa]))].map(([en,fa])=>[Learn.normal(en),fa]))
  const selected=mode
  return musicTask('translation',async(target,update)=>{
    const synced=rows.length===target.segments.length
    target.pairs=[]
    const next=[]
    for(let i=0;i<rows.length;){
      if(target!==music)return
      let size=1
      if(selected!=='guided')while(size<4&&i+size<rows.length&&rows.slice(i,i+size+1).join('').length<=380)size++
      const group=rows.slice(i,i+size)
      const known=group.map(x=>lookup.get(Learn.normal(x))||target.cache.get(x))
      const status=msg=>update(`${i+1} / ${rows.length} · ${msg}`)
      const lines=known.every(Boolean)?known:selected==='guided'?
        [await AudioLab.persian(group[0],status)]:
        (await Intelligence.ask(selected,'translate',{lines:group},status)).lines
      if(target!==music)return
      for(const [j,en] of group.entries()){
        target.cache.set(en,lines[j])
        next.push({...(synced?target.segments[i+j]:{}),en,fa:lines[j]})
      }
      i+=group.length
      target.pairs=next.slice()
      update(`Translated ${i} of ${rows.length} lines`)
    }
    Learn.award(state,'music-'+Learn.day(),5);save()
  })
}
async function fromAudio(method,withTranslation){
  const original=music
  if(!original.file||original.busy)return
  if(withTranslation&&transcriptRows().length&&method!=='browser')return translate()
  const ok=await musicTask('speech',async(target,update)=>{
    const segments=method==='browser'?await AudioLab.browserSpeech(target.file,update):
      await AudioLab.transcribe(target.file,update,method==='light')
    target.segments=segments
    target.lyrics=segments.map(s=>s.text).join('\n')
    target.pairs=[];target.cache.clear()
  })
  if(ok&&withTranslation&&original===music&&screenId==='music')return translate()
}
Object.assign(actions,{
  'music-mode':()=>showDialog('Persian translation',`<div class="choices">
    ${btn('set-engine',icon('Languages')+'<span><strong>Local Persian</strong><small>Specialised English to Persian translation on your device. First download about 640 MB. No GPU or API key needed.</small></span>','choice '+(mode==='guided'?'selected':''),'guided')}
    ${btn('set-engine',icon('Laptop')+'<span><strong>On-device AI</strong><small>Use the tutor model instead. Requires WebGPU and a large first download.</small></span>','choice '+(mode==='local'?'selected':''),'local')}
    ${hasAI?btn('set-engine',icon('Cloud')+'<span><strong>Server AI</strong><small>Send the transcript to the configured OpenAI service. Requires sign-in.</small></span>','choice '+(mode==='server'?'selected':''),'server'):''}</div>
    ${fa('انتخاب این گزینه‌ها حالت مربی رو هم تغییر می‌ده. مترجم فارسی محلی از حالت تمرینی مربی جداست.','hint')}`),
  'browser-prompt':()=>showDialog('Use browser speech?',`
    ${fa('این روش همین ضبط رو با سرعت عادی به سرویس گفتار مرورگر می‌ده. ممکنه صدا برای پردازش به سرورهای ارائه‌دهندهٔ مرورگر ارسال بشه. فقط در صورت موافقت ادامه بده.')}
    <p class="hint">This can end early during instrumental breaks. Check the transcript before translating.</p>
    <div class="row">${btn('close','Cancel','subtle')}${btn('browser-speech','Use browser speech','primary')}</div>`),
  'browser-speech':()=>{closeDialog();return fromAudio('browser',false)},
  'external-prompt':()=>{
    const text=music.lyrics.trim()
    if(!text)return
    if(text.length>4500)return toast('برای این روش، متن رو به بخش‌های کمتر از ۴۵۰۰ حرف تقسیم کن.')
    showDialog('Open Google Translate?',`${fa('با زدن دکمهٔ زیر، متن داخل کادر برای ترجمه به گوگل فرستاده می‌شه و در یک تب جدید باز می‌شه. فایل صوتی ارسال نمی‌شه. آدرس صفحه شامل متن خواهد بود.')}
    <div class="row">${btn('close','Cancel','subtle')}
    <a class="link" rel="noopener noreferrer" target="_blank" href="https://translate.google.com/?sl=en&amp;tl=fa&amp;text=${esc(encodeURIComponent(text))}&amp;op=translate">Send text to Google</a></div>`)
  },
  upload:()=>$('#upload').click(),
  capture:async source=>{
    const current=music
    try{
      preserveAudio()
      const recording=await AudioLab.record(source,b=>{
        if(screenId==='music'&&music===current){music.recording=null;addFile(b,source==='tab'?'Tab recording':'Mic recording',true)}
      })
      if(screenId!=='music'||current!==music)return recording.stop(true)
      music.recording=recording;redraw()
    }catch(e){toast(friendlyError(e))}
  },
  stop:()=>music.recording?.stop(),
  transcribe:()=>fromAudio(isPhone()?'light':'normal',false),
  'translate-audio':()=>fromAudio(isPhone()?'light':'normal',true),
  light:()=>fromAudio('light',true),
  'clear-music':()=>{clearTrack();redraw()},
  sample:()=>{clearTrack();music.lyrics=course.sample.map(p=>p[0]).join('\n');return translate()},
  translate,
  cue:i=>{const a=$('#track');music.loop=-1;$$('.lyric [data-do="loop"]').forEach(el=>el.classList.remove('tint'));a.currentTime=music.pairs[i].start;return a.play()},
  loop:async(i,el)=>{
    if(music.loop===+i){music.loop=-1;el.classList.remove('tint');return}
    await actions.cue(i);music.loop=+i;el.classList.add('tint')
  },
  'save-line':i=>editNote(music.pairs[i],'Music Lab')
})
let gaps
function makeGaps(pairs){
  return Learn.shuffle(pairs.flatMap((pair,index)=>{
    const words=[...pair.en.matchAll(/\b[a-zA-Z]{3,}(?:['’][a-zA-Z]+)?\b/g)]
    if(!words.length)return []
    const [chosen]=Learn.shuffle(words)
    const word=chosen[0],blank=pair.en.slice(0,chosen.index)+'______'+pair.en.slice(chosen.index+word.length)
    return [{pair,index,word,blank}]
  })).slice(0,8)
}
actions.cloze=()=>{
  const questions=makeGaps(music.pairs)
  if(!questions.length)return toast('برای تمرین، جمله‌های طولانی‌تر انتخاب کن.')
  preserveAudio();music.loop=-1
  $$('.lyric [data-do="loop"]').forEach(el=>el.classList.remove('tint'))
  gaps={questions,index:0,correct:0}
  showGap()
}
function showGap(){
  const item=gaps.questions[gaps.index]
  if(!item) {
    const earned=gaps.correct?Learn.award(state,'cloze-'+Learn.day(),gaps.correct*2):0
    save()
    showDialog('Listening practice',`<div class="complete">${icon('Headphones',40,'violet')}<h2>${gaps.correct} / ${gaps.questions.length} correct</h2>${earned?'<p>+'+earned+' XP</p>':''}${btn('close','Back to lyrics','primary')}</div>`)
    return
  }
  showDialog('Fill the gap · '+(gaps.index+1)+' / '+gaps.questions.length,`
    ${btn('hear-gap',icon('Volume2',17)+'Listen','subtle')}
    <h3 class="question">${esc(item.blank)}</h3>${fa(item.pair.fa)}
    <form class="stack" id="gap" style="margin-top:20px">
      <input placeholder="Missing word" name="answer" aria-label="Missing word" required maxlength="350" autocomplete="off">
      <button class="primary">Check word</button></form>`)
  $('#gap input')?.focus()
}
actions['hear-gap']=async()=>{
  const {pair}=gaps.questions[gaps.index]
  const track=$('#track')
  if(!track||pair.start==null)return AudioLab.speak(pair.en,course.voice,state.speed)
  track.currentTime=pair.start
  track.ontimeupdate=()=>{if(track.currentTime>=(pair.end??track.duration))track.pause()}
  await track.play()
}
forms.gap=data=>{
  const {pair,word}=gaps.questions[gaps.index]
  const ok=Learn.normal(data.get('answer'))===Learn.normal(word)
  if(ok)gaps.correct++
  $('#track')?.pause()
  showDialog(ok?'Correct!':'The word was “'+word+'”',`<div class="complete"><h3>${esc(pair.en)}</h3>${fa(pair.fa)}
    ${btn('next-gap','Next '+icon('ArrowRight',17),'primary')}</div>`)
}
actions['next-gap']=()=>{gaps.index++;showGap()}
