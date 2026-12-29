import {checkUnderstanding,chooseCheck} from './check.mjs'
import {vocabulary} from './languages.mjs'
import {saveCard} from './vault.mjs'
const labels={...vocabulary('labels'),
 en:['English','Work & quantity','Price','Materials','Advance','Finish date','Included in price','Excluded from price','total','per foot','per day','per item','Customer · Confirm','Worker · Confirm','Both confirmed','Review together','Plywood'],
 hi:['हिन्दी','काम और मात्रा','कीमत','सामग्री','अग्रिम','पूरा करने की तारीख','कीमत में शामिल','कीमत में शामिल नहीं','कुल','प्रति फुट','प्रति दिन','प्रति वस्तु','ग्राहक · पुष्टि करें','कारीगर · पुष्टि करें','दोनों ने पुष्टि की','साथ में जाँचें','प्लाईवुड'],
 te:['తెలుగు','పని మరియు పరిమాణం','ధర','సామగ్రి','ముందస్తు చెల్లింపు','పూర్తి తేదీ','ధరలో కలిపి ఉంది','ధరలో కలపలేదు','మొత్తం','అడుగుకు','రోజుకు','ఒక్కో వస్తువుకు','కస్టమర్ · నిర్ధారించండి','పనివారు · నిర్ధారించండి','ఇద్దరూ నిర్ధారించారు','కలిసి తనిఖీ చేయండి','ప్లైవుడ్']
}
export const cardLabels=labels
const keys=['work','price','materials','advance','deadline']
const units=['total','per foot','per day','per item']
export async function localize(value,lang){
 if(lang==='en')return value
 const r=await fetch('/answer?lang='+lang,{method:'POST',headers:{'X-DoRaay':'1'},body:JSON.stringify({answer:value,forCard:true}),signal:AbortSignal.timeout(14000)})
 if(!r.ok)throw Error()
 return (await r.json()).value
}
export async function buildCard(rows,languages,translate=localize){
 const values=keys.map(key=>{
   const row=rows.find(r=>r.key===key),v=row?.sides[0]?.value
   if(row?.status!=='same'||!v||v==='?'||row.sides[1]?.value!==v)throw Error('Unresolved')
   return v
 })
 const langs=[...new Set(languages)]
 if(langs.length===1)langs.push(langs[0]==='en'?'hi':'en')
 const [work,price,materials,advance,deadline]=values
 const [amount,...tail]=price.split(' '),unit=tail.join(' '),idx=units.indexOf(unit)
 const money=n=>'₹'+n.replace(/^(\d+)(.*)$/,(_,whole,fraction)=>whole.replace(/(\d)(?=(\d\d)*\d{3}$)/g,'$1,')+fraction)
 return Promise.all(langs.map(async lang=>{
   const words=labels[lang]
   const name=await translate(work,lang)
   const rate=idx>=0?words[8+idx]:await translate(unit,lang)
   if(!name||!rate)throw Error()
   const terms=[name,money(amount)+' '+rate,words[materials==='included'?6:7],advance.endsWith('%')?advance:money(advance),new Intl.DateTimeFormat((lang==='od'?'or':lang)+'-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(deadline))]
   return {lang,words,lines:terms.map((v,i)=>[words[i===2&&rows.find(r=>r.key==='materials').question?.includes('plywood')?16:i+1],v])}
 }))
}
export function cardText(columns,meta){
 return ['DoRaay · '+meta,...columns.map(({words,lines})=>[words[0]+' · '+words[14],...lines.map(line=>line.join(' — '))].join('\n')),'Shared summary · No identity verification or signature'].join('\n\n')
}
export function wrap(text,width,measure){
 const lines=[]
 let line=''
 for(const word of text.split(/\s+/)){
   if(line&&measure(line+' '+word)>width){lines.push(line);line=''}
   if(measure(word)<=width){line+=(line?' ':'')+word;continue}
   for(const {segment} of new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(word)){
     if(line&&measure(line+segment)>width){lines.push(line);line=''}
     line+=segment
   }
 }
 return [...lines,line]
}
function paint(columns,meta,ready){
 const canvas=document.createElement('canvas')
 canvas.width=1120
 const c=canvas.getContext('2d')
 const plum='#321c39',red='#ad3626',paper='#fffaf0'
 const font=(size,weight=600)=>weight+' '+size+'px system-ui, sans-serif'
 const write=(str,x,y,size,color=plum,weight=600)=>{
   c.fillStyle=color;c.font=font(size,weight);c.fillText(str,x,y)
 }
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const blocks=keys.map((_,i)=>columns.map(({lines})=>{
   c.font=font(37)
   return wrap(lines[i][1],462,s=>c.measureText(s).width)
 }))
 const heights=blocks.map(pair=>94+Math.max(...pair.map(lines=>lines.length))*56)
 canvas.height=370+heights.reduce((a,b)=>a+b,0)
 rect(0,0,1120,canvas.height,paper)
 rect(0,0,1120,145,plum)
 rect(0,145,1120,10,'#f36b50')
 c.fillStyle='#f76b51'
 c.beginPath();c.roundRect(50,46,47,48,[24,24,24,3]);c.fill()
 c.fillStyle='#ffdb99'
 c.beginPath();c.roundRect(77,36,47,47,[24,24,3,24]);c.fill()
 write('DoRaay',142,92,55,paper,800)
 write(meta,417,85,29,'#ffda92')
 columns.forEach(({words},j)=>write(words[0]+' · '+words[ready?14:15],54+j*528,229,31,red))
 let y=266
 blocks.forEach((pair,i)=>{
   rect(50,y,1020,2,'#ded4c9')
   pair.forEach((lines,j)=>{
     const x=54+j*528
     write(columns[j].lines[i][0],x,y+51,29,'#73586a')
     lines.forEach((s,n)=>write(s,x,y+110+n*56,37))
   })
   y+=heights[i]
 })
 rect(0,y,1120,104,'#ffebc6')
 write('Shared summary  /  No identity verification or signature',52,y+62,30)
 return canvas
}
const pick=s=>document.querySelector(s)
let epoch=0
export function clearCard(){
 epoch++
 const panel=pick('#voices')
 panel.querySelector('audio')?.pause()
 panel.replaceChildren()
 for(const s of ['#agreement','#confirm','#export'])pick(s).hidden=true
 pick('#preview').replaceChildren()
 for(const b of document.querySelectorAll('#agreement button:not(#changeJob)'))b.onclick=null
}
export async function prepareCard(rows,notes,state,demo,reopen){
 clearCard()
 const id=epoch,languages=notes.map(n=>n.language)
 const meta=(demo?'SAMPLE  /  ':'')+'v'+state.version+'  /  '+new Date().toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})
 const box=pick('#preview'),notice=pick('#notice')
 pick('#agreement').hidden=false
 notice.textContent='Preparing both languages…'
 try{
   const cols=await buildCard(rows,languages)
   await document.fonts.ready
   if(epoch!==id)return
   const voices=pick('#voices'),player=document.createElement('audio')
   player.controls=true
   player.hidden=true
   const clips=new Map()
   let turn=0
   for(const {lang,words,lines} of cols){
     const btn=document.createElement('button')
     btn.textContent='▶ '+words[0]+' · '+({...vocabulary('listen'),hi:'सुनें',te:'వినండి',en:'Listen'})[lang]
     btn.lang=lang
     btn.onclick=async()=>{
       const requestId=++turn
       player.pause()
       player.hidden=true
       notice.textContent='Preparing audio…'
       try{
         if(!clips.has(lang)){
           const r=await fetch('/readback?lang='+lang,{method:'POST',headers:{'X-DoRaay':'1'},body:JSON.stringify({lines:lines.map(pair=>pair.join(', '))}),signal:AbortSignal.timeout(30000)})
           if(!r.ok)throw Error()
           clips.set(lang,(await r.json()).audio)
         }
         if(id!==epoch||turn!==requestId)return
         player.src='data:audio/wav;base64,'+clips.get(lang)
         player.hidden=false
         player.setAttribute('aria-label',words[0])
         notice.textContent=''
         await player.play()
       }catch{if(id===epoch&&turn===requestId)notice.textContent=player.hidden?'Audio unavailable. Retry or review the text.':'Press play to listen.'}
     }
     voices.append(btn)
   }
   voices.append(player)
   function draw(){
     const ready=state.confirmed.every(Boolean)
     const canvas=paint(cols,meta,ready)
     canvas.setAttribute('role','img')
     canvas.setAttribute('aria-label',ready?cardText(cols,meta):'Review · '+cols.map(c=>c.lines.flat().join(' ')).join(' / '))
     const large=document.createElement('details')
     const summary=document.createElement('summary')
     summary.textContent='Read in large text'
     large.append(summary)
     cols.forEach(({lang,words,lines})=>{
       const block=document.createElement('div')
       block.lang=lang
       const title=document.createElement('strong')
       title.textContent=words[0]+' · '+words[ready?14:15]
       block.append(title)
       for(const [label,value] of lines){
         const line=document.createElement('p')
         line.textContent=label+' — '+value
         block.append(line)
       }
       large.append(block)
     })
     large.open=!!box.querySelector('details[open]')
     box.replaceChildren(canvas,large)
     pick('#confirm').hidden=false
     pick('#confirmStatus').textContent=ready?'Both confirmed · version '+state.version:'Read or listen in your language. Confirm only if all five terms are correct.'
     document.querySelectorAll('#confirm button').forEach((btn,i)=>{
       btn.hidden=!!state.remote&&state.remote.side!==i
       btn.disabled=state.confirmed[i]
       btn.textContent=state.confirmed[i]?['Customer ✓','Worker ✓'][i]:labels[languages[i]][12+i]
       btn.onclick=()=>{
         if(id!==epoch)return
         turn++
         player.pause()
         notice.textContent=''
         const chosen=chooseCheck(rows)
         const confirm=()=>{if(id===epoch){if(state.remote)return state.remote.confirm();state.confirmed[i]=true;draw()}}
         checkUnderstanding(chosen,languages[i],confirm,reason=>{if(id===epoch)reopen(chosen,reason)})
       }
     })
     notice.textContent=''
     if(!ready)return
     document.querySelectorAll('#comparison button,#notes button').forEach(b=>b.hidden=true)
     document.dispatchEvent(new Event('confirmed'))
     pick('#export').hidden=false
     pick('#print').onclick=()=>{player.pause();window.print()}
     const download=pick('#download'),share=pick('#share'),copy=pick('#copy')
     share.hidden=true
     download.disabled=true
     const text=cardText(cols,meta)
     pick('#keep').onclick=async()=>{
       if(!confirm('Save the confirmed card on this device? Anyone using this browser can open it. Original notes and audio are excluded.'))return
       try{
         const image=await new Promise(done=>canvas.toBlob(done,'image/png'))
         if(!image)throw Error()
         await saveCard({image,text,meta,price:cols[0].lines[1][1],title:cols[0].lines[0][1]})
         notice.textContent='Saved on this device.'
       }catch{notice.textContent='Storage unavailable. Download a PNG instead.'}
     }
     copy.onclick=async()=>{
       try{await navigator.clipboard.writeText(text);if(epoch===id)notice.textContent='Copied both languages.'}
       catch{if(epoch===id)notice.textContent=text}
     }
     canvas.toBlob(blob=>{
       if(id!==epoch||!blob)return
       const file=new File([blob],'DoRaay-'+(demo?'sample-':'')+'v'+state.version+'.png',{type:'image/png'})
       download.disabled=false
       download.onclick=()=>{
         const a=document.createElement('a')
         a.href=URL.createObjectURL(file);a.download=file.name;a.click()
         setTimeout(()=>URL.revokeObjectURL(a.href),60000)
       }
       if(navigator.share&&navigator.canShare?.({files:[file]})){
         share.hidden=false
         share.onclick=async()=>{
           try{await navigator.share({files:[file],title:'DoRaay'})}
           catch(e){if(e.name!=='AbortError'&&id===epoch)notice.textContent='Download the image to share it.'}
         }
       }
     },'image/png')
   }
   draw()
 }catch{
   if(epoch!==id)return
   notice.textContent='Could not verify the translation. Check the notes or retry.'
   const retry=document.createElement('button')
   retry.textContent='Retry card'
   retry.onclick=()=>prepareCard(rows,notes,state,demo,reopen)
   box.replaceChildren(retry)
 }
}
