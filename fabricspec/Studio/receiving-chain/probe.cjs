'use strict'
const start=['left','left','right','right']
const nested={timing:'inline',nested:'R',actions:['right','left']}
const cases={demo:{},second:{actions:[...start,'take:2','drain']},pause:{actions:start},reverse:{mode:'reverse'},claims:{basis:'claims'},extra:nested,scan:{...nested,mode:'live'},drop:{actions:[...start,'withdraw:1','drain']},copied:{actions:[...start,'copy:1','drain']}}
module.exports=cases
if(require.main===module)(async()=>{
 for(const [key,p] of Object.entries(cases)){
   const r=await require('./agent.cjs').dispatch({v:2,op:'chain',...p})
   if(!r.checkpoint)throw Error(JSON.stringify(r))
   const s=r.checkpoint.result
   console.log(key,s.membership,s.ready.length,s.readers.first.length,s.readers.all.length,s.outputs.map(x=>x.WHENCE.WHICH.ordered.join('+')).join(' '),r.receipt)
 }
})()