'use strict'
const $=s=>document.querySelector(s)
const $$=s=>[...document.querySelectorAll(s)]
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
Object.assign(glyphs,{
  Film:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 3v18M17 3v18M3 8h4m10 0h4M3 16h4m10 0h4M7 12h10"/>',
  Game:'<path d="M8 5h8c3 0 4 2 5 7l1 5a2.7 2.7 0 0 1-4.6 2l-3-3H9.6l-3 3A2.7 2.7 0 0 1 2 17l1-5c1-5 2-7 5-7Z"/><path d="M6 10h4M8 8v4m7-1h.1m2.8-2h.1"/>'
})
const courses={[english.key]:english}
const course=courses[english.key]
const icon=(name,size=21,extra='')=>`<svg class="icon ${extra}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]||''}</svg>`
const fa=(s,cl='')=>`<p lang="fa" dir="rtl" class="persian ${cl}">${esc(s)}</p>`
const action=(a,v='')=>`data-do="${a}" data-id="${esc(v)}"`
const btn=(a,html,cl='',id='',other='')=>`<button type="button" class="${cl}" ${action(a,id)} ${other}>${html}</button>`
const round=(a,ic,title,id='',cl='')=>btn(a,icon(ic,19),'round '+cl,id,`aria-label="${esc(title)}" title="${esc(title)}"`)
const bar=n=>`<div class="bar"><span style="width:${Math.min(100,n)}%"></span></div>`
const uid=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
const xp=()=>Object.values(state.stats).reduce((a,b)=>a+b,0)
const todayXP=()=>state.stats[Learn.day()]||0
const pad=n=>String(n).padStart(2,'0')
const localKey='lingobeat.v1.'+course.key
function load(){
  try{const value=JSON.parse(localStorage.getItem(localKey)||'null'); return Learn.validState(value,course)?value:Learn.fresh()}
  catch{return Learn.fresh()}
}
let state=load(), screenId='home', noticeTimer, session=null, server=false, hostedAI=false, hasAI=false, syncStatus=''
const actions={}, forms={}, views={}
const nav=[
  ['home','House','Home'],['lessons','BookOpen','Lessons'],['music','Headphones','Music Lab'],
  ['tutor','AudioLines','AI Tutor'],['library','LibraryBig','Library'],['films','Film','Short films'],['games','Game','Games'],['cards','Layers','Flashcards'],['notes','NotebookText','Notebook'],['progress','ChartNoAxesColumn','Progress']
]
const heading=(title,sub,other='')=>`<header class="page-head"><div><h1>${esc(title)}</h1>${sub?`<p class="muted">${esc(sub)}</p>`:''}</div>${other}</header>`
function toast(message){
  const el=$('#toast')
  clearTimeout(noticeTimer)
  el.textContent=message
  el.dir=/^[\u0600-\u06ff]/.test(message)?'rtl':'ltr'
  el.classList.add('visible')
  noticeTimer=setTimeout(()=>el.classList.remove('visible'),4700)
}
function showDialog(title,body,wide=false){
  if(screenId==='tutor')VoiceSession.end()
  const d=$('#dialog')
  d.className=wide?'wide':''
  d.innerHTML=`<div class="dialog-title"><h2 id="modalHeading">${esc(title)}</h2>${round('close','X','Close')}</div>${body}<p class="error" dir="auto" role="alert"></p>`
  d.setAttribute('aria-labelledby','modalHeading')
  if(!d.open)d.showModal()
}
function closeDialog(){const d=$('#dialog');if(d.open)d.close()}
function fail(error){
  const msg=error?.message||String(error)
  if($('#dialog').open)$('#dialog .error').textContent=msg
  else toast(msg)
}
function save(){
  if(!session) {
    try{localStorage.setItem(localKey,JSON.stringify(state))}
    catch{toast('Storage unavailable. Export notes before leaving.')}
  }else queueSync()
}
function selectLevel(level){
  if(!Object.hasOwn(course.levels,level))return
  state.level=level;state.last='';save();go('lessons')
}
function go(name) {
  if(!Object.hasOwn(views,name))return
  if(name==='game'&&!game)name='games'
  if((name==='reader'||name==='quiz')&&!reading)name='library'
  if(name==='clip'&&!ownClip)name='films'
  if(speakingRoutes.includes(screenId)&&screenId!=='tutor'){
    if(screenId===name){closeDialog();return}
    leaveSpeaking()
  }
  if(screenId==='tutor'&&name!=='tutor')endTutor()
  closeDialog()
  AudioLab.cancel()
  if(screenId==='music')leaveMusic()
  if(screenId==='reader'||screenId==='quiz'||screenId==='clip')stopReading()
  if(!['games','game'].includes(name))game=null
  if(name==='cards')startCards()
  if(name==='notes')noteQuery=''
  if(name!=='lesson')lesson=null
  if(name!=='placement')placement=null
  screenId=name
  if(location.hash!=='#'+name) {
    try{history.pushState(null,'','#'+name)}catch{location.hash=name}
  }
  render()
  window.scrollTo(0,0)
}
function sectionId(){
  if(speakingRoutes.includes(screenId))return 'tutor'
  if(['reader','quiz'].includes(screenId))return reading?.book.kind==='film'?'films':'library'
  return ({lesson:'lessons',placement:'lessons',game:'games',clip:'films'})[screenId]||screenId
}
function sidebar() {
  const section=sectionId()
  return `<aside>
    ${btn('go','<img src="mark.svg" alt="">Lingo<span>Beat</span>','brand','home')}
    <nav aria-label="Main navigation">
    ${nav.map(([id,ic,label],i)=>`${i===0?'<small>LEARN</small>':''}${id==='notes'?'<small>PERSONAL</small>':''}
      ${btn('go',icon(ic)+`<span>${label}</span>`,'navrow '+(section===id?'active':''),id,'aria-label="'+label+'" title="'+label+'" '+(section===id?'aria-current="page"':''))}`).join('')}
    </nav>
    <div class="side-foot">
      ${btn('go',icon('Settings')+'Settings','navrow '+(screenId==='settings'?'active':''),'settings','aria-label="Settings" title="Settings"')}
      ${btn('go',`<span class="avatar">${esc([...state.name][0]?.toUpperCase())}</span><span class="profile-txt"><strong dir="auto">${esc(state.name)}</strong><span>${state.level} · ${course.levels[state.level]}</span></span>${icon('ChevronDown',16)}`,'profile','settings')}
    </div>
  </aside>
  <div class="mobile-top">
    ${btn('go','<img src="mark.svg" alt="">Lingo<span>Beat</span>','brand','home')}
    ${btn('go',esc([...state.name][0]?.toUpperCase()),'avatar','settings','aria-label="Profile and settings"')}
  </div>
  <nav class="phone-nav" aria-label="Mobile navigation">${[nav[0],nav[4],nav[6],nav[3],['more','Menu','More']].map(([id,ic,n])=>btn(id==='more'?'more':'go',icon(ic,21)+'<span>'+n+'</span>',(id==='more'?!['home','library','games','tutor'].includes(section):section===id)?'active':'',id)).join('')}</nav>`
}
function render(){
  document.title=`${({reader:reading?.book.title,quiz:'Quick check',game:'Game',clip:'My clip',settings:'Settings',lesson:'Lesson',placement:'Level check'})[screenId]||nav.find(n=>n[0]===sectionId())?.[2]||'English'} · LingoBeat`
  $('#app').innerHTML=sidebar()+`<main data-screen="${screenId}"><div class="content" id="view">${views[screenId]()}</div></main>`
  afterRender()
}
function redraw(){
  $('#view').innerHTML=views[screenId]()
  afterRender()
}
function afterRender(){
  if(screenId==='tutor') {const log=$('#chat-log');log.scrollTop=log.scrollHeight;displayVoice()}
  if(screenId==='music')bindTrack()
  if(screenId==='reader')bindReader()
  if(screenId==='clip')bindClip()
}
function greeting(){
  const h=new Date().getHours()
  return h<5||h>=18?['evening','MoonStar']:h<12?['morning','Sunrise']:['afternoon','Sun']
}
function languageDialog(){
  showDialog('Course & level',`<div class="row"><i class="flag"></i><strong>English</strong>${icon('ArrowRight',16)}<span lang="fa">فارسی</span></div>
    ${fa('سطحت رو انتخاب کن یا با چند سؤال کوتاه، نقطهٔ شروع رو پیدا کن.')}
    <div class="choices">${Object.entries(course.levels).map(([k,v])=>btn('level',`<b>${k}</b>${v}${k===state.level?icon('Check'):''}`,'choice '+(k===state.level?'selected':''),k)).join('')}</div>
    ${btn('placement',icon('Gauge')+'Take a level check','subtle full')}`)
}
function dashHeader(){
  const [time,symbol]=greeting()
  return `<header class="dash-head">
    <h1>Good ${time}, <bdi>${esc(state.name)}</bdi> ${icon(symbol,27,'greet')}</h1>
    <div class="metrics">
      ${btn('go',icon('Flame',21,'orange filled')+Learn.streak(state.stats),'stat','progress','title="Day streak" aria-label="Day streak"')}
      ${btn('go',icon('Zap',19,'gold filled')+xp()+' XP','stat','progress','title="Total experience points"')}
      ${btn('language','<i class="flag"></i> English '+icon('ChevronDown',15),'language')}
    </div></header>`
}
function hero(){
  const u=Learn.resume(course,state)
  const p=state.progress[u.id]
  const number=course.units.filter(v=>v.level===state.level).indexOf(u)+1
  const label=p?.done?'Review lesson':p?.step?'Continue lesson':'Start lesson'
  return `<section class="hero">
    <div class="hero-content">
      <div class="eyebrow">${icon('BookOpen',17)} ${p?.done?'LESSON REVIEW':p?.step?'CONTINUE LEARNING':"TODAY’S LESSON"}</div>
      <h2>${esc(u.title)}</h2>
      ${fa(u.fa)}
      <div class="meta"><span>${u.level} · Lesson ${pad(number)}</span><i></i><span>${icon('Clock3',15)} 5 min</span><i></i><span>${icon('Zap',15,'gold filled')} ${p?.done?'Completed':'+25 XP'}</span></div>
      ${btn('start',label+icon('ArrowRight',19),'primary',u.id)}
    </div>
  </section>`
}
function studioLinks(){
  return `<section class="group"><div class="section-head"><h2>Practice studio</h2></div>
    <div class="studio-grid">${[
      ['music','Music Lab','Learn with lyrics','Headphones'],
      ['tutor','AI Tutor','Talk and get feedback','AudioLines'],
      ['cards','Flashcards','Review your phrases','Layers']
    ].map(([id,title,sub,ic],i)=>btn('go',`<span class="art art-${i}"></span><strong>${title}</strong><span class="studio-sub">${sub}</span><span class="round-arrow">${icon('ArrowRight',18)}</span>`,'studio studio-'+i,id)).join('')}</div>
    </section>`
}
function pathList(limit=4){
  const units=course.units.filter(u=>u.level===state.level)
  const current=Learn.resume(course,state)
  const first=limit<units.length?Math.min(units.indexOf(current),units.length-limit):0
  return `<div class="path-list panel">${units.slice(first,first+limit).map((u,i)=>{
    const p=state.progress[u.id]
    const active=current===u&&!p?.done
    return btn('start',`<span class="tile-icon tile-${first+i}">${icon(u.icon,22)}</span>
      <span class="lesson-title"><strong>${esc(u.title)}</strong><span>Lesson ${pad(first+i+1)}<i></i> ${p?.done?'Completed':p?.step?`Step ${p.step+1} of 6`:'5 min'}</span></span>
      ${p?.done?icon('CircleCheck',23,'mint'):active?`<span class="path-play">${icon('Play',14,'filled')}</span>`:icon('ChevronRight',18)}`,'lesson-row',u.id)
  }).join('')}</div>`
}
function dailyGoal(){
  const current=todayXP()
  const fraction=Math.min(1,current/state.goal)
  const monday=(new Date().getDay()+6)%7
  return `<div class="panel goal">
    <div class="goal-top">
      <div class="goal-ring" style="--pct:${fraction*360}deg">${icon(fraction===1?'Check':'Target',29,'mint')}</div>
      <div><strong>${current}<span> / ${state.goal} XP</span></strong>
      <p class="muted">${current>=state.goal?'Daily goal reached!':(state.goal-current)+' XP to reach your goal'}</p></div>
    </div>
    <div class="days">${['M','T','W','T','F','S','S'].map((day,i)=>{
      const points=state.stats[Learn.day(i-monday)]||0
      return `<span class="${i===monday?'today':''} ${points>=state.goal?'met':''}" title="${points} XP">${day}<b>${points>=state.goal?icon('Check',14):points?'•':''}</b></span>`
    }).join('')}</div>
  </div>`
}
views.home=()=>dashHeader()+hero()+discover()+studioLinks()+`<div class="dash-bottom group">
  <section><div class="section-head"><h2>Learning path</h2>${btn('go','View all '+icon('ChevronRight',16),'link','lessons')}</div>${pathList(3)}</section>
  <section><div class="section-head"><h2>Daily goal</h2>${round('goal','Pencil','Edit daily goal')}</div>${dailyGoal()}</section></div>`
views.lessons=()=>heading('Lessons','Practical English, one conversation at a time.',btn('placement',icon('Gauge',19)+'Level check','subtle'))+
  `<div class="levels">${Object.entries(course.levels).map(([k,v])=>btn('level',`<strong>${k}</strong> <span>${v}</span>`,k===state.level?'selected':'',k)).join('')}</div>`+
  hero()+`<div class="section-head group"><h2>${course.levels[state.level]} English</h2><span class="muted">${course.units.filter(u=>u.level===state.level&&state.progress[u.id]?.done).length} / 4 complete</span></div>`+pathList()
views.progress=()=>{
  const count=course.units.filter(u=>state.progress[u.id]?.done).length
  return heading('Your progress','A little practice each day adds up.')+
    `<div class="numbers">${[['Zap',xp(),'Total XP','gold'],['Flame',Learn.streak(state.stats),'Day streak','orange'],['BookOpen',count,'Lessons completed','mint'],['Layers',Object.values(state.cards).reduce((a,c)=>a+c.reps,0),'Cards reviewed','violet']].map(([ic,v,n,cl])=>`<div class="panel padded">${icon(ic,26,cl)}<strong>${v}</strong><span>${n}</span></div>`).join('')}</div>
    <div class="dash-bottom group"><section><div class="section-head"><h2>Last seven days</h2></div>
    <div class="panel chart">${Array.from({length:7},(_,i)=>state.stats[Learn.day(i-6)]||0).map((v,i,all)=>`<div><span>${v}</span><div style="height:${Math.max(3,Math.round(v/Math.max(...all,state.goal)*105))}px"></div>${new Date(Learn.day(i-6)+'T12:00:00').toLocaleDateString('en',{weekday:'short'})}</div>`).join('')}</div>
    </section><section><div class="section-head"><h2>Daily goal</h2>${round('goal','Pencil','Change goal')}</div>${dailyGoal()}</section></div>
    <div class="group panel padded media-progress">
      ${btn('go',icon('BookOpenText')+Stories.books.filter(finishedBook).length+' / 10 books','link','library')}
      ${btn('go',icon('Film')+Stories.films.filter(finishedBook).length+' / 3 films','link','films')}
      ${btn('go',icon('Game')+Object.values(state.games||{}).reduce((a,b)=>a+b,0)+' / 15 game best','link','games')}
    </div>
    <div class="section-head group"><h2>Course progress</h2></div><div class="panel padded course-progress">${Object.entries(course.levels).map(([k,n])=>{
      const done=course.units.filter(u=>u.level===k&&state.progress[u.id]?.done).length
      return btn('level',`<span>${k} · ${n}</span>${bar(done*25)}${done} / 4 ${icon('ChevronRight',16)}`,'',k)
    }).join('')}</div>`
}
Object.assign(actions,{
  go,level:selectLevel,language:languageDialog,close:closeDialog,
  more:()=>showDialog('More',`<div class="choices more-list">${[...nav.filter(n=>!['home','library','games','tutor'].includes(n[0])),['settings','Settings','Settings']].map(([id,ic,n])=>btn('go',icon(ic)+n,'choice',id)).join('')}${btn('language',icon('Languages')+'Course & level','choice')}</div>`),
  goal:()=>showDialog('Daily goal',`<p class="muted">One lesson earns 25 XP. Add a few flashcards for an extra challenge.</p><div class="choices">${[15,30,50,75,100].map(v=>btn('set-goal',v+' XP'+(v===state.goal?icon('Check'):''),'choice '+(v===state.goal?'selected':''),v)).join('')}</div>`),
  'set-goal':v=>{state.goal=Number(v);save();closeDialog();render();toast('Daily goal updated')},
  say:(s,el)=>AudioLab.speak(s,course.voice,el.classList.contains('slow')?0.68:state.speed)
})
