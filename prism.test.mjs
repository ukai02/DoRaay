import test from 'node:test'
import assert from 'node:assert/strict'
import {checkWithPrism,validatePrism} from './prism.mjs'
import {dictateClip} from './dictate.mjs'

test('Prism returns calibrated choices and bounded ambiguity score',async()=>{
 const mock=async(path,body)=>{
  assert.equal(path,'v2/systemone')
  assert.equal(body.model,'sarvam-prism')
  return {answers:{
   materials:{choice:'excluded',probabilities:{included:0.04,excluded:0.93,unclear:0.03}},
   pricing_basis:{choice:'total',probabilities:{total:0.91,per_unit:0.05,unclear:0.04}},
   ambiguity_risk:{score:2.345}
  }}
 }
 const res=await checkWithPrism('₹45,000 labour only',mock)
 assert.equal(res.materials.choice,'excluded')
 assert.equal(res.materials.confidence,0.93)
 assert.equal(res.pricing_basis.choice,'total')
 assert.equal(res.ambiguity_risk,2.35)
})

test('Prism rejects malformed decisions',()=>{
 assert.throws(()=>validatePrism({}))
 assert.throws(()=>validatePrism({answers:{materials:{choice:'guess'},pricing_basis:{choice:'total'}}}))
})

test('Dictate sends trade vocabulary and returns cleaned text + raw transcript',async()=>{
 const mock=async(path,form)=>{
  assert.equal(path,'v2/dictate')
  assert.equal(form.get('language_code'),'ta-IN')
  assert.equal(form.get('mode'),'codemix')
  assert.ok(JSON.parse(form.get('vocabulary')).includes('plywood'))
  return {text:'₹45,000 labour only.',transcript:'uh forty five thousand labour only'}
 }
 const res=await dictateClip(new Blob(['RIFFdata'],{type:'audio/wav'}),'ta',mock)
 assert.equal(res.text,'₹45,000 labour only.')
 assert.equal(res.transcript,'uh forty five thousand labour only')
})

test('Dictate rejects unsupported language or empty clip',async()=>{
 await assert.rejects(()=>dictateClip(new Blob(['x'],{type:'audio/wav'}),'xx',async()=>({})))
 await assert.rejects(()=>dictateClip(new Blob([],{type:'audio/wav'}),'hi',async()=>({})))
})
