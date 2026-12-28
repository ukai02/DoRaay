export function reason(row){
 if(row.status==='missing')return 'omitted'
 if(row.status==='unclear')return 'uncertain'
 if(row.key==='price'&&row.sides[0].value.split(' ').slice(1).join(' ')!==row.sides[1].value.split(' ').slice(1).join(' '))return 'unit'
 return 'why'+row.key
}
function add(parent,tag,text){
 const el=document.createElement(tag)
 el.textContent=text
 parent.append(el)
 return el
}
export function explain(card,row,notes){
 const details=add(card,'details','')
 details.className='reason'
 add(details,'summary','Why was this flagged?')
 const topic=reason(row)
 const meanings={
   omitted:'One or both notes leave this out. Silence cannot confirm a term.',
   uncertain:'The wording or evidence is unclear. Ask again before agreeing.',
   unit:'The price covers different units. A rate and a total can look identical.',
   whywork:'The descriptions or quantities differ. Check what is included.',
   whyprice:'The amounts differ. Check both figures and the payment unit.',
   whymaterials:'The two sides disagree about who pays for supplies.',
   whyadvance:'The upfront payments differ. Check whether each is a percentage or a fixed sum.',
   whydeadline:'The finish dates differ. Agree on a specific day, month and year.'
 }
 add(details,'p',meanings[topic])
 notes.forEach((n,i)=>{
   const q=row.sides[i]?.quote
   const p=add(details,'p',i?'Worker · ':'Customer · ')
   const start=q?n.text.indexOf(q):-1
   if(start<0){p.append(q||'No matching excerpt');return}
   p.append(n.text.slice(0,start))
   add(p,'mark',q)
   p.append(n.text.slice(start+q.length))
 })
 for(const lang of new Set(notes.map(n=>n.language))){
   const btn=add(details,'button','▶ '+(lang==='od'?'ଓଡ଼ିଆ':new Intl.DisplayNames([lang],{type:'language'}).of(lang)))
   btn.onclick=async()=>{
     btn.disabled=true
     const output=add(details,'p','Preparing…')
     try{
       const r=await fetch('/guide?topic='+topic+'&lang='+lang,{method:'POST',headers:{'X-DoRaay':'1'}})
       if(!r.ok)throw Error()
       const {text,audio}=await r.json()
       if(!details.isConnected)return
       output.lang=lang
       output.textContent=text
       const player=add(details,'audio','')
       player.controls=true
       player.src='data:audio/wav;base64,'+audio
       btn.hidden=true
       document.querySelectorAll('audio').forEach(a=>a.pause())
       if(details.open)await player.play().catch(()=>{})
     }catch{output.textContent='Audio unavailable. Try again.';btn.disabled=false}
   }
 }
 details.ontoggle=()=>{if(!details.open)details.querySelectorAll('audio').forEach(a=>a.pause())}
}
export function challenge(){
 const panel=document.createElement('dialog')
 document.body.append(panel)
 panel.onclose=()=>panel.remove()
 const cases=[
  ['Wardrobe','₹45,000 including plywood.','₹45,000 for labour. You supply plywood.',['Price','Materials','Quantity'],1,'The amount matches. The carpenter expects the customer to buy the plywood.','quick'],
  ['Painting','₹500 for the wall.','₹500 per square foot.',['Payment unit','Paint colour','Start date'],0,'At 10 square feet the two expectations are ₹500 and ₹5,000.'],
  ['Tailoring','The alterations are included.','Alterations will cost extra.',['Fabric','Date','Scope of the price'],2,'Only one person includes alterations. Ask for the extra charge before agreeing.']
 ]
 function draw(i){
   panel.replaceChildren()
   const [name,a,b,choices,correct,why]=cases[i]
   add(panel,'small','SPOT THE DIFFERENCE  /  '+(i+1)+' OF 3')
   add(panel,'h2',name+' · What needs checking?')
   add(panel,'blockquote','Customer  /  '+a)
   add(panel,'blockquote','Worker  /  '+b)
   const output=add(panel,'p','')
   output.role='status'
   const buttons=choices.map((text,j)=>{
     const button=add(panel,'button',text)
     button.onclick=()=>{
       buttons.forEach(b=>b.disabled=true)
       buttons[correct].className='primary'
       output.textContent=(correct===j?'Exactly. ':'Look again. ')+why
       next.hidden=false
     }
     return button
   })
   const next=add(panel,'button',i<2?'Next job →':'Try the wardrobe demo →')
   next.hidden=true
   next.onclick=()=>{if(i<2)draw(i+1);else{panel.close();document.querySelector('#quick').click()}}
   add(panel,'button','Close').onclick=()=>panel.close()
 }
 draw(0)
 panel.showModal()
}
