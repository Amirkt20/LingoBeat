// Drills and IELTS share transparent, transcript-aware fluency measures.
function paceCard(rows){
  const m=Acoustics.metrics(rows)
  const data=[['Speech time',m.seconds?clockText(Math.round(m.seconds)):'—'],['Pauses ≥ 0.5 s',m.seconds?m.pauses:'—'],['Pause time',m.seconds?m.gap.toFixed(1)+' s':'—'],
    ['Words / min',m.wpm??'—'],['Without pauses',m.articulation??'—'],['Words',m.words||'—'],['Fillers',m.words?m.fillers:'—'],['Repeats',m.words?m.repeated:'—'],['Distinct words',m.unique||'—']]
  const tip=!m.seconds?'برای سنجش سرعت و مکث‌ها به صدای ضبط‌شده نیاز داریم.':m.seconds<10?'برای تخمین پایدارتر، یک بار حدود ۳۰ ثانیه دربارهٔ یک موضوع حرف بزن.':
    m.gap>m.seconds*.21?'دوباره جواب بده. این بار جمله رو به چند بخش کوتاه تقسیم کن و فقط بین ایده‌ها مکث کن.':
    m.repeated+m.fillers>=3?'جمله‌ای که تکرار داشتی رو پیدا کن. قبل از شروع جملهٔ بعدی، به جای تکرار کلمه یک مکث کوتاه کن.':
    m.wpm>180?'این بار کمی آهسته‌تر بگو. آخر هر جمله به شنونده فرصت بده نکته رو بگیره.':'همین جواب رو با یک دلیل و یک مثال مشخص ادامه بده. مکث طبیعی بین ایده‌ها اشکالی نداره.'
  return `<div class="speech-grid">${data.map(([label,value])=>`<div><b>${value}</b><span>${label}</span></div>`).join('')}</div>
    ${fa(tip)}${fa('بازهٔ گفتار از اولین تا آخرین صداست. سرعت از متن و زمانِ جواب‌هایی که هر دو رو دارن محاسبه می‌شه. سکوت، نویز و جا افتادن تکیه‌کلام‌ها روی تخمین اثر دارن.','hint')}`
}
const Room=(()=>{
  let index=0,uk=false,promptIndex=0,custom='',clip,recording,task,error='',status='',playTimer,previous
  const prompts=[
    'What did you do yesterday, and what would you do differently?',
    'Tell a friend about a small problem you solved recently.',
    'Explain an idea from your studies to someone outside your field.',
    'Talk about a change that would improve your neighbourhood.',
    'Do you prefer working alone or with other people? Give an example.',
    'Tell a customer why an order is late and offer a solution.',
    'Give a short answer in your own words on any topic.'
  ]
  let ownLine='',customGoal
  const own=()=>index===-1
  const sound=()=>screenId==='pronunciation'
  const question=()=>sound()?(own()?ownLine:Acoustics.drills[index][1]):(custom||prompts[promptIndex])
  const maxSec=()=>sound()?12:120
  function free(){
    if(clip?.url)URL.revokeObjectURL(clip.url)
    clearTimeout(playTimer)
    clip=null
    task?.abort();task=null;error=status=''
  }
  function suspend(){
    if(recording){finish(true);error='ضبط متوقف شد. در همین صفحه دوباره امتحان کن.';redraw()}
  }
  function leave(){
    if(recording)finish(true)
    free();previous=null;custom='';ownLine='';customGoal=null;if(own())index=0
  }
  function player(){
    if(!clip)return ''
    return `<div class="playback stack"><audio id="my-sample" preload="auto" controls playsinline src="${esc(clip.url)}"></audio>
      ${clip.analysis?`<div class="speech-wave" role="img" aria-label="Recording waveform. Highlighted bars show pauses.">${clip.analysis.waveform.map((x,i)=>{
        const t=(i+.5)*clip.analysis.duration/96
        return `<i style="height:${Math.max(x*100,6)}%" class="${clip.analysis.pauses.some(p=>t>=p.at&&t<=p.at+p.length)?'gap':''}"></i>`
      }).join('')}</div>`:''}</div>`
  }
  function progress(label){
    status=label
    const node=$('#speech-progress')
    if(node)node.textContent=label
  }
  async function begin(){
    if(task||recording)return
    window.speechSynthesis?.cancel()
    $('#my-sample')?.pause()
    const c=recording={}
    error='';redraw()
    try{
      const stream=await microphone.open()
      if(c!==recording)return microphone.close(stream)
      c.stream=stream
      const failed=()=>{
        if(c===recording){finish(true);error='ضبط قطع شد. میکروفون رو بررسی کن.';redraw()}
      }
      stream.getAudioTracks()[0].onended=failed
      c.rec=microphone.capture(stream,failed);c.at=Date.now()
      c.timer=setInterval(()=>{
        if(c!==recording)return
        const elapsed=(Date.now()-c.at)/1000
        if(elapsed>=maxSec()-.1)return finish()
        const text=$('#rec-clock')
        if(text)text.textContent=clockText(elapsed)+' / '+clockText(maxSec())
      },100)
      redraw()
    }catch(e){if(recording===c){finish(true);error=speechProblem(e);redraw()}}
  }
  async function finish(discard=false){
    const c=recording
    if(!c)return
    clearInterval(c.timer)
    if(discard||!c.rec){recording=null;c.rec?.stop();microphone.close(c.stream);if(!discard)redraw();return}
    if(c.busy)return
    c.busy=true
    const done=c.rec.stop()
    microphone.close(c.stream)
    const file=await done
    if(c!==recording)return
    recording=null
    if(file?.size)return accept(file)
    error='صدایی ضبط نشد. دوباره امتحان کن.';redraw()
  }
  async function accept(file){
    if(!file||recording||task)return
    if(file.size>24*1024*1024)return toast('فایل تا ۲۴ مگابایت انتخاب کن.')
    if(clip?.analysis&&!sound())previous=Acoustics.metrics([clip])
    free()
    clip={url:URL.createObjectURL(file),file,text:''}
    await process('measure')
  }
  async function process(mode,file){
    if(task||!clip)return
    if(mode==='sound'&&own()&&!ownLine.trim())return toast('اول جمله‌ای رو که گفتی بنویس.')
    const active=task=new AbortController(),current=clip
    const report=label=>{if(task===active)progress(label)}
    error='';status='Reading recording…';redraw()
    try{
      const pcm=await AudioLab.decode(current.file,report)
      if(active!==task)return
      if(pcm.length>(maxSec()+.5)*16000)throw Error(sound()?'برای هر تمرین تلفظ یک فایل تا ۱۲ ثانیه انتخاب کن.':'برای بررسی روانی یک فایل تا دو دقیقه انتخاب کن.')
      current.analysis=Acoustics.timing(pcm)
      if(mode==='sound'){
        if(own()){
          report('Reading the pronunciation dictionary…')
          const entries=await PronunciationLexicon.get(active.signal)
          if(active!==task)return
          customGoal=PronunciationLexicon.lookup(ownLine,entries)
        }
        const heard=await Acoustics.recognize(pcm.slice(0,192000),report,active.signal,file)
        if(heard.length<(own()?Math.min(customGoal.length,3):3))throw Error('چند صدای مشخص پیدا نشد. یک بار دیگه جمله رو کامل بگو.')
        current.heard=heard
      }else if(mode==='text'){
        const parts=await AudioLab.transcribe(pcm,report,true)
        current.text=parts.map(t=>t.text).join(' ')
      }
    }catch(e){
      if(task===active){
        current.failed=mode
        error=mode==='text'?'متن تشخیص داده نشد. می‌تونی کلماتی رو که گفتی دستی وارد کنی.':speechProblem(e)
      }
    }finally{if(active===task){task=null;status='';redraw()}}
  }
  function focus(times){
    const audio=$('#my-sample')
    if(!audio)return
    const [start,end]=times.split(',').map(Number)
    clearTimeout(playTimer)
    audio.currentTime=Math.max(0,start)
    audio.playbackRate=.85
    return audio.play().then(()=>{playTimer=setTimeout(()=>{audio.pause();audio.playbackRate=1},(end-Math.max(0,start))*1000/.85)})
  }
  function compare(heard,goal,exam=false){
    const ownText=exam||own(),british=!exam&&uk
    const actual=Acoustics.align(goal,heard),other=ownText?null:Acoustics.align(Acoustics.target(index,!uk),heard)
    const differences=actual.path.filter(t=>!t.same)
    const extra=differences.filter(t=>!t.p),absent=differences.filter(t=>!t.sound)
    const changed=differences.length-extra.length-absent.length
    const alt=other&&other.edits<actual.edits
    const soundOf=p=>Acoustics.symbol(p,british)
    if(actual.matches<goal.length*.38||heard.length>goal.length*1.7)
      return fa('صدا با جملهٔ انتخابی خیلی فرق داره. فقط متن روی صفحه رو بخون و دوباره امتحان کن.','error')
    const items=[...new Map(goal.map(t=>[t.word,t.text])).values()].map((word,i)=>{
      const group=actual.path.filter(t=>t.word===i)
      const found=group.filter(t=>t.sound).map(t=>t.sound)
      const next=actual.path.find(t=>t.word>i&&t.sound)
      const range=found.length?(found[0].time-.16)+','+(next?.sound.time??found.at(-1).time+.35):''
      const details=`<b>${esc(word)}</b><span>${group.map(t=>`<i class="${t.stress?'stressed':''}">${t.weak?'ə':soundOf(t.p)}</i>`).join('')}</span>
        <span>${group.map(t=>`<i class="${t.same?'hit':'miss'}">${t.weak&&t.same?'ə':soundOf(t.sound?.p)}</i>`).join('')}</span>`
      if(exam)return `<div class="phoneme">${details}</div>`
      return btn('sound-slice',details,'phoneme',range,range?'aria-label="Replay '+esc(word)+'"':'disabled')
    })
    const seen=new Set()
    const suggestions=differences.filter(t=>{
      if(!t.p||seen.has(t.p)||t.sound?.confidence<.35)return false
      seen.add(t.p);return true
    }).slice(0,3)
    return `<div class="stack"><div class="section-head"><h2>Sound comparison</h2><strong class="mint">${actual.matches} matched · ${differences.length} different</strong></div>
      ${differences.length?`<p class="hint">${extra.length} extra · ${absent.length} missing · ${changed} changed</p>`:''}
      <p class="hint">Target above · detected below · <span class="gold">differences</span>.${exam?'':' Tap a word to replay it.'}</p>
      <div class="phonemes">${items.join('')}</div>
      ${ownText?fa('زیر واکهٔ تکیه‌دار در الگو خط کشیده شده. برای کلمه‌های چندتلفظی، اولین تلفظ واژه‌نامه نمایش داده می‌شه.','hint'):''}
      ${extra.slice(0,2).map(t=>`<div class="speech-tip"><b>${esc(goal.find(g=>g.word===t.word).text)} · extra /${soundOf(t.sound.p)}/</b>${fa(t.sound.p==='R'&&british?'صدای «ر» شنیده شد. در بسیاری از لهجه‌های بریتانیا قبل از همخوان تلفظ نمی‌شه.':'یک صدای اضافه نزدیک این کلمه شنیده شد. نمونه رو دوباره پخش کن. نفس کشیدن یا نویز هم ممکنه دلیلش باشه.','hint')}</div>`).join('')}
      ${alt?fa('بعضی صداها با الگوی دیگه بهتر جور درمی‌آد. می‌تونی الگو رو عوض کنی و همین ضبط رو دوباره ببینی.'):''}
      ${!differences.length?fa('صداهای این جمله با الگو هماهنگ بودن. حالا با ریتم طبیعی‌تر تکرارش کن.'):''}
      ${suggestions.map(t=>`<div class="speech-tip"><b>${esc(t.text)} · /${soundOf(t.p)}/</b>
        <span class="hint">${t.sound?'Heard /'+soundOf(t.sound.p)+'/':'Sound not detected'}</span>
        ${fa(Acoustics.tips[t.p]||'کلمه رو آهسته با نمونه مقایسه کن و بعد توی جمله تکرار کن.')}</div>`).join('')}
      ${fa('نمادها تقریبی هستن. این مقایسه تفاوت صداها رو نشون می‌ده. لهجه، تلفظ پیوسته یا خطای مدل هم می‌تونه باعث تفاوت بشه.','hint')}</div>`
  }
  function soundResult(){
    if(clip?.heard)return compare(clip.heard,own()?customGoal:Acoustics.target(index,uk))+btn('keep-drill',icon('Bookmark',16)+'Save sentence','link')
    if(own())return `<div class="stack"><h2>Practise your own words</h2>
      ${fa('یک جملهٔ کوتاه انگلیسی وارد کن. همون جمله رو ضبط کن و بعد صداها رو با اولین تلفظ آمریکایی هر کلمه مقایسه کن.')}
      ${clip?.analysis&&!task?btn('analyze-sounds',icon('AudioLines',17)+'Compare my sounds','primary'):''}
      ${fa('اولین بار واژه‌نامهٔ تلفظ حدود ۵ مگابایت و مدل آوایی حدود ۱۲۲ مگابایت، به همراه ابزار اجرا دانلود می‌شن.','hint')}
      <p class="hint">North American pronunciation · CMU Pronouncing Dictionary</p></div>`
    const words=Acoustics.target(index,uk)
    return `<div class="stack"><p class="eyebrow">${uk?'BRITISH':'AMERICAN'} REFERENCE</p>
      <div class="target-ipa">${words.map((t,i)=>(words[i-1]?.word===t.word?'':' ')+Acoustics.symbol(t.p,uk)).join('')}</div>
      ${fa(Acoustics.drills[index][4])}
      ${clip?.analysis&&!task?btn('analyze-sounds',icon('AudioLines',17)+'Compare my sounds','primary'):''}
      ${clip?.failed==='sound'?`<div class="row"><a class="link" href="${Acoustics.url}" target="_blank" rel="noopener noreferrer">Download model</a>${btn('load-phonemes','Open model file','link')}<input hidden type="file" id="sound-file" accept=".onnx"></div>`:''}
      ${fa('مقایسه روی دستگاه انجام می‌شه. بار اول مدل آوایی حدود ۱۲۲ مگابایت به همراه ابزار اجرا دانلود می‌شه.','hint')}</div>`
  }
  function fluencyResult(){
    if(!clip?.analysis)return `<div class="stack"><h2>Listen for the pauses</h2>${fa('بدون خوندن متن، حدود نیم دقیقه دربارهٔ سؤال حرف بزن. یک جواب کوتاه، یک دلیل و یک مثال بگو. بعد با گوش‌دادن به مکث‌ها دوباره تلاش کن.')}
      <p class="hint">Pace, timing, word variety and repeated words. No API credit required.</p></div>`
    const a=clip.analysis
    return `<div class="stack"><h2>Speaking rhythm</h2><div class="stack" id="pace-card">${paceCard([clip])}</div>
      ${previous?`<p class="hint">Previous take · ${previous.seconds.toFixed(1)} s · ${previous.pauses} pauses${previous.wpm?' · '+previous.wpm+' words/min':''}</p>`:''}
      ${a.noise?fa('نویز پس‌زمینه زیاده. تخمین مکث‌ها ممکنه دقیق نباشه.','error'):''}
      ${a.pauses.length?`<strong>Replay a pause</strong><div class="row">${a.pauses.slice().sort((x,y)=>y.length-x.length).slice(0,8).map(p=>btn('sound-slice',icon('Play',14)+clockText(p.at)+' · '+p.length.toFixed(1)+'s','subtle',(p.at-1.6)+','+(p.at+p.length+1.6))).join('')}</div>`:''}
      </div>`
  }
  function view(){
    const locked=!!(recording||task)
    return heading(sound()?'Pronunciation':'Fluency',sound()?'Compare a short sentence, sound by sound.':'Find your pace. Replay a pause and try again.')+speakingTabs()+
      `<div class="speech-room"><section class="panel padded stack practice-source">
      ${sound()?speechSelect('sound-option','Practice sentence',[[-1,'My own sentence'],...Acoustics.drills.map(([label],i)=>[i,pad(i+1)+' · '+label])],index,locked):
        speechSelect('pace-option','Speaking prompt',prompts.map((q,i)=>[i,['Daily life','Problem solving','University','My city','Work','Role-play','Free practice'][i]]).concat(custom?[[-1,'Coach follow-up']]:[]),custom?-1:promptIndex,locked)}
      ${sound()&&own()?`<label>My sentence · up to 18 words<textarea rows="2" id="own-line" maxlength="160" placeholder="Type a short English sentence…" ${locked?'disabled':''}>${esc(ownLine)}</textarea></label>`:`<h2 class="speech-quote">${esc(question())}</h2>`}
      ${sound()?`<div class="row">${own()?'<strong>American</strong>':speechSelect('accent-option','Reference',[['us','American'],['gb','British']],uk?'gb':'us',locked)}
        ${btn('hear-sample',icon('Volume2',17)+'Listen','subtle','',locked?'disabled':'')}${btn('hear-sample','Slow','link','slow',locked?'disabled':'')}</div>`:''}
      ${recording?`<p class="eyebrow" id="rec-clock">${recording.rec?'Recording…':'Waiting for microphone…'}</p>
        ${recording.rec?btn('finish-sample',icon('Check',18)+'Finish recording','primary'):''}${btn('cancel-sample','Cancel','link')}`:
        task?`<p id="speech-progress" role="status">${esc(status)}</p>${btn('cancel-process','Cancel','subtle')}`:
        `<div class="stack">${btn('record-sample',icon('Mic',18)+(clip?'Record again':'Record')+' · '+maxSec()+'s max','primary')}
          ${btn('upload-sample',icon('Upload',16)+'Import recording','link')}<input type="file" id="sample-file" accept="audio/*,.wav,.m4a,.mp3,.webm" hidden></div>`}
      ${error?fa(error,'error'):''}${!recording?player():''}
      ${clip?.analysis&&!sound()&&!locked?`<label>What you said<textarea id="pace-words" rows="3" placeholder="Type or transcribe your exact words…" maxlength="4000">${esc(clip.text)}</textarea></label>
        ${btn('pace-text','Transcribe on device','subtle')}${fa('مدل متن‌نگاری بار اول دانلود می‌شه. متن رو بررسی کن و تکیه‌کلام‌ها رو هم بنویس تا محاسبه دقیق‌تر بشه.','hint')}`:''}
      <p class="hint">Audio stays on this device. Leaving this tab in the app clears the recording.</p>
      </section><section class="panel padded stack">${sound()?soundResult():fluencyResult()}</section></div>`
  }
  Object.assign(actions,{
    'keep-drill':()=>editNote({en:question(),memo:own()?'':Acoustics.drills[index][4]},'Pronunciation'),
    'record-sample':begin,'finish-sample':()=>finish(),'cancel-sample':()=>{finish(true);redraw()},
    'cancel-process':()=>{task?.abort();task=null;status='';redraw()},
    'upload-sample':()=>$('#sample-file').click(),'load-phonemes':()=>$('#sound-file').click(),
    'pace-text':()=>process('text'),'analyze-sounds':()=>process('sound'),'sound-slice':focus,
    'hear-sample':speed=>{
      if(!question().trim())return toast('اول یک جمله بنویس.')
      $('#my-sample')?.pause()
      const lang=uk?'en-GB':'en-US',voices=window.speechSynthesis?.getVoices()||[]
      if(voices.length&&!voices.some(v=>v.lang.replace('_','-')===lang))toast('صدای مخصوص این الگو نصب نیست. صدای پیش‌فرض دستگاه پخش می‌شه.')
      AudioLab.speak(question(),lang,speed==='slow'?.65:.92)
    }
  })
  document.addEventListener('change',e=>{
    if(task||recording)return
    const {id,value,files}=e.target
    if(id==='sample-file')accept(files[0])
    if(id==='sound-file'&&files[0])process('sound',files[0])
    if(id==='accent-option'){uk=value==='gb';window.speechSynthesis?.cancel();redraw()}
    if(id==='pace-option'||id==='sound-option'){
      if(id==='pace-option'){promptIndex=+value;custom=''}else {index=+value;if(own())uk=false}
      window.speechSynthesis?.cancel();free();previous=null;redraw()
    }
  })
  document.addEventListener('input',e=>{
    if(e.target.id==='own-line'){
      ownLine=e.target.value
      if(clip?.heard||error){
        if(clip)clip.heard=null
        const pos=e.target.selectionStart
        error='';redraw()
        const field=$('#own-line')
        field.focus();field.setSelectionRange(pos,pos)
      }
    }
    if(e.target.id==='pace-words'&&clip){clip.text=e.target.value;$('#pace-card').innerHTML=paceCard([clip])}
  })
  return {leave,suspend,view,compare,prompt(q){custom=q;redraw()},practice(text,file){
    index=-1;uk=false;ownLine=text.trim().split(/\s+/).slice(0,18).join(' ').slice(0,160)
    if(file)accept(file)
    else redraw()
  }}
})()
views.pronunciation=views.fluency=Room.view
