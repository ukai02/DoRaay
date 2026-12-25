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
