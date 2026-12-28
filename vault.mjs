async function cards(mode,fn){
 const db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('DoRaay-cards',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('cards',{keyPath:'text'})
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
 })
 try{
   return await new Promise((resolve,reject)=>{
     const tx=db.transaction('cards',mode)
     const request=fn(tx.objectStore('cards'))
     tx.oncomplete=()=>resolve(request.result)
     tx.onabort=()=>reject(tx.error)
   })
 }finally{db.close()}
}
export const saveCard=data=>cards('readwrite',s=>s.put({...data,time:Date.now()}))
const add=(parent,tag,text)=>{
 const el=document.createElement(tag)
 el.textContent=text
 parent.append(el)
 return el
}
async function openCards(){
 const panel=document.createElement('dialog'),urls=[]
 panel.className='library'
 document.body.append(panel)
 panel.onclose=()=>{urls.forEach(u=>URL.revokeObjectURL(u));panel.remove()}
 add(panel,'small','ONLY ON THIS DEVICE')
 add(panel,'h2','Saved cards')
 const list=add(panel,'div','')
 add(panel,'button','Close').onclick=()=>panel.close()
 panel.showModal()
 const empty=()=>{if(!list.children.length)add(list,'p','Once both people confirm, choose Save on device. Clearing browser data removes saved copies.')}
 try{
   const items=await cards('readonly',s=>s.getAll())
   if(!panel.open)return
   for(const item of items.sort((a,b)=>b.time-a.time)){
     const entry=add(list,'details','')
     add(entry,'summary',item.title+' · '+item.price)
     add(entry,'p',item.meta)
     const image=add(entry,'img','')
     image.src=URL.createObjectURL(item.image)
     urls.push(image.src)
     image.alt=item.text
     const link=add(entry,'a','Download PNG ↓')
     link.href=image.src
     link.download='DoRaay-'+item.time+'.png'
     add(entry,'button','Delete saved copy').onclick=async()=>{
       if(!confirm('Delete this card from this browser?'))return
       try{await cards('readwrite',s=>s.delete(item.text));entry.remove();empty()}
       catch{add(entry,'p','Could not delete this copy.')}
     }
   }
   empty()
 }catch{add(list,'p','Storage unavailable in this browser.')}
}
if(typeof document!=='undefined')document.querySelector('#saved').onclick=openCards
