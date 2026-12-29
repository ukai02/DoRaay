// Sarvam Dictate API (POST /v2/dictate) cleans short voice clips (<=30s)
// using domain vocabulary for carpentry, painting, and job quotes.
export const tradeVocabulary=[
 'plywood','labour','wardrobe','drawers','shelf','paint','advance',
 'per foot','per square foot','per day','total','included','excluded'
]
export async function dictateClip(blob,lang,call){
 const supported=['hi','te','en','ta','mr','kn','bn','pa','gu','ml','od']
 if(!supported.includes(lang))throw Error('Unsupported language')
 const mime=blob.type?.split(';')[0]
 const ext=new Map([['audio/webm','webm'],['audio/wav','wav'],['audio/mp4','mp4'],['audio/ogg','ogg']]).get(mime)
 if(!ext||!blob.size||blob.size>4000000)throw Error('Invalid audio')
 const form=new FormData()
 form.set('file',blob,'note.'+ext)
 form.set('language_code',lang+'-IN')
 form.set('mode','codemix')
 form.set('vocabulary',JSON.stringify(tradeVocabulary))
 const r=await call('v2/dictate',form)
 const text=(r?.text||r?.transcript||'').trim()
 if(!text)throw Error('No speech detected')
 return {text,transcript:(r?.transcript||text).trim()}
}
