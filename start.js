$('#dialog').addEventListener('close',()=>{
  if(coachDraft&&!$('#dialog').open){coachDraft=null;VoiceSession.end()}
  if(gaps){
    $('#track')?.pause()
    window.speechSynthesis?.cancel()
    gaps=null;bindTrack()
  }
})
document.addEventListener('click',async e=>{
  if(e.target===$('#dialog')){
    const r=e.target.getBoundingClientRect()
    if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)closeDialog()
    return
  }
  const b=e.target.closest('button[data-do]')
  if(!b||b.disabled)return
  try{await actions[b.dataset.do](b.dataset.id,b)}catch(err){fail(err)}
})
document.addEventListener('submit',async e=>{
  e.preventDefault()
  if(e.target.checkValidity && !e.target.checkValidity()){
    const input=e.target.querySelector(':invalid')
    if(input){input.setAttribute('aria-invalid','true');input.focus();fail(Error(input.validationMessage))}
    return
  }
  const handler=forms[e.target.id]
  if(handler){try{await handler(new FormData(e.target))}catch(err){fail(err)}}
})
document.addEventListener('input',e=>{
  if(e.target.id==='search'){if(e.isComposing)return;noteQuery=e.target.value;$('#clear-filter').hidden=!noteQuery;$('#note-list').innerHTML=noteList()}
  if(e.target.name==='text')chat.draft=e.target.value
  if(e.target.id==='lyrics'){
    music.lyrics=e.target.value
    if(music.error){music.error='';$('.lab-error')?.remove()}
    const step=$('.lab-steps span')
    if(step)step.classList.toggle('done',!!music.lyrics.trim())
    $('.lab-steps span:last-child')?.classList.remove('done')
    if(music.pairs.length){music.pairs=[];music.loop=-1;$('.translations')?.remove()}
  }
})
document.addEventListener('change',e=>{
  if(e.target.id==='topic')changeTopic(Number(e.target.value))
  if(e.target.id==="import-backup")readBackup(e.target.files[0])
  if(e.target.id==='upload'&&e.target.files[0])addFile(e.target.files[0],e.target.files[0].name)
})
window.addEventListener('beforeunload',event=>{
  if(pending||syncing){event.preventDefault();event.returnValue=true}
})
window.addEventListener('pagehide',()=>{endTutor();AudioLab.cancel();leaveMusic();stopReading()})
function route(){
  const key=location.hash.slice(1)
  if(key==='placement'&&!placement){placement={index:0,score:0}}
  if(key==='lesson'&&!lesson)return go('lessons')
  if(['reader','quiz'].includes(key)&&!reading)return go('library')
  if(key==='quiz'&&!reading?.quiz)return go('reader')
  if(key==='game'&&!game)return go('games')
  if(key==='clip'&&!ownClip)return go('films')
  go(Object.hasOwn(views,key)?key:'home')
}
window.addEventListener('popstate',route)
const isHosted=()=>location.protocol!=='file:'&&document.documentElement?.hasAttribute('data-hosted')===true
let checkingCloud=false
function cloudAccess(){
  if(!isHosted())return ''
  if(checkingCloud)return '<p class="hint" role="status">Checking OpenAI access…</p>'
  const route=['music','live','ielts'].includes(screenId)?screenId:'tutor'
  const note=typeof navigator!=='undefined'&&navigator.onLine===false?'برای مدل آنلاین به اینترنت وصل شو. تمرین روی دستگاه در دسترسه.':'ارتباط با سرور برقرار نشد. اگر ورودت منقضی شده، دوباره وارد شو. با ورود دوباره، گفت‌وگوی باز پاک می‌شه.'
  return `<div class="stack">${fa(note,'hint')}<div class="row">${btn('check-cloud','Retry connection','subtle')}<a class="link" href="/signin-with-chatgpt?return_to=%2F%23${route}" target="_top">Sign in with ChatGPT</a></div></div>`
}
async function checkCloud(){
  if(checkingCloud||!isHosted())return
  checkingCloud=true
  try{
    const data=await api('tutor')
    hostedAI=hasAI=data.service==='lingobeat'&&data.ai===true
  }catch{hostedAI=hasAI=false}
  finally{checkingCloud=false}
  if(screenId==='tutor'&&!preparing&&tutorMode==='device'&&!coachReady()){
    const slot=$('#voice-cta')
    if(slot)slot.innerHTML=setupBox()
  }
  if(screenId==='live'&&!Live.active())redraw()
  if(screenId==='ielts'&&Exam.finished())redraw()
  const dialog=$('#dialog')
  if(dialog?.open&&dialog.querySelector?.('[data-cloud-choice]')){
    if(screenId==='tutor')tutorModes()
    else if(screenId==='music')actions['music-mode']()
  }
}
actions['check-cloud']=async(_,button)=>{
  if(button)button.disabled=true
  await checkCloud()
}
async function boot(){
  const remote=location.protocol!=='file:'&&!document.documentElement?.hasAttribute('data-standalone')
  if(remote && 'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
  if(remote&&isHosted()){
    // An offline launch must never depend on authentication or network availability.
    const ready=checkCloud()
    route()
    return ready
  }
  if(remote && !document.documentElement?.hasAttribute('data-static')){
    try{const data=await api('session');if(data.service==='lingobeat')switchAccount(data)}
    catch{ /* Static hosting also supports guest practice. */ }
  }
  route()
}
boot()
