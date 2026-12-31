// English phone recognizer. Never send recordings to the weight server.
// https://huggingface.co/ron-jo/hubert-base-phoneme-en-onnx (Apache-2.0)
const Acoustics=(()=>{
  const phones='AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split(' ')
  const ipa=Object.fromEntries(phones.map((p,i)=>[p,'ɑ æ ʌ ɔ aʊ aɪ b tʃ d ð ɛ ɝ eɪ f ɡ h ɪ iː dʒ k l m n ŋ oʊ ɔɪ p ɹ s ʃ t θ ʊ uː v w j z ʒ'.split(' ')[i]]))
  const symbol=(p,uk=false)=>uk&&({ER:'ɜː',OW:'əʊ',AA:'ɑː'}[p])||ipa[p]||'–'
  const tips={
    TH:'نوک زبان رو کمی بین دندون‌ها بیار و هوا رو بدون لرزش گلو بیرون بده.',
    DH:'نوک زبان بین دندون‌ها باشه. هم‌زمان با خروج هوا لرزش گلو رو حس کن.',
    W:'لب‌ها رو گرد کن و بعد باز کن. دندون نباید به لب بخوره.',
    V:'دندون‌های بالا رو آروم روی لب پایین بذار و با لرزش گلو هوا رو رد کن.',
    F:'دندون بالا رو روی لب پایین بذار و بدون لرزش گلو هوا رو رد کن.',
    IH:'زبان رو کمی پایین‌تر از صدای «ای» نگه دار. صدا کوتاه و راحت باشه.',
    IY:'جلوی زبان رو بالا نگه دار و صدای کشیدهٔ «ای» بساز.',
    AE:'دهان رو بازتر کن و جلوی زبان رو پایین نگه دار.',
    EH:'جلوی زبان رو کمی بالا بیار و فک رو کمتر از صدای «اَ» باز کن.',
    AA:'فک رو باز کن، زبان رو عقب ببر و لب‌ها رو گرد نکن.',
    AO:'زبان رو کمی عقب ببر و لب‌ها رو گرد کن.',
    ER:'برای الگوی آمریکایی وسط زبان رو کمی بالا ببر. برای الگوی بریتانیایی واکه رو بدون «ر» پایانی نگه دار.',
    R:'نوک زبان رو کمی به عقب ببر و به سقف دهان نچسبون. در الگوی بریتانیایی این صدا پیش از همخوان معمولاً شنیده نمی‌شه.',
    NG:'پشت زبان رو به کام نرم برسون و هوا رو از بینی رد کن. آخر صدا یک «گ» اضافه نکن.',
    L:'نوک زبان رو پشت دندون‌های بالا بذار و هوا رو از دو طرف رد کن.',
    S:'هوا رو از شیار باریک وسط زبان بدون لرزش گلو رد کن.',
    Z:'مثل «س» هوا رو رد کن و این بار لرزش گلو رو حفظ کن.',
    T:'نوک زبان رو درست پشت دندون‌های بالایی بذار و رها کن.',
    D:'پشت دندون‌های بالا راه هوا رو کوتاه ببند و با صدا رها کن.',
    P:'لب‌ها رو ببند و با یک پُف کوتاه باز کن. به آخرش واکه اضافه نکن.',
    UW:'پشت زبان رو بالا ببر و لب‌ها رو برای صدای کشیدهٔ «او» گرد کن.',
    UH:'لب‌ها کمتر گرد باشن و صدای «او» رو کوتاه و راحت بگو.',
    SH:'لب‌ها رو کمی جلو بیار و هوا رو مثل «ش» بیرون بده.',
    CH:'با یک توقف کوتاه شروع کن و بعد هوا رو مثل «چ» رها کن.',
    EY:'از یک صدای میانی شروع کن و به طرف «ای» حرکت کن.',
    AY:'با فک باز شروع کن و تا «ای» بالا بیا.',
    OW:'با یک واکهٔ میانی شروع کن و بعد لب‌ها رو گردتر کن.'
  }
  // Each slash separates words. ARPAbet does not encode stress or all regional vowels.
  const drills=[
    ['Train story','I almost missed my train this morning.','AY/AO L M OW S T/M IH S T/M AY/T R EY N/DH IH S/M AO R N IH NG','AY/AO L M OW S T/M IH S T/M AY/T R EY N/DH IH S/M AO N IH NG','پایان «میست» رو به کلمهٔ بعدی وصل کن. در الگوی بریتانیایی «ر» قبل از «ن» معمولاً شنیده نمی‌شه.'],
    ['W or V','We visited a very warm village.','W IY/V IH Z IH T IH D/AH/V EH R IY/W AO R M/V IH L IH JH','W IY/V IH Z IH T IH D/AH/V EH R IY/W AO M/V IH L IH JH','یک بار با لب‌های گرد و بار بعد با تماس دندون و لب پایین شروع کن.'],
    ['Two TH sounds','They think these things matter.','DH EY/TH IH NG K/DH IY Z/TH IH NG Z/M AE T ER','DH EY/TH IH NG K/DH IY Z/TH IH NG Z/M AE T AH','برای صدای اول و سوم گلو می‌لرزه. برای دومی و چهارمی فقط هوا بیرون می‌آد.'],
    ['Short or long I','The ship is near the sheep.','DH AH/SH IH P/IH Z/N IH R/DH AH/SH IY P','DH AH/SH IH P/IH Z/N IH AH/DH AH/SH IY P','«کشتی» با واکهٔ کوتاه و «گوسفند» با واکهٔ کشیده گفته می‌شه.'],
    ['R after vowels','Park the car near the garden.','P AA R K/DH AH/K AA R/N IH R/DH AH/G AA R D AH N','P AA K/DH AH/K AA/N IH AH/DH AH/G AA D AH N','به تفاوت صدای «ر» بعد از واکه در دو الگو گوش بده.'],
    ['Bath vowel','I took the last bus home.','AY/T UH K/DH AH/L AE S T/B AH S/HH OW M','AY/T UH K/DH AH/L AA S T/B AH S/HH OW M','در بعضی لهجه‌های جنوب انگلستان واکهٔ «آخرین» عقب‌تر و کشیده‌تره.'],
    ['Final clusters','She asked for six books.','SH IY/AE S K T/F AO R/S IH K S/B UH K S','SH IY/AA S K T/F AO/S IH K S/B UH K S','همخوان‌های آخر کلمه رو آهسته به هم وصل کن و بینشون واکه نذار.'],
    ['Short or long U','Luke put the book in the pool.','L UW K/P UH T/DH AH/B UH K/IH N/DH AH/P UW L',null,'واکهٔ «کتاب» رو کوتاه‌تر و راحت‌تر از واکهٔ «استخر» بگو.'],
    ['L or R','A red light lit the road.','AH/R EH D/L AY T/L IH T/DH AH/R OW D',null,'برای «ل» نوک زبان به پشت دندون‌های بالا می‌خوره. برای «ر» فاصله می‌مونه.'],
    ['Word endings','My friends work long hours.','M AY/F R EH N D Z/W ER K/L AO NG/AW ER Z','M AY/F R EH N D Z/W ER K/L AO NG/AW AH Z','آخر «دوستان» لرزش گلو رو حفظ کن. آخر «طولانی» هوا باید از بینی رد بشه.'],
    ['E or A','The man met ten guests.','DH AH/M AE N/M EH T/T EH N/G EH S T S',null,'برای «مرد» فک بازتر از «ملاقات کرد» است.'],
    ['Voiced endings','Please save these five seats.','P L IY Z/S EY V/DH IY Z/F AY V/S IY T S',null,'تفاوت لرزش گلو رو در آخر کلمهٔ اول و آخر حس کن.'],
    ['SH or CH','She chose a cheap shirt.','SH IY/CH OW Z/AH/CH IY P/SH ER T',null,'برای «چ» راه هوا رو لحظه‌ای ببند و برای «ش» هوا رو پیوسته بیرون بده.'],
    ['Moving vowels','I hope they enjoy the show.','AY/HH OW P/DH EY/EH N JH OY/DH AH/SH OW',null,'به حرکت لب‌ها توی واکهٔ کلمهٔ دوم و آخر گوش بده.']
  ]
  function target(index,uk){
    const [,text,us,gb]=drills[index],words=text.replace(/\.$/,'').split(' ')
    return (uk&&gb||us).split('/').flatMap((s,word)=>s.split(' ').map(p=>({p,word,text:words[word]})))
  }
  function align(goal,heard){
    const n=goal.length,m=heard.length,D=Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=>i+j))
    for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)D[i][j]=Math.min(D[i-1][j]+1,D[i][j-1]+1,D[i-1][j-1]+Number(goal[i-1].p!==heard[j-1].p))
    const path=[]
    let i=n,j=m
    while(i||j){
      const same=i&&j&&goal[i-1].p===heard[j-1].p
      if(i&&j&&D[i][j]===D[i-1][j-1]+Number(!same))path.push({...goal[--i],sound:heard[--j],same:!!same})
      else if(i&&D[i][j]===D[i-1][j]+1)path.push({...goal[--i],same:false})
      else path.push({word:goal[Math.max(i-1,0)].word,sound:heard[--j],same:false})
    }
    return {path:path.reverse(),edits:D[n][m],matches:path.filter(t=>t.same).length}
  }
  // Decode CTC spikes. Other vocabulary entries are boundary, unknown or special tokens.
  function decodePhones(logits,offset=0){
    const {dims,data}=logits
    if(dims.length!==3||dims[0]!==1||dims[2]!==43)throw Error('Unknown acoustic output')
    const out=[]
    let prev=-1
    for(let i=0;i<dims[1];i++){
      const frame=data.subarray(i*43,i*43+43)
      const peak=Math.max(...frame),id=frame.indexOf(peak)
      if(id<phones.length){
        const confidence=1/frame.reduce((acc,x)=>acc+Math.exp(x-peak),0)
        if(id!==prev)out.push({p:phones[id],time:offset+.02*i,confidence})
        else out.at(-1).confidence=Math.max(confidence,out.at(-1).confidence)
      }
      prev=id
    }
    return out
  }
  const url='https://huggingface.co/ron-jo/hubert-base-phoneme-en-onnx/resolve/f3bb2cd6e990ec859a9a2f7bb5e29d083893dd41/hubert_phoneme_int8.onnx'
  const sha='87d0debefeef6ebbc2b5e5bcdafeeebf171714c424abe517c66cedac198eba06'
  const size=121921968,storageKey='lingobeat-phonemes-v1'
  let session,loading
  async function weights(report,signal,file){
    const cache=await window.caches?.open(storageKey).catch(()=>null)
    let cached=!file&&await cache?.match(url)
    let bytes
    if(file){if(file.size!==size)throw Error('حجم فایل مدل درست نیست.');bytes=new Uint8Array(await file.arrayBuffer())}
    else if(cached)bytes=new Uint8Array(await cached.arrayBuffer())
    else{
      const response=await fetch(url,{signal,credentials:'omit'})
      if(!response.ok)throw Error('مدل آوایی دریافت نشد. فایل رو دستی دانلود و باز کن.')
      const reader=response.body.getReader()
      bytes=new Uint8Array(size)
      let n=0
      for(;;){
        const {done,value}=await reader.read()
        if(done)break
        bytes.set(value,n);n+=value.length
        report('Sound model · '+Math.floor(n/size*100)+'%')
      }
      if(n!==size)throw Error('دانلود کامل نشد. دوباره امتحان کن.')
    }
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
    if(hash!==sha){await cache?.delete(url);throw Error('فایل مدل تأیید نشد. نسخهٔ اصلی رو دریافت کن.')}
    if(!cached)await cache?.put(url,new Response(bytes)).catch(()=>{})
    return bytes
  }
  async function load(report,signal,file){
    if(session)return session
    if(!loading)loading=(async()=>{
      report('Opening sound model…')
      const ort=await import('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.wasm.min.mjs')
      ort.env.wasm.numThreads=1
      ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/'
      const bytes=await weights(report,signal,file)
      if(signal.aborted)throw Error('Cancelled')
      report('Starting sound model…')
      const model=await ort.InferenceSession.create(bytes,{executionProviders:['wasm']})
      session={model,ort}
      return session
    })().finally(()=>loading=null)
    return loading
  }
  async function recognize(samples,report,signal,file){
    if(samples.length>12*16000)throw Error('این تمرین برای گفتار تا ۱۲ ثانیه است.')
    const {ort,model}=await load(report,signal,file)
    if(signal.aborted)throw Error('Cancelled')
    report('Comparing sounds…')
    const mean=samples.reduce((s,n)=>s+n,0)/samples.length
    const dev=Math.sqrt(samples.reduce((s,n)=>s+(n-mean)**2,0)/samples.length)
    const input=new ort.Tensor('float32',samples.map(x=>(x-mean)/(dev+1e-7)),[1,samples.length])
    try{
      const result=await model.run({input_values:input})
      try{return decodePhones(result.logits)}
      finally{result.logits.dispose?.()}
    }finally{input.dispose?.()}
  }

  // Twenty-millisecond energy frames. Drop room tone at both ends and ignore short gaps.
  function timing(samples){
    const energy=[]
    for(let i=0;i+320<=samples.length;i+=320){
      let sum=0
      for(let j=i;j<i+320;j++)sum+=samples[j]**2
      energy.push(Math.sqrt(sum/320))
    }
    const sorted=energy.slice().sort((a,b)=>a-b),q=f=>sorted[Math.floor(sorted.length*f)]||0
    const peak=q(.95),floor=q(.12)
    if(peak<.0005||floor>peak*.82)throw Error('الگوی گفتار واضح پیدا نشد. در جای آروم و نزدیک‌تر به میکروفون ضبط کن.')
    const threshold=Math.max(.0005,peak*.055,Math.min(floor*2.7,peak*.32))
    const voiced=energy.map(x=>x>=threshold)
    const active=voiced.map((v,i)=>v&&voiced.slice(Math.max(0,i-2),i+3).filter(Boolean).length>=3)
    const first=active.indexOf(true),last=active.lastIndexOf(true)
    if(first<0||active.filter(Boolean).length<10)throw Error('گفتار کافی برای بررسی پیدا نشد. یک جملهٔ کامل بگو.')
    const pauses=[]
    for(let i=first;i<=last;i++){
      if(active[i])continue
      const start=i
      while(i<=last&&!active[i])i++
      if(i-start>=25)pauses.push({at:start*.02,length:(i-start)*.02})
    }
    const waveform=Array.from({length:96},(_,i)=>{
      const part=energy.slice(Math.floor(i*energy.length/96),Math.max(Math.floor(i*energy.length/96)+1,Math.floor((i+1)*energy.length/96)))
      return Math.min(1,Math.sqrt(Math.max(0,...part)/peak))
    })
    return {duration:samples.length/16000,seconds:(last-first+1)*.02,start:first*.02,pauses,waveform,noise:floor>peak*.21}
  }
  function metrics(rows){
    let seconds=0,gap=0,pauses=0,count=0,fillers=0,repeated=0,withText=0,words=0,spoken=0,covered=0
    const unique=new Set()
    for(const {text,analysis:a} of rows){
      const tokens=(text||'').toLowerCase().match(/[a-z]+(?:['’][a-z]+)*/g)||[]
      const empty=t=>/^(?:u+m+|u+h+|e+r+m*|h+m+|a+h+)$/.test(t)
      for(const [i,t] of tokens.entries()){
        if(empty(t))fillers++
        else{unique.add(t);words++;if(i&&tokens[i-1]===t)repeated++}
      }
      if(!a)continue
      const silence=a.pauses.reduce((s,p)=>s+p.length,0)
      seconds+=a.seconds;pauses+=a.pauses.length;gap+=silence
      if(tokens.length){
        covered++;count+=tokens.filter(t=>!empty(t)).length;withText+=a.seconds;spoken+=a.seconds-silence
      }
    }
    return {words,unique:unique.size,fillers,repeated,seconds,gap,pauses,covered,
      wpm:withText>=3&&count?Math.round(60*count/withText):null,
      articulation:spoken>=2&&withText>=3&&count?Math.round(60*count/spoken):null}
  }
  return {timing,metrics,decodePhones,recognize,load,drills,tips,ipa,symbol,target,align,url}
})()
if(typeof module!=='undefined')module.exports=Acoustics

// Read an integrity-pinned data object. No learner text is ever sent to the dictionary service.
const PronunciationLexicon=(()=>{
  let dict
  async function get(signal){
    if(dict)return dict
    const response=await fetch('https://cdn.jsdelivr.net/npm/cmu-pronouncing-dictionary@3.0.0/index.js',{credentials:'omit',signal})
    if(!response.ok)throw Error('واژه‌نامه دریافت نشد. اتصال اینترنت رو بررسی کن.')
    const bytes=await response.arrayBuffer()
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
    if(digest!=='ef8b2b976d2e5801b7541ebcc7714f538d1ffa0ebb28645259536e2666bd2948')throw Error('فایل واژه‌نامه تأیید نشد.')
    const source=new TextDecoder().decode(bytes)
    dict=JSON.parse(source.slice(source.indexOf('= {')+2))
    return dict
  }
  function lookup(text,entries){
    const words=text.replaceAll('’',"'").match(/[a-z]+(?:'[a-z]+)*/gi)||[]
    if(!words.length||words.length>18||/[^a-z,.'’!?\s-]/i.test(text))throw Error('یک تا ۱۸ کلمهٔ انگلیسی بنویس. عددها رو هم با حروف وارد کن.')
    const unknown=words.filter(w=>!Object.hasOwn(entries,w.toLowerCase()))
    if(unknown.length)throw Error('این واژه‌ها در فرهنگ تلفظ نیستن. املا رو بررسی کن. '+unknown.join(', '))
    return words.flatMap((w,word)=>entries[w.toLowerCase()].split(' ').map(value=>({
      word,text:w,p:value.replace(/\d/g,''),stress:value.endsWith('1'),weak:value==='AH0'
    })))
  }
  return {lookup,get}
})()
if(typeof module!=='undefined')module.exports.lexicon=PronunciationLexicon
