'use strict'
function withJournal(base,name,construct,limits){
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)
 const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
 const need=(ok,code,at)=>{if(!ok)throw Object.assign(Error(code),{code,at})}
 const canon=x=>Array.isArray(x)?x.map(canon):plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x
 const equal=(x,y)=>JSON.stringify(canon(x))===JSON.stringify(canon(y))
 const format='fabric-'+name+'/1'
 const methods={[name]:['program'],[name+'Resume']:['checkpoint'],[name+'Trace']:['checkpoint','id'],[name+'Verify']:['checkpoint']}
 async function digest(x){
  const bytes=new TextEncoder().encode(JSON.stringify(x))
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
 }
 function trace(c,id){
  need(Number.isSafeInteger(id)&&id>=0&&id<c.events.length,'occurrence','id')
  const selected=new Set([id]),uses=new Map()
  for(const n of selected){
   const e=c.events[n]
   e.parents.forEach((p,k)=>{
    selected.add(p)
    if(!uses.has(p))uses.set(p,[])
    uses.get(p).push({event:n,role:e.roles[k]})
   })
  }
  const events=c.events.filter(e=>selected.has(e.id))
  const witnesses=events.map(e=>({WHAT:e.id,HOW:{kind:e.kind,detail:e.detail},
   WHENCE:{WHERE:e.position,WHICH:{ordered:e.parents.map((event,k)=>({event,role:e.roles[k],position:c.events[event].position}))},
    WHEN:{offset:e.id,action:e.action},BECAUSE:{why_F:uses.get(e.id)??{delivered:e.id},
     'FOR-WHAT':{requested:id,purpose:'Reconstruct actual ordered participation in '+name}}}}))
  return {v:2,standing:'PROPOSE',verdict:'IF_THEN',op:name+'Trace',receipt:c.receipt,id,events,witnesses}
 }
 return async function dispatch(input){
  if(typeof input?.op!=='string'||!own(methods,input.op)){
   const r=await base(input)
   if(input?.op==='describe'&&r.verdict==='IF_THEN'){
    Object.assign(r.operations,structuredClone(methods))
    Object.assign(r.optional,{[name]:['actions'],[name+'Resume']:['actions'],[name+'Verify']:['proof']})
    r.limits[name]=structuredClone(limits)
   }
   return r
  }
  const header={v:2,standing:'PROPOSE',op:input.op}
  try{
   const q=structuredClone(input),ok={...header,verdict:'IF_THEN'}
   const start=q.op===name,verify=q.op===name+'Verify',read=q.op===name+'Trace'
   const keys=['v','op',...methods[q.op]]
   const optional=read?[]:verify?['proof']:['actions']
   need(q.v===2&&keys.every(k=>own(q,k))&&Object.keys(q).every(k=>keys.includes(k)||optional.includes(k)),'shape','request')
   const old=q.checkpoint
   if(!start)need(plain(old)&&old.format===format,'format','checkpoint')
   const events=[],actions=[]
   const record=(kind,position,detail={},parents=[],roles=[])=>{
    need(events.length<limits.events,'event-limit','actions')
    const id=events.length
    events.push({id,kind,position,detail,parents,roles,action:actions.length-1})
    return id
   }
   const machine=await construct(start?q.program:old.initial,{record,events,need,plain,limits,base})
   const apply=list=>{
    need(Array.isArray(list)&&list.length+actions.length<=limits.actions,'action-limit','actions')
    for(const a of list){
     const at='actions.'+actions.length
     need(plain(a)&&Object.keys(a).length===1,'action',at)
     const [key]=Object.keys(a);actions.push(a);machine.act(key,a[key],at)
    }
   }
   async function snapshot(){
    const body=structuredClone({format,initial:machine.initial,actions,events,...machine.state()})
    return {...body,receipt:await digest(body)}
   }
   let checkpoint
   if(!start){
    apply(old.actions)
    checkpoint=await snapshot()
    need(equal(checkpoint,old),'checkpoint-mismatch','checkpoint')
   }
   if(read)return trace(checkpoint,q.id)
   if(verify){
    if(own(q,'proof'))need(equal(trace(checkpoint,q.proof?.id),q.proof),'proof-mismatch','proof')
    return {...ok,receipt:checkpoint.receipt,traceId:q.proof?.id??null}
   }
   if(own(q,'actions'))apply(q.actions)
   if(start||q.actions?.length)checkpoint=await snapshot()
   return {...ok,...checkpoint,checkpoint}
  }catch(e){
   if(e.at)return {...header,verdict:'NO',issue:e.code,at:e.at}
   if(e instanceof RangeError)return {...header,verdict:'NO',issue:'depth',at:'request'}
   throw e
  }
 }
}
if(typeof module!=='undefined')module.exports=withJournal
