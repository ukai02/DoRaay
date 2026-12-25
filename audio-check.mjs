import assert from 'node:assert/strict'
import {topics} from './guide.mjs'
const host=process.env.DORAAY_URL||'http://127.0.0.1:4206'
let count=0
for(const lang of ['hi','te','en']){
 for(const topic of Object.keys(topics)){
  const r=await fetch(host+'/guide?lang='+lang+'&topic='+topic,{method:'POST',headers:{'X-DoRaay':'1'}})
  if(!r.ok){ console.log(lang,topic,r.status);continue }
  const {text,audio}=await r.json()
  const bytes=Buffer.from(audio,'base64')
  assert.equal(bytes.toString('ascii',8,12),'WAVE')
  assert.ok(bytes.length>8000&&new Set(bytes.subarray(2000,7000)).size>8)
  console.log(lang,topic,text,bytes.length)
  count++
 }
}
assert.equal(count,18)
