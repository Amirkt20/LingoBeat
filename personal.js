let noteQuery='', editing=null, syncing=false, pending=false, syncTick, imported
const findNote=id=>state.notes.find(n=>n.id===id)
const matchingNotes=()=>state.notes.filter(n=>[n.en,n.fa,n.memo,n.source].some(t=>Learn.normal(t||'').includes(Learn.normal(noteQuery))))
function editNote(value={},source='My notes',existing=false){
  const found=existing?value:value.en&&state.notes.find(n=>Learn.normal(n.en)===Learn.normal(value.en)&&n.fa===(value.fa||''))
  const n=found||value
  editing={id:found?.id||'',source:found?.source||source}
  showDialog(found?'Edit note':'Save to notebook',`<form novalidate id="note-form" class="stack">
    <label>English <input name="en" maxlength="1200" autocomplete="off" placeholder="A phrase, word or sentence" value="${esc(n.en)}"></label>
    <label>Persian translation <textarea style="resize:none" name="fa" lang="fa" dir="rtl" rows="2" maxlength="2000" placeholder="معنی فارسی رو بنویس">${esc(n.fa)}</textarea></label>
    <label>Personal note<textarea style="resize:none" name="memo" rows="4" dir="auto" maxlength="4000" placeholder="What made this difficult or interesting?">${esc(n.memo)}</textarea></label>
    <div class="row">${btn('dictate-note',icon('Mic',17)+'Dictate a note','link')}<select id="note-lang" aria-label="Dictation language"><option value="fa-IR">فارسی</option><option value="en-GB">English</option></select></div>
    <p class="hint">Notes with both languages become review cards. Dictation uses the browser speech service.</p>
    <button class="primary full">${icon('Check',18)}Save note</button>
  </form>`)
}
forms['note-form']=d=>{
  const [en,fa,memo]=['en','fa','memo'].map(k=>String(d.get(k)).trim())
  if(!en&&!fa&&!memo)return fail(Error('حداقل یکی از بخش‌ها رو پر کن.'))
  const note={en,fa,memo,source:editing.source,id:editing.id||'n-'+uid(),date:Date.now()}
  if(editing.id)state.notes=state.notes.map(n=>n.id===editing.id?note:n)
  else state.notes.unshift(note)
  save();closeDialog();toast('Saved to notebook')
  if(screenId==='notes'){noteQuery='';redraw()}
}
function noteList(){
  const notes=matchingNotes()
  if(!notes.length)return `<div class="panel quiz complete">${icon(noteQuery?'Search':'NotebookPen',48,'mint')}
    <h2>${noteQuery?'No matching notes':'Your notebook is ready'}</h2>
    ${fa(noteQuery?'با یک عبارت دیگه امتحان کن.':'با نشانک کنار هر جمله می‌تونی نکته‌های جالب یا دشوار رو اینجا ذخیره کنی.')}
    ${!noteQuery?btn('add-note',icon('Plus',18)+'Write a note','subtle'):''}</div>`
  return `<div class="note-list">${notes.map(n=>`<article class="panel padded note">
    <div class="note-meta">${esc(n.source)} <i></i> ${new Date(n.date).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}
      <div class="spacer"></div>${n.en?round('say','Volume2','Play sentence',n.en):''}${round('edit-note','Pencil','Edit note',n.id)}${round('delete-note','Trash2','Delete note',n.id)}</div>
    ${n.en?`<h3>${esc(n.en)}</h3>`:''}${n.fa?fa(n.fa):''}${n.memo?`<p dir="auto" class="memo">${esc(n.memo)}</p>`:''}
  </article>`).join('')}</div>`
}
views.notes=()=>heading('Notebook',state.notes.length+' saved '+(state.notes.length===1?'note':'notes'),btn('add-note',icon('Plus',18)+'New note','primary'))+
  `<div class="note-tools"><label class="search">${icon('Search',19)}<input aria-label="Search notes" dir="auto" type="search" placeholder="Search in English or Persian…" id="search" value="${esc(noteQuery)}"></label>${btn('clear-search',icon('X',16),'round','','id="clear-filter" aria-label="Clear search" '+(noteQuery?'':'hidden'))}
    ${round('print','FileText','Print or save a searchable PDF')}
    ${btn('pdf',icon('Download',18)+'Download PDF','subtle','',!state.notes.length?'disabled':'')}</div><div id="note-list">${noteList()}</div>`
Object.assign(actions,{
  'clear-search':()=>{noteQuery='';redraw();$('#search').focus()},
  'add-note':()=>editNote(),
  'dictate-note':(_,el)=>dictate(el,text=>{const target=$('#note-form [name="memo"]');target.value=(target.value+' '+text).trim().slice(0,4000)},$('#note-lang').value),
  'edit-note':id=>editNote(findNote(id),'',true),
  'delete-note':id=>showDialog('Delete this note?',`<p class="muted">The note and its flashcard will be removed.</p><div class="row">${btn('close','Cancel','subtle')}${btn('remove-note','Delete','danger',id)}</div>`),
  'remove-note':id=>{state.notes=state.notes.filter(n=>n.id!==id);delete state.cards[id];save();closeDialog();redraw();toast('Note deleted')},
  print:()=>matchingNotes().length?window.print():toast('No matching notes.'),
  pdf:async(_,el)=>{
    const notes=matchingNotes()
    if(!notes.length)return toast('No matching notes.')
    el.disabled=true
    const original=el.innerHTML
    el.textContent='Exporting…'
    try {
      await document.fonts.ready
      const blob=await NotePDF.render(notes)
      const link=document.createElement('a')
      link.href=URL.createObjectURL(blob);link.download='LingoBeat-'+Learn.day()+'.pdf'
      document.body.append(link);link.click();link.remove()
      setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    }finally{el.disabled=false;el.innerHTML=original}
  }
})
async function api(path,method='GET',body){
  const r=await fetch('/api/'+path,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(14000)})
  if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Use the LingoBeat server for accounts.')
  const value=await r.json()
  if(!r.ok)throw Error(value.error||'Please try again.')
  return value
}
function showSync(msg){
  syncStatus=msg
  if($('#sync'))$('#sync').textContent=msg
  if($('#retry-sync'))$('#retry-sync').hidden=!pending
}
function queueSync(){
  pending=true;showSync('Saving…')
  clearTimeout(syncTick)
  syncTick=setTimeout(flush,250)
}
async function flush(){
  if(!session||!pending||syncing)return
  pending=false;syncing=true
  try{
    const result=await api('state','PUT',{version:session.version,state})
    session.version=result.version
    showSync('Synced')
  }catch(e){
    pending=true;showSync('Unsaved · '+e.message);toast('Changes not synced. See Settings before leaving.');return
  }finally{syncing=false}
  if(pending)await flush()
}
function switchAccount(data){
  imported=null
  resetLibrary();game=null
  endTutor();AudioLab.cancel();clearTrack();lesson=null;placement=null;review=null
  hasAI=!!data.ai;server=true;session=data.user||null
  state=session?{...Learn.fresh(),...data.state}:load()
  mode='guided';tutorMode='device';chat=newChat()
  showSync(session?'Synced':'Guest')
}
function accountDialog(register=false){
  if(!server){
    return showDialog('Guest mode',`<p>Progress is stored in this browser. You can study, use the on-device model and export notes here.</p>
    ${fa('برای حساب کاربری و همگام‌سازی، نسخهٔ سرور برنامه رو اجرا کن.')}
    <pre>npm start</pre><p class="hint">Open http://localhost:4173 in your browser. The README covers setup and migration.</p>`)
  }
  showDialog(register?'Create account':'Sign in',`<form novalidate id="account" class="stack">
    <input type="hidden" name="type" value="${register?'register':'login'}">
    <label>Username <input name="username" required pattern="[a-zA-Z0-9_]{3,30}" title="3 to 30 letters, numbers or underscores" autocomplete="username"></label>
    <label>Password <input type="password" name="password" required minlength="10" maxlength="128" placeholder="At least 10 characters" autocomplete="${register?'new-password':'current-password'}"></label>
    ${register?'<label class="tick"><input type="checkbox" name="guest" checked> Copy my guest progress into this account</label>':''}
    <button class="primary">${register?'Create account':'Sign in'}</button>${btn('account',register?'Already registered? Sign in':'Create a new account','link',register?'':'new')}
    <p class="hint">${hasAI?'Server AI is available. If selected, chat and translation text will be sent to OpenAI.':'On-device AI and guided practice are available.'}</p>
  </form>`)
}
forms.account=async d=>{
  const submit=$('#account button.primary')
  submit.disabled=true
  try{
    const data=await api(d.get('type'),'POST',{username:d.get('username'),password:d.get('password'),state:d.has('guest')?state:undefined})
    switchAccount(data);go('home')
  }finally{submit.disabled=false}
}
views.settings=()=>heading('Settings','Personalise your learning space.')+
  `<div class="settings-grid"><form novalidate id="preferences" class="panel padded stack">
    <h2>Learning preferences</h2>
    <label>Display name<input name="name" dir="auto" maxlength="24" required value="${esc(state.name)}"></label>
    <label>English level<select name="level">${Object.entries(course.levels).map(([k,v])=>`<option value="${k}" ${state.level===k?'selected':''}>${k} · ${v}</option>`).join('')}</select></label>
    <label>Daily target<select name="goal">${[15,30,50,75,100].map(v=>`<option value="${v}" ${state.goal===v?'selected':''}>${v} XP</option>`).join('')}</select></label>
    <label>Speaking speed<select name="speed">${[[0.72,'Slow'],[0.92,'Natural'],[1.12,'Fast']].map(([n,s])=>`<option value="${n}" ${state.speed===n?'selected':''}>${s}</option>`).join('')}</select></label>
    <label class="tick"><input type="checkbox" name="auto" ${state.autoplay?'checked':''}> Speak tutor responses aloud</label>
    <button class="primary">Save changes</button></form>
    <section class="stack">
      <div class="panel padded stack"><h2>On iPhone</h2>${fa('در سافاری از منوی اشتراک‌گذاری، گزینهٔ افزودن به صفحهٔ اصلی رو بزن. برای انتقال پیشرفت بین دستگاه‌ها، از بخش پشتیبان‌گیری استفاده کن.','muted')}
      ${btn('install-guide',icon('Phone',18)+'Home Screen guide','subtle')}</div>
      <div class="panel padded stack"><h2>Account</h2>
      ${session?`<div><strong>${esc(session.username)}</strong><p id="sync" class="muted">${esc(syncStatus)}</p></div>${btn('retry-sync','Retry sync','link','','id="retry-sync" '+(pending?'':'hidden'))}${btn('logout',icon('LogOut',18)+'Sign out','subtle')}`:
      `<p class="muted">Guest progress stays in this browser. Sign in on a LingoBeat server for sync across devices.</p>${btn('account',icon('UserRound',18)+(server?'Sign in or register':'About account sync'),'subtle')}`}
      </div>
      <div class="panel padded stack"><h2>Study backup</h2>
      <p class="muted">Move lessons, review dates and notes between browsers. Your audio, chat and password stay out of the backup.</p>
      <input type="file" id="import-backup" accept="application/json,.json" hidden>
      <div class="row">${btn('backup',icon('Download',17)+'Export','subtle')}${btn('pick-backup',icon('Upload',17)+'Import','subtle')}</div></div>
      <div class="panel padded stack"><h2>Speaking practice</h2>${btn('go',icon('AudioLines',18)+'Open AI Tutor','subtle','tutor')}
        <p class="muted">On-device AI needs an initial download. Browser voice dictation can send speech to your browser provider. Music transcription runs locally unless you explicitly select browser speech.</p></div>
    </section>
  </div>`
forms.preferences=d=>{
  const name=d.get('name').trim()
  if(!name)return toast('Enter your name.')
  Object.assign(state,{name,level:d.get('level'),goal:Number(d.get('goal')),speed:Number(d.get('speed')),autoplay:d.has('auto')})
  save();render();toast('Preferences saved')
}
Object.assign(actions,{
  account:v=>accountDialog(v==='new'),
  'retry-sync':()=>flush(),
  logout:async()=>{
    await flush()
    if(pending||syncing)return toast('Wait until your progress is saved.')
    const result=await api('logout','POST',{});switchAccount(result);go('home')
  }
})
actions.backup=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify({format:'lingobeat-1',state})],{type:'application/json'}))
  link.download='LingoBeat-backup-'+Learn.day()+'.json'
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
actions['pick-backup']=()=>$('#import-backup').click()
async function readBackup(file){
  if(!file)return
  try{
    if(file.size>2e6)throw Error()
    const parsed=JSON.parse(await file.text())
    if(parsed.format!=='lingobeat-1'||!Learn.validState(parsed.state,course))throw Error()
    imported=parsed.state
    showDialog('Restore this backup?',`<p>Replace your current lessons, preferences and notes with this backup containing ${imported.notes.length} notes? This applies to ${session?'your signed-in account':'this browser’s guest profile'}.</p>
      <div class="row">${btn('close','Cancel','subtle')}${btn('restore','Replace progress','danger')}</div>`)
  }catch{toast('This file is not a valid LingoBeat backup.')}
  finally{if($('#import-backup'))$('#import-backup').value=''}
}
actions.restore=()=>{
  if(!imported)return
  resetLibrary();game=null;state=imported;imported=null;chat=newChat();save();go('home');toast('Backup restored')
}
