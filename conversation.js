// An English conversation model runs in a worker. No microphone audio or turns
// go to the model host. Only the two public, versioned resources are cached.
const SpeakingModel=(()=>{
  const repo='https://huggingface.co/LiquidAI/LFM2.5-350M-GGUF/resolve/'
  const filename='LFM2.5-350M-Q4_0.gguf'
  const weights=repo+'657e078c94084481950a2d555a941481f715536b/'+filename
  const alt=repo+'main/'+filename
  const wasm='https://cdn.jsdelivr.net/npm/@wllama/wllama@4.1.0/esm/wasm/wllama.wasm'
  const compat='https://cdn.jsdelivr.net/npm/@wllama/wllama-compat@4.1.0/wasm/wllama.wasm'
  const store='lb-conversation-4.1-lfm25'
  const size=219309792
  let engine,job,pending,controller,generation=0
  async function cache(){
    try{return await globalThis.caches.open(store)}catch{return null}
  }
  async function getCached(url,length){
    try{
      const res=await (await cache())?.match(url)
      if(res && Number(res.headers.get('Content-Length'))===length)return res
    }catch{}
  }
  async function cached(){return !!(await getCached(weights,size))}
  async function check(blob,bytes,digest){
    if(blob.size!==bytes)return false
    if(!digest)return await blob.slice(0,4).text()==='GGUF'
    const hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
    return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')===digest
  }
  async function obtain(urls,bytes,digest,label,signal,notify,localFile){
    const type=digest?'application/wasm':'application/octet-stream'
    const existing=await getCached(urls[0],bytes)
    if(existing&&!localFile){
      const blob=await existing.blob()
      if(await check(blob,bytes,digest))return blob
    }
    let file=localFile
    if(!file){
      for(const src of urls){
        signal.throwIfAborted()
        const abort=new AbortController()
        const stop=()=>abort.abort()
        signal.addEventListener('abort',stop,{once:true})
        let timeout
        const touch=()=>{clearTimeout(timeout);timeout=setTimeout(stop,45000)}
        try{
          touch()
          notify(label+'…')
          const response=await fetch(src,{signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer'})
          if(!response.ok||!response.body)throw Error('HTTP '+response.status)
          const reader=response.body.getReader()
          let read=0,last=-1
          const body=new ReadableStream({
            async pull(stream){
              const {value,done}=await reader.read()
              if(done){stream.close();return}
              touch()
              read+=value.byteLength
              if(read>bytes){stop();throw Error('File too large')}
              const pct=Math.floor(100*read/bytes)
              if(pct!==last){last=pct;notify(label+' · '+pct+'%',pct)}
              stream.enqueue(value)
            },
            cancel:()=>reader.cancel()
          })
          const blob=await new Response(body,{headers:{'Content-Type':type}}).blob()
          if(!await check(blob,bytes,digest))throw Error('Unexpected file')
          file=blob;break
        }catch(e){if(signal.aborted)signal.throwIfAborted()}
        finally{clearTimeout(timeout);signal.removeEventListener('abort',stop)}
      }
    }else if(!await check(file,bytes,digest))throw Error('این فایل مدل سازگار نیست. فایل معرفی‌شده رو انتخاب کن.')
    signal.throwIfAborted()
    if(!file)throw Error(digest?'دانلود موتور مکالمه کامل نشد. اینترنت رو بررسی کن و دوباره بزن.':'دانلود مدل کامل نشد. دوباره امتحان کن یا فایل مدل رو از دستگاهت باز کن.')
    try{await (await cache())?.put(urls[0],new Response(file,{headers:{'Content-Length':String(bytes),'Content-Type':type}}))}catch{}
    return file
  }
  function stop(){
    ++generation
    controller?.abort()
    pending?.exit()?.catch(()=>{})
    pending=null;controller=null;job=null
  }
  function prepare(notify=()=>{},localFile){
    if(engine)return Promise.resolve(engine)
    if(job)return job
    const seq=++generation
    controller=new AbortController()
    const {signal}=controller
    job=(async()=>{
      const Wllama=getWllama()
      const quiet={debug(){},info(){},warn(){},log(){},error(){}}
      const probe=new Wllama({default:wasm},{logger:quiet})
      const small=probe.getWorkerResources().compat
      const url=small?compat:wasm
      const binary=await obtain([url,url.replace('cdn.jsdelivr.net/npm','unpkg.com')],small?16841276:10126184,
        small?'2e2607e958db4acb1938fdda61bced292eefbde8d79bb6e3293db2392be8cd3d':'4479bbad00e1d88b434c846313ceac3e47b4fb96107e691546e78ea3d99f62f5','Voice engine',signal,notify)
      const model=await obtain([weights,alt],size,null,'Conversation model',signal,notify,localFile)
      signal.throwIfAborted()
      notify('Starting your tutor…')
      const runtime=URL.createObjectURL(binary)
      const instance=new Wllama({default:runtime},{logger:quiet})
      instance.setCompat({wasm:runtime})
      pending=instance
      const limit=setTimeout(()=>{if(pending===instance)instance.exit().catch(()=>{})},75000)
      try{
        await instance.loadModel([model],{n_ctx:1536,n_threads:1,n_batch:128,n_ubatch:64,n_parallel:1,n_gpu_layers:0,rpc_workers:0,warmup:false,n_ctx_checkpoints:0,log_level:4})
        signal.throwIfAborted()
        engine=instance
        return instance
      }catch(e){
        instance.exit().catch(()=>{})
        throw e
      }finally{clearTimeout(limit);URL.revokeObjectURL(runtime)}
    })().finally(()=>{if(seq===generation){job=null;controller=null;pending=null}})
    return job
  }
  const clean=(s,n)=>String(s||'').replace(/<\|[^>]*\|>/g,'').replace(/\s+/g,' ').trim().slice(0,n)
  function messages(input){
    const {profile,level,topic,sentence}=input
    const persona=clean(profile.persona,135)
    const style={warm:'warm, curious',direct:'direct and concise',playful:'light-hearted and friendly',patient:'calm and patient'}[profile.style]||'friendly'
    const skills=['A1','A2'].includes(level)?'Use very simple, short sentences.':'Use natural everyday English.'
    const backdrop=input.story?' Story we are discussing: '+clean(input.story,360):''
    const context=input.history.slice(-6).map(t=>({role:t.learner?'user':'assistant',content:clean(t.learner||t.tutor,180)}))
    return [{role:'system',content:'You are '+clean(profile.name,28)+', a '+style+' English conversation partner. '+persona+' Topic: '+clean(topic,60)+'. '+skills+backdrop+' Respond to what I say in one short sentence, then ask me one relevant question. Speak only English. No labels or lists.'},...context,{role:'user',content:clean(sentence,680)}]
  }
  function trimReply(text){
    const str=String(text||'').replace(/<think>[\s\S]*?<\/think>/gi,'').replace(/^(?:assistant|tutor|reply|coach):\s*/i,'').replace(/[*#]+/g,'').trim()
    const first=str.match(/^.{1,415}?[?](?=\s|$)/s)?.[0]
    const full=str.match(/^.{1,415}[!.?](?=\s|$)/s)?.[0]
    const result=(first||full||str.slice(0,415)).trim()
    if(!/[a-z]{2}/i.test(result))throw Error('جواب کامل نبود. لطفاً جمله‌ات رو کوتاه‌تر بگو.')
    return result
  }
  async function answer(input,signal){
    if(!engine)throw Error('اول مدل مکالمه رو آماده کن.')
    const response=await engine.createChatCompletion({messages:messages(input),max_tokens:66,temperature:.42,top_k:32,top_p:.92,repeat_penalty:1.08,cache_prompt:true,abortSignal:signal})
    signal.throwIfAborted()
    return trimReply(response.choices[0].message.content)
  }
  async function forget(){
    stop()
    const current=engine;engine=null
    try{await current?.exit()}finally{await globalThis.caches?.delete(store)}
  }
  return {prepare,answer,stop,ready:()=>!!engine,cached,forget,messages,trimReply,filename,modelURL:alt}
})()
if(typeof module!=='undefined')module.exports=SpeakingModel
