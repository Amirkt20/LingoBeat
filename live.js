// WebRTC carries audio in both directions. Only session negotiation uses our server.
const Live=(()=>{
  let call,problem='',last='',log=[],topic=0,voice='marin'
  const voices=['Marin','Cedar','Coral','Ash'].map(s=>[s.toLowerCase(),s])
  const active=()=>!!call
  const send=(c,event)=>{if(c.dc?.readyState==='open')c.dc.send(JSON.stringify(event))}
  function stop(message='',paint=true){
    const c=call
    if(!c)return
    call=null
    clearTimeout(c.timeout);clearTimeout(c.gap);clearInterval(c.timer)
    c.abort.abort()
    microphone.close(c.stream)
    if(c.audio){c.audio.pause();c.audio.srcObject=null;c.audio.remove()}
    c.dc?.close()
    c.peer?.close()
    if(c.started)last='Call ended · '+clockText((Date.now()-c.started)/1000)
    problem=message
    log=log.filter(t=>t.text)
    if(paint&&screenId==='live')redraw()
  }
  function payload(){
    let question=''
    const turns=[]
    for(const t of log){
      if(!t.user)question=t.text.slice(0,200)
      else if(t.text)turns.push({part:0,question,answer:t.text.slice(0,500),seconds:null,pauses:null})
    }
    return {mode:'live',timed:false,turns:turns.slice(-20)}
  }
  function captions(){
    const name=Coach.current().name
    return log.length?log.map((t,i)=>`<div class="caption-turn ${t.user?'mine':''}"><small>${esc(t.user?'You':name)}${t.cut?' · interrupted':''}</small><p>${esc(t.text||'…')}</p>
      ${!call?btn('live-keep',icon('Bookmark',14)+'Save','link',i)+btn('live-pronounce','Practise aloud','link',i):''}</div>`).join(''):
      '<p class="hint">Your conversation will appear here. Captions can miss words.</p>'
  }
  function update(c){
    if(c!==call)return
    const stage=$('#rtc-stage'),stateEl=$('#rtc-status'),lines=$('#rtc-captions'),cut=$('[data-do="live-cut"]')
    if(!stage||!stateEl)return
    const speaking=c.playing||c.generating
    stage.setAttribute('data-phase',c.playing?'speaking':c.started&&!c.muted?'listening':'idle')
    stateEl.textContent=c.waiting?'Reconnecting…':c.blocked?'Tap to hear your tutor':!c.started?'Connecting…':c.playing?'Speaking':c.hearing?'Listening to you':c.generating?'Thinking…':c.muted?'Microphone off':'Your turn'
    if(cut)cut.disabled=!speaking
    const resume=$('[data-do="live-resume"]')
    if(resume)resume.hidden=!c.blocked
    const note=$('#rtc-caption-note')
    if(note)note.textContent=c.captionProblem?'Learner captions unavailable. Voice remains active.':''
    if(lines){lines.innerHTML=captions();lines.scrollTop=lines.scrollHeight}
  }
  function markCut(c){
    const id=c.response
    if(id)c.cancelled.add(id)
    const t=log.find(x=>!x.user&&x.id===id)
    if(t)t.cut=true
    c.generating=c.playing=false
  }
  function interrupt(){
    const c=call
    if(!c||(!c.generating&&!c.playing))return
    if(c.audio)c.audio.muted=true
    if(c.generating)send(c,{type:'response.cancel',...(c.response?{response_id:c.response}:{})})
    send(c,{type:'output_audio_buffer.clear'})
    markCut(c)
    update(c)
  }
  function turn(user,id){
    let t=log.find(x=>x.user===user&&x.id===id)
    if(!t){t={user,id,text:''};log.push(t)}
    return t
  }
  function event(c,e){
    if(c!==call)return
    const id=e.response_id||e.response?.id||c.response
    switch(e.type){
      case 'input_audio_buffer.speech_started':
        if(c.playing||c.generating){if(c.audio)c.audio.muted=true;markCut(c)} // server VAD cancels and truncates its buffer
        c.hearing=true
        if(e.item_id&&!c.captionProblem)turn(true,e.item_id)
        break
      case 'input_audio_buffer.speech_stopped':
        c.hearing=false
        break
      case 'input_audio_buffer.committed':
        if(!c.captionProblem)turn(true,e.item_id)
        break
      case 'conversation.item.input_transcription.completed':
      case 'conversation.item.input_audio_transcription.completed':
        turn(true,e.item_id).text=(e.transcript||'').trim()
        break
      case 'conversation.item.input_audio_transcription.failed':
        log=log.filter(t=>t.id!==e.item_id)
        toast('متن این بخش قابل تشخیص نبود.')
        break
      case 'response.created':
        c.response=id;c.generating=true
        if(c.audio)c.audio.muted=false
        break
      case 'output_audio_buffer.started':
        if(!c.cancelled.has(id))c.playing=true
        break
      case 'output_audio_buffer.cleared':
      case 'output_audio_buffer.stopped':
        if(!id||id===c.response)c.playing=false
        break
      case 'response.output_audio_transcript.delta':
      case 'response.output_audio_transcript.done':
        if(!c.cancelled.has(id)){
          const t=turn(false,id)
          t.text=e.transcript??(t.text+(e.delta||''))
        }
        break
      case 'response.done':
        if(c.response===id)c.generating=false
        if(e.response.status==='failed')return serviceFailure(e.response.status_details?.error?.code)
        break
      case 'error':
        if(e.error?.event_id==='enable_captions'&&!/credit|quota|balance|billing/.test(e.error?.code||'')){
          c.captionProblem=true
          log=log.filter(t=>t.text||!t.user)
          break
        }
        if(['response_cancel_not_active','output_audio_buffer_not_active','conversation_already_has_active_response'].includes(e.error?.code))return
        return serviceFailure(e.error?.code)
      default:return
    }
    update(c)
  }
  function serviceFailure(code){
    stop(/quota|credit|billing|balance/.test(code||'')?'اعتبار اوپن‌ای‌آی تموم شده. بعد از شارژ دوباره تماس بگیر.':'سرویس تماس در دسترس نیست. کمی بعد دوباره امتحان کن.')
  }
  async function audioPlay(c){
    if(c!==call||!c.audio)return
    try{await c.audio.play();c.blocked=false}catch{c.blocked=true}
    update(c)
  }
  async function start(){
    if(call||!speechOnline())return
    if(!window.RTCPeerConnection)return toast('برای تماس زنده از سافاری یا کروم به‌روز استفاده کن.')
    AudioLab.cancel();SpeechReview.clear()
    const c=call={abort:new AbortController(),cancelled:new Set(),muted:false}
    const {name,persona,style,feedback,rate:speed}=Coach.current()
    problem=last='';log=[]
    redraw()
    c.timeout=setTimeout(()=>{if(c===call)stop('اتصال طول کشید. اینترنت و دسترسی میکروفون رو بررسی کن.')},32000)
    try{
      const stream=await microphone.open()
      if(c!==call)return microphone.close(stream)
      c.stream=stream
      const peer=c.peer=new RTCPeerConnection()
      const audio=c.audio=document.createElement('audio')
      audio.autoplay=true;audio.setAttribute('playsinline','');audio.hidden=true
      document.body.appendChild(audio)
      peer.ontrack=({streams,track})=>{
        if(c!==call)return
        audio.srcObject=streams[0]||new MediaStream([track])
        audioPlay(c)
      }
      const lost=()=>{if(c===call)stop('تماس قطع شد. برای ادامه دوباره تماس بگیر.')}
      peer.onconnectionstatechange=()=>{
        if(c!==call)return
        if(['failed','closed'].includes(peer.connectionState))return lost()
        c.waiting=peer.connectionState==='disconnected'
        clearTimeout(c.gap)
        if(c.waiting)c.gap=setTimeout(lost,7000)
        update(c)
      }
      const track=stream.getAudioTracks()[0]
      track.onended=lost
      peer.addTrack(track,stream)
      const dc=c.dc=peer.createDataChannel('oai-events')
      dc.onmessage=({data})=>{if(c===call){try{event(c,JSON.parse(data))}catch{lost()}}}
      dc.onclose=dc.onerror=lost
      dc.onopen=()=>{
        if(c!==call)return
        clearTimeout(c.timeout);c.started=Date.now()
        redraw();update(c)
        c.timer=setInterval(()=>{
          if(call!==c)return
          const elapsed=(Date.now()-c.started)/1000
          if(elapsed>=600)return stop('زمان این تماس تموم شد. برای ادامه می‌تونی تماس تازه بگیری.')
          const counter=$('#rtc-time')
          if(counter)counter.textContent=clockText(elapsed)+' / 10:00'
        },500)
        // Enable the optional ASR independently. Unsupported captions must not block speech.
        send(c,{type:'session.update',event_id:'enable_captions',session:{type:'realtime',audio:{input:{transcription:{model:'gpt-transcribe',languages:['en']}}}}})
        send(c,{type:'response.create',response:{instructions:'As the configured English tutor, greet the learner briefly and ask one natural opening question about '+course.scenarios[topic][0]+'.'}})
      }
      const offer=await peer.createOffer()
      if(c!==call)return
      await peer.setLocalDescription(offer)
      if(c!==call)return
      const answer=await speechRequest('realtime',{sdp:offer.sdp,level:state.level,topic:course.scenarios[topic][0],profile:{name,persona,style},feedback,speed,voice},c.abort,24000)
      if(c===call)await peer.setRemoteDescription({type:'answer',sdp:answer.sdp})
    }catch(e){
      if(c===call)stop(/[\u0600-\u06ff]/.test(e.message)?e.message:'تماس برقرار نشد. اینترنت، مرورگر و دسترسی میکروفون رو بررسی کن.')
    }
  }
  function view(){
    const profile=Coach.current(),online=speechOnline()
    return heading('Live conversation','Speak naturally. Jump in whenever you want.')+speakingTabs()+`<div class="talk-layout live-layout">
      <section class="panel stage" id="rtc-stage" data-phase="idle">
        <div class="coach-card"><div class="stage-face">${Coach.portrait(profile)}</div>
          <div class="coach-info"><h2 dir="auto">${esc(profile.name)}</h2><p class="muted">${Coach.styles[profile.style]} · ${state.level}</p>
          <div class="voice-readout"><span class="soundwave" aria-hidden="true">${'<i></i>'.repeat(5)}</span><span id="rtc-status" role="status">${call?'Connecting…':esc(last||'AI voice')}</span></div></div>
          ${!call?btn('create-coach',icon('SlidersHorizontal',16)+'Customize','subtle customize'):''}
        </div>
        <div class="stack full rtc-controls">
        ${call?`<span class="rtc-time" id="rtc-time">00:00 / 10:00</span>
          ${call.started?`${btn('live-resume','Enable sound','primary','',call.blocked?'':'hidden')}
          ${btn('live-cut',icon('AudioLines',18)+'Interrupt tutor','primary','','disabled')}`:''}
          <div class="row">${call.started?btn('live-mute',icon('MicOff',17)+'Mute','subtle'):''}
          ${btn('live-end',icon('X',17)+(call.started?'End call':'Cancel'),'danger')}</div>`:
          `<div class="rtc-select">${speechSelect('live-topic','Topic',course.scenarios.map(([s],i)=>[i,s]),topic)}${speechSelect('live-voice','Voice',voices,voice)}</div>
          ${online?btn('live-start',icon('AudioLines',20)+'Start live call','primary'):speakingAccess()}
          ${problem?fa(problem,'error')+btn('go','Use on-device chat','link','tutor'):''}`}
        </div>
        ${fa('تماس زنده صدا و تنظیمات مربی رو به اوپن‌ای‌آی می‌فرسته و از اعتبارت کم می‌کنه. هر تماس تا ۱۰ دقیقه است.','hint')}
      </section>
      <section class="panel padded stack live-log"><div class="section-head"><h2>Live captions</h2>${!call&&log.length?btn('live-clear','Clear','link'):''}</div>
        <span id="rtc-caption-note" class="hint"></span><div id="rtc-captions" role="log">${captions()}</div>
        ${!call&&payload().turns.length&&profile.feedback!=='off'?SpeechReview.view():''}
        ${fa('برای قطع حرف مربی شروع به صحبت کن یا دکمهٔ قطع صحبت رو بزن. برای جلوگیری از برگشت صدا، هدفون بهتره. با خروج از صفحه تماس بسته می‌شه و متن پاک می‌شه.','hint')}
      </section></div>`
  }
  document.addEventListener('change',e=>{
    if(call)return
    if(e.target.id==='live-topic')topic=+e.target.value
    if(e.target.id==='live-voice')voice=e.target.value
  })
  Object.assign(actions,{
    'live-keep':i=>editNote({en:log[i].text.slice(0,1200),memo:log[i].text.slice(1200)},'Live'),
    'live-pronounce':i=>{
      const line=log[i].text.split(/[.!?]\s/)[0]
      showDialog('Practise this line?',fa('با ورود به تمرین تلفظ، متن تماس پاک می‌شه. عبارت‌های مهم رو اول ذخیره کن. اولین جمله تا ۱۸ کلمه وارد می‌شه.')+btn('live-line', 'Open pronunciation','primary',line))
    },
    'live-line':line=>{go('pronunciation');Room.practice(line)},
    'live-start':start,'live-end':()=>stop(),'live-cut':interrupt,
    'live-resume':()=>call&&audioPlay(call),
    'live-clear':()=>{log=[];last='';SpeechReview.clear();redraw()},
    'live-mute':(_,button)=>{
      if(!call?.stream)return
      call.muted=!call.muted
      call.stream.getAudioTracks()[0].enabled=!call.muted
      button.innerHTML=icon(call.muted?'Mic':'MicOff',17)+(call.muted?'Unmute':'Mute')
      update(call)
    }
  })
  return {active,stop,payload,view,clear(){log=[];last=problem=''}}
})()
views.live=Live.view
