'use strict'
function createPositionUI(){
 const p={cells:'single',pair:['u','v'],occurrences:[['left',[]],['right',[]],['u',[['start','left']]],['v',[['start','right']]],['k',[]],['other',[]]]}
 const S=(a,b)=>({S:[a,b]}),O=(a,b)=>({O:[a,b]})
 const direct=[S('u','v'),S('v','u'),O('u','k'),O('v','k')],partial=direct.slice(0,-1)
 const more=names=>({...p,occurrences:[...p.occurrences,...names.map(z=>[z,[]])]})
 const demo=start=>start(p,direct)
 const ui=journalPanel('position','px',demo,r=>{
  $('pxProgram').value=pretty(r.initial)
  const list=ids=>ids.map(i=>'#'+i+' '+r.events[i].position).join(', ')||'none'
  const lines=[r.initial.pair.join(' / ')+' · '+r.initial.cells,'Profile · '+r.profile,'Position · '+r.position,r.BECAUSE,
   'Coincidence · '+list(r.proofs.same),'Difference · '+list(r.proofs.different)]
  if(r.projection)for(const o of r.projection.rows)lines.push(o.handle+' · new '+o.eligible+' · complete '+o.complete+'\n  ← '+(o.representatives.join(', ')||'pending'))
  text('pxSummary',lines.join('\n'))
  text('pxHistory',r.history.map(({event,profile,position})=>{
   const e=r.events[event]
   return '#'+event+' '+e.kind+' '+e.position+(e.detail.origin?'':' · stale')+' → '+profile+' / '+position
  }).join('\n')||'Waiting for contacts')
  text('pxDetails',pretty(r.projection??{proofs:r.proofs,conflicts:r.conflicts}))
  return r.focus
 })
 ui.on('Pending',()=>ui.start(p,partial))
 ui.on('Clone',()=>ui.start({...p,cells:'clones'},direct))
 ui.on('Stale',()=>ui.start(p,[...partial,{stale:direct[3]}]))
 ui.on('Crossed',()=>ui.start(p,[...partial,O('v','other')]))
 ui.on('Conflict',()=>ui.start(p,[...direct,O('u','v')]))
 ui.on('Cycles',()=>ui.start(more(['p','q']),[S('p','q'),S('q','u'),S('u','p'),S('q','v'),S('v','p'),...direct.slice(2)]))
 const common={...more(['p','q']),common:['p','q']}
 const joined=[S('u','v'),S('v','p'),S('p','u'),S('u','q'),S('v','q'),...direct.slice(2)]
 ui.on('Omit',()=>ui.start(common,joined))
 ui.on('Sink',()=>ui.start(common,[...joined,S('p','q')]))
 ui.on('Source',()=>ui.start(common,[...joined.slice(0,3),S('q','u'),S('q','v'),S('q','p'),...direct.slice(2)]))
 ui.on('Anchor',()=>ui.start({...more(['a','c','b']),via:['c']},[{NO:['a','b']},S('a','c'),S('c','b'),S('b','a'),S('u','a'),S('a','u'),S('v','b'),S('b','v')]))
 ui.on('Join',()=>ui.start({pair:['u','joint'],cells:'single',occurrences:[['root',[]],['u',[['seed','root']]],['v',[['seed','root']]],['joint',[['first','u'],['second','v']]]]},[O('u','root'),O('v','root'),O('joint','root'),S('u','joint'),S('joint','u'),S('v','joint'),S('joint','v'),{project:'joint'}]))
 ui.on('Begin',()=>ui.start(json($('pxProgram').value)))
 ui.on('Deliver',()=>ui.act(json($('pxAction').value),'Delivery recorded'))
 ui.on('Outside',()=>ui.act({stale:json($('pxAction').value)},'Outside scope'))
 ui.on('Finish',()=>ui.act(O('v','k'),'Opposite receipt delivered'))
 ui.on('Oppose',()=>ui.act(O('u','v'),'Opposite receipt delivered'))
 ui.on('Project',()=>ui.act({project:$('pxTarget').value.trim()},'Ancestry projected'))
 return ui
}
