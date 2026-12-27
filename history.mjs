export function fixedGap(a,b){
 const total=/^(\d{1,9}(?:\.\d{1,2})?) total$/
 if(!total.test(a)||!total.test(b))return null
 return (Math.round(parseFloat(b)*100)-Math.round(parseFloat(a)*100))/100
}
export function snapshot(rows,notes,state,demo){
 if(state.confirmed.length!==2||!state.confirmed.every(Boolean)||rows.length!==5||
   rows.some(r=>r.status!=='same'||!r.sides[0]?.value||r.sides[0].value==='?'||r.sides[0].value!==r.sides[1]?.value))throw Error('Unconfirmed terms')
 return structuredClone({rows,notes:notes.map(({text,language})=>({text,language})),version:state.version,demo})
}
export const drawerExample=[
 'One wardrobe with two drawers. ₹45000 total. Materials included. Advance ₹5000. Finish by 2027-01-15.',
 'One wardrobe with two drawers. ₹48000 total. Materials included. Advance ₹5000. Finish by 2027-01-15.'
]
export function baseline(){
 const rows=['work','price','materials','advance','deadline'].map((key,i)=>{
   const value=['1 wardrobe','45000 total','included','5000','2027-01-15'][i]
   return {key,status:'same',question:['What work?','What total?','Materials included?','How much upfront?','What date?'][i],sides:[{value},{value}]}
 })
 return snapshot(rows,[{language:'en',text:'One wardrobe. ₹45000 total. Materials included. Advance ₹5000. Finish by 2027-01-15.'},{language:'en',text:'One wardrobe. ₹45000 total. Materials included. Advance ₹5000. Finish by 2027-01-15.'}],{confirmed:[true,true],version:1},true)
}
