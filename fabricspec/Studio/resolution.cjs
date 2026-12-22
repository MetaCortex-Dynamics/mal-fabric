'use strict'
// Each input is a one-use continuation. In joint mode one argument
// supplies the continuation for the other. No coordinator, path, counter
// or completion test participates. An optional trail records actual uses.
function resolutionMachine(mode){
 function once(receive){
  let accept=receive
  return (packet,trail)=>{
   const send=accept
   accept=()=>{}
   send(packet,trail)
  }
 }
 let current={value:null,successor:null}
 const root=once((packet,trail)=>{
  current={value:packet.value,successor:['next',packet.value]}
  trail?.push({kind:'successor',packet})
 })
 function split(up){
  function send(parts,trail,role){
   const packet={value:role?parts[0].value:[parts[0].value,parts[1].value]}
   trail?.push({kind:role?'bypass':'join',parts,role,up,packet})
   up(packet,trail)
  }
  if(mode==='bypass'){
   const first=once(({packet,role},trail)=>send([packet],trail,role))
   return ['left','right'].map(role=>once((packet,t)=>first({packet,role},t)))
  }
  let acceptLeft=l=>{acceptRight=(r,t)=>send([l,r],t)}
  let acceptRight=r=>{acceptLeft=(l,t)=>send([l,r],t)}
  return [once((p,t)=>acceptLeft(p,t)),once((p,t)=>acceptRight(p,t))]
 }
 return {root,split,copy:use=>once((p,t)=>use(p,t)),projection:()=>current}
}
function resolution(program,{record,need,plain}){
 need(plain(program)&&Object.keys(program).length===1&&['joint','bypass'].includes(program.mode),'program','program')
 const {mode}=program,machine=resolutionMachine(mode)
 // Paths route test actions only. This observer sees outstanding services
 // after each operation and cannot send a successor or supply an operand.
 const issued=new Map([['r',machine.root]]),hidden=new Map()
 const ids=new WeakMap(),splits=new WeakMap(),history=[],late=[],lateEvents=[]
 const initial=record('request','r',{mode})
 ids.set(machine.root,initial)
 let focus=initial,successorEvent=null,atSuccessor=null
 const snapshot=()=>({pending:[...issued.keys()].sort(),copies:[...hidden.keys()].sort()})
 function refine(path,port){
  const [left,right]=machine.split(port)
  const event=record('split',path,{},[ids.get(port)],['active request'])
  splits.set(port,{path,event})
  issued.delete(path)
  for(const [side,k,use] of [['left','L',left],['right','R',right]]){
   const next=path+k
   issued.set(next,use)
   ids.set(use,record('request',next,{side},[event],[side+' service']))
  }
  return event
 }
 function supply(path,value,extra){
  const pool=extra?hidden:issued,port=pool.get(path)
  const after=machine.projection().successor!==null
  if(!port||extra&&!after)return record('ignored',path,{key:extra?'late':'deliver'})
  pool.delete(path)
  const packet={value},trail=[]
  port(packet,trail)
  const delivery=record(extra?'copy delivery':'delivery',path,{value,after:after?1:0},[ids.get(port)],[extra?'unregistered use':'leaf service'])
  if(after){late.push(path);lateEvents.push({path,event:delivery,via:extra?'copy':'original'})}
  ids.set(packet,delivery)
  let event=delivery
  for(const item of trail){
   if(item.kind==='successor'){
    const result=record('root result','r',{value:item.packet.value},[ids.get(item.packet)],['actual root data'])
    successorEvent=event=record('successor','next',{work:machine.projection().successor},[result],['input data'])
    atSuccessor=snapshot()
   }else{
    const parent=splits.get(item.up)
    event=record(item.kind,parent.path,{value:item.packet.value},
      [parent.event,...item.parts.map(p=>ids.get(p))],
      ['refinement',...(item.role?[item.role+' data']:['left data','right data'])])
    ids.set(item.packet,event)
   }
  }
  return event
 }
 function act(key,value,at){
  const stale=key==='stale'
  if(stale){
   need(plain(value)&&Object.keys(value).length===1,'stale',at)
   key=Object.keys(value)[0];value=value[key]
  }
  const data=key==='deliver'||key==='late'
  need(data||key==='copy'||key==='split','action',at)
  if(data)need(Array.isArray(value)&&value.length===2&&typeof value[1]==='string'&&/^[ -~]{1,32}$/.test(value[1]),'value',at)
  const path=data?value[0]:value
  need(typeof path==='string'&&/^r[LR]{0,8}$/.test(path),'path',at)
  const port=issued.get(path)
  if(stale)focus=record('stale','outside activation',{key,value})
  else if(data)focus=supply(path,value[1],key==='late')
  else if(!port||key==='copy'&&(hidden.has(path)||machine.projection().successor!==null))focus=record('ignored',path,{key})
  else if(key==='split'){
   need(path.length<9,'depth-limit',at)
   focus=refine(path,port)
  }else{
   const alias=machine.copy(port)
   hidden.set(path,alias)
   focus=record('copy',path,{},[ids.get(port)],['retained old request'])
   ids.set(alias,focus)
  }
  history.push(focus)
 }
 function state(){
  const root=machine.projection()
  const resolution=!atSuccessor?'MAYBE':atSuccessor.pending.length||atSuccessor.copies.length?'NOT-SAME':'IF_THEN'
  const BECAUSE=resolution==='MAYBE'?'The next work has no root result yet.':
   resolution==='NOT-SAME'?'An earlier service could still deliver when the next work began.':
   'The next work consumed the root result with no earlier service left in this simulation.'
  return {root,...root,...snapshot(),late,lateEvents,atSuccessor,successorEvent,resolution,BECAUSE,
   completeness:'MAYBE',history,focus,closure:'MAYBE'}
 }
 return {initial:{mode},act,state}
}
if(typeof module!=='undefined')module.exports=Object.assign(resolution,{machine:resolutionMachine})
