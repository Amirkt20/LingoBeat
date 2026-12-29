import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {runInContext,createContext} from 'node:vm'
import {application,modelResult} from './server.mjs'
import {storage} from './storage.mjs'
import english from './english.js'
import Learn from './learning.js'
import Intelligence from './intelligence.js'
import NotePDF from './notebook-pdf.js'

test('all English units have distinct cards and six exercises',()=>{
  const units=english.units,cards=units.flatMap(u=>u.cards)
  assert.equal(units.length,20)
  assert.equal(new Set(cards.map(c=>c.id)).size,80)
  for(const unit of units) {
    assert.equal(Learn.tasks(unit).length,6)
    assert.equal(new Set(unit.cards.map(c=>c.fa)).size,4)
    for(const c of unit.cards)assert.match(c.fa,/[\u0600-\u06ff]/)
  }
  assert.equal(english.placement.length,8)
})
test('XP is idempotent and local calendar streaks cross a year boundary',()=>{
  const s=Learn.fresh()
  assert.equal(Learn.award(s,'x',25,'2026-12-31'),25)
  assert.equal(Learn.award(s,'x',25,'2026-12-31'),0)
  assert.equal(Learn.streak(s.stats,new Date(2027,0,1,1)),1)
  Learn.award(s,'y',3,'2027-01-01')
  assert.equal(Learn.streak(s.stats,new Date(2027,0,1,20)),2)
  assert.equal(Learn.streak(s.stats,new Date(2027,0,3)),0)
})
test('resuming a lesson and scheduling reviews including personal notes',()=>{
  const s=Learn.fresh(),a=Learn.resume(english,s)
  s.progress[a.id]={done:true,step:0}
  assert.notEqual(Learn.resume(english,s).id,a.id)
  const t=Date.now(),g=Learn.schedule(null,'good',t)
  assert.equal(g.due,t+172800000)
  assert.equal(Learn.schedule(g,'again',t).due,t+600000)
  assert.equal(Learn.schedule(g,'good',t).interval,5)
  s.notes.push({id:'mine',en:'Noon',fa:'ظهر'},{id:'memo',memo:'remember'})
  const deck=Learn.deck(english,s)
  assert.equal(deck.length,17)
  assert.equal(deck[0].id,'mine')
  assert.equal(Learn.normal("I’m fine."),Learn.normal("I'm fine"))
})
test('guided checks correct common errors and avoid promising a score',()=>{
  for(const [x,y] of [['i am agree','I agree'],['I go to work yesterday.','I went to work yesterday.'],['She go to school','She goes to school'],['I want learn English','I want to learn English'],['They was fine.','They were fine.'],['I was there.','']]){
    assert.equal(Intelligence.guided(x,0,1).correction,y)
  }
})
test('provider contract uses structured, non-stored output and rejects missing lines',async()=>{
  let body
  const lines=['بله','نه']
  const payload=await modelResult('translate',{lines:['yes','no']},'unit-test',async (url,init)=>{
    assert.equal(url,'https://api.openai.com/v1/responses')
    body=JSON.parse(init.body)
    return Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({lines})}]}]})
  })
  assert.equal(body.store,false)
  assert.equal(body.text.format.strict,true)
  assert.deepEqual(payload.lines,lines)
  assert.throws(()=>Intelligence.validate('translate',{lines:[1,2]},{lines:['سلام']}))
})
async function setup(t,provider){
  const db=await storage({url:'',path:':memory:'})
  t.after(()=>db.close())
  const app=application(db,{key:provider?'FAKE_PROVIDER_KEY':'',origin:'https://test.local',provider})
  const request=(path,body,cookie='',method=body?'POST':'GET',origin='https://test.local')=>app(new Request('https://test.local'+path,{method,headers:{'content-type':'application/json',origin,cookie},body:body?JSON.stringify(body):undefined}))
  return {db,request}
}
test('only allowlisted static assets are served and writable routes check origin',async t=>{
  const {request}=await setup(t)
  for(const f of ['/server.mjs','/.env','/data/lingobeat.sqlite','/storage.mjs','/tests.mjs','/package.json'])assert.equal((await request(f)).status,404)
  const html=await (await request('/')).text()
  for(const [,f]of html.matchAll(/(?:src|href)="([^"]+)"/g))assert.equal((await request('/'+f)).status,200)
  assert.equal((await request('/api/register',{},'','POST','https://unrelated.test')).status,403)
  assert.equal((await request('/api/chat',{})).status,401)
})
test('separate users, session revocation, conflict detection and quota counters',async t=>{
  const {request,db}=await setup(t)
  const credentials={username:'Example',password:'tenletters!'}
  const response=await request('/api/register',credentials)
  assert.equal(response.status,200)
  const cookie=response.headers.get('set-cookie')
  assert.match(cookie,/HttpOnly.*SameSite=Strict.*Secure/)
  const data=await response.json()
  assert.equal(data.user.version,1)
  assert.equal(data.user.password,undefined)
  data.state.notes.push({id:'n-1',source:'My notes',en:'secret',fa:'راز',memo:'',date:Date.now()})
  const payload={version:1,state:data.state}
  assert.equal((await request('/api/state',payload,cookie,'PUT')).status,200)
  assert.equal((await request('/api/state',payload,cookie,'PUT')).status,409)
  assert.equal((await request('/api/state',{...payload,state:{...data.state,goal:'bad'}},cookie,'PUT')).status,400)
  const second=await request('/api/register',{...credentials,username:'someone'})
  assert.deepEqual((await second.json()).state.notes,[])
  assert.equal((await request('/api/logout',{},cookie)).status,200)
  assert.equal((await request('/api/session',null,cookie)).status,200)
  assert.equal((await (await request('/api/session',null,cookie)).json()).user,null)
  assert.equal((await request('/api/login',{...credentials,password:'wrongPassword'})).status,401)
  const signedIn=await (await request('/api/login',credentials)).json()
  assert.equal(signedIn.state.notes[0].fa,'راز')
  assert.equal(signedIn.user.version,2)
  assert.equal(await db.limit('test',1,60000),true)
  assert.equal(await db.limit('test',1,60000),false)
  await db.clean()
})
test('valid AI requests reach the provider, invalid ones are blocked',async t=>{
  const {request}=await setup(t,async(kind,data)=>({echo:data.sentence,kind}))
  const reg=await request('/api/register',{username:'ai_learner',password:'NotForRealUse'})
  const cookie=reg.headers.get('set-cookie')
  const body={sentence:'Hello!',level:'B1',topic:'Everyday life',history:[]}
  assert.deepEqual(await (await request('/api/chat',body,cookie)).json(),{kind:'chat',echo:'Hello!'})
  assert.equal((await request('/api/translate',{lines:['a'.repeat(500)]},cookie)).status,400)
})
test('PDF export builds a paged PDF and points to a valid cross-reference table',async()=>{
  const canvas=()=>({getContext(){return {fillRect(){},fillText(){},measureText(s){return {width:s.length*25}}}},toDataURL(){return 'data:image/jpeg;base64,/9j/2Q=='}})
  const blob=await NotePDF.render(Array.from({length:40},()=>({source:'Music Lab',en:"Good morning",fa:"صبح بخیر"})),canvas)
  const pdf=Buffer.from(await blob.arrayBuffer()).toString('latin1')
  assert.match(pdf,/^%PDF-1.4/)
  assert.ok(pdf.match(/\/Type \/Page /g).length>2)
  assert.equal(pdf.slice(Number(pdf.match(/startxref\n(\d+)/)[1])).slice(0,4),'xref')
})

// Exercise production renderers and handlers without a browser or external account.
export async function harness(){
  const nodes={},store={}
  function node(selector){
    if(selector==='#track')return null
    return nodes[selector]??={innerHTML:'',style:{},open:false,showModal(){this.open=true},close(){this.open=false},setAttribute(){},addEventListener(){},classList:{add(){},remove(){}},focus(){},scrollTo(){}}
  }
  const context=createContext({
    console,crypto,location:{hash:'',protocol:'file:'},history:{pushState(a,b,x){context.location.hash=x}},
    document:{querySelector:node,querySelectorAll:()=>[],addEventListener(){}},
    window:{addEventListener(){},scrollTo(){}},URL,localStorage:{getItem:k=>store[k],setItem:(k,v)=>{store[k]=v}},
    clearTimeout(){},setTimeout(){},FormData
  })
  const run=code=>runInContext(code,context)
  const index=await readFile(new URL('index.html',import.meta.url),'utf8')
  for(const [,file]of index.matchAll(/<script defer src="(.+?)"/g)) {
    run(await readFile(new URL(file,import.meta.url),'utf8'))
  }
  return {run,nodes,store}
}
test('all screens render and every visible button is wired',async()=>{
  const {run,nodes}=await harness()
  assert.match(nodes['#app'].innerHTML,/Making plans/)
  const actions=run('Object.keys(actions)')
  for(const view of ['lessons','cards','music','tutor','notes','progress','settings','home']){
    run(`go('${view}')`)
    const html=nodes['#app'].innerHTML
    assert.ok(html.includes('<main>'))
    assert.doesNotMatch(html,/undefined|NaN|<script/)
    for(const [,name] of html.matchAll(/data-do="([^"]+)"/g))assert.ok(actions.includes(name),name)
  }
})
test('complete lesson, repeat, save and review notes and translate local sample',async()=>{
  const {run,nodes}=await harness()
  for(let n=0;n<2;n++){
    run("startLesson('en-B1-1');nextStep();grade(lesson.card.id,true);nextStep();grade(lesson.card.id,true);nextStep();grade(lesson.card.en);nextStep();grade(lesson.card.en);nextStep();nextStep()")
    assert.equal(run('xp()'),25)
    assert.equal(run('lesson.finished'),true)
  }
  run(`go('notes');editNote();let input=new FormData();input.set('en','<script>');input.set('fa','آزمون');input.set('memo','');forms['note-form'](input)`)
  assert.match(nodes['#view'].innerHTML,/&lt;script&gt;/)
  run(`go('cards');actions.flip();actions.rate('good')`)
  assert.equal(run('xp()'),27)
  run("go('music')")
  await run("actions.sample()")
  assert.equal(run('music.pairs.length'),4)
  run("go('tutor')")
  await run("sendMessage('I am agree')")
  assert.equal(run('chat.turns.at(-1).correction'),'I agree')
  await run("sendMessage('save this')")
  assert.equal(nodes['#dialog'].open,true)
  run("closeDialog();actions.placement();for(let i=0;i<8;i++)actions.test(course.placement[i][2])")
  assert.match(nodes['#view'].innerHTML,/C1/)
})
test('guest backup restores progress and rejects invalid imports', async()=>{
  const {run,nodes}=await harness()
  assert.equal(Learn.validState(Learn.fresh(),english),true)
  assert.equal(Learn.validState({...Learn.fresh(),level:'xyz'},english),false)
  assert.equal(Learn.validState({...Learn.fresh(),notes:[{id:'xyz'}]},english),false)
  await run("readBackup({size:500,text:async()=>JSON.stringify({format:'lingobeat-1',state:{...Learn.fresh(),name:'Reza'}})})")
  assert.equal(nodes['#dialog'].open,true)
  run('actions.restore()')
  assert.equal(run('load().name'),'Reza')
})
test('listening gaps use only the supplied lines and award XP once',async()=>{
  const {run}=await harness()
  run("go('music')")
  await run("actions.sample()")
  run("actions.cloze()")
  assert.equal(run('gaps.questions.length'),4)
  assert.equal(run("gaps.questions.every(q=>q.blank.replace('______',q.word)===q.pair.en)"),true)
  run("for(const q of gaps.questions){const d=new FormData();d.set('answer',q.word);forms.gap(d);actions['next-gap']()}")
  assert.equal(run("gaps.correct"),4)
  assert.equal(run('xp()'),13)
})
test('tab capture discards video, releases every track and stops on navigation',async()=>{
  const {run}=await harness()
  run(`
    const tracks=['video','audio'].map(kind=>({kind,stopped:false,stop(){this.stopped=true}}))
    let navigator={mediaDevices:{getDisplayMedia:async()=>({getTracks:()=>tracks,getAudioTracks:()=>tracks.slice(1)})}}
    class MediaStream {constructor(t){this.tracks=t}}
    let saved=false,recorderStream
    window.MediaRecorder=class {
      constructor(stream){recorderStream=stream;this.state='inactive'}
      start(){this.state='recording'}
      stop(){this.state='inactive';this.onstop()}
    }
    const MediaRecorder=window.MediaRecorder
  `)
  await run("AudioLab.record('tab',()=>{saved=true})")
  assert.equal(run('recorderStream.tracks.length'),1)
  assert.equal(run('recorderStream.tracks[0].kind'),'audio')
  run("AudioLab.cancel()")
  assert.equal(run('tracks.every(t=>t.stopped)'),true)
  assert.equal(run('saved'),false)
})
