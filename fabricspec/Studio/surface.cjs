'use strict'
function createSurface(parts,rows,inspection){
 const {downstream,consequences,checkMarks}=inspection
 const version='fabric-local/2'
 const example={purpose:'Inspect the disposition of an edit against the pending reader',rules:rows,batches:[['document','renderer','miss','reader','select/print'],['edit/print']]}
 const {plain,need,own,object,name,row,program}=createSurface.validation()
 async function hash(p){
  const bytes=new TextEncoder().encode(JSON.stringify(p))
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
 }
 function evaluate(p,prior){
  const events=prior?[...prior.events]:[],boundaries=prior?[...prior.boundaries]:[],first=new Map(),used=new Set()
  for(const e of events){
   if(!first.has(e.position))first.set(e.position,e.id)
   if(e.producer!=='input')used.add(e.producer)
  }
  const holes=[]
  for(const [rule,l,r,h] of p.rules){
   const fields=['left','right','output'].filter((_,i)=>[l,r,h][i]===null)
   if(fields.length)holes.push({rule,fields})
  }
  function emit(producer,position,parents){
   const id=events.length
   if(!first.has(position))first.set(position,id)
   events.push({id,producer,position,parents})
  }
  for(const batch of p.batches.slice(boundaries.length)){
   for(const x of batch)emit('input',x,[])
   for(let more=1;more;){
    more=0
    for(const [n,l,r,h] of p.rules){
     if(!l||!r||!h||used.has(n)||!first.has(l)||!first.has(r))continue
     emit(n,h,[first.get(l),first.get(r)]);used.add(n);more++
    }
   }
   boundaries.push(events.length)
  }
  const pending=p.rules.filter(([n,l,r,h])=>l&&r&&h&&!used.has(n)&&(first.has(l)||first.has(r))).map(([rule,l,r])=>({rule,needs:first.has(l)?r:l}))
  return {events,boundaries,pending,holes}
 }
 function trace(events,id){
  need(Number.isInteger(id)&&id>=0&&id<events.length,'missing-event','id')
  const s=new Set([id])
  for(const i of s)for(const x of events[i].parents)s.add(x)
  return events.filter(e=>s.has(e.id))
 }
 // The observer never authorizes an input or a firing.
 function explain(p,result,id){
  const branch=trace(result.events,id),target=result.events[id]
  const roles=new Map(branch.map(e=>[e.id,[]]))
  for(const e of branch)e.parents.forEach((parent,k)=>roles.get(parent).push({event:e.id,receiver:e.producer,role:k?'right':'left'}))
  const goal=p.purpose?{purpose:p.purpose,requested:id,position:target.position}:null
  return branch.map(e=>{
   const batch=result.boundaries.findIndex(n=>n>e.id)
   const origin=e.parents.map((i,j)=>({role:j?'right':'left',event:i,position:result.events[i].position}))
   const how=e.producer==='input'?{input:e.id-(result.boundaries[batch-1]||0)}:{rule:p.rules.find(r=>r[0]===e.producer)}
   const grounds=e.id===id?{delivered:e.id,position:e.position,via:e.producer}:roles.get(e.id)
   return {WHAT:e.id,HOW:how,WHENCE:{WHERE:e.position,WHICH:{producer:e.producer,ordered:origin},WHEN:{batch,offset:e.id},
    BECAUSE:{why_F:grounds,'FOR-WHAT':goal}},verdict:goal?'IF_THEN':'MAYBE'}
  })
 }
 async function snapshot(p,result){
  const body={format:version,program:p,key:await hash(p),...result}
  return {...body,receipt:await hash(body)}
 }
 function canonical(x){
  if(Array.isArray(x))return x.map(canonical)
  if(!plain(x))return x
  return Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]))
 }
 async function restore(c){
  need(plain(c)&&c.format===version,'format','checkpoint')
  const p=program(c.program),expected=await snapshot(p,evaluate(p))
  need(JSON.stringify(canonical(expected))===JSON.stringify(canonical(c)),'checkpoint-mismatch','checkpoint')
  return expected
 }
 function compare(old,next){
  const memo=new Map()
  function keys(xs){
   const keys=[],seen=new Map(),bySite=new Map()
   for(const {producer,position,parents} of xs){
    const input=producer==='input'?(seen.get(position)||0)+1:0
    if(input)seen.set(position,input)
    const tuple=JSON.stringify([producer,position,input,...parents.map(i=>keys[i])])
    if(!memo.has(tuple))memo.set(tuple,memo.size)
    keys.push(memo.get(tuple))
    if(!bySite.has(position))bySite.set(position,[])
    bySite.get(position).push(keys.at(-1))
   }
   return bySite
  }
  const a=keys(old.events),b=keys(next.events),added=[],lost=[],changed=[]
  for(const [s,v] of a)if(!b.has(s))lost.push(s);else if(String(v)!==String(b.get(s)))changed.push(s)
  for(const s of b.keys())if(!a.has(s))added.push(s)
  let prefix=0
  while(prefix<Math.min(old.events.length,next.events.length)&&JSON.stringify(old.events[prefix])===JSON.stringify(next.events[prefix]))prefix++
  return {prefix,added,lost,changed,boundariesDiffer:Number(String(old.boundaries)!==String(next.boundaries))}
 }
 function probe(q){
  const {occurrence,receive,read,complete,answer}=parts,alphabet='ABCDE'
  need(Array.isArray(q.pairs)&&q.pairs.length===3&&Array.from(q.pairs).every(s=>typeof s==='string'&&/^[A-E]{2}$/.test(s)&&s[0]!==s[1]),'pairs','pairs')
  need(['live','copy','pool'].includes(q.mode),'mode','mode')
  const order=q.order===undefined?'LMR':q.order
  need(typeof order==='string'&&/^[LMR]{0,6}$/.test(order),'completion-order','order')
  const a=occurrence('a'),b=occurrence('b')
  const f=[...alphabet].map(()=>receive(a,b,'made'))
  const jobs=q.pairs.map(([x,y],j)=>receive(f[alphabet.indexOf(x)],f[alphabet.indexOf(y)],j))
  if(q.mode==='copy')for(const v of f)v.uses=structuredClone(v.uses)
  if(q.mode==='pool'){
   const all=f.flatMap(v=>v.uses)
   for(const v of f)v.uses=all
  }
  for(const role of order)complete(jobs['LMR'.indexOf(role)],1)
  const contacts=f.map((v,i)=>({resident:alphabet[i],returns:read(v).map(e=>'LMR'[e.role]+(e.side?' right':' left')),
   paths:answer(v).map(t=>t.map(e=>q.pairs[e.role][e.side]).join(''))}))
  return {contacts,recipients:contacts.filter(t=>t.paths.length).map(t=>t.resident),bindings:contacts.reduce((s,t)=>s+t.paths.length,0)}
 }
 const operations={uses:['program','id'],withdraw:['program','base','id'],verify:['checkpoint'],describe:[],sample:[],open:['checkpoint'],resume:['checkpoint','batch'],run:['program'],trace:['program','id'],propose:['program','base','name','row'],compare:['program','other'],returns:['pairs','mode']}
 async function dispatch(request){
  const envelope={v:2,standing:'PROPOSE'}
  try{
   const q=structuredClone(request)
   need(plain(q)&&q.v===2,'version','v')
   need(typeof q.op==='string'&&own(operations,q.op),'operation','op')
   object(q,['v','op',...operations[q.op]],q.op==='returns'?['order']:q.op==='verify'?['proof']:[])
   const ok={...envelope,verdict:'IF_THEN',op:q.op}
   if(q.op==='describe')return {...ok,version,operations:structuredClone(operations),optional:{returns:['order'],verify:['proof']},limits:{rules:256,batches:32,inputsPerBatch:64,nameLength:64},semantics:'ordered first receipt, once per rule. returns uses persistent forward participation'}
   if(q.op==='returns')return {...ok,...probe(q)}
   let prior,p
   if(q.op==='open'||q.op==='resume'||q.op==='verify'){
    prior=await restore(q.checkpoint)
    p=program(prior.program)
    if(q.op==='resume')p=program({...p,batches:[...p.batches,q.batch]})
   }else p=program(q.op==='sample'?example:q.program)
   const result=evaluate(p,prior),checkpoint=await snapshot(p,result),key=checkpoint.key
   const base={...ok,key,program:p,...result,checkpoint}
   if(prior)base.continuedFrom=prior.receipt
   const proof=id=>({...envelope,op:'trace',verdict:'IF_THEN',key,receipt:checkpoint.receipt,id,events:trace(result.events,id),witnesses:explain(p,result,id)})
   if(q.op==='verify'){
    const projection=checkMarks(p,result)
    const checked=own(q,'proof')
    if(checked){
     need(plain(q.proof),'proof','proof')
     need(JSON.stringify(canonical(proof(q.proof.id)))===JSON.stringify(canonical(q.proof)),'proof-mismatch','proof')
    }
    return {...ok,key,receipt:checkpoint.receipt,projection,traceId:checked?q.proof.id:null,verdict:projection.verdict}
   }
   if(q.op==='trace')return proof(q.id)
   if(q.op==='uses'||q.op==='withdraw'){
    const t=proof(q.id),usage=downstream(result,q.id)
    if(q.op==='uses')return {...t,op:'uses',...usage}
    need(q.base===key,'stale-base','base')
    need(usage.event.producer==='input','input-required','id')
    const batch=result.boundaries.findIndex(n=>n>q.id)
    const index=q.id-(result.boundaries[batch-1]||0)
    const next=structuredClone(p)
    next.batches[batch].splice(index,1)
    const proposal=evaluate(next),updated=await snapshot(next,proposal)
    return {...ok,verdict:'NOT-SAME',base:key,key:updated.key,program:next,...proposal,checkpoint:updated,
      withdrawn:{...usage,batch,index,receipt:checkpoint.receipt},
      diff:compare(result,proposal),impact:consequences(p,result,next,proposal,q.id)}
   }
   if(q.op==='compare'||q.op==='propose'){
    let next
    if(q.op==='compare')next=program(q.other)
    else{
     need(q.base===key,'stale-base','base');name(q.name,'name')
     const copy=structuredClone(p),i=copy.rules.findIndex(r=>r[0]===q.name)
     if(q.row===null){need(i>=0,'missing-rule','name');copy.rules.splice(i,1)}
     else{
      const edit=row(q.row,'row');need(edit[0]===q.name,'name-mismatch','name')
      if(i<0)copy.rules.push(edit);else copy.rules[i]=edit
     }
     next=program(copy)
    }
    const proposal=evaluate(next),otherKey=await hash(next)
    return {...ok,verdict:key===otherKey?'IF_THEN':'NOT-SAME',base:key,key:otherKey,program:next,...proposal,checkpoint:await snapshot(next,proposal),diff:compare(result,proposal),impact:consequences(p,result,next,proposal)}
   }
   return base
  }catch(e){
   if(e.at)return {...envelope,verdict:'NO',issue:e.code,at:e.at}
   throw e
  }
 }
 return dispatch
}
createSurface.validation=function validation(){
 const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
 function need(ok,code,at){if(!ok)throw Object.assign(Error(code),{code,at})}
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)
 function object(x,required,optional=[],at='request'){
  need(plain(x),'object',at)
  for(const k of required)need(own(x,k),'missing',at+'.'+k)
  for(const k of Object.keys(x))need([...required,...optional].includes(k),'unknown-field',at+'.'+k)
 }
 function name(x,at){
  need(typeof x==='string'&&x.length<=64&&/^[A-Za-z][A-Za-z0-9_ ./:-]*$/.test(x)&&x.trim()===x,'name',at)
  return x
 }
 function row(r,at){
  need(Array.isArray(r)&&r.length===4,'rule-shape',at)
  const t=Array.from(r,(s,i)=>i&&s===null?null:name(s,at+'.'+i))
  need(t[0]!=='input','reserved',at)
  return t
 }
 function program(p){
  object(p,['rules','batches'],['purpose'],'program')
  need(Array.isArray(p.rules)&&p.rules.length<=256,'rules','program.rules')
  const rules=Array.from(p.rules,(r,i)=>row(r,'rules.'+i))
  const ids=new Set()
  for(const [i,r] of rules.entries()){
   need(!ids.has(r[0]),'duplicate-rule','rules.'+i);ids.add(r[0])
  }
  need(Array.isArray(p.batches)&&p.batches.length&&p.batches.length<=32,'batches','program.batches')
  const batches=Array.from(p.batches,(b,j)=>{
   need(Array.isArray(b)&&b.length<=64,'batch','batches.'+j)
   return Array.from(b,(s,i)=>name(s,'batches.'+j+'.'+i))
  })
  const purpose=p.purpose??null
  need(purpose===null||typeof purpose==='string'&&purpose.trim().length&&purpose.length<=256,'purpose','program.purpose')
  return {rules,batches,purpose}
 }
 return {plain,need,own,object,name,row,program}
}
if(typeof module!=='undefined')module.exports=createSurface
