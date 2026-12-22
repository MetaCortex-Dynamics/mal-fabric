'use strict'
function createCoverageUI(){
 const p={own:'A',site:'D',link:'D',end:'R'}
 const yes={reverse:['A','THIS']},no={reverse:['C','NO']},a={duty:'A'},c={duty:'C'},A={reply:'A'},B={reply:'B'}
 const prefix=[c,no,B],late=[...prefix,a,yes],restored=[...late,A]
 const demo=start=>start(p,prefix)
 const ui=journalPanel('coverage','cv',demo,r=>{
  $('cvProgram').value=pretty(r.initial)
  const v=r.views,show=key=>v[key].offers.join(' ')||'waiting'
  const summary=[r.result+' · '+r.BECAUSE,
   'Duties · '+(r.duties.map(d=>d.seat+' ('+([d.yes!=null?'THIS':'',d.no!=null?'NO':''].filter(Boolean).join(' + ')||'silent')+')').join(', ')||'none delivered'),
   'Withheld contacts · '+(r.outstanding.join(' ')||'none'),
   'Two signs · '+show('signed'),'Seen only · '+show('seen'),'Silence as NO · '+show('silence'),'Pooled · '+show('pool'),
   r.conflict.length?'Conflicting signs · '+r.conflict.join(' '):'',
   r.faults.length?'Responses differing from layout · #'+r.faults.join(' #'):'',
   'Further duties excluded · '+r.closure]
  text('cvSummary',summary.filter(Boolean).join('\n'))
  const sequence=r.history.map(({event,changes})=>{
   const e=r.events[event],d=e.detail
   const lost=changes.seen.removed
   return '#'+event+' '+(d.stale?'stale ':'')+e.kind+' '+d.seat+' '+(d.answer??'')+' → signed '+(changes.signed.offers||'—')+' / seen '+(changes.seen.offers||'—')+(lost.length?' · lost #'+lost.join(' #'):'')
  })
  text('cvHistory',sequence.join('\n')||'Waiting for the first delivery')
  text('cvDetails',Object.entries(v).map(([k,t])=>k+' · '+(t.proofs.map(id=>{
   const q=r.events[id].detail
   return '#'+id+' '+q.seat+' ← '+q.positions.join(' + ')+' (#'+q.pair.join(' #')+')'
  }).join('\n')||'—')).join('\n'))
  return v.signed.founder??v.seen.founder??v.silence.founder??v.pool.founder
 })
 ui.on('Late',()=>ui.start(p,late))
 ui.on('Missing',()=>ui.start(p,[a,yes,no,A,B]))
 ui.on('Held',()=>ui.start({...p,withheld:['BC']},restored))
 ui.on('Repeat',()=>ui.start(p,[a,c,no,yes,A,A]))
 ui.on('Complete',()=>ui.start(p,restored))
 ui.on('Conflict',()=>ui.start(p,[...prefix,{reverse:['C','THIS']}]))
 ui.on('Silent',()=>ui.start(p,[a,c,yes,A,B]))
 ui.on('Extra',()=>ui.start({...p,toggle:'blind'},[...restored,{duty:'G'},{reverse:['G','NO']}]))
 ui.on('AnchorDemo',()=>ui.start(p,[a,c,A,B,{anchor:'AC'}]))
 ui.on('Translate',()=>ui.act({anchor:val('Anchor')},'Anchor applied to current duties'))
 ui.on('Begin',()=>ui.start(json($('cvProgram').value)))
 const val=key=>$('cv'+key).value.trim()
 ui.on('Add',()=>ui.act({duty:val('Duty')},'Duty delivered'))
 ui.on('Respond',()=>ui.act({reverse:[val('At'),val('Sign')]},'Reverse answer delivered'))
 ui.on('Send',()=>ui.act({reply:val('Reply')},'Reply delivered'))
 ui.on('Stale',()=>ui.act({stale:{reply:val('Reply')}},'Outside scope'))
 ui.on('Supply',()=>ui.act({fact:val('Fact')},'Coverage contact restored'))
 return ui
}
