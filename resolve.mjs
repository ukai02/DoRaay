import {localNumber,units} from './check.mjs'
import {vocabulary} from './languages.mjs'
const strings={...vocabulary('answers'),
 en:['Customer','Worker','Listen','Pass to the worker','Compare answers','Included in price','Customer pays separately','Total','Per foot','Per day','Per item','Leave open','Enter your answer','Audio unavailable. Retry','Start my turn','Answers differ. Discuss and retry.','Both answered','Your answer','Check the translation','Voice guide','Enter the amount in rupees'],
 hi:['ग्राहक','कारीगर','सुनें','फ़ोन कारीगर को दें','जवाब मिलाएँ','कीमत में शामिल','ग्राहक अलग से भुगतान करेगा','कुल','प्रति फुट','प्रति दिन','प्रति वस्तु','अभी तय नहीं','अपना जवाब दें','आवाज़ उपलब्ध नहीं। फिर कोशिश करें','मेरी बारी शुरू करें','जवाब अलग हैं। बात करके फिर कोशिश करें।','दोनों ने जवाब दिया','आपका जवाब','अनुवाद जाँचें','आवाज़ में सवाल','रुपयों में राशि डालें'],
 te:['కస్టమర్','పనివారు','వినండి','ఫోన్ పనివారికి ఇవ్వండి','సమాధానాలు పోల్చండి','ధరలో కలిపి ఉంది','కస్టమర్ విడిగా చెల్లిస్తారు','మొత్తం','అడుగుకు','రోజుకు','ఒక్కో వస్తువుకు','ఇంకా నిర్ణయించలేదు','మీ సమాధానం ఇవ్వండి','ఆడియో అందుబాటులో లేదు. మళ్లీ ప్రయత్నించండి','నా వంతు ప్రారంభించండి','సమాధానాలు వేరు. చర్చించి మళ్లీ ప్రయత్నించండి.','ఇద్దరూ సమాధానం ఇచ్చారు','మీ సమాధానం','అనువాదం తనిఖీ చేయండి','ప్రశ్న వినండి','రూపాయల్లో మొత్తం నమోదు చేయండి']
}
export function reconcile(a,b){
 return Boolean(a?.value && a.value===b?.value)
}
export function clarify(row,notes,done){
 const panel=document.createElement('dialog')
 document.body.append(panel)
 panel.showModal()
 const topic=row.key==='materials'&&row.question.includes('plywood')?'plywood':row.key
 let first, player, epoch=0
 const reset=()=>{
   epoch++
   player?.pause()
   panel.replaceChildren()
 }
 panel.onclose=()=>{reset();panel.remove()}
 function add(tag,text,cls){
   const el=document.createElement(tag)
   el.textContent=text
   if(cls)el.className=cls
   panel.append(el)
   return el
 }
 function button(label,fn,cls){
   const el=add('button',label,cls)
   el.onclick=fn
   return el
 }
 function turn(i){
   reset()
   const id=epoch,lang=notes[i].language,s=strings[lang]
   panel.lang=lang
   add('small',s[i]+'  ·  '+(i+1)+' / 2')
   const title=add('h2','…')
   const listen=button(s[19]+'…',()=>{})
   const voice=add('audio','')
   player=voice
   voice.hidden=true
   async function load(){
     listen.disabled=true
     try{
       const response=await fetch('/guide?topic='+topic+'&lang='+lang,{method:'POST',headers:{'X-DoRaay':'1'}})
       if(!response.ok)throw Error()
       const data=await response.json()
       if(epoch!==id)return
       title.lang=lang
       title.textContent=data.text
       voice.src='data:audio/wav;base64,'+data.audio
       voice.controls=true
       voice.hidden=false
       listen.hidden=true
       next.disabled=false
     }catch{
       if(epoch!==id)return
       next.disabled=false
       title.textContent=row.question
       title.lang='en'
       listen.textContent=s[13]
       listen.disabled=false
       listen.onclick=load
     }
   }
   const field=add('fieldset','')
   const legend=document.createElement('legend')
   legend.textContent=s[17]
   field.append(legend)
   const input=document.createElement('input')
   input.type=topic==='deadline'?'date':'text'
   input.maxLength=160
   input.setAttribute('aria-label',s[17])
   input.autocomplete='off'
   let unit
   function options(items){
     const select=document.createElement('select')
     select.setAttribute('aria-label',s[17])
     select.add(new Option('—',''))
     items.forEach(([value,title])=>select.add(new Option(title,value)))
     field.append(select)
     return select
   }
   if(row.key==='materials')unit=options([['included',s[5]],['excluded',s[6]]])
   else{
     if(topic==='price'||topic==='advance'){
       input.inputMode='decimal'
       input.placeholder=s[20]
     }
     field.append(input)
     if(topic==='price'){
       const extra={...vocabulary('extra'),hi:['प्रति घंटा','प्रति वर्ग फुट'],te:['గంటకు','చదరపు అడుగుకు'],en:['Per hour','Per square foot']}
       const labels=[...s.slice(7,11),...extra[lang]]
       unit=options(units.map((v,j)=>[v,labels[j]]))
     }
   }
   const error=add('div','','warning')
   error.role='status'
   const next=button(s[i+3],async()=>{
     const raw=input.value.trim()
     let value=raw
     if(unit&&!unit.value||row.key!=='materials'&&!raw){error.textContent=s[12];return}
     if(row.key==='materials')value=unit.value
     if(topic==='price'||topic==='advance'){
       if(!localNumber(raw)||topic==='price'&&localNumber(raw)==='0'){error.textContent=s[20];return}
       value=localNumber(raw)+(unit?' '+unit.value:'')
     }
     if(topic==='work'){
       next.disabled=true
       try{
         const r=await fetch('/answer?lang='+lang,{method:'POST',headers:{'X-DoRaay':'1'},body:JSON.stringify({answer:raw})})
         if(!r.ok)throw Error()
         value=(await r.json()).value
         if(epoch!==id)return
       }catch{error.textContent=s[18];next.disabled=false;return}
     }
     const answer={value,quote:[raw,unit?.selectedOptions[0].text].filter(Boolean).join(' ')}
     if(i===0){
       first=answer
       reset()
       const other=strings[notes[1].language]
       panel.lang=notes[1].language
       add('h2',other[1]+' · 2 / 2')
       button(other[14],()=>turn(1),'primary')
       button(other[11],()=>panel.close())
     }else{
       const same=reconcile(first,answer)
       panel.close()
       done([first,answer],same,[...new Set(notes.map(n=>strings[n.language][same?16:15]))].join(' · '))
     }
   },'primary')
   next.disabled=true
   button(s[11],()=>panel.close())
   load()
 }
 turn(0)
}
