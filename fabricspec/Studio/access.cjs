'use strict'
// The operational source retains each joint use for service. It receives
// no event numbers, clock offsets, alias notices or verifier readouts.
function accessMachine(){
 const source={steps:[]}
 const uses=()=>source.steps.filter(item=>item.kind==='meet')
 const holders={left:{},right:{}}
 function request(name){
  const h=holders[name]
  if(h.petition||h.contact)return
  const p={kind:'request',name}
  source.steps.push(p);h.petition=p
  return p
 }
 function serve(use){
  if(source.pulse)use.pulse=source.pulse
 }
 function meet(name){
  const h=holders[name]
  if(h.contact||!h.petition||!source.steps.includes(h.petition))return
  const use={kind:'meet',name,petition:h.petition}
  source.steps.push(use);h.contact=use
  serve(use)
  return use
 }
 function finish(){
  if(source.pulse)return
  source.pulse={kind:'finish',payload:'same'}
  source.steps.push(source.pulse)
  uses().forEach(serve)
  return source.pulse
 }
 function give(name,contact){
  const h=holders[name]
  if(h.contact||!contact)return
  h.contact=contact
  return contact
 }
 const read=name=>holders[name].contact?.pulse
 return {source,holders,request,meet,finish,read,uses,
  alias:name=>give(name,source),forward:(from,to)=>give(to,holders[from].contact)}
}
function access(program,{plain,need,record}){
 need(plain(program)&&Object.keys(program).length===0,'program','program')
 const machine=accessMachine(),{source,holders}=machine,names=['left','right']
 const origins={},petitions={},contacts={},services={},acquisitions=[],reads=[],history=[]
 const src=record('source','source')
 for(const name of names)origins[name]=record('holder',name)
 let finish=null,focus=src
 function service(use){
  if(!use.pulse)return
  const id=record('service',use.name,{payload:use.pulse.payload},[contacts[use.name],finish],['actual source use','source finish'])
  services[use.name]=id
 }
 function acquire(name,key,parents,roles){
  const use=holders[name].contact
  const witness=machine.uses().some(u=>u===use&&u.name===name)?'IF_THEN':'NO'
  const id=record(key,name,{witness},parents,roles)
  contacts[name]=id
  acquisitions.push({event:id,holder:name,via:key,witness})
  if(key==='meet')service(use)
  return id
 }
 function receive(key,value){
  if(key==='finish'){
   if(!machine.finish())return record('repeat','source',{key},[finish],['original finish'])
   finish=record('finish','source',{payload:source.pulse.payload},[src],['live source'])
   machine.uses().forEach(service)
   return finish
  }
  const [from,name]=key==='forward'?value:[null,value]
  const h=holders[name],origin=origins[name]
  if(key==='read'){
   const pulse=machine.read(name)
   const parents=[contacts[name]??origin],roles=[h.contact?'held contact':'waiting holder']
   if(pulse){
    const direct=h.contact===source
    parents.push(direct?finish:services[h.contact.name])
    roles.push(direct?'exposed source pulse':'served use')
   }
   const event=record('read',name,{heard:pulse?.payload??null},parents,roles)
   reads.push({event,holder:name,heard:pulse?.payload??null})
   return event
  }
  if(h.contact)return record('already held',name,{key,from},[contacts[name]],['first acquisition'])
  if(key==='request'){
   if(!machine.request(name))return record('repeat',name,{key},[petitions[name]],['original petition'])
   return petitions[name]=record('request',name,{},[origin],['requesting holder'])
  }
  if(key==='meet'){
   if(!machine.meet(name))return record('no petition',name,{},[origin],['prospective holder'])
   return acquire(name,key,[petitions[name],src],['actual petition','live source'])
  }
  if(key==='alias'){
   machine.alias(name)
   return acquire(name,key,[origin,src],['recipient','aliased source'])
  }
  if(!machine.forward(from,name))return record('no contact',name,{from},[origins[from],origin],['prospective sender','recipient'])
  return acquire(name,key,[contacts[from],origin],['delegated live contact','recipient'])
 }
 const summary=()=>acquisitions.some(a=>a.witness==='NO')?'NO':acquisitions.length?'IF_THEN':'MAYBE'
 function act(key,value,at){
  const stale=key==='stale'
  if(stale){
   need(plain(value)&&Object.keys(value).length===1,'stale',at)
   key=Object.keys(value)[0];value=value[key]
  }
  if(key==='finish')need(value==='source','finish',at)
  else if(key==='forward')need(Array.isArray(value)&&value.length===2&&value.every(k=>names.includes(k))&&value[0]!==value[1],'forward',at)
  else need(['request','meet','alias','read'].includes(key)&&names.includes(value),'action',at)
  focus=stale?record('stale','outside activation',{key,value}):receive(key,value)
  history.push({event:focus,witness:summary()})
 }
 function state(){
  const witness=summary()
  const BECAUSE=witness==='NO'?'An acquired contact has no matching use retained for this holder.':
   witness==='IF_THEN'?'Each acquisition so far matches an actual source use for that holder.':'No live contact has been acquired.'
  return {witness,BECAUSE,completeness:'MAYBE',source:source.steps.map(s=>s.name?{kind:s.kind,holder:s.name}:{kind:s.kind}),
   access:names.filter(k=>holders[k].contact),heard:names.filter(k=>reads.some(r=>r.holder===k&&r.heard!==null)),
   pending:names.filter(k=>holders[k].petition&&!holders[k].contact),
   acquisitions,reads,history,finish,services,focus,closure:'MAYBE'}
 }
 return {initial:{},act,state}
}
if(typeof module!=='undefined')module.exports=access
