'use strict'
function journalPanel(name,prefix,example,paint){
 const el=k=>$(prefix+k)
 const on=(k,fn,mode)=>bind(prefix+k,fn,mode)
 let run,proof,busy=0,seq=0
 const get=()=>run
 async function inspect(id){
  const ticket=++seq
  const t=await ask(cmd(name+'Trace',{checkpoint:run.checkpoint,id}))
  if(ticket!==seq)return
  proof=t;el('Event').value=String(id)
  const event=run.events[id]
  el('Parents').innerHTML=event.parents.map((p,i)=>'<button data-parent="'+p+'">'+event.roles[i]+' #'+p+'</button>').join('')
  el('Trace').textContent=pretty(t.witnesses.find(w=>w.WHAT===id))
  el('Ancestry').textContent=t.events.map(e=>'#'+e.id+' '+e.kind+' '+e.position+' ← '+e.parents.join(' · ')).join('\n')
 }
 async function apply(q,note){
  if(busy)return
  busy=1
  try{
   const next=await ask(q)
   run=next
   el('Receipt').textContent=run.receipt
   el('Event').innerHTML=run.events.slice().reverse().map(e=>'<option value="'+e.id+'">#'+e.id+' · '+e.kind+' · '+e.position+'</option>').join('')
   const focus=paint(run)
   el('Event').disabled=el('Proof').disabled=!run.events.length
   if(run.events.length)await inspect(focus??run.events.at(-1).id)
   else{
    seq++;proof=undefined;el('Parents').innerHTML=''
    el('Trace').textContent='No occurrences';el('Ancestry').textContent=''
   }
   if(view===name)msg(note+' · '+run.actions.length+' actions · '+run.events.length+' records')
  }finally{busy=0}
 }
 const start=(program,actions=[])=>apply(cmd(name,{program,actions}),'New workspace')
 const request=()=>cmd(name+'Resume',{checkpoint:run.checkpoint,actions:[]})
 const act=(a,note)=>apply({...request(),actions:[a]},note)
 const open=()=>run?msg('Active '+name+' workspace · '+run.events.length+' records'):example(start)
 async function restore(checkpoint){
  await apply(cmd(name+'Resume',{checkpoint}),'Verified checkpoint')
  if(view!==name)await tab(name)
 }
 on('Event',()=>inspect(Number(el('Event').value)),'onchange')
 on('Parents',e=>{
  const n=e.target.closest('[data-parent]')?.dataset.parent
  if(n!=null&&!busy)return inspect(Number(n))
 })
 on('Verify',async()=>{
  const result=await ask(cmd(name+'Verify',{checkpoint:run.checkpoint,...(proof?{proof}:{})}))
  msg(result.verdict+' · verified '+name+(result.traceId==null?' checkpoint':' trace #'+result.traceId))
 })
 on('Save',()=>save(run.checkpoint,name+'-workspace'))
 on('Proof',()=>save(proof,name+'-trace'))
 on('Request',()=>save(request(),name+'-request'))
 on('Inspect',()=>{prepare(request());return tab('agent')})
 on('Load',()=>el('File').click())
 on('File',async()=>{
  const f=el('File').files[0];if(!f)return
  el('File').value=''
  if(f.size>4194304)throw Error('File exceeds 4 MiB')
  const x=json(await f.text())
  return restore(x?.checkpoint??x)
 },'onchange')
 on('Demo',()=>example(start))
 return {open,restore,start,act,on,get,inspect}
}
