'use strict'
// Distinct scopes: ordered occurrence history, edited lineage, and mark closure.
function createInspection(template,reducerSHA256){
 function downstream(result,id){
  const uses=[],descendants=[],affected=new Set([id])
  for(const e of result.events){
   e.parents.forEach((parent,i)=>{
    if(parent===id)uses.push({event:e.id,receiver:e.producer,role:i?'right':'left'})
   })
   if(e.parents.some(parent=>affected.has(parent))){
    descendants.push(e.id)
    affected.add(e.id)
   }
  }
  return {event:result.events[id],uses,descendants}
 }
 function consequences(p,old,q,next,removed){
  const tokens=new Map()
  function lineage(result,skip){
   const history=[],byRule=new Map(),counts=new Map()
   let batch=0
   for(const e of result.events){
    while(e.id>=result.boundaries[batch])batch++
    let source
    if(e.producer==='input'){
     const label=JSON.stringify([batch,e.position]),rank=counts.get(label)||0
     if(e.id===skip)source=['withdrawn',e.id]
     else {source=[batch,rank];counts.set(label,rank+1)}
    }else source=e.parents.map(i=>history[i].token)
    const tuple=JSON.stringify([e.producer,e.position,...source])
    if(!tokens.has(tuple))tokens.set(tuple,tokens.size)
    const item={token:tokens.get(tuple),id:e.id,batch}
    history.push(item)
    if(e.producer!=='input')byRule.set(e.producer,item)
   }
   return byRule
  }
  const a=lineage(old,removed),b=lineage(next)
  const firings=[]
  for(const rule of new Set([...a.keys(),...b.keys()])){
   const before=a.get(rule),after=b.get(rule)
   const reasons=[]
   if(!before)reasons.push('added')
   else if(!after)reasons.push('lost')
   else {
    if(before.token!==after.token)reasons.push('lineage')
    if(before.batch!==after.batch)reasons.push('batch')
    if(before.id!==after.id)reasons.push('offset')
   }
   if(reasons.length)firings.push({rule,before:before?.id??null,after:after?.id??null,reasons})
  }
  function delta(a,b){
   const without=(x,y)=>x.filter(r=>!y.some(t=>JSON.stringify(t)===JSON.stringify(r)))
   return {left:without(a,b),entered:without(b,a)}
  }
  return {firings,pending:delta(old.pending,next.pending),holes:delta(old.holes,next.holes),
   purpose:p.purpose===q.purpose?null:[p.purpose,q.purpose]}
 }
 // Reducer uses six local addresses per complete row. Deposit link facts
 // before the first batch. No events, producer choices or receipts seed closure.
 function checkMarks(program,result){
  const edges=[],marks=new Set(),positions=new Set(program.batches.flat()),slots=[]
  for(const row of program.rules){
   if(row.includes(null))continue
   const [rule,left_value,right_value,head_value]=row
   for(const x of row.slice(1))positions.add(x)
   const j=slots.length*6
   const env={left_value,right_value,head_value,left_link:j,right_link:j+1,head_link:j+2,
     left_arrived:j+3,right_arrived:j+4,ready:j+5}
   marks.add(j).add(j+1).add(j+2)
   for(const triple of template)edges.push(triple.map(role=>env[role]))
   slots.push({rule,...env})
  }
  const differences=(x,y)=>[...x].filter(n=>!y.has(n))
  const batches=program.batches.map((inputs,batch)=>{
   for(const name of inputs)marks.add(name)
   let size
   do {
    size=marks.size
    for(const [a,b,c] of edges)if(marks.has(a)&&marks.has(b))marks.add(c)
   }while(size!==marks.size)
   const prefix=result.events.slice(0,result.boundaries[batch])
   const expected=new Set(prefix.map(e=>e.position))
   const fired=new Set(prefix.filter(e=>e.producer!=='input').map(e=>e.producer))
   const projected=new Set([...positions].filter(x=>marks.has(x)))
   const ready=new Set(slots.filter(t=>marks.has(t.ready)).map(t=>t.rule))
   return {batch,positions:projected.size,ready:ready.size,
    missing:differences(expected,projected),extra:differences(projected,expected),
    missingRules:differences(fired,ready),extraRules:differences(ready,fired)}
  })
  const pending=slots.filter(s=>marks.has(s.left_arrived)!==marks.has(s.right_arrived))
   .map(s=>({rule:s.rule,needs:marks.has(s.left_arrived)?s.right_value:s.left_value}))
  const verdict=batches.some(b=>b.missing.length+b.extra.length+b.missingRules.length+b.extraRules.length)
    || JSON.stringify(pending)!==JSON.stringify(result.pending)?'NOT-SAME':'IF_THEN'
  return {verdict,reducerSHA256,incidences:edges.length,incomplete:program.rules.length-slots.length,batches,pending}
 }
 return {downstream,consequences,checkMarks}
}
if(typeof module!=='undefined')module.exports=createInspection
