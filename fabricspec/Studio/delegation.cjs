'use strict'
// Runtime contacts are live objects. Event IDs and ordinals belong to the
// separate journal below. They never decide service or combine occurrences.
function delegationMachine(){
 const left={},right={},initial={holder:left}
 const source=[{kind:'initial',use:initial}],holder=[{kind:'initial',use:initial}],links={joined:null,forward:null}
 let petition=null,sponsor=null
 function extend(key){
  if(key==='request'&&!petition&&!links.joined)return petition={holder:right}
  if(key==='sponsor'&&petition&&!sponsor){
   sponsor={petition,use:initial}
   holder.push({kind:'sponsor',use:sponsor})
   return sponsor
  }
  if(key==='join'&&petition&&sponsor&&sponsor.petition===petition&&sponsor.use===initial&&!links.joined){
   const use={holder:right,petition,sponsor}
   links.joined=use
   source.push({kind:'join',use})
   petition=sponsor=null
   return use
  }
  if(key==='forward'&&!links.forward){
   links.forward={holder:right,use:initial}
   holder.push({kind:'forward',use:links.forward})
   return links.forward
  }
 }
 function cut(target,route){
  const prior=target[route]
  target[route]=null
  return prior
 }
 function withdraw(route){
  const prior=cut(links,route)
  if(prior)(route==='joined'?source:holder).push({kind:'withdraw',use:prior})
  return prior
 }
 function send(target){
  const work={payload:'same'}
  const primary={work,use:initial},receipts=new Map()
  function receive(occurrence,contact,via){
   if(!receipts.has(occurrence))receipts.set(occurrence,[])
   receipts.get(occurrence).push({contact,via})
  }
  if(target.joined)receive(work,target.joined,'joined')
  if(target.forward&&target.forward.use===primary.use)receive(primary.work,target.forward,'forward')
  return {primary,received:receipts.get(work)||[]}
 }
 function emit(){
  const out=send(links)
  source.push({kind:'emit',work:out.primary.work})
  holder.push({kind:'receive',receipt:out.primary})
  return out
 }
 function probe(){
  const intact={...links},revised={...links}
  const removed=cut(revised,'joined')
  const test=target=>{
   const trial=send(target)
   return {left:trial.primary.work.payload,right:trial.received.length?trial.primary.work.payload:null,paths:trial.received.map(r=>r.via)}
  }
  return {baseline:test(intact),withoutJoined:test(revised),withdrawn:removed?'IF_THEN':'MAYBE'}
 }
 return {initial,source,holder,extend,withdraw,emit,probe,links,pending:()=>({petition,sponsor})}
}
function delegation(program,{record,plain,need}){
 need(plain(program)&&!Object.keys(program).length,'program','program')
 const m=delegationMachine(),ids=new WeakMap()
 const tag=(o,...args)=>{const n=record(...args);ids.set(o,n);return n}
 const src=record('source','source'),l=record('holder','left'),r=record('holder','right')
 const primary=tag(m.initial,'initial','source',{},[src,l],['source','original holder'])
 const left=[],right=[],paths=[],deliveries=[],history=[]
 let focus=primary
 function emit(){
  const {primary:item,received}=m.emit(),ordinal=left.length+1
  const origin=record('emit','source',{ordinal,payload:item.work.payload},[src],['live source'])
  const first=record('receive','left',{ordinal},[primary,origin],['original use','fresh work'])
  left.push(ordinal)
  const uses=[],via=[]
  for(const result of received){
   const joined=result.via==='joined'
   const id=record('route','right',{ordinal,via:result.via},[ids.get(result.contact),joined?origin:first],
    joined?['joint use','fresh work']:['forward contact','actual left receipt'])
   uses.push(id);via.push(result.via)
  }
  let last=null
  if(uses.length){
   right.push(ordinal)
   last=record('receive','right',{ordinal},uses,via.map(k=>k+' route'))
  }
  paths.push(via);deliveries.push({ordinal,origin,left:first,right:last,uses})
  return last??first
 }
 function apply(key,value){
  if(key==='emit')return emit()
  if(key==='withdraw'){
   const use=m.withdraw(value)
   if(!use)return record('inactive',value,{key})
   return record('withdraw',value==='joined'?'source':'left',{route:value},[ids.get(use)],['withdrawn contact'])
  }
  const o=m.extend(key)
  if(!o)return record('ignored',value,{key})
  if(key==='request')return tag(o,'request','right',{},[r],['prospective delegate'])
  if(key==='sponsor')return tag(o,'sponsor','left',{},[primary,ids.get(o.petition)],['original use','actual petition'])
  if(key==='join')return tag(o,'join','source',{},[ids.get(o.sponsor),ids.get(o.petition),src],['actual sponsor','actual petition','live source'])
  return tag(o,'forward','left',{},[primary,r],['original use','delegate'])
 }
 function act(key,value,at){
  const stale=key==='stale'
  if(stale){
   need(plain(value)&&Object.keys(value).length===1,'stale',at)
   key=Object.keys(value)[0];value=value[key]
  }
  const choices={request:['right'],sponsor:['left'],join:['source'],emit:['source'],forward:['left'],withdraw:['joined','forward']}
  need(Object.hasOwn(choices,key)&&choices[key].includes(value),'action',at)
  focus=stale?record('stale','outside activation',{key,value}):apply(key,value)
  history.push(focus)
 }
 function state(){
  const probe=m.probe(),remaining=probe.withoutJoined.paths.length
  const necessity=probe.withdrawn==='IF_THEN'?(remaining?'NOT-SAME':'IF_THEN'):(remaining?'NO':'MAYBE')
  const BECAUSE={
   IF_THEN:'Withdrawing the joined use removes the next right receipt and preserves left.',
   'NOT-SAME':'The forward route still supplies right after withdrawal of the joined use.',
   NO:'Left supplies right without a joined use.',
   MAYBE:'No current route supplies right.'
  }[necessity]
  const {petition,sponsor}=m.pending(),id=o=>ids.get(o)??null
  const pending={petition:id(petition),sponsor:id(sponsor)}
  const active={joined:id(m.links.joined),forward:id(m.links.forward)}
  return {necessity,BECAUSE,completeness:'MAYBE',probe,left,right,paths,deliveries,active,pending,
   source:m.source.map(e=>({kind:e.kind})),holder:m.holder.map(e=>({kind:e.kind})),history,focus,closure:'MAYBE'}
 }
 return {initial:{},act,state}
}
if(typeof module!=='undefined')module.exports=delegation
