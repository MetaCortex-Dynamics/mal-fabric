'use strict'
// A shared receiver has two distinct request contacts. An explicit action
// names the contact and the actual inlets to use, even for equal payloads.
function allocationMachine(program){
 const {mode,value}=program
 const duty=()=>({value,output:['done',null],ready:null})
 const request=()=>({value,B:null,F:null,R:null,slots:[null,null,null]})
 const donors={a:duty(),b:duty(),c:duty()},requests={left:request(),right:request()}
 const results={a:null,b:null,c:null},root={value:null,successor:null},next=['next',null]
 function serve(q,note){
  q.slots[0]=q.B.value;q.slots[1]=q.F.value;q.slots[2]=q.R.value
  root.value=q.slots;next[1]=q.slots;root.successor=next
  note?.('serve',q)
 }
 function act(key,x,note){
  if(key==='finish'){
   const d=donors[x]
   if(d.output[1]!==null)return
   d.output[1]=d.value;results[x]=d.output;d.ready=d
   note?.('finish',d)
  }else if(key==='take'&&mode==='partial'){
   const q=requests[x[0]],item=donors[x[1]].ready
   if(!item)return
   const slot=!q.B?'B':!q.F?'F':'R'
   item.ready=null;q[slot]=item
   note?.('take',q,slot)
   if(slot==='R')serve(q,note)
  }else if(key==='join'&&mode==='joint'){
   const q=requests[x[0]]
   const B=donors[x[1]].ready,F=donors[x[2]].ready,R=donors[x[3]].ready
   if(!B||!F||!R)return
   B.ready=F.ready=R.ready=null
   q.B=B;q.F=F;q.R=R
   note?.('join',q)
   serve(q,note)
  }
 }
 return {act,donors,requests,results,root}
}
function allocation(program,{record,events,plain,need}){
 need(plain(program)&&Object.keys(program).length===2&&['partial','joint'].includes(program.mode),'program','program')
 const {mode,value}=program
 need(typeof value==='string'&&/^[ -~]{1,32}$/.test(value),'value','program.value')
 const m=allocationMachine(program),{donors,requests,root,results}=m
 const names=['a','b','c'],sides=['left','right'],roles=['B','F','R']
 const label=new Map(),birth=new Map(),issued=new Map(),last=new Map(),history=[]
 for(const s of sides){
  const q=requests[s]
  label.set(q,s);birth.set(q,record('request',s,{value}));last.set(q,birth.get(q))
 }
 for(const k of names){
  const d=donors[k]
  label.set(d,k);birth.set(d,record('duty',k,{value}))
 }
 let winner=null,serviceEvent=null,successorEvent=null,splitAt=null,focus=0
 const occupants=q=>roles.filter(t=>q[t]).map(t=>label.get(q[t]))
 const heldNow=()=>({left:occupants(requests.left),right:occupants(requests.right)})
 function note(kind,obj,slot){
  const position=label.get(obj)
  if(kind==='finish'){
   issued.set(obj,record('finish',position,{result:obj.output},[birth.get(obj)],['productive duty']))
  }else if(kind==='take'){
   const item=obj[slot]
   const id=record('take',position,{slot,donor:label.get(item)},[last.get(obj),issued.get(item)],['pending request',slot+' holding'])
   last.set(obj,id)
   if(splitAt===null&&requests.left.B&&requests.right.B)splitAt=id
  }else if(kind==='join'){
   const id=record('join',position,{donors:occupants(obj)},[birth.get(obj),issued.get(obj.B),issued.get(obj.F),issued.get(obj.R)],
    ['request','B holding','F holding','R holding'])
   last.set(obj,id)
  }else{
   winner=position
   serviceEvent=record('service',winner,{value:root.value},[last.get(obj)],['all three roles'])
   successorEvent=record('successor','next',{work:root.successor},[serviceEvent],['ordered result'])
  }
 }
 function act(key,x,at){
  const stale=key==='stale'
  if(stale){
   need(plain(x)&&Object.keys(x).length===1,'stale',at)
   key=Object.keys(x)[0];x=x[key]
  }
  if(key==='finish')need(names.includes(x),'action',at)
  else{
   need((key==='take'||key==='join')&&Array.isArray(x)&&x.length===(key==='take'?2:4)&&sides.includes(x[0]),'action',at)
   const ds=Array.from(x.slice(1))
   need(ds.every(k=>names.includes(k))&&new Set(ds).size===ds.length,'action',at)
  }
  const first=events.length
  if(!stale)m.act(key,x,note)
  if(events.length===first)record(stale?'stale':'ignored',key==='finish'?x:x[0],{key,x})
  history.push(events.slice(first).map(e=>e.id));focus=events.length-1
 }
 function state(){
  const ready=names.filter(k=>donors[k].ready),held=heldNow(),pending=sides.filter(s=>s!==winner)
  const possible=winner?[]:sides.filter(s=>held[s==='left'?'right':'left'].length===0)
  const allocation=winner?'IF_THEN':splitAt!==null?'NOT-SAME':'MAYBE'
  const BECAUSE=winner?'One request consumed all three actual holdings. The other request remains pending.':
    splitAt!==null?'Each request holds part of the only supply. Neither can complete under permanent assignment.':
    'No request has received all three roles.'
  const unfinished=names.filter(k=>!results[k])
  const alternatives=[]
  for(const s of pending){
   if(mode==='partial')for(const d of ready)alternatives.push({take:[s,d]})
   if(mode==='joint'&&ready.length===3)for(const B of ready)for(const F of ready)for(const R of ready){
    if(B!==F&&B!==R&&F!==R)alternatives.push({join:[s,B,F,R]})
   }
  }
  return {results,ready,held,pending,possible,winner,root,...root,unfinished,alternatives,
   requestEvents:{left:last.get(requests.left),right:last.get(requests.right)},splitAt,serviceEvent,successorEvent,
   history,focus,allocation,BECAUSE,priority:'MAYBE',completeness:'MAYBE',closure:'MAYBE'}
 }
 return {initial:{mode,value},act,state}
}
if(typeof module!=='undefined')module.exports=Object.assign(allocation,{machine:allocationMachine})
