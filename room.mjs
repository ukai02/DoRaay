// A link is a bearer invitation. Each side controls only its own note.
export const lifetime=30*60*1000
export function newRoom(now=Date.now()){
 return {keys:[crypto.randomUUID(),crypto.randomUUID()],notes:[null,null],rows:null,
  version:1,expires:now+lifetime,confirmed:[false,false],updates:0}
}
export async function roomAction(current,msg,analyze,languages,now=Date.now()){
 const fail=(error,status=400)=>({status,body:{error}})
 if(!current||now>=current.expires)return fail('This session ended. Start a new one.',410)
 const room=structuredClone(current)
 const side=room.keys.indexOf(msg.key)
 if(side<0)return fail('Check the invitation link.',403)
 const {action}=msg
 if(action==='end')return {status:200,next:null,body:{ended:true}}
 if(action!=='read'){
   if(msg.version!==room.version)return fail('Terms changed. Review the latest version.',409)
   if(room.confirmed.every(Boolean))return fail('Already confirmed.',409)
   if(action==='note'){
     const n=msg.note
     if(!n||typeof n.text!=='string'||!n.text.trim()||n.text.length>2000||!Object.hasOwn(languages,n.language))return fail('Check the language and note.')
     if(room.updates>=32)return fail('Change limit reached. Start a new session.',429)
     if(room.notes[side])room.version++
     room.updates++
     room.notes[side]={text:n.text.trim(),language:n.language}
     room.confirmed=[false,false]
     if(room.notes.every(Boolean)){
       try{room.rows=await analyze(room.notes.map(v=>v.text))}
       catch{return fail('Comparison unavailable. Retry your note.',502)}
     }
   }else if(action==='confirm'||action==='reopen'){
     if(!room.rows||room.rows.length!==5||room.rows.some(r=>r.status!=='same'))return fail('Review the open topics first.',409)
     if(action==='confirm')room.confirmed[side]=true
     else{
       room.version++
       room.confirmed=[false,false]
       room.rows=null
       room.notes[side]=null
     }
   }else return fail('Unknown request.')
 }
 const body={side,version:room.version,expires:room.expires,confirmed:room.confirmed,
  submitted:!!room.notes[side],rows:room.rows,notes:room.rows?room.notes:null}
 return {status:200,body,...(action==='read'?{}:{next:room})}
}
export function localRooms(analyze,languages){
 const store=new Map(),locks=new Map()
 return async msg=>{
   if(msg?.action==='create'){
     if(store.size>=150)return {status:429,body:{error:'Please try later.'}}
     const id=crypto.randomUUID(),room=newRoom()
     store.set(id,room)
     setTimeout(()=>store.delete(id),lifetime).unref()
     return {status:200,body:{id,keys:room.keys}}
   }
   const id=msg?.id
   const task=Promise.resolve(locks.get(id)).then(async()=>{
     const result=await roomAction(store.get(id),msg,analyze,languages)
     if(result.next&&store.has(id))store.set(id,result.next)
     if(result.next===null)store.delete(id)
     return result
   })
   locks.set(id,task)
   try{return await task}finally{if(locks.get(id)===task)locks.delete(id)}
 }
}
