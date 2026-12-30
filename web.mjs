import {files} from './assets.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
const out=resolve(process.argv[2]||'dist')
mkdirSync(out,{recursive:true})
const hash=createHash('sha256')
for(const name of files.filter(x=>x!=='sw.js')){
  let data=readFileSync(new URL(name,import.meta.url))
  if(name==='index.html')data=Buffer.from(data.toString().replace('<html lang="en">',process.argv.includes('--hosted')?'<html lang="en" data-static data-hosted>':'<html lang="en" data-static>'))
  hash.update(data)
  writeFileSync(join(out,name),data)
}
const worker=readFileSync(new URL('sw.js',import.meta.url),'utf8')
const rev=hash.update(worker).digest('hex').slice(0,16)
writeFileSync(join(out,'sw.js'),worker.replace(/const BUILD='[^']+'/,`const BUILD='${rev}'`))
console.log('Built',files.length,'browser files at',out,rev)
