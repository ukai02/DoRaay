import {readFileSync,writeFileSync} from 'node:fs'
const read=n=>readFileSync(n,'utf8').replace(/^\uFEFF/,'')
const assets=Object.fromEntries(['index.html','style.css','review.mjs','review-language.mjs','app.js','resolve.mjs','card.mjs','scene.svg','story.mjs','check.mjs','history.mjs','languages.mjs','qr.mjs','pair.mjs','vault.mjs','explain.mjs'].map(n=>['/'+n,read(n)]))
const internal=n=>read(n).replace(/^export /gm,'')
const server=read('server.mjs')
const samples=server.slice(server.indexOf('const examples'),server.indexOf('const cache'))
const api=server.slice(server.indexOf('async function sarvam'),server.indexOf('import {localRooms}')).replace('process.env.SARVAM_API_KEY','env.SARVAM_API_KEY')
writeFileSync('worker.generated.mjs',internal('room.mjs')+'\n'+read('room-worker.txt')+'\n'+api.replace('function sarvam(', 'function roomSarvam(env,')+'\n'+internal('quote.mjs')+'\n'+internal('guide.mjs')+'\n'+internal('compare.mjs')+'\n'+internal('prism.mjs')+'\n'+internal('dictate.mjs')+'\n'+samples+'\nconst assets='+JSON.stringify(assets)+'\n'+
'const usage=new Map(), cache=new Map();let total=0,day=-1;export default {async fetch(req,env){\n'+api+read('worker-body.txt')+'\n}}')
