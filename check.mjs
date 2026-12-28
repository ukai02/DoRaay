// Price illustrations never write to the comparison or agreement.
export function estimate(values,qty){
 if(!/^\d{1,5}(\.\d{1,2})?$/.test(qty)||!Number(qty))return null
 const parts=values.map(s=>s.match(/^(\d{1,9}(?:\.\d{1,2})?) (total|per (foot|day|item|square foot|hour))$/))
 if(parts.length!==2||parts.some(p=>!p)||parts.filter(p=>p[2]==='total').length!==1)return null
 const unit=parts.find(p=>p[3])[3]
 if(unit==='item'&&!Number.isInteger(Number(qty)))return null
 const totals=parts.map(p=>Math.round(Math.round(Number(p[1])*100)*(p[3]?Number(qty):1))/100)
 return {unit,totals,gap:Math.round(Math.abs(totals[0]-totals[1])*100)/100}
}

export function priceLens(card,values){
 const sample=estimate(values,'1')
 if(!sample)return
 const panel=document.createElement('div')
 panel.className='lens'
 const title=document.createElement('label')
 title.textContent='What if the job takes…'
 const input=document.createElement('input')
 input.inputMode='decimal'
 input.type='text'
 input.maxLength=8
 input.placeholder='Enter quantity'
 const units={foot:'feet','square foot':'square feet',hour:'hours',day:'days',item:'items'}
 const unit=units[sample.unit]
 title.textContent='Try a quantity in '+unit
 input.value='10'
 title.append(input)
 const out=document.createElement('output')
 out.setAttribute('aria-live','polite')
 const hint=document.createElement('small')
 hint.textContent='Example only. This won’t change the quote.'
 const money=v=>'₹'+v.toLocaleString('en-IN',{maximumFractionDigits:2})
 input.oninput=()=>{
   const result=estimate(values,localNumber(input.value))
   out.textContent=result?'Customer '+money(result.totals[0])+'  /  Worker '+money(result.totals[1])+'  ·  '+money(result.gap)+' apart':'Enter a positive quantity'+(unit==='items'?' in whole items.':'.')
 }
 input.oninput()
 panel.append(title,out,hint)
 card.append(panel)
}

import {vocabulary} from './languages.mjs'
const recall={...vocabulary('recall'),
 en:['One last check','Is the cost of materials included in the price?','Included','Excluded','I’m unsure','Back','Is plywood included in the price?','Please discuss materials again.'],
 hi:['एक आखिरी जाँच','क्या कीमत में सामग्री का खर्च शामिल है?','शामिल है','शामिल नहीं है','मुझे पक्का नहीं पता','वापस','क्या कीमत में प्लाईवुड शामिल है?','सामग्री के बारे में फिर से बात करें।'],
 te:['చివరి తనిఖీ','సామగ్రి ఖర్చు ధరలో కలిపి ఉందా?','కలిపి ఉంది','కలపలేదు','నాకు ఖచ్చితంగా తెలియదు','వెనక్కి','ప్లైవుడ్ ధరలో కలిపి ఉందా?','సామగ్రి గురించి మళ్లీ మాట్లాడండి.']
}
const numeric={...vocabulary('numeric'),
 en:['What price and unit did you settle on?','How much is due in advance?','What finish date did you agree on?','Check this term together.','Check my answer','Total','Per foot','Per day','Per item','Per hour','Per square foot'],
 hi:['आपने किस कीमत और इकाई पर सहमति दी?','अग्रिम राशि कितनी है?','काम पूरा करने की तारीख क्या है?','इस बात को फिर से जाँचें।','जवाब जाँचें','कुल','प्रति फुट','प्रति दिन','प्रति वस्तु','प्रति घंटा','प्रति वर्ग फुट'],
 te:['ఏ ధరకు, ఏ యూనిట్‌కు అంగీకరించారు?','ముందుగా ఎంత చెల్లించాలి?','పని పూర్తి చేసే తేదీ ఏది?','ఈ విషయాన్ని మళ్లీ పరిశీలించండి.','సమాధానం తనిఖీ చేయండి','మొత్తం','అడుగుకు','రోజుకు','ఒక్కో వస్తువుకు','గంటకు','చదరపు అడుగుకు']
}
export const units=['total','per foot','per day','per item','per hour','per square foot']
export function chooseCheck(rows){
 const changed=rows.find(r=>r.key==='price'&&r.changedTotal)
 if(changed)return changed
 const topics=['price','materials','advance','deadline']
 const candidates=topics.map(k=>rows.find(r=>r.key===k)).filter(r=>r?.response)
 return candidates.find(r=>r.originalStatus==='different')||candidates[0]||rows.find(r=>r.key==='materials')
}
export function localNumber(raw){
 // Accept common Indian keyboard digits, but reject misplaced grouping commas.
 const s=raw.trim().replace(/[०-९౦-౯০-৯௦-௯೦-೯੦-੯૦-૯൦-൯୦-୯]/g,d=>String((d.charCodeAt(0)&15)-6))
 if(!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d{1,2})?$/.test(s))return ''
 const amount=s.replaceAll(',','')
 return Number(amount)<=999999999.99?String(Number(amount)):''
}
export function checkAnswer(row,value){
 return row?.status==='same'&&Boolean(value)&&value!=='?'&&row.sides.length===2&&row.sides.every(s=>s?.value===value)
}
export function checkUnderstanding(row,lang,onMatch,onMismatch){
 const ui=recall[lang]
 const panel=document.createElement('dialog')
 panel.className='recall'
 panel.lang=lang
 panel.setAttribute('aria-label',ui[0])
 document.body.append(panel)
 panel.onclose=()=>panel.remove()
 const add=(tag,str)=>{
   const n=document.createElement(tag)
   n.textContent=str
   panel.append(n)
   return n
 }
 add('small',ui[0])
 if(row.key==='materials'){
 add('h2',ui[row.question.includes('plywood')?6:1])
 ;['included','excluded','?'].forEach((value,i)=>{
   add('button',ui[2+i]).onclick=()=>{
     panel.close()
     if(checkAnswer(row,value))onMatch()
     else onMismatch(ui[7])
   }
 })
 }else{
   const n=numeric[lang],key=row.key
   const question=n[['price','advance','deadline'].indexOf(key)]
   add('h2',question)
   const input=add('input','')
   input.type=key==='deadline'?'date':'text'
   if(key!=='deadline'){input.inputMode='decimal';input.placeholder='₹'}
   input.setAttribute('aria-label',question)
   input.autocomplete='off'
   let select
   if(key==='price'){
     select=add('select','')
     select.setAttribute('aria-label',question)
     select.add(new Option('—',''))
     units.forEach((u,i)=>select.add(new Option(n[i+5],u)))
   }
   const submit=add('button',n[4])
   submit.className='primary'
   const valid=()=>key==='deadline'?input.value:localNumber(input.value)
   const update=()=>submit.disabled=!valid()||Boolean(select&&!select.value)
   input.oninput=update
   if(select)select.onchange=update
   update()
   submit.onclick=()=>{
     const value=valid()+(select?' '+select.value:'')
     panel.close()
     if(checkAnswer(row,value))onMatch()
     else onMismatch(n[3])
   }
   add('button',ui[4]).onclick=()=>{panel.close();onMismatch(n[3])}
 }
 add('button',ui[5]).onclick=()=>panel.close()
 panel.showModal()
}
