'use strict'
// A local offer carries three return contacts for one pending root use.
// Contact ownership moves with actual work. No root rewrite on insertion.
function interpositionMachine(mode,value){
 let root={value:null,successor:null},log
 const ready={},slots={}
 const pending={value}
 function issue(result){
  root={value:result.value,successor:['next',result.value]}
  log?.push({kind:'result',at:'u',ref:result,inputs:[pending,...result.operands],roles:['pending use',...result.operands.map(p=>p.side+' contribution')]})
  log?.push({kind:'successor',at:'next',ref:root,inputs:[result],roles:['root result']})
 }
 function single(p){issue({value:p.value,operands:[p]})}
 function both(x,y){issue({value:[x.value,y.value],operands:[x,y]})}
 let fromX=x=>{fromY=y=>both(x,y)}
 let fromY=y=>{fromX=x=>both(x,y)}
 if(mode==='first'){
  const first=p=>{fromX=fromY=()=>{};single(p)}
  fromX=fromY=first
 }
 const offer={value,contacts:{v:single,x:p=>fromX(p),y:p=>fromY(p)}}
 function schedule(side,work,receive){
  const packet={side,value:work.value,receive}
  ready[side]=packet
  log?.push({kind:'queued',at:side,ref:packet,inputs:[work],roles:['local service']})
 }
 function consume(kind,at,source,role){
  const item={value:source.value}
  log?.push({kind,at,ref:item,inputs:[source],roles:[role]})
  return item
 }
 slots.v={
  use(){
   const service=consume('direct','v',offer,'offered work')
   schedule('v',service,offer.contacts.v)
  },
  insert(){
   // Transfer this offer, preserving its actual return relationships.
   const transfer={work:offer,value:offer.value}
   log?.push({kind:'insert',at:'v',ref:transfer,inputs:[offer],roles:['offered work']})
   slots.x={take(){
    const work=transfer.work
    const result=consume('take','x',transfer,'work from v')
    schedule('x',result,work.contacts.x)
    const supply={value:result.value,receive:work.contacts.y}
    log?.push({kind:'supply',at:'x',ref:supply,inputs:[result],roles:['x result']})
    slots.v={use(){
     const onward=consume('use','v',supply,'supply from x')
     slots.y={take(){
      const service=consume('take','y',onward,'consumed at v')
      schedule('y',service,supply.receive)
     }}
    }}
   }}
  }
 }
 function act(key,side,entries){
  log=entries
  if(key==='return'){
   const p=ready[side]
   if(p){
    delete ready[side]
    log?.push({kind:'delivery',at:'u',ref:p,inputs:[p],roles:[side+' return']})
    p.receive(p)
   }
  }else{
   const effect=slots[side]?.[key]
   if(effect){delete slots[side];effect()}
  }
  log=null
 }
 // Readout only. Neither service selection nor firing sees this projection.
 function projection(){
  const stage=slots.v?.insert?'offered':slots.x?'x':slots.v?'v':slots.y?'y':'served'
  return {stage,ready:['x','y','v'].filter(s=>ready[s]),root}
 }
 return {pending,offer,act,projection}
}
function interposition(program,{record,plain,need}){
 need(plain(program)&&Object.keys(program).length===2&&['joint','first'].includes(program.mode),'program','program')
 const {mode,value}=program
 need(typeof value==='string'&&/^[ -~]{1,32}$/.test(value),'value','program.value')
 const m=interpositionMachine(mode,value),ids=new WeakMap()
 const rootUse=record('pending','u',{value,mode})
 ids.set(m.pending,rootUse)
 const offerEvent=record('offer','v',{value},[rootUse],['pending use'])
 ids.set(m.offer,offerEvent)
 const contributions={},received=[],history=[],late=[],lateEvents=[]
 let focus=offerEvent,route='offered',atSuccessor=null,successorEvent=null,resultEvent=null,operands=null
 function note({kind,at,ref,inputs,roles}){
  const detail=kind==='successor'?{work:ref.successor}:ref.side?{side:ref.side,value:ref.value}:{value:ref.value}
  const id=record(kind,at,detail,inputs.map(x=>ids.get(x)),roles)
  ids.set(ref,id)
  if(kind==='insert')route='inserted'
  if(kind==='direct')route='direct'
  if(kind==='queued')contributions[ref.side]={queued:id,delivery:null}
  if(kind==='delivery'){
   contributions[ref.side].delivery=id
   received.push(ref.side)
   if(successorEvent!==null){late.push(ref.side);lateEvents.push(id)}
  }
  if(kind==='result'){
   resultEvent=id
   operands=ref.operands.map(p=>({side:p.side,event:ids.get(p)}))
  }
  if(kind==='successor'){
   const {stage,ready}=m.projection()
   atSuccessor={stage,ready,received:[...received]}
   successorEvent=id
  }
  return id
 }
 function act(key,x,at){
  const stale=key==='stale'
  if(stale){
   need(plain(x)&&Object.keys(x).length===1,'stale',at)
   key=Object.keys(x)[0];x=x[key]
  }
  need((key==='use'||key==='insert')&&x==='v'||key==='take'&&['x','y'].includes(x)||key==='return'&&['v','x','y'].includes(x),'action',at)
  const entries=[]
  if(!stale)m.act(key,x,entries)
  const trail=entries.map(note)
  if(!trail.length)trail.push(record(stale?'stale':'ignored',x,{key}))
  history.push(trail)
  focus=trail.at(-1)
 }
 function state(){
  const {stage,ready,root}=m.projection()
  const dependence=!operands?'MAYBE':route==='direct'||operands.length===2?'IF_THEN':'NOT-SAME'
  const resolution=!atSuccessor?'MAYBE':atSuccessor.stage==='served'&&atSuccessor.ready.length===0?'IF_THEN':'NOT-SAME'
  const BECAUSE=!operands?'The pending use at u still needs input.':route==='direct'?'v served the original offer directly.':
   dependence==='IF_THEN'?'Both actual contributions supplied the pending use in x, y order.':'One contribution advanced the pending use before the other arrived.'
  return {route,stage,ready,received,root,...root,atSuccessor,late,lateEvents,contributions,operands,
    rootUse,offerEvent,resultEvent,successorEvent,history,focus,dependence,resolution,BECAUSE,completeness:'MAYBE',closure:'MAYBE'}
 }
 return {initial:{mode,value},act,state}
}
if(typeof module!=='undefined')module.exports=Object.assign(interposition,{machine:interpositionMachine})
