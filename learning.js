// Pure learning and scheduling functions, shared with the test suite.
const Learn = (() => {
  function day(offset = 0, date = new Date()) {
    const d = new Date(date)
    d.setDate(d.getDate() + offset)
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
  }
  function streak(stats, date) {
    let count = 0
    const skip = stats[day(0, date)] ? 0 : 1
    while (stats[day(-count-skip,date)] > 0) count++
    return count
  }
  function fresh() {
    return { name:'Amir', level:'B1', goal:30, speed:0.92, autoplay:true, stats:{}, paid:{}, progress:{}, notes:[], cards:{}, last:'', pair:'en-GB.fa' }
  }
  function award(state, id, xp, today=day()) {
    if (Object.hasOwn(state.paid,id)) return 0
    state.paid[id]=true
    state.stats[today]=(state.stats[today]||0)+xp
    return xp
  }
  function schedule(prev,rating,now=Date.now()) {
    const n=prev?.interval || 0
    const interval = rating==='again' ? 0 : rating==='hard' ? Math.max(1,Math.round(n*1.25)) : Math.max(2,Math.round(n*2.5))
    return {interval:Math.min(interval,365), due:now+(interval ? Math.min(365,interval)*86400000 : 600000), reps:(prev?.reps||0)+1}
  }
  function normal(text) {
    return text.normalize('NFKC').toLowerCase().replace(/['’‘.,?!:;"]/g,'').trim().replace(/\s+/g,' ')
  }
  function shuffle(items) {
    const out=[...items]
    for(let i=out.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1))
      ;[out[i],out[j]]=[out[j],out[i]]
    }
    return out
  }
  function tasks(unit) {
    return ['read','meaning','listen','build','write','speak'].map((type,i)=>({type,card:unit.cards[[0,0,1,2,3,1][i]]}))
  }
  function resume(course,state) {
    const list=course.units.filter(u=>u.level===state.level)
    const last=list.find(u=>u.id===state.last && !state.progress[u.id]?.done)
    return last||list.find(u=>!state.progress[u.id]?.done)||list[0]
  }
  function deck(course,state) {
    const pool=course.units.filter(u=>state.progress[u.id]?.done||u.level===state.level).flatMap(u=>u.cards)
    const missed=(s=>typeof Stories==='undefined'?[]:Stories.words.filter(c=>s.cards[c.id]&&!s.notes.some(n=>n.en===c.en&&n.fa===c.fa)))(state)
    return [...state.notes.filter(n=>n.en&&n.fa),...missed,...pool].map(c=>({...c, due:state.cards[c.id]?.due||0}))
  }
  function validState(s,course) {
    const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
    const str=(x,max)=>typeof x==='string'&&x.length<=max
    if(!record(s)||s.pair!==course.key||!Object.hasOwn(course.levels,s.level)||!str(s.name,24)||!s.name.trim())return false
    if(![15,30,50,75,100].includes(s.goal)||![0.72,0.92,1.12].includes(s.speed)||typeof s.autoplay!=='boolean'||!str(s.last,60))return false
    if(![s.stats,s.paid,s.progress,s.cards].every(record))return false
    if(!Object.entries(s.stats).every(([d,v])=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isSafeInteger(v)&&v>=0))return false
    if(!Object.values(s.paid).every(v=>v===true))return false
    if(!Object.values(s.progress).every(p=>Number.isInteger(p?.step)&&p.step>=0&&p.step<6&&typeof p.done==='boolean'))return false
    if(!Object.values(s.cards).every(c=>Number.isSafeInteger(c?.due)&&Number.isSafeInteger(c.interval)&&Number.isSafeInteger(c.reps)))return false
    if(s.coach!==undefined){
      const c=s.coach
      if(!record(c)||!str(c.name,28)||!c.name.trim()||!str(c.persona,135)||!str(c.voice,190))return false
      if(!['warm','patient','direct','playful'].includes(c.style)||!['now','end','off'].includes(c.feedback)||![.72,.92,1,1.12].includes(c.rate))return false
      const sizes={skin:6,hair:6,iris:5,shirt:6,setting:5,cut:6,frames:3,beard:3,extra:4}
      if(!Object.entries(sizes).every(([k,n])=>Number.isInteger(c[k])&&c[k]>=0&&c[k]<n))return false
    }
    if(s.reading!==undefined){
      if(!record(s.reading)||!str(s.reading.last,36)||!record(s.reading.positions))return false
      if(!Object.entries(s.reading.positions).every(([k,i])=>/^[a-z0-9-]{1,36}$/.test(k)&&Number.isInteger(i)&&i>=0&&i<500))return false
    }
    if(s.games!==undefined&&(!record(s.games)||!Object.entries(s.games).every(([k,v])=>['match','missing','spell'].includes(k)&&Number.isInteger(v)&&v>=0&&v<=5)))return false
    if(!Array.isArray(s.notes)||!s.notes.every(n=>record(n)&&str(n.id,100)&&/^n-[a-zA-Z0-9-]+$/.test(n.id)&&str(n.en,1200)&&str(n.fa,2000)&&str(n.memo,4000)&&str(n.source,100)&&Number.isSafeInteger(n.date)))return false
    return true
  }
  return {validState,fresh,day,streak,award,schedule,normal,shuffle,tasks,resume,deck}
})()
if(typeof module!=='undefined') module.exports=Learn
