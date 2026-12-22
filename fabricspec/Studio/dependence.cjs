'use strict'
// Two independent local joins. First operand installs the continuation
// for the opposite arm. No receiver consults a queue length or path index.
function dependenceMachine(mode){
 const sides=['left','right'],fifo={left:[],right:[]}
 let root={value:null,successor:null},terminal=null,log=null
 function meet(receive){
  let left=a=>{right=b=>receive(a,b)}
  let right=b=>{left=a=>receive(a,b)}
  return {left:p=>left(p),right:p=>right(p)}
 }
 function send(target,value,kind,via){
  const packet={target,value}
  fifo[target.side].push(packet)
  log?.push({kind,packet,via})
 }
 const start=meet((l,r)=>{
  const value=[l.value,r.value]
  root={value,successor:['next',value]}
  log?.push({kind:'successor',l,r})
 })
 const end=meet((l,r)=>{
  terminal=[l.value,r.value]
  log?.push({kind:'terminal',l,r,terminal})
  send(l.request,l.value,'terminal return',terminal)
  send(r.request,r.value,'terminal return',terminal)
 })
 const open={left:{side:'left',receive:start.left},right:{side:'right',receive:start.right}}
 function act(key,side,value,record){
  log=record
  const old=open[side]
  if(key==='return'){
   const packet=fifo[side].shift()
   if(packet){
    log?.push({kind:'delivered',packet})
    packet.target.receive(packet)
   }
  }else if(old&&key==='extend'){
   const child={side,receive:mode==='retained'?p=>send(old,p.value,'relay',p):()=>{}}
   open[side]=child
   log?.push({kind:'extend',old,child})
   if(mode==='immediate')send(old,'early','early return',child)
  }else if(old&&key==='arrive'){
   open[side]=null
   const incoming={value,request:old}
   log?.push({kind:'arrive',incoming})
   end[side](incoming)
  }
  log=null
 }
 function projection(){
  return {terminal,ready:{left:fifo.left.length,right:fifo.right.length},outbound:sides.filter(s=>open[s])}
 }
 return {act,open,fifo,projection,root:()=>root}
}
function dependence(program,{record,plain,need}){
 need(plain(program)&&Object.keys(program).length===1&&['retained','immediate'].includes(program.mode),'program','program')
 const {mode}=program,m=dependenceMachine(mode),sides=['left','right']
 const requestIds=new WeakMap(),issued=new WeakMap(),delivered=new WeakMap(),seen=new WeakMap(),through=new WeakMap()
 const initial=record('request','root',{mode})
 for(const side of sides)requestIds.set(m.open[side],record('outbound',side,{},[initial],[side+' arm']))
 const history=[],late=[],lateEvents=[],depth={left:0,right:0}
 let focus=initial,successorEvent=null,atSuccessor=null,terminalEvent=null,operands=null
 function note(item){
  const {kind,packet:p,via}=item
  if(kind==='extend'){
   const {old,child}=item
   depth[child.side]++
   const event=record(kind,child.side,{mode},[requestIds.get(old)],['incoming request'])
   requestIds.set(child,event)
   return event
  }
  if(kind==='arrive'){
   const {incoming:x}=item
   const event=record(kind,x.request.side,{value:x.value},[requestIds.get(x.request)],['outward service'])
   seen.set(x,event)
   return event
  }
  if(kind==='terminal'){
   terminalEvent=record(kind,'terminal',{data:item.terminal},[seen.get(item.l),seen.get(item.r)],['left input','right input'])
   return terminalEvent
  }
  if(kind==='delivered'){
   const event=record(kind,p.target.side,{value:p.value},[issued.get(p)],['actual queued return'])
   delivered.set(p,event)
   if(successorEvent!==null){late.push(p.target.side);lateEvents.push(event)}
   return event
  }
  if(kind==='successor'){
   const pair=[item.l,item.r]
   const result=record('result','root',{value:m.root().value},pair.map(p=>delivered.get(p)),['left return','right return'])
   successorEvent=record(kind,'next',{work:m.root().successor},[result],['actual result'])
   operands=pair.map(p=>({side:p.target.side,event:delivered.get(p),terminal:through.get(p)}))
   atSuccessor=m.projection()
   return successorEvent
  }
  const path=kind==='terminal return'?terminalEvent:kind==='relay'?delivered.get(via):requestIds.get(via)
  const role=kind==='terminal return'?'joint terminal':kind==='relay'?'downstream result':'forwarding act'
  const event=record(kind,p.target.side,{value:p.value},[requestIds.get(p.target),path],['upstream contact',role])
  issued.set(p,event)
  through.set(p,kind==='terminal return'?terminalEvent:kind==='relay'?through.get(via):null)
  return event
 }
 function act(key,x,at){
  const stale=key==='stale'
  if(stale){
   need(plain(x)&&Object.keys(x).length===1,'stale',at)
   key=Object.keys(x)[0];x=x[key]
  }
  const arrival=key==='arrive'
  need(arrival||key==='return'||key==='extend','action',at)
  if(arrival)need(Array.isArray(x)&&x.length===2&&typeof x[1]==='string'&&/^[ -~]{1,32}$/.test(x[1]),'value',at)
  const side=arrival?x[0]:x
  need(sides.includes(side),'side',at)
  const entries=[]
  if(!stale)m.act(key,side,arrival?x[1]:undefined,entries)
  const ids=entries.map(note)
  if(!ids.length)ids.push(record(stale?'stale':'ignored',side,{key,x}))
  focus=ids.at(-1)
  history.push(ids)
 }
 function state(){
  const root=m.root(),queues={}
  for(const s of sides)queues[s]=m.fifo[s].map(p=>issued.get(p))
  const dependence=!operands?'MAYBE':operands.every(o=>o.terminal!==null)?'IF_THEN':'NOT-SAME'
  const resolution=!atSuccessor?'MAYBE':atSuccessor.terminal&&atSuccessor.ready.left+atSuccessor.ready.right===0?'IF_THEN':'NOT-SAME'
  const BECAUSE=!operands?'The root has yet to receive both operands.':
    dependence==='IF_THEN'?'Both actual root operands descend from the joint terminal.':'At least one root operand came from forwarding before its downstream result.'
  const settlement=!atSuccessor?'No successor yet.':!atSuccessor.terminal?'The successor preceded terminal participation.':
    resolution==='NOT-SAME'?'Earlier returns remained in transit at succession.':'The terminal had served and both return queues were empty at succession.'
  return {root,...root,...m.projection(),queues,depth,late,lateEvents,history,operands,successorEvent,terminalEvent,
    atSuccessor,dependence,resolution,BECAUSE,settlement,completeness:'MAYBE',focus,closure:'MAYBE'}
 }
 return {initial:{mode},act,state}
}
if(typeof module!=='undefined')module.exports=Object.assign(dependence,{machine:dependenceMachine})
