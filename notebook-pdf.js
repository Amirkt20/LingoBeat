// Render with the device's text shaper to preserve Persian joining, direction and line breaks.
// Write one compressed image per A4 page so exporting also works without a network or server.
const NotePDF=(()=>{
  function pack(images){
    const encoder=new TextEncoder(), parts=[], offsets=[0]
    let len=0
    function add(data){const bytes=typeof data==='string'?encoder.encode(data):data;parts.push(bytes);len+=bytes.length}
    function object(i,content,stream) {
      offsets[i]=len
      add(`${i} 0 obj\n${content}\n`)
      if(stream){add("stream\n");add(stream);add("\nendstream\n")}
      add("endobj\n")
    }
    add("%PDF-1.4\n%âãÏÓ\n")
    object(1,"<< /Type /Catalog /Pages 2 0 R >>")
    object(2,`<< /Type /Pages /Count ${images.length} /Kids [${images.map((_,i)=>(i*3+3)+' 0 R').join(' ')}] >>`)
    images.forEach((bin,i)=>{
      const idx=i*3+3
      object(idx,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Note ${idx+1} 0 R >> >> /Contents ${idx+2} 0 R >>`)
      object(idx+1,`<< /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Width 1488 /Height 2105 /Length ${bin.length} >>`,bin)
      const draw=encoder.encode("q\n595 0 0 842 0 0 cm\n/Note Do\nQ")
      object(idx+2,`<< /Length ${draw.length} >>`,draw)
    })
    const start=len
    add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`)
    offsets.slice(1).forEach(n=>add(String(n).padStart(10,'0')+' 00000 n \n'))
    add(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`)
    return new Blob(parts,{type:'application/pdf'})
  }
  async function render(notes,makeCanvas=()=>document.createElement('canvas')){
    const canvas=makeCanvas()
    canvas.width=1488; canvas.height=2105
    const c=canvas.getContext('2d')
    const pages=[]
    let top
    function style(size,weight=400,rtl=false,colour='#132c32'){
      c.fillStyle=colour
      c.direction=rtl?'rtl':'ltr'
      c.font=weight+' '+size+'px '+(rtl?'"Vazirmatn", "Geeza Pro", Tahoma, Arial, sans-serif':'Arial, sans-serif')
      c.textAlign=rtl?'right':'left'
    }
    function rule(y){ c.fillStyle='#d5e0df'; c.fillRect(100,y,1288,2) }
    function startPage(){
      c.fillStyle='#ffffff';c.fillRect(0,0,1488,2105)
      style(44,700,false,'#106751');c.fillText('LingoBeat',100,125)
      style(30,500,false,'#516568');c.fillText('ENGLISH     /     MY NOTEBOOK',340,123)
      rule(171);rule(1960)
      style(27,400,false,'#516568')
      c.fillText(new Date().toLocaleDateString('en-GB',{dateStyle:'long'}),100,2021)
      c.textAlign='right';c.fillText('Page '+(pages.length+1),1388,2021)
      top=248
    }
    function finishPage(){
      const image=canvas.toDataURL('image/jpeg',0.94).split(',')[1]
      pages.push(Uint8Array.from(atob(image),v=>v.charCodeAt(0)))
    }
    function line(text,rtl,weight,sz,colour){
      if(top>1914){finishPage();startPage()}
      style(sz,weight,rtl,colour)
      c.fillText(text,rtl?1388:100,top)
      top+=Math.ceil(sz*1.57)
    }
    function paragraph(text,rtl,sz,weight,colour){
      for(const row of text.split(/\r?\n/)){
        const right=rtl??/^[^\p{L}]*[\u0600-\u06ff]/u.test(row)
        style(sz,weight,right,colour)
        let current=''
        for(const word of row.split(/\s+/)){
          if(c.measureText((current+' '+word).trim()).width>1278&&current){
            line(current,right,weight,sz,colour);current=''
          }
          if(c.measureText(word).width>1278) {
            for(const ch of word){
              if(c.measureText(current+ch).width>1278){line(current,right,weight,sz,colour);current=''}
              current+=ch
            }
          }else current+=(current?' ':'')+word
        }
        line(current,right,weight,sz,colour)
      }
    }
    startPage()
    for(const [index,n] of notes.entries()) {
      if(top>1700){finishPage();startPage()}
      line(String(index+1).padStart(2,'0')+'    /    '+n.source,false,600,26,'#15715a')
      if(n.en)paragraph(n.en,false,40,600,'#132c32')
      if(n.fa)paragraph(n.fa,true,39,400,'#1c534b')
      if(n.memo)paragraph(n.memo,null,34,400,'#455457')
      rule(top-12);top+=54
      if(index%10===9) await new Promise(resolve=>setTimeout(resolve,0))
    }
    finishPage()
    return pack(pages)
  }
  return {render}
})()
if(typeof module!=='undefined')module.exports=NotePDF
