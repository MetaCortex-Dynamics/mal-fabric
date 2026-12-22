'use strict'
function createAnalyzeUI(){
 const example={rules:[['one','A','A','x'],['two','A','B','y'],['three','x','y','z']],batches:[['A','B']]}
 const ui=journalPanel('analyze','a',start=>start(example),r=>{
  const {config,timing:t,resources:s,waves:w,checks:c}=r
  $('aWorkers').value=String(config.workers);$('aDeadline').value=String(config.deadline);$('aCapacity').value=String(config.capacity)
  text('aSummary','Depth · '+t.depth+'\nSlots · '+t.slots+'\nDeadline · '+c.deadline+'\nRetention · '+c.capacity)
  text('aMetrics',['Retained · '+s.retained,'Peak live · '+s.peakLive,'Peak parallel · '+t.peakParallel,'Role reads · '+s.roleReads,'Distinct uses · '+s.distinctUses,'Max reads · '+s.maxRoleReads,'Max consumers · '+s.maxConsumers].join('\n'))
  text('aBinding',pretty(r.origin))
  const max=Math.max(s.peakLive,t.peakParallel,1)
  $('aChart').innerHTML=t.loads.map((n,i)=>'<div style="display:grid;grid-template-columns:40px 1fr 1fr;gap:8px;align-items:center;padding:3px"><strong>'+(i+1)+'</strong>'+[n,s.frontier[i]].map((v,k)=>'<div style="background:linear-gradient(to right,'+(k?'#f9dfad':'#a8dfce')+' '+(100*v/max)+'%,#edf2f5 0);padding:4px 7px;border-radius:4px">'+v+'</div>').join('')+'</div>').join('')||'No work'
  text('aWaves',w?w.batches.map(x=>'Batch '+(x.batch+1)+' · direct '+x.direct+' · lifted '+x.lifted+' · '+x.projection).join('\n')+'\nTies · '+w.ties.length+'\nOther founders · '+w.differentFounders.length:'Finite program inputs only')
  text('aFounders',w?pretty({ties:w.ties,differentFounders:w.differentFounders,batches:w.batches}):'No finite source')
  text('aBarriers',pretty(t.barriers))
 })
 ui.on('Draft',()=>ui.start(model.program))
 ui.on('Tie',()=>ui.start({rules:[['first','A','A','x'],['second','A','A','x']],batches:[['A']]}))
 ui.on('Route',()=>ui.start({rules:[['early','A','A','x'],['long','x','x','z'],['short','A','A','z']],batches:[['A']]}))
 ui.on('Apply',()=>ui.start(ui.get().initial,[{workers:Number($('aWorkers').value)},{deadline:Number($('aDeadline').value)},{capacity:Number($('aCapacity').value)}]))
 ui.on('Origin',()=>$('aSource').click())
 ui.on('Source',async()=>{
  const f=$('aSource').files[0]
  if(!f)return
  $('aSource').value=''
  if(f.size>4194304)throw Error('File exceeds 4 MiB')
  const data=json(await f.text())
  return ui.start({checkpoint:data?.checkpoint??data})
 },'onchange')
 return ui
}
