'use strict'
function createGroundingUI(){
 const program={roots:'DADDAA',mode:'pair'}
 const open=[{open:'2R'}],replies=s=>({reply:[1,s]})
 const demo=start=>start(program,[...open,replies('AB')])
 const ui=journalPanel('grounding','g',demo,r=>{
  const p=r.initial,t=r.pending
  $('gRoots').value=p.roots;$('gMode').value=p.mode
  $('gMarks').value=p.marks??'';$('gToggle').value=p.toggle??''
  const issued=r.events.filter(e=>e.kind==='birth').at(-1)
  const available=r.potential.map(u=>u.arm)
  $('gArm').innerHTML=available.map(z=>'<option>'+z+'</option>').join('')
  $('gArm').value=available[0]??''
  $('gOpen').disabled=!!t||!available.length||p.mode==='inlets'
  $('gSend').disabled=$('gStale').disabled=$('gCancel').disabled=!t
  $('gIssue').disabled=!!p.toggle||t?.offers.length!==1
  $('gStep').disabled=!!t||!!p.toggle||r.result!=='IF_THEN'
  $('gMin').disabled=!r.opening
  const proof=v=>p.mode==='inlets'?v.role+' #'+v.event+' '+v.from+'→'+v.to:v.map(x=>x.seat+'['+x.index+']').join(' + ')
  const show=o=>o.seat+' ← '+o.proofs.map(proof).join(' or ')
  const lines=[p.mode+' · '+r.births+' births · '+r.active.length+' active',
   r.result+' · '+r.BECAUSE,
   p.toggle?'NOT-SAME · '+p.toggle+' toggled · issue locked':'',
   r.opening?'Minimum '+r.opening.minimum+' marks · '+r.opening.ways+' placements\nUncovered at start · '+(r.opening.missing.join(' ')||'none'):'',
   t?[t.arm+' · own / site / link #'+t.parents.join(' / #'),'Row '+t.row.join(' ')+' · '+(t.required?'required '+t.required.join(' '):'distinct same-half pair'),
   ...t.arrivals.map((a,i)=>'#'+a.event+' '+a.seat+' · '+a.BECAUSE+' → '+(t.prefixes[i]||'waiting')),
   ...t.offers.map(show),t.founder!=null?'First support #'+t.founder:''].join('\n'):'',
   issued?'Latest birth #'+issued.id+' · '+issued.position+' → '+issued.detail.seat:'']
  text('gSummary',lines.filter(Boolean).join('\n'))
  text('gDetails',r.potential.map(x=>x.arm+' · #'+x.parents.join(' / #')+' · '+(x.offers.map(show).join(', ')||'waiting')).join('\n')||'No eligible arm')
  return t?.founder
 })
 ui.on('Begin',()=>{
  const mode=$('gMode').value,toggle=$('gToggle').value.trim()
  return ui.start({roots:$('gRoots').value.trim(),mode,...(mode==='inlets'?{marks:$('gMarks').value.trim()}:toggle?{toggle}:{})})
 })
 ui.on('Min',()=>ui.start({...ui.get().initial,marks:ui.get().opening.example}))
 ui.on('Delay',()=>ui.start({roots:'AAADADADAAAAAA',marks:'----C--C---C--',mode:'inlets'},[{step:168}]))
 ui.on('Sparse',()=>ui.start({roots:program.roots,mode:'inlets',marks:'C--C--'},[{step:1}]))
 ui.on('Full',()=>ui.start({...program,mode:'full'},[...open,replies('ADE')]))
 ui.on('Other',()=>ui.start(program,[...open,replies('DE')]))
 ui.on('Fault',()=>ui.start({...program,toggle:'AC'},[...open,replies('BDC')]))
 ui.on('Step',()=>ui.act({step:Number($('gCount').value)},'Rotating service'))
 ui.on('Open',()=>ui.act({open:$('gArm').value},'Activation opened'))
 for(const [key,d] of [['Send',0],['Stale',1]])ui.on(key,()=>ui.act({reply:[ui.get().pending.activation-d,$('gWord').value.trim()]},'Delivery recorded'))
 for(const [key,close] of [['Issue','issue'],['Cancel','cancel']])ui.on(key,()=>ui.act({close},'Activation closed'))
 return ui
}
