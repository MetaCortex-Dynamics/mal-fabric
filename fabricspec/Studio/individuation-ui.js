'use strict'
function createIndividuationUI(){
 const local={binding:'local'},unbound={binding:'unbound'}
 const L={deposit:'L'},R={deposit:'R'},u={probe:'u'},v={probe:'v'},start=[L,R,u,v]
 const cross={return:['v','L']},close={snapshot:['u',['L']]},own=[...start,{return:['u','L']},{return:['v','R']}]
 const demo=begin=>begin(local,own)
 const ui=journalPanel('individuation','ix',demo,r=>{
  $('ixProgram').value=pretty(r.initial)
  const latest=k=>r.probes.findLast(p=>p.role===k)
  $('ixCross').disabled=!latest('v')
  $('ixClose').disabled=!latest('u')
  const lines=['Shared profile · '+r.profile,'Storage · '+r.initial.binding,'Channel · '+r.channel,'Position · '+r.position,r.BECAUSE,
   'Heads · u #'+r.heads.u+' / v #'+r.heads.v,
   'Deposits · '+(r.deposits.map(t=>t.token+' #'+t.id+' via '+t.role).join(', ')||'none'),
   'Probes · '+(r.probes.map(t=>t.index+' via '+t.role+(t.post?' after both':' early')).join(', ')||'none')]
  if(r.early.length)lines.push('Premature exclusion · '+r.early.length)
  if(r.incompatible.length)lines.push(...r.incompatible.map(t=>'#'+t.event+' · '+t.reason))
  text('ixSummary',lines.join('\n'))
  text('ixHistory',r.history.map(row=>{
   const e=r.events[row.event],d=e.detail
   return '#'+e.id+' '+e.kind+' '+e.position+' '+(d.token??d.items?.join(',')??'')+' → '+row.position
  }).join('\n')||'No deliveries yet')
  text('ixDetails',pretty({probes:r.probes,cross:r.cross,completeExclusion:r.closed,observations:r.observations}))
  return r.focus
 })
 ui.on('Shared',()=>ui.start(local,[...start,cross]))
 ui.on('Split',()=>ui.start(local,[...start,close]))
 ui.on('Copied',()=>ui.start(unbound,[...start,cross]))
 ui.on('Separate',()=>ui.start(unbound,[...start,close]))
 ui.on('Early',()=>ui.start(local,[L,u,close,R]))
 ui.on('Conflict',()=>ui.start(local,[...start,close,cross]))
 ui.on('Stale',()=>ui.start(local,[...own,{stale:cross}]))
 ui.on('Begin',()=>ui.start(json($('ixProgram').value)))
 ui.on('Deliver',()=>ui.act(json($('ixAction').value),'Delivery recorded'))
 ui.on('Outside',()=>ui.act({stale:json($('ixAction').value)},'Stale delivery'))
 for(const [key,action] of Object.entries({Left:L,Right:R,U:u,V:v,Cross:cross,Close:close,Continue:{receive:['u','v']}}))ui.on(key,()=>ui.act(action,'Delivery recorded'))
 return ui
}
