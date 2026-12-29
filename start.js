$('#dialog').addEventListener('close',()=>{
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
  const handler=forms[e.target.id]
  if(handler){try{await handler(new FormData(e.target))}catch(err){fail(err)}}
})
document.addEventListener('input',e=>{
  if(e.target.id==='search'){noteQuery=e.target.value;$('#note-list').innerHTML=noteList()}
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
  if(e.target.id==='topic'){AudioLab.cancel();chat=newChat(Number(e.target.value));redraw()}
  if(e.target.id==="import-backup")readBackup(e.target.files[0])
  if(e.target.id==='upload'&&e.target.files[0])addFile(e.target.files[0],e.target.files[0].name)
})
window.addEventListener('beforeunload',event=>{
  if(pending||syncing){event.preventDefault();event.returnValue=true}
})
window.addEventListener('pagehide',()=>{AudioLab.cancel();leaveMusic()})
function route(){
  const key=location.hash.slice(1)
  if(key==='placement'&&!placement){placement={index:0,score:0}}
  if(key==='lesson'&&!lesson)return go('lessons')
  go(Object.hasOwn(views,key)?key:'home')
}
window.addEventListener('popstate',route)
async function boot(){
  if(!document.documentElement?.hasAttribute("data-standalone")&&location.protocol!=="file:"){
    try{const data=await api('session');if(data.service==='lingobeat')switchAccount(data)}
    catch{ /* Static hosting also supports guest practice. */ }
  }
  route()
}
boot()
