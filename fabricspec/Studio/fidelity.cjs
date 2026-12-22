'use strict'
// Nothing in this closure knows the finite length, names, delivery slots
// or true ancestry. Only a delivered head is visible to this comparison.
function fidelityReceiver(mode){
 let local='MAYBE'
 function lane(){
  let first=null,last=null
  function append(kind,support){
   const leg={kind,present:0,next:null}
   if(kind==='item'&&mode==='shared')leg.support=support
   if(last)last.next=leg
   else first=leg
   last=leg
   return {leg,deliver(){
    if(leg.present)return {status:'repeat',decisions:[]}
    leg.present=1
    return {status:'arrival',decisions:advance()}
   }}
  }
  return {append,head:()=>first?.present?first:null,take:()=>{first=first.next}}
 }
 const direct=lane(),left=lane()
 function advance(){
  const decisions=[]
  while(local==='MAYBE'){
   const d=direct.head(),l=left.head()
   if(!d||!l)break
   const kind=d.kind!==l.kind?'boundary mismatch':d.kind==='end'?'close':
    mode==='shared'&&d.support!==l.support?'support mismatch':'pair'
   decisions.push({kind,legs:[d,l]})
   if(kind==='pair'||kind==='close'){direct.take();left.take()}
   if(kind!=='pair')local=kind==='close'?'IF_THEN':'NOT-SAME'
  }
  return decisions
 }
 return {direct,left,status:()=>local}
}
function fidelity(program,{record,plain,need}){
 const names=['A','B','C'],lanes=['direct','left'],allowed=n=>[...names,'X'].includes(n)
 need(plain(program)&&Object.keys(program).every(k=>['mode','left','supports'].includes(k))&&['anonymous','shared'].includes(program.mode),'mode','program')
 need(Array.isArray(program.left)&&program.left.length<=6&&program.left.every(allowed),'left','program.left')
 const {mode,left}=program
 const supports=Object.hasOwn(program,'supports')?program.supports:left
 need(Array.isArray(supports)&&supports.length===left.length&&supports.every(allowed),'supports','program.supports')
 const machine=fidelityReceiver(mode),offers={},observed={},book=new WeakMap(),controls={direct:[],left:[]}
 const root=record('source','source',{mode})
 // The scheduler allocates origins and live supports separately. An edit
 // may route equal-valued work through a different supplied support.
 for(const name of [...names,'X']){
  if(name==='X'&&!left.includes(name)&&!supports.includes(name))continue
  offers[name]={}
  const origin=record(name==='X'?'external':'emit','source',{name,payload:'same'},[root],['producer'])
  const contact=mode==='shared'?record('offer','source',{name},[origin],['actual offer']):null
  observed[name]={name,origin,contact}
 }
 for(const side of lanes){
  const list=side==='direct'?names:left
  let prior=null
  for(let i=0;i<=list.length;i++){
   const kind=i===list.length?'end':'item'
   const name=list[i]??null,support=name===null?null:side==='direct'?name:supports[i]
   const control=machine[side].append(kind,offers[support])
   const parents=[],roles=[]
   if(kind==='item'){
    let id=observed[name].origin
    if(side==='left')id=record('receive','left',{name,payload:'same'},[id],['actual origin'])
    parents.push(id);roles.push(side==='left'?'left receipt':'actual origin')
    if(mode==='shared'){parents.push(observed[support].contact);roles.push('live support')}
   }
   if(prior){parents.push(prior.created);roles.push('own predecessor')}
   else if(kind==='end'){parents.push(root);roles.push('declared empty lane')}
   const slot=kind==='end'?'end':i+1
   const created=record(kind==='end'?'end marker':'leg',side,{slot,name},parents,roles)
   const d={side,slot,kind,origin:observed[name]??null,created,prior,arrival:null,use:null}
   book.set(control.leg,d);controls[side].push(control);prior=d
  }
 }
 const pairs=[],grounds=[],history=[],view=[]
 let mismatch=null,focus=root
 function decide({kind,legs}){
  const heads=legs.map(k=>book.get(k))
  const uses=heads.map(h=>{
   const parents=[h.arrival],roles=['delivered leg']
   if(h.prior){parents.push(h.prior.use);roles.push('own prior use')}
   return record('ready',h.side,{slot:h.slot},parents,roles)
  })
  const event=record(kind,'receiver',{},uses,['direct head','left head'])
  const origins=heads.map(h=>h.origin?.origin??null),labels=heads.map(h=>h.origin?.name??null)
  if(kind==='pair'||kind==='close')for(const h of heads)h.use=event
  if(kind==='pair')pairs.push(labels)
  if(heads[0].origin!==heads[1].origin&&mismatch===null)mismatch=event
  grounds.push({event,kind,uses,origins,labels})
  return event
 }
 function act(key,value,at){
  const stale=key==='stale'
  if(stale){
   need(plain(value)&&Object.keys(value).length===1,'stale',at)
   key=Object.keys(value)[0];value=value[key]
  }
  const side=key==='end'?value:key,slot=key==='end'?'end':value
  need(lanes.includes(side)&&(key==='end'||Number.isSafeInteger(slot)&&slot>0&&slot<controls[side].length),'delivery',at)
  let delivery,formed=[]
  if(stale)delivery=record('stale','outside activation',{side,slot})
  else{
   const c=slot==='end'?controls[side].at(-1):controls[side][slot-1],d=book.get(c.leg)
   const result=c.deliver()
   if(result.status==='repeat')delivery=record('repeat',side,{slot},[d.arrival],['first arrival'])
   else delivery=d.arrival=record('arrival',side,{slot},[d.created],['actual delivery'])
   formed=result.decisions.map(decide)
   view.push({side,kind:d.kind,status:result.status,decisions:result.decisions.map(x=>x.kind)})
  }
  history.push({delivery,formed});focus=formed.at(-1)??delivery
 }
 function state(){
  const local=machine.status(),completion=local==='IF_THEN'?'IF_THEN':'MAYBE'
  const observer=mismatch===null?completion:'NOT-SAME'
  const pending={},missing={}
  for(const side of lanes){
   const entries=controls[side].map(c=>book.get(c.leg))
   pending[side]=entries.filter(e=>e.arrival!==null&&e.use===null).map(e=>e.slot)
   missing[side]=entries.filter(e=>e.arrival===null).map(e=>e.slot)
  }
  const BECAUSE=local==='NOT-SAME'?(grounds.at(-1).kind==='support mismatch'?'The ready heads carry different offer contacts.':'An explicit end faces a further item.'):
   local==='IF_THEN'?'Both final successors met after all earlier pairs.':'No terminal comparison has formed.'
  const genealogy=mismatch!==null?'The observer found different origins or a surplus at the boundary.':
   completion==='IF_THEN'?'All origins matched through the joint end.':'A faithful complete history has yet to be witnessed.'
  return {local,completion,observer,BECAUSE,genealogy,mismatch,pairs,grounds,pending,missing,view,history,focus,closure:completion}
 }
 return {initial:{mode,left,...(Object.hasOwn(program,'supports')?{supports}:{})},act,state}
}
if(typeof module!=='undefined')module.exports=Object.assign(fidelity,{receiver:fidelityReceiver})
