'use strict'
function createContinuationUI(){
 const p={rules:[['job','R','Y','done']],batches:[['R','V']]}
 const setup=(cut=0,swap=0)=>[{transfer:['job','V','request',cut,swap]}]
 const ui=journalPanel('continuation','u',s=>s(p,setup()),r=>{
  $('uProgram').value=pretty(r.initial)
  $('uSteps').value=String(r.steps);$('uBlocked').value=JSON.stringify(r.blocked)
  const d=r.delivery
  if(d)$('uOptions').value=JSON.stringify([d.job,d.available,d.mode,d.cut,d.swap])
  text('uService',d?['Receipt · '+(d.receipt??'absent'),'Transfer · '+d.intent,'Local execution · '+d.faithful,'Supplied · '+(d.supply??'absent'),'Fulfilled · '+(d.result??'absent'),'Waiting · '+(d.pending??'none')].join('\n'):'No successor test selected')
  const list=x=>x.join(', ')||'none'
  text('uSummary',['Arbitrary depth · '+list(r.growth.survivors),'Renewable · '+list(r.renewal.survivors),'Sample depth · '+r.maxDepth,'Required at launch · '+list(r.launch.indispensable),'After closure · '+list(r.retained.indispensable)].join('\n'))
  text('uLayers',pretty({growth:r.growth,renewal:r.renewal}))
  text('uCuts',pretty({launch:r.launch,retained:r.retained}))
 })
 ui.on('Draft',()=>ui.start(model.program))
 ui.on('Cut',()=>ui.start(p,setup(1)))
 ui.on('Swap',()=>ui.start(p,setup(0,1)))
 ui.on('Grow',()=>ui.start({rules:[['issue','A','B','C'],['extend','C','A','C']],batches:[['A','B']]}))
 ui.on('Renew',()=>ui.start({rules:[['forward','A','A','B'],['back','B','B','A']],batches:[['A']]}))
 function run(transfer){
  const steps=Number($('uSteps').value),block=json($('uBlocked').value)
  return ui.start(json($('uProgram').value),[{steps},{block},...(transfer?[{transfer:json($('uOptions').value)}]:[])])
 }
 ui.on('Run',()=>run(0));ui.on('Apply',()=>run(1))
 return ui
}
