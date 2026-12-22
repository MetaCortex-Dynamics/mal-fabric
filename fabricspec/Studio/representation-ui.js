'use strict'
function createRepresentationUI(){
 const program={own:'A',site:'D',link:'D',end:'R'}
 const root={root:['u','C']},left={birth:['left','A',[['seed','u']]]},right={birth:['right','A',[['seed','u']]]}
 const joint=held=>({birth:['joint','A',[['first','left'],held?['second','right','held']:['second','right']]]})
 const opening=[root,left,right],diamond=[...opening,joint(0)]
 const use=[{duty:'A'},{duty:'C'},{reply:'A'},{reply:'B'}]
 const demo=start=>start(program,diamond)
 const pending=[...opening,joint(1)]
 const ui=journalPanel('representation','rp',demo,r=>{
  $('rpProgram').value=pretty(r.initial)
  const unresolved=r.occurrences.flatMap(q=>q.pending)[0]
  $('rpRelease').disabled=!unresolved
  const list=xs=>xs.join(', ')||'none'
  text('rpSummary',[r.result+' · '+r.BECAUSE,'Representatives · '+list(r.representatives),
   'Refusal paths · '+r.claims.length,'Covered offers · '+list(r.offers),
   ...r.occurrences.map(o=>o.label+' at '+o.seat+' · new '+o.eligible+' · complete '+o.complete+'\n  ← '+list(o.representatives)+(o.pending.length?' · held '+list(o.pending):''))].join('\n'))
  text('rpPath',r.occurrences.flatMap(o=>o.routes.map(v=>o.label+' ← '+v.representative+' · '+(v.steps.map(s=>s.role+' #'+s.slot).join(' / ')||'self'))).join('\n')||'No complete ancestry yet')
  text('rpDetails',pretty(r.controls))
  return r.focus
 })
 ui.on('Branch',()=>ui.start(program,[{root:['b','B']},{root:['a','A']},{birth:['join','A',[['first','b'],['second','a']]]}]))
 ui.on('Pending',()=>ui.start(program,pending))
 ui.on('Repeat',()=>ui.start(program,[...diamond,{birth:['b','B',[['after','joint']]]},{birth:['c','C',[['after','b']]]},{birth:['a','A',[['after','c']]]}]))
 ui.on('Conflict',()=>ui.start(program,[...pending,{release:['joint','second','left']}]))
 ui.on('Both',()=>ui.start(program,[...diamond,...use]))
 ui.on('Begin',()=>ui.start(json($('rpProgram').value)))
 ui.on('Deliver',()=>ui.act(json($('rpAction').value),'Delivery recorded'))
 ui.on('Release',()=>{
  const name=ui.get().occurrences.flatMap(q=>q.pending)[0]
  return ui.act({release:name.split('/')},'Branch disclosed')
 })
 return ui
}
