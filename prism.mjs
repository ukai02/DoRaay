// Sarvam Prism (Decisions API: POST /v2/systemone) provides calibrated
// probabilities for materials inclusion, pricing basis, and ambiguity risk.
export const prismQuestions={
 materials:{
  type:'choice',
  instructions:'Does the speaker say materials (such as plywood, paint, or supplies) are included in the quoted price, excluded (labour only or customer buys), or unclear/unstated?',
  criteria:{
   included:'Materials or supplies are explicitly covered by the price',
   excluded:'Price is for labour only or the customer buys materials separately',
   unclear:'Materials responsibility is not stated or is ambiguous'
  }
 },
 pricing_basis:{
  type:'choice',
  instructions:'Is the quoted price a fixed total for the job, a rate per unit (foot, square foot, day, hour, item), or unclear/unstated?',
  criteria:{
   total:'One fixed lump-sum amount for the whole job',
   per_unit:'A rate multiplied by length, area, time, or item count',
   unclear:'Price or unit is omitted, ranged, or ambiguous'
  }
 },
 ambiguity_risk:{
  type:'score',
  instructions:'How likely is a costly misunderstanding if two people relied only on this note?',
  criteria:['trivial','minor','moderate','major','critical']
 }
}
export function validatePrism(data){
 const answers=data?.answers
 if(!answers||typeof answers!=='object')throw Error('Invalid Prism response')
 const mat=answers.materials,basis=answers.pricing_basis,risk=answers.ambiguity_risk
 if(!mat||!['included','excluded','unclear'].includes(mat.choice))throw Error('Invalid materials decision')
 if(!basis||!['total','per_unit','unclear'].includes(basis.choice))throw Error('Invalid pricing decision')
 const score=typeof risk?.score==='number'&&Number.isFinite(risk.score)?Math.max(0,Math.min(4,Number(risk.score.toFixed(2)))):null
 const confidence=key=>{
  const p=answers[key]?.probabilities?.[answers[key].choice]
  return typeof p==='number'&&Number.isFinite(p)?Number(p.toFixed(3)):null
 }
 return {
  model:'sarvam-prism',
  materials:{choice:mat.choice,confidence:confidence('materials')},
  pricing_basis:{choice:basis.choice,confidence:confidence('pricing_basis')},
  ambiguity_risk:score
 }
}
export async function checkWithPrism(note,call){
 const text=typeof note==='string'?note.trim():''
 if(!text||text.length>2000)throw Error('Invalid note')
 const r=await call('v2/systemone',{
  model:'sarvam-prism',
  state:text,
  questions:prismQuestions
 })
 return validatePrism(r)
}
