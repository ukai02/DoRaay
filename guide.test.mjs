import assert from 'node:assert/strict'
import test from 'node:test'
import {guide,workAnswer,translate} from './guide.mjs'
import {reconcile} from './resolve.mjs'
import {revision} from './review.mjs'
test('Only identical nonempty values match across languages',()=>{
 for(const [a,b,expected] of [['included','excluded',false],['500 total','500 per foot',false],['500','5000',false],['','',false],['0','0',true],['2027-01-01','2027-01-02',false],['included','included',true]]){
   assert.equal(reconcile({value:a,quote:'हिन्दी'},{value:b,quote:'తెలుగు'}),expected)
 }
 assert.equal(reconcile({},{}),false)
})
test('Translate before synthesis and cache only by topic and language',async()=>{
 const calls=[],cache=new Map()
 const call=async(p,b)=>{calls.push([p,b]);return p==='translate'?{translated_text:'पैसे कौन देगा?'}:{audios:['UklGRabc']}}
 await guide('price','hi',call,cache)
 await guide('price','hi',call,cache)
 assert.deepEqual(calls.map(x=>x[0]),['translate','text-to-speech'])
 assert.equal(calls[1][1].text,'पैसे कौन देगा?')
 await guide('price','en',call,cache)
 assert.equal(calls.length,3)
 await assert.rejects(guide('unexpected','en',call,cache))
 await assert.rejects(guide('price','zz',call,cache))
})
test('Reject untranslated output, invalid audio and changed quantities',async()=>{
 await assert.rejects(translate('work','en','te',async()=>({translated_text:'work'})))
 await assert.rejects(guide('work','en',async()=>({audios:['broken']}),new Map()))
 await assert.rejects(workAnswer({answer:'2 अलमारी'},'hi',async()=>({translated_text:'3 wardrobes'})))
 assert.equal((await workAnswer({answer:'2 अलमारी'},'hi',async()=>({translated_text:'2 Wardrobes.'}))).value,'2 wardrobes')
})
test('A new response invalidates earlier confirmations',()=>{
 assert.deepEqual(revision({version:3,confirmed:[true,true]}),{version:4,confirmed:[false,false]})
})
