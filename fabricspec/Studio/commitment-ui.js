'use strict'
function createCommitmentUI(){
 const p={rules:[['A','b','b','c'],['B','a','a','b'],['C','a','a','a']],batches:[['a']]}
 const ui=journalPanel('commitment','c',s=>s(p),r=>{
  $('cProgram').value=pretty(r.initial);$('cMode').value=String(r.spend);$('cCount').value=String(r.chain.capacity)
  text('cChain',r.chain.verdict+' · '+(r.chain.count??'outside one-token scope')+'\n'+(r.chain.example?.join(' → ')||'No chain'))
  text('cContacts',r.contacts.map(x=>'#'+x.id+' '+x.position+' · '+(x.live?'available':'spent')).join('\n'))
  const f=r.firings.at(-1)
  text('cRoute',f?'Last firing #'+f.id+' · '+f.rule+'\nDescendant route · '+(r.spend?'MAYBE':f.returnPath===null?'no return':f.returnPath.join(' → ')||'direct'):'Choose actual parents to fire')
  text('cAnswers',r.groups.length?'Recipients · '+(r.groups.at(-1).answers.map(x=>'#'+x.resident).join(', ')||'none'):'Waiting for a group')
 })
 ui.on('Four',()=>ui.start(p,[{capacity:4}]))
 ui.on('Cross',()=>ui.start({...p,rules:[['A','b','b','b'],...p.rules.slice(1)]},[{fire:['B',0,0]},{fire:['B',0,0]}]))
 ui.on('Common',()=>ui.start(p,[...Array.from({length:5},()=>({fire:['B',0,0]})),{returns:[[1,2],[3,1],[1,4]]}]))
 ui.on('Draft',()=>ui.start(model.program))
 ui.on('Run',()=>ui.start(json($('cProgram').value),[{spend:Number($('cMode').value)}]))
 ui.on('Set',()=>ui.act({capacity:Number($('cCount').value)},'Chain recalculated'))
 ui.on('Fire',()=>ui.act({fire:json($('cPair').value)},'Ordered use recorded'))
 ui.on('Meet',()=>ui.act({returns:json($('cPairs').value)},'Group returns recorded'))
 return ui
}
