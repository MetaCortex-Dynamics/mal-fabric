'use strict'
function createDelegationUI(){
 const request={request:'right'},sponsor={sponsor:'left'},join={join:'source'},emit={emit:'source'}
 const forward={forward:'left'},cut={withdraw:'joined'},remove={withdraw:'forward'}
 const pending=[request,sponsor],joined=[...pending,join]
 let pinned,fork
 const list=xs=>xs.join(', ')||'none'
 const local=events=>events.map(e=>e.kind).join(' → ')
 const paint=r=>{
  text('dgSource','Completeness · '+r.completeness+'\n'+local(r.source))
  text('dgHolder',local(r.holder))
  text('dgComparison',!pinned?'Pin a source view to compare.':
    (local(pinned.source)===local(r.source)?'Source views match':'Source views differ')+
    '\nPinned necessity · '+pinned.necessity)
 }
 const ui=journalPanel('delegation','dg',start=>start({},pending),r=>{
  paint(r)
  const ref=k=>k===null?'none':'#'+k
  text('dgSummary',['Necessity · '+r.necessity,r.BECAUSE,'Left · '+list(r.left),'Right · '+list(r.right),
   'Petition · '+ref(r.pending.petition)+' / sponsor · '+ref(r.pending.sponsor),
   'Joined · '+ref(r.active.joined)+' / forward · '+ref(r.active.forward)].join('\n'))
  text('dgPaths',r.paths.map((p,i)=>'Emission '+(i+1)+' · '+list(p)+' · right '+ref(r.deliveries[i].right)).join('\n')||'No emissions yet')
  text('dgHistory',r.history.map((id,i)=>{
   const action=r.actions[i]
   return '#'+id+' · '+JSON.stringify(action)+' · '+r.events[id].kind
  }).join('\n')||'No actions yet')
  text('dgDetails',pretty({deliveries:r.deliveries,probe:r.probe}))
  $('dgProbe').disabled=r.actions.length>254
  return r.focus
 })
 ui.on('Pin',()=>{pinned=ui.get();paint(pinned)})
 ui.on('Clear',()=>{pinned=null;paint(ui.get())})
 ui.on('Probe',async()=>{
  const saved=ui.get().checkpoint
  const branch=actions=>ask(cmd('delegationResume',{checkpoint:saved,actions}))
  const baseline=await branch([emit]),without=await branch([cut,emit])
  fork={Baseline:baseline.checkpoint,Without:without.checkpoint,Restore:saved}
  const line=(name,x)=>name+' · left '+x.left.at(-1)+' / right '+list(x.paths.at(-1))+'\n'+x.receipt
  text('dgFork',['Saved fork · '+saved.actions.length+' actions',saved.receipt,line('Baseline',baseline),line('Without joined',without)].join('\n'))
  for(const key of Object.keys(fork))$('dg'+key).disabled=false
 })
 for(const key of ['Baseline','Without','Restore'])ui.on(key,()=>ui.restore(fork[key]))
 for(const [key,actions] of Object.entries({
  Begin:[],Regular:[...joined,emit,emit],Double:[...joined,forward,emit,emit],ForwardOnly:[forward,emit,emit],
  Withdraw:[...joined,emit,cut,emit],Fresh:[...joined,emit,cut,...joined,emit],
  Control:[emit,...joined,emit,forward,emit,cut,emit,remove,emit],Stale:[...pending,{stale:join},emit]
 }))ui.on(key,()=>ui.start({},actions))
 for(const [key,a] of Object.entries({Ask:request,Sponsor:sponsor,Join:join,Emit:emit,Forward:forward,Cut:cut,Remove:remove}))ui.on(key,()=>ui.act(a,'Action recorded'))
 ui.on('Deliver',()=>ui.act(json($('dgAction').value),'Action recorded'))
 ui.on('Outside',()=>ui.act({stale:json($('dgAction').value)},'Stale action'))
 return ui
}
