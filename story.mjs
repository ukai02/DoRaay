// The two recordings are fictional. The transcripts and comparison come from the live API.
export async function listenDemo(done){
 const panel=document.querySelector('#story'),canvas=panel.querySelector('canvas'),ctx=canvas.getContext('2d')
 const status=panel.querySelector('p'),next=panel.querySelector('#continue')
 const controller=new AbortController()
 const audio=new AudioContext()
 const resume=audio.resume()
 let frame,rows,failed=false,active=-1
 const pair=[]
 next.disabled=true
 panel.showModal()
 panel.onclose=()=>{controller.abort();cancelAnimationFrame(frame);audio.close()}
 document.querySelector('#dismiss').onclick=()=>panel.close()
 next.onclick=()=>{if(rows){panel.close();done(pair,rows)}}
 const post=async(path,body)=>{
   const r=await fetch('/'+path,{method:'POST',headers:{'X-DoRaay':'1'},body,signal:AbortSignal.any([controller.signal,AbortSignal.timeout(30000)])})
   if(!r.ok)throw Error()
   return r
 }
 const ink='#321c39',paper='#fffaf1',gold='#ffdc96',red='#b83c29'
 function box(x,y,w,h,r,color){
   ctx.fillStyle=color
   ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
 }
 function text(str,x,y,size,color=ink,limit=960,weight=650){
   ctx.fillStyle=color
   ctx.font=weight+' '+size+'px system-ui,sans-serif'
   ctx.fillText(str,x,y,limit)
 }
 let start=0,buffers=[]
 function paintFrame(){
   ctx.fillStyle=paper;ctx.fillRect(0,0,1080,1080)
   text('DoRaay',56,88,58)
   text('VOICE CHECK    /    SAMPLE',586,78,29,red,430)
   const t=audio.currentTime-start
   const first=buffers[0]?.duration||0
   const end=first+(buffers[1]?.duration||0)
   active=!start||t<0||t>=end?-1:t<first?0:1
   for(let i=0;i<2;i++){
     const y=133+i*300,playing=i===active
     box(48,y,984,274,32,playing?ink:i?'#ffdfc8':'#f2e9e0')
     const color=playing?paper:ink
     text(i?'02    Carpenter   /   తెలుగు':'01    Homeowner   /   हिन्दी',86,y+59,34,playing?gold:red)
     const data=buffers[i]?.getChannelData(0)
     const progress=data?Math.max(0,Math.min(1,(t-(i?first:0))/buffers[i].duration)):0
     for(let j=0;j<90;j++){
       let peak=0
       if(data)for(let k=Math.floor(j*data.length/90);k<(j+1)*data.length/90;k+=9)peak=Math.max(peak,Math.abs(data[k]))
       const h=6+Math.min(59,peak*130)
       box(88+10*j,y+116-h/2,6,h,3,j/90<progress?'#f37051':playing?'#ae91ac':'#b7a3a0')
     }
     const note=pair[i]?.text||'…'
     const words=note.split(' ')
     let split=Math.ceil(words.length/2)
     text(words.slice(0,split).join(' '),86,y+197,39,color,901,520)
     text(words.slice(split).join(' '),86,y+248,39,color,901,520)
   }
   const price=rows?.find(r=>r.key==='price'),material=rows?.find(r=>r.key==='materials')
   box(48,743,984,244,32,gold)
   if(rows){
     const same=price.status==='same'
     text(same?'Same price  ·  ₹'+Number(price.sides[0].value.split(' ')[0]).toLocaleString('en-IN')+' '+price.sides[0].value.split(' ').slice(1).join(' '):'Check the price',86,805,43,ink,895)
     text(material.sides.map(s=>!s||s.value==='?'?'Check wording':s.value==='included'?'Included':'Excluded').join('   /   '),86,875,47,red)
     text(material.question,86,951,46,ink,900)
   }else text(failed?'Could not load the demo':start?'Comparing both notes…':'Preparing two voice notes…',86,889,46)
   text('Powered by Sarvam AI',60,1047,28,ink)
   text(active<0?(rows?'Review together':''):'Playing 0'+(active+1)+' / 02',752,1047,28,red,275)
   if(!controller.signal.aborted&&!failed&&(!rows||t<end))frame=requestAnimationFrame(paintFrame)
 }
 status.textContent='Preparing sample voices…'
 paintFrame()
 try{
   await resume
   buffers=await Promise.all(['hi','te'].map(async(language,i)=>{
     const clip=await (await post('example?lang='+language)).blob()
     const [sound,transcript]=await Promise.all([clip.arrayBuffer().then(b=>audio.decodeAudioData(b)),post('transcribe?lang='+language,clip).then(r=>r.text())])
     pair[i]={clip,text:transcript,language}
     return sound
   }))
   if(controller.signal.aborted)return
   start=audio.currentTime+0.15
   buffers.forEach((b,i)=>{
     const source=audio.createBufferSource()
     source.buffer=b
     source.connect(audio.destination)
     source.start(start+(i?buffers[0].duration:0))
   })
   status.textContent='Comparing both transcripts…'
   rows=await (await post('compare?lang=en',JSON.stringify(pair.map(n=>n.text)))).json()
   if(controller.signal.aborted)return
   status.textContent=pair.map(n=>n.text).join(' / ')+' · '+rows.find(r=>r.key==='materials').question
   next.disabled=false
 }catch{
   if(controller.signal.aborted)return
   failed=true
   status.textContent='Close and try the wardrobe demo for a text fallback.'
   cancelAnimationFrame(frame)
   paintFrame()
 }
}
