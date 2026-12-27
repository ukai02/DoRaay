import test from 'node:test'
import assert from 'node:assert/strict'
import {locales} from './languages.mjs'
import {quoteText,readQuote} from './quote.mjs'
import {localNumber,chooseCheck} from './check.mjs'
import {fixedGap,baseline,snapshot} from './history.mjs'
import {workAnswer} from './guide.mjs'
import {buildCard} from './card.mjs'
test('Compare fixed amounts in paise and leave unknown or unit rates open',()=>{
 assert.equal(fixedGap('45000 total','48000 total'),3000)
 assert.equal(fixedGap('125.55 total','120.50 total'),-5.05)
 for(const v of ['500 per foot','?',undefined,''])assert.equal(fixedGap(v,'500 total'),null)
})
test('Snapshots are independent and require two matching confirmations',()=>{
 const {rows,notes}=baseline()
 const state={version:2,confirmed:[true,false]}
 assert.throws(()=>snapshot(rows,notes,state,false))
 state.confirmed[1]=true
 const old=snapshot(rows,notes,state,false)
 rows[0].sides[0].value='2 wardrobes'
 assert.equal(old.rows[0].sides[0].value,'1 wardrobe')
 assert.throws(()=>snapshot(rows,notes,state,false))
})
test('A changed total needs a fresh price check even if both notes match',()=>{
 const {rows}=baseline()
 rows[1].changedTotal=true
 assert.equal(chooseCheck(rows).key,'price')
})
test('Filter document markup and reject incomplete results or invalid images',async()=>{
 const data={status:'completed',documents:[{pages:[{blocks:[{text:'<td>₹500<br>per foot</td>'}]}]}]}
 assert.equal(quoteText(data),'₹500\nper foot')
 data.documents[0].partial=true
 assert.throws(()=>quoteText(data))
 await assert.rejects(readQuote(new Blob(['x'.repeat(100)],{type:'image/png'})))
})
test('Regional numerals and decimal input',()=>{
 for(const s of ['५००','৫০০','೫೦೦','௫௦௦','౫౦౦'])assert.equal(localNumber(s),'500')
})
for(const [lang,l] of Object.entries(locales))test(lang+' localized prompts, unit choices and card',async()=>{
 for(const [k,n] of Object.entries({intake:15,labels:17,answers:21,extra:2,recall:8,numeric:11})){
 assert.equal(l[k].length,n)
 assert.ok(l[k].every(Boolean))
 }
 const {rows}=baseline()
 rows[0].sides.forEach(s=>s.value='1 wardrobe with 2 drawers')
 const [card]=await buildCard(rows,[lang,'en'],async(answer,to)=>to==='en'?answer:(await workAnswer({answer,forCard:true},to)).value)
 assert.deepEqual(card.lines[0][1].match(/\d+/g),['1','2'])
 assert.match(card.lines[1][1],/45,000/)
})
