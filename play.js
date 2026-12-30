let game=null
const formats=[
  ['match','Match pairs','Pair five English expressions with their Persian meanings.','Layers3','وصل کردن عبارت‌ها'],
  ['missing','Missing word','Complete five lines from the books and films.','BookOpenText','کلمهٔ جاافتاده'],
  ['spell','Listen & spell','Hear a word and put the letters in order.','AudioLines','گوش کن و بنویس']
]
const gameMisses=()=>Stories.words.filter(w=>state.cards[w.id]?.interval===0)
views.games=()=>{
  const needs=gameMisses()
  return heading('Word games','Practise expressions from the library.',btn('language',state.level+' · Change level','subtle'))+
    `<div class="game-list">${formats.map(([id,title,copy,ic,persian],k)=>btn('begin-round',`<span class="game-deco deco-${k}">${icon(ic,30)}<i aria-hidden="true">${['Aa','_ _','♪'][k]}</i></span>
    <div><h2>${title}</h2>${fa(persian)}<span>${copy}</span></div>
    <div class="game-bottom"><small>${icon('Trophy',15)} Best ${state.games?.[id]||0}/5</small><span class="go-chip">${icon('Play',14,'filled')} Play</span></div>`,'panel round-option',id)).join('')}</div>
    <div class="panel padded import-card"><div><h2>${needs.length?'Review '+needs.length+' tricky '+(needs.length===1?'word':'words'):'Spaced review'}</h2>${fa('واژه‌هایی که اشتباه جواب می‌دی به فلش‌کارت‌ها می‌رن تا دوباره مرورشون کنی.','muted')}</div>${btn('go',iconText('Layers','Flashcards'),'subtle','cards')}</div>`
}
function deal(id){
  const pool=Learn.shuffle(Stories.words.filter(w=>w.level===state.level&&(id!=='spell'||/^[a-z]{3,12}$/i.test(w.en))))
  const picked=[]
  for(const w of pool.sort((a,b)=>Number(state.cards[b.id]?.interval===0)-Number(state.cards[a.id]?.interval===0))){
    if(picked.some(x=>x.en.toLowerCase()===w.en.toLowerCase()||x.fa===w.fa))continue
    picked.push(w)
    if(picked.length===5)break
  }
  return picked
}
function startRound(id){
  const spec=formats.find(x=>x[0]===id)
  if(!spec)return
  const words=deal(id)
  if(words.length!==5)return toast('Try another game for this level.')
  game={id,title:spec[1],words,other:Learn.shuffle(words),i:0,bad:new Set(),paired:new Set(),pair:[null,null],tries:0,finished:false,feedback:'',answer:null}
  resetTurn()
  go('game')
}
function resetTurn(){
  const g=game,w=g.words[g.i]
  g.answer=null;g.feedback='';g.letters=[];g.selected=[]
  if(g.id==='missing'){
    const lower=w.example.toLowerCase(),a=lower.indexOf(w.en.toLowerCase())
    g.prompt=w.example.slice(0,a)+' _____ '+w.example.slice(a+w.en.length)
    g.options=Learn.shuffle([w,...Learn.shuffle(g.words.filter(o=>o!==w&&!lower.includes(o.en.toLowerCase()))).slice(0,2)])
  }
  if(g.id==='spell'){
    g.letters=Learn.shuffle(w.en.toLowerCase().split(''))
    if(g.letters.join('')===w.en.toLowerCase())g.letters.push(g.letters.shift())
  }
}
function recordMiss(w){
  if(game.bad.has(w.id))return
  game.bad.add(w.id)
  const saved=state.notes.find(n=>n.en===w.en&&n.fa===w.fa)
  const id=saved?.id||w.id
  state.cards[id]={...Learn.schedule(state.cards[id],'again'),due:Date.now()}
  save()
}
function finishRound(){
  const g=game
  if(g.finished)return
  g.finished=true
  g.score=5-g.bad.size
  state.games??={}
  state.games[g.id]=Math.max(state.games[g.id]||0,g.score)
  g.earned=Learn.award(state,'game-'+g.id+'-'+Learn.day(),5+g.score)
  save();render()
}
function pairChoice(side,k){
  const g=game
  if(!g||g.id!=='match'||g.finished)return
  const w=(side?g.other:g.words)[+k]
  if(!w||g.paired.has(w.id))return
  g.pair[side]=g.pair[side]===w?null:w
  g.feedback=''
  const [a,b]=g.pair
  if(a&&b){
    g.tries++
    if(a===b){
      g.paired.add(a.id)
      g.feedback='Matched · '+a.en+' ✓'
    }else{
      recordMiss(a)
      g.feedback='Try again · '+a.en+' — '+a.fa
    }
    g.pair=[null,null]
  }
  if(g.paired.size===5)return finishRound()
  redraw()
}
function pairing(){
  const g=game
  return `<p class="muted">Pick an English phrase and its meaning.</p>
    <div class="pair-grid">${[g.words,g.other].map((list,side)=>`<div>${list.map((w,k)=>{
      const locked=g.paired.has(w.id), selected=g.pair[side]===w
      return btn(side?'pick-fa':'pick-en',(locked?icon('Check',14):'')+esc(side?w.fa:w.en),'pair '+(locked?'paired':selected?'picked':''),k,(side?'lang="fa" dir="rtl" ':'')+'aria-pressed="'+selected+'" '+(locked?'disabled':''))
    }).join('')}</div>`).join('')}</div>
    <p class="match-out" dir="auto" role="status">${esc(g.feedback)}</p>`
}
function judge(value){
  const g=game
  if(!g||g.finished||g.answer!==null)return
  const word=g.words[g.i]
  g.answer=value
  g.correct=Learn.normal(value)===Learn.normal(word.en)
  if(!g.correct)recordMiss(word)
  redraw()
}
function challenge(){
  const g=game,w=g.words[g.i],locked=g.answer!==null
  let body
  if(g.id==='missing'){
    body=`<h2 class="question">${esc(g.prompt)}</h2>${fa(w.translation,'muted')}<div class="choices">${g.options.map((o,i)=>btn('choose-word',esc(o.en),'choice '+(locked?o===w?'right':o.en===g.answer?'wrong':'':''),i,locked?'disabled':'')).join('')}</div>`
  }else{
    body=`<div class="centered">${btn('say',iconText('Volume2','Play word'),'primary',w.en)}${btn('say','Slower','subtle slow',w.en)}</div>${fa(w.fa,'meaning')}
      <div class="words spelling">${g.letters.map((l,i)=>btn('letter',g.selected[i]===undefined?'·':esc(g.letters[g.selected[i]]),'token',g.selected[i]??'',locked||g.selected[i]===undefined?'disabled':'')).join('')}</div>
      <div class="words spelling">${g.letters.map((l,i)=>btn('letter',esc(l),'token',i,locked||g.selected.includes(i)?'disabled':'')).join('')}</div>
      ${locked?'':btn('spell-check','Check spelling','primary full','',g.selected.length!==g.letters.length?'disabled':'')}`
  }
  if(locked)body+=`<div class="answer ${g.correct?'right':'wrong'}" role="status"><strong>${g.correct?'Correct':'Review added'} · ${esc(w.en)}</strong><p>${esc(w.example)}</p>${fa(w.translation)}
    ${btn('save-game',iconText('Bookmark','Save word'),'link',g.i)}</div>${btn('next-word',g.i<4?'Continue':'See results','primary full')}`
  return body
}
views.game=()=>{
  const g=game
  if(g.finished)return `<section class="lesson-wrap"><div class="panel quiz complete">${icon('Trophy',45,'gold')}<h1>${g.score} / 5 on the first try</h1>
   <p>${g.earned?'+'+g.earned+' XP':'Extra practice complete'} · ${g.bad.size} for review</p>
   <div class="centered">${btn('go','All games','subtle','games')}${btn('begin-round','Play again','primary',g.id)}</div></div>
   <section class="panel padded group">${g.words.map((w,i)=>phraseRow(w,i,'save-game')).join('')}</section></section>`
  const n=g.id==='match'?g.paired.size:g.i+1
  return `<section class="lesson-wrap"><div class="toolbar">${round('go','ChevronLeft','Leave game','games')}<h1>${esc(g.title)}</h1><span>${n} / 5</span></div>
    ${bar(n*20)}<div class="panel quiz">${g.id==='match'?pairing():challenge()}</div></section>`
}
Object.assign(actions,{
  'begin-round':startRound,
  'pick-fa':k=>pairChoice(1,k),
  'pick-en':k=>pairChoice(0,k),
  'choose-word':k=>judge(game.options[k].en),
  letter:k=>{
    const a=game.selected,i=+k
    if(game.answer!==null||!game.letters[i])return
    if(a.includes(i))a.splice(a.indexOf(i),1);else a.push(i)
    redraw()
  },
  'spell-check':()=>{if(game.selected.length===game.letters.length)judge(game.selected.map(i=>game.letters[i]).join(''))},
  'next-word':()=>{
    if(game.finished||game.answer===null)return
    if(++game.i>=5)return finishRound()
    resetTurn();redraw()
  },
  'save-game':k=>{const w=game.words[k];editNote({...w,memo:w.example+'\n'+w.translation},w.source)}
})
