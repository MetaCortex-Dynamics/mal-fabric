'use strict'
function createAccessUI(){
 const ask={request:'left'},meet={meet:'left'},alias={alias:'left'},read={read:'left'},finish={finish:'source'}
 const askR={request:'right'},meetR={meet:'right'},readR={read:'right'},fwd={forward:['left','right']}
 const solo=[ask,meet,finish,read,readR],both=[ask,meet,fwd,finish,read,readR]
 let pin
 const list=names=>names.join(', ')||'none'
 const renderSource=r=>{
  const lines=r.source.map(x=>x.kind+(x.holder?' · '+x.holder:''))
  text('acSource',['Completeness · '+r.completeness,...(lines.length?lines:['No local action'])].join('\n'))
  text('acComparison',pin?((JSON.stringify(pin.source)===JSON.stringify(r.source)?'Source views match':'Source views differ')+
   '\nPinned simulation · access '+list(pin.access)+' / heard '+list(pin.heard)):'Pin a view to compare another run.')
 }
 const ui=journalPanel('access','ac',start=>start({},[ask]),r=>{
  renderSource(r)
  text('acSummary',['Acquisition witness · '+r.witness,'Access · '+list(r.access),'Heard · '+list(r.heard),
   'Pending · '+list(r.pending),r.BECAUSE].join('\n'))
  text('acHistory',r.history.map(h=>{
   const e=r.events[h.event]
   return '#'+e.id+' '+e.kind+' · '+e.position+(e.kind==='read'?' · '+(e.detail.heard??'no pulse'):'')+' · '+h.witness
  }).join('\n')||'No actions yet')
  text('acDetails',pretty({acquisitions:r.acquisitions,reads:r.reads,services:r.services}))
  return r.focus
 })
 ui.on('Pin',()=>{pin=ui.get();renderSource(pin)})
 ui.on('Clear',()=>{pin=null;renderSource(ui.get())})
 for(const [key,actions] of Object.entries({Begin:[],Solo:solo,Both:both,Joined:[ask,askR,meetR,meet,finish,read,readR],NoAlias:[finish,read],Silent:[alias,finish,read],Lost:[ask,alias,meet,finish,read],Stale:[ask,{stale:meet},finish,read]}))ui.on(key,()=>ui.start({},actions))
 for(const [key,a] of Object.entries({Ask:ask,Meet:meet,Alias:alias,Read:read,Finish:finish,AskR:askR,MeetR:meetR,AliasR:{alias:'right'},ReadR:readR,Forward:fwd,Back:{forward:['right','left']}}))ui.on(key,()=>ui.act(a,'Action recorded'))
 ui.on('Deliver',()=>ui.act(json($('acAction').value),'Action recorded'))
 ui.on('Outside',()=>ui.act({stale:json($('acAction').value)},'Stale action'))
 return ui
}
