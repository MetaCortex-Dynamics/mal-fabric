'use strict'
function createDistinctionUI(){
 const program={roots:'DADDAA',mode:'hybrid'}
 const open={open:'2R'},reply=word=>({reply:[1,word]}),transfer={schedule:[1,2,4,2,1,1]}
 const demo=start=>start(program,[open,reply('AB')])
 const ui=journalPanel('distinction','dx',demo,r=>{
  const p=r.initial,t=r.pending,changed=r.contract==='NOT-SAME'
  $('dxRoots').value=p.roots;$('dxMode').value=p.mode
  $('dxProbe').value=t?.probe??'';$('dxToggle').value=p.toggle??''
  const available=r.potential.map(u=>u.arm)
  $('dxArm').innerHTML=available.map(z=>'<option>'+z+'</option>').join('')
  $('dxArm').value=available[0]??''
  $('dxOpen').disabled=!!t||!available.length
  $('dxSend').disabled=$('dxStale').disabled=$('dxCancel').disabled=!t
  $('dxIssue').disabled=changed||t?.offers.length!==1
  $('dxStep').disabled=!!t||changed||r.result!=='IF_THEN'
  const show=o=>o.seat+' ← '+o.proofs.map(v=>v.positions.join(' + ')+' ['+v.indices.join(', ')+']').join(' or ')
  const gate=t=>t.required?'Cold · cover '+(t.required.join(' and ')||'empty set'):'Warm · '+(t.inlets.map(([role,p,q])=>role+' '+p+' → '+q).join(' or ')||'no inlet')
  const lines=[p.mode+' · '+r.births+' births ('+r.cold+' cold, '+r.warm+' warm)',
   r.result+' · '+r.BECAUSE,
   changed?'NOT-SAME · '+[p.toggle,t?.probe].filter(Boolean).join(' ')+' · issue locked':'',
   t?[t.arm+' · own / site / link #'+t.parents.join(' / #'),gate(t),
    'Row '+t.row.join(' ')+' · '+t.trials+' pair trials including self',
    ...t.arrivals.map((a,i)=>'#'+a.event+' '+a.seat+' · '+a.BECAUSE+' → '+(t.prefixes[i]||'waiting')),
    ...t.offers.map(show),t.founder!=null?'First support #'+t.founder:''].join('\n'):'']
  text('dxSummary',lines.filter(Boolean).join('\n'))
  text('dxDetails',r.potential.map(x=>x.arm+' '+x.gate+' · #'+x.parents.join(' / #')+' · '+(x.offers.map(show).join(', ')||'waiting')).join('\n')||'No eligible arm')
  return t?.founder
 })
 ui.on('Begin',()=>{
  const toggle=$('dxToggle').value.trim()
  return ui.start({roots:$('dxRoots').value.trim(),mode:$('dxMode').value,...(toggle?{toggle}:{})})
 })
 ui.on('Repeat',()=>ui.start(program,[open,reply('AAA')]))
 ui.on('Drop',()=>ui.start(program,[{probe:['2R','dropC']},reply('A')]))
 ui.on('Scope',()=>ui.start(program,[open,reply('A'),{reply:[0,'B']}]))
 ui.on('Pool',()=>ui.start(program,[{probe:['2R','pool']},reply('A'),{reply:[0,'B']}]))
 for(const [key,mode] of [['Warm','hybrid'],['Self','self']])ui.on(key,()=>ui.start({...program,mode},[transfer,{open:'2L'},reply('AB')]))
 ui.on('Collapse',()=>ui.start(program,[transfer,{probe:['2L','collapse']},reply('A')]))
 ui.on('Step',()=>ui.act({step:Number($('dxCount').value)},'Rotating service'))
 ui.on('Open',()=>{
  const arm=$('dxArm').value,probe=$('dxProbe').value.trim()
  return ui.act(probe?{probe:[arm,probe]}:{open:arm},'Activation opened')
 })
 for(const [key,d] of [['Send',0],['Stale',1]])ui.on(key,()=>ui.act({reply:[ui.get().pending.activation-d,$('dxWord').value.trim()]},'Delivery recorded'))
 for(const [key,close] of [['Issue','issue'],['Cancel','cancel']])ui.on(key,()=>ui.act({close},'Activation closed'))
 return ui
}
