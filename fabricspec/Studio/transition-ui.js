'use strict'
function createTransitionUI(){
 const option=(v,label)=>'<option value="'+v+'">'+label+'</option>'
 const demo=start=>{
  $('tField').value='output';$('tValue').value='new';$('tRule').value='finish'
  return start({purpose:'Deliver a pending result into a new consumer version',rules:[['finish','hand','hand','old'],['send','X','X','hand'],['wait','Y','Z','paid']],batches:[['Y','X']]},
   [{step:2},{grant:['finish','output','new']}])
 }
 const ui=journalPanel('transition','t',demo,paint)
 function reason(){
  const g=ui.get().grants[$('tTicket').value]
  text('tReason',g?'#'+g.id+' · '+g.edit.join(' → ')+' · '+g.status+(g.reason?' · '+g.reason.issue:''):'Request a grant on a free field.')
  $('tInstall').disabled=$('tRevoke').disabled=g?.status!=='active'
  $('tRenew').disabled=g?.status!=='revoked'
 }
 function row(){
  const r=ui.get().program.rules.find(x=>x[0]===$('tRule').value)
  text('tOriginal',r?r.slice(1).map(x=>x??'□').join(' · '):'No rules')
 }
 function paint(r){
  const selected=$('tRule').value
  $('tRule').innerHTML=r.program.rules.map(x=>option(x[0],x[0])).join('')
  $('tRule').value=r.program.rules.find(x=>x[0]===selected)?.[0]??r.program.rules[0]?.[0]??''
  row()
  $('tTicket').innerHTML=r.grants.map(g=>option(g.id,'#'+g.id+' '+g.edit[0]+' · '+g.status)).join('')
  $('tTicket').value=String(r.grants.at(-1)?.id??'')
  reason()
  text('tVersion','Call '+r.call+' · version '+r.version)
  text('tQueue',r.queue.map(q=>'#'+q.event+' '+q.position+' · '+q.producer+' · v'+q.version).join('\n')||'Empty')
  text('tReceived',r.received.map(x=>'#'+x.event+' '+x.position).join('\n')||'None')
  text('tPending',r.pending.map(p=>p.rule+' needs '+p.role+' '+p.needs+' · holds #'+p.received).join('\n')||'None')
  text('tProgram',pretty(r.program))
  $('tNext').disabled=!!r.queue.length||r.batch>=r.program.batches.length
  $('tRun').disabled=$('tStep').disabled=!r.queue.length
  $('tRestart').disabled=!!(r.pending.length||r.queue.length||r.batch<r.program.batches.length)
  $('tAdd').disabled=r.batch<r.program.batches.length
 }
 ui.on('Draft',()=>ui.start(model.program))
 ui.on('Rule',row,'onchange')
 ui.on('Ticket',reason,'onchange')
 ui.on('Grant',()=>ui.act({grant:[$('tRule').value,$('tField').value,$('tValue').value]},'Grant issued'))
 for(const k of ['Install','Revoke','Renew'])ui.on(k,()=>ui.act({[k.toLowerCase()]:Number($('tTicket').value)},k+' recorded'))
 for(const [k,action] of Object.entries({Step:{step:1},Run:{step:4096},Next:{next:1},Restart:{restart:1}}))ui.on(k,()=>ui.act(action,'Delivery state updated'))
 ui.on('Add',()=>ui.act({input:json($('tInput').value)},'Input offered'))
 ui.on('Export',()=>save(ui.get().program,'edited-program'))
 return ui
}
