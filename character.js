// Character options are selected from these tables, never interpolated from imported SVG.
const Coach=(()=>{
  const palettes={
    skin:[['Ivory','#ffe2c9'],['Honey','#ebad84'],['Sand','#d38b68'],['Umber','#a86042'],['Deep','#754237'],['Espresso','#502d27']],
    hair:[['Ink','#252331'],['Chocolate','#57322c'],['Copper','#ae5332'],['Honey','#dca55d'],['Silver','#b3bccb'],['Violet','#594080']],
    iris:[['Brown','#663c28'],['Hazel','#98903e'],['Green','#398071'],['Blue','#4576a6'],['Charcoal','#353340']],
    shirt:[['Juniper','#2d776d'],['Lavender','#8b81c0'],['Sienna','#be5d3c'],['Gold','#d99c36'],['Marine','#36659c'],['Midnight','#32334c']],
    setting:[['Teal','#73dec2'],['Lilac','#b7abfb'],['Dusk','#ffa678'],['Sky','#86c3ff'],['Rose','#fba8c7']]
  }
  const styles={warm:'Warm',patient:'Patient',direct:'Direct',playful:'Playful'}
  const fields={cut:['Waves','Crop','Curls','Bun','Buzz','Bald'],frames:['None','Round','Square'],beard:['None','Stubble','Full'],extra:['None','Earbuds','Hoops','Headset']}
  const base={name:'Maya',style:'warm',persona:'',cut:0,skin:1,hair:1,iris:0,frames:1,beard:0,extra:3,shirt:0,setting:0,voice:'',rate:.92,feedback:'now'}
  const looks={...fields,...palettes}
  const presets=[
    {...base},
    {...base,name:'Noah',cut:1,hair:0,iris:2,skin:2,beard:1,frames:0,extra:1,shirt:4,setting:3,style:'direct'},
    {...base,name:'Zoe',skin:4,hair:0,cut:2,iris:0,frames:0,shirt:3,setting:1,extra:2,style:'playful'},
    {...base,name:'Alex',cut:4,hair:2,iris:3,skin:0,frames:2,shirt:5,setting:2,beard:2,style:'patient'}]
  function current(data=state.coach){
    const c={...base}
    if(!data||typeof data!=='object')return c
    for(const [k,v] of Object.entries(looks))if(Number.isInteger(data[k])&&data[k]>=0&&data[k]<v.length)c[k]=data[k]
    for(const [k,n] of [['name',28],['persona',135],['voice',190]]){
      if(typeof data[k]==='string')c[k]=data[k].replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n)
    }
    c.name=c.name||base.name
    if(Object.hasOwn(styles,data.style))c.style=data.style
    if([.72,.92,1,1.12].includes(data.rate))c.rate=data.rate
    if(['now','end','off'].includes(data.feedback))c.feedback=data.feedback
    return c
  }
  function shade(hex,k){
    const n=parseInt(hex.slice(1),16)
    return 'rgb('+[16,8,0].map(s=>Math.round(k>0?((n>>s)&255)*(1-k)+255*k:((n>>s)&255)*(1+k))).join(',')+')'
  }
  function portrait(c,id='main'){
    const [skin,hair,iris,shirt,back]=['skin','hair','iris','shirt','setting'].map(k=>palettes[k][c[k]][1])
    const deep=shade(skin,-.28),lip=shade(skin,-.34),dark=shade(hair,-.44),line=shade(hair,.12)
    const fill=k=>'url(#lb-'+id+'-'+k+')'
    const grad=(k,a,b)=>`<linearGradient id="lb-${id}-${k}" x1="0" x2=".8" y1=".1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
    const hairdo=[
      `<path d="M56 133Q28 45 100 29Q139 14 153 38Q216 43 184 152L175 105Q151 95 129 62Q113 87 70 102L62 151Z" fill="${fill('hair')}"/>
       <path d="M132 45Q122 73 73 91M145 51Q151 76 181 94M63 84Q70 44 112 39" stroke="${line}" stroke-width="3" fill="none"/>`,
      `<path d="M59 137Q38 93 60 68L46 66L61 59L50 49Q77 12 126 25L120 14Q163 18 179 52Q202 70 181 139L173 102L157 72Q103 92 76 78L68 103Z" fill="${fill('hair')}"/>
       <path d="M62 54Q89 27 125 43M70 66Q102 43 138 54M166 56Q181 68 180 95" stroke="${line}" stroke-width="4" fill="none"/>`,
      `<g fill="${fill('hair')}">${[[60,86,22],[69,61,24],[85,45,24],[112,38,26],[135,43,27],[159,48,22],[175,67,22],[181,94,18],[89,69,20],[120,66,19],[152,73,18]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`,
      `<path d="M57 132Q25 37 119 35Q207 37 182 130L167 91Q134 70 127 64Q104 90 72 94Z" fill="${fill('hair')}"/>
       <path d="M60 92Q64 53 119 47M70 89Q83 66 103 62M143 52Q172 64 176 85" fill="none" stroke="${line}" stroke-width="3"/>`,
      `<path d="M58 127Q42 36 120 37Q198 39 182 127L172 94L158 73Q122 78 82 73L68 91Z" fill="${fill('hair')}"/>`,''
    ][c.cut]
    const pair=content=>`<g>${content}</g><g transform="translate(240 0) scale(-1 1)">${content}</g>`
    const curls=c.cut===2?`<g fill="${dark}">${Array.from({length:18},(_,i)=>`<circle cx="${120+74*Math.cos(i*.349)}" cy="${101+59*Math.sin(i*.349)}" r="${20+i%3*3}"/>`).join('')}</g>`:''
    return `<svg class="coach-svg" viewBox="0 0 240 240" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <defs>${grad('bg',shade(back,.18),shade(back,-.48))}${grad('hair',shade(hair,.08),dark)}${grad('shirt',shade(shirt,.18),shade(shirt,-.35))}${grad('face',shade(skin,.15),shade(skin,-.08))}</defs>
      <rect width="240" height="240" fill="${fill('bg')}"/>
      <circle cx="120" cy="186" r="113" fill="#ffffff" opacity=".14"/>
      <path d="M-1 178L181 -1M14 192L207 -1M20 207L234 0" stroke="#fff" opacity=".1" stroke-width="2"/>
      <g transform="translate(0 -3)">
      ${c.cut===0?`<path d="M49 85Q30 133 42 160Q27 193 48 215Q80 238 116 205Q171 236 199 207Q218 171 193 149L189 86Z" fill="${dark}"/>`:c.cut===3?`<ellipse cx="122" cy="40" rx="38" ry="33" fill="${fill('hair')}"/>`:curls}
      <path d="M13 250Q22 213 52 207L92 191H148L188 207Q221 216 227 250" fill="${fill('shirt')}"/>
      <path d="M36 240Q42 217 61 214M176 214L194 240" stroke="#fff" stroke-opacity=".16" stroke-width="3"/>
      <path d="M91 166L92 191L78 198Q116 244 162 198L148 191L149 166Z" fill="${skin}"/>
      <path d="M91 166L92 190Q127 216 148 184L149 166Z" fill="${deep}"/>
      <path d="M78 199Q116 243 162 199" stroke="${shade(shirt,-.35)}" stroke-width="8"/>
      ${pair(`<path d="M64 117Q42 103 46 132Q50 154 66 149" fill="${skin}"/><path d="M53 125Q59 121 60 136" stroke="${deep}" stroke-width="3"/>`)}
      <path d="M58 112Q57 47 120 46Q184 46 182 112L178 144Q173 175 139 190Q120 198 101 190Q67 174 62 144Z" fill="${fill('face')}"/>
      ${hairdo}
      ${pair(`<path d="M74 106Q89 96 105 105" stroke="${dark}" stroke-width="${c.beard?6:4.7}"/>
      <g class="blink-eye"><path d="M76 122Q89 109 105 122Q90 134 76 122Z" fill="#fffdf4"/><circle cx="91" cy="121" r="7.5" fill="${iris}"/><circle cx="91" cy="121" r="4.3" fill="#231e29"/><circle cx="93.2" cy="118.6" r="1.8" fill="white"/>
      <path d="M75 119Q89 109 105 120" stroke="${dark}" stroke-width="2.8"/></g>
      <ellipse cx="82" cy="140" rx="13" ry="5.8" fill="#eb7864" opacity=".26"/>`)}
      <path d="M118 125L113 142Q118 146 125 143" stroke="${deep}" stroke-width="3"/>
      ${c.beard?`<path d="M61 122L74 147Q81 158 94 155Q119 143 146 155Q161 160 178 125Q183 163 154 185Q124 213 89 187Q57 162 61 122Z" fill="${hair}" opacity="${c.beard===1?.26:.95}"/><ellipse cx="120" cy="163" rx="23" ry="10" fill="${skin}"/>`:''}
      ${c.frames?`<g stroke="#252232" stroke-width="4" fill="#c6f7ed" fill-opacity=".09">${pair(`<rect x="68" y="106" width="43" height="33" rx="${c.frames===1?17:8}"/><path d="M58 112L68 115"/>`)}<path d="M111 118Q120 112 129 118"/></g>`:''}
      <g class="coach-mouth"><path d="M101 158Q120 165 139 158Q121 182 101 158Z" fill="#733d41"/>
      <path d="M105 160Q120 164 135 160Q120 170 105 160Z" fill="#fff5ec"/><path d="M102 158Q120 165 138 158" stroke="${lip}" stroke-width="1.6"/></g>
      ${c.extra===1?pair('<rect x="50" y="130" width="7" height="20" rx="3" fill="#fff"/><circle cx="55" cy="131" r="6" fill="#e1edef"/>'):c.extra===2?pair('<ellipse cx="54" cy="153" rx="6" ry="11" stroke="#ffe0a2" stroke-width="4"/>'):c.extra===3?`<path d="M44 120C31 0 210 0 196 120" stroke="#1b2030" stroke-width="10"/><path d="M43 93C59 3 182 3 197 93" stroke="#454b5c" stroke-width="3"/>
        ${pair(`<rect x="35" y="104" width="25" height="46" rx="11" fill="#222739"/><rect x="34" y="111" width="11" height="31" rx="5.5" fill="#465063"/><path d="M49 112V141" stroke="${back}" stroke-width="2.5"/>`)}
        <path d="M196 143Q193 172 151 172" stroke="#1c1e30" stroke-width="4"/><rect x="142" y="167" width="20" height="10" rx="5" fill="#232536"/>`:''}
      </g></svg>`
  }
  return {base,fields,palettes,styles,presets,current,portrait,looks}
})()
if(typeof module!=='undefined')module.exports=Coach

// Edits are staged until Save, including live preview changes and preset looks.
let coachDraft,coachSection
function coachOptions(items,value){
  return Object.entries(items).map(([v,name])=>`<option value="${esc(v)}" ${String(value)===v?'selected':''}>${esc(name)}</option>`).join('')
}
function coachVoiceOptions(d){
  const items={'':'Device English'}
  for(const v of VoiceSession.voices())items[v.voiceURI]=v.name+' · '+v.lang
  if(d.voice&&!Object.hasOwn(items,d.voice))items[d.voice]='Device English (preferred voice unavailable)'
  return coachOptions(items,d.voice)
}
function coachEditor(){
  if(chat.busy)return
  VoiceSession.end()
  coachDraft=Coach.current()
  coachSection='look'
  showDialog('Create your tutor',`<form id="coach-form" novalidate>
    <div class="portrait-row">
      <div id="coach-preview">${Coach.portrait(coachDraft,'preview')}</div>
      <div><label>Name<input name="coachName" value="${esc(coachDraft.name)}" maxlength="28" required autocomplete="off" dir="auto"></label>
      ${btn('test-voice',icon('Volume2',17)+'Hear voice','link')}</div>
    </div>
    <div class="coach-tabs">${[['look','Appearance'],['mind','Personality'],['sound','Voice']].map(([key,title])=>btn('coach-tab',title,'',key,'aria-pressed="'+(key===coachSection)+'"')).join('')}</div>
    <div id="coach-fields">${coachFields()}</div>
    <footer><button class="primary full">${icon('Check',18)}Save tutor</button></footer></form>`,true)
}
function coachFields(){
  const d=coachDraft
  if(coachSection==='mind')return `<label>Conversation style<select name="style">${coachOptions(Coach.styles,d.style)}</select></label>
    <label>Who is your tutor?<textarea name="persona" rows="3" maxlength="135" dir="auto" placeholder="A London chef who loves jazz and asks about my weekend.">${esc(d.persona)}</textarea></label>
    ${fa('به انگلیسی، نقش و علایق مربی‌ات رو بنویس تا مدل مکالمه ازش استفاده کنه.','muted')}
    <label>Corrections<select name="feedback">${coachOptions({now:'After each turn',end:'Only in my review',off:'No corrections'},d.feedback)}</select></label>`
  if(coachSection==='sound')return `<label>English voice<select name="voice" id="coach-voice">${coachVoiceOptions(d)}</select></label>
    <label>Speaking speed<select name="rate">${coachOptions({'0.72':'Slow · 0.72×','0.92':'Clear · 0.92×','1':'Natural · 1×','1.12':'Brisk · 1.12×'},d.rate)}</select></label>
    ${fa('صداها از دستگاهت میان. برای شنیدن نمونه، روی دکمهٔ کنار تصویر بزن.','muted')}`
  return `<div class="preset-strip">${Coach.presets.map((p,i)=>btn('coach-preset',Coach.portrait(p,'preset'+i),'',i,'aria-label="Use '+esc(p.name)+'’s appearance"')).join('')}${round('coach-random','Shuffle','Random appearance')}</div>`+
    Object.entries({cut:'Hair style',hair:'Hair colour',skin:'Skin tone',iris:'Eye colour',shirt:'Outfit',frames:'Glasses',beard:'Beard',extra:'Accessory',setting:'Background'}).map(([key,title])=>{
      const list=Coach.looks[key]
      const color=!!Coach.palettes[key]
      return `<div class="coach-attribute"><strong>${title}</strong><div role="group" aria-label="${title}" class="${color?'colours':'picks'}">${list.map((v,i)=>btn('coach-pick',color?`<span style="background:${v[1]}"></span>`:esc(v),'',key+'-'+i,`aria-label="${title} · ${color?v[0]:v}" aria-pressed="${d[key]===i}"`)).join('')}</div></div>`
    }).join('')
}
function updatePortrait(){
  $('#coach-preview').innerHTML=Coach.portrait(coachDraft,'preview')
  for(const b of $$('#coach-fields [data-do="coach-pick"]')){
    const [key,i]=b.dataset.id.split('-')
    b.setAttribute('aria-pressed',String(coachDraft[key]===+i))
  }
}
function editVoiceField(event){
  const el=event.target
  if(!coachDraft||el.form?.id!=='coach-form')return
  const key=el.name
  if(key==='coachName')coachDraft.name=el.value
  else if(['style','voice','persona','feedback','rate'].includes(key))coachDraft[key]=key==='rate'?Number(el.value):el.value
}
document.addEventListener('input',editVoiceField)
document.addEventListener('change',editVoiceField)
window.speechSynthesis?.addEventListener?.('voiceschanged',()=>{
  const picker=$('#coach-voice')
  if(picker&&coachDraft)picker.innerHTML=coachVoiceOptions(coachDraft)
})
forms['coach-form']=data=>{
  if(!data.get('coachName')?.trim())return fail(Error('Choose a name for your tutor.'))
  coachDraft.name=data.get('coachName')
  const before=Coach.current()
  state.coach=Coach.current(coachDraft)
  if(state.coach.feedback==='off')for(const t of chat.turns){delete t.correction;delete t.reason}
  if(!chat.story&&chat.turns.length===1&&before.name!==state.coach.name)chat=newChat(chat.scenario)
  VoiceSession.pause()
  coachDraft=null;save();closeDialog();redraw();toast('Tutor saved')
}
Object.assign(actions,{
  'create-coach':coachEditor,
  'coach-tab':value=>{
    coachSection=value
    for(const b of $$('.coach-tabs button'))b.setAttribute('aria-pressed',String(b.dataset.id===value))
    $('#coach-fields').innerHTML=coachFields()
    $('#dialog').scrollTop=0
  },
  'coach-preset':i=>{for(const key of Object.keys(Coach.looks))coachDraft[key]=Coach.presets[i][key];updatePortrait()},
  'coach-random':()=>{for(const [k,v] of Object.entries(Coach.looks))coachDraft[k]=Math.floor(Math.random()*v.length);updatePortrait()},
  'coach-pick':value=>{const [key,index]=value.split('-');coachDraft[key]=+index;updatePortrait()},
  'test-voice':()=>{const d=Coach.current(coachDraft);VoiceSession.speak("Hi, I'm "+d.name+". What would you like to talk about today?",d,true)}
})
