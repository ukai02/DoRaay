const $=s=>document.querySelector(s)
const lang=$('#lang'), record=$('#record'), audio=$('audio'), status=$('#status')
const sample=$('#sample'), words=$('#words'), next=$('#next')
const prompts={
 hi:'क्या काम होगा, कितने में और कब तक? सामान कौन खरीदेगा?',
 te:'ఏ పని, ఎంత ఖర్చు, ఎప్పటిలోగా? సామగ్రి ఎవరు కొంటారు?',
 en:'What work, at what price, by when? Who buys materials?'
}
const roles=['Customer','Worker'], notes=[]
let recorder, timer
function showPrompt(){
 $('#prompt').textContent=prompts[lang.value]
 $('#prompt').lang=lang.value
 $('#who').textContent=roles[notes.length]+' · '+(notes.length+1)+' of 2'
 next.textContent=notes.length?'Compare both notes →':'Save & pass phone →'
}
function clearClip(){
 URL.revokeObjectURL(audio.src)
 audio.removeAttribute('src')
 audio.load()
 audio.hidden=$('#review').hidden=true
 words.value=status.textContent=''
}
function busy(value){
 lang.disabled=sample.disabled=record.disabled=$('#type').disabled=next.disabled=words.disabled=value
}
async function request(path,body){
 const response=await fetch('/'+path+'?lang='+lang.value,{method:'POST',headers:{'X-DoRaay':'1'},body})
 if(!response.ok) throw Error(await response.text())
 return response
}
async function processClip(clip){
 busy(true)
 clearClip()
 try{
   if(!clip){
     status.textContent='Generating a fictional voice note with Bulbul…'
     clip=await (await request('example')).blob()
   }
   audio.src=URL.createObjectURL(clip)
   audio.hidden=false
   status.textContent='Transcribing with Saaras…'
   words.value=await (await request('transcribe',clip)).text()
   words.lang=lang.value
   $('#review').hidden=false
   status.textContent='Transcript ready. Play the clip to check it.'
 }catch(e){
   status.textContent=e.message+' Type your note below to continue.'
   openEditor()
 }
 finally{busy(false)}
}
function stop(){
 clearInterval(timer)
 if(recorder?.state==='recording') recorder.stop()
 recorder?.stream.getTracks().forEach(t=>t.stop())
 record.classList.remove('live')
 record.textContent='●  Record voice note'
}
record.onclick=async()=>{
 if(recorder?.state==='recording') return stop()
 busy(true)
 let stream
 try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true})
   clearClip()
   recorder=new MediaRecorder(stream)
   const chunks=[]
   recorder.ondataavailable=e=>chunks.push(e.data)
   recorder.onstop=()=>processClip(new Blob(chunks,{type:recorder.mimeType}))
   recorder.start()
   record.disabled=false
   record.classList.add('live')
   let seconds=25
   record.textContent='■  Stop recording · 25s'
   timer=setInterval(()=>{
     record.textContent='■  Stop recording · '+(--seconds)+'s'
     if(!seconds) stop()
   },1000)
 }catch{
   stream?.getTracks().forEach(t=>t.stop())
   status.textContent='Microphone unavailable. Type your note below or try a sample.'
   busy(false)
   openEditor()
 }
}
function openEditor(){
 words.lang=lang.value
 $('#review').hidden=false
 if(!words.disabled) words.focus()
}
$('#type').onclick=openEditor
words.oninput=()=>{status.textContent=''}
sample.onclick=()=>processClip()
lang.onchange=()=>{
 showPrompt()
 words.lang=lang.value
 if(!audio.hidden) status.textContent='Language changed. Check the existing note or record again.'
}
next.onclick=()=>{
 if(!words.value.trim()){
   status.textContent='Please add a note before continuing.'
   return words.focus()
 }
 notes.push({text:words.value.trim(),language:lang.value})
 clearClip()
 if(notes.length===1){
   lang.value='te'
   showPrompt()
 }else{
   for(const el of document.querySelectorAll('main > :is(small,h1,p,section)')) el.hidden=true
   $('article').hidden=false
   runComparison()
 }
 window.scrollTo(0,0)
}
$('#reset').onclick=()=>location.reload()
showPrompt()
import {revision} from './review.mjs'
import {clarify} from './resolve.mjs'
$('#quick').onclick=async()=>{
 const button=$('#quick')
 button.disabled=true
 button.textContent='Listening to both notes…'
 let pair
 try{
   const signal=AbortSignal.timeout(7000)
   pair=await Promise.all(['hi','te'].map(async language=>{
     const post=async(path,body)=>{
       const r=await fetch('/'+path+'?lang='+language,{method:'POST',headers:{'X-DoRaay':'1'},body,signal})
       if(!r.ok)throw Error()
       return r
     }
     const clip=await (await post('example')).blob()
     return {language,text:await (await post('transcribe',clip)).text(),clip}
   }))
 }catch{
   pair=[
     {language:'hi',text:'अलमारी के पैंतालीस हज़ार रुपये में प्लाईवुड और मज़दूरी दोनों शामिल हैं।'},
     {language:'te',text:'అలమారాకు ₹45,000 కూలీ మాత్రమే, ప్లైవుడ్ మీరు కొనాలి.'}
   ]
 }
   if(notes.length||$('#welcome').hidden)return
   if(!pair[0].clip)$('#summary').before(element('p','Demo voice notes unavailable. Comparing the sample transcripts instead.'))
   notes.push(...pair)
   $('#welcome').hidden=true
   $('article').hidden=false
   runComparison()
}
$('#begin').onclick=()=>{
 $('#welcome').hidden=true
 document.querySelectorAll('main > :is(small,h1,p,section:not(#editor))').forEach(e=>e.hidden=false)
 window.scrollTo(0,0)
}
let state={version:1,confirmed:[false,false]}, comparing=false
const names={work:'Work & quantity',price:'Price',materials:'Materials',advance:'Advance',deadline:'Finish date'}
const labels={same:'✓ Matches',different:'↔ Different answers',missing:'○ Missing',unclear:'? Unclear'}
function element(tag,text,cls){
 const n=document.createElement(tag)
 n.textContent=text
 if(cls)n.className=cls
 return n
}
function display(row,side){
 if(!side)return 'Not mentioned'
 if(side.value==='?')return 'Check wording'
 if(row.key==='price'||row.key==='advance'&&!side.value.endsWith('%')){
   const [n,...unit]=side.value.split(' ')
   return '₹'+Number(n).toLocaleString('en-IN')+' '+unit.join(' ')
 }
 return side.value
}
function render(rows){
 const open=rows.filter(r=>r.status!=='same')
 $('#summary').textContent=open.length?open.length+' of 5 topics need your attention.':'All five topics appear to match. Check the original notes.'
 const list=$('#comparison')
 list.replaceChildren()
 for(const row of rows){
   const card=element('div','','term '+row.status)
   const head=element('div','','row')
   head.append(element('strong',names[row.key]),element('span',labels[row.status],'badge'))
   card.append(head)
   const sides=element('div','','sides')
   row.sides.forEach((s,i)=>{
     const col=element('div','')
     col.append(element('small',roles[i]),element('div',display(row,s)))
     if(s?.quote)col.append(element('blockquote',s.quote))
     sides.append(col)
   })
   card.append(sides)
   if(row.response)card.append(element('p',row.response,'response'))
   if(row.status!=='same'||row.response){
     card.append(element('p',row.question,'question'))
     const edit=element('button','▶  Listen & answer · सुनें · వినండి')
     edit.onclick=()=>clarify(row,notes,(sides,same,response)=>{
       state=revision(state)
       row.sides=sides
       row.status=same?'same':'different'
       row.response=response
       render(rows)
       list.children[rows.indexOf(row)].scrollIntoView({block:'center'})
     })
     card.append(edit)
   }
   list.append(card)
 }
 $('#confirm').hidden=!!open.length
 updateConfirmation()
}
function updateConfirmation(){
 $('#confirmStatus').textContent=state.confirmed.every(Boolean)?'Both reviewed · version '+state.version:'Each person checks their own understanding.'
 document.querySelectorAll('#confirm button').forEach((btn,i)=>{
   btn.disabled=state.confirmed[i]
   btn.textContent=roles[i]+(state.confirmed[i]?' ✓':' · Confirm')
   btn.onclick=()=>{state.confirmed[i]=true;updateConfirmation()}
 })
}
function editNote(i,question='Review both accounts separately'){
 if(comparing)return
 $('#editQuestion').textContent=question
 notes.forEach((n,j)=>$('#edit'+j).value=n.text)
 $('#editor').hidden=false
 $('#edit'+i).focus()
}
$('#cancel').onclick=()=>$('#editor').hidden=true
$('#save').onclick=()=>{
 const revised=notes.map((n,i)=>({...n,text:$('#edit'+i).value.trim()}))
 if(revised.some(n=>!n.text))return $('#editQuestion').textContent='Both notes are required.'
 notes.splice(0,2,...revised)
 state=revision(state)
 $('#editor').hidden=true
 runComparison()
}
$('#retry').onclick=runComparison
async function runComparison(){
 if(comparing)return
 comparing=true
 $('#comparison').replaceChildren()
 $('#notes').replaceChildren()
 $('#retry').hidden=$('#confirm').hidden=true
 $('#summary').textContent='Sarvam 105B is checking each note separately…'
 notes.forEach(({text,language,clip},i)=>{
   const box=element('div','','note'),p=element('p',text),btn=element('button','Edit '+roles[i].toLowerCase()+' note')
   p.lang=language
   btn.onclick=()=>editNote(i)
   box.append(roles[i],p)
   if(clip&&state.version===1){
     const player=element('audio','')
     player.controls=true
     player.src=URL.createObjectURL(clip)
     box.append(player)
   }
   box.append(btn)
   $('#notes').append(box)
 })
 window.scrollTo(0,0)
 try{
   const r=await request('compare',JSON.stringify(notes.map(n=>n.text)))
   render(await r.json())
 }catch(error){
   $('#summary').textContent=error.message.includes('limit')?'Demo limit reached. Your notes are safe here. Retry in a minute.':'Comparison unavailable. Review your notes below and try again.'
   $('#retry').hidden=false
 }finally{comparing=false}
}
