'use strict'
function ownership(program,{record,events,need}){
 const surface=typeof module==='undefined'?createSurface:require('./surface.cjs')
 const {program:normalize,name}=surface.validation()
 const initial=normalize(program)
 need(initial.batches.length===1&&initial.rules.length+initial.batches[0].length<=8,'eight-deliveries','program')
 need(initial.rules.every(row=>!row.includes(null)),'complete-rows','program.rules')
 const jobs=initial.batches[0].map((position,i)=>({token:'i'+i,position,inputs:[]}))
 initial.rules.forEach(([rule,l,r,position],i)=>jobs.push({token:'r'+i,position,inputs:[l,r],rule}))
 const keys=jobs.map(j=>j.token)
 let target=jobs.at(-1)?.position??'result',chosen=null
 function act(k,v,at){
  if(k==='target'){target=name(v,at);chosen=null;return}
  need(k==='order'&&Array.isArray(v)&&v.length<=8&&new Set(v).size===v.length&&Array.from(v).every(x=>keys.includes(x)),'order',at)
  chosen=v
 }
 function state(){
  events.length=0
  const seated=new Map(),order=[],done=new Set(),alternatives=new Map()
  let count=0,replay
  function walk(){
   let moves=0
   for(const job of jobs){
    if(done.has(job.token)||!job.inputs.every(x=>seated.has(x)))continue
    moves++
    const fresh=!seated.has(job.position)
    const parents=job.inputs.map(x=>seated.get(x))
    const entry={...job,parents,index:order.length}
    if(fresh)seated.set(job.position,entry)
    done.add(job.token);order.push(entry)
    walk()
    order.pop();done.delete(job.token)
    if(fresh)seated.delete(job.position)
   }
   if(moves)return
   count++
   const sequence=order.map(j=>j.token)
   if((!chosen&&!replay)||(chosen&&chosen.length===sequence.length&&chosen.every((k,i)=>k===sequence[i])))replay=order.slice()
   const founder=seated.get(target)
   if(!founder)return
   const [l,r]=founder.parents
   const side=!l?'input':l===r?'both':l.index>r.index?'left':'right'
   const completedBy=!l?founder.token:l.index>r.index?l.token:r.token
   const evidence={founder:founder.token,roles:founder.parents.map(p=>p.token),side,completedBy}
   const key=JSON.stringify(evidence)
   if(!alternatives.has(key))alternatives.set(key,{...evidence,order:sequence,count:0})
   alternatives.get(key).count++
  }
  walk()
  need(replay,'blocked-or-incomplete','order')
  const candidates=[...alternatives.values()]
  function distinction(field){
   const values=[...new Set(candidates.map(x=>x[field]))]
   return {values,verdict:!values.length?'MAYBE':values.length===1?'IF_THEN':'NOT-SAME'}
  }
  const positions=new Map()
  for(const e of replay){
   const id=record(e.rule?'deliver':'input',e.position,{token:e.token,rule:e.rule??null,ordinal:e.index},
    e.parents.map(p=>p.index),e.rule?['left','right']:[])
   if(!positions.has(e.position))positions.set(e.position,id)
  }
  const pending=[]
  for(const [rule,l,r] of initial.rules)if(positions.has(l)!==positions.has(r)){
   const received=positions.get(positions.has(l)?l:r)
   pending.push({rule,received,needs:positions.has(l)?r:l})
  }
  const founded=positions.get(target)
  let receipt=null
  if(founded!==undefined){
   const issue=record('local-work',target,{caller:replay[founded].token},[founded],['actual-use'])
   receipt=record('local-return',target,{caller:replay[founded].token},[founded,issue],['incoming-use','work'])
  }else record('observer',target,{status:'unreached'})
  return {target,histories:count,candidates,founder:distinction('founder'),completion:distinction('side'),supplier:distinction('completedBy'),
   order:replay.map(e=>e.token),pending,localReturn:receipt,futureExclusion:'MAYBE'}
 }
 return {initial,act,state}
}
if(typeof module!=='undefined')module.exports=ownership
