'use strict'
function createInterpositionUI(){
 const joint={mode:'joint',value:'A'},first={mode:'first',value:'A'}
const i={insert:'v'},u={use:'v'},t={take:'x'},s={take:'y'},x={return:'x'},y={return:'y'},v={return:'v'}
const held=[i,t,u,s,x],xy=[...held,y],yx=[i,t,u,s,y,x],early=[i,t,x],later=[...early,u,s,y],direct=[u,v],race=[u,i,t,v]

 let pin
 const list=names=>names.join(', ')||'none'
 const snapshot=q=>['Stage · '+q.stage,'Ready · '+list(q.ready),'Received · '+list(q.received)].join('\n')
 function show(q){
  text('ipRoot','Result · '+JSON.stringify(q.value)+'\nNext work · '+JSON.stringify(q.successor)+'\nCompleteness · '+q.completeness)
  text('ipComparison',pin?((JSON.stringify(pin.root)===JSON.stringify(q.root)?'Root views match':'Root views differ')+
    '\nPinned route · '+pin.route+' / dependence · '+pin.dependence):'Pin the root output before changing examples.')
 }
 const ui=journalPanel('interposition','ip',start=>start(joint,held),q=>{
  $('ipMode').value=q.initial.mode
  $('ipData').value=q.initial.value
  show(q)
  text('ipSummary',['Rule · '+q.initial.mode,'Dependence · '+q.dependence,q.BECAUSE,
   'Resolution · '+q.resolution,'Late contributions · '+list(q.late)].join('\n'))
  text('ipNow','Route · '+q.route+'\n'+snapshot(q))
  text('ipEarlier',q.atSuccessor?'Successor #'+q.successorEvent+'\n'+snapshot(q.atSuccessor):'No successor yet')
  $('ipInspectNext').disabled=q.successorEvent===null
  text('ipDetails',pretty({operands:q.operands,contributions:q.contributions,late:q.lateEvents}))
  text('ipHistory',q.history.map((ids,n)=>JSON.stringify(q.actions[n])+'\n'+ids.map(k=>'#'+k+' '+q.events[k].kind).join(' · ')).join('\n')||'v holds the original offer')
  return q.focus
 })
 ui.on('Pin',()=>{pin=ui.get();show(pin)})
 ui.on('Clear',()=>{pin=null;show(ui.get())})
 ui.on('InspectNext',()=>ui.inspect(ui.get().successorEvent))
 ui.on('InspectOffer',()=>ui.inspect(ui.get().offerEvent))
 const current=()=>({mode:$('ipMode').value,value:$('ipData').value})
 ui.on('Begin',()=>ui.start(current()))
 ui.on('Replay',()=>ui.start(current(),ui.get().actions))
 for(const [key,p,actions] of [['Direct',joint,direct],['Race',joint,race],['Offered',joint,[i]],['XY',joint,xy],['YX',joint,yx],['Early',first,early],['Later',first,later]])ui.on(key,()=>ui.start(p,actions))
 for(const [key,action] of [['Use',u],['Insert',i],['TakeX',t],['TakeY',s],['RetX',x],['RetY',y],['RetV',v]])ui.on(key,()=>ui.act(action,'Action recorded'))
 ui.on('Deliver',()=>ui.act(json($('ipAction').value),'Action recorded'))
 ui.on('Outside',()=>ui.act({stale:json($('ipAction').value)},'Stale action'))
 return ui
}
