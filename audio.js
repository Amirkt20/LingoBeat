// Audio never leaves the device in Music Lab. Browser dictation is a separate, opt-in action.
const AudioLab = (() => {
  let mic, active, loading
  function speak(text, lang, rate) {
    if(!('speechSynthesis' in window)) throw Error('پخش گفتار در این مرورگر پشتیبانی نمی‌شه.')
    speechSynthesis.cancel()
    const msg=new SpeechSynthesisUtterance(text)
    msg.lang=lang
    msg.rate=rate
    speechSynthesis.speak(msg)
  }
  function dictate(lang, onEnd) {
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
    if(!Recognition) throw Error('برای گفتار از کروم یا سافاری استفاده کن، یا جمله رو تایپ کن.')
    if(mic){ mic.stop(); return }
    window.speechSynthesis?.cancel()
    mic=new Recognition()
    mic.lang=lang
    mic.interimResults=false
    let result='',error=''
    mic.onresult=e=>{result=Array.from(e.results).map(r=>r[0].transcript).join(' ')}
    mic.onerror=e=>{error=e.error==='not-allowed'?'دسترسی به میکروفون داده نشد.':'صدا واضح نبود یا سرویس مرورگر در دسترس نیست. دوباره امتحان کن.'}
    mic.onend=()=>{mic=null;onEnd(result,error)}
    try {mic.start()} catch(err){mic=null;throw err}
  }
  function cancel(){
    window.speechSynthesis?.cancel()
    if(mic){mic.onend=null;mic.abort();mic=null}
    if(active) active.stop(true)
  }
  async function record(source, done) {
    if(!navigator.mediaDevices||!window.MediaRecorder) throw Error('ضبط صدا به مرورگر سازگار و اتصال امن نیاز داره.')
    if(source==='tab'&&!navigator.mediaDevices.getDisplayMedia) throw Error('برای ضبط صدای یک تب از کروم دسکتاپ استفاده کن.')
    const stream=await (source==='tab'?navigator.mediaDevices.getDisplayMedia({video:true,audio:true}):navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}))
    const release=()=>stream.getTracks().forEach(t=>t.stop())
    if(!stream.getAudioTracks().length){release(); throw Error('برای ضبط، یک تب انتخاب کن و اشتراک صدای تب رو هم روشن کن.')}
    let recorder
    try {recorder=new MediaRecorder(new MediaStream(stream.getAudioTracks()));recorder.start(750)}
    catch(e){release();throw e}
    let ignored=false, stopped=false
    const chunks=[]
    const stop=(discard=false)=>{
      if(stopped)return
      stopped=true; ignored=discard; clearTimeout(limit)
      if(recorder.state!=='inactive') recorder.stop()
      release()
      active=null
    }
    const limit=setTimeout(stop,180000)
    stream.getTracks().forEach(t=>{t.onended=()=>stop()})
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    recorder.onstop=()=>{stop(); if(!ignored) done(new Blob(chunks,{type:recorder.mimeType}))}
    active={stop}
    return active
  }
  async function transcribe(blob,report) {
    if(!blob?.size || blob.size>24*1024*1024) throw Error('یک فایل صوتی سالم با حجم حداکثر ۲۴ مگابایت انتخاب کن.')
    report('Reading audio…')
    const ctx=new AudioContext({sampleRate:16000})
    let samples
    try {
      const sound=await ctx.decodeAudioData(await blob.arrayBuffer())
      if(sound.duration>600) throw Error('برای هر بار تمرین حداکثر ده دقیقه صوت انتخاب کن.')
      samples=sound.getChannelData(0).slice()
      for(let j=1;j<sound.numberOfChannels;j++){
        const next=sound.getChannelData(j)
        for(let i=0;i<samples.length;i++) samples[i]=(j*samples[i]+next[i])/(j+1)
      }
    } finally { await ctx.close() }
    report('Loading English speech model…')
    if(!loading) loading=(async()=>{
      const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.2.0')
      env.allowLocalModels=false
      return pipeline('automatic-speech-recognition','Xenova/whisper-base.en',{
        dtype:'q8',device:'wasm',progress_callback:p=>{if(p.status==='progress'&&p.total>1000000)report('Speech model · '+Math.round(p.progress)+'%')}
      })
    })().catch(e=>{loading=null;throw e})
    const asr=await loading
    report('Listening for English words…')
    const result=await asr(samples,{chunk_length_s:28,stride_length_s:4,return_timestamps:true})
    const segments=(result.chunks||[]).map(c=>({text:c.text.trim(),start:c.timestamp[0],end:c.timestamp[1]}))
      .filter(c=>c.text&&!/^\s*[\[(].*[\])]\s*$/.test(c.text))
    if(!segments.length&&result.text?.trim()&&!/^\s*[\[(]/.test(result.text))segments.push({text:result.text.trim(),start:0,end:null})
    if(!segments.length)throw Error('کلمات واضحی پیدا نشد. بخش دیگه‌ای رو ضبط کن یا متن رو بنویس.')
    return segments
  }
  return {speak,dictate,cancel,record,transcribe}
})()
