'use strict'
function createLocalityUI(){
 const uw={return:['u','w']},wv={return:['w','v']},uv={return:['u','v']},vw={return:['v','w']}
 const close={snapshot:['v',['v']]},chain=[uw,wv],split=[close]
 const demo=start=>start({},[uw])
 const ui=journalPanel('locality','lc',demo,r=>{
  const route=f=>f.from+' via '+f.via+' (#'+f.event+')'
  const path=edges=>edges.map(e=>e.from+' → '+e.to+' · '+e.use+' use of '+route(e.report)).join('\n')
  const w=r.witness,lines=[]
  if(w?.path)lines.push(path(w.path)||'Same role within this cut')
  if(w?.left?.length)lines.push(path(w.left))
  if(w?.exclusion)lines.push('Excluded · '+route(w.exclusion))
  if(w?.right?.length)lines.push(path(w.right))
  text('lcPath',lines.join('\n')||'No decisive support yet')
  text('lcSummary',[
   'Binding compatible · '+r.contract,'Conditional u,v · '+r.conditional,r.BECAUSE,
   'Intrinsic position · '+r.position,r.intrinsic,
   'Positive classes · '+r.classes.map(xs=>xs.join(',')).join(' | '),
   'Reported u via v · '+(r.observed.some(f=>f.from==='u'&&f.via==='v')?'received':'unreported')
  ].join('\n'))
  text('lcHistory',r.history.map(h=>{
   const e=r.events[h.event],d=e.detail
   return '#'+h.event+(e.kind==='stale'?' stale':'')+' '+d.kind+' '+(d.items.join(',')||'∅')+' via '+d.via+' · '+h.conditional
  }).join('\n')||'No returns reported')
  text('lcDetails',pretty({observed:r.observed,refusals:r.refusals,support:r.support,witness:r.witness}))
  return r.focus
 })
 for(const [key,list] of Object.entries({Begin:[],Chain:chain,Shared:[uw,vw],Split:split,Conflict:[...chain,{snapshot:['v',['v','w']]}],Stale:[uw,{stale:wv}],Own:[{return:['u','u']},{return:['v','v']}],Hole:[{snapshot:['w',['u','v']]}]}))ui.on(key,()=>ui.start({},list))
 for(const [key,a] of Object.entries({UW:uw,WV:wv,UV:uv,Close:close}))ui.on(key,()=>ui.act(a,'Report received'))
 ui.on('Deliver',()=>ui.act(json($('lcAction').value),'Report received'))
 ui.on('Outside',()=>ui.act({stale:json($('lcAction').value)},'Stale report'))
 return ui
}
