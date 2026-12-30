// A turn is either listening, waiting for the model, or playing speech.
// An explicit stop invalidates all callbacks, including delayed permission results.
const VoiceSession=(()=>{
  let seq=0,recognizer,speaker,recording,timer,silence,trigger,timeout,streamJob
  let phase='idle',live='',problem='',inCall=false,manual=false
  const recognition=()=>window.SpeechRecognition||window.webkitSpeechRecognition
  const voices=()=>Array.from(window.speechSynthesis?.getVoices?.()||[]).filter(v=>/^en[-_]/i.test(v.lang))
  function status(){return {phase,inCall,live,problem,manual:manual||!recognition()}}
  function change(next='',caption='',error=''){
    if(next)phase=next
    live=caption;problem=error
    if(screenId==='tutor')displayVoice()
  }
  function release(){
    ++seq
    clearTimeout(timer);clearTimeout(silence);clearTimeout(trigger);clearTimeout(timeout)
    if(recognizer){
      recognizer.onstart=recognizer.onresult=recognizer.onend=recognizer.onerror=null
      try{recognizer.abort()}catch{}
      recognizer=null
    }
    if(recording){recording.stop(true);recording=null}
    if(speaker){
      speaker.onstart=speaker.onend=speaker.onerror=null
      speaker=null;window.speechSynthesis?.cancel()
    }
    streamJob=null
  }
  function end(error=''){
    release()
    inCall=false
    change('idle','',error)
  }
  function active(ticket){
    return ticket===seq&&screenId==='tutor'&&!document.hidden&&!$('#dialog')?.open
  }
  function resume(ticket){
    if(inCall&&active(ticket)){
      change('next')
      trigger=setTimeout(()=>{if(active(ticket)&&inCall)listen()},360)
    }else change('idle')
  }
  function speak(text,opts=Coach.current(),preview=false){
    release()
    const ticket=seq
    const synth=window.speechSynthesis
    if(!synth||!window.SpeechSynthesisUtterance){
      const reason='پخش صدا در این مرورگر در دسترس نیست. از سافاری یا کروم استفاده کن.'
      if(preview)fail(Error(reason))
      end(reason);return
    }
    if(!preview)change('speaking')
    try{
      synth.cancel()
      const m=speaker=new window.SpeechSynthesisUtterance(text)
      const list=voices()
      const chosen=list.find(x=>x.voiceURI===opts.voice)||list.find(x=>/^Samantha|^Serena|^Ava|^Daniel/.test(x.name)&&x.localService)||list.find(x=>x.lang==='en-GB'&&x.localService)||list.find(x=>x.localService)||list[0]
      if(chosen)m.voice=chosen
      m.lang=chosen?.lang||'en-GB'
      m.rate=opts.rate
      m.onend=()=>{
        if(seq!==ticket)return
        clearTimeout(timeout);speaker=null
        if(!preview)resume(ticket)
      }
      m.onerror=()=>{
        if(seq!==ticket)return
        const msg='پخش صدا شروع نشد. دکمهٔ بلندگوی کنار جواب رو بزن یا صدای دیگری انتخاب کن.'
        end(msg)
        if(preview)fail(Error(msg))
      }
      timeout=setTimeout(()=>{if(seq===ticket)end('پخش صدا متوقف شد. روی بلندگوی کنار جمله بزن.')},Math.max(17000,text.length*190))
      synth.speak(m)
    }catch{end('صدا در دسترس نیست. از قسمت تنظیم مربی یک صدای دیگه انتخاب کن.')}
  }
  function pause(){release();inCall=false;phase='idle';live=problem=''}
  function listen(){
    if(chat.busy||screenId!=='tutor'||document.hidden)return
    if(!recognition()||manual){inCall=false;return record()}
    release();window.speechSynthesis?.cancel()
    const ticket=seq
    change('waiting')
    try{
      const R=recognition(),rec=recognizer=new R()
      rec.lang='en-US';rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=1
      let transcript='',failed=''
      rec.onstart=()=>{if(active(ticket))change('listening')}
      rec.onresult=e=>{
        if(!active(ticket))return
        transcript=Array.from(e.results).map(r=>r[0]?.transcript||'').join(' ').replace(/\s+/g,' ').trim().slice(0,700)
        change('listening',transcript)
        clearTimeout(silence)
        if(transcript)silence=setTimeout(()=>{if(active(ticket))finishTurn()},1950)
      }
      rec.onerror=e=>{
        if(!active(ticket))return
        failed=({'not-allowed':'مجوز گفتار یا میکروفون داده نشد. در تنظیمات سافاری اجازه بده یا ضبط جداگانه رو امتحان کن.',
          'no-speech':'چیزی نشنیدم. یک بار دیگه میکروفون رو بزن.',
          'audio-capture':'میکروفون در دسترس نیست. برنامه‌های صوتی دیگه رو ببند و دوباره امتحان کن.',
          network:'سرویس تشخیص گفتار در دسترس نیست. با گزینهٔ ضبط محلی ادامه بده.'
        })[e.error]||'صدای واضحی دریافت نشد. ضبط محلی رو امتحان کن.'
        if(e.error!=='no-speech')manual=true
        end(failed)
      }
      rec.onend=()=>{
        if(!active(ticket))return
        recognizer=null
        clearTimeout(timer);clearTimeout(silence);clearTimeout(timeout)
        if(failed||!transcript)return end(failed||'جمله‌ای دریافت نشد. میکروفون رو دوباره بزن.')
        change('thinking')
        sendMessage(transcript,true)
      }
      timer=setTimeout(()=>{if(active(ticket))finishTurn()},45000)
      rec.start()
    }catch{manual=true;end('تشخیص گفتار مرورگر فعال نشد. از ضبط محلی استفاده کن.')}
  }
  function finishTurn(){
    if(recording){
      const r=recording;recording=null;clearTimeout(timer);change('transcribing');r.stop();return
    }
    if(!recognizer)return
    clearTimeout(silence);clearTimeout(timer)
    const ticket=seq
    timeout=setTimeout(()=>{if(active(ticket))end('گفتار دریافت نشد. میکروفون رو دوباره بزن.')},5500)
    try{recognizer.stop()}catch{end()}
  }
  async function record(){
    release()
    const ticket=seq
    change('waiting')
    try{
      const rec=await AudioLab.record('mic',blob=>{if(active(ticket))transcribe(blob)},true)
      if(!active(ticket)){rec.stop(true);return}
      recording=rec
      change('recording')
      timer=setTimeout(()=>{if(active(ticket))finishTurn()},40000)
    }catch(e){if(active(ticket))end(friendlyError(e))}
  }
  async function transcribe(blob){
    if(!blob)return
    end()
    if(blob.size>8*1024*1024)return end('فایل کوتاه‌تر از هشت مگابایت انتخاب کن.')
    const ticket=seq
    change('transcribing','Preparing speech recognition…')
    try{
      streamJob=AudioLab.transcribe(blob,label=>{if(active(ticket))change('transcribing',label)},true)
      const lines=await streamJob
      if(!active(ticket))return
      const text=lines.map(x=>x.text).join(' ').trim()
      if(!text)return end('جمله‌ای پیدا نشد. ضبط رو تکرار کن.')
      if(text.length>700)return end('برای تمرین یک جملهٔ کوتاه‌تر ضبط کن.')
      chat.draft=text;chat.recordedDraft=true;end();redraw();toast('Check your words, then send.')
    }catch(e){if(active(ticket))end(friendlyError(e))}
  }
  function call(){
    if(inCall)return end()
    if(chat.busy)return
    if(!recognition()||manual)return record()
    inCall=true
    const last=chat.turns.at(-1)
    if(last.reply&&state.autoplay)speak(last.reply)
    else listen()
  }
  function once(){
    if(phase==='listening'||phase==='recording')return finishTurn()
    if(phase==='transcribing'||phase==='waiting')return end()
    if(phase==='speaking'&&!inCall)return end()
    listen()
  }
  function finishReply(reply){
    if(screenId!=='tutor'||document.hidden||$('#dialog')?.open)return end()
    if(state.autoplay)speak(reply)
    else resume(seq)
  }
  function useRecording(v){end();manual=v;change('idle')}
  function thinking(){release();change('thinking')}
  return {status,pause,speak,voices,listen,end,call,once,finishTurn,finishReply,transcribe,thinking,useRecording,recognition}
})()
