'use strict'
function createArrivalsUI(){
 const demo=async start=>{
  const r=await ask(cmd('joint',{config:{pairs:['DA','DD','AA'],policy:'first',ground:'C'},actions:[{step:15}]}))
  return start({checkpoint:r.checkpoint},[{birth:20}])
 }
 const ui=journalPanel('arrivals','v',demo,r=>{
  $('vRead').disabled=r.mode!=='joint'||r.focus==null
  $('vOne').disabled=$('vMeet').disabled=r.mode!=='ring'
  $('vStep').disabled=r.mode!=='local'
  if(r.mode==='ring'){
   text('vSummary','Ring · '+r.ring+'\nReady sites · '+(r.ready.join(', ')||'none'))
   $('vSite').value=String(r.ready[0]??0)
   text('vDetails',r.holdings.map((h,i)=>'Link '+i+' · side '+h.position+' ← #'+h.event).join('\n'))
  }else if(r.mode==='local'){
   text('vSummary','Local sequence · '+r.count+' actions\nNext · '+(r.ready.length?r.ready[0].join(' / '):'stalled'))
   text('vDetails',r.heads.map((id,i)=>'Arm '+i+' · '+r.events[id].detail.seat+' #'+id+' · observations '+r.observations[i].map(x=>x??'—').join(' / ')).join('\n'))
  }else{
   const x=r.entrance
   $('vBirth').value=String(r.focus??0)
   text('vSummary',['Attribution · '+r.attribution,'Retirement · '+r.retirement,r.reason,
    x?'Birth '+r.focus+' · '+x.parents.join(', ')+'\nEntrance '+x.from+' → '+x.to+' · supplier '+(x.prior??'ground')+
    '\nActual · '+x.actual+'\nInlet · '+x.inlet.join(', ')+'\nPooled · '+x.pooled.length+' offers\nOne ground · '+x.one.length+' offers\nTwo grounds · '+x.two.join(', '):''].filter(Boolean).join('\n'))
   text('vDetails',pretty({entrances:x?.routes,latestOnlyMisses:r.losses,held:r.held,released:r.released,active:r.active,bound:r.bound,window:r.slots,receipt:r.receipt}))
   if(x)return r.focus
  }
 })
 ui.on('Current',async()=>{await jointUI.open();await ui.start({checkpoint:jointUI.checkpoint()})})
 ui.on('Import',()=>$('vSource').click())
 ui.on('Source',async()=>{
  const f=$('vSource').files[0];if(!f)return
  $('vSource').value=''
  if(f.size>4194304)throw Error('File exceeds 4 MiB')
  const x=json(await f.text());return ui.start({checkpoint:x?.checkpoint??x})
 },'onchange')
 ui.on('Read',()=>ui.act({birth:Number($('vBirth').value)},'Birth selected'))
 ui.on('Square',()=>ui.start({ring:'0101'},[0,2,1,3].map(meet=>({meet}))))
 ui.on('Start',()=>ui.start({ring:$('vRing').value}))
 ui.on('Meet',()=>ui.act({meet:Number($('vSite').value)},'Both participants moved'))
 ui.on('One',()=>ui.act({single:[Number($('vSite').value),'left']},'Unilateral control'))
 ui.on('Local',()=>ui.start({local:[4,10,14,0]},[{step:67}]))
 ui.on('Begin',()=>ui.start({local:json($('vConfig').value)}))
 ui.on('Step',()=>ui.act({step:1},'Local control advanced'))
 return ui
}
