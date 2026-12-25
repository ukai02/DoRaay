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
 next.textContent=notes.length?'Review both notes':'Save & pass phone →'
}
function clearClip(){
 URL.revokeObjectURL(audio.src)
 audio.removeAttribute('src')
 audio.load()
 audio.hidden=$('#review').hidden=true
 words.value=status.textContent=''
}
function busy(value){
 lang.disabled=sample.disabled=record.disabled=value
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
 }catch(e){status.textContent=e.message}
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
   status.textContent='Microphone unavailable. Allow access or try a sample.'
   busy(false)
 }
}
sample.onclick=()=>processClip()
lang.onchange=()=>{clearClip();showPrompt()}
next.onclick=()=>{
 if(!words.value.trim()) return words.focus()
 notes.push({text:words.value.trim(),language:lang.value})
 clearClip()
 if(notes.length===1){
   lang.value='te'
   showPrompt()
 }else{
   for(const el of document.querySelectorAll('main > :is(small,h1,p,section)')) el.hidden=true
   $('article').hidden=false
   notes.forEach(({text,language},i)=>{
     const box=document.createElement('div'), p=document.createElement('p')
     box.className='note'
     p.lang=language
     p.textContent=text
     box.append(roles[i],p)
     $('#notes').append(box)
   })
 }
 window.scrollTo(0,0)
}
$('#reset').onclick=()=>location.reload()
showPrompt()
