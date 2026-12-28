const $=s=>document.querySelector(s)
const root=$('#pair')
const el=(tag,text='',parent=root)=>{
 const node=document.createElement(tag)
 node.textContent=text
 parent.append(node)
 return node
}
function button(text,fn,parent){
 const b=el('button',text,parent)
 b.onclick=fn
 return b
}
async function request(msg){
 const r=await fetch('/room?lang=en',{method:'POST',headers:{'X-DoRaay':'1'},body:JSON.stringify(msg),signal:AbortSignal.timeout(35000)})
 const data=await r.json().catch(()=>({}))
 if(!r.ok)throw Object.assign(Error(data.error||'Session unavailable. Try again.'),{status:r.status})
 return data
}
export function setupPair({write,compare,hide}){
 let credentials,view,timer,working=false,editing=false,guest,finished=false
 let sequence=0
 const home=()=>{history.replaceState(null,'',location.pathname);location.reload()}
 const notify=t=>{$('#pairStatus').textContent=t}
 const session=()=>({side:view.side,confirm:()=>sync('confirm'),reopen:()=>sync('reopen'),send:note=>sync('note',note)})
 function panel(){
   root.replaceChildren()
   root.hidden=false
   el('small',(view.side?'WORKER':'CUSTOMER')+'  /  TWO PHONES  ·  Until '+new Date(view.expires).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}))
   el('p').id='pairStatus'
   const actions=el('div')
   actions.className='pairActions'
   if(guest&&!view.rows){
     const link=location.origin+location.pathname+'#join='+credentials.id+'.'+guest
     const invite=el('details')
     el('summary','Show invitation QR',invite)
     invite.ontoggle=async()=>{
       if(!invite.open||invite.querySelector('img'))return
       const {qrcode}=await import('./qr.mjs')
       const qr=qrcode(0,'M')
       qr.addData(link);qr.make()
       const img=el('img','',invite)
       img.alt='Scan on the worker’s phone'
       img.src=qr.createDataURL(4,18)
     }
     button('Copy invite',async()=>{
       try{await navigator.clipboard.writeText(link);notify('Worker link copied. Share privately.')}
       catch{prompt('Copy the worker link',link)}
     },actions)
     const share=el('a','WhatsApp ↗',actions)
     share.href='https://wa.me/?text='+encodeURIComponent('Compare our job notes privately on DoRaay: '+link)
     share.target='_blank';share.rel='noreferrer noopener'
   }
   if(view.rows&&!view.confirmed.every(Boolean)){
     button('Revise my note',()=>{
       if(working||editing)return
       editing=true
       hide()
       write(view.side,view.notes[view.side],session())
       notify('Restate all five terms. Sending clears both confirmations.')
     },actions)
   }
   button('End session',async()=>{
     if(!working&&confirm('Remove the shared session for both people? Save any confirmed card first.'))await sync('end')
   },actions)
 }
 function close(message){
   finished=true
   sessionStorage.removeItem('invite-'+credentials.id+'.'+credentials.key)
   clearTimeout(timer)
   hide()
   root.hidden=false
   root.replaceChildren()
   el('h2',message);button('Return home',home)
 }
 async function sync(action='read',note){
   if(finished)return
   if(working){
     if(action!=='read')notify('Still syncing. Please try again in a moment.')
     return
   }
   // A background read must never swallow a tap or repaint over a newer write.
   const ticket=++sequence
   working=action!=='read'
   clearTimeout(timer)
   if(action!=='read')notify('Updating…')
   try{
     if(view&&Date.now()>=view.expires)return close('Session expired')
     const data=await request({...credentials,action,note,version:view?.version})
     if(ticket!==sequence)return
     if(data.ended)return close('Session ended')
     const changed=!view||view.version!==data.version||view.submitted!==data.submitted||!!view.rows!==!!data.rows||String(view.confirmed)!==String(data.confirmed)
     if(!changed&&action==='read'){if(Date.now()>=data.expires)return close('Session expired');return}
     if(editing&&action==='read'&&view?.version===data.version&&!data.confirmed.every(Boolean))return
     editing=false
     const first=!view
     view=data
     if(first&&view.side===0)guest=sessionStorage.getItem('invite-'+credentials.id+'.'+credentials.key)
     panel()
     hide()
     if(view.rows){
       notify(view.confirmed.every(Boolean)?'Both confirmed. Save a copy before this link expires.':view.confirmed[view.side]?'Waiting for the other confirmation.':'Review both accounts. Only you can confirm your side with this link.')
       compare(view,session())
     }else if(!view.submitted){
       write(view.side,null,session())
       notify('Enter your understanding independently. Both notes appear after both are sent. Anyone with a link can act for that side. Shared text expires in 30 minutes.')
     }else notify('Your note is in. Waiting for the other person…')
   }catch(e){
     if(ticket!==sequence)return
     if(!view||[403,410].includes(e.status))return close(e.message)
     notify(e.message)
     if(e.status===409){editing=false;view=null}
   }finally{
     if(ticket===sequence){
       working=false
       if(!finished)timer=setTimeout(()=>sync(),5000)
     }
   }
 }
 $('#remote').onclick=async()=>{
   if(!confirm('Both people will see both notes after submitting. Shared text is kept for 30 minutes. Only share the worker link privately. Start?'))return
   $('#remote').disabled=true
   try{
     const {id,keys}=await request({action:'create'})
     sessionStorage.setItem('invite-'+id+'.'+keys[0],keys[1])
     history.replaceState(null,'','#join='+id+'.'+keys[0])
     location.reload()
   }catch{alert('Could not create an invitation. Check your connection and try again.');$('#remote').disabled=false}
 }
 const match=/^#join=([a-f0-9-]{36})\.([a-f0-9-]{36})$/.exec(location.hash)
 if(match){
   credentials={id:match[1],key:match[2]}
   $('#welcome').hidden=true
   $('#reset').textContent='Leave'
   $('#reset').onclick=home
   root.hidden=false
   el('p','Opening shared job…').id='pairStatus'
   sync()
 }
}
