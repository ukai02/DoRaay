import test from 'node:test'
import assert from 'node:assert/strict'
import {roomAction,localRooms,newRoom,lifetime} from './room.mjs'
import {baseline} from './history.mjs'
import {localNumber} from './check.mjs'
test('Day four numeral sets preserve amounts',()=>{
 for(const s of ['૫૦૦','੫੦੦','୫୦୦','൫൦൦'])assert.equal(localNumber(s),'500')
})
import {reason} from './explain.mjs'
const languages={en:true}
const analyze=async()=>baseline().rows
const note={language:'en',text:'Reviewed terms'}
const go=(room,side,action='read',version=room.version)=>roomAction(room,{key:room.keys[side],action,version,note},analyze,languages)
test('Blind until both notes arrive, private keys never in read response',async()=>{
 const room=newRoom()
 const a=await go(room,0,'note')
 assert.equal(a.body.notes,null)
 assert.equal((await go(a.next,1)).body.notes,null)
 assert.equal((await go(a.next,1)).body.submitted,false)
 const b=await go(a.next,1,'note')
 assert.deepEqual(b.body.notes,[note,note])
 assert.equal(b.body.keys,undefined)
 assert.equal((await go(room,3)).status,403)
})
test('Failed analysis does not replace prior notes',async()=>{
 const a=(await go(newRoom(),0,'note')).next
 const result=await roomAction(a,{key:a.keys[1],action:'note',version:1,note},async()=>{throw Error()},languages)
 assert.equal(result.status,502)
 assert.equal(a.notes[1],null)
})
test('Stale edits and stale confirmations cannot overwrite new terms',async()=>{
 let r=newRoom()
 for(const [s,a] of [[0,'note'],[1,'note'],[0,'confirm'],[1,'note']])r=(await go(r,s,a)).next
 assert.deepEqual(r.confirmed,[false,false])
 assert.equal((await go(r,0,'confirm',1)).status,409)
 assert.equal((await go(r,0,'note',1)).status,409)
 r=(await go(r,1,'confirm')).next
 r=(await go(r,0,'reopen')).next
 assert.equal(r.rows,null)
 assert.deepEqual(r.confirmed,[false,false])
 assert.equal((await go(r,1,'confirm')).status,409)
})
test('Concurrent confirmations both stick, end and expiry remove access',async()=>{
 const run=localRooms(analyze,languages)
 const {body:{id,keys}}=await run({action:'create'})
 const both=action=>Promise.all(keys.map(key=>run({id,key,version:1,action,note})))
 await both('note')
 await both('confirm')
 assert.deepEqual((await both('read'))[0].body.confirmed,[true,true])
 assert.equal((await both('note'))[0].status,409)
 await run({id,key:keys[0],action:'end'})
 assert.equal((await both('read'))[1].status,410)
 assert.equal((await roomAction(newRoom(0),{},analyze,languages,lifetime)).status,410)
})
test('Explain missing evidence separately from conflicting rates',()=>{
 assert.equal(reason({status:'missing'}),'omitted')
 assert.equal(reason({status:'unclear'}),'uncertain')
 assert.equal(reason({key:'price',sides:[{value:'500 total'},{value:'500 per foot'}]}),'unit')
})
