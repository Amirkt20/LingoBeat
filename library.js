// Book and film discovery share a single, sentence-level position per work.
let shelf='read', shelfLevel='All', reading=null, ownClip=null, speechTurn=0
const isPhone=()=>typeof navigator!=='undefined'&&(/iPad|iPhone|iPod|Android/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
const finishedBook=b=>!!state.paid['story-'+b.id]
const readAt=b=>Math.min(state.reading?.positions?.[b.id]||0,b.lines.length-1)
const cover=b=>`<span class="book-cover" aria-hidden="true" style="--cx:${b.art%5*25}%;--cy:${b.art>=5?100:0}%"></span>`
const still=b=>`<span class="still" aria-hidden="true" style="--sy:${b.art*50}%"></span>`
const movieSource=i=>['scene-0.mp4','scene-1.mp4','scene-2.mp4'][i]
const readingTitle=b=>finishedBook(b)?'Completed':state.reading?.positions?.[b.id]!==undefined?'Line '+(readAt(b)+1)+' of '+b.lines.length:b.level+' · '+b.lines.length+' lines'
const iconText=(ic,label)=>icon(ic,18)+esc(label)
const levelSort=(a,b)=>Number(b.level===state.level)-Number(a.level===state.level)
function discover(){
  const last=Stories.all.find(b=>b.id===state.reading?.last&&!finishedBook(b))
  const picks=Stories.books.filter(b=>b.level===state.level)
  const book=last?.kind==='book'?last:picks.find(b=>!finishedBook(b))||picks[0]
  const film=last?.kind==='film'?last:Stories.films.find(b=>b.level===state.level)||Stories.films[state.level==='A1'?0:2]
  const due=Learn.deck(course,state).filter(x=>x.due<=Date.now()).length
  return `<section class="group discover">
    <div class="section-head"><h2>For you</h2>${btn('go',iconText('LibraryBig','Library'),'link','library')}</div>
    <div class="spotlights">
      ${btn('open-work',still(film)+`<span class="spot-content"><small>${icon('Film',15)} SHORT FILM · ${film.level}</small><strong>${esc(film.title)}</strong><span>${icon('Play',14,'filled')} ${last===film?'Resume':'Watch'} · ${[21,21,26][film.art]} sec</span></span>`,'spot film-spot',film.id)}
      ${btn('listen-work',cover(book)+`<span class="spot-content"><small>${icon('Headphones',15)} AUDIOBOOK · ${book.level}</small><strong>${esc(book.title)}</strong><span>${last===book?'Resume':'Listen'} · ${book.lines.length} lines</span></span>`,'spot book-spot',book.id)}
      ${btn('go',`<span class="spot-content"><small>${icon('Game',16)} WORD GAMES</small><strong>Play a round</strong><span>5 words · ${state.level}</span></span><i class="letter-stack" aria-hidden="true"><b>A</b><b>B</b></i>`,'spot game-spot','games')}
    </div></section>`+`<div class="agenda">${btn('go',iconText('Layers',due+' cards due'),'link','cards')}<i></i>${btn('go',iconText('NotebookPen',state.notes.length+' saved notes'),'link','notes')}<i></i>${btn('go',iconText('Target',Math.min(todayXP(),state.goal)+' / '+state.goal+' XP'),'link','progress')}</div>`
}
const shelfSwitcher=()=>`<div class="seg" role="group" aria-label="Library format">${[['read','BookOpen','Books'],['listen','Headphones','Audio'],['watch','Film','Films']].map(([key,ic,label])=>{
  const yes=screenId==='films'?key==='watch':key===shelf
  return btn('format',iconText(ic,label),yes?'chosen':'',key,'aria-pressed="'+yes+'"')
}).join('')}</div>`
views.library=()=>{
  const audio=shelf==='listen'
  const list=Stories.books.filter(b=>shelfLevel==='All'||b.level===shelfLevel).sort(levelSort)
  return heading('Library',audio?'Listen with the English voice on your device.':'Short stories with Persian translations.',btn('language',state.level+' · '+course.levels[state.level],'subtle'))+
  shelfSwitcher()+`<div class="filter-line" role="group" aria-label="Reading level">${['All',...Object.keys(course.levels)].map(level=>btn('shelf-level',level,level===shelfLevel?'picked':'',level,'aria-pressed="'+(level===shelfLevel)+'"')).join('')}</div>
  <div class="shelf">${list.map(b=>btn(audio?'listen-work':'open-work',`<span class="book-binding">${cover(b)}<small>${finishedBook(b)?icon('Check',14):audio?icon('Headphones',14):''}${b.level}</small></span><strong>${esc(b.title)}</strong>${fa(b.fa,'muted')}<span class="book-state">${icon(audio?'Volume2':'BookOpenText',16)}${readingTitle(b)}</span>`,'catalogue',b.id)).join('')}</div>`
}
views.films=()=>heading('Short films','Listen, replay a line and catch the meaning.')+shelfSwitcher()+`
  <div class="film-grid">${[...Stories.films].sort(levelSort).map(b=>btn('open-work',`<span class="preview">${still(b)}<i>${icon('Play',18,'filled')}</i><small>0:${[21,21,26][b.art]}</small></span><span class="film-info"><strong>${esc(b.title)}</strong>${fa(b.fa,'muted')}<span class="book-state">${icon('Film',16)}${readingTitle(b)}</span></span>`,'catalogue panel',b.id)).join('')}</div>
  <section class="import-card panel padded">
    <div><h2>Practise with your own clip</h2>${fa('ویدئوی خودت رو با زیرنویس انگلیسی یا دوزبانه باز کن. فایل‌ها روی دستگاهت می‌مونن.','muted')}</div>
    <div class="row">${ownClip?btn('go','Resume clip','subtle','clip'):''}${btn('open-video',iconText('Upload','Open video'),'primary')}</div>
  </section><input type="file" id="own-video" accept="video/*,.mp4,.mov,.webm" hidden>`
function rememberPosition(){
  const {book,i}=reading
  state.reading??={last:'',positions:{}}
  state.reading.last=book.id
  state.reading.positions[book.id]=i
  save()
}
function openWork(id,audio=false){
  const book=Stories.all.find(b=>b.id===id)
  if(!book)return
  stopReading()
  reading={book,i:readAt(book),playing:false,loop:false,translation:!audio,hide:false,rate:book.kind==='film'?1:state.speed,quiz:null,done:false}
  rememberPosition()
  go('reader')
  if(audio)playReading()
}
function stopReading(){
  speechTurn++
  if(reading)reading.playing=false
  if(screenId==='reader'||screenId==='clip'){
    window.speechSynthesis?.cancel()
    $('#scene')?.pause?.()
    $('#my-video')?.pause?.()
  }
}
function resetLibrary(){
  stopReading()
  if(ownClip)URL.revokeObjectURL(ownClip.url)
  ownClip=reading=null
  shelf='read';shelfLevel='All'
}
function readerPanel(){
  const {book,i,translation,hide}=reading
  const x=book.lines[i]
  const start=x.en.toLowerCase().indexOf(x.term.toLowerCase())
  const target=btn('vocab',esc(x.en.slice(start,start+x.term.length)),'target-word',i)
  const english=esc(x.en.slice(0,start))+target+esc(x.en.slice(start+x.term.length))
  return `<div class="reader-line">${hide?btn('hide-line',iconText('Eye','Reveal sentence'),'subtle'):`<div class="reading-text" lang="en">${english}</div>`}
    ${translation?fa(x.fa,'meaning'):''}
    <div class="reader-tools">
      ${btn('toggle-fa',iconText('Languages',translation?'Hide فارسی':'Show فارسی'),translation?'link':'muted')}
      ${round('hide-line',hide?'Eye':'EyeOff',hide?'Show English':'Listening challenge')}
      ${round('vocab','BookMarked','Word meaning',i)}
      ${round('keep-line','Bookmark','Save this line',i)}
      ${round('shadow-line','Mic','Repeat this sentence')}
    </div></div>`
}
function readerControls(){
  const {book,i,loop,playing,rate,done}=reading
  return `<div class="reader-count"><span>Line ${i+1} of ${book.lines.length}</span>${bar((i+1)*100/book.lines.length)}<span>${book.level}</span></div>
    <div class="read-controls">
    ${btn('speed-line',rate+'×','rate-text','','aria-label="Playback speed '+rate+' times"')}
    ${round('step-line','SkipBack','Previous line','-1')}
    ${btn('play-work',icon(playing?'Pause':done?'RotateCcw':'Play',23,'filled'),'play-large','','aria-label="'+(playing?'Pause':done?'Play again':'Play')+'"')}
    ${round('step-line','SkipForward',i===book.lines.length-1?'Take the quiz':'Next line','1')}
    ${btn('loop-line',icon('Repeat2',20),'round '+(loop?'tint':''),'','aria-pressed="'+loop+'" title="Loop this line" aria-label="Loop this line"')}
    </div>`
}
views.reader=()=>{
  const {book}=reading
  const film=book.kind==='film'
  return `<section class="read-wrap"><div class="toolbar read-head">${round('go','ChevronLeft',film?'Back to films':'Back to library',film?'films':'library')}
  <h1>${esc(book.title)}</h1>${btn('quick-quiz',iconText('ListChecks','Quiz'),'link')}</div>
  <section class="panel reader">
    ${film?`<div class="cinema">${still(book)}<video id="scene" playsinline preload="auto" aria-label="${esc(book.title)}" aria-describedby="words-panel" src="${movieSource(book.art)}"></video></div>`:
    `<div class="book-head">${cover(book)}<div><div class="eyebrow">${icon('Headphones',16)} AUDIOBOOK · ${book.level}</div>${fa(book.fa)}<small class="muted">Device narration</small></div></div>`}
    <div id="transport">${readerControls()}</div>
    <div id="words-panel" aria-live="polite">${readerPanel()}</div>
    <div id="read-error" class="error" dir="auto" role="status"></div>
  </section>
  <div class="read-footer">${btn('transcript',iconText('AlignLeft',film?'Transcript':'Full text'),'subtle')}${btn('story-talk',iconText('AudioLines','Discuss'),'subtle')}${btn('quick-quiz','Quick check','primary')}</div>
  ${fa('برای دیدن معنی، روی کلمهٔ رنگی بزن. با دکمهٔ میکروفون جمله رو تکرار کن. ممکنه مرورگر برای تشخیص گفتار صدا رو به سرویس خودش بفرسته.','hint muted')}</section>`
}
const refreshControls=()=>{if(screenId==='reader')$('#transport').innerHTML=readerControls()}
function refreshLine(){
  if(screenId!=='reader')return
  $('#words-panel').innerHTML=readerPanel()
  $('#read-error').textContent=''
  refreshControls()
}
function setLine(i){
  if(i<0||i>=reading.book.lines.length)return
  reading.i=i;reading.done=false;rememberPosition();refreshLine()
}
function readerFail(msg){
  if(screenId!=='reader')return
  reading.playing=false;refreshControls()
  $('#read-error').textContent=msg
}
function bindReader(){
  if(reading.book.kind!=='film')return
  const el=$('#scene'), r=reading, lines=r.book.lines
  if(!el)return
  el.playbackRate=r.rate
  const active=()=>screenId==='reader'&&reading===r&&el===$('#scene')
  el.onloadedmetadata=()=>{if(active()&&!r.playing)el.currentTime=lines[r.i].at}
  if(el.readyState>=1)el.currentTime=lines[r.i].at
  el.onplay=()=>{if(active()){r.playing=true;refreshControls()}}
  el.onpause=()=>{if(active()){r.playing=false;refreshControls()}}
  el.onended=()=>{
    if(!active())return
    if(r.loop){el.currentTime=lines[r.i].at;playReading()}
    else{r.playing=false;r.done=true;refreshControls()}
  }
  el.ontimeupdate=()=>{
    if(!active()||!r.playing||el.seeking)return
    if(r.loop&&el.currentTime>=(lines[r.i+1]?.at??el.duration)-.055){el.currentTime=lines[r.i].at;return}
    const at=lines.findLastIndex(x=>x.at<=el.currentTime+.015)
    if(at>=0&&at!==r.i)setLine(at)
  }
  el.onerror=()=>{if(active())readerFail('Video unavailable. Reconnect and reopen this film, or use the transcript.')}
}
function jumpLine(i,play=reading.playing){
  stopReading()
  setLine(Math.max(0,i))
  if(reading.book.kind==='film'){
    const el=$('#scene')
    if(el)el.currentTime=reading.book.lines[reading.i].at
  }
  if(play)playReading()
}
function playReading(){
  const r=reading
  if(r.done)jumpLine(0,false)
  $('#read-error').textContent=''
  if(r.book.kind==='film'){
    const el=$('#scene')
    el.playbackRate=r.rate
    el.play().catch(e=>{if(reading===r&&e.name!=='AbortError')readerFail('Tap Play to retry, or read the transcript below.')})
    return
  }
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return readerFail('برای شنیدن کتاب، صدای انگلیسی دستگاه رو فعال کن یا از سافاری استفاده کن.')
  const token=++speechTurn
  const synth=window.speechSynthesis
  synth.cancel()
  r.playing=true;refreshControls()
  function narrate(){
    if(token!==speechTurn||screenId!=='reader'||reading!==r||!r.playing)return
    const u=new window.SpeechSynthesisUtterance(r.book.lines[r.i].en)
    u.lang=course.voice;u.rate=r.rate
    const voices=synth.getVoices?.()||[]
    const voice=voices.find(v=>v.localService&&v.lang.replace('_','-')===course.voice)||voices.find(v=>v.localService&&/^en[-_]/.test(v.lang))
    if(voice){u.voice=voice;u.lang=voice.lang}
    u.onend=()=>{
      if(token!==speechTurn||!r.playing||reading!==r)return
      if(!r.loop&&r.i===r.book.lines.length-1){r.playing=false;r.done=true;refreshControls();return}
      if(!r.loop)setLine(r.i+1)
      narrate()
    }
    u.onerror=()=>{if(token===speechTurn)readerFail('Could not play this voice. Check device speech settings and tap play again.')}
    synth.speak(u)
  }
  narrate()
}
function pauseForAction(){stopReading();refreshControls()}
function saveStory(i,term=false){
  pauseForAction()
  const b=reading.book,x=b.lines[i]
  editNote(term?{en:x.term,fa:x.meaning,memo:x.en+'\n'+x.fa}:x,b.title)
}
function quizStart(){
  const {book}=reading
  const lines=Learn.shuffle(book.lines).slice(0,2)
  const [q,a,b,c,hint]=book.check
  reading.quiz={i:0,right:0,picked:null,questions:[
    {q,a,options:Learn.shuffle([a,b,c]),hint},
    ...lines.map(x=>({q:'What does “'+x.term+'” mean here?',example:x.en,a:x.meaning,options:Learn.shuffle([x.meaning,...Learn.shuffle(book.lines.filter(y=>y.meaning!==x.meaning)).slice(0,2).map(y=>y.meaning)]),hint:x.fa}))
  ]}
  go('quiz')
}
views.quiz=()=>{
  const {book,quiz}=reading
  const {i,picked,right,questions}=quiz
  const q=questions[i]
  if(!q)return `<div class="panel quiz complete">${icon(right===3?'Trophy':'BookOpen',52,'mint')}<h1>${right} / 3 correct</h1>
   <p>${quiz.earned?'+'+quiz.earned+' XP':right===3?'Review complete':'Read it again and try for three.'}</p>
   <div class="centered">${btn('quick-quiz','Retry','subtle')}${btn('go','Review text','subtle','reader')}${btn('go',book.kind==='film'?'Short films':'Library','primary',book.kind==='film'?'films':'library')}</div></div>`
  return `<section class="lesson-wrap"><div class="toolbar">${round('go','ChevronLeft','Back to story','reader')}<strong>Quick check</strong><span>${i+1} / 3</span></div>${bar(100*(i+1)/3)}
  <div class="panel quiz"><h2>${esc(q.q)}</h2>${q.example?`<p>${esc(q.example)}</p>`:''}<div class="choices">${q.options.map((o,k)=>btn('quiz-answer',q.example?fa(o):esc(o),'choice '+(picked===null?'':o===q.a?'right':picked===k?'wrong':''),k,picked===null?'':'disabled')).join('')}</div>
  ${picked===null?'':`<strong>${q.options[picked]===q.a?'Correct':'Answer · '+esc(q.a)}</strong>${fa(q.hint)}${btn('quiz-next',i===2?'See results':'Continue','primary full')}`}</div></section>`
}
Object.assign(actions,{
  format:key=>{if(key==='watch')go('films');else{shelf=key;if(screenId==='library')redraw();else go('library')}},
  'shelf-level':level=>{shelfLevel=level;redraw()},
  'open-work':id=>openWork(id),
  'listen-work':id=>openWork(id,true),
  'play-work':()=>reading.playing?pauseForAction():playReading(),
  'toggle-fa':()=>{reading.translation=!reading.translation;refreshLine()},
  'hide-line':()=>{reading.hide=!reading.hide;if(reading.hide)reading.translation=false;refreshLine()},
  'loop-line':()=>{reading.loop=!reading.loop;refreshControls()},
  'step-line':v=>{
    const next=reading.i+Number(v)
    if(next===reading.book.lines.length)return quizStart()
    jumpLine(next)
  },
  'speed-line':()=>{
    const r=reading
    const speeds=[.72,.92,1,1.12,1.25]
    r.rate=speeds[(speeds.indexOf(r.rate)+1)%speeds.length]
    if(r.book.kind==='film')$('#scene').playbackRate=r.rate
    else if(r.playing)jumpLine(r.i,true)
    refreshControls()
  },
  'keep-line':i=>saveStory(+i),
  'keep-word':i=>saveStory(+i,true),
  vocab:i=>{
    pauseForAction()
    const x=reading.book.lines[i]
    showDialog(x.term,`<div class="stack">${fa(x.meaning,'meaning')}<p>${esc(x.en)}</p>${fa(x.fa,'muted')}<div class="row">${btn('say',iconText('Volume2','Listen'),'subtle',x.term)}${btn('keep-word',iconText('Bookmark','Save word'),'primary',i)}</div></div>`)
  },
  'shadow-line':(_,el)=>{
    pauseForAction()
    const x=reading.book.lines[reading.i]
    dictate(el,said=>{
      const ok=Learn.normal(said)===Learn.normal(x.en)
      showDialog(ok?'Words matched':'Listen and try again',`<p class="muted">You said</p><p>${esc(said)}</p><p class="muted">Target</p>${phraseRow(x,reading.i,'keep-line')}${fa('اینجا واژه‌ها مقایسه می‌شن و لهجه امتیاز نمی‌گیره.','hint')}`)
    })
  },
  transcript:()=>{
    pauseForAction()
    showDialog(reading.book.title,`<div class="stack transcript">${reading.book.lines.map((x,i)=>`<div class="trans-row">${btn('jump-line',`<span>${pad(i+1)}</span><div>${esc(x.en)}${fa(x.fa,'muted')}</div>`,i===reading.i?'mint':'',i)}${round('keep-line','Bookmark','Save line '+(i+1),i)}</div>`).join('')}</div>`,true)
  },
  'jump-line':i=>{closeDialog();jumpLine(Number(i),true)},
  'quick-quiz':quizStart,
  'quiz-answer':n=>{
    const u=reading.quiz
    if(u.picked!==null||!u.questions[u.i])return
    const q=u.questions[u.i];u.picked=+n
    if(q.options[n]===q.a)u.right++
    redraw()
  },
  'quiz-next':()=>{
    const u=reading.quiz
    if(u.picked===null||u.i>=3)return
    u.picked=null;u.i++
    if(u.i===3&&u.right===3){u.earned=Learn.award(state,'story-'+reading.book.id,15);save()}
    redraw()
  }
})

// Optional learner-owned videos and subtitles never leave the browser.
function parseCaptions(raw){
  const toTime=t=>t.replace(',','.').split(':').reduce((a,v)=>a*60+Number(v),0)
  const rows=[]
  for(const block of raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split(/\n[ \t]*\n/)){
    const lines=block.trim().split('\n')
    const i=lines.findIndex(x=>x.includes('-->'))
    if(i<0)continue
    const m=/^((?:\d+:)?\d\d:\d\d[.,]\d{1,3})\s+-->\s+((?:\d+:)?\d\d:\d\d[.,]\d{1,3})/.exec(lines[i].trim())
    if(!m)continue
    const at=toTime(m[1]),end=toTime(m[2])
    if(!(Number.isFinite(at)&&Number.isFinite(end)&&at>=0&&end>at))continue
    const text=lines.slice(i+1).map(l=>l.replace(/<[^>]*>|\{\\.*?\}/g,'').trim()).filter(Boolean)
    const persian=l=>/[\u0600-\u06ff]/.test(l)
    const en=text.filter(l=>!persian(l)).join(' ').slice(0,1200)
    const fa=text.filter(persian).join(' ').slice(0,2000)
    if(en||fa)rows.push({at,end,en,fa})
    if(rows.length>3500)throw Error('Use up to 3,500 subtitles in a clip.')
  }
  if(!rows.length)throw Error('Choose a UTF-8 .srt or .vtt file with timed lines.')
  return rows.sort((a,b)=>a.at-b.at)
}
function updateCue(){
  if(!ownClip||screenId!=='clip')return
  const {lines,i,loop}=ownClip
  const row=lines[i]
  $('#captions').innerHTML=row?`<div class="stack"><strong>${esc(row.en)}</strong>${row.fa?fa(row.fa):''}
    <div class="row">${round('cue-step','SkipBack','Previous subtitle','-1')}<span>${i+1} / ${lines.length}</span>${round('cue-step','SkipForward','Next subtitle','1')}
    ${btn('cue-loop',iconText('Repeat2',loop?'Loop on':'Loop'),loop?'link':'subtle')}${round('save-cue','Bookmark','Save this line')}
    ${row.en&&!row.fa?btn('cue-translate',iconText('Languages','Translate line'),'link') :''}</div></div>`:fa('یک فایل زیرنویس انگلیسی یا دوزبانه با پسوند اس‌آرتی یا وی‌تی‌تی انتخاب کن.','muted')
}
views.clip=()=>`<section class="read-wrap"><div class="toolbar read-head">${round('go','ChevronLeft','Back to short films','films')}<h1>My clip</h1>${btn('forget-clip','Close file','link')}</div>
  <div class="panel reader"><video playsinline id="my-video" src="${esc(ownClip.url)}" controls preload="metadata"></video>
  <div class="clip-box stack"><strong dir="auto">${esc(ownClip.name)}</strong>
  <div class="row">${btn('open-subs',iconText('FileText','Open subtitles'),'subtle')}<span class="muted">SRT · VTT</span></div>
  <input hidden type="file" id="subs" accept=".vtt,.srt,text/vtt,application/x-subrip">
  <div id="captions" aria-live="polite"></div><p class="error" dir="auto" id="clip-error" role="alert"></p>
  <p class="hint muted">Translation uses the local Persian model (about 640 MB on first use). Use video you have permission to study.</p></div></div></section>`
function bindClip(){
  const v=$('#my-video'),c=ownClip
  if(!v||!c)return
  v.onloadedmetadata=()=>{if(c.time)v.currentTime=c.time}
  v.onerror=()=>{$('#clip-error').textContent='This video could not be opened. Try an MP4 with H.264 video.'}
  v.ontimeupdate=()=>{
    if(c!==ownClip||screenId!=='clip'||v.seeking)return
    c.time=v.currentTime
    const current=c.lines[c.i]
    if(c.loop&&current&&c.time>=current.end){v.currentTime=current.at;return}
    const i=c.lines.findLastIndex(x=>x.at<=c.time)
    if(i>=0&&i!==c.i){c.i=i;updateCue()}
  }
  updateCue()
}
document.addEventListener('change',async e=>{
  if(!['own-video','subs'].includes(e.target.id))return
  const file=e.target.files?.[0]
  if(!file)return
  e.target.value=''
  if(e.target.id==='own-video'){
    if(!file.size||!(/^video\//.test(file.type)||/\.(mov|mp4|webm|m4v)$/i.test(file.name)))return toast('Choose a supported video file.')
    const url=URL.createObjectURL(file)
    if(ownClip)URL.revokeObjectURL(ownClip.url)
    ownClip={url,name:file.name,lines:[],loop:false,time:0,i:0}
    go('clip')
  }else if(ownClip){
    const c=ownClip
    try{
      if(file.size>2*1024*1024)throw Error('Choose subtitles under 2 MB.')
      const rows=parseCaptions(await file.text())
      if(c!==ownClip||screenId!=='clip')return
      c.lines=rows;c.loop=false;c.i=Math.max(0,rows.findLastIndex(l=>l.at<=c.time))
      updateCue();$('#clip-error').textContent=''
    }catch(err){if(screenId==='clip'&&c===ownClip)$('#clip-error').textContent=err.message}
  }
})
Object.assign(actions,{
  'open-video':()=>$('#own-video').click(),
  'open-subs':()=>$('#subs').click(),
  'forget-clip':()=>{URL.revokeObjectURL(ownClip.url);ownClip=null;go('films')},
  'cue-loop':()=>{ownClip.loop=!ownClip.loop;if(ownClip.loop)$('#my-video').currentTime=ownClip.lines[ownClip.i].at;updateCue()},
  'cue-step':d=>{const c=ownClip;c.i=Math.max(0,Math.min(c.lines.length-1,c.i+Number(d)));$('#my-video').currentTime=c.lines[c.i].at;updateCue()},
  'save-cue':()=>{$('#my-video').pause();editNote(ownClip.lines[ownClip.i],'My clip')},
  'cue-translate':async(_,el)=>{
    const c=ownClip,row=c.lines[c.i]
    $('#my-video').pause()
    el.textContent='Translating…';el.disabled=true;$('#clip-error').textContent=''
    try{
      const answer=await AudioLab.persian(row.en.slice(0,350),s=>{if(el.isConnected)el.textContent=s})
      row.fa=answer
      if(ownClip===c&&screenId==='clip')updateCue()
    }catch(err){
      if(el.isConnected){el.disabled=false;el.textContent='Retry translation';$('#clip-error').textContent=friendlyError(err)}
    }
  },
  'install-guide':()=>showDialog('LingoBeat on iPhone',`<div class="stack">
  ${fa('لینک خصوصی رو در سافاری باز کن و در صورت نیاز با همون حساب وارد شو. از منوی اشتراک‌گذاری، گزینهٔ افزودن به صفحهٔ اصلی رو انتخاب کن.')}
  <ol><li>Open the HTTPS link in Safari.</li><li>Share → Add to Home Screen</li><li>Turn on Open as Web App and tap Add.</li></ol>
  ${fa('برای انتقال یادداشت‌ها و پیشرفت، پشتیبان رو از دستگاه قبلی بگیر و از داخل نسخهٔ نصب‌شده وارد کن.','hint')}</div>`)
})
