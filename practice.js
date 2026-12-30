let lesson,placement,review,reverseDeck=false
function startLesson(id){
  const u=course.units.find(u=>u.id===id)
  if(!u)return go('lessons')
  const p=state.progress[id]
  state.last=u.id;state.level=u.level
  lesson={u,index:p?.done?0:p?.step||0,steps:Learn.tasks(u)}
  save()
  prepareStep()
  go('lesson')
}
function prepareStep() {
  const {u,steps,index}=lesson
  const {type,card}=steps[index]
  Object.assign(lesson,{card,type,answer:null,correct:false,options:Learn.shuffle(u.cards),selected:[],words:Learn.shuffle(card.en.split(' '))})
}
function phraseRow(c,i,source){
  return `<div class="phrase">
    ${round('say','Volume2','Play sentence',c.en,'tint')}
    <div><strong>${esc(c.en)}</strong>${fa(c.fa)}</div>
    ${round(source,'Bookmark','Save to notebook',i)}
  </div>`
}
const kinds={
  read:['Meet the phrases','هر جمله رو گوش کن و با صدای بلند تکرار کن.'],
  meaning:['Choose the meaning','معنی درست جمله رو انتخاب کن.'],
  listen:['Listen and choose','به جمله گوش بده و چیزی رو که شنیدی انتخاب کن.'],
  build:['Build the sentence','با لمس کلمه‌ها جمله رو بساز. برای برگردوندن هر کلمه، دوباره روش بزن.'],
  write:['Recall the phrase','جملهٔ انگلیسی رو از حافظه بنویس.'],
  speak:['Speak out loud','به جمله گوش بده و بعد با صدای خودت تکرارش کن.']
}
function exercise() {
  const {u,card,type,answer,correct,options,words,selected}=lesson
  const done=answer!==null
  if(type==='read')return `<div class="phrases">${u.cards.map((c,i)=>phraseRow(c,i,'save-phrase')).join('')}</div>
    <div class="tip">${icon('Lightbulb',18,'gold')}${fa(u.tip)}</div>`
  let body=''
  if(type==='meaning'||type==='listen') {
    body=type==='meaning'?`<h2 class="question">${esc(card.en)} ${round('say','Volume2','Play sentence',card.en,'tint')}</h2>`:
      `<div class="centered">${btn('say',icon('Volume2')+'Play audio','primary',card.en)}${btn('say','Slower','subtle slow',card.en)}</div>`
    body+=`<div class="choices">${options.map((c,i)=>btn('pick',`<b>${i+1}</b>${type==='meaning'?fa(c.fa):esc(c.en)}`,'choice '+(done?(c.id===card.id?'right':answer===c.id?'wrong':''):''),c.id,done?'disabled':'')).join('')}</div>`
  }else if(type==='build'){
    body=fa(card.fa,'question')+
      `<div class="words slot">${selected.map(i=>btn('word',esc(words[i]),'token',i,done?'disabled':'')).join('')||'<span class="muted">Your sentence</span>'}</div>
        <div class="words">${words.map((w,i)=>btn('word',esc(w),'token',i,(done||selected.includes(i))?'disabled':'')).join('')}</div>`
  }else if(type==='write') {
    body=fa(card.fa,'question')+`<form novalidate id="written"><input name="sentence" placeholder="Type the English sentence…" maxlength="300" required autocomplete="off" aria-label="English sentence" value="${esc(answer)}" ${done?'disabled':''}></form>`
  }else if(type==='speak'){
    body=`<h2 class="question">${esc(card.en)} ${round('say','Volume2','Hear the sentence',card.en,'tint')}</h2>${fa(card.fa)}
      <div class="centered">${btn('shadow',icon('Mic')+'Speak now','primary','',done?'disabled':'')}</div>
      <p class="hint">Browser dictation may send speech to your browser provider. Feedback checks words, not accent.</p>
      ${done?`<p>You said “${esc(answer)}”</p>`:btn('self','I repeated it without a mic','link')}`
  }
  if(done)body+=`<div class="answer ${correct?'right':'wrong'}">
    <strong>${correct?icon('CircleCheck',19)+' Well done!':icon('Lightbulb',19)+' Try this version'}</strong>
    ${phraseRow(card,u.cards.indexOf(card),'save-phrase')}</div>`
  return body
}
views.lesson=()=>{
  if(lesson.finished)return `<div class="panel quiz complete">${icon('Trophy',60,'gold')}<h1>Lesson complete</h1>
    <p>${esc(lesson.u.title)} · ${lesson.earned?'+'+lesson.earned+' XP':'Review complete'}</p>
    ${fa('حالا می‌تونی عبارت‌های این درس رو با فلش‌کارت تمرین کنی.')}
    <div class="centered">${btn('go','Review cards','subtle','cards')}${btn('go','Learning path '+icon('ArrowRight',17),'primary','lessons')}</div></div>`
  const {u,type,index,answer,selected,steps,correct}=lesson
  const [title,sub]=kinds[type]
  const checked=answer!==null
  const last=index===steps.length-1
  let footer=btn('next',`${last?'Finish lesson':'Continue'}${icon('ArrowRight',18)}`,'primary')
  if(!checked&&type!=='read')footer=['write','build'].includes(type)?btn('check','Check answer','primary','',type==='build'&&!selected.length?'disabled':''):''
  if(checked&&!correct)footer=btn('retry','Try again','subtle')+footer
  return `<div class="lesson-wrap"><div class="toolbar">${round('go','ChevronLeft','Back to lessons','lessons')}<strong>${esc(u.title)}</strong><span>${index+1} / ${steps.length}</span>${round('go','X','Close lesson','home')}</div>
    ${bar((index+1)*100/steps.length)}
    <div class="panel quiz">
      <h1>${title}</h1>${fa(sub,'muted')}${exercise()}
      <div class="quiz-footer">${index?btn('previous',icon('ArrowLeft',18)+'Back','link'):''}<div class="spacer"></div>${footer}</div>
    </div></div>`
}
function grade(value,isId=false){
  if(lesson.answer!==null)return
  lesson.answer=value
  lesson.correct=isId?value===lesson.card.id:Learn.normal(value)===Learn.normal(lesson.card.en)
  if(!lesson.correct) {
    state.cards[lesson.card.id]={...Learn.schedule(state.cards[lesson.card.id],'again'),due:Date.now()}
    save()
  }
  redraw()
}
function nextStep(){
  AudioLab.cancel()
  const {u,steps}=lesson
  if(++lesson.index===steps.length) {
    state.progress[u.id]={done:true,step:0}
    lesson.finished=true
    lesson.earned=Learn.award(state,'lesson-'+u.id,25)
  }else{
    if(!state.progress[u.id]?.done)state.progress[u.id]={step:lesson.index,done:false}
    prepareStep()
  }
  save();render();window.scrollTo(0,0)
}
function dictate(el,cb,lang=course.voice){
  const original=el.innerHTML
  AudioLab.dictate(lang,(text,error)=>{
    if(!el.isConnected)return
    el.innerHTML=original;el.classList.remove('listening')
    if(text)cb(text);else toast(error||'صدایی شنیده نشد.')
  })
  el.classList.add('listening')
  el.innerHTML=icon('AudioLines',22)
}
actions.placement=()=>{placement={index:0,score:0};go('placement')}
views.placement=()=>{
  const {index,score}=placement
  if(index===course.placement.length){
    const recommended=Object.keys(course.levels)[Math.floor(score/2)]
    return `<div class="panel quiz complete">${icon('GraduationCap',54,'mint')}<h1>${recommended} · ${course.levels[recommended]}</h1>
      <p>${score} / ${index} correct</p>${fa('این فقط یک پیشنهاد برای شروع تمرینه. هر وقت خواستی می‌تونی سطح درس‌ها رو تغییر بدی.')}
      <div class="centered">${btn('language','Choose another level','subtle')}${btn('level','Start at '+recommended,'primary',recommended)}</div></div>`
  }
  const [question,answers,right]=course.placement[index]
  return `<section class="lesson-wrap">${heading('Level check','Choose the best answer. This is a quick estimate.',round('go','X','End test','lessons'))}
    ${bar(100*index/course.placement.length)}<div class="panel quiz"><div class="eyebrow">QUESTION ${index+1} OF 8</div>
    <h2 class="question">${esc(question)}</h2><div class="choices">${answers.map((a,i)=>btn('test',`<b>${String.fromCharCode(65+i)}</b>${esc(a)}`,'choice',i)).join('')}</div></div></section>`
}
function startCards(all=false){
  const allCards=Learn.deck(course,state).sort((a,b)=>a.due-b.due)
  const due=allCards.filter(c=>all||c.due<=Date.now())
  review={pool:due.slice(0,12),index:0,flipped:false,count:due.length,next:allCards[0]?.due,all}
}
views.cards=()=>{
  const {pool,index,flipped}=review
  const card=pool[index]
  const top=heading('Flashcards',review.all?'Extra practice · No changes to your schedule':review.count+' ready to review',btn('go',icon('NotebookText',18)+'Notebook','subtle','notes'))
  if(!card)return top+`<div class="panel quiz complete">${icon('CircleCheck',52,'mint')}<h2>${index?'Session complete':'You’re all caught up'}</h2>
    <p class="muted">${index?index+' phrases reviewed.':review.next?'Next review '+new Date(review.next).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'Save more phrases to your notebook.'}</p>
    <div class="centered">${btn('all-cards','Extra practice','subtle')}${btn('go',review.count>index&&!review.all?'Next session':'Back home','primary',review.count>index&&!review.all?'cards':'home')}</div></div>`
  const prev=state.cards[card.id]
  return top+`<section class="lesson-wrap">
    <div class="toolbar">${btn('reverse',icon('Languages',17)+(reverseDeck?'Persian first':'English first'),'link')}<span>${index+1} of ${pool.length}</span></div>${bar(100*index/pool.length)}
    <div class="panel quiz flash">
      <div class="toolbar">${round('say','Volume2','Play phrase',card.en,'tint')}${round('save-card','Bookmark','Save phrase')}</div>
      ${btn('flip',`${reverseDeck?fa(card.fa,'large-meaning'):'<strong>'+esc(card.en)+'</strong>'}${flipped?(reverseDeck?'<strong>'+esc(card.en)+'</strong>':fa(card.fa)):'<span class="muted">Tap to reveal the answer</span>'}`,'flip')}
      ${flipped?(review.all?btn('rate','Next card','primary full','extra'):`<div class="rates">${['again','hard','good'].map((rating,i)=>btn('rate',['Again','Hard','Got it'][i]+`<small>${i===0?'10 min':Math.min(365,Learn.schedule(prev,rating).interval)+'d'}</small>`,i===2?'primary':'subtle',rating)).join('')}</div>`):btn('flip','Show answer','primary full')}
    </div>
    ${fa('قبل از دیدن جواب، معنی رو از حافظه بگو. با هر پاسخ زمان مرور بعدی تنظیم می‌شه.','hint')}</section>`
}
Object.assign(actions,{
  start:startLesson,next:nextStep,previous:()=>{AudioLab.cancel();lesson.index--;prepareStep();redraw()},
  pick:v=>grade(v,true),word:v=>{
    const i=+v,arr=lesson.selected
    if(arr.includes(i))arr.splice(arr.indexOf(i),1);else arr.push(i)
    redraw()
  },
  check:()=>{if(lesson.type==='write')$('#written').requestSubmit();else grade(lesson.selected.map(i=>lesson.words[i]).join(' '))},
  'save-phrase':i=>editNote(lesson.u.cards[+i],lesson.u.title),
  shadow:(_,el)=>dictate(el,text=>grade(text)),
  self:nextStep,retry:()=>{prepareStep();redraw()},
  test:v=>{if(+v===course.placement[placement.index][2])placement.score++;placement.index++;redraw()},
  reverse:()=>{reverseDeck=!reverseDeck;review.flipped=false;redraw()},
  flip:()=>{review.flipped=!review.flipped;redraw()},
  'save-card':()=>{const c=review.pool[review.index]; editNote(c,c.source||'Flashcards',c.id.startsWith('n-'))},
  'all-cards':()=>{startCards(true);redraw()},
  rate:rating=>{
    const card=review.pool[review.index]
    if(!review.all){
      state.cards[card.id]=Learn.schedule(state.cards[card.id],rating)
      Learn.award(state,'review-'+Learn.day()+'-'+card.id,2);save()
    }
    review.flipped=false;review.index++;render()
  }
})
forms.written=data=>grade(data.get('sentence'))
