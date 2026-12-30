import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {runInContext,createContext} from 'node:vm'
import {application,modelResult} from './server.mjs'
import {storage} from './storage.mjs'
import english from './english.js'
import Stories from './stories.js'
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
export async function harness({stubModels=false}={}){
  const nodes={},store={}
  function node(selector){
    if(selector==='#track')return null
    return nodes[selector]??={innerHTML:'',style:{},open:false,showModal(){this.open=true},close(){this.open=false},setAttribute(){},addEventListener(){},classList:{add(){},remove(){}},focus(){},scrollTo(){}}
  }
  const context=createContext({
    console,crypto,AbortController,AbortSignal,Blob,Response,ReadableStream,location:{hash:'',protocol:'file:'},history:{pushState(a,b,x){context.location.hash=x}},
    document:{querySelector:node,querySelectorAll:()=>[],addEventListener(){}},
    window:{addEventListener(){},scrollTo(){}},URL,localStorage:{getItem:k=>store[k],setItem:(k,v)=>{store[k]=v}},
    clearTimeout(){},setTimeout(){},FormData
  })
  const run=code=>runInContext(code,context)
  const index=await readFile(new URL('index.html',import.meta.url),'utf8')
  for(const [,file]of index.matchAll(/<script defer src="(.+?)"/g)) {
    let source=await readFile(new URL(file,import.meta.url),'utf8')
    if(stubModels&&file==='audio.js')source=source.replace(/import\('https:[^']+'\)/g,'fakeLibrary()')
    run(source)
  }
  return {run,nodes,store}
}
test('all screens render and every visible button is wired',async()=>{
  const {run,nodes}=await harness()
  assert.match(nodes['#app'].innerHTML,/Making plans/)
  const actions=run('Object.keys(actions)')
  for(const view of ['library','films','games','lessons','cards','music','tutor','notes','progress','settings','home']){
    run(`go('${view}')`)
    const html=nodes['#app'].innerHTML
    assert.ok(html.includes('<main data-screen="'+view+'">'))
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
  run("tutorMode='guided';go('tutor')")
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

async function musicHarness(){
  const env=await harness({stubModels:true})
  env.run(`
    let level=0.1, duration=12, asrCalls=0, mtCalls=0, broken='', lastConfig, lastTranslation
    let clip={size:24000,arrayBuffer:async()=>new ArrayBuffer(16)}
    class OfflineAudioContext {
      constructor(channels,length,hz){if(hz!==16000)throw Error('wrong sample rate')}
      async decodeAudioData(){
        return {numberOfChannels:1,duration,getChannelData:()=>new Float32Array(16000*duration).fill(level)}
      }
    }
    const caches={open:async()=>{throw Error('storage denied')}}
    const fakeLibrary=async()=>{
      if(broken==='engine')throw Error('module load failed')
      const config={allowLocalModels:true,useBrowserCache:true,backends:{onnx:{wasm:{}}}}
      lastConfig=config
      return {env:config,pipeline:async(kind,model,opts)=>{
        if(kind==='translation'&&broken==='translation')throw Error('download failed')
        if(kind==='automatic-speech-recognition'&&broken==='asr'&&model.includes('base'))throw Error('unavailable')
        if(kind==='translation')return async(text,options)=>{
          lastTranslation=options;mtCalls++
          return [{translation_text:'چراغ رو خاموش کن.'}]
        }
        return async(samples,params)=>{
          asrCalls++
          if(broken==='timestamps'&&params.return_timestamps)throw Error('no timestamps')
          if(broken==='timestamps')return {text:'Turn the light off.'}
          return {chunks:[{text:'[Music]',timestamp:[0,1]},{text:'Turn the light off.',timestamp:[1,6]},{text:'Turn the light off.',timestamp:[6,12]}]}
        }
      }}
    }
    go('music');music.file=clip;music.name='Mic recording';music.captured=true;music.url='blob:sample'
  `)
  return env
}
test('Music Lab transcribes and translates unknown lines in default mode without the tutor',async()=>{
  const {run,nodes}=await musicHarness()
  await run("actions['translate-audio']()")
  assert.equal(run("mode"),'guided')
  assert.equal(run('music.error'),'')
  assert.equal(run('music.pairs.length'),2)
  assert.equal(run('music.pairs[1].start'),6)
  assert.equal(run('music.pairs[0].fa'),'چراغ رو خاموش کن.')
  assert.equal(run('lastTranslation.tgt_lang'),'fa')
  assert.equal(run('lastTranslation.src_lang'),'en')
  assert.equal(run('lastConfig.useBrowserCache'),false)
  assert.equal(run('lastConfig.backends.onnx.wasm.numThreads'),1)
  assert.equal(run('mtCalls'),1)
  assert.match(nodes['#view'].innerHTML,/Save recording/)
  await run("actions['translate-audio']()")
  assert.equal(run('asrCalls'),1)
})
test('unavailable transcription model leaves the recording intact for smaller-model retry',async()=>{
  const {run,nodes}=await musicHarness()
  await run("broken='asr';actions.translate()")
  assert.equal(run("music.errorCode"),'ASR-MODEL')
  assert.equal(run("music.file===clip"),true)
  assert.equal(run("music.lyrics"),'')
  assert.match(nodes['#view'].innerHTML,/Try smaller model/)
  await run('actions.light()')
  assert.equal(run('music.pairs.length'),2)
  assert.equal(run('music.error'),'')
})
test('failed translation keeps the transcript and retries without running speech twice',async()=>{
  const {run,nodes}=await musicHarness()
  await run("broken='translation';actions.translate()")
  assert.equal(run("music.errorCode"),'FA-MODEL')
  assert.equal(run('music.phase'),'translation')
  assert.match(run('music.lyrics'),/Turn the light off/)
  assert.match(nodes['#view'].innerHTML,/Retry translation/)
  assert.doesNotMatch(nodes['#view'].innerHTML,/https:\/\/translate.google.com/)
  await run("broken='';actions.translate()")
  assert.equal(run('asrCalls'),1)
  assert.equal(run('music.pairs.length'),2)
})
test('silence, very short clips and missing runtime return different diagnostics',async()=>{
  const {run}=await musicHarness()
  await run("level=0;actions.transcribe()")
  assert.equal(run("music.errorCode"),'SILENCE')
  await run("duration=0.25;actions.transcribe()")
  assert.equal(run("music.errorCode"),'SHORT')
  await run("duration=10;level=0.1;broken='engine';actions.transcribe()")
  assert.equal(run("music.errorCode"),'ENGINE')
  assert.equal(run('music.file===clip'),true)
  await run("broken='';actions.transcribe()")
  assert.equal(run('music.error'),'')
})
test('timestamp failures fall back to plain text and invalid segments are filtered',async()=>{
  const {run}=await musicHarness()
  await run("broken='timestamps';actions.transcribe()")
  assert.equal(run('music.lyrics'),'Turn the light off.')
  assert.equal(run('asrCalls'),2)
  assert.throws(()=>run("AudioLab.extract({text:'[Music]'},9)"),{code:'NO-WORDS'})
  assert.equal(run("AudioLab.extract({chunks:[{text:'Hello'}]},5)[0].start"),null)
})
test('browser speech starts with a track only after explicit confirmation',async()=>{
  const {run,nodes}=await musicHarness()
  run(`
    globalThis.navigator={userAgent:'Chrome/155.0'}
    let starts=0
    const track={readyState:'live',stop(){this.readyState='ended'}}
    class AudioContext {
      async resume(){} async close(){}
      createBuffer(){return {copyToChannel(){}}}
      createMediaStreamDestination(){return {stream:{getAudioTracks:()=>[track],getTracks:()=>[track]}}}
      createBufferSource(){return {start(){},connect(){},disconnect(){}}}
    }
    window.SpeechRecognition=class {
      start(t){
        if(t!==track)throw Error('expected provided audio')
        starts++;this.onstart()
        const result=[{transcript:'Turn the light off.'}];result.isFinal=true
        this.onresult({resultIndex:0,results:[result]});this.onend()
      }
    }
    actions['browser-prompt']()
  `)
  assert.equal(run('starts'),0)
  assert.match(nodes['#dialog'].innerHTML,/Use browser speech/)
  await run("actions['browser-speech']()")
  assert.equal(run('starts'),1)
  assert.equal(run('track.readyState'),'ended')
  assert.equal(run('music.lyrics'),'Turn the light off.')
  assert.equal(run('mtCalls'),0)
})

test('readers and films have distinct bilingual lines with vocabulary in context',()=>{
  assert.equal(Stories.films.length,3)
  for(const level in english.levels)assert.equal(Stories.books.filter(b=>b.level===level).length,2)
  assert.equal(new Set(Stories.words.map(x=>x.id)).size,Stories.words.length)
  for(const b of Stories.all){
    assert.equal(b.check.length,5)
    b.lines.forEach((x,i)=>{
      assert.match(x.fa,/[\u0600-\u06ff]/)
      assert.match(x.meaning,/[\u0600-\u06ff]/)
      assert.ok(x.en.toLowerCase().includes(x.term.toLowerCase()),x.id)
      if(b.kind==='film')assert.ok(i?x.at>b.lines[i-1].at:x.at===0)
    })
  }
})
test('resume a book, ace its quiz twice and discuss it with the tutor',async()=>{
  const {run}=await harness()
  assert.equal(run("openWork('window');actions['step-line']('1');go('home');openWork('window');reading.i"),1)
  for(let i=0;i<2;i++){
    run("quizStart();for(let j=0;j<3;j++){let q=reading.quiz.questions[j];actions['quiz-answer'](String(q.options.indexOf(q.a)));actions['quiz-next']()}")
    assert.equal(run("xp()"),15)
  }
  assert.equal(run("tutorMode='guided';actions['story-talk']();chat.scenario"),5)
  assert.match(run('chat.turns[0].reply'),/Night Window/)
  await run("sendMessage('I am agree')")
  assert.equal(run("chat.turns.at(-1).correction"),'I agree')
  assert.equal(run("Learn.validState(state,course)"),true)
})
test('all games have enough vocabulary at each level, mistakes join spaced review',async()=>{
  const {run}=await harness()
  for(const level in english.levels)for(const mode of ['spell','match','missing']){
    assert.equal(run("state.level='"+level+"';deal('"+mode+"').length"),5)
  }
  run("startRound('match');game.words.forEach((w,i)=>{pairChoice(0,i);pairChoice(1,game.other.indexOf(w))})")
  assert.equal(run("game.score"),5)
  assert.equal(run("state.games.match"),5)
  assert.equal(run("xp()"),10)
  assert.ok(run("startRound('missing');judge('wrong');Learn.deck(course,state).some(c=>c.id===game.words[0].id)"))
  assert.equal(run("Learn.validState(state,course)"),true)
  assert.equal(run("state.games.match=9;Learn.validState(state,course)"),false)
})
test('film cues advance with video and imported SRT and WebVTT keep bilingual captions',async()=>{
  const {run}=await harness()
  assert.equal(run("openWork('scarf'); const m=$('#scene');m.onplay();m.currentTime=7;m.ontimeupdate();reading.i"),2)
  const parse=text=>run('parseCaptions('+JSON.stringify(text)+')')
  const srt=parse('1\r\n00:00:02,100 --> 00:00:03,000\r\n<i>Yes</i>\r\nبله')[0]
  assert.equal(srt.en,'Yes');assert.equal(srt.fa,'بله');assert.equal(srt.at,2.1)
  assert.equal(parse('WEBVTT\n\n00:12.000 --> 00:13.050\nMorning!')[0].end,13.05)
  assert.throws(()=>parse('00:09.000 --> 00:08.000\nNo'),/timed lines/)
})
test('iPhone manifest and media byte requests use the production asset list',async t=>{
  const {db,request}=await setup(t)
  const manifest=await (await request('/app.webmanifest')).json()
  assert.equal(manifest.display,'standalone')
  assert.equal((await request('/icon-180.png')).status,200)
  const handle=application(db)
  const range=bytes=>handle(new Request('http://localhost/scene-0.mp4',{headers:{Range:'bytes='+bytes}}))
  const r=await range('0-1')
  assert.equal(r.status,206)
  assert.match(r.headers.get('Content-Range'),/^bytes 0-1\/\d+$/)
  assert.equal((await r.arrayBuffer()).byteLength,2)
  assert.equal((await range('900000000-')).status,416)
})

test('character settings survive a study backup, with only allowlisted appearance values',async()=>{
  const {run,nodes}=await harness()
  run("go('tutor');actions['create-coach']();actions['coach-pick']('cut-2');coachDraft.style='patient';coachDraft.voice='english-voice';coachDraft.feedback='end';forms['coach-form']({get:()=> 'Ari'})")
  assert.equal(run("load().coach.name"),'Ari')
  assert.equal(run("load().coach.cut"),2)
  assert.equal(run("load().coach.style"),'patient')
  assert.ok(run("Learn.validState(load(),course)"))
  assert.ok(!run("Learn.validState({...state,coach:{...state.coach,skin:99}},course)"))
  assert.doesNotMatch(nodes['#view'].innerHTML,/undefined|NaN/)
  run("state.coach.name='<img onerror=alert(1)>';changeTopic(0)")
  assert.doesNotMatch(nodes['#view'].innerHTML,/<img onerror=/)
})
test('voice turns wait for speech playback, save the chosen voice and release the microphone',async()=>{
  const {run}=await harness()
  run(String.raw`
    let spk,rx,loop,aborted=false
    window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}
    window.speechSynthesis={cancel(){},speak(m){spk=m},getVoices(){return [{lang:'en-US',voiceURI:'test-voice'}]}}
    window.SpeechRecognition=class{start(){rx=this;this.onstart()}abort(){aborted=true}}
    globalThis.setTimeout=(fn,n)=>{if(n===360)loop=fn}
    tutorMode='guided'
    state.coach={...Coach.base,rate:1.12,voice:'test-voice'}
    go('tutor');actions['voice-start']()
  `)
  assert.equal(run("spk.voice.voiceURI"),'test-voice')
  assert.equal(run("spk.rate"),1.12)
  assert.equal(run('rx'),undefined)
  run("spk.onend();loop()")
  assert.equal(run("VoiceSession.status().phase"),'listening')
  run("rx.onresult({results:[[{transcript:'Yesterday I go to work'}]]});rx.onend()")
  assert.equal(run("chat.turns.at(-1).correction"),'Yesterday I went to work')
  assert.equal(run("VoiceSession.status().phase"),'speaking')
  run("spk.onend();loop();go('home')")
  assert.equal(run('aborted'),true)
  assert.equal(run("VoiceSession.status().inCall"),false)
})
test('permission denial offers recording, and a late transcript cannot replace a new topic',async()=>{
  const {run}=await harness()
  run("let micTest,resolveClip;window.SpeechRecognition=class{start(){micTest=this;this.onstart()}abort(){}};go('tutor');VoiceSession.listen();micTest.onerror({error:'not-allowed'})")
  assert.equal(run("VoiceSession.status().manual"),true)
  assert.match(run("VoiceSession.status().problem"),/میکروفون/)
  const pending=run("AudioLab.transcribe=()=>new Promise(r=>resolveClip=r);VoiceSession.transcribe(new Blob(['test']))")
  run("changeTopic(2);resolveClip([{text:'late transcript'}])")
  await pending
  assert.equal(run('chat.draft'),'')
})
test('the device model sees the personalized role and history, cancelled replies cannot restart speech',async()=>{
  const {run}=await harness()
  const pending=run("let resolveAI,sent;state.coach={...Coach.base,name:'Sara',persona:'A biology professor'};SpeakingModel.ready=()=>true;SpeakingModel.answer=input=>new Promise(r=>{sent=SpeakingModel.messages(input);resolveAI=r});go('tutor');sendMessage('Tell me about rain.')")
  assert.match(run('sent[0].content'),/Sara.*biology professor/)
  assert.equal(run('sent.at(-1).content'),'Tell me about rain.')
  run("actions['voice-end']();resolveAI('Here is a delayed answer.')")
  await pending
  assert.equal(run('chat.turns.length'),1)
  assert.equal(run('chat.busy'),false)
  assert.equal(run('chat.draft'),'Tell me about rain.')
})
test('end-of-session feedback, opt-out and local recording review',async()=>{
  const {run,nodes}=await harness()
  run("go('tutor');tutorMode='guided';state.autoplay=false;state.coach={...Coach.base,feedback:'end'}")
  await run("AudioLab.transcribe=async()=>[{text:'I am student'}];VoiceSession.transcribe(new Blob(['test']))")
  assert.equal(run('chat.draft'),'I am student')
  assert.equal(run('chat.turns.length'),1)
  await run("sendMessage(chat.draft)")
  assert.doesNotMatch(nodes['#view'].innerHTML,/Try saying/)
  run("actions['session-review']()")
  assert.match(nodes['#dialog'].innerHTML,/I am a student/)
  assert.match(nodes['#dialog'].innerHTML,/>3<\/strong> words spoken/)
  run("closeDialog();state.coach.feedback='off'")
  await run("sendMessage('We was there')")
  assert.equal(run('chat.turns.at(-1).correction'),'')
})

import {DatabaseSync} from 'node:sqlite'
import {tutorEndpoint} from './hosted.mjs'
import {validTask,providerFailure} from './provider.mjs'
const conversationInput={sentence:'Yesterday I go to work.',profile:{name:'Maya',style:'warm',persona:'Ask about travel'},level:'B1',topic:'Everyday life',history:[{tutor:'How are you?'}]}
const answer={reply:'How did you get there?',fa:'چطور رفتی؟',correction:'Yesterday I went to work.',reason:'از زمان گذشته استفاده کن.'}

test('hosted tutor checks identity, origin, allowed task fields and shared counters',async t=>{
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  db.exec(await readFile(new URL('usage.sql',import.meta.url),'utf8'))
  const DB={prepare(sql){return {bind(...values){return {first(){return db.prepare(sql).get({'?1':values[0],'?2':values[1],'?3':values[2]})}}}}}}
  const env={DB,OPENAI_API_KEY:'unit-test'}
  let calls=0
  const provider=async(kind,data,key)=>{calls++;assert.equal(key,'unit-test');return kind==='chat'?answer:{lines:['سلام']}}
  const origin='https://unit.example'
  const call=(kind,body,more={})=>tutorEndpoint(new Request(origin+'/api/'+kind,{method:body?'POST':'GET',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'private',...more},body:body?JSON.stringify(body):undefined}),env,provider)
  assert.equal((await call('chat',conversationInput,{'oai-authenticated-user-id':''})).status,401)
  assert.equal((await call('chat',conversationInput,{origin:'https://other.example'})).status,403)
  assert.equal((await call('chat',conversationInput,{'content-type':'text/plain'})).status,403)
  assert.equal((await call('chat',{...conversationInput,model:'other'})).status,400)
  assert.equal((await call('chat',{...conversationInput,sentence:'x'.repeat(50000)})).status,400)
  assert.equal((await call('state')).status,404)
  assert.deepEqual(await (await call('tutor')).json(),{service:'lingobeat',ai:true})
  assert.equal(calls,0)
  assert.deepEqual(await (await call('chat',conversationInput)).json(),answer)
  assert.deepEqual(await (await call('translate',{lines:['Hello']})).json(),{lines:['سلام']})
  db.exec("UPDATE ai_usage SET used=500 WHERE slot='day'")
  assert.equal((await call('chat',conversationInput)).status,429)
  assert.equal(calls,2)
  assert.equal(db.prepare('SELECT count(*) AS n FROM ai_usage').get().n,2)
  assert.ok(!validTask('chat',{...conversationInput,history:[{learner:'hello',key:'no'}]}))
  assert.ok(!validTask('chat',{...conversationInput,profile:{...conversationInput.profile,voice:'private'}}))
  assert.ok(!validTask('translate',{lines:['hi'],audio:'base64'}))
})
test('real Responses contract accepts structured feedback and filters upstream errors',async()=>{
  const result=await modelResult('chat',conversationInput,'unit-test',async(url,options)=>{
    const task=JSON.parse(options.body)
    assert.equal(task.store,false)
    assert.equal(task.text.format.strict,true)
    assert.equal(JSON.parse(task.input).profile.persona,'Ask about travel')
    assert.ok(!task.input.includes('unit-test'))
    return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(answer)}]}]})
  })
  assert.deepEqual(result,answer)
  for(const [code,expected] of [['credit_balance_exhausted','balance'],['rate_limit_exceeded','rate']]){
    await assert.rejects(modelResult('chat',conversationInput,'test',async()=>Response.json({error:{code,message:'internal details'}},{status:429})),err=>{
      const problem=providerFailure(err)
      assert.equal(problem.code,expected)
      assert.doesNotMatch(problem.error,/internal details/)
      return true
    })
  }
})
test('cloud failure keeps the learner’s sentence for local conversation without a second upload',async()=>{
  const {run,nodes}=await harness()
  await run(`let submitted=[],online=true
    globalThis.navigator={}
    location.protocol='https:'
    document.documentElement={hasAttribute:n=>n==='data-hosted'}
    globalThis.fetch=async (url,options)=>{
      if(url==='/api/tutor')return Response.json({service:'lingobeat',ai:true})
      submitted.push(JSON.parse(options.body))
      return online?Response.json(${JSON.stringify(answer)}):Response.json({code:'balance',error:'اعتبار تموم شد'},{status:429})
    }
    go('tutor');state.autoplay=false;boot()`)
  assert.equal(run("hasAI&&hostedAI&&!session"),true)
  assert.equal(run("tutorMode"),'device')
  assert.equal(run("submitted.length"),0)
  await run("actions['pick-tutor']('server')")
  await run("sendMessage('Yesterday I go to work.',true)")
  assert.equal(run('chat.turns.at(-1).correction'),answer.correction)
  assert.equal(run('submitted[0].profile.name'),'Maya')
  assert.equal(run('submitted[0].profile.skin'),undefined)
  await run("online=false;sendMessage('I took the bus.',true)")
  assert.equal(run('chat.draft'),'I took the bus.')
  assert.match(nodes['#view'].innerHTML,/Use on-device AI/)
  await run("actions['pick-tutor']('device')")
  await run("SpeakingModel.ready=()=>true;SpeakingModel.answer=async()=> 'Was the bus crowded?';sendMessage(chat.draft)")
  assert.equal(run('submitted.length'),2)
  assert.equal(run('chat.turns.at(-2).spoken'),true)
  assert.equal(run('chat.turns.at(-1).reply'),'Was the bus crowded?')
})

test('a cached private app can recover from an expired login without uploading the conversation',async()=>{
  const {run,nodes}=await harness()
  assert.equal(run("cloudAccess()"),'')
  await run(`globalThis.navigator={onLine:true}
    location.protocol='https:'
    document.documentElement={hasAttribute:n=>n==='data-hosted'}
    globalThis.fetch=async()=>new Response('Sign in',{headers:{'content-type':'text/html'}})
    go('tutor');boot()`)
  run("chat.draft='Keep this';tutorModes()")
  assert.match(nodes['#dialog'].innerHTML,/Sign in with ChatGPT/)
  assert.match(nodes['#dialog'].innerHTML,/return_to=%2F%23tutor/)
  assert.match(nodes['#dialog'].innerHTML,/Retry connection/)
  await run(`let checks=0;$('#dialog').querySelector=()=>true
    globalThis.fetch=async url=>{if(url==='/api/tutor')checks++;return Response.json({service:'lingobeat',ai:true})}
    actions['check-cloud']()`)
  assert.equal(run('checks'),1)
  assert.equal(run("chat.draft"),'Keep this')
  assert.match(nodes['#dialog'].innerHTML,/data-id="server"/)
  assert.doesNotMatch(nodes['#dialog'].innerHTML,/Sign in with ChatGPT/)
  assert.equal(run('tutorMode'),'device')
  run("closeDialog();hasAI=hostedAI=false;go('music');actions['music-mode']()")
  assert.match(nodes['#dialog'].innerHTML,/return_to=%2F%23music/)
})
