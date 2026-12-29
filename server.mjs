import {createServer} from 'node:http'
import {readQuote} from './quote.mjs'
import {compare} from './compare.mjs'
import {checkWithPrism} from './prism.mjs'
import {dictateClip} from './dictate.mjs'
import {guide,workAnswer,topics,readback} from './guide.mjs'
import {readFile} from 'node:fs/promises'

const examples = {
  pa:'ਅਲਮਾਰੀ ਦੇ ਪੰਤਾਲੀ ਹਜ਼ਾਰ ਰੁਪਏ ਹਨ। ਸਾਮਾਨ ਅਤੇ ਮਜ਼ਦੂਰੀ ਦੋਵੇਂ ਸ਼ਾਮਲ ਹਨ।',
  gu:'કબાટના પિસ્તાળીસ હજાર રૂપિયા છે. સામગ્રી અને મજૂરી બંને સામેલ છે.',
  ml:'അലമാരയ്ക്ക് നാൽപ്പത്തയ്യായിരം രൂപ. സാധനങ്ങളും കൂലിയും ഇതിൽ ഉൾപ്പെടും.',
  od:'ଆଲମାରୀ ପାଇଁ ପଇଁଚାଳିଶ ହଜାର ଟଙ୍କା। ସାମଗ୍ରୀ ଓ ମଜୁରି ଏଥିରେ ଅନ୍ତର୍ଭୁକ୍ତ।',
  ta:'அலமாரிக்கு நாற்பத்தைந்தாயிரம் ரூபாய். பொருட்களும் கூலியும் இதில் அடங்கும்.',
  mr:'कपाटाचे पंचेचाळीस हजार रुपये. यात साहित्य आणि मजुरी दोन्ही समाविष्ट आहेत.',
  kn:'ಕಪಾಟಿಗೆ ನಲವತ್ತೈದು ಸಾವಿರ ರೂಪಾಯಿ. ಸಾಮಗ್ರಿ ಮತ್ತು ಕೂಲಿ ಎರಡೂ ಸೇರಿವೆ.',
  bn:'আলমারির দাম পঁয়তাল্লিশ হাজার টাকা। এর মধ্যে উপকরণ আর মজুরি দুটোই আছে।',
  hi: 'अलमारी के पैंतालीस हज़ार रुपये में प्लाईवुड और मज़दूरी दोनों शामिल हैं।',
  te: 'అలమారాకు నలభై ఐదు వేల రూపాయలు కూలీ మాత్రమే. ప్లైవుడ్ మీరు కొనాలి.',
  en: 'The wardrobe costs forty five thousand rupees including plywood and labour.'
}
const cache = new Map()
async function sarvam(path, body) {
  const key = process.env.SARVAM_API_KEY
  if (!key) throw Error('Set SARVAM_API_KEY before starting the server.')
  const headers = {'api-subscription-key':key}
  if (body!==undefined && !(body instanceof FormData)) {
    headers['Content-Type']='application/json'
    body=JSON.stringify(body)
  }
  const r=await fetch('https://api.sarvam.ai/'+path,{method:body===undefined?'GET':'POST',headers,body,signal:AbortSignal.timeout(30000)})
  if (!r.ok) throw Error('Sarvam '+path+' returned '+r.status)
  return r.json()
}

import {localRooms} from './room.mjs'
const rooms=localRooms(lines=>compare(lines,sarvam),examples)
const assets={'/':'index.html','/review.mjs':'review.mjs','/app.js':'app.js','/style.css':'style.css'}
const types={'/':'text/html','/review.mjs':'text/javascript','/app.js':'text/javascript','/style.css':'text/css'}
let requests=[]
for(const name of ['qr','pair','vault','explain']){
 assets['/'+name+'.mjs']=name+'.mjs'
 types['/'+name+'.mjs']='text/javascript'
}
assets['/review-language.mjs']='review-language.mjs'
types['/review-language.mjs']='text/javascript'
assets['/languages.mjs']='languages.mjs'
types['/languages.mjs']='text/javascript'
assets['/history.mjs']='history.mjs'
types['/history.mjs']='text/javascript'
assets['/check.mjs']='check.mjs'
types['/check.mjs']='text/javascript'
assets['/day4.mp4']='public/day4.mp4'
types['/day4.mp4']='video/mp4'
assets['/day3.mp4']='public/day3.mp4'
types['/day3.mp4']='video/mp4'
assets['/day2.mp4']='public/day2.mp4'
types['/day2.mp4']='video/mp4'
assets['/story.mjs']='story.mjs'
types['/story.mjs']='text/javascript'
assets['/scene.svg']='scene.svg'
types['/scene.svg']='image/svg+xml'
assets['/card.mjs']='card.mjs'
types['/card.mjs']='text/javascript'
assets['/resolve.mjs']='resolve.mjs'
types['/resolve.mjs']='text/javascript'
createServer(async(req,res)=>{
  function send(status,data,type='text/plain; charset=utf-8'){
    res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    res.end(data)
  }
  try {
    const {pathname,searchParams}=new URL(req.url,'http://localhost')
    if(req.method==='GET' && Object.hasOwn(assets,pathname))
      return send(200,await readFile(new URL(assets[pathname],import.meta.url)),types[pathname]+'; charset=utf-8')
    const lang=searchParams.get('lang')
    if((pathname!=='/compare'&&!Object.hasOwn(examples,lang)) || req.method!=='POST' || req.headers['x-doraay']!=='1')
      return send(404,'Not found')
    if(pathname==='/room'){
      let raw=''
      req.setEncoding('utf8')
      for await(const part of req){raw+=part;if(raw.length>9000)return send(413,'Too long')}
      const result=await rooms(JSON.parse(raw))
      return send(result.status,JSON.stringify(result.body),'application/json')
    }
    requests=requests.filter(t=>Date.now()-t<60000)
    if(requests.length>=24) return send(429,'Please try again in one minute.')
    requests.push(Date.now())
    if(pathname==='/quote'){
      const parts=[]
      let size=0
      for await(const part of req){
        size+=part.length
        if(size>3000000)return send(413,'Photo too large')
        parts.push(part)
      }
      return send(200,await readQuote(new Blob(parts,{type:req.headers['content-type']}),sarvam))
    }
    if(pathname==='/guide'){
      const topic=searchParams.get('topic')
      if(!Object.hasOwn(topics,topic))return send(400,'Invalid topic')
      return send(200,JSON.stringify(await guide(topic,lang,sarvam,cache)),'application/json')
    }
    if(pathname==='/answer'||pathname==='/readback'){
      let data=''
      req.setEncoding('utf8')
      for await(const chunk of req){
        data+=chunk
        if(data.length>1200)return send(413,'Answer too long')
      }
      return send(200,JSON.stringify(await (pathname==='/answer'?workAnswer:readback)(JSON.parse(data),lang,sarvam)),'application/json')
    }
    if(pathname==='/prism'){
      let raw=''
      req.setEncoding('utf8')
      for await(const chunk of req){raw+=chunk;if(raw.length>4000)return send(413,'Note too long')}
      const {note}=JSON.parse(raw)
      return send(200,JSON.stringify(await checkWithPrism(note,sarvam)),'application/json')
    }
    if(pathname==='/dictate'){
      const mime=req.headers['content-type']?.split(';')[0]
      const chunks=[]
      let size=0
      for await(const chunk of req){
        size+=chunk.length
        if(size>4000000)return send(413,'Audio too large.')
        chunks.push(chunk)
      }
      if(!size)return send(400,'No audio received.')
      return send(200,JSON.stringify(await dictateClip(new Blob(chunks,{type:mime}),lang,sarvam)),'application/json')
    }
    if(pathname==='/compare'){
      const chunks=[]
      let size=0
      for await(const chunk of req){
        size+=chunk.length
        if(size>18000)return send(413,'Notes too long.')
        chunks.push(chunk)
      }
      let notes
      try{notes=JSON.parse(Buffer.concat(chunks).toString())}catch{}
      if(!Array.isArray(notes)||notes.length!==2||notes.some(n=>typeof n!=='string'||!n.trim()||n.length>2000))
        return send(400,'Enter two short notes.')
      return send(200,JSON.stringify(await compare(notes,sarvam)),'application/json')
    }
    if(pathname==='/example'){
      if(!cache.has(lang)){
        const r=await sarvam('text-to-speech',{text:examples[lang],language_code:lang+'-IN',model:'bulbul:v4-flash',output_audio_codec:'wav'})
        cache.set(lang,Buffer.from(r.audios[0],'base64'))
      }
      return send(200,cache.get(lang),'audio/wav')
    }
    if(pathname!=='/transcribe') return send(404,'Not found')
    const mime=req.headers['content-type']?.split(';')[0]
    const ext=new Map([['audio/webm','webm'],['audio/wav','wav'],['audio/mp4','mp4'],['audio/ogg','ogg']]).get(mime)
    if(!ext) return send(415,'Unsupported audio type.')
    let size=0
    const chunks=[]
    for await(const chunk of req){
      size+=chunk.length
      if(size>4000000) return send(413,'Audio too large.')
      chunks.push(chunk)
    }
    if(!size) return send(400,'No audio received.')
    const form=new FormData()
    form.set('file',new Blob(chunks,{type:mime}),'voice.'+ext)
    form.set('model','saaras:v4')
    form.set('language_code',lang+'-IN')
    form.set('mode','transcribe')
    const r=await sarvam('speech-to-text',form)
    if(!r.transcript?.trim()) return send(422,'No speech detected. Try recording again.')
    send(200,r.transcript)
  } catch(e){
    console.error(e.message,e.cause?.code||'')
    send(502,req.url.startsWith('/compare')?'Comparison unavailable. Check the notes together or retry.':'Speech service unavailable. Check server configuration and retry.')
  }
}).listen(Number(process.env.PORT||4177),'127.0.0.1',()=>console.log('DoRaay ready'))
