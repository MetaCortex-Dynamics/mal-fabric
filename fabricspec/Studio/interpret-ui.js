'use strict'
function createInterpretUI(){
 const example={rules:[['first','A','A','B'],['second','B','B','C']],batches:[['A']]}
 const ui=journalPanel('interpret','i',start=>start(example),r=>{
  $('iProgram').value=pretty(r.initial)
  text('iLinks',r.fields.map((x,k)=>'Row '+(x.slot+1)+' '+x.role+' · '+[9+k*3,10+k*3,11+k*3].join('/')+' → '+(x.addresses.join(', ')||'—')).join('\n'))
  text('iActive',pretty({present:r.links,withheld:r.withheld,omitted:r.omitted,outer:r.interpretation.outerFacts}))
  text('iSummary',['Admission · '+r.admission,'Closure · '+r.closure,'Projection · '+r.projectionAgreement,'Source · '+r.sourceAgreement,'Permission · '+r.permission].join('\n'))
  text('iMarks','Direct · '+r.source.join(' ')+'\nOuter · '+r.observed.join(' ')+'\nExport · '+(r.exported.join(' ')||'—'))
  text('iChecks',pretty({claim:r.claim??'actual',...r.certificate}))
  text('iLevels',pretty({lower:r.interpretation.lower,projected:r.interpretation.projected}))
  text('iPermit',r.permission?'Withhold export':'Permit export')
 })
 ui.on('Draft',()=>ui.start(model.program))
 ui.on('Run',()=>ui.start(json($('iProgram').value)))
 ui.on('Extra',()=>ui.start(example,[{add:24}]))
 ui.on('Defect',()=>ui.start(example,[{omit:1682}]))
 ui.on('Different',()=>ui.start(example,[{remove:26},{add:24}]))
 for(const key of ['Add','Remove','Withhold','Declare','Omit','Restore'])ui.on(key,()=>ui.act({[key.toLowerCase()]:Number($(key==='Omit'||key==='Restore'?'iFact':'iLink').value)},'Snapshot rebuilt'))
 ui.on('Claim',()=>ui.act({claim:json($('iCandidate').value)},'Candidate checked'))
 ui.on('Reset',()=>ui.act({claim:null},'Actual marks selected'))
 ui.on('Permit',()=>ui.act({permit:1-ui.get().permission},'Permission changed'))
 return ui
}
