'use strict'
// No names, shared origin references, emission indices or event readout
// enter this receiver. One lane closure retains each production chain.
function bindingReceiver(mode){
 function lane(){
  let prior=null
  const waiting=[]
  function make(){
   const leg={prior,phase:'waiting'}
   prior=leg
   return {leg,deliver(){
    if(leg.phase!=='waiting')return {status:'repeat',pairs:[]}
    leg.phase='present'
    waiting.push(leg)
    return {status:'arrived',pairs:drain()}
   }}
  }
  function ready(){
   return waiting.find(v=>mode==='arrival'||!v.prior||v.prior.phase==='used')
  }
  function take(){
   const i=waiting.findIndex(v=>mode==='arrival'||!v.prior||v.prior.phase==='used')
   const [leg]=waiting.splice(i,1)
   leg.phase='used'
   return leg
  }
  return {make,ready,take,waiting}
 }
 const direct=lane(),left=lane()
 function drain(){
  const pairs=[]
  while(direct.ready()&&left.ready())pairs.push([direct.take(),left.take()])
  return pairs
 }
 return {direct,left}
}
function binding(program,{record,plain,need}){
 const names=['A','B','C'],lanes=['direct','left']
 need(plain(program)&&Object.keys(program).length===2&&['succession','arrival'].includes(program.mode),'mode','program')
 need(Array.isArray(program.left)&&program.left.length===3&&names.every(n=>program.left.includes(n)),'order','program.left')
 const mode=program.mode,order={direct:names,left:program.left}
 const receiver=bindingReceiver(mode)
 // The delivery harness holds separate controls for the anonymous legs.
 // Only the detached readout binds each leg to original source genealogy.
 const controls={direct:{},left:{}},details=new WeakMap(),origins={},receipts={}
 const root=record('source','source',{mode})
 for(const name of names){
  origins[name]=record('emit','source',{name,payload:'same'},[root],['source'])
  receipts[name]=record('receive','left',{name,payload:'same'},[origins[name]],['fresh emission'])
 }
 for(const side of lanes)for(const name of order[side]){
  const control=receiver[side].make(),{leg}=control
  controls[side][name]=control
  const parents=[side==='left'?receipts[name]:origins[name]],roles=[side==='left'?'left receipt':'direct emission']
  if(leg.prior){parents.push(details.get(leg.prior).production);roles.push('own predecessor')}
  const production=record('leg',side,{name,payload:'same'},parents,roles)
  details.set(leg,{name,origin:origins[name],production,arrival:null,consumption:null})
 }
 const pairs=[],grounds=[],history=[]
 let focus=root
 function consume(leg,side){
  const d=details.get(leg),parents=[d.arrival],roles=['actual arrival']
  if(mode==='succession'&&leg.prior){
   parents.push(details.get(leg.prior).consumption);roles.push('own previous use')
  }
  return d.consumption=record('consume',side,{name:d.name},parents,roles)
 }
 function act(side,name,at){
  const stale=side==='stale'
  if(stale){
   need(plain(name)&&Object.keys(name).length===1,'stale',at)
   side=Object.keys(name)[0];name=name[side]
  }
  need(lanes.includes(side)&&names.includes(name),'delivery',at)
  const formed=[]
  let delivery
  if(stale)delivery=record('stale','outside activation',{side,name})
  else{
   const control=controls[side][name],d=details.get(control.leg)
   const result=control.deliver()
   if(result.status==='repeat')delivery=record('repeat',side,{name},[d.arrival],['original arrival'])
   else delivery=d.arrival=record('arrival',side,{name},[d.production],['delivered leg'])
   for(const [direct,left] of result.pairs){
    const a=details.get(direct),b=details.get(left)
    const uses=[consume(direct,'direct'),consume(left,'left')]
    const labels=[a.name,b.name],origins=[a.origin,b.origin]
    const verdict=a.origin===b.origin?'IF_THEN':'NOT-SAME'
    const event=record('pair','receiver',{labels,verdict},uses,['direct contribution','left contribution'])
    pairs.push(labels);formed.push(event)
    grounds.push({event,arrivals:[a.arrival,b.arrival],uses,origins,verdict})
   }
  }
  history.push({delivery,formed})
  focus=formed.at(-1)??delivery
 }
 function state(){
  const pending={},missing={},blocked={}
  for(const side of lanes){
   const waiting=receiver[side].waiting
   pending[side]=waiting.map(x=>details.get(x).name)
   missing[side]=order[side].filter(k=>controls[side][k].leg.phase==='waiting')
   blocked[side]=mode==='arrival'?[]:waiting.filter(x=>x.prior&&x.prior.phase!=='used').map(x=>[details.get(x).name,details.get(x.prior).name])
  }
  const binding=grounds.some(g=>g.verdict==='NOT-SAME')?'NOT-SAME':pairs.length?'IF_THEN':'MAYBE'
  const completion=pairs.length===3?'IF_THEN':'MAYBE'
  const BECAUSE=binding==='MAYBE'?'No paired receipt has formed.':binding==='IF_THEN'?'Each formed pair traces to one shared emission.':'At least one pair traces to two distinct emissions.'
  return {binding,completion,BECAUSE,pairs,pending,missing,blocked,grounds,history,focus,closure:'MAYBE'}
 }
 return {initial:{mode,left:program.left},act,state}
}
if(typeof module!=='undefined')module.exports=Object.assign(binding,{receiver:bindingReceiver})
