'use strict'
function createFidelityUI(){
 const program=(left='ABC',mode='shared',supports='')=>({mode,left:[...left],...(supports?{supports:[...supports]}:{})})
 const current=()=>program($('fdOrder').value.trim().toUpperCase(),$('fdMode').value,$('fdSupports').value.trim().toUpperCase())
 const de={end:'direct'},le={end:'left'},direct=[1,2,3].map(direct=>({direct})),left=[1,2,3,4,5,6].map(left=>({left}))
 const ordered=n=>[...direct,...left.slice(0,n)],complete=[...ordered(3),de,le]
 const late=[le,de,direct[2],left[2],direct[1],left[0],direct[0]]
 let pin
 function render(r){
  text('fdSummary',['Rule · '+r.initial.mode,'Local · '+r.local,'Completion · '+r.completion,r.BECAUSE].join('\n'))
  text('fdComparison',!pin?'Pin a local event view before changing examples.':
    (pin.initial.mode===r.initial.mode&&JSON.stringify(pin.view)===JSON.stringify(r.view)?'Local event views match':'Local event views differ')+
    '\nPinned observer · '+pin.observer)
 }
 const ui=journalPanel('fidelity','fd',start=>start(program(),late),r=>{
  $('fdMode').value=r.initial.mode
  $('fdOrder').value=r.initial.left.join('')
  $('fdSupports').value=r.initial.supports?.join('')||''
  for(let i=1;i<=6;i++)$('fdL'+i).disabled=i>r.initial.left.length
  render(r)
  text('fdView',r.view.map(x=>[x.side,x.kind,x.status,...x.decisions].join(' · ')).join('\n')||'No deliveries yet')
  text('fdObserver','Observer · '+r.observer+'\n'+r.genealogy)
  text('fdPairs',r.grounds.map(g=>'#'+g.event+' '+g.kind+' · '+g.labels.map(n=>n??'end').join(' + ')).join('\n')||'No joint comparison yet')
  text('fdPending',['direct','left'].map(side=>side+' pending · '+(r.pending[side].join(', ')||'none')+
    '\nMissing · '+(r.missing[side].join(', ')||'none')).join('\n\n'))
  text('fdHistory',r.history.map(h=>{
   const e=r.events[h.delivery]
   return '#'+e.id+' '+e.kind+' · '+e.detail.side+' '+e.detail.slot+(h.formed.length?' → #'+h.formed.join(', #'):'')
  }).join('\n')||'No deliveries')
  text('fdDetails',pretty(r.grounds))
  return r.mismatch??r.grounds.find(x=>x.kind.endsWith('mismatch'))?.event??r.focus
 })
 ui.on('Pin',()=>{pin=ui.get();render(pin)})
 ui.on('Clear',()=>{pin=null;render(ui.get())})
 ui.on('Begin',()=>ui.start(current()))
 ui.on('Replay',()=>ui.start(current(),ui.get().actions))
 for(const [key,p,actions] of [
  ['Clean',program(),complete],['Cross',program('ACB'),complete],['Anonymous',program('ACB','anonymous'),complete],
  ['Hidden',program('ACB','shared','ABC'),complete],['Spurious',program('ABC','shared','ACB'),complete],
  ['Short',program('AB'),[...ordered(2),de]],['Extra',program('ABCA'),[...ordered(4),le]],['Open',program(),ordered(3)]
 ])ui.on(key,()=>ui.start(p,actions))
 for(const [prefix,actions] of [['D',direct],['L',left]])actions.forEach((a,i)=>ui.on(prefix+(i+1),()=>ui.act(a,'Item delivered')))
 ui.on('DE',()=>ui.act(de,'Direct end delivered'))
 ui.on('LE',()=>ui.act(le,'Left end delivered'))
 ui.on('Deliver',()=>ui.act(json($('fdAction').value),'Delivery recorded'))
 ui.on('Outside',()=>ui.act({stale:json($('fdAction').value)},'Stale delivery'))
 return ui
}
