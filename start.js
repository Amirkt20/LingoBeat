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
async function boot(){
  const remote=location.protocol!=='file:'&&!document.documentElement?.hasAttribute('data-standalone')
  if(remote && 'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
  if(remote&&document.documentElement?.hasAttribute('data-hosted')){
    // Render first so an offline launch never depends on server status.
    route()
    try{
      const data=await api('tutor')
      if(data.service==='lingobeat'&&data.ai===true){
        hostedAI=hasAI=true
        if(screenId==='tutor'&&!preparing&&tutorMode==='device'&&!$('#dialog')?.open&&!coachReady()){
          const slot=$('#voice-cta')
          if(slot)slot.innerHTML=setupBox()
        }
      }
    }catch{ /* Local practice remains available when the server is offline. */ }
    return
  }
  if(remote && !document.documentElement?.hasAttribute('data-static')){
    try{const data=await api('session');if(data.service==='lingobeat')switchAccount(data)}
    catch{ /* Static hosting also supports guest practice. */ }
  }
  route()
}
boot()
