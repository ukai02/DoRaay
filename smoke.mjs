import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:4189},stdio:['ignore','pipe','inherit']})
try{
  await once(server.stdout,'data')
  for(const lang of ['hi','te','en']){
    const post=async(path,body)=>{
      const r=await fetch('http://127.0.0.1:4189/'+path+'?lang='+lang,{method:'POST',headers:{'X-DoRaay':'1'},body})
      if(!r.ok) throw Error(await r.text())
      return r
    }
    const audio=await (await post('example')).blob()
    const text=await (await post('transcribe',audio)).text()
    console.log(lang,audio.size,text)
    assert.match(text,lang==='hi'?/[ऀ-ॿ]/:lang==='te'?/[ఀ-౿]/:/wardrobe/i)
  }
}finally{server.kill()}
