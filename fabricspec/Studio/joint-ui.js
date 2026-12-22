'use strict'
function createJointUI(){
 let current,pinned,selected,trace,busy=0,revision=0
 const prior=[]
 const initial={pairs:['AA','AD','AA'],policy:'first',ground:'C'}
 const different=e=>e.parents.length&&e.parents[1]!==e.latestSite
 const event=id=>current.events.find(e=>e.id===id)
 const offer=()=>current.offers.find(e=>String(e.id)===$('jOffer').value)
 const request=()=>cmd('joint',{checkpoint:current.checkpoint,actions:[]})
 const status=note=>{
  if(view==='joint')msg([note,current.config.pairs.join(' '),'work order '+current.config.policy,'ground '+current.config.ground,current.state].filter(Boolean).join('  ·  '))
 }
 const label=e=>e.arm+' '+e.seat+' #'+e.id
 const jump=(e,content)=>'<button data-birth="'+e.id+'">'+content+'</button>'
 async function inspect(id,remember=1){
  const e=event(id)
  if(!e)throw Error('Occurrence not found')
  const ticket=++revision
  const result=await ask(cmd('jointTrace',{checkpoint:current.checkpoint,id}))
  if(ticket!==revision)return
  if(remember&&selected!=null&&selected!==id)prior.push(selected)
  selected=id;trace=result
  const isChild=e.parents.length>0
  text('jSelected',(isChild?'Birth ':'Root ')+id+' · '+e.arm+' '+e.seat)
  text('jVia',e.via)
  text('jFrom',e.repeatOf!=null?'Repeated from birth '+e.repeatOf:isChild?'Binding '+e.offer+' · ordered parents':'Initial occurrence · no parents')
  $('jParents').innerHTML=e.parents.map((n,k)=>jump(event(n),'<strong>'+['Own','Site','Link'][k]+'</strong>'+label(event(n)))).join('')
  $('jSite').setAttribute('data-differ',different(e)?'1':'0')
  text('jSite',isChild?'Actual site #'+e.parents[1]+' · latest at birth #'+e.latestSite+(different(e)?' · earlier occurrence received':''):'Site comparison starts with a received child.')
  const view=current.retirement,step=view.steps?.find(s=>s.birth===id)
  const detail=view.verdict!=='IF_THEN'?view.verdict+' · '+(view.reason||'Reference comparison differs'):
    !step?'Root · recorded in the journal':(step.released.length?'Children #'+step.children.join(' and #')+' permit release of #'+step.released.join(' and #'):'Waiting for the paired child · keep both parents')+' · '+step.active.length+' active of '+view.bound
  text('jRetirement',detail+' · journal retained')
  $('jRepeat').disabled=!isChild||!current.remaining
  $('jBack').disabled=!prior.length
  text('jControl',e.repeatOf!=null?'Additional birth from #'+e.repeatOf+' · reusing the original binding.':'Negative control · repeat reuses the actual binding and adds a new birth.')
  text('jProof',pretty(result.witnesses.find(w=>w.WHAT===id)))
  text('jAncestryTitle','Ordered ancestry · '+result.events.length+' occurrences')
  $('jAncestry').innerHTML=result.events.map(x=>jump(x,label(x))).join('')
  $('jEvents').innerHTML=current.events.slice().reverse().map(x=>
   '<button data-birth="'+x.id+'" aria-pressed="'+(x.id===id)+'"><span>'+x.id+'</span><span>'+x.arm+'</span><strong>'+x.seat+'</strong><span>'+x.via+
   (different(x)?' <em>earlier site</em>':'')+(x.repeatOf!=null?' <em>repeat</em>':'')+'</span></button>').join('')
 }
 function binding(){
  const o=offer()
  $('jHold').disabled=!o
  $('jFire').disabled=!o||!!o.held||!current.remaining
  text('jHold',o?.held?'Release':'Hold')
  text('jContact',o?'Own #'+o.parents[0]+' · site #'+o.parents[1]+' · link #'+o.parents[2]:'No bindings offered')
 }
 async function paint(oldOffer,focus){
  const {config,events,offers,state,remaining,checkpoint}=current
  const held=offers.filter(x=>x.held).length
  const latest=new Map()
  for(const e of events)latest.set(e.arm,e)
  const roots=events.filter(e=>!e.parents.length)
  $('jRing').innerHTML=config.pairs.map((p,i)=>'<span class="joint-pair">'+roots.slice(i*2,i*2+2).map(root=>{
   const e=latest.get(root.arm)
   return jump(e,label(e))
  }).join('')+'</span>').join('')
  text('jReceipt',checkpoint.receipt)
  text('jState',state)
  text('jBalance',(events.length-roots.length)+' births · '+remaining+' remaining of 256')
  text('jTotal',events.length+' events')
  for(const key of ['jStep','jBulk'])$(key).disabled=state!=='ready'
  $('jDifferent').disabled=!events.some(different)
  text('jQueue',offers.length+' bindings · '+held+' held')
  $('jOffer').innerHTML=offers.map(o=>'<option value="'+o.id+'">#'+o.id+' · '+o.arm+' '+o.seat+' · '+o.via+(o.held?' · held':'')+'</option>').join('')||'<option value="">No offers</option>'
  $('jOffer').disabled=!offers.length
  $('jOffer').value=String((offers.find(o=>o.id===oldOffer)??offers[0])?.id??'')
  binding()
  prior.length=0
  selected=null
  await inspect(focus??events.at(-1).id,0)
 }
 async function apply(args,note,focus,reset=0){
  if(busy)return
  busy=1
  try{
   const oldOffer=!reset&&current?offer()?.id:undefined
   const next=await ask(cmd('joint',args))
   next.retirement=await ask(cmd('jointRetirement',{checkpoint:next.checkpoint}))
   current=next
   if(reset){
    $('jPairs').value=next.config.pairs.join(' ')
    $('jPolicy').value=next.config.policy
    $('jGround').value=next.config.ground
   }
   await paint(oldOffer,focus)
   status(note)
  }finally{busy=0}
 }
 async function open(){
  if(!current)return apply({config:initial,actions:[]},'Grounded ring',undefined,1)
  status('Joint workspace')
 }
 async function restore(checkpoint){
  await apply({checkpoint,actions:[]},'Replayed checkpoint',undefined,1)
  if(view!=='joint')await tab('joint')
 }
 function action(change,focus){
  if(!current||busy)return
  return apply({checkpoint:current.checkpoint,actions:[change]},'Run updated',focus)
 }
 bind('jStart',()=>apply({config:{pairs:$('jPairs').value.trim().toUpperCase().split(/[ ,]+/),policy:$('jPolicy').value,ground:$('jGround').value},actions:[]},'Started new ring',undefined,1))
 bind('jDemo',()=>apply({config:{pairs:['DA','DD','AA'],policy:'first',ground:'C'},actions:[{step:33}]},'Compare the actual site with the latest site at birth',37,1))
 bind('jStep',()=>action({step:1}))
 bind('jBulk',()=>action({step:Number($('jCount').value)}))
 bind('jOffer',binding,'onchange')
 bind('jHold',()=>{const o=offer();if(o)return action(o.held?{release:o.id}:{hold:o.id},selected)})
 bind('jFire',()=>{const o=offer();if(o)return action({fire:o.id})})
 bind('jRepeat',()=>action({repeat:selected}))
 bind('jPin',()=>{
  pinned=current.checkpoint
  $('jReopen').disabled=false
  text('jPinned','Pinned · '+pinned.events.length+' events · '+pinned.receipt.slice(0,14)+' · in this tab')
 })
 bind('jReopen',()=>pinned&&restore(pinned))
 bind('jSave',()=>save(current.checkpoint,'joint-'+current.checkpoint.receipt.slice(0,12)))
 bind('jTraceSave',()=>save(trace,'joint-trace-'+selected))
 async function verify(proof){
  const checked=current
  const report=await ask(cmd('jointVerify',{checkpoint:current.checkpoint,proof}))
  if(current===checked)status(report.verdict+' · verified trace #'+report.traceId)
 }
 bind('jVerify',()=>verify(trace))
 bind('jTraceLoad',()=>$('jTraceFile').click())
 bind('jTraceFile',async()=>{
  const file=$('jTraceFile').files[0]
  if(!file)return
  $('jTraceFile').value=''
  if(file.size>4194304)throw Error('File exceeds 4 MiB')
  const before=current,x=json(await file.text())
  if(before===current)await verify(x)
 },'onchange')
 bind('jRequest',()=>save(request(),'joint-request'))
 bind('jInspect',()=>{prepare(request());return tab('agent')})
 bind('jLoad',()=>$('jFile').click())
 bind('jFile',async()=>{
  const file=$('jFile').files[0]
  if(!file)return
  $('jFile').value=''
  if(file.size>4194304)throw Error('File exceeds 4 MiB')
  const before=current,x=json(await file.text())
  if(before===current)await restore(x?.checkpoint??x)
 },'onchange')
 const visit=id=>{if(!busy&&id!=null)return inspect(id)}
 for(const key of ['jParents','jRing','jEvents','jAncestry'])bind(key,e=>{
  const id=e.target.closest('[data-birth]')?.dataset.birth
  if(id!=null)return visit(Number(id))
 })
 bind('jDifferent',()=>{
  const choices=current.events.filter(different)
  return visit((choices.find(e=>e.id>selected)??choices[0])?.id)
 })
 bind('jNewest',()=>visit(current.events.at(-1).id))
 bind('jBack',()=>{if(!busy&&prior.length)return inspect(prior.pop(),0)})
 return {open,restore,checkpoint:()=>current?.checkpoint}
}
