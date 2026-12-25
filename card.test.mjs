import test from 'node:test'
import assert from 'node:assert/strict'
import {buildCard,cardText,wrap} from './card.mjs'
import {workAnswer} from './guide.mjs'
const fake=async(v,l)=>l+' '+v
function terms(price='45000 total',advance='0'){
 return ['work','price','materials','advance','deadline'].map((key,i)=>{
   const value=['1 wardrobe',price,'included',advance,'2027-01-15'][i]
   return {key,status:'same',sides:[{value,quote:'PRIVATE'},{value}]}
 })
}
for(const a of ['hi','te','en'])for(const b of ['hi','te','en']){
 test('Card '+a+' / '+b,async()=>{
   const cols=await buildCard(terms(),[a,b],fake)
   assert.equal(new Set(cols.map(c=>c.lang)).size,2)
   assert.equal(cols[0].lang,a)
   if(a!==b)assert.equal(cols[1].lang,b)
   for(const c of cols){
     assert.equal(c.lines.length,5)
     assert.match(c.lines[1][1],/^₹45,000 /)
     assert.equal(c.lines[3][1],'₹0')
     assert.match(c.lines[4][1],/2027/)
   }
   const msg=cardText(cols,'SAMPLE')
   assert.ok(msg.includes('SAMPLE')&&!msg.includes('PRIVATE'))
 })
}
test('Per-foot pricing, decimals and percentage preserved',async()=>{
 const [c]=await buildCard(terms('1234567.25 per foot','25%'),['en','te'],fake)
 assert.equal(c.lines[1][1],'₹12,34,567.25 per foot')
 assert.equal(c.lines[3][1],'25%')
})
test('No unresolved or contradictory values',async()=>{
 for(const status of ['missing','different','unclear','same']){
   const t=terms()
   t[3].status=status
   t[3].sides[1].value='500'
   await assert.rejects(buildCard(t,['hi','te'],fake))
 }
})
test('Translation failures and changed quantities block output',async()=>{
 await assert.rejects(buildCard(terms(),['hi','te'],async()=>'' ))
 await assert.rejects(workAnswer({answer:'2 wardrobes',forCard:true},'hi',async()=>({translated_text:'3 अलमारियाँ'})))
})
test('Long bilingual lines wrap without losing characters',()=>{
 for(const s of ['అలమారాకు'.repeat(30),'अलमारी'.repeat(40),'x'.repeat(160)]){
   const lines=wrap(s,20,x=>x.length)
   assert.equal(lines.join(''),s)
   assert.ok(lines.every(l=>l.length<=20))
 }
})
