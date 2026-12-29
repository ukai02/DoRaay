const $=s=>document.querySelector(s)
const lang=$('#lang'), record=$('#record'), audio=$('#recording'), status=$('#status')
const upload=$('#upload'),fileInput=$('#fileInput')
const sample=$('#sample'), words=$('#words'), next=$('#next')
import {vocabulary} from './languages.mjs'
const prompts={...vocabulary('prompt'),
 hi:'क्या काम होगा, कितने में और कब तक? सामान कौन खरीदेगा? कितना अग्रिम देना है?',
 te:'ఏ పని, ఎంత ఖర్చు, ఎప్పటిలోగా? సామగ్రి ఎవరు కొంటారు? ముందుగా ఎంత చెల్లించాలి?',
 en:'What work, at what rate, by which date? Who buys materials? How much is due upfront?'
}
const roles=['Customer','Worker'], notes=[]
let recorder, timer, draftIsSample=false
const intake={...vocabulary('intake'),
 hi:['ग्राहक','कारीगर','बोलने की भाषा','आवाज़ रिकॉर्ड करें','लिखें','नमूना सुनें','शब्द और रकम जाँचें','सेव करें और फ़ोन दें','दोनों की तुलना करें','पहले अनुमति लें। दोनों को नोट दिखेंगे। निजी जानकारी न दें।','रिकॉर्डिंग रोकें','पहले कुछ लिखें या बोलें।','माइक उपलब्ध नहीं है। लिखें या नमूना चुनें।','आवाज़ को लिख रहे हैं…','सुनकर जाँचें और ज़रूरत हो तो सुधारें।'],
 te:['కస్టమర్','పనివారు','మాట్లాడే భాష','వాయిస్ రికార్డ్ చేయండి','టైప్ చేయండి','నమూనా వినండి','పదాలు, మొత్తాలు తనిఖీ చేయండి','సేవ్ చేసి ఫోన్ ఇవ్వండి','రెండూ పోల్చండి','అనుమతితో రికార్డ్ చేయండి. ఇద్దరికీ నోట్స్ కనిపిస్తాయి. వ్యక్తిగత వివరాలు ఇవ్వవద్దు.','ఆపండి','ముందుగా చెప్పండి లేదా టైప్ చేయండి.','మైక్ అందుబాటులో లేదు. టైప్ చేయండి లేదా నమూనా ఎంచుకోండి.','మాటలను రాస్తున్నాం…','విని తనిఖీ చేసి, అవసరమైతే సరిచేయండి.'],
 en:['Customer','Worker','Speaking language','Record voice note','Type a note','Try a sample','Check the words and amounts','Save & pass phone','Compare both notes','Record with permission. Both people will see the notes. Avoid personal details.','Stop recording','Please add a note before continuing.','Microphone unavailable. Type your note or try a sample.','Transcribing…','Listen and correct anything that sounds off.']
}
let remote=null
const ui=()=>intake[lang.value]
function showPrompt(){
 $('#prompt').textContent=prompts[lang.value]
 $('#prompt').lang=lang.value
 const s=ui()
 $('#helpVoice').pause()
 $('#helpVoice').hidden=true
 $('#instructions').textContent='▶ '+({...vocabulary('listen'),hi:'सुनें',te:'వినండి',en:'Hear instructions'})[lang.value]
 $('#who').textContent=s[remote?.side??notes.length]+(remote?'':' · '+(notes.length+1)+' / 2')
 $('#intake').lang=lang.value
 $('label[for="lang"]').textContent=s[2]
 record.textContent='● '+s[3]
 $('#type').textContent=s[4]
 sample.textContent=s[5]
 upload.textContent={...vocabulary('upload'),en:'Choose a saved voice note',hi:'सेव की हुई रिकॉर्डिंग चुनें',te:'సేవ్ చేసిన వాయిస్ నోట్ ఎంచుకోండి'}[lang.value]
 $('label[for="words"]').textContent=s[6]
 next.textContent=remote?({en:'Send my note',hi:'मेरा नोट भेजें',te:'నా నోట్ పంపండి',ta:'குறிப்பை அனுப்பு',mr:'माझी नोंद पाठवा',bn:'আমার নোট পাঠান',kn:'ನನ್ನ ಟಿಪ್ಪಣಿ ಕಳುಹಿಸಿ',gu:'મારી નોંધ મોકલો',ml:'കുറിപ്പ് അയയ്ക്കുക',pa:'ਮੇਰਾ ਨੋਟ ਭੇਜੋ',od:'ମୋ ନୋଟ୍ ପଠାନ୍ତୁ'}[lang.value]+' →'):s[notes.length+7]+' →'
 $('.privacy').textContent=s[9]
}
$('#instructions').onclick=async()=>{
 const language=lang.value,player=$('#helpVoice')
 $('#instructions').disabled=true
 try{
   const res=await fetch('/guide?topic=instructions&lang='+language,{method:'POST',headers:{'X-DoRaay':'1'}})
   if(!res.ok)throw Error()
   const data=await res.json()
   if(language!==lang.value||$('#intake').hidden||recorder?.state==='recording')return
   player.src='data:audio/wav;base64,'+data.audio
   player.hidden=false
   await player.play().catch(()=>{})
 }catch{status.textContent='Audio unavailable. Read the prompt or retry.'}
 finally{$('#instructions').disabled=false}
}
function clearClip(){
 $('#helpVoice').pause()
 URL.revokeObjectURL(audio.src)
 audio.removeAttribute('src')
 audio.load()
 audio.hidden=$('#review').hidden=true
 words.value=status.textContent=''
}
function busy(value){
 $('#scan').disabled=upload.disabled=lang.disabled=sample.disabled=record.disabled=$('#type').disabled=next.disabled=words.disabled=value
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
     status.textContent='Creating a sample…'
     clip=await (await request('example')).blob()
   }
   audio.src=URL.createObjectURL(clip)
   audio.hidden=false
   status.textContent=ui()[13]
   words.value=await (await request('transcribe',clip)).text()
   words.lang=lang.value
   $('#review').hidden=false
   status.textContent=ui()[14]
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
 record.textContent='● '+ui()[3]
}
record.onclick=async()=>{
 if(recorder?.state==='recording') return stop()
 busy(true)
 let stream
 try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true})
   clearClip()
   draftIsSample=false
   recorder=new MediaRecorder(stream)
   const chunks=[]
   recorder.ondataavailable=e=>chunks.push(e.data)
   recorder.onstop=()=>processClip(new Blob(chunks,{type:recorder.mimeType}))
   recorder.start()
   record.disabled=false
   record.classList.add('live')
   let seconds=25
   record.textContent='■ '+ui()[10]+' · 25s'
   timer=setInterval(()=>{
     record.textContent='■ '+ui()[10]+' · '+(--seconds)+'s'
     if(!seconds) stop()
   },1000)
 }catch{
   stream?.getTracks().forEach(t=>t.stop())
   status.textContent=ui()[12]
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
const photo=$('#photo')
$('#scan').onclick=()=>photo.click()
photo.onchange=async()=>{
 const file=photo.files[0]
 photo.value=''
 if(!file)return
 if(!['image/png','image/jpeg'].includes(file.type)||file.size>3000000){
   status.textContent='Choose JPG or PNG up to 3 MB.'
   return
 }
 if(words.value.trim()&&!confirm('Replace this draft with the quotation?'))return
 busy(true)
 status.textContent='Reading the quotation…'
 try{
   const response=await fetch('/quote?lang='+lang.value,{method:'POST',headers:{'X-DoRaay':'1'},body:file,signal:AbortSignal.timeout(45000)})
   if(!response.ok)throw Error()
   const text=await response.text()
   clearClip()
   draftIsSample=false
   words.value=text
   status.textContent='Check the extracted words, prices and units against the original before continuing.'
 }catch{
   status.textContent='Photo could not be read. Try a closer crop or type the terms.'
 }finally{busy(false);openEditor()}
}
upload.onclick=()=>fileInput.click()
fileInput.onchange=async()=>{
 const file=fileInput.files[0]
 fileInput.value=''
 if(!file)return
 const mime=({'audio/x-wav':'audio/wav','audio/x-m4a':'audio/mp4','video/mp4':'audio/mp4','video/webm':'audio/webm'})[file.type]||file.type
 if(!['audio/wav','audio/mp4','audio/webm','audio/ogg'].includes(mime)||!file.size||file.size>4000000){
   status.textContent='Choose a WAV, M4A, WebM or OGG file up to 4 MB.'
   return
 }
 draftIsSample=false
 await processClip(file.slice(0,file.size,mime))
}
sample.onclick=()=>{draftIsSample=true;processClip()}
lang.onchange=()=>{
 showPrompt()
 words.lang=lang.value
 if(!audio.hidden) status.textContent='Language changed. Check the existing note or record again.'
}
next.onclick=()=>{
 if(!words.value.trim()){
   status.textContent=ui()[11]
   return words.focus()
 }
 if(remote){
   busy(true)
   remote.send({text:words.value.trim(),language:lang.value}).finally(()=>busy(false))
   return
 }
 demo=demo||draftIsSample
 draftIsSample=false
 notes.push({text:words.value.trim(),language:lang.value})
 clearClip()
 if(notes.length===1){
   lang.value=changing?versions.at(-1).notes[1].language:lang.value==='te'?'hi':lang.value==='hi'?'te':lang.value
   showPrompt()
 }else{
   for(const el of document.querySelectorAll('main > :is(small,h1,p,section)')) el.hidden=true
   $('article').hidden=false
   runComparison()
 }
 window.scrollTo(0,0)
}
import {baseline,drawerExample,snapshot,fixedGap} from './history.mjs'
const versions=[]
let changing=false
const welcome=$('#welcome')
new MutationObserver(()=>{$('#reset').hidden=!welcome.hidden; $('.languages').hidden=welcome.hidden}).observe(welcome,{attributes:true})
$('#reset').onclick=()=>{
 if((versions.some(v=>!v.demo)||!demo)&&(versions.length||notes.length||words.value||recorder?.state==='recording')){
   if(!confirm('Discard these notes and any unshared changes?'))return
 }
 location.reload()
}
showPrompt()
import {prepareCard,clearCard} from './card.mjs'
import {revision} from './review.mjs'
import {clarify} from './resolve.mjs'
$('#quick').onclick=async()=>{
 const button=$('#quick')
 $('#listenDemo').disabled=true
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
   demo=true
   $('#welcome').hidden=true
   $('article').hidden=false
   runComparison()
}
$('#drawers').onclick=()=>{
 if(notes.length)return
 demo=changing=true
 versions.push(baseline())
 notes.push(...drawerExample.map(text=>({text,language:'en'})))
 state=revision(state)
 welcome.hidden=true
 $('article').hidden=false
 runComparison()
}
$('#begin').onclick=()=>{
 $('#welcome').hidden=true
 document.querySelectorAll('main > :is(small,h1,p,section:not(#editor))').forEach(e=>e.hidden=false)
 window.scrollTo(0,0)
}
import {priceLens} from './check.mjs'
import {listenDemo} from './story.mjs'
$('#listenDemo').onclick=()=>listenDemo((pair,rows)=>{
 demo=true
 notes.push(...pair)
 welcome.hidden=true
 $('article').hidden=false
 runComparison(rows)
})
const samples={
 rate:['One shelf. ₹500 total. Materials included. Advance ₹100. Finish by 2027-01-15.','One shelf. ₹500 per foot. Materials included. Advance ₹100. Finish by 2027-01-15.'],
 advance:['One table. ₹8000 total. Materials included. Advance ₹2000. Finish by 2027-01-15.','One table. ₹8000 total. Materials included. Finish by 2027-01-15.']
}
for(const [name,lines] of Object.entries(samples)){
 $('#'+name).onclick=()=>{
   if(notes.length)return
   demo=true
   notes.push(...lines.map(text=>({text,language:'en'})))
   welcome.hidden=true
   $('article').hidden=false
   runComparison()
 }
}
let demo=false, state={version:1,confirmed:[false,false]}, comparing=false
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
function showChanges(rows){
 const host=$('#changes')
 const last=versions.at(-1)
 if(!last)return
 host.hidden=false
 host.replaceChildren()
 host.append(element('small',changing?'REVIEW A CHANGE':'PREVIOUS VERSIONS'))
 const money=n=>'₹'+Math.abs(n).toLocaleString('en-IN')
 for(const v of versions.slice().reverse()){
   const details=element('details','')
   const prior=k=>v.rows.find(r=>r.key===k)
   details.append(element('summary','v'+v.version+' · '+display(prior('price'),prior('price').sides[0])+' · '+(v.demo?'Sample':'Confirmed')))
   for(const r of v.rows)details.append(element('p',names[r.key]+' · '+display(r,r.sides[0])))
   host.append(details)
 }
 if(rows){
   const old=k=>last.rows.find(r=>r.key===k).sides[0].value
   const changes=rows.filter(r=>r.sides.some(s=>s?.value!==old(r.key)))
   const prices=rows.find(r=>r.key==='price').sides.map(s=>s?.value)
   const priceRow=rows.find(r=>r.key==='price')
   priceRow.changedTotal=priceRow.status==='same'&&prices[0]!==old('price')
   const diff=fixedGap(...prices)
   const delta=fixedGap(old('price'),prices[0])
   const title=diff===null?'Check the revised terms':diff?money(diff)+' apart':delta===null?'Check the pricing unit':delta?money(delta)+(delta>0?' more':' less')+' than v'+last.version:'Same total'
   host.append(element('h2',title),element('p',changes.length?'Review changes to '+changes.map(r=>names[r.key]).join(', '):'No changes detected. Check the notes.'))
 }
 if(changing){
   host.append(element('p','The last confirmed version stays in place until both people confirm. History lasts in this tab until refresh.'))
   const undo=element('button','Discard change')
   undo.onclick=()=>{
     if(comparing||!$('#editor').hidden||record.disabled||recorder?.state==='recording'||!confirm('Discard this revision and return to the confirmed version?'))return
     versions.pop()
     changing=false
     host.hidden=true
     state={version:last.version,confirmed:[true,true]}
     demo=last.demo
     notes.splice(0,notes.length,...last.notes)
     clearClip()
     document.querySelectorAll('main > :is(small,h1,p,section)').forEach(e=>e.hidden=true)
     $('article').hidden=false
     runComparison(last.rows)
   }
   host.append(undo)
 }
}
import {paintReview} from './review-language.mjs'
function render(rows){
 showChanges(rows)
 const open=rows.filter(r=>r.status!=='same')
 $('#summary').textContent=open.length?open.length+' of 5 topics '+(open.length===1?'needs':'need')+' your attention.':'All five topics appear to match. Check the original notes.'
 const progress=$('#progress')
 progress.hidden=false
 progress.replaceChildren()
 for(const r of rows){
   const b=element('button',(r.status==='same'?'✓ ':'○ ')+names[r.key],r.status)
   b.onclick=()=>{const target=$('#topic-'+r.key);target.focus({preventScroll:true});target.scrollIntoView({block:'center'})}
   progress.append(b)
 }
 const list=$('#comparison')
 list.replaceChildren()
 for(const row of [...rows].sort((a,b)=>Number(a.status==='same')-Number(b.status==='same'))){
   row.originalStatus??=row.status
   const card=element('div','','term '+row.status)
   card.id='topic-'+row.key
   card.tabIndex=-1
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
   if(row.status!=='same')explain(card,row,notes)
   if(row.response)card.append(element('p',row.response,'response'))
   if(row.previous){
     const previous=element('details','')
     previous.append(element('summary','What changed?'))
     row.previous.forEach((v,i)=>previous.append(element('p',roles[i]+' · '+v+' → '+display(row,row.sides[i]))))
     card.append(previous)
   }
   {
     if(row.key==='price'&&row.status==='different'){
       const [a,b]=row.sides.map(s=>s.value.split(' '))
       if(a.slice(1).join(' ')!==b.slice(1).join(' '))card.append(element('p','Different units. Agree on what one payment covers before comparing amounts.','warning'))
       else if(a[1]==='total')card.append(element('p','The two totals are ₹'+Math.abs(Number(a[0])-Number(b[0])).toLocaleString('en-IN')+' apart.','warning'))
     }
     if(row.key==='price'&&row.status==='different')priceLens(card,row.sides.map(s=>s.value))
     if(row.status!=='same')card.append(element('p',row.question,'question'))
     const edit=element('button','▶  Listen & answer')
     edit.dataset.clarify='true'
     edit.onclick=()=>{
       document.querySelectorAll('audio').forEach(a=>a.pause())
       clarify(row,notes,(sides,same,response)=>{
       state=revision(state)
       row.previous=row.sides.map(s=>display(row,s))
       row.sides=sides
       row.status=same?'same':'different'
       row.response=response
       render(rows)
       if(rows.every(r=>r.status==='same'))return $('#agreement').scrollIntoView({block:'start'})
       const target=same?rows.find(r=>r.status!=='same'):row
       $('#topic-'+target.key).scrollIntoView({block:'center'})
       })
     }
     if(row.status==='same'){
       edit.textContent='Review again'
       edit.className='recheck'
     }
     if(!remote)card.append(edit)
   }
   list.append(card)
 }
 clearCard()
 if(!remote&&open.length)$('#summary').textContent+=' Choose a highlighted topic, then Listen & answer.'
 const select=$('#reviewLanguage'), langs=[...new Set(notes.map(n=>n.language))]
 const previous=select.value
 select.replaceChildren(...langs.map(code=>new Option(new Intl.DisplayNames([code==='od'?'or':code],{type:'language'}).of(code==='od'?'or':code),code)))
 select.value=langs.includes(previous)?previous:notes[remote?.side??0].language
 select.hidden=false
 select.onchange=()=>paintReview(select.value,rows,intake[select.value])
 select.onchange()
 if(!open.length)prepareCard(rows,notes,state,demo,(row,reason)=>{
   if(remote)return remote.reopen()
   state=revision(state)
   row.status='unclear'
   row.response=reason+' Both people need to answer again.'
   render(rows)
   $('#topic-'+row.key).scrollIntoView({block:'center'})
 })
 $('#changeJob').onclick=()=>{
   if(!state.confirmed.every(Boolean))return
   versions.push(snapshot(rows,notes,state,demo))
   changing=true
   clearCard()
   state=revision(state)
   lang.value=notes[0].language
   notes.length=0
   clearClip()
   $('article').hidden=true
   $('#begin').onclick()
   sample.hidden=true
   $('#intro').textContent='Each person should describe the whole revised job, including the new total, materials, advance and date.'
   showPrompt()
   showChanges()
 }
}
document.addEventListener('confirmed',()=>{
 changing=false
 $('#changes button')?.remove()
 if(versions.length){
   $('#changes small').textContent='VERSION HISTORY'
   showChanges()
 }
})
import {setupPair} from './pair.mjs'
import {explain,challenge} from './explain.mjs'
$('#challenge').onclick=challenge
setupPair({
 hide(){
   if(recorder?.state==='recording'){recorder.onstop=null;stop();busy(false)}
   // Local saved cards remain available while a remote session refreshes.
   document.querySelectorAll('dialog[open]:not(.library)').forEach(d=>d.close())
   document.querySelectorAll('main > :is(small,h1,p,section,article)').forEach(e=>e.hidden=true)
   clearCard()
   clearClip()
   notes.length=0
 },
 write(side,n,session){
   remote=session
   $('#begin').onclick()
   $('#intro').textContent='Describe the whole job, including price, materials, advance and date. Text goes to the shared session. Speech and photos are processed by Sarvam.'
   $('.privacyNote').hidden=true
   sample.hidden=true
   if(n)lang.value=n.language
   showPrompt()
   if(n){words.value=n.text;openEditor()}
 },
 compare(view,session){
   remote=session
   state={version:view.version,confirmed:view.confirmed,remote}
   notes.push(...view.notes)
   $('article').hidden=false
   $('#changeJob').hidden=true
   runComparison(view.rows)
 }
})
function editNote(i,question='Review both accounts separately'){
 if(comparing)return
 document.querySelectorAll('audio').forEach(a=>a.pause())
 $('#editQuestion').textContent=question
 notes.forEach((n,j)=>$('#edit'+j).value=n.text)
 $('#editor').hidden=false
 $('article').inert=true
 $('#reset').disabled=true
 $('#edit'+i).focus()
}
function closeEditor(){
 $('#editor').hidden=true
 $('article').inert=false
 $('#reset').disabled=false
}
$('#cancel').onclick=closeEditor
$('#editor').onkeydown=e=>{if(e.key==='Escape')closeEditor()}
$('#save').onclick=()=>{
 const revised=notes.map((n,i)=>({...n,text:$('#edit'+i).value.trim()}))
 if(revised.some(n=>!n.text))return $('#editQuestion').textContent='Both notes are required.'
 notes.splice(0,2,...revised)
 state=revision(state)
 closeEditor()
 runComparison()
}
$('#retry').onclick=runComparison
async function runComparison(prepared){
 if(comparing)return
 showChanges()
 clearCard()
 $('#sampleTag').hidden=!demo
 $('#sampleTag').textContent='SAMPLE   /   Fictional job'
 comparing=true
 $('#reviewLanguage').hidden=true
 $('#reviewLanguage').replaceChildren()
 $('#progress').hidden=true
 $('#comparison').replaceChildren()
 $('#notes').replaceChildren()
 $('#retry').hidden=true
 $('#summary').textContent='Comparing notes…'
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
   if(!remote)box.append(btn)
   $('#notes').append(box)
 })
 window.scrollTo(0,0)
 try{
   if(Array.isArray(prepared))return render(prepared)
   const r=await request('compare',JSON.stringify(notes.map(n=>n.text)))
   render(await r.json())
 }catch(error){
   $('#summary').textContent=error.message.includes('limit')?'Demo limit reached. Your notes are safe here. Retry in a minute.':'Comparison unavailable. Review your notes below and try again.'
   $('#retry').hidden=false
 }finally{comparing=false}
}
