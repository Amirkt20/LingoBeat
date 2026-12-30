import {readFileSync} from 'node:fs'
// Use the same explicit browser allowlist in the static build and the Node server.
const worker=readFileSync(new URL('./sw.js',import.meta.url),'utf8')
export const files=[...worker.match(/const ASSETS='([^']+)'/)[1].split(' '),'sw.js','scene-0.mp4','scene-1.mp4','scene-2.mp4','LUCIDE-LICENSE.txt','WLLAMA-LICENSE.txt']
export const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',webp:'image/webp',png:'image/png',webmanifest:'application/manifest+json',mp4:'video/mp4',txt:'text/plain; charset=utf-8'}
