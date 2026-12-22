'use strict'
async function transition(programInput,{record,events,need}){
 const surface=typeof module==='undefined'?createSurface:require('./surface.cjs')
 const initial=surface.validation().program(programInput),program=structuredClone(initial)
 const fields=['name','left','right','output']
 const index=n=>Number.isSafeInteger(n)&&n>=0
 const validName=x=>typeof x==='string'&&x.length<=64&&/^[A-Za-z][A-Za-z0-9_ ./:-]*$/.test(x)&&x.trim()===x
 const grants=[],queue=[],first=new Map(),fired=new Map()
 let version=0,call=0,batch=0,install=record('version','program',{version}),admission
 function enqueue(inputs){
  inputs.forEach((position,i)=>{
   const event=record('input',position,{call,batch,index:i,version},[admission,install],['admission','authority'])
   queue.push({position,event,producer:'input',version})
  })
  batch++
 }
 function admit(parent=[]){
  admission=record('admit','call',{call,version},[install,...parent],parent.length?['authority','settlement']:['authority'])
  enqueue(program.batches[0])
 }
 admit()
 function pending(){
  const out=[]
  for(const [rule,l,r,h] of program.rules)if(l&&r&&h&&!fired.has(rule)&&(first.has(l)||first.has(r))){
   const left=first.has(l)
   out.push({rule,needs:left?r:l,role:left?'right':'left',received:first.get(left?l:r)})
  }
  return out
 }
 function guard(edit){
  const [rule,field,value]=edit
  const row=program.rules.find(r=>r[0]===rule)
  const next=row.slice()
  next[fields.indexOf(field)]=value
  if(next[fields.indexOf(field)]===row[fields.indexOf(field)])return {issue:'unchanged',rule}
  for(const x of row.slice(1,3))if(first.has(x))return {issue:'engaged',position:x,event:first.get(x)}
  for(const x of next.slice(1,3))if(first.has(x))return {issue:'missed-input',position:x,event:first.get(x)}
  const affected=new Set([row[3],next[3]].filter(Boolean))
  const paths=new Map([...affected].map(x=>[x,[x]]))
  for(const x of affected)for(const [,l,r,h] of [...program.rules,next])if(l&&r&&h&&(l===x||r===x)&&!affected.has(h)){
   affected.add(h);paths.set(h,[...paths.get(x),h])
  }
  for(const p of pending())if(affected.has(p.needs))return {issue:'protected-partner',position:p.needs,event:p.received,path:paths.get(p.needs)}
  for(const q of queue)if(q.producer!=='input'&&affected.has(q.position))return {issue:'protected-result',position:q.position,event:q.event,path:paths.get(q.position)}
  return null
 }
 function revoke(g,cause,reason){
  g.status='revoked';g.reason=reason
  g.closed=record('revoke',g.edit[0],{grant:g.id,reason},[g.event,cause],['grant','cause'])
 }
 function invalidate(cause,reason){
  for(const g of grants)if(g.status==='active'){
   const why=reason||guard(g.edit)
   if(why)revoke(g,cause,why)
  }
 }
 function deliver(){
  const job=queue.shift()
  const event=record('receive',job.position,{call,version,producer:job.producer},[job.event],['issued'])
  if(!first.has(job.position))first.set(job.position,event)
  for(const row of program.rules){
   const [producer,l,r,position]=row
   if(!position||fired.has(producer)||!first.has(l)||!first.has(r))continue
   const issue=record('issue',position,{call,version,producer,row:row.slice()},[first.get(l),first.get(r),install],['left','right','authority'])
   fired.set(producer,issue)
   queue.push({position,event:issue,producer,version})
  }
  invalidate(event)
 }
 function grant(edit,at,older){
  need(Array.isArray(edit)&&edit.length===3&&program.rules.some(r=>r[0]===edit[0])&&fields.slice(1).includes(edit[1])&&validName(edit[2]),'edit',at)
  const blocked=guard(edit)
  need(!blocked,blocked?.issue,at)
  const id=grants.length
  const event=record(older?'renew':'grant',edit[0],{id,edit,version,call},[install,admission,...(older?[older.closed]:[])],['authority','admission',...(older?['prior-close']:[])])
  grants.push({id,event,version,call,edit,status:'active'})
 }
 function act(kind,v,at){
  if(kind==='grant')return grant(v,at)
  if(kind==='input'){
   need(Array.isArray(v)&&v.length<=64&&Array.from(v).every(validName),'input',at)
   need(batch>=program.batches.length,'declared-batches',at)
   return enqueue(v)
  }
  need(index(v),'argument',at)
  if(kind==='step'){
   need(v>=1&&v<=4096,'step',at)
   for(let i=0;i<v&&queue.length;i++)deliver()
   return
  }
  if(kind==='next'){
   need(v===1&&!queue.length&&batch<program.batches.length,'batch',at)
   return enqueue(program.batches[batch])
  }
  if(kind==='restart'){
   need(v===1&&!queue.length&&!pending().length&&batch>=program.batches.length,'unsettled',at)
   const payments=events.filter(e=>e.kind==='receive'&&e.detail.call===call).map(e=>e.id)
   const settlement=record('settle','call',{call},[admission,...payments],['admission',...payments.map(()=> 'payment')])
   invalidate(settlement,{issue:'new-call'})
   first.clear();fired.clear();call++;batch=0;admit([settlement]);return
  }
  need(['revoke','install','renew'].includes(kind),'action',at)
  const g=grants[v]
  need(g,'grant',at)
  if(kind==='renew'){
   need(g.status==='revoked','not-revoked',at)
   return grant(g.edit,at,g)
  }
  need(g.status==='active'&&g.version===version&&g.call===call,'stale-grant',at)
  if(kind==='revoke')return revoke(g,install,{issue:'manual'})
  const blocked=guard(g.edit)
  need(!blocked,blocked?.issue,at)
  const [rule,field,value]=g.edit
  const row=program.rules.find(r=>r[0]===rule),k=fields.indexOf(field),before=row[k]
  row[k]=value;version++
  install=record('install',rule,{call,version,edit:g.edit,before},[install,g.event],['predecessor','grant'])
  g.status='spent';g.closed=install
  invalidate(install,{issue:'prior-version'})
 }
 return {initial,act,state:()=>({program,version,call,batch,queue,pending:pending(),grants,received:[...first].map(([position,event])=>({position,event}))})}
}
if(typeof module!=='undefined')module.exports=transition
