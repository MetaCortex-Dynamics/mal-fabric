'use strict'
function createBindingUI(){
 const intact={mode:'succession',left:['A','B','C']},cross={...intact,left:['A','C','B']},arrival={...intact,mode:'arrival'}
 const da={direct:'A'},db={direct:'B'},dc={direct:'C'},la={left:'A'},lb={left:'B'},lc={left:'C'}
 const ordinary=[da,la,db,lb,dc,lc],mirror=[dc,db,da,la,lb,lc]
 const format=xs=>xs.join(', ')||'none'
 const ui=journalPanel('binding','bn',start=>start(intact,[db,lb]),r=>{
  $('bnMode').value=r.initial.mode
  $('bnOrder').value=r.initial.left.join('')
  text('bnSummary',['Binding · '+r.binding,'Completion · '+r.completion,r.BECAUSE,
   'Active rule · '+r.initial.mode,'Direct · ABC / left · '+r.initial.left.join('')].join('\n'))
  text('bnPairs',r.grounds.map((g,i)=>'#'+g.event+' · '+r.pairs[i].join(' + ')+' · '+g.verdict+'\nOrigins · #'+g.origins.join(' / #')).join('\n')||'No pair yet')
  text('bnPending',['direct','left'].map(side=>side+' pending · '+format(r.pending[side])+
   '\nMissing · '+format(r.missing[side])+'\nWaiting on predecessor · '+format(r.blocked[side].map(x=>x.join(' needs ')))).join('\n\n'))
  text('bnHistory',r.history.map(h=>{
   const e=r.events[h.delivery]
   return '#'+e.id+' '+e.kind+' · '+(e.detail.side||e.position)+' '+e.detail.name+
    (h.formed.length?' → pairs #'+h.formed.join(', #'):'')
  }).join('\n')||'No deliveries')
  text('bnDetails',pretty(r.grounds))
  return r.focus
 })
 const program=()=>({mode:$('bnMode').value,left:[...$('bnOrder').value]})
 ui.on('Begin',()=>ui.start(program()))
 ui.on('Replay',()=>ui.start(program(),ui.get().actions))
 for(const [key,p,a] of [
  ['Delayed',intact,[db,dc,lb,lc,da]],['Ordinary',intact,ordinary],['Cross',cross,ordinary],['Mirror',intact,mirror],
  ['Arrival',arrival,mirror],['Hole',intact,[da,la,dc,lc]],['Stale',intact,[{stale:la},{stale:da},db,lb]]
 ])ui.on(key,()=>ui.start(p,a))
 for(const [key,a] of Object.entries({DA:da,DB:db,DC:dc,LA:la,LB:lb,LC:lc}))ui.on(key,()=>ui.act(a,'Delivery recorded'))
 ui.on('Deliver',()=>ui.act(json($('bnAction').value),'Delivery recorded'))
 ui.on('Outside',()=>ui.act({stale:json($('bnAction').value)},'Stale delivery'))
 return ui
}
