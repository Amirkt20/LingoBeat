// Original interview sets, separate from the learner's account and chat history.
const Exam=(()=>{
  const intro="Good morning. What name should I call you? A nickname is fine."
  const packs=[
    {
      title:'People & skills',
      first:[intro,'Do you work, or are you a student?','What made you choose that field?','Which part of your week do you look forward to most?','Do you work better in the morning or in the evening?','Let’s talk about friends. How do you usually meet people?','What do you enjoy doing with your friends?','Is there a place you often go together?','Now, do you like trying new things?','What was the last new thing you tried?','Did you learn many practical skills as a child?','Which skill would make everyday life easier for you?'],
      topic:'Describe a person who taught you a useful skill.',
      cues:['Who the person was','What the skill was','How you practised it','Explain how it changed something in your life.'],
      follow:'Have you passed that skill on to anyone else?',
      third:['Let’s discuss education. How do adults learn differently from children?','What makes a practical lesson effective?','Can someone be highly skilled but a poor teacher? Why?','Should schools give more time to practical skills?','What might they have to give up to make room for that?','Whose responsibility is it to retrain people when jobs change?','How could technology make learning less equal?','How do you think teaching will change over the next twenty years?']
    },
    {
      title:'Places & cities',
      first:[intro,'What kind of place do you live in?','What can you see from your window?','Is your neighbourhood quiet at night?','What would you improve about the area?','Let’s talk about walking. How much do you walk in a normal week?','Did you walk to school when you were younger?','Do you prefer to walk alone or with company?','Now, do you take many photographs?','When did you last take a photo outside?','What do you normally do with your photographs?','Do you like seeing old pictures of your town?'],
      topic:'Describe a public place where you like to spend time.',
      cues:['Where it is','When you first went there','What people do there','Explain why you enjoy spending time there.'],
      follow:'Would you like to visit that place more often?',
      third:['What makes a public space welcoming for different generations?','Why might a new park be unpopular with local residents?','How could planners involve more people in their decisions?','Should public museums always be free?','Who should pay to maintain historic places?','How can a city attract visitors without making life difficult for residents?','Do people still need places to meet when they can connect online?','What will public spaces look like in the future?']
    },
    {
      title:'Technology & choices',
      first:[intro,'What does an ordinary weekday look like for you?','Which part of your daily routine is most important?','Do you plan ahead or make decisions on the day?','How have your weekends changed in recent years?','Let’s talk about shopping. Do you enjoy it?','How do you decide what to buy?','Do you keep things for a long time?','Now, how often do you send voice messages?','Which is easier for you, a text message or a call?','Do you switch your phone off at certain times?','What piece of technology would you like to try?'],
      topic:'Describe a time you used technology to solve a problem.',
      cues:['What the problem was','What you used','What steps you took','Explain how you felt about the result.'],
      follow:'Would you use the same solution again?',
      third:['In what ways can technology make everyday decisions harder?','Why do people sometimes trust advice from a machine?','When is human judgement especially important?','Should businesses offer alternatives to digital services?','What can be done for people who lack digital skills?','What effects does frequent replacement of devices have on society?','Who should be responsible for making products last longer?','Could future generations become less independent? Why?']
    },
    {
      title:'Travel & the environment',
      first:[intro,'What is your hometown like?','What do people especially enjoy doing there?','Has it changed much since you were younger?','Would you recommend it to a visitor?','Let’s talk about transport. How do you get around most days?','Do you enjoy long journeys?','What do you usually do on a train?','Now, do you prefer warm weather or cool weather?','How does the weather affect your plans?','Do you check the forecast before going out?','Where would you like to go on your next day off?'],
      topic:'Describe a journey that did not go as planned.',
      cues:['Where you were going','Who was with you','What happened along the way','Explain how you dealt with the situation.'],
      follow:'Would you make that journey again?',
      third:['Why do some travellers enjoy uncertainty while others avoid it?','How has navigation technology changed the way we travel?','Should cities spend more on railways or roads?','How might cheaper public transport change daily habits?','Is it fair to discourage people from flying?','Which communities might be affected by such a policy?','How could the travel industry protect natural areas?','Will travel have the same appeal in fifty years?']
    }
  ]
  const sections=[
    {part:1,label:'Introduction & interview',seconds:270,pace:37},
    {part:2,label:'Preparation',seconds:60},
    {part:2,label:'Individual long turn',seconds:120},
    {part:2,label:'Rounding off',seconds:30},
    {part:3,label:'Discussion',seconds:270,pace:64}
  ]
  let selected=0,x=null,loadError=''
  const finished=()=>x?.step===sections.length
  const pack=()=>packs[selected]
  const questions=step=>[pack().first,[pack().topic],[pack().topic],[pack().follow],pack().third][step]
  const current=()=>questions(x.step)[x.q]
  const label=()=>sections[x.step]
  function release(t){
    if(!t)return
    clearInterval(t.tick);clearTimeout(t.voiceLimit);t.turn++
    if(t.voice){t.voice.onend=t.voice.onerror=null;t.voice=null}
    window.speechSynthesis?.cancel()
    if(t.rec){t.rec.stop();t.rec=null}
    microphone.close(t.stream);t.stream=null
  }
  function leave(){
    const t=x
    x=null;loadError=''
    if(!t)return
    t.soundJob?.abort()
    release(t)
    for(const row of t.rows)if(row.url)URL.revokeObjectURL(row.url)
  }
  function active(t,turn){return x===t&&turn===t.turn&&!finished()}
  function introView(){
    const p=pack()
    return `<div class="speech-room"><section class="panel padded stack practice-source">
      <div class="eyebrow">${icon('Clock3',17)} TIMED MOCK · 12:30</div><h2 class="speech-quote">Three parts, one interview</h2>
      ${speechSelect('exam-pack','Question set',packs.map((v,i)=>[i,pad(i+1)+' · '+v.title]),selected)}
      ${fa('ممتحن سؤال‌ها رو می‌خونه. بعد از هر سؤال ضبط خودکار شروع می‌شه. برای رفتن به سؤال بعدی دکمهٔ پایان پاسخ رو بزن. برای حفظ حریم خصوصی از اسم مستعار استفاده کن.')}
      ${loadError?fa(loadError,'error'):''}
      ${btn('exam-start',icon('Mic',18)+'Start speaking test','primary')}
      ${btn('exam-text','Rehearse without microphone','subtle')}
      <p class="hint">Original practice set · ${p.first.length+p.third.length+2} prompts. No ID or personal details required. Recordings stay on your device until you leave.</p>
    </section>
    <section class="panel padded stack"><h2>Test format</h2>
      ${[['Interview','4:30','Answer questions about familiar topics.'],['Long turn','3:30','Prepare for 1 minute. Speak for up to 2 minutes and answer a brief follow-up.'],['Discussion','4:30','Explore wider issues related to the cue card.']].map(([n,s,d],i)=>`<div class="part-line"><b>${i+1}</b><div><h3>${n}</h3><p class="hint">${d}</p></div><strong>${s}</strong></div>`).join('')}
      ${fa('آزمون تمرینی و غیررسمیه. بعد از پایان به جواب‌هات گوش بده، مکث‌ها رو پیدا کن و در صورت تمایل برای بازخورد بیشتر متن رو به مربی بفرست.','hint')}
    </section></div>`
  }
  async function begin(text){
    if(x)return
    loadError=''
    const t=x={step:-1,q:0,turn:0,rows:[],text,notes:'',draft:'',shortened:false,manual:false}
    redraw()
    try{
      if(!text){
        if(!window.MediaRecorder)throw Error('این مرورگر امکان ضبط نداره. از تمرین بدون میکروفون استفاده کن.')
        const stream=await microphone.open()
        if(x!==t)return microphone.close(stream)
        t.stream=stream
        stream.getAudioTracks()[0].onended=()=>{if(x===t)suspend()}
      }
      t.start=Date.now()
      t.tick=setInterval(tick,200)
      section(0)
    }catch(error){if(t===x){leave();loadError=speechProblem(error);redraw()}}
  }
  function section(step){
    if(step>=sections.length)return complete()
    x.step=step;x.q=0;x.deadline=Date.now()+label().seconds*1000
    ask()
  }
  function cutVoice(t){
    clearTimeout(t.voiceLimit)
    if(t.voice){
      t.voice.onend=t.voice.onerror=null;t.voice=null
      window.speechSynthesis?.cancel()
    }
  }
  function ask(){
    const t=x,n=++x.turn
    t.answering=false;t.draft='';t.transition=false;t.endCheck=false
    t.autoNext=null
    if(t.step===1){redraw();tick();return}
    const say=t.step===2?'Please begin speaking now.':current()
    const speak=window.speechSynthesis
    if(!speak||!window.SpeechSynthesisUtterance){t.manual=true;return answer()}
    redraw();tick()
    if(!active(t,n))return
    const utter=t.voice=new window.SpeechSynthesisUtterance(say)
    utter.lang='en-GB';utter.rate=.96
    const next=()=>{if(active(t,n)&&t.voice===utter)answer()}
    utter.onend=next
    utter.onerror=()=>{t.manual=true;next()}
    t.voiceLimit=setTimeout(()=>{if(active(t,n)){t.manual=true;next()}},Math.max(4400,say.length*99+1300))
    try{speak.speak(utter)}catch{t.manual=true;next()}
  }
  function answer(){
    const t=x
    if(!t||t.transition||t.answering||t.step===1||finished())return
    cutVoice(t);t.answering=true
    if(t.step===2)t.deadline=Date.now()+120000
    if(!t.text){
      try{t.rec=microphone.capture(t.stream,()=>{if(x===t)suspend()})}
      catch{return suspend()}
    }
    t.responseStart=Date.now()
    const pace=label().pace
    if(pace&&t.q+1<questions(t.step).length){
      // Give a full answer window. Short answers advance immediately with the button.
      t.autoNext=Math.min(t.deadline,Date.now()+pace*1000)
    }
    redraw();tick()
  }
  function tick(){
    if(!x||x.transition||x.step<0||finished())return
    const now=Date.now(),left=Math.ceil((x.deadline-now)/1000)
    if(left<=0)return advance('deadline')
    if(x.autoNext&&now>=x.autoNext)return advance('auto')
    const clock=$('#exam-clock'),barEl=$('#exam-progress'),part=$('#answer-left')
    if(clock)clock.textContent=clockText(left)
    if(barEl)barEl.style.width=100*(1-left/label().seconds)+'%'
    if(part)part.textContent=x.autoNext?'Next question in '+clockText(Math.ceil((x.autoNext-now)/1000)):''
  }
  async function advance(how){
    const t=x
    if(!t||t.transition||t.step<0||finished())return
    t.transition=true;t.endCheck=false
    const token=++t.turn
    cutVoice(t)
    if(t.answering){
      const seconds=(Date.now()-t.responseStart)/1000
      const row={question:current(),part:label().part,step:t.step,text:t.draft.trim(),seconds,closed:how==='auto'}
      if(t.rec){
        const rec=t.rec;t.rec=null
        const data=await rec.stop()
        if(!active(t,token))return
        if(data?.size){row.file=data;row.url=URL.createObjectURL(data)}
        else row.issue='Recording unavailable'
      }
      if(!t.text||row.text)t.rows.push(row)
    }
    if(how==='end'||t.leaveNow){t.shortened=true;return complete()}
    const remains=(t.deadline-Date.now())/1000
    if(how==='section'&&remains>1)t.shortened=true
    if(!['deadline','section'].includes(how)&&remains>4&&t.q<questions(t.step).length-1){
      t.q++
      return ask()
    }
    if(remains>5&&[0,1,4].includes(t.step))t.shortened=true
    section(t.step+1)
  }
  function suspend(){
    if(!x||finished())return
    if(x.step<0){leave();redraw();return}
    x.shortened=x.leaveNow=true
    x.warning='ضبط به دلیل قطع میکروفون یا ترک صفحه پایان یافت. جواب‌هایی که ضبط شدن رو مرور کن.'
    clearInterval(x.tick);cutVoice(x)
    const stream=x.stream
    if(!x.transition)advance('end')
    if(x?.stream===stream){microphone.close(stream);x.stream=null}
  }
  function complete(){
    const t=x
    t.step=sections.length
    t.elapsed=(Date.now()-t.start)/1000
    release(t);t.transition=false
    redraw()
    if(!t.text&&t.rows.length)inspect(false)
  }
  async function inspect(transcribe){
    const t=x
    if(t.working)return
    if(transcribe)SpeechReview.clear()
    const rows=t.rows.filter(r=>r.file&&(transcribe?!r.text:!r.analysis))
    if(!rows.length)return
    t.soundJob?.abort();t.soundJob=null
    t.working=true;t.workingLabel='Reading answers…'
    const ticket=++t.turn
    redraw()
    for(const [i,row] of rows.entries()){
      if(t!==x||ticket!==t.turn)return
      const progress=s=>{
        if(t!==x||ticket!==t.turn)return
        t.workingLabel=(i+1)+' / '+rows.length+' · '+s
        const slot=$('#exam-working')
        if(slot)slot.textContent=t.workingLabel
      }
      try{
        const pcm=await AudioLab.decode(row.file,progress)
        if(t!==x||ticket!==t.turn)return
        row.analysis=Acoustics.timing(pcm);row.issue=''
        if(transcribe){
          const result=await AudioLab.transcribe(pcm,progress,true)
          if(t!==x||ticket!==t.turn)return
          row.text=result.map(w=>w.text).join(' ')
        }
      }catch(e){
        row.issue=row.analysis?'Check your recording and type your answer.':speechProblem(e)
        if(transcribe&&['ENGINE','ASR-MODEL','ASR-RUN'].includes(e.code))break
      }
    }
    if(x===t&&ticket===t.turn){t.working=false;redraw()}
  }

  function running(){
    if(x.step<0)return `<div class="panel padded stack"><p role="status">Waiting for microphone access…</p>${btn('exam-cancel','Cancel','subtle')}</div>`
    const cue=x.step===1||x.step===2,prep=x.step===1
    const count=questions(x.step).length
    const status=prep?'Make notes':!x.answering?'Examiner speaking':x.text?'Type your answer':'Recording your answer'
    return `<section class="panel padded stack exam-now">
      <div class="section-head"><div class="eyebrow">PART ${label().part} · ${label().label.toUpperCase()}</div><b class="exam-clock" id="exam-clock">${clockText(label().seconds)}</b></div>
      <div class="bar"><span id="exam-progress"></span></div>
      <div class="exam-prompt stack"><p class="muted">${cue?'Cue card':'Question '+(x.q+1)} · ${esc(pack().title)}</p>
      <h2 class="speech-quote">${esc(current())}</h2>
      ${cue?`<ul>${pack().cues.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}
      ${prep?`<label>Private notes<textarea id="cue-notes" maxlength="850" rows="3" placeholder="Jot down a few keywords…" dir="auto">${esc(x.notes)}</textarea></label>`:x.step===2&&x.notes?`<p dir="auto" class="exam-notes">${esc(x.notes)}</p>`:''}
      ${x.answering&&x.text?`<label>Your answer<textarea rows="4" id="exam-answer" maxlength="3200"></textarea></label>`:''}
      <div class="section-head"><div class="voice-readout" role="status">${icon(x.answering&&!x.text?'Mic':'Clock3',17)} ${status}</div><span class="hint" id="answer-left"></span></div></div>
      ${x.manual?fa('صدای ممتحن در دسترس نبود. سؤال‌ها روی صفحه نمایش داده می‌شن.','hint'):''}
      <div class="row">${prep?btn('exam-section','Start speaking early','subtle'):x.answering?btn('exam-next',(count>1&&x.q<count-1?'Next question':'Finish answer')+icon('ArrowRight',18),'primary'):btn('exam-answer-now','Answer now','primary')}
      ${count>1?btn('exam-section','Skip to end of part','link'):''}</div>
      <div class="row">${x.endCheck?btn('exam-finish','End and review','danger')+btn('exam-continue','Keep going','subtle'):btn('exam-confirm','End test early','link')}</div>
    </section>`
  }
  function payload(){
    const turns=x.rows.filter(r=>r.text.trim()).map(r=>({part:r.part,question:r.question,answer:r.text.trim().slice(0,3200),
      seconds:r.analysis?+r.analysis.seconds.toFixed(2):null,pauses:r.analysis?r.analysis.pauses.length:null}))
    // Fit UTF-8 and JSON overhead while keeping every answer and the longer cue-card response.
    let budget=18000
    while(JSON.stringify(turns).length>22100||new Blob([JSON.stringify(turns)]).size>45000){
      budget=Math.floor(budget*.85)
      if(!budget)break
      const sum=turns.reduce((n,r)=>n+(r.part===2?3:1),0)
      for(const row of turns)row.answer=row.answer.slice(0,Math.max(1,Math.floor(budget*(row.part===2?3:1)/sum)))
    }
    return {mode:'exam',timed:!x.shortened&&!x.text,turns}
  }
  function soundSummary(row){
    if(!row.phones)return ''
    return Room.compare(row.phones,row.goal,true)
  }
  async function checkSounds(i,button){
    const t=x,row=t.rows[i],slot=$('#exam-sounds-'+i)
    if(!row.file||t.working||!slot)return
    if(!row.text.trim())return toast('اول متن چیزی که گفتی رو کامل کن.')
    if(t.soundJob)return toast('بررسی ضبط قبلی هنوز تموم نشده.')
    const controller=t.soundJob=new AbortController()
    const emit=s=>{if(x===t&&controller===t.soundJob)slot.textContent=s}
    button.disabled=true
    try{
      emit('Reading dictionary…')
      const words=await PronunciationLexicon.get(controller.signal)
      if(controller.signal.aborted)return
      const goal=PronunciationLexicon.lookup(row.text,words)
      const pcm=await AudioLab.decode(row.file,emit)
      if(controller.signal.aborted)return
      const phones=await Acoustics.recognize(pcm,emit,controller.signal)
      if(controller.signal.aborted||x!==t)return
      row.goal=goal;row.phones=phones
      slot.innerHTML=soundSummary(row)
    }catch(e){emit(speechProblem(e))}
    finally{button.disabled=false;if(controller===t.soundJob)t.soundJob=null}
  }
  function criteria(){
    const replies=x.rows.filter(r=>r.text.trim())
    const m=Acoustics.metrics(x.rows),long=x.rows.find(r=>r.step===2)
    const evidence=replies.map(r=>r.text).join(' ').toLowerCase()
    const links=evidence.match(/\b(?:because|however|for example|in contrast|although|as a result|for instance|whereas|on the other hand)\b/g)||[]
    const complex=evidence.match(/\b(?:unless|if|which|who|even though|although|while|when|since|whereas)\b/g)||[]
    const c=[
      ['Fluency & coherence',long?'Long turn · '+clockText(long.seconds)+' / 02:00':'Long turn not completed',
        long?.seconds<60?'در بخش دوم یک مثال مشخص بیار و نتیجه‌اش رو توضیح بده تا دست‌کم یک دقیقه پیوسته حرف بزنی.':links.length?'یک جواب رو دوباره گوش بده. بررسی کن که مثال واقعاً دلیل اصلیت رو روشن کرده باشه.':'یک نظر بگو، دلیلش رو توضیح بده و با یک مثال به هم وصلشون کن.'],
      ['Lexical resource',replies.length?m.unique+' distinct words in '+m.words+' words':'Transcript needed for word counts',
        'یک کلمهٔ کلی از جوابت رو با عبارت دقیق‌تری جایگزین کن. تنوع کلمات به‌تنهایی معیار سطح نیست.'],
      ['Grammatical range & accuracy',replies.length?new Set(complex).size+' different clause markers':'Review one answer at a time',
        complex.length?'یکی از جمله‌های چندبخشی رو پیدا کن. زمان فعل‌ها و هماهنگی فاعل و فعل رو بررسی کن.':'دو جملهٔ کوتاه رو با یک عبارت شرطی یا زمانی به هم وصل کن.'],
      ['Pronunciation',x.text?'No audio in text rehearsal':'Replay each response below',
        'روی واژه‌های کلیدی تأکید کن. اگر یک کلمه نامفهوم بود، بخش کوتاهش رو دوباره گوش بده. برای مقایسهٔ آوایی بعد از مرور به تمرین تلفظ برو.']
    ]
    return c.map(([title,sub,tip])=>`<div class="speech-tip"><h3>${title}</h3><span class="hint">${esc(sub)}</span>${fa(tip,'hint')}</div>`).join('')
  }
  function results(){
    const rows=x.rows
    const responseCount=n=>n+(n===1?' response':' responses')
    const transcribable=rows.some(r=>r.file&&!r.text)
    return `<div class="stack"><div class="panel padded stack">
      <div class="section-head"><div><p class="eyebrow">${x.text?'TEXT REHEARSAL':x.shortened?'SHORTENED MOCK':'TIMED MOCK'} · ${clockText(x.elapsed)}</p><h2>Speaking review</h2></div>
        ${btn('exam-restart','New test','subtle')}</div>
      ${x.warning?fa(x.warning,'error'):''}
      <p class="muted">${responseCount(rows.length)} · ${esc(pack().title)} · Unofficial practice, no certified band score.</p>
      ${[1,2,3].map(part=>`<div class="exam-summary"><b>Part ${part}</b><span>${responseCount(rows.filter(r=>r.part===part).length)}</span><strong>${clockText(rows.filter(r=>r.part===part).reduce((s,r)=>s+r.seconds,0))}</strong></div>`).join('')}
      ${x.working?`<div class="row"><p role="status" id="exam-working">${esc(x.workingLabel)}</p>${btn('exam-stop-work','Stop','link')}</div>`:
        transcribable?`${btn('exam-transcribe','Transcribe answers on device','subtle')}${fa('بار اول مدل گفتار دانلود می‌شه. قبل از بازخورد، متن جواب‌هات رو بررسی کن.','hint')}`:''}
      </div>
      ${rows.length?`<div class="speech-room"><article class="panel padded stack"><h2>Four criteria</h2><div class="stack" id="exam-criteria">${criteria()}</div></article>
        <article class="panel padded stack"><h2>Speech patterns</h2><div class="stack" id="exam-pace">${paceCard(rows)}</div>
          <div id="exam-ai">${x.working?'':SpeechReview.view()}</div>
          ${fa('اینا سرنخ‌های تمرینی هستن. برای بازخورد آنلاین، اگر متن خیلی طولانی باشه از ابتدای هر جواب استفاده می‌شه.','hint')}</article></div>
        <section class="panel padded stack"><h2>Review your answers</h2>
        ${rows.map((r,i)=>`<details class="exam-row" ${i===0?'open':''}><summary>${i+1}. ${esc(r.question)} <span class="hint"> · ${clockText(r.seconds)}</span></summary>
          <div class="stack">${r.url?`<audio src="${esc(r.url)}" preload="none" controls playsinline></audio>`:''}
            ${r.issue?`<p class="hint" dir="auto">${esc(r.issue)}</p>`:''}
            ${r.analysis?`<span class="hint">${r.analysis.pauses.length} pauses · ${r.analysis.seconds.toFixed(1)} s speech window</span>`:''}
            <label>Transcript<textarea data-exam-row="${i}" maxlength="3200" rows="3" ${x.working?'disabled':''}>${esc(r.text)}</textarea></label>
            ${!x.working&&r.file&&r.analysis?.duration<=12?`<div class="stack">
              ${btn('exam-sounds',icon('AudioLines',16)+'Check these sounds','subtle',i)}
              ${fa('برای جواب‌های کوتاه، تا ۱۸ کلمه رو با تلفظ آمریکایی مقایسه کن. بار اول حدود ۱۲۷ مگابایت به همراه ابزار اجرا دانلود می‌شه.','hint')}
              <div id="exam-sounds-${i}" dir="auto">${soundSummary(r)}</div></div>`:''}
            ${!x.working?btn('exam-keep',icon('Bookmark',16)+'Save answer to notebook','link',i):''}
          </div></details>`).join('')}
          ${fa('با خروج از این صفحه صدا و متن جواب‌ها پاک می‌شن.','hint')}</section>`:''}</div>`
  }
  function view(){
    return heading('IELTS Speaking',x&&!finished()?'':'A timed interview with a spoken examiner.')+(x&&!finished()?'':speakingTabs())+(!x?introView():finished()?results():running())
  }
  document.addEventListener('change',e=>{if(e.target.id==='exam-pack'&&!x){selected=+e.target.value;redraw()}})
  document.addEventListener('input',e=>{
    if(!x)return
    if(e.target.id==='exam-answer')x.draft=e.target.value
    if(e.target.id==='cue-notes')x.notes=e.target.value
    if(e.target.dataset?.examRow!==undefined&&finished()){
      const id=+e.target.dataset.examRow
      const row=x.rows[id]
      x.soundJob?.abort();x.soundJob=null
      row.phones=null;row.text=e.target.value
      const box=$('#exam-sounds-'+id)
      if(box)box.innerHTML=''
      SpeechReview.clear()
      $('#exam-pace').innerHTML=paceCard(x.rows)
      $('#exam-criteria').innerHTML=criteria()
      $('#exam-ai').innerHTML=SpeechReview.view()
    }
  })
  Object.assign(actions,{
    'exam-sounds':checkSounds,
    'exam-keep':i=>{
      const r=x.rows[i]
      if(!r.text.trim())return toast('اول متن پاسخ رو کامل کن.')
      editNote({en:r.text.slice(0,1200),memo:r.question+'\n'+r.text.slice(1200)},'IELTS')
    },
    'exam-start':()=>begin(false),'exam-text':()=>begin(true),'exam-answer-now':answer,
    'exam-cancel':()=>{leave();redraw()},'exam-next':()=>advance('next'),'exam-section':()=>advance('section'),
    'exam-confirm':()=>{x.endCheck=true;redraw();const field=$('#exam-answer');if(field)field.value=x.draft;tick()},
    'exam-continue':()=>{x.endCheck=false;redraw();const field=$('#exam-answer');if(field)field.value=x.draft;tick()},
    'exam-finish':()=>advance('end'),'exam-transcribe':()=>inspect(true),
    'exam-stop-work':()=>{x.turn++;x.working=false;redraw()},
    'exam-restart':()=>{leave();SpeechReview.clear();redraw()}
  })
  return {leave,suspend,finished,payload,view}
})()
views.ielts=Exam.view
