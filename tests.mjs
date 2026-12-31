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
  const nodes={},store={},listeners={}
  function node(selector){
    if(selector==='#track')return null
    return nodes[selector]??={innerHTML:'',style:{},open:false,showModal(){this.open=true},close(){this.open=false},setAttribute(){},addEventListener(){},classList:{add(){},remove(){}},focus(){},scrollTo(){}}
  }
  const context=createContext({
    console,crypto,AbortController,AbortSignal,Blob,Response,ReadableStream,location:{hash:'',protocol:'file:'},history:{pushState(a,b,x){context.location.hash=x}},
    document:{querySelector:node,querySelectorAll:()=>[],addEventListener(name,fn){(listeners[name]??=[]).push(fn)},
      emit(name,target){for(const fn of listeners[name]||[])fn({target})}},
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
  for(const view of ['library','films','games','lessons','cards','music','tutor','live','pronunciation','fluency','ielts','notes','progress','settings','home']){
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

import Acoustics from './acoustics.js'
const rtcInput={profile:conversationInput.profile,voice:'marin',feedback:'now',speed:.92,level:'B1',topic:'Everyday life',
  sdp:'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=fingerprint:sha-256 12:34\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n'}
test('WebRTC negotiation pins the voice API, validates audio-only offers and never returns a key',async()=>{
  for(const other of [{sdp:''},{speed:-3},{voice:'clone'},{model:'other'},{sdp:rtcInput.sdp+'m=video 9\r\n'},{profile:{...rtcInput.profile,extra:1}}])
    assert.equal(validTask('realtime',{...rtcInput,...other}),false)
  const result=await modelResult('realtime',rtcInput,'test-only',async(url,init)=>{
    assert.equal(url,'https://api.openai.com/v1/realtime/calls')
    assert.equal(init.headers.Authorization,'Bearer test-only')
    assert.equal(init.body.get('sdp'),rtcInput.sdp)
    const s=JSON.parse(init.body.get('session'))
    assert.equal(s.model,'gpt-realtime-2.1-mini')
    assert.equal(s.audio.input.turn_detection.interrupt_response,true)
    assert.equal(s.audio.input.turn_detection.type,'semantic_vad')
    assert.equal(s.audio.output.voice,'marin')
    assert.equal(s.audio.input.turn_detection.create_response,true)
    assert.match(s.instructions,/Maya/)
    return new Response('v=0\r\nm=audio 9\r\n')
  })
  assert.deepEqual(result,{sdp:'v=0\r\nm=audio 9\r\n'})
  await assert.rejects(modelResult('realtime',rtcInput,'test-only',async()=>Response.json({error:{code:'credit_balance_exhausted',message:'test-only'}},{status:429})),e=>e.code==='balance'&&!e.message.includes('test-only'))
})
test('real-time startup requires sign-in and limits extra requests even with a valid session',async t=>{
  const {request}=await setup(t,async(kind)=>({kind}))
  assert.equal((await request('/api/realtime',rtcInput)).status,401)
  const r=await request('/api/register',{username:'rtc_learner',password:'Example_password_123'})
  const cookie=r.headers.get('set-cookie')
  for(let i=0;i<3;i++)assert.equal((await request('/api/realtime',rtcInput,cookie)).status,200)
  assert.equal((await request('/api/realtime',rtcInput,cookie)).status,429)
})
test('hosted audio negotiation enforces identity and protected aggregate counters',async()=>{
  const counts={}
  const env={DB:{prepare(){return {bind(slot,t,max){return {first(){counts[slot]=(counts[slot]||0)+1;return counts[slot]<=max}}}}}},OPENAI_API_KEY:'fake'}
  const call=(user,origin='https://unit.example')=>tutorEndpoint(new Request('https://unit.example/api/realtime',{method:'POST',
    headers:{origin,'content-type':'application/json','oai-authenticated-user-id':user},body:JSON.stringify(rtcInput)}),env,
    async kind=>{assert.equal(kind,'realtime');return {sdp:'answer'}})
  assert.equal((await call('')).status,401)
  assert.equal((await call('owner','https://other.example')).status,403)
  for(let i=0;i<3;i++)assert.deepEqual(await (await call('owner')).json(),{sdp:'answer'})
  assert.equal((await call('owner')).status,429)
  assert.equal(counts['live-day'],3)
})
test('review accepts only transcript evidence, removes invented quotations and rejects audio fields',async()=>{
  const input={mode:'exam',timed:true,turns:[{part:2,question:'Who taught you?',answer:'My friend teach me.',pauses:4,seconds:30}]}
  const review={fluency:'شرح',vocabulary:'شرح',grammar:'شرح',pronunciation:'شرح',original:'a made-up quote',improved:'invented',explanation:'شرح',drill:'When?'}
  assert.equal(validTask('review',{...input,turns:[{...input.turns[0],file:'audio'}]}),false)
  assert.equal(validTask('review',{...input,turns:[]}),false)
  const mock=async(url,init)=>{
    const task=JSON.parse(init.body)
    assert.equal(task.store,false);assert.equal(task.text.format.strict,true)
    assert.equal(task.text.format.name,'review')
    return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(review)}]}]})
  }
  assert.equal((await modelResult('review',input,'fake',mock)).original,'')
  review.original='My friend teach me.'
  assert.deepEqual(await modelResult('review',input,'fake',mock),review)
})
test('acoustic analysis trims leading and trailing room tone, separates short gaps and measures only transcribed takes',()=>{
  const pcm=new Float32Array(16000*6)
  pcm.fill(.12,8000,40000);pcm.fill(.11,52000,84000)
  pcm.fill(.00001,56000,57500)
  const analysis=Acoustics.timing(pcm)
  assert.equal(analysis.pauses.length,1)
  assert.ok(Math.abs(analysis.pauses[0].length-.75)<.03)
  const m=Acoustics.metrics([{analysis,text:"Um I I don't know. Well, um, how are you?"},{analysis,text:''}])
  assert.equal(m.fillers,2);assert.equal(m.repeated,1);assert.equal(m.covered,1)
  assert.equal(m.pauses,2);assert.ok(m.articulation>m.wpm)
  assert.equal(Acoustics.metrics([{analysis,text:''}]).wpm,null)
  assert.throws(()=>Acoustics.timing(new Float32Array(48000)))
  assert.throws(()=>Acoustics.timing(new Float32Array(48000).fill(.2)))
})
test('phoneme CTC folds repeats, accepts timing blanks and aligns additions and omissions',()=>{
  const ids=[40,35,35,40,35,41,34,42],data=new Float32Array(ids.length*43)
  ids.forEach((v,i)=>data[43*i+v]=12)
  const heard=Acoustics.decodePhones({data,dims:[1,ids.length,43]})
  assert.deepEqual(heard.map(h=>h.p),['W','W','V'])
  assert.equal(heard[0].time,.02)
  const target=Acoustics.target(4,false)
  const other=Acoustics.target(4,true)
  assert.ok(Acoustics.align(target,other).edits>=3)
  assert.equal(Acoustics.align(target,target).matches,target.length)
  assert.equal(Acoustics.align(target,[]).edits,target.length)
  assert.equal(Acoustics.align(target,[{p:'SH'},...target]).edits,1)
  for(const [i,d] of Acoustics.drills.entries())for(const uk of [false,true]){
    const goal=Acoustics.target(i,uk)
    assert.ok(goal.every(g=>g.text&&Acoustics.ipa[g.p]))
    assert.equal(new Set(goal.map(g=>g.word)).size,d[1].split(' ').length)
  }
})
async function voiceHarness(){
  const h=await harness()
  h.run(`
    let returned,listener,cancelled=false,clock=10000,sent=[],openCalls=0,stops=0
    Date.now=()=>clock
    function setInterval(cb){listener=cb;return 7}
    function clearInterval(){cancelled=true}
    let micTrack={enabled:true,stop(){stops++}},inputStream={getTracks:()=>[micTrack],getAudioTracks:()=>[micTrack]}
    microphone.open=async()=>inputStream
    window.MediaRecorder=class{start(){this.state='recording'}stop(){this.state='inactive';this.ondataavailable({data:new Blob(['mock'])});this.onstop()}}
    var MediaRecorder=window.MediaRecorder
    let peer,channel,player
    document.body={appendChild(){}}
    document.createElement=()=>player={setAttribute(){},pause(){},remove(){},async play(){}}
    window.RTCPeerConnection=class{
      constructor(){peer=this}
      addTrack(t){this.track=t}
      createDataChannel(){return channel={readyState:'open',send(s){sent.push(JSON.parse(s))},close(){this.closed=true}}}
      createOffer(){return {sdp:'offer'}}
      setLocalDescription(){}
      setRemoteDescription(obj){this.remote=obj;channel.onopen()}
      close(){this.closed=true}
    }
    var RTCPeerConnection=window.RTCPeerConnection
    function emit(type,props={}){channel.onmessage({data:JSON.stringify({type,...props})})}
    var fetch=async(path,init)=>{openCalls++;returned=JSON.parse(init.body);return Response.json({sdp:'answer'})}
    hasAI=hostedAI=true;go('live')
  `)
  return h
}
test('live call responds to barge-in, supports a manual cut, ignores stale captions and closes media',async()=>{
  const {run,nodes}=await voiceHarness()
  await run("actions['live-start']()")
  assert.equal(run('peer.remote.sdp'),'answer')
  assert.equal(run('sent[0].type'),'session.update')
  assert.equal(run('returned.voice'),'marin')
  run(`emit('response.created',{response:{id:'r1'}});emit('output_audio_buffer.started',{response_id:'r1'})
    emit('response.output_audio_transcript.delta',{response_id:'r1',delta:'Good'})
    actions['live-cut']()
    emit('response.output_audio_transcript.done',{response_id:'r1',transcript:'Good morning, long speech'})
  `)
  assert.equal(run('sent.slice(2).map(s=>s.type).join()'),'response.cancel,output_audio_buffer.clear')
  assert.ok(run('player.muted'))
  assert.doesNotMatch(nodes['#rtc-captions'].innerHTML,/long speech/)
  run(`emit('response.created',{response:{id:'r2'}})
    emit('response.output_audio_transcript.delta',{response_id:'r2',delta:'What happened?'})
    emit('input_audio_buffer.speech_started',{item_id:'u1'})
    emit('input_audio_buffer.speech_stopped',{item_id:'u1'})
    emit('response.created',{response:{id:'r3'}})
    emit('response.output_audio_transcript.done',{response_id:'r3',transcript:'How did you get there?'})
    emit('conversation.item.input_audio_transcription.completed',{item_id:'u1',transcript:'I caught the train.'})
    actions['live-mute']('',{})
  `)
  assert.equal(run('micTrack.enabled'),false)
  assert.equal(run('player.muted'),false)
  assert.equal(run('Live.payload().turns[0].question'),'What happened?')
  assert.equal(run('Live.payload().turns[0].answer'),'I caught the train.')
  assert.equal(run('sent.length'),4)
  assert.match(nodes['#rtc-captions'].innerHTML,/interrupted/)
  run("go('fluency')")
  assert.equal(run('stops'),1);assert.ok(run('peer.closed&&channel.closed&&cancelled&&!Live.active()'))
  assert.equal(run('Live.payload().turns.length'),0)
})
test('rejected balance, 10-minute limit and late microphone permission clean up without redial',async()=>{
  const {run,nodes}=await voiceHarness()
  const pending=run("let wake;microphone.open=()=>new Promise(r=>wake=r);actions['live-start']()")
  run("actions['live-end']();wake(inputStream)")
  await pending
  assert.equal(run('stops'),1);assert.equal(run('openCalls'),0)
  await run("microphone.open=async()=>inputStream;actions['live-start']()")
  run('clock+=600000;listener()')
  assert.ok(run('!Live.active()'));assert.equal(run('stops'),2)
  await run(`fetch=async()=>{openCalls++;return Response.json({error:'اعتبار تموم شده',code:'balance'},{status:429})};actions['live-start']()`)
  assert.equal(run('openCalls'),2);assert.equal(run('stops'),3)
  assert.match(nodes['#view'].innerHTML,/اعتبار تموم شده/)
})
test('full IELTS rehearsal times all five intervals and keeps private notes out of the report',async()=>{
  const {run,nodes}=await voiceHarness()
  await run("go('ielts');actions['exam-text']()")
  assert.match(nodes['#view'].innerHTML,/INTRODUCTION/)
  for(const [sec,expect] of [[270,'PREPARATION'],[60,'INDIVIDUAL LONG TURN'],[120,'ROUNDING OFF'],[30,'DISCUSSION'],[270,'Speaking review']]){
    if(sec===60)run("document.emit('input',{id:'cue-notes',value:'private-keywords'})")
    else run("document.emit('input',{id:'exam-answer',value:'I learned to cook because my friend showed me.'})")
    run('clock+='+sec*1000+';listener()')
    assert.match(nodes['#view'].innerHTML,new RegExp(expect))
  }
  assert.equal(run('Exam.finished()'),true)
  assert.ok(run('cancelled'))
  assert.match(nodes['#view'].innerHTML,/12:30/)
  assert.match(nodes['#view'].innerHTML,/Four criteria/)
  assert.doesNotMatch(JSON.stringify(run('Exam.payload()')),/notes|url|blob|private-keywords/i)
  assert.equal(run('Exam.payload().turns.length'),4)
  assert.ok(validTask('review',run('Exam.payload()')))
})
test('IELTS recording waits for the examiner and ends safely when sent to background',async()=>{
  const {run,nodes}=await voiceHarness()
  run(`let spoken;window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}
    window.speechSynthesis={speak(u){spoken=u},cancel(){}}
    go('ielts')`)
  await run("actions['exam-start']()")
  assert.match(nodes['#view'].innerHTML,/Examiner speaking/)
  run("spoken.onend();clock+=7200")
  assert.match(nodes['#view'].innerHTML,/Recording your answer/)
  await run("actions['exam-next']()")
  assert.match(nodes['#view'].innerHTML,/Do you work/)
  run('Exam.suspend()')
  assert.equal(run('Exam.finished()'),true)
  assert.match(nodes['#view'].innerHTML,/SHORTENED MOCK/)
  assert.match(nodes['#view'].innerHTML,/blob:/)
  assert.ok(run('stops>=1&&cancelled'))
  run("go('tutor')")
  assert.equal(run('Exam.finished()'),false)
})

test('custom phrases use dictionary stress, never interpolate markup and count extra phones separately',async()=>{
  const example=Acoustics.lexicon.lookup("We think.",{we:'W IY1',think:'TH IH1 NG K'})
  assert.equal(example.filter(t=>t.stress).length,2)
  assert.equal(example[2].p,'TH')
  assert.throws(()=>Acoustics.lexicon.lookup('constructor',{}))
  assert.throws(()=>Acoustics.lexicon.lookup('go '.repeat(19),{go:'G OW1'}))
  assert.throws(()=>Acoustics.lexicon.lookup('a 5',{}))
  const {run,nodes}=await harness()
  run("go('pronunciation');Room.practice('We think.')")
  assert.match(nodes['#view'].innerHTML,/We think\./)
  const html=run(`Room.compare([{p:'HH'},...${JSON.stringify(example)}],${JSON.stringify(example)},true)`)
  assert.match(html,/6 matched · 1 different/)
  assert.match(html,/1 extra · 0 missing · 0 changed/)
  assert.doesNotMatch(html,/data-do="sound-slice"/)
  assert.match(html,/stressed/)
})
test('unavailable optional captions do not end audio and saved captions can go to the notebook or a drill',async()=>{
  const {run,nodes}=await voiceHarness()
  await run("actions['live-start']()")
  assert.equal(run("sent[0].session.audio.input.transcription.model"),'gpt-transcribe')
  run("emit('error',{error:{event_id:'enable_captions',code:'unsupported_parameter'}})")
  assert.equal(run('Live.active()'),true)
  assert.match(nodes['#rtc-caption-note'].textContent,/unavailable/)
  run(`emit('response.created',{response:{id:'r1'}})
    emit('response.output_audio_transcript.done',{response_id:'r1',transcript:'How are things? I hope you have a minute.'})
    actions['live-end']()
    actions['live-keep']('0')`)
  assert.match(nodes['#dialog'].innerHTML,/How are things/)
  run("actions['live-pronounce']('0');actions['live-line']('How are things')")
  assert.match(nodes['#view'].innerHTML,/How are things/)
  assert.equal(run('Live.payload().turns.length'),0)
})
test('exam short-answer analysis uses local PCM, aborts on edits, and excludes audio from the AI review',async()=>{
  const {run,nodes}=await voiceHarness()
  run(`AudioLab.decode=async()=>{let v=new Float32Array(40000);v.fill(.1,4000,30000);return v}
    PronunciationLexicon.get=async()=>({hello:'HH AH0 L OW1'})
    Acoustics.recognize=async()=>['HH','AH','L','OW'].map((p,i)=>({p,time:i*.1}))
    go('ielts')`)
  await run("actions['exam-start']()")
  await run("clock+=2500;actions['exam-finish']()")
  run("document.emit('input',{dataset:{examRow:'0'},value:'Hello'})")
  await run("actions['exam-sounds']('0',{})")
  assert.match(nodes['#exam-sounds-0'].innerHTML,/4 matched · 0 different/)
  assert.doesNotMatch(JSON.stringify(run('Exam.payload()')),/phones|goal|file|blob:|url/)
  run("document.emit('input',{dataset:{examRow:'0'},value:'Hello there'})")
  assert.equal(nodes['#exam-sounds-0'].innerHTML,'')
  assert.equal(run("Exam.payload().turns[0].answer"),'Hello there')
  run("go('home')")
})
