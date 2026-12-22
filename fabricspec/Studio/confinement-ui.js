'use strict'
function createConfinementUI(){
 const retained={mode:'retained'},payload={mode:'payload'}
 const l={finish:'left'},r={finish:'right'},see={observe:'left'}
 const ll={offer:['left','left']},lr={offer:['left','right']},rr={offer:['right','right']}
 const both=[l,r,ll,rr]
 const demo=start=>start(retained,[l])
 const ui=journalPanel('confinement','cn',demo,r=>{
  $('cnMode').value=r.initial.mode
  const list=items=>items.join(', ')||'none'
  text('cnSummary',['Mode · '+r.initial.mode,'Route · '+r.route,'Observation · '+r.observation,'Secrecy · '+r.secrecy,
   'Finished · '+list(r.finished),'Pending uses · '+list(r.pending),r.BECAUSE,r.visibility].join('\n'))
  const path=ids=>ids.map(id=>r.events[id].position+' #'+id).join(' → ')
  text('cnPath',[...Object.values(r.forward).map(x=>path(x.occurrences)),...r.returns.map(x=>'Return #'+x.event+' · '+x.route+'\n'+path(x.occurrences)+'\nUses · '+x.uses.join(' → '))].join('\n'))
  text('cnReads',r.observations.map(x=>'#'+x.event+' · '+x.from+' → '+x.to+' · payload “'+x.payload+'” · '+x.status).join('\n')||'No extra read reported')
  text('cnHistory',r.history.map(h=>{
   const e=r.events[h.event],d=e.detail
   return '#'+e.id+' '+e.kind+' · '+d.from+' → '+d.to+' · '+(d.status||h.route)
  }).join('\n')||'No actions yet')
  text('cnDetails',pretty({forward:r.forward,uses:r.uses,returns:r.returns,wrong:r.wrong,observations:r.observations}))
  return r.focus
 })
 for(const [key,actions] of Object.entries({Guard:[l,lr],Silent:[l,ll,see],Both:both,Late:[...both,lr],Stale:[l,{stale:lr}]}))ui.on(key,()=>ui.start(retained,actions))
 ui.on('Swap',()=>ui.start(payload,[l,lr]))
 ui.on('Begin',()=>ui.start({mode:$('cnMode').value}))
 for(const [key,act] of Object.entries({Left:l,Right:r,LL:ll,LR:lr,RL:{offer:['right','left']},RR:rr,See:see,SeeRight:{observe:'right'}}))ui.on(key,()=>ui.act(act,'Action recorded'))
 ui.on('Deliver',()=>ui.act(json($('cnAction').value),'Action recorded'))
 ui.on('Outside',()=>ui.act({stale:json($('cnAction').value)},'Stale action'))
 return ui
}
