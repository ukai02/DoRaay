import test from 'node:test'
import assert from 'node:assert/strict'
import {compare} from './compare.mjs'
import {readback} from './guide.mjs'
import {checkAnswer,estimate} from './check.mjs'
const empty=async()=>({choices:[{message:{content:'{"price":null,"work":null,"advance":null,"deadline":null,"materials":null}'}}]})
for(const [a,b,want] of [
 ['₹500/ft','₹500 per foot','same'],['₹500 per square feet','₹500 per foot','different'],
 ['₹500 प्रति फुट','₹500 total','different'],['₹500 రోజుకు','₹500 per day','same'],
 ['₹500 గంటకు','₹500 total','different'],['₹500 per day total','₹500 total','unclear'],
 ['₹500 per piece','₹500 per item','same'],['₹500 प्रति दिन','₹500 प्रति घंटा','different']
]){
 test(a+' vs '+b,async()=>assert.equal((await compare([a,b],empty))[1].status,want))
}
test('Quantity preview never converts a rate into an agreement',()=>{
 const v=['500 total','500 per foot']
 assert.deepEqual(estimate(v,'10'),{unit:'foot',totals:[500,5000],gap:4500})
 assert.deepEqual(estimate(v.reverse(),'1').totals,[500,500])
 assert.equal(estimate(['12.50 per hour','100 total'],'2.5').gap,68.75)
 for(const x of ['-1','1e8','0','NaN','','9999999','0.001'])assert.equal(estimate(v,x),null)
 assert.equal(estimate(['100 per item','100 total'],'1.5'),null)
 assert.equal(estimate(['100 per day','100 per hour'],'1'),null)
})
test('Both examples isolate one unresolved topic',async()=>{
 const base='One shelf. ₹500 total. Materials included. Advance ₹100. Finish by 2027-01-15.'
 for(const [other,key] of [[base.replace('total','per foot'),'price'],[base.replace('Advance ₹100.',''),'advance']]){
   const rows=await compare([base,other],empty)
   assert.deepEqual(rows.filter(r=>r.status!=='same').map(r=>r.key),[key])
 }
})
test('Last check must match both resolved sides',()=>{
 const row={status:'same',sides:[{value:'included'},{value:'included'}]}
 assert.ok(checkAnswer(row,'included'))
 for(const v of ['excluded','?',null])assert.equal(checkAnswer(row,v),false)
 row.sides[1].value='excluded'
 assert.equal(checkAnswer(row,'included'),false)
})
for(const [lang,word] of [['hi','रुपये'],['te','రూపాయలు'],['en','rupees']]){
 test('Readback currency '+lang,async()=>{
   const lines=['1 shelf','₹1,23,450.50 total','included','₹0','15 January 2027']
   await readback({lines},lang,async(path,body)=>{
     assert.equal(path,'text-to-speech')
     assert.equal(body.language_code,lang+'-IN')
     assert.ok(body.text.includes('123450.50 '+word))
     assert.ok(body.text.includes('0 '+word))
     return {audios:['UklGRabc']}
   })
 })
}
test('Invalid readback never reaches synthesis',async()=>{
 let calls=0
 for(const lines of [[],['a'],Array(5).fill('<speak>'),Array(5).fill('a'.repeat(220)),Array(5).fill('')]){
   await assert.rejects(readback({lines},'en',async()=>{calls++}))
 }
 assert.equal(calls,0)
})
import {chooseCheck,localNumber} from './check.mjs'
test('Recall prioritizes explicit disagreement over omitted terms',()=>{
 const rows=['price','materials','advance','deadline'].map(key=>({key,originalStatus:'missing',response:'Both answered'}))
 rows[1].originalStatus='different'
 assert.equal(chooseCheck(rows).key,'materials')
 rows[0].originalStatus='different'
 assert.equal(chooseCheck(rows).key,'price')
 assert.equal(chooseCheck(rows.map(r=>({...r,response:''}))).key,'materials')
})
test('Native digits and valid grouping compare consistently',()=>{
 for(const n of ['४५,०००','౪౫,౦౦౦','45000.00','45,000'])assert.equal(localNumber(n),'45000')
 assert.equal(localNumber('1,23,456.70'),'123456.7')
 assert.equal(localNumber('०'),'0')
 for(const n of ['1,2,3','1,0000','5e1','-1','00.0001','1,000,000,000'])assert.equal(localNumber(n),'')
})
