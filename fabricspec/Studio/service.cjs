'use strict'
function createService(base,parts){
 const {occurrence,receive,complete}=parts
 const format='fabric-service/1'
 const operations={service:['config or checkpoint'],serviceResume:['checkpoint'],serviceTrace:['checkpoint','id'],serviceVerify:['checkpoint']}
 const limits={serviceActions:256,serviceHolders:16,attemptsPerHolder:4}
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k)
 const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
 const index=n=>Number.isSafeInteger(n)&&n>=0
 const need=(ok,code,at)=>{if(!ok)throw Object.assign(Error(code),{code,at})}
 function shape(x,fields,optional=[],at='request'){
  need(plain(x)&&fields.every(k=>own(x,k))&&Object.keys(x).every(k=>fields.includes(k)||optional.includes(k)),'shape',at)
 }
 const canonical=x=>Array.isArray(x)?x.map(canonical):plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x
 const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b))
 async function digest(x){
  const bytes=new TextEncoder().encode(JSON.stringify(x))
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
 }
 function runtime(config){
  shape(config,['transport'],[],'config')
  const {transport}=config
  need(['persistent','closed','copy'].includes(transport),'transport','config.transport')
  const events=[],actions=[],holders=[],packets=[],recipient={presence:[],last:null,calls:0}
  const at=new WeakMap(),rows=new WeakMap(),targets=[],channels=[]
  const record=(kind,where,roles=[],parents=[])=>{
   const id=events.length
   events.push({id,kind,where,roles,parents,action:actions.length-1})
   return id
  }
  function root(kind){
   const obj=occurrence(kind)
   at.set(obj,record('root',kind))
   return obj
  }
  const maker=root('maker'),source=root('source'),terminal={X:root('X'),Y:root('Y')},wake=root('shared wake')
  const active=(obj,kind)=>obj.uses.map(u=>u.child).filter(o=>o.kind===kind)
  const signal=(obj,id)=>{complete(obj,1);at.set(obj,id)}
  function issue(n,where){
   need(index(n)&&n>=1&&n<=limits.attemptsPerHolder,'attempts',where)
   need(holders.length<limits.serviceHolders,'holder-limit',where)
   const holder=receive(maker,source,'holder'),id=holders.length
   const event=record('issue','holder',['maker','source'],[at.get(maker),at.get(source)])
   const row={id,event,attempts:[],earned:null,merged:null,pooled:null,emissions:[],retired:null,drainage:'MAYBE'}
   holders.push(row);targets.push(holder);rows.set(holder,row)
   for(let i=0;i<n;i++){
    const attempt=receive(holder,source,'attempt')
    const aid=record('open','attempt',['holder','source'],[event,at.get(source)])
    const item={id:i,event:aid,X:[],Y:[],join:null}
    row.attempts.push(item);rows.set(attempt,item)
    for(const name of ['X','Y']){
     const operation=receive(attempt,terminal[name],name)
     at.set(operation,record('bind',name,['attempt','terminal'],[aid,at.get(terminal[name])]))
    }
   }
  }
  // Only the harness addresses a service. The receiving scan has no address argument.
  function serve(value,where){
   need(Array.isArray(value)&&value.length===3,'service',where)
   const [h,i,name]=value
   need(index(h)&&index(i)&&targets[h]&&['X','Y'].includes(name),'service',where)
   const attempt=active(targets[h],'attempt')[i]
   need(attempt,'attempt',where)
   const op=active(attempt,name)[0]
   const event=record('serve',name,['binding'],[at.get(op)])
   complete(op,1);rows.get(attempt)[name].push(event)
   complete(wake,1);lastWake=event
  }
  let lastWake=null
  const local=(attempt,name)=>active(attempt,name)[0].signals.length>0
  function scan(){
   const activation=record('scan','shared wake',lastWake==null?['contact']:['contact','unit'],lastWake==null?[at.get(wake)]:[at.get(wake),lastWake])
   if(!wake.signals.length)return
   const pending=active(maker,'holder')
   const pool=pending.flatMap(holder=>active(holder,'attempt'))
   for(const holder of pending){
    const row=rows.get(holder),attempts=active(holder,'attempt')
    for(const attempt of attempts){
     const item=rows.get(attempt)
     if(local(attempt,'X')&&local(attempt,'Y')&&!attempt.signals.length){
      item.join=record('join','attempt',['attempt','X','Y','activation'],[item.event,item.X[0],item.Y[0],activation])
      signal(attempt,item.join)
     }
    }
    const paid=attempts.find(a=>a.signals.length)
    if(paid&&!holder.signals.length){
     row.earned=record('earned','holder',['holder','attempt'],[row.event,at.get(paid)])
     signal(holder,row.earned)
    }
    // Diagnostics observe other attempts or holders. Never write their findings to the live contacts.
    for(const [kind,set] of [['merged',attempts],['pooled',pool]]){
     const x=set.find(a=>local(a,'X')),y=set.find(a=>local(a,'Y'))
     if(x&&y&&row[kind]===null)row[kind]=record(kind,'control',['holder','X','Y','activation'],[row.event,rows.get(x).X[0],rows.get(y).Y[0],activation])
    }
   }
  }
  function emit(h,where){
   const holder=targets[h],row=holders[h]
   need(holder.signals.length,'unearned',where)
   need(transport!=='closed'||!row.emissions.length,'closed',where)
   const emission=record('emit','recipient',['holder','earned'],[row.event,at.get(holder)])
   row.emissions.push(emission)
   const channel=receive(holder,wake,'ack')
   at.set(channel,emission)
   if(!recipient.presence.includes(h))recipient.presence.push(h)
   recipient.last=h;recipient.calls++
   for(let copy=0;copy<(transport==='copy'?2:1);copy++){
    channels.push(channel)
    packets.push({id:packets.length,holder:h,emission,copy,delivered:null})
   }
  }
  function deliver(id,where){
   const packet=packets[id],channel=channels[id]
   need(packet&&packet.delivered===null,'packet',where)
   // The transport has a local reply contact and the common wake. Unit payloads carry no identity.
   const receipt=record('deliver','shared wake',['emission','contact'],[packet.emission,at.get(wake)])
   packet.delivered=receipt
   if(!channel.signals.length)at.set(channel,receipt)
   complete(channel,1);complete(wake,1);lastWake=receipt
   if(transport==='closed')holders[packet.holder].drainage='IF_THEN'
  }
  function retire(h,where){
   const row=holders[h],ack=active(targets[h],'ack').find(o=>o.signals.length)
   need(ack,'awaiting-ack',where)
   need(row.retired===null,'already-marked',where)
   row.retired=record('retire','holder',['holder','earned','ack'],[row.event,row.earned,at.get(ack)])
  }
  function apply(list){
   need(Array.isArray(list)&&list.length+actions.length<=limits.serviceActions,'actions','actions')
   for(const action of list){
    const where='actions.'+actions.length
    need(plain(action)&&Object.keys(action).length===1,'action',where)
    const [key]=Object.keys(action),value=action[key]
    actions.push(action)
    if(key==='serve'){serve(value,where);continue}
    need(index(value),'argument',where)
    if(key==='issue')issue(value,where)
    else if(key==='deliver')deliver(value,where)
    else if(key==='scan'){need(value===1,'scan',where);scan()}
    else{
     need(['retire','emit'].includes(key),'action',where)
     need(holders[value],'holder',where)
     if(key==='emit')emit(value,where)
     else retire(value,where)
    }
   }
  }
  async function snapshot(){
   const body=structuredClone({format,config:{transport},actions,events,holders,packets,recipient})
   return {...body,receipt:await digest(body)}
  }
  return {apply,snapshot}
 }
 function trace(checkpoint,id){
  need(index(id)&&id<checkpoint.events.length,'occurrence','id')
  const ancestors=new Set([id]),roles=new Map()
  for(const i of ancestors){
   const e=checkpoint.events[i]
   e.parents.forEach((parent,k)=>{
    ancestors.add(parent)
    if(!roles.has(parent))roles.set(parent,[])
    roles.get(parent).push({event:i,role:e.roles[k]})
   })
  }
  const events=checkpoint.events.filter(e=>ancestors.has(e.id))
  const witnesses=events.map(e=>({WHAT:e.id,HOW:{kind:e.kind,action:e.action<0?null:checkpoint.actions[e.action]},
   WHENCE:{WHERE:e.where,WHICH:{ordered:e.parents.map((event,k)=>({role:e.roles[k],event,kind:checkpoint.events[event].kind}))},
    WHEN:{offset:e.id,action:e.action},BECAUSE:{why_F:roles.get(e.id)??{delivered:id},
     'FOR-WHAT':{requested:id,purpose:'Identify local service, control or effect and its actual suppliers'}}}}))
  return {v:2,standing:'PROPOSE',verdict:'IF_THEN',op:'serviceTrace',receipt:checkpoint.receipt,id,events,witnesses}
 }
 return async function dispatch(input){
  if(!plain(input)||typeof input.op!=='string'||!own(operations,input.op)){
   const out=await base(input)
   if(input?.op==='describe'&&out.verdict==='IF_THEN'){
    Object.assign(out.operations,structuredClone(operations))
    Object.assign(out.limits,limits)
    Object.assign(out.optional,{service:['actions'],serviceResume:['actions'],serviceVerify:['proof']})
    out.service={format,transports:['persistent','closed','copy'],actions:['issue','serve','scan','emit','deliver','retire']}
   }
   return out
  }
  const header={v:2,standing:'PROPOSE',op:input.op}
  try{
   const q=structuredClone(input),ok={...header,verdict:'IF_THEN'}
   need(q.v===2,'version','v')
   const start=q.op==='service'&&!own(q,'checkpoint')
   const run=q.op==='service'||q.op==='serviceResume'
   shape(q,['v','op',start?'config':'checkpoint',...(q.op==='serviceTrace'?['id']:[])],run?['actions']:q.op==='serviceVerify'?['proof']:[])
   const c=q.checkpoint
   if(!start)need(plain(c)&&c.format===format,'format','checkpoint')
   const machine=runtime(start?q.config:c.config)
   let checkpoint
   if(!start){
    machine.apply(c.actions)
    checkpoint=await machine.snapshot()
    need(equal(c,checkpoint),'checkpoint-mismatch','checkpoint')
   }
   if(q.op==='serviceTrace')return trace(checkpoint,q.id)
   if(q.op==='serviceVerify'){
    if(own(q,'proof'))need(equal(q.proof,trace(checkpoint,q.proof?.id)),'proof-mismatch','proof')
    return {...ok,receipt:checkpoint.receipt,traceId:q.proof?.id??null}
   }
   if(own(q,'actions'))machine.apply(q.actions)
   if(start||q.actions?.length)checkpoint=await machine.snapshot()
   const {config,events,holders,packets,recipient}=checkpoint
   return {...ok,checkpoint,config,events,holders,packets,recipient}
  }catch(error){
   if(error.at)return {...header,verdict:'NO',issue:error.code,at:error.at}
   if(error instanceof RangeError)return {...header,verdict:'NO',issue:'depth',at:'request'}
   throw error
  }
 }
}
if(typeof module!=='undefined')module.exports=createService
