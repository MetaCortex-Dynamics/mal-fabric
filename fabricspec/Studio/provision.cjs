'use strict'
// The four cells, destinations, output storage and callbacks are supplied at
// setup. Live steps assign existing cells and output fields only. External
// observation may allocate evidence. No route reads that evidence.
function provisionMachine(program){
 const guarded=program.mode==='guarded'
 const p={at:'v',value:program.p},b={at:'donor',value:program.b}
 const f={at:'donor',value:program.f},r={at:'donor',value:program.r}
 const cells=Object.freeze({p,b,f,r})
 const target={b:'v',f:'x',r:'u'}
 const outputs={b:['done',null],f:['done',null],r:['done',null],reader:['read',null]}
 const results={b:null,f:null,r:null,reader:null},root={value:null,successor:null}
 const pair=[null,null],next=['next',pair]
 let reader=null,rRole='donor',fRole='donor'
 function act(key,role,note){
  if(key==='finish'){
   const cell=cells[role]
   if(cell.at!=='donor'||results[role])return
   outputs[role][1]=cell.value
   results[role]=outputs[role]
   note?.('finish',role)
   if(role==='r'){
    reader=cell
    if(guarded)return
    rRole='input'
   }
   if(role==='f')fRole='input'
   cell.at=target[role]
   note?.('transfer',role)
  }else if(key==='read'){
   if(!reader)return
   outputs.reader[1]=reader.value
   results.reader=outputs.reader
   reader=null
   note?.('read','r')
   if(guarded){
    rRole='input';r.at='u'
    note?.('transfer','r')
   }
  }else if(key==='insert'){
   if(p.at!=='v'||b.at!=='v')return
   b.value=p.value;p.at='x'
   note?.('insert','v')
  }else if(key==='form'){
   if(p.at!=='u'||r.at!=='u'||rRole!=='input')return
   r.value=p.value;r.at='y';rRole='outward'
   note?.('form','u')
  }else if(role==='x'){
   if(p.at!=='x'||f.at!=='x'||fRole!=='input')return
   f.value=p.value;f.at='v';fRole='outward';p.at='u'
   note?.('x','x')
  }else if(role==='v'){
   if(f.at!=='v'||b.at!=='v')return
   b.value=f.value;b.at='y';f.at='x'
   note?.('v','v')
  }else if(role==='y'){
   if(r.at!=='y'||b.at!=='y')return
   r.at='u';rRole='return';b.at='v'
   note?.('y','y')
  }else if(role==='u'){
   if(p.at!=='u'||r.at!=='u'||rRole!=='return')return
   pair[0]=p.value;pair[1]=r.value
   p.at='x';r.at='y'
   root.value=pair;root.successor=next
   note?.('u','u')
  }
 }
 return {cells,results,root,act}
}
function provision(program,{record,events,plain,need}){
 const keys=['p','b','f','r']
 need(plain(program)&&Object.keys(program).length===5&&['guarded','early'].includes(program.mode),'program','program')
 for(const k of keys)need(typeof program[k]==='string'&&/^[ -~]{1,32}$/.test(program[k]),'value','program.'+k)
 const {mode,p,b,f,r}=program,m=provisionMachine(program),{cells,results,root}=m
 const current={},original={},donors={},meetings=[],history=[]
 const holders=()=>Object.fromEntries(keys.map(k=>[k,cells[k].at]))
 let successorEvent=null,atSuccessor=null,readEvent=null,readOrigin=null,lostAt=null,focus=0
 for(const k of keys)original[k]=current[k]=record(k==='p'?'pending use':'donor duty',cells[k].at,{holding:k,value:cells[k].value})
 const inputs={insert:['p','b'],x:['p','f'],v:['f','b'],form:['p','r'],y:['b','r'],u:['p','r']}
 function note(kind,role){
  if(kind==='finish'){
   donors[role]=record(kind,'donor',{holding:role,result:results[role]},[original[role]],['productive duty'])
  }else if(kind==='read'){
   readOrigin=lostAt??original.r
   readEvent=record(kind,'reader',{holding:'r',result:results.reader},[donors.r,readOrigin],['reader enabled by','actual content'])
  }else if(kind==='transfer'){
   const guarded=role==='r'&&mode==='guarded'
   current[role]=record(kind,cells[role].at,{holding:role},guarded?[donors.r,readEvent]:[donors[role]],
    guarded?['productive service','last use']:['productive service'])
  }else{
   const roles=inputs[kind]
   const id=record(kind,role,{out:roles.map(k=>({holding:k,to:cells[k].at,value:cells[k].value}))},
    roles.map(k=>current[k]),roles.map(k=>k+' holding'))
   for(const k of roles)current[k]=id
   meetings.push(kind)
   if(kind==='form'&&readEvent===null)lostAt=id
   if(kind==='u'){
    successorEvent=record('successor','next',{work:root.successor},[id],['ordered result'])
    atSuccessor={holders:holders(),reader:results.reader,lostAt}
   }
  }
 }
 function act(key,x,at){
  const stale=key==='stale'
  if(stale){
   need(plain(x)&&Object.keys(x).length===1,'stale',at)
   key=Object.keys(x)[0];x=x[key]
  }
  need(key==='finish'&&['b','f','r'].includes(x)||key==='read'&&x==='r'||key==='insert'&&x==='v'||key==='form'&&x==='u'||key==='meet'&&['u','v','x','y'].includes(x),'action',at)
  const start=events.length
  if(!stale)m.act(key,x,note)
  if(events.length===start)record(stale?'stale':'ignored',x,{key})
  history.push(events.slice(start).map(e=>e.id))
  focus=events.length-1
 }
 function state(){
  const provision=lostAt!==null?'NO':successorEvent===null?'MAYBE':'IF_THEN'
  const BECAUSE=provision==='NO'?'Formation overwrote r while the original reader still needed it.':
    provision==='MAYBE'?'The original pending use has yet to consume both holdings.':'All three donors served, the reader received original r and u consumed p and returned r.'
  const holdings=keys.map(k=>({holding:k,at:cells[k].at,value:cells[k].value,initial:original[k],event:current[k]}))
  return {root,...root,results,holders:holders(),holdings,meetings,donors,readOrigin,readEvent,lostAt,successorEvent,atSuccessor,
   history,focus,provision,BECAUSE,completeness:'MAYBE',closure:'MAYBE'}
 }
 return {initial:{mode,p,b,f,r},act,state}
}
if(typeof module!=='undefined')module.exports=Object.assign(provision,{machine:provisionMachine})
