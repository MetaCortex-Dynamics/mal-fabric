'use strict'
function createServiceUI(){
 let current,proof,busy=0,revision=0
 const holder=()=>current.holders.find(x=>String(x.id)===$('sHolder').value)
 const label=id=>id==null?'waiting':'#'+id
 const option=(value,name)=>'<option value="'+value+'">'+name+'</option>'
 const visit=(id,title)=>'<button '+(id==null?'disabled':'data-credit="'+id+'"')+'>'+title+' · '+label(id)+'</button>'
 const note=s=>{if(view==='service')msg(s+' · '+current.config.transport+' · '+current.checkpoint.actions.length+' / 256 actions')}
 const request=()=>cmd('serviceResume',{checkpoint:current.checkpoint,actions:[]})
 async function inspect(id){
  const ticket=++revision
  const report=await ask(cmd('serviceTrace',{checkpoint:current.checkpoint,id}))
  if(ticket!==revision)return
  proof=report
  const e=current.events[id]
  $('sEvent').value=String(id)
  text('sSelected','#'+id+' · '+e.kind+' · '+e.where)
  $('sParents').innerHTML=e.parents.map((n,k)=>visit(n,e.roles[k])).join('')
  $('sAncestry').innerHTML=report.events.map(n=>visit(n.id,n.kind)).join('')
  text('sProof',pretty(report.witnesses.find(w=>w.WHAT===id)))
 }
 function selection(){
  const row=holder(),attempt=row?.attempts.find(x=>String(x.id)===$('sAttempt').value)
  const closed=current.config.transport==='closed',ack=current.packets.some(p=>p.holder===row?.id&&p.delivered!=null)
  $('sEmit').disabled=row?.earned==null||closed&&row.emissions.length>0
  $('sRetire').disabled=!ack||row?.retired!=null
  text('sEmit',row?.emissions.length?'Repeat discharge':'Discharge')
  for(const k of ['sX','sY'])$(k).disabled=!attempt
  text('sContact',attempt?'Attempt '+attempt.id+' · X × '+attempt.X.length+' · Y × '+attempt.Y.length+' · Join '+label(attempt.join):'Issue a holder to begin.')
  $('sSummary').setAttribute('data-earned',row?.earned!=null?'1':'0')
  text('sSummary',row?'Holder '+row.id+' · earned '+label(row.earned)+'\nRetirement '+label(row.retired)+'\nDrainage · '+row.drainage:'No holder yet')
  $('sAttempts').innerHTML=row?row.attempts.map(a=>'<div class="row">'+visit(a.event,'Attempt '+a.id)+visit(a.X[0],'X')+visit(a.Y[0],'Y')+visit(a.join,'Join')+'</div>').join(''):''
  $('sControls').innerHTML=row?visit(row.merged,'Merged')+visit(row.pooled,'Pooled'):''
  $('sEffects').innerHTML=row?visit(row.earned,'Earned')+visit(row.retired,'Retired')+row.emissions.map(n=>visit(n,'Call')).join(''):''
 }
 function attempts(index=0){
  const list=holder()?.attempts||[]
  $('sAttempt').innerHTML=list.map(a=>option(a.id,'Try '+a.id)).join('')
  $('sAttempt').value=String(list[index]?.id??list[0]?.id??'')
  selection()
 }
 async function apply(args,title,reset=0){
  if(busy)return
  busy=1
  try{
   const ticket=$('sHolder').value,attempt=Number($('sAttempt').value)
   const result=await ask(cmd('service',args))
   current=result
   const {holders,events,config,recipient,packets,checkpoint}=result
   if(reset)$('sTransport').value=config.transport
   text('sProfile',config.transport)
   text('sReceipt',checkpoint.receipt)
   text('sTotal',events.length+' events')
   text('sRecipient','Presence · '+(recipient.presence.map(n=>'H'+n).join(', ')||'none')+'\nLast call · '+(recipient.last==null?'none':'H'+recipient.last)+'\nCalls · '+recipient.calls)
   const waiting=packets.filter(p=>p.delivered==null)
   text('sWaiting',waiting.length+' in transit')
   $('sPacket').innerHTML=waiting.map(p=>option(p.id,'Unit '+p.id+' · H'+p.holder+(p.copy?' · twin':' · original'))).join('')||option('','No units in transit')
   $('sPacket').value=String(waiting[0]?.id??'')
   $('sDeliver').disabled=!waiting.length
   $('sHolder').innerHTML=holders.map(h=>option(h.id,'H'+h.id)).join('')
   $('sHolder').value=reset||!ticket?String(holders.at(-1)?.id??''):ticket
   attempts(reset?0:attempt)
   $('sEvent').innerHTML=events.slice().reverse().map(e=>option(e.id,'#'+e.id+' · '+e.kind+' · '+e.where)).join('')
   const row=holder()
   const last=events.at(-1)
   const focus=[row?.earned,row?.merged].find(n=>n!=null&&events[n].action===last.action)
   await inspect(focus??last.id)
   note(title)
  }finally{busy=0}
 }
 const start=(transport='persistent',n=2)=>apply({config:{transport},actions:[{issue:n}]},'New service run',1)
 function open(){if(!current)return start();note('Service workspace')}
 async function restore(checkpoint){
  await apply({checkpoint,actions:[]},'Checkpoint replayed',1)
  if(view!=='service')await tab('service')
 }
 const act=(action,title,reset=0)=>apply({checkpoint:current.checkpoint,actions:[action]},title,reset)
 bind('sDemo',()=>apply({config:{transport:'copy'},actions:[
  {issue:1},{serve:[0,0,'X']},{serve:[0,0,'Y']},{scan:1},{emit:0},{deliver:0},{retire:0},
  {issue:2},{serve:[1,0,'X']},{serve:[1,1,'Y']},{deliver:1},{scan:1}
 ]},'Split attempts · serve Y on try 0 and scan to earn local service',1))
 bind('sStart',()=>start($('sTransport').value,Number($('sCount').value)))
 bind('sIssue',()=>act({issue:Number($('sCount').value)},'Issued a new holder',1))
 bind('sHolder',()=>attempts(),'onchange')
 bind('sAttempt',selection,'onchange')
 for(const op of ['X','Y'])bind('s'+op,()=>act({serve:[holder().id,Number($('sAttempt').value),op]},op+' received · scan to join'))
 bind('sScan',()=>act({scan:1},'Scanned live attempts'))
 bind('sEmit',()=>act({emit:holder().id},'Discharged · a delivery is waiting'))
 bind('sDeliver',()=>act({deliver:Number($('sPacket').value)},'Unit delivered · shared wake active'))
 bind('sRetire',()=>act({retire:holder().id},'Local retirement recorded · evidence retained'))
 bind('sEvent',()=>inspect(Number($('sEvent').value)),'onchange')
 for(const key of ['sParents','sAttempts','sEffects','sControls','sAncestry'])bind(key,e=>{
  const id=e.target.closest('[data-credit]')?.dataset.credit
  if(id!=null&&!busy)return inspect(Number(id))
 })
 async function verify(item){
  const selected=current
  const result=await ask(cmd('serviceVerify',{checkpoint:current.checkpoint,proof:item}))
  if(current===selected)note(result.verdict+' · verified service trace #'+result.traceId)
 }
 bind('sVerify',()=>verify(proof))
 bind('sTraceSave',()=>save(proof,'service-trace-'+proof.id))
 bind('sSave',()=>save(current.checkpoint,'service-'+current.checkpoint.receipt.slice(0,12)))
 bind('sRequest',()=>save(request(),'service-request'))
 bind('sInspect',()=>{prepare(request());return tab('agent')})
 for(const [button,key] of [['sLoad','sFile'],['sTraceOpen','sTraceFile']]){
  bind(button,()=>$(key).click())
  bind(key,async()=>{
   const f=$(key).files[0]
   if(!f)return
   $(key).value=''
   if(f.size>4194304)throw Error('File exceeds 4 MiB')
   const before=current,x=json(await f.text())
   if(before===current)await (key==='sFile'?restore(x?.checkpoint??x):verify(x))
  },'onchange')
 }
 return {open,restore}
}
