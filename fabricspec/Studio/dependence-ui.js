'use strict'
function createDependenceUI(){
 const retained={mode:'retained'},immediate={mode:'immediate'}
 const a={extend:'left'},b={extend:'right'},l={arrive:['left','A']},r={arrive:['right','B']},x={return:'left'},y={return:'right'}
 const held=[a,b,l,r,x,y,x],complete=[...held,y],early=[a,b,x,y],same=[a,b,{arrive:['left','early']},{arrive:['right','early']},x,y,x,y]
 let pin
 const list=names=>names.join(', ')||'none'
 const snapshot=s=>['Terminal · '+JSON.stringify(s.terminal),'Outbound · '+list(s.outbound),
  'Queued · left '+s.ready.left+' / right '+s.ready.right].join('\n')
 function show(q){
  text('dpRoot','Result · '+JSON.stringify(q.value)+'\nNext work · '+JSON.stringify(q.successor)+'\nCompleteness · '+q.completeness)
  text('dpComparison',pin?((JSON.stringify(pin.root)===JSON.stringify(q.root)?'Root views match':'Root views differ')+
    '\nPinned dependence · '+pin.dependence+' / resolution · '+pin.resolution):'Pin the root output before changing examples.')
 }
 const ui=journalPanel('dependence','dp',start=>start(retained,held),q=>{
  $('dpMode').value=q.initial.mode
  show(q)
  text('dpSummary',['Policy · '+q.initial.mode,'Dependence · '+q.dependence,q.BECAUSE,
    'Resolution · '+q.resolution,q.settlement,'Late returns · '+list(q.late)].join('\n'))
  text('dpNow',snapshot(q)+'\nExtensions · left '+q.depth.left+' / right '+q.depth.right)
  text('dpEarlier',q.atSuccessor?'Successor #'+q.successorEvent+'\n'+snapshot(q.atSuccessor):'No successor yet')
  $('dpInspectNext').disabled=q.successorEvent===null
  $('dpInspectEnd').disabled=q.terminalEvent===null
  text('dpDetails',pretty({operands:q.operands,queues:q.queues,late:q.lateEvents}))
  text('dpHistory',q.history.map((ids,i)=>JSON.stringify(q.actions[i])+'\n'+ids.map(n=>'#'+n+' '+q.events[n].kind).join(' · ')).join('\n')||'Both requests are outbound')
  return q.focus
 })
 ui.on('Pin',()=>{pin=ui.get();show(pin)})
 ui.on('Clear',()=>{pin=null;show(ui.get())})
 ui.on('InspectNext',()=>ui.inspect(ui.get().successorEvent))
 ui.on('InspectEnd',()=>ui.inspect(ui.get().terminalEvent))
 const current=()=>({mode:$('dpMode').value})
 ui.on('Begin',()=>ui.start(current()))
 ui.on('Replay',()=>ui.start(current(),ui.get().actions))
 for(const [key,p,actions] of [
  ['Complete',retained,complete],['Early',immediate,early],['Partial',immediate,[a,b,l,r,x,y]],['One',immediate,[a,l,r,x,x,y]],
  ['Same',retained,same],['Twin',immediate,same],['Deep',retained,[a,a,b,r,l,x,y,x,x,y]]
 ])ui.on(key,()=>ui.start(p,actions))
 for(const [key,side] of [['L','left'],['R','right']]){
  ui.on('Ext'+key,()=>ui.act({extend:side},'Extension attempted'))
  ui.on('Arr'+key,()=>ui.act({arrive:[side,$('dpData'+key).value]},'Arrival attempted'))
  ui.on('Ret'+key,()=>ui.act({return:side},'Return attempted'))
 }
 ui.on('Deliver',()=>ui.act(json($('dpAction').value),'Action recorded'))
 ui.on('Outside',()=>ui.act({stale:json($('dpAction').value)},'Stale action'))
 return ui
}
