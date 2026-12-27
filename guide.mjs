export const topics={
 work:'What work and quantity do you agree on? Describe both in your language.',
 price:'What is the price in rupees? Choose the unit too.',
 materials:'Are materials included in the price, or does the customer pay separately?',
 plywood:'Is plywood included in the price, or does the customer pay separately?',
 advance:'What advance payment in rupees is due? Enter zero for none.',
 deadline:'On what exact date should the work be complete?'
}
export async function translate(input,from,to,call){
 if(from===to)return input
 const {translated_text}=await call('translate',{model:'sarvam-translate:v1',source_language_code:from+'-IN',target_language_code:to+'-IN',input})
 const scripts={mr:/[ऀ-ॿ]/,kn:/[ಀ-೿]/,bn:/[ঀ-৿]/,ta:/[஀-௿]/}
 if(!translated_text?.trim()||scripts[to]&&!scripts[to].test(translated_text)||to==='hi'&&!/[ऀ-ॿ]/.test(translated_text)||to==='te'&&!/[ఀ-౿]/.test(translated_text))throw Error('Translation unavailable')
 return translated_text.trim()
}
export async function guide(topic,lang,call,cache){
 if(!Object.hasOwn(topics,topic)||!['hi','te','en','ta','mr','kn','bn'].includes(lang))throw Error('Invalid topic')
 const id=topic+'-'+lang
 if(cache.has(id))return cache.get(id)
 const text=await translate(topics[topic],'en',lang,call)
 const result=await call('text-to-speech',{model:'bulbul:v4-flash',language_code:lang+'-IN',text,output_audio_codec:'wav'})
 const audio=result.audios?.[0]
 if(!audio?.startsWith('UklGR'))throw Error('Invalid audio')
 const value={text,audio}
 cache.set(id,value)
 return value
}
export async function readback(data,lang,call){
 const lines=data?.lines
 if(!['hi','te','en','ta','mr','kn','bn'].includes(lang)||!Array.isArray(lines)||lines.length!==5||
   lines.some(line=>typeof line!=='string'||!line.trim()||line.length>280||/[<>]/.test(line)))throw Error('Invalid terms')
 const currency={ta:'ரூபாய்',mr:'रुपये',kn:'ರೂಪಾಯಿ',bn:'টাকা',hi:'रुपये',te:'రూపాయలు',en:'rupees'}[lang]
 const text=lines.join('. ').replace(/₹([\d,]+(?:\.\d+)?)/g,(_,n)=>n.replaceAll(',','')+' '+currency)+'.'
 if(text.length>650)throw Error('Too long')
 const r=await call('text-to-speech',{model:'bulbul:v4-flash',language_code:lang+'-IN',text,output_audio_codec:'wav'})
 if(!r.audios?.[0]?.startsWith('UklGR'))throw Error('Invalid audio')
 return {audio:r.audios[0]}
}
export async function workAnswer(data,lang,call){
 const input=data?.answer?.trim()
 if(!input||input.length>160)throw Error('Invalid answer')
 const match=data.forCard===true&&/^(\d+) wardrobes? with (\d+) drawers?$/.exec(input)
 const nouns={hi:['अलमारी','दराज़'],te:['అలమారా','సొరుగులు'],ta:['அலமாரி','இழுப்பறைகள்'],mr:['कपाट','खण'],kn:['ಕಪಾಟು','ಡ್ರಾಯರ್‌ಗಳು'],bn:['আলমারি','ড্রয়ার']}[lang]
 if(match&&nouns)return {value:match[1]+' '+nouns[0]+' · '+match[2]+' '+nouns[1]}
 const value=data.forCard===true?await translate(input,'en',lang,call):await translate(input,lang,'en',call)
 const digits=s=>s.match(/[0-9]+/g)?.join('|')||''
 if(digits(input)!==digits(value))throw Error('Quantity changed')
 return {value:value.toLowerCase().replace(/[.।]+$/,'').replace(/\s+/g,' ')}
}
