import assert from 'node:assert/strict'
import {revision} from './review.mjs'
const cases=[
 ['One wardrobe for ₹45,000','1 wardrobe for 45000 rupees','price','same'],
 ['Labour ₹15,000','Labour ₹50,000','price','different'],
 ['₹500 per foot','₹500 total','price','different'],
 ['अलमारी के 45,000 रुपये में प्लाईवुड और मजदूरी दोनों शामिल हैं।','అలమారాకు ₹45,000 కూలీ మాత్రమే, ప్లైవుడ్ మీరు కొనాలి.','materials','different'],
 ['Build two wardrobes','Build one wardrobe','work','different'],
 ['Wardrobe with ₹2000 advance','Wardrobe','advance','missing'],
 ['Finish by 2027-01-15','Finish by 2027-01-18','deadline','different'],
 ['Finish next Friday','Finish next Friday','deadline','unclear'],
 ['₹50000, sorry, I mean ₹45000','₹45000','price','same'],
 ['The price is [inaudible]','₹45000','price','unclear'],
 ['₹45000 including plywood','₹45000','materials','missing']
]
let failures=0
for(const [i,[a,b,k,want]] of cases.entries()){
 if(process.argv[2]&&Number(process.argv[2])!==i+1)continue
 const r=await fetch((process.env.DORAAY_URL||'http://127.0.0.1:4196')+'/compare?lang=en',{method:'POST',headers:{'X-DoRaay':'1'},body:JSON.stringify([a,b])})
 if(!r.ok)throw Error(await r.text())
 const rows=await r.json(),row=rows.find(x=>x.key===k)
 console.log(i+1,k,row.status,row.sides.map(x=>x?.value))
 if(row.status!==want||i===3&&rows[1].status!=='same'||i===8&&row.sides[0].value!=='45000 total'){failures++;console.log('FAIL',row)}
}
assert.deepEqual(revision({confirmed:[true,true],version:1}).confirmed,[false,false])
console.log('12 edit clears both confirmations')
assert.equal(failures,0)
