'use strict'
function createAllocationUI(){
 const joint={mode:'joint',value:'A'},partial={mode:'partial',value:'A'}
const fa={finish:'a'},fb={finish:'b'},fc={finish:'c'},ready=[fa,fb,fc],waiting=[fb,fa]
const take=(s,k)=>({take:[s,k]}),join=(s,order='abc')=>({join:[s,...order]})
const first=[...ready,take('left','a')],split=[...first,take('right','b'),take('left','c')],single=[...first,take('left','b'),take('left','c')]
const reverse=[...ready,join('right','cba')]

 let branch
 const list=xs=>xs.join(', ')||'none'
 const ui=journalPanel('allocation','al',start=>start(joint,ready),q=>{
  $('alMode').value=q.initial.mode
  $('alData').value=q.initial.value
  $('alCompare').disabled=q.ready.length!==3||q.actions.length+(q.initial.mode==='joint'?1:3)>256
  for(const key of ['Base','Left','Right'])$('al'+key).disabled=!branch
  for(const key of ['Left','Right']){
   $('alJoin'+key).disabled=q.initial.mode!=='joint'
   $('alTake'+key).disabled=q.initial.mode!=='partial'
  }
  if(!branch)text('alComparison','No comparison saved')
  text('alSummary',['Allocation · '+q.allocation,q.BECAUSE,'Served · '+(q.winner||'none'),'Pending · '+list(q.pending),
   'Possible future winners · '+list(q.possible),'Priority · '+q.priority].join('\n'))
  text('alNow',['Waiting duties · '+list(q.unfinished),'Ready · '+list(q.ready),
   ...['left','right'].map(side=>side+' · '+['B','F','R'].map((t,n)=>t+' '+(q.held[side][n]||'–')).join(' / '))].join('\n'))
  text('alRoot','Result · '+JSON.stringify(q.value)+'\nNext work · '+JSON.stringify(q.successor)+'\nCompleteness · '+q.completeness)
  text('alDetails',pretty({results:q.results,available:q.alternatives,requestEvents:q.requestEvents}))
  $('alInspectNext').disabled=q.successorEvent===null
  $('alInspectSplit').disabled=q.splitAt===null
  text('alHistory',q.history.map((ids,n)=>JSON.stringify(q.actions[n])+'\n'+ids.map(k=>'#'+k+' '+q.events[k].kind).join(' · ')).join('\n')||'Three productive duties outstanding')
  return q.focus
 })
 const order=()=>$('alOrder').value||'abc'
 ui.on('Compare',async()=>{
  const q=ui.get(),Base=q.checkpoint,word=order()
  async function fork(side){
   const actions=q.initial.mode==='joint'?[join(side,word)]:[...word].map(k=>take(side,k))
   return (await ask(cmd('allocationResume',{checkpoint:Base,actions}))).checkpoint
  }
  const [Left,Right]=await Promise.all([fork('left'),fork('right')])
  if(q!==ui.get())return
  branch={Base,Left,Right}
  for(const k of Object.keys(branch))$('al'+k).disabled=false
  text('alComparison',['Saved '+q.initial.mode+' cut · '+word,'Base · '+Base.receipt,
    ...[Left,Right].map(c=>c.winner+' served · '+c.receipt),
    JSON.stringify(Left.root)===JSON.stringify(Right.root)?'Root views match':'Root views differ'].join('\n'))
 })
 for(const key of ['Base','Left','Right'])ui.on(key,()=>ui.restore(branch[key]))
 ui.on('InspectNext',()=>ui.inspect(ui.get().successorEvent))
 ui.on('InspectSplit',()=>ui.inspect(ui.get().splitAt))
 const current=()=>({mode:$('alMode').value,value:$('alData').value})
 ui.on('Begin',()=>ui.start(current()))
 ui.on('Replay',()=>ui.start(current(),ui.get().actions))
 for(const [key,p,actions] of [['Held',joint,waiting],['First',partial,first],['Split',partial,split],['Single',partial,single],['Reverse',joint,reverse]])ui.on(key,()=>ui.start(p,actions))
 for(const d of 'abc')ui.on('Finish'+d.toUpperCase(),()=>ui.act({finish:d},'Action recorded'))
 for(const s of ['Left','Right']){
  ui.on('Join'+s,()=>ui.act(join(s.toLowerCase(),order()),'Joint receipt attempted'))
  ui.on('Take'+s,()=>ui.act(take(s.toLowerCase(),$('alDonor').value||'a'),'Partial take attempted'))
 }
 ui.on('Deliver',()=>ui.act(json($('alAction').value),'Action recorded'))
 ui.on('Outside',()=>ui.act({stale:json($('alAction').value)},'Stale action'))
 return ui
}
