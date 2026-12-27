import {readFileSync,writeFileSync} from 'node:fs'
const read=n=>readFileSync(n,'utf8').replace(/^\uFEFF/,'')
const assets=Object.fromEntries(['index.html','style.css','review.mjs','app.js','resolve.mjs','card.mjs','scene.svg','story.mjs','check.mjs','history.mjs','languages.mjs'].map(n=>['/'+n,read(n)]))
const server=read('server.mjs')
const samples=server.slice(server.indexOf('const examples'),server.indexOf('const cache'))
const api=server.slice(server.indexOf('async function sarvam'),server.indexOf('const assets')).replace('process.env.SARVAM_API_KEY','env.SARVAM_API_KEY')
writeFileSync('worker.generated.mjs',read('quote.mjs')+'\n'+read('guide.mjs')+'\n'+read('compare.mjs')+'\n'+samples+'\nconst assets='+JSON.stringify(assets)+'\n'+
'const usage=new Map(), cache=new Map();let total=0,day=-1;export default {async fetch(req,env){\n'+api+read('worker-body.txt')+'\n}}')
