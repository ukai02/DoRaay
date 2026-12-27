// Only process a single photograph. The server keeps job IDs out of the browser.
export async function readQuote(blob,call){
 const mime=blob.type
 if(!['image/png','image/jpeg'].includes(mime)||blob.size>3000000||blob.size<32)throw Error('Invalid photo')
 const header=new Uint8Array(await blob.slice(0,8).arrayBuffer())
 const signature=mime==='image/png'?[137,80,78,71,13,10,26,10]:[255,216,255]
 if(!signature.every((n,i)=>header[i]===n))throw Error('Invalid photo')
 const form=new FormData()
 form.append('file',blob,mime==='image/png'?'quote.png':'quote.jpg')
 form.append('output_format','json')
 const path='doc-ai/v1/job/'
 const {job_id}=await call(path+'parse',form)
 if(!/^[a-zA-Z0-9_-]{6,100}$/.test(job_id||''))throw Error('No job')
 const job=path+job_id+'/'
 for(let i=0;i<12;i++){
   await new Promise(done=>setTimeout(done,2000))
   const {status}=await call(job+'status')
   if(status==='completed')return quoteText(await call(job+'results'))
   if(['failed','rejected','partially_completed'].includes(status))break
 }
 throw Error('Could not read quote')
}
export function quoteText(result){
 const doc=result.documents?.[0]
 if(result.status!=='completed'||doc?.partial||doc?.pages?.length!==1||result.documents.length!==1)throw Error('Incomplete quote')
 const text=doc.pages[0].blocks.map(b=>b.text?.replace(/<\/?(?:table|tbody|thead|tr|th|td|br)\b[^>]*>/gi,'\n').replace(/&amp;/g,'&').replace(/\n+/g,'\n')).filter(Boolean).join('\n').trim()
 if(!text||text.length>2000)throw Error('Use a closer crop')
 return text
}
