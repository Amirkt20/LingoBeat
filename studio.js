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
      ${btn('set-engine',icon('Laptop')+'<span><strong>On-device AI</strong><small>English conversation and Persian translation. First use downloads about 1 GB from model hosts. Requires WebGPU and a compatible browser.</small></span>','choice '+(mode==='local'?'selected':''),'local',modelLoading?'disabled':'')}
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
    try{await Intelligence.webModel(report)}
    catch(e){el.disabled=false;fail(new Error(friendlyError(e)));return}
    finally{modelLoading=false;report('')}
  }
  mode=v;closeDialog()
  if(screenId==='music')preserveAudio()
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
    ${mode==='guided'?`<div class="guided">${fa('حالت تمرینی با سؤال‌های آماده و اصلاح خطاهای رایج فعاله. برای مکالمهٔ آزاد، مدل رو فعال کن.')}${btn('engine','Enable AI','link')}</div>`:''}
    <form id="message" class="composer">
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
  const memory=chat.turns.slice(-6).map(t=>t.user?{learner:t.user}:{tutor:t.reply})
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
  'reset-chat':()=>{AudioLab.cancel();chat=newChat(chat.scenario);redraw()},
  autoplay:()=>{state.autoplay=!state.autoplay;save();if(!state.autoplay)AudioLab.cancel();redraw()},
  talk:(_,el)=>{if(!chat.busy)dictate(el,sendMessage)},
  'save-chat':i=>{const t=chat.turns[i];editNote({en:t.reply,fa:t.fa},'AI Tutor')},
  'save-correction':i=>{const t=chat.turns[i];editNote({en:t.correction,memo:t.reason},'AI Tutor')}
})
function emptyMusic(){return {file:null,url:'',name:'',segments:[],lyrics:'',pairs:[],busy:false,recording:null,loop:-1,time:0,error:''}}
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
views.music=()=>{
  const locked=music.busy||music.recording?'disabled':''
  return heading('Music Lab','Listen closely, translate and save the lines you love.',engineButton())+
    `<div class="music-layout"><section class="panel padded source">
      <div class="source-art"><span class="art art-0"></span></div>
      <h2>Bring your own audio</h2>
      ${fa('فایل صوتی خودت رو باز کن یا با اجازه بخشی از آهنگ در حال پخش رو ضبط کن.','muted')}
      ${music.recording?btn('stop','<i class="record-dot"></i> Stop recording','subtle full'):`
      <input type="file" id="upload" accept="audio/*,.wav,.mp3,.m4a,.webm,.ogg,.flac" hidden>
      ${btn('upload',icon('Upload',18)+'Open audio','primary full','',locked)}
      <div class="row">${btn('capture',icon('Mic',18)+'Mic','subtle','mic',locked)}${btn('capture',icon('MonitorUp',18)+'Tab audio','subtle','tab',locked)}</div>`}
      <p class="hint">Only use audio you have permission to share. Select a browser tab with audio enabled. Only its audio is recorded, up to 3 min. Files up to 24 MB or 10 min.</p>
      ${music.url?`<strong dir="auto">${esc(music.name)}</strong><audio id="track" controls src="${esc(music.url)}"></audio>
        ${btn('transcribe',icon('AudioLines',18)+'Transcribe audio','subtle full','',locked)}
        <p class="hint">Speech recognition runs here after a model download. Singing can be misheard. Check the words before translating.</p>`:''}
      ${btn('sample','Try original sample lines '+icon('ArrowRight',17),'link','',locked)}
    </section>
    <section class="panel padded editor">
      <div class="section-head"><h2>Lyrics</h2>${btn('clear-music','Clear','link','',locked)}</div>
      <textarea id="lyrics" aria-label="Lyrics" maxlength="12000" rows="8" placeholder="Paste your own English lines here, or transcribe your audio…" ${locked}>${esc(music.lyrics)}</textarea>
      <div class="toolbar"><span class="muted">English ${icon('ArrowRight',15)} <span lang="fa">فارسی</span></span>
        ${btn('translate',icon('Languages',18)+'Translate','primary','',locked)}</div>
      ${music.busy?`<p role="status" id="model-progress">${esc(modelReport)}</p>`:''}
      ${music.error?fa(music.error,'error'):''}
      ${music.pairs.length?`<div class="translations"><div class="tip song-quiz"><span>Test your listening</span>${btn('cloze',icon('ListChecks',17)+'Fill the gaps','subtle')}</div><div class="phrases">${music.pairs.map(songLine).join('')}</div></div>`:fa('هر جمله رو در یک خط بنویس. برای ترجمهٔ متن تازه، هوش مصنوعی رو از بالای صفحه فعال کن.','hint')}
    </section></div>`
}
function addFile(blob,name){
  if(!blob.size||blob.size>24*1024*1024){redraw();return toast('Choose an audio file under 24 MB.')}
  clearTrack();music.file=blob;music.name=name;music.url=URL.createObjectURL(blob);redraw()
}
async function musicTask(label,work){
  if(music.busy)return
  const current=music
  music.busy=true;music.error='';music.loop=-1;preserveAudio();report(label);redraw()
  try{await work(current)}catch(e){current.error=friendlyError(e)}
  finally{current.busy=false;if(current===music&&screenId==='music'){preserveAudio();redraw()}}
}
async function translate(){
  const rows=music.lyrics.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  if(!rows.length)return toast('اول چند خط انگلیسی بنویس.')
  if(music.lyrics.length>12000||rows.length>150||rows.some(r=>r.length>350))return toast('حداکثر ۱۵۰ خط با ۳۵۰ حرف در هر خط وارد کن.')
  const lookup=new Map([...course.sample,...course.units.flatMap(u=>u.cards.map(c=>[c.en,c.fa]))].map(([en,fa])=>[Learn.normal(en),fa]))
  if(mode==='guided'&&rows.some(r=>!lookup.has(Learn.normal(r))))return engineDialog()
  await musicTask('Translating…',async target=>{
    target.pairs=[]
    const synced=rows.length===target.segments.length
    for(let i=0;i<rows.length;){
      let size=1
      while(size<4&&i+size<rows.length&&rows.slice(i,i+size+1).join('').length<=380)size++
      const group=rows.slice(i,i+size)
      const translated=group.map(x=>lookup.get(Learn.normal(x)))
      const lines=translated.every(Boolean)?translated:(await Intelligence.ask(mode,'translate',{lines:group},report)).lines
      if(music!==target)return
      target.pairs.push(...group.map((en,j)=>({...synced?target.segments[i+j]:{},en,fa:lines[j]})))
      i+=group.length;report(`Translated ${i} of ${rows.length} lines`)
    }
    Learn.award(state,'music-'+Learn.day(),5);save()
  })
}
Object.assign(actions,{
  upload:()=>$('#upload').click(),
  capture:async source=>{
    const current=music
    try{
      const recording=await AudioLab.record(source,b=>{
        if(screenId==='music'&&music===current){music.recording=null;addFile(b,source==='tab'?'Tab recording':'Mic recording')}
      })
      if(screenId!=='music'||current!==music)return recording.stop(true)
      preserveAudio();music.recording=recording;redraw()
    }catch(e){toast(friendlyError(e))}
  },
  stop:()=>music.recording?.stop(),
  transcribe:()=>musicTask('Preparing…',async target=>{
    target.segments=await AudioLab.transcribe(target.file,report)
    target.lyrics=target.segments.map(s=>s.text).join('\n');target.pairs=[]
  }),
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
