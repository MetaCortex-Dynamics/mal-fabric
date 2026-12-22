'use strict'
async function analyze(program,{record,events,need,base,plain,limits}){
 const incoming=plain(program)&&Object.hasOwn(program,'checkpoint')
 let source,initial
 if(incoming){
  need(Object.keys(program).length===1&&plain(program.checkpoint),'shape','program')
  const c=program.checkpoint
  const methods=new Map([['fabric-local/2','open'],['fabric-joint/1','jointResume'],['fabric-service/1','serviceResume'],
    ['fabric-transition/1','transitionResume'],['fabric-interpret/1','interpretResume']])
  need(methods.has(c.format),'format','program.checkpoint')
  source=await base({v:2,op:methods.get(c.format),checkpoint:c})
  initial={checkpoint:source.checkpoint}
 }else{
  source=await base({v:2,op:'run',program})
  initial=source.program
 }
 need(source.verdict==='IF_THEN',source.issue,source.at)
 const c=source.checkpoint,finite=c.format==='fabric-local/2',xs=c.events
 need(xs.length<=limits.events,'source-size','program')
 const config={workers:0,deadline:0,capacity:0}
 function act(key,n,at){
  need(Object.hasOwn(config,key)&&Number.isSafeInteger(n)&&n>=0&&n<=65536,'budget',at)
  config[key]=n
 }
 // Independent synchronous projection. Seeds are available at wave zero of a batch.
 function compareWaves(){
  const [template]=typeof module==='undefined'?analysisReducer:require('./reducer.cjs')
  const rows=c.program.rules.filter(row=>!row.includes(null))
  const lift=[],marks=new Set(),raised=new Set(),observed=new Map()
  for(const e of xs)if(!observed.has(e.position))observed.set(e.position,e.producer)
  rows.forEach(([name,left_value,right_value,head_value],i)=>{
   const j=i*6
   const env={left_value,right_value,head_value,left_link:j,right_link:j+1,head_link:j+2,
    left_arrived:j+3,right_arrived:j+4,ready:j+5}
   raised.add(j).add(j+1).add(j+2)
   for(const row of template)lift.push([name,...row.map(k=>env[k])])
  })
  function settle(set,rules,founders){
   let depth=0
   for(;;){
    const next=new Map()
    for(const [name,a,b,h] of rules)if(set.has(a)&&set.has(b)&&!set.has(h)){
     if(!next.has(h))next.set(h,[])
     next.get(h).push(name)
    }
    if(!next.size)return depth
    depth++
    for(const [h,names] of next){
     set.add(h)
     if(founders)founders.push({position:h,wave:depth,names,observed:observed.get(h)})
    }
   }
  }
  const batches=c.program.batches.map((inputs,batch)=>{
   for(const name of inputs){marks.add(name);raised.add(name)}
   const founders=[]
   const direct=settle(marks,rows,founders),lifted=settle(raised,lift)
   const projected=[...raised].filter(x=>typeof x==='string')
   const projection=projected.length===marks.size&&projected.every(x=>marks.has(x))?'IF_THEN':'NOT-SAME'
   return {batch,direct,lifted,projection,founders}
  })
  const all=batches.flatMap(b=>b.founders)
  return {rules:rows.length,incidences:lift.length,batches,ties:all.filter(x=>x.names.length>1),
   differentFounders:all.filter(x=>!x.names.includes(x.observed))}
 }
 const waves=finite?compareWaves():null
 const origin={format:c.format,receipt:c.receipt}
 const boundaries=finite?c.boundaries:[xs.length]
 const children=xs.map(()=>[]),references=xs.map(()=>0)
 for(const e of xs)for(const p of e.parents){
  references[p]++
  if(children[p].at(-1)!==e.id)children[p].push(e.id)
 }
 function state(){
  events.length=0
  const levels=[],slots=[],batches=[],loads=[],frontier=[],barriers=[]
  let start=0,unlimited=0,elapsed=0
  for(const [batch,end] of boundaries.entries()){
   const ready=[],waiting=new Map()
   let height=0
   for(let i=start;i<end;i++){
    batches[i]=batch
    const deps=[...new Set(xs[i].parents)].filter(p=>p>=start)
    levels[i]=1+Math.max(unlimited,...deps.map(p=>levels[p]))
    height=Math.max(height,levels[i]-unlimited)
    waiting.set(i,deps.length)
    if(!deps.length)ready.push(i)
   }
   const earlier=elapsed
   while(ready.length){
    ready.sort((a,b)=>a-b)
    const work=ready.splice(0,config.workers||ready.length)
    elapsed++;loads.push(work.length)
    for(const i of work){
     slots[i]=elapsed
     for(const child of children[i])if(child<end){
      waiting.set(child,waiting.get(child)-1)
      if(!waiting.get(child))ready.push(child)
     }
    }
   }
   barriers.push({batch,from:start,to:end,depth:height,slots:elapsed-earlier})
   unlimited+=height;start=end
  }
  const delta=new Int32Array(elapsed+2)
  for(const e of xs){
   const id=e.id,last=Math.max(slots[id],...children[id].map(k=>slots[k]))
   if(last>slots[id]){delta[slots[id]]++;delta[last]--}
   const roles=e.roles??(finite?(e.parents.length?['left','right']:[]):e.parents.length?['own','site','link']:[])
   const detail={source:id,batch:finite?batches[id]:null,level:levels[id],slot:slots[id],
    roleReads:references[id],consumers:children[id].length,lastUse:last}
   if(finite)detail.producer=e.producer
   else if(e.arm)Object.assign(detail,{arm:e.arm,seat:e.seat,repeatOf:e.repeatOf})
   record(e.kind??e.producer??e.via,e.position??e.where??e.arm,detail,e.parents,roles)
  }
  let live=0
  for(let k=1;k<=elapsed;k++){live+=delta[k];frontier.push(live)}
  const resources={retained:xs.length,roleReads:references.reduce((a,b)=>a+b,0),
   distinctUses:children.reduce((a,b)=>a+b.length,0),maxRoleReads:Math.max(0,...references),maxConsumers:Math.max(0,...children.map(v=>v.length)),
   peakLive:Math.max(0,...frontier),frontier}
  const timing={depth:unlimited,slots:elapsed,peakParallel:Math.max(0,...loads),loads,barriers}
  const budget=(observed,max)=>max?observed<=max?'IF_THEN':'NO':'MAYBE'
  const checks={deadline:budget(elapsed,config.deadline),capacity:budget(xs.length,config.capacity)}
  return {origin,config,timing,resources,waves,checks}
 }
 return {initial,act,state}
}
if(typeof module!=='undefined')module.exports=analyze
