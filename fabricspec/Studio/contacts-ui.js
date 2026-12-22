'use strict'
function createContactsUI(){
 const p={sources:['X','Y']}
 const actions=[{pair:[0,1,'U']},{pair:[0,1,'V']},{pair:[2,2,'L']},{pair:[2,2,'M']},{pair:[4,5,'Q']},{hold:2},{issue:6},{scan:1},{pair:[3,3,'N']},{issue:7},{scan:1}]
 const ui=journalPanel('contacts','k',s=>s(p,actions),r=>{
  $('kSources').value=JSON.stringify(r.initial.sources)
  text('kNodes',r.nodes.map(x=>x.id+' · '+x.position+' ← '+x.parents.join(', ')+(x.held?' · held':'')).join('\n'))
  text('kWork',r.work.map(w=>'Node '+w.target+' → '+(w.outlets.join(', ')||'waiting')+'\nMinimal cuts '+JSON.stringify(w.minimal)+'\nIndispensable · '+(w.indispensable.join(', ')||'none')).join('\n\n')||'No pending response')
  text('kConflictResult',r.meeting?r.meeting.verdict+' · '+(r.meeting.cycle?'cycle '+r.meeting.cycle.join(' → '):'finite order '+r.meeting.order.join(' → ')):'')
  text('kSharing',r.sharing?'Forced duties · '+(r.sharing.forced.join(', ')||'none')+'\n'+r.sharing.histories+' histories':'')
 })
 ui.on('Run',()=>ui.start({sources:json($('kSources').value)}))
 ui.on('Restore',async()=>{await ui.act({release:2},'Released support');return ui.act({scan:1},'Scanned responses')})
 ui.on('Conflict',()=>ui.act({meet:[['L','RL'],['R','LL']]},'Combined path test'))
 ui.on('Renew',()=>ui.act({renewal:[3,[0,1],1]},'Renewal witnesses'))
 ui.on('Add',()=>ui.act({pair:json($('kPair').value)},'Contact received'))
 ui.on('Meet',()=>ui.act({meet:json($('kPaths').value)},'Path test'))
 ui.on('Share',()=>ui.act({renewal:json($('kOptions').value)},'Renewal witnesses'))
 for(const key of ['Hold','Release','Issue','Scan'])ui.on(key,()=>ui.act({[key.toLowerCase()]:key==='Scan'?1:Number($('kNode').value)},'Contacts updated'))
 return ui
}
