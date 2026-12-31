// Local models are the default. Browser speech is a separate, explicitly confirmed action.
const AudioLab = (() => {
  let mic, active, abortSpeech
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
    abortSpeech?.()
  }
  async function record(source, done, speech=false) {
    if(!navigator.mediaDevices||!window.MediaRecorder) throw Error('ضبط صدا به مرورگر سازگار و اتصال امن نیاز داره.')
    if(source==='tab'&&!navigator.mediaDevices.getDisplayMedia) throw Error('برای ضبط صدای یک تب از کروم دسکتاپ استفاده کن.')
    const stream=await (source==='tab'?navigator.mediaDevices.getDisplayMedia({video:true,audio:true}):navigator.mediaDevices.getUserMedia({audio:{echoCancellation:speech,noiseSuppression:speech,autoGainControl:speech}}))
    const release=()=>stream.getTracks().forEach(t=>t.stop())
    if(!stream.getAudioTracks().length){release(); throw Error('برای ضبط، یک تب انتخاب کن و اشتراک صدای تب رو هم روشن کن.')}
    let recorder
    try {recorder=new MediaRecorder(new MediaStream(stream.getAudioTracks()))}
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
    const limit=setTimeout(stop,speech?41000:180000)
    stream.getTracks().forEach(t=>{t.onended=()=>stop()})
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    recorder.onstop=()=>{stop(); if(!ignored) done(new Blob(chunks,{type:recorder.mimeType}))}
    try{recorder.start()}catch(e){stop(true);throw e}
    active={stop}
    return active
  }
  // A file:// window may have a caches object but reject caches.open().
  // Choose the prebuilt browser bundle and do not require worker or GPU access.
  const pipelines=new Map()
  let lib
  async function runtime(){
    if(!lib)lib=(async()=>{
      const mod=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1')
        .catch(()=>import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js'))
      const {env}=mod
      env.allowLocalModels=false
      env.backends.onnx.wasm.numThreads=1
      env.backends.onnx.wasm.proxy=false
      try{
        await globalThis.caches.open('transformers-cache')
      }catch{env.useBrowserCache=false}
      return mod
    })().catch(e=>{lib=null;throw e})
    return lib
  }
  function stageError(code,message,cause){
    const err=new Error(message,{cause})
    err.code=code
    return err
  }
  async function load(kind,model,report){
    if(pipelines.has(model))return pipelines.get(model)
    const label=kind==='translation'?'Persian translator':'Speech recognition'
    report(label+' · Loading browser engine…')
    const job=(async()=>{
      let api
      try{api=await runtime()}
      catch(e){throw stageError('ENGINE','کتابخانهٔ پردازش باز نشد. اتصال به سرویس دانلود رو بررسی کن یا مسیر جایگزین رو امتحان کن.',e)}
      report(label+' · Loading model…')
      try{
        return await api.pipeline(kind,model,{device:'wasm',dtype:'q8',progress_callback:p=>{
          if(p.status!=='progress'||!p.loaded)return
          const part=p.file?.includes('decoder')?'Decoder':p.file?.includes('encoder')?'Encoder':'Model'
          report(label+' · '+part+' · '+(p.loaded/1e6).toFixed(1)+(p.total?' / '+Math.round(p.total/1e6):'')+' MB')
        }})
      }catch(e){
        const message=kind==='translation'?'دانلود یا اجرای مترجم فارسی کامل نشد. متن انگلیسی حفظ شده.':'مدل تشخیص گفتار بارگیری نشد. می‌تونی همین ضبط رو با روش دیگه امتحان کنی.'
        throw stageError(kind==='translation'?'FA-MODEL':'ASR-MODEL',message,e)
      }
    })()
    pipelines.set(model,job)
    try{return await job}
    catch(e){pipelines.delete(model);throw e}
  }
  async function decode(blob,report){
    if(!blob?.size||blob.size>24*1024*1024)throw stageError('SIZE','یک فایل سالم تا ۲۴ مگابایت انتخاب کن.')
    report('Reading the recording…')
    let sound
    try{
      // Offline decoding resamples to 16 kHz even on hardware limited to 44.1/48 kHz.
      const ctx=new OfflineAudioContext(1,1,16000)
      sound=await ctx.decodeAudioData(await blob.arrayBuffer())
    }catch(e){throw stageError('DECODE','مرورگر نتونست صدا رو باز کنه. فایل رو پخش کن و اگر مشکلی داره، یک ضبط تازه یا فایل صوتی دیگه‌ای انتخاب کن.',e)}
    if(sound.duration>600)throw stageError('LENGTH','برای هر بار تمرین حداکثر ده دقیقه صوت انتخاب کن.')
    if(sound.duration<0.7)throw stageError('SHORT','ضبط خیلی کوتاهه. حدود ۱۵ ثانیه از بخشی که خواننده می‌خونه ضبط کن.')
    const samples=sound.getChannelData(0).slice()
    for(let j=1;j<sound.numberOfChannels;j++){
      const channel=sound.getChannelData(j)
      for(let i=0;i<samples.length;i++)samples[i]=(j*samples[i]+channel[i])/(j+1)
    }
    let peak=0
    for(const x of samples)peak=Math.max(peak,Math.abs(x))
    if(peak<0.0005)throw stageError('SILENCE','صدای قابل شنیدنی ضبط نشده. موقع انتخاب تب مطمئن شو اشتراک صدای اون روشنه.')
    if(peak<0.25){
      const gain=Math.min(30,0.65/peak)
      for(let i=0;i<samples.length;i++)samples[i]*=gain
    }
    return samples
  }
  function extract(result,duration){
    const segments=[]
    function push(value,range){
      const text=String(value||'').replace(/\[(?:music|applause|silence|inaudible|singing)\]|\((?:music|applause|singing|silence)\)|[♫♪]/gi,' ').trim()
      if(!/[a-z]/i.test(text))return
      const start=Number.isFinite(range?.[0])?Math.max(0,range[0]):null
      const end=Number.isFinite(range?.[1])?Math.min(duration,range[1]):duration
      if(start!=null&&end>start)segments.push({text,start,end})
      else segments.push({text,start:null,end:null})
    }
    for(const chunk of result?.chunks||[])push(chunk.text,chunk.timestamp)
    if(!segments.length)push(result?.text,[0,duration])
    if(!segments.length)throw stageError('NO-WORDS','صدای انگلیسی واضح پیدا نشد. بخشی با صدای خواننده و سازهای کمتر انتخاب کن یا متن رو وارد کن.')
    return segments
  }
  async function transcribe(blob,report,light=false){
    const samples=blob instanceof Float32Array?blob:await decode(blob,report)
    const name=light?'Xenova/whisper-tiny.en':'Xenova/whisper-base.en'
    const asr=await load('automatic-speech-recognition',name,report)
    report('Listening · '+Math.ceil(samples.length/16000)+' seconds of audio')
    let result
    try{
      result=await asr(samples,{chunk_length_s:28,stride_length_s:4,return_timestamps:true})
    }catch(first){
      // Some builds fail to emit timestamps on short recordings. Keep usable text.
      report('Trying text without timestamps…')
      try{result=await asr(samples,{chunk_length_s:28,stride_length_s:4,return_timestamps:false})}
      catch(e){throw stageError('ASR-RUN','مدل نتونست این صدا رو پردازش کنه. ضبط رو با روش جایگزین امتحان کن.',e)}
    }
    return extract(result,samples.length/16000)
  }
  async function persian(text,report){
    const translate=await load('translation','Xenova/m2m100_418M',report)
    report('Translating into Persian…')
    let result
    try{result=await translate(text,{src_lang:'en',tgt_lang:'fa',max_new_tokens:180,do_sample:false})}
    catch(e){throw stageError('FA-RUN','این خط ترجمه نشد. کوتاه‌ترش کن و دوباره ترجمه رو بزن.',e)}
    const value=result?.[0]?.translation_text?.trim()
    if(!value||!/[آ-ی]/.test(value))throw stageError('FA-TEXT','مدل برای این خط جواب فارسی نداد. متن رو بررسی کن یا مترجم دیگه‌ای انتخاب کن.')
    return value
  }
  function supportsTrack(){
    const major=Number(globalThis.navigator?.userAgent?.match(/Chrome\/(\d+)/)?.[1])
    return major>=135&&!!(window.SpeechRecognition||window.webkitSpeechRecognition)
  }
  // An opt-in fallback. Feed the chosen recording to the speech service, never call start() without a track.
  async function browserSpeech(blob,report){
    if(!supportsTrack())throw stageError('TRACK','برای این روش از نسخهٔ جدید کروم دسکتاپ استفاده کن.')
    const ctx=new AudioContext()
    let destination,source
    try{
      await ctx.resume()
      const pcm=await decode(blob,report)
      const buffer=ctx.createBuffer(1,pcm.length,16000)
      buffer.copyToChannel(pcm,0)
      destination=ctx.createMediaStreamDestination()
      source=ctx.createBufferSource()
      source.buffer=buffer;source.connect(destination)
      const track=destination.stream.getAudioTracks()[0]
      if(track?.readyState!=='live')throw stageError('TRACK','بازپخش ضبط شروع نشد. دوباره امتحان کن.')
      const engine=new (window.SpeechRecognition||window.webkitSpeechRecognition)()
      engine.lang='en-US';engine.continuous=true;engine.interimResults=false
      const lines=[]
      await new Promise((resolve,reject)=>{
        let ended=false,started=false,timer,stopTimer
        const finish=err=>{
          if(ended)return
          ended=true;clearTimeout(timer);clearTimeout(stopTimer)
          engine.onend=engine.onresult=engine.onerror=engine.onstart=null
          if(err) {try{engine.abort()}catch{};reject(err)}
          else resolve()
        }
        abortSpeech=()=>finish(stageError('CANCELLED','تبدیل ضبط متوقف شد.'))
        timer=setTimeout(()=>finish(stageError('BROWSER-TIMEOUT','سرویس تشخیص گفتار مرورگر پاسخ نداد.')),pcm.length/16+20000)
        engine.onstart=()=>{
          started=true
          report('Browser speech · Listening at normal speed…')
          source.start()
        }
        engine.onresult=e=>{
          for(let i=e.resultIndex;i<e.results.length;i++){
            const item=e.results[i]
            if(item.isFinal&&item[0].transcript.trim())lines.push({text:item[0].transcript.trim(),start:null,end:null})
          }
          report('Browser speech · '+lines.length+' lines heard')
        }
        engine.onerror=e=>finish(stageError('BROWSER-'+e.error,'سرویس گفتار مرورگر نتونست ضبط رو کامل بخونه. یک بخش کوتاه‌تر یا روش روی دستگاه رو امتحان کن.'))
        engine.onend=()=>finish()
        source.onended=()=>{if(!ended&&started)stopTimer=setTimeout(()=>{if(!ended)engine.stop()},600)}
        engine.start(track)
      })
      if(!lines.length)throw stageError('NO-WORDS','مرورگر کلمات رو تشخیص نداد. بخش واضح‌تری از آهنگ رو امتحان کن.')
      return lines
    }finally{
      abortSpeech=null
      if(source){source.onended=null;source.disconnect()}
      destination?.stream.getTracks().forEach(t=>t.stop())
      await ctx.close()
    }
  }
  return {speak,dictate,cancel,record,decode,transcribe,persian,browserSpeech,supportsTrack,extract}
})()
