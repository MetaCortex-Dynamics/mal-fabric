'use strict'
function createRefusalUI(){
 const p={own:'A',site:'D',link:'D',end:'R',contact:'CA',binding:'stable'}
 const root={root:'u'},child={birth:['v',[['own','u']]]},label=[{bind:['C','u']},{bind:['A','v']}]
 const f={site:'CA'},s={same:'CA'},use=[{duty:'A'},{duty:'C'},{reply:'A'},{reply:'B'}]
 const prefix=[root,child,...label,s,...use],full=[...prefix,f]
 const ui=journalPanel('refusal','rf',start=>start(p,full),r=>{
  $('rfProgram').value=pretty(r.initial)
  const pair=r.initial.contact
  $('rfRelease').disabled=!r.initial.held.includes('v')
  const first=r.founding
  const summary=['Reverse ancestry · '+r.occurrence,'Reverse site '+pair[1]+' → '+pair[0]+' · '+r.spatial,r.BECAUSE,
   r.occurrenceProof!=null?'Genealogy #'+r.occurrenceProof:'',
   r.anchor!=null?'Refusal #'+r.anchor+(r.block!=null?' · suspended':''):'',
   'Covered offers · '+(r.offers.join(' ')||'waiting'),
   r.block!=null?'Conflict #'+r.conflicts.join(' #'):'',
   first?'First per seat · '+first.first.map(t=>t.reverse).join(' ')+'\nAll events control · '+first.allControl.map(t=>t.reverse).join(' '):'']
  text('rfSummary',summary.filter(Boolean).join('\n'))
  const name=i=>r.events[i].position+' #'+i
  text('rfPath',r.path.map(v=>name(v.parent)+' → '+name(v.child)+' via '+v.role).join('\n')||'No disclosed proper path')
  text('rfDetails',r.events.map(e=>'#'+e.id+' '+e.kind+' '+e.position+' ← '+e.parents.join(', ')).join('\n'))
  return r.block??r.supports[0]??r.anchor??r.occurrenceProof
 })
 ui.on('Pending',()=>ui.start(p,prefix))
 ui.on('Hold',()=>ui.start({...p,held:['v']},full))
 ui.on('Seed',()=>ui.start({...p,binding:'first',founding:{seat:'C',order:['CC','CA','AB','BC']}},use))
 ui.on('Chain',()=>ui.start(p,[root,{root:'h'},{birth:['m',[['site','u']]]},{birth:['v',[['own','h'],['link','m']]]},...label,f,s,...use]))
 ui.on('Roots',()=>ui.start(p,[root,{root:'v'},...label,f,s,...use]))
 ui.on('Fresh',()=>ui.start({...p,contact:'AA',binding:'fresh'},[root,child,{bind:['A','u']},{bind:['A','v']},{site:'AA'},{same:'AA'}]))
 ui.on('Alias',()=>ui.start({...p,target:'u'},[root,label[0],{bind:['A','u']},f,s]))
 ui.on('Cross',()=>ui.start({...p,contact:'DA'},[root,child,{bind:['D','u']},label[1],{site:'DA'},{site:'AD'}]))
 ui.on('Conflict',()=>ui.start(p,[...full,{site:'AC'}]))
 ui.on('Rebind',()=>ui.start(p,[...full,{bind:['C','v']}]))
 ui.on('Stale',()=>ui.start(p,[...prefix,{stale:f}]))
 ui.on('Begin',()=>ui.start(json($('rfProgram').value)))
 ui.on('Deliver',()=>ui.act(json($('rfAction').value),'Delivery recorded'))
 ui.on('Outside',()=>ui.act({stale:json($('rfAction').value)},'Outside scope'))
 ui.on('Release',()=>ui.act({release:'v'},'Disclosed path'))
 ui.on('Site',()=>ui.act({site:ui.get().initial.contact},'Forward contact supplied'))
 ui.on('Same',()=>ui.act({same:ui.get().initial.contact},'Same half supplied'))
 ui.on('Reverse',()=>ui.act({site:ui.get().initial.contact.split('').reverse().join('')},'Reverse claim recorded'))
 for(const [key,kind] of [['Duty','duty'],['Reply','reply']])ui.on(key,()=>ui.act({[kind]:$('rfSeat').value.trim()},'Delivery recorded'))
 return ui
}
