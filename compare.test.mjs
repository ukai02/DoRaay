import {compare} from './compare.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const empty=async()=>({choices:[{message:{content:'{}'}}]})
for(const spelling of ['ज','ज़','ज़']){
 test('Preserve evidence for spoken Hindi with '+spelling,async()=>{
  const note='अलमारी के पैंतालीस ह'+spelling+'ार रुपये में प्लाईवुड और म'+spelling+'दूरी दोनों शामिल हैं।'
  const rows=await compare([note,'₹45,000 labour only'],empty)
  assert.equal(rows[1].status,'same')
  assert.equal(rows[2].status,'different')
  for(const i of [1,2])assert.ok(note.includes(rows[i].sides[0].quote))
 })
}

const dateRow=async (notes,values)=> {
 const model=async (_,payload)=>{
  const {statement}=JSON.parse(payload.messages[1].content)
  const deadline={value:values[notes.indexOf(statement)],quote:statement}
  return {choices:[{message:{content:JSON.stringify({deadline})}}]}
 }
 return (await compare(notes,model)).find(row=>row.key==='deadline')
}
test('English and Tamil January deadlines differ even without years',async()=>{
 const row=await dateRow(['Finish by 15 January','ஜனவரி 20 அன்று முடிக்கவும்'],['01-15','01-20'])
 assert.equal(row.status,'different')
 assert.equal(row.sides[1].quote,'ஜனவரி 20 அன்று முடிக்கவும்')
})
test('matching month and day still require year clarification',async()=>{
 assert.equal((await dateRow(['15 January','2027-01-15'],['01-15','2027-01-15'])).status,'unclear')
})
test('impossible and ambiguous dates stay unclear',async()=>{
 for(const [text,value] of [['31 February','02-31'],['01/02','02-01'],['January 15 or 20','01-15']]){
  assert.equal((await dateRow([text,'January 20'],[value,'01-20'])).status,'unclear')
 }
})
test('explicit English and Tamil finish sentences survive missing model output',async()=>{
 const rows=await compare(['Paint included. Finish by 15 January.','கூலி மட்டும். ஜனவரி 20 அன்று முடிக்க வேண்டும்.'],empty)
 assert.equal(rows[2].status,'different')
 assert.equal(rows[2].sides[1].value,'excluded')
 assert.equal(rows[2].sides[1].quote,'கூலி மட்டும்')
 assert.equal(rows[4].status,'different')
 assert.deepEqual(rows[4].sides.map(s=>s.value),['01-15','01-20'])
})
