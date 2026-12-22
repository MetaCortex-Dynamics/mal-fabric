'use strict'
function createResolutionUI(){
 const joint={mode:'joint'},bypass={mode:'bypass'}
 const split={split:'r'},left={deliver:['rL','A']},right={deliver:['rR','B']},copy={copy:'rR'},late={late:['rR','extra']}
 const held=[split,right],ordered=[split,left,right],hidden=[split,copy,left,right]
 let pin
 const list=xs=>xs.join(', ')||'none'
 const show=r=>{
  text('rsRoot','Result · '+JSON.stringify(r.root.value)+'\nNext work · '+JSON.stringify(r.root.successor)+'\nCompleteness · '+r.completeness)
  text('rsComparison',pin?((JSON.stringify(pin.root)===JSON.stringify(r.root)?'Root views match':'Root views differ')+
   '\nPinned simulation · '+pin.resolution):'Pin the root data before switching examples.')
 }
 const options=(id,items)=>{
  const select=$(id),old=select.value
  select.innerHTML=items.map(x=>'<option value="'+x+'">'+x+'</option>').join('')||'<option value="">None</option>'
  select.value=items.includes(old)?old:items[0]||''
  select.disabled=!items.length
 }
 const ui=journalPanel('resolution','rs',start=>start(joint,held),r=>{
  $('rsMode').value=r.initial.mode
  options('rsChoice',r.pending);options('rsCopyChoice',r.copies)
  $('rsSplit').disabled=$('rsSend').disabled=!r.pending.length
  $('rsCopy').disabled=!r.pending.length||r.successor!==null
  $('rsExtra').disabled=!r.copies.length||r.successor===null
  $('rsInspectNext').disabled=r.successorEvent===null
  show(r)
  text('rsSummary',['Resolution · '+r.resolution,r.BECAUSE,'Active rule · '+r.initial.mode,
   'Pending · '+list(r.pending),'Copies · '+list(r.copies),'Late · '+list(r.late)].join('\n'))
  text('rsEarlier',r.atSuccessor?'Successor #'+r.successorEvent+'\nPending · '+list(r.atSuccessor.pending)+'\nCopies · '+list(r.atSuccessor.copies):'No successor yet')
  text('rsDetails',pretty(r.lateEvents))
  text('rsHistory',r.history.map((id,i)=>'#'+id+' '+r.events[id].kind+' · '+JSON.stringify(r.actions[i])).join('\n')||'Root request is open')
  return r.focus
 })
 ui.on('Pin',()=>{pin=ui.get();show(pin)})
 ui.on('Clear',()=>{pin=null;show(ui.get())})
 ui.on('InspectNext',()=>ui.inspect(ui.get().successorEvent))
 const mode=()=>({mode:$('rsMode').value})
 ui.on('Begin',()=>ui.start(mode()))
 ui.on('Replay',()=>ui.start(mode(),ui.get().actions))
 for(const [key,p,a] of [
  ['Ordered',joint,ordered],['Reverse',joint,[...held,left]],['Bypass',bypass,held],['Hidden',joint,hidden],['Late',joint,[...hidden,late]],
  ['Deep',joint,[split,{split:'rL'},{deliver:['rLL','A']},{deliver:['rLR','B']},{deliver:['rR','C']}]],
  ['Equal',joint,[split,left,{deliver:['rR','A']}]]
 ])ui.on(key,()=>ui.start(p,a))
 ui.on('Split',()=>ui.act({split:$('rsChoice').value},'Path split'))
 ui.on('Copy',()=>ui.act({copy:$('rsChoice').value},'Copy retained'))
 ui.on('Send',()=>ui.act({deliver:[$('rsChoice').value,$('rsData').value]},'Result received'))
 ui.on('Extra',()=>ui.act({late:[$('rsCopyChoice').value,$('rsData').value]},'Copy delivered'))
 ui.on('Deliver',()=>ui.act(json($('rsAction').value),'Action recorded'))
 ui.on('Outside',()=>ui.act({stale:json($('rsAction').value)},'Stale action'))
 return ui
}
