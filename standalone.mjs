// Produce a single-file, guest-mode edition. Only browser assets are included.
import {readFileSync,writeFileSync} from 'node:fs'
const root=new URL('./',import.meta.url)
const read=file=>readFileSync(new URL(file,root),'utf8')
const uri=(file,mime)=>'data:'+mime+';base64,'+readFileSync(new URL(file,root)).toString('base64')
const css=read('styles.css').replace(/url\("(.*?\.webp)"\)/g,(_,file)=>'url("'+uri(file,'image/webp')+'")')
const mark=uri('mark.svg','image/svg+xml')
const scripts=[]
const html=read('index.html').replace(/<script defer src="([\w.-]+)"><\/script>/g,(_,file)=>{
  let source=read(file)
  if(file==='app.js')source=source.replaceAll('mark.svg',mark)
  if(file==='library.js')source=source.replace(/scene-\d\.mp4/g,file=>uri(file,'video/mp4'))
  if(source.includes('</script>'))throw Error('Inline script contains a closing tag')
  scripts.push('<script>\n'+source+'\n</script>')
  return ''
}).replace('<html lang="en">','<html lang="en" data-standalone>')
  .replace(/  <link rel="(?:apple-touch-icon|manifest)"[^>]+>\n/g,'')
  .replace('href="mark.svg"','href="'+mark+'"')
  .replace('<link rel="stylesheet" href="styles.css">',()=>'<style>'+css+'</style>')
  .replace(/<div id="app">.*?<\/div>/,'<div id="app"></div>')
  .replace('</body>',()=>scripts.join('\n')+'\n</body>')
  .replace('</html>',()=>'</html>\n<!--\n'+(read('LUCIDE-LICENSE.txt')+'\n'+read('WLLAMA-LICENSE.txt')).replaceAll('--','—')+'\n-->\n')
writeFileSync(process.argv[2]||'LingoBeat.html',html)
