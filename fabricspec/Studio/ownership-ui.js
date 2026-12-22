'use strict'
function createOwnershipUI(){
 const request={rules:[['lookup','R','T','A'],['receive','R','A','done']],batches:[['R','T']]}
 const ui=journalPanel('ownership','o',s=>s(request),r=>{
  $('oProgram').value=pretty(r.initial);$('oTarget').value=r.target
  text('oTokens',[...r.initial.batches[0].map((p,i)=>'i'+i+' · '+p),...r.initial.rules.map(([rule],i)=>'r'+i+' · '+rule)].join('\n'))
  const summarize=x=>x.verdict+' · '+(x.values.join(', ')||'unreached')
  text('oSummary',[r.histories+' terminal orders','Founder · '+summarize(r.founder),'Last role · '+summarize(r.completion),'Supplier · '+summarize(r.supplier),'Local return · '+(r.localReturn??'waiting'),'Future exclusion · '+r.futureExclusion].join('\n'))
  $('oVariant').innerHTML=r.candidates.map((c,i)=>'<option value="'+i+'">'+c.founder+' · '+c.side+' · '+c.completedBy+' · '+c.count+' orders</option>').join('')
  $('oVariant').value=String(Math.max(0,r.candidates.findIndex(c=>String(c.order)===String(r.order))))
  $('oReplay').disabled=!r.candidates.length
  text('oOrder',r.order.join(' → '));text('oPending',r.pending.map(p=>p.rule+' needs '+p.needs).join('\n')||'None')
  text('oCases',pretty(r.candidates))
 })
 ui.on('Draft',()=>ui.start(model.program))
 ui.on('Split',()=>ui.start({...request,rules:[request.rules[0],['copy','R','R','copy'],['receive','copy','A','done']]}))
 ui.on('Rival',()=>ui.start({rules:[['one','X','X','done'],['two','Y','Y','done']],batches:[['X','Y']]}))
 ui.on('Run',()=>ui.start(json($('oProgram').value),[{target:$('oTarget').value}]))
 ui.on('Replay',()=>ui.act({order:ui.get().candidates[Number($('oVariant').value)].order},'Witness replayed'))
 return ui
}
