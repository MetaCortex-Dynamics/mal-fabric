'use strict'
const $=id=>document.getElementById(id),text=(id,x)=>$(id).textContent=x,pretty=x=>JSON.stringify(x,null,2)
const msg=(s,bad=0)=>{text('status',s);$('status').className=bad?'note error':'note'}
const bind=(id,fn,event='onclick')=>$(id)[event]=async e=>{try{await fn(e)}catch(err){msg(err.message,1)}}
const json=x=>{try{return JSON.parse(x)}catch{throw Error('JSON could not be read. The current program is unchanged.')}}
function check(r){if(r.verdict==='NO')throw Error(r.issue+' · '+r.at);return r}
const ask=async q=>check(await dispatch(q))
const past=[],future=[]
let model,base,selected,focused,ancestry=0,last,cursor=0,view='edit'
const cmd=(op,props={})=>({v:2,op,...props})
const run=p=>ask(cmd('run',{program:p}))
const proposed=remove=>cmd('propose',{program:model.program,base:model.key,name:$('name').value,row:remove?null:['name','left','right','head'].map(i=>$(i).value||null)})
const returnQ=()=>cmd('returns',{pairs:[...('LMR')].map(k=>$(k).value),mode:$('mode').value,order:$('order').value})
function selectRule(id){
 selected=id
 const row=model.program.rules.find(r=>r[0]===id)||['','','','']
 ;['name','left','right','head'].forEach((k,i)=>$(k).value=row[i]??'')
 $('name').readOnly=!!id;$('withdraw').disabled=!id;text('formTitle',id?'Edit relationship':'Create relationship')
 rules()
}
function rules(){
 const s=$('search').value.toLowerCase()
 const choices=model.program.rules.filter(r=>r.join(' ').toLowerCase().includes(s))
 text('ruleCount','Rules · '+choices.length)
 $('rules').innerHTML=choices.map(([n,l,r,h])=>'<button data-rule="'+n+'" aria-pressed="'+(n===selected)+'">'+n+'<small>'+(l??'□')+' + '+(r??'□')+' → '+(h??'□')+'</small></button>').join('')||'<p>No matching rules</p>'
}
function illustration(e){
 if(!e){$('diagram').innerHTML='';text('origin','Waiting');text('focus','Select an occurrence or change the inputs.');return}
 text('origin','Event '+e.id);text('focus',e.position+' ← '+e.producer+(e.parents.length?' · parents '+e.parents.join(', '):' · external input'))
 const node=(v,x,y,role,fill,fg)=>'<g role="button" tabindex="0" aria-label="'+role+' '+v.position+'" data-event="'+v.id+'"><title>'+v.position+' · '+v.producer+'</title><rect x="'+x+'" y="'+y+'" width="170" height="58" rx="9" fill="'+fill+'" stroke="#81aba5"/><text x="'+(x+12)+'" y="'+(y+21)+'" fill="'+fg+'" font-size="12">'+role+' · '+v.id+'</text><text x="'+(x+12)+'" y="'+(y+42)+'" fill="'+fg+'" font-size="14" font-weight="600">'+(v.position.length>20?v.position.slice(0,18)+'…':v.position)+'</text></g>'
 let buf='<svg viewBox="0 0 490 164" aria-label="Ordered parent occurrences and their result">'
 if(e.parents.length){
  buf+='<path d="M186 39 C248 39 241 82 295 82 M186 125 C248 125 241 82 295 82" stroke="#34847c" stroke-width="2" fill="none"/><path d="M291 77 L301 82 L291 87Z" fill="#34847c"/>'
  e.parents.forEach((id,i)=>buf+=node(model.events[id],16,10+86*i,i?'Right':'Left','#ffffff','#1a3041'))
 }
 $('diagram').innerHTML=buf+node(e,e.parents.length?302:160,53,e.parents.length?'Result':'Source','#135c58','white')+'</svg>'
}
async function show(id,select=1){
 const tick=++cursor,ev=model.events[id];focused=ev?.id
 if(select&&ev&&ev.producer!=='input')selectRule(ev.producer)
 illustration(ev)
 const proof=ev?await ask(cmd('uses',{program:model.program,id})):null
 const slice=ancestry&&proof?proof.events:model.events
 if(tick!==cursor)return
 text('witness',proof?proof.witnesses.map(w=>{
  const t=w.WHENCE,b=t.BECAUSE
  const use=Array.isArray(b.why_F)?b.why_F.map(x=>x.receiver+' ['+x.event+'] '+x.role).join(', '):'selected result'
  return '['+w.WHAT+'] '+t.WHERE+' ← '+t.WHICH.producer+' ('+t.WHICH.ordered.map(x=>x.role+' '+x.event).join(', ')+') · batch '+(t.WHEN.batch+1)+'\n  BECAUSE → '+use
 }).join('\n')+'\nFOR-WHAT → '+(model.program.purpose||'MAYBE · no purpose supplied'):'No event selected. The rule may still be waiting.')
 $('traceSave').disabled=!proof
 $('withdrawInput').disabled=ev?.producer!=='input'
 $('uses').innerHTML=proof?.uses.map(u=>'<button data-event="'+u.event+'">→ ['+u.event+'] '+u.receiver+' · '+u.role+'</button>').join('')|| (ev?'No receiving roles':'Select an occurrence')
 text('downstream',proof?proof.uses.length+' direct roles · '+proof.descendants.length+' downstream occurrences':'')
 text('slice',ancestry?'Show all':'Show ancestry')
 text('counts',slice.length+' of '+model.events.length)
 $('events').innerHTML=slice.map(e=>'<button data-event="'+e.id+'" aria-pressed="'+(e.id===focused)+'"><span>'+e.id+'</span><span>'+e.position+'</span><span>'+e.producer+'</span><span>'+e.parents.join(' · ')+'</span></button>').join('')
}
function effects(x){
 const values=x.firings.map(f=>f.rule+' · '+(f.before??'—')+' → '+(f.after??'—')+' · '+f.reasons.join(', '))
 for(const field of ['holes','pending'])for(const stage of ['left','entered'])
  for(const item of x[field][stage])values.push(item.rule+' · '+stage+' '+field+' · '+(item.needs||item.fields.join(', ')))
 if(x.purpose)values.push('Declared purpose changed')
 return values.join('\n')||'No changes to rule outcomes, waiting roles, holes or purpose.'
}
function showDiff(diff){
 text('diff',['Identical prefix · '+diff.prefix+' events','Added · '+(diff.added.join(', ')||'—'),'Lost · '+(diff.lost.join(', ')||'—'),'Changed history · '+(diff.changed.join(', ')||'—'),diff.boundariesDiffer?'Batch boundaries changed':''].filter(Boolean).join('\n'))
}
async function paint(message){
 $('verification').hidden=true
 $('library').value=library.find(item=>item.checkpoint.receipt===model.checkpoint.receipt)?.id||''
 $('impactPanel').hidden=!model.withdrawn
 if(model.withdrawn){
  const w=model.withdrawn
  text('impact','Removed ['+w.event.id+'] '+w.event.position+' · batch '+(w.batch+1)+' · input '+w.index+'\n'+effects(model.impact))
  $('impactPanel').open=true
 }
 $('purpose').value=model.program.purpose??''
 const sites=new Set([...model.program.batches.flat(),...model.program.rules.flatMap(r=>r.slice(1))])
 $('sites').innerHTML=[...sites].filter(Boolean).map(s=>'<option value="'+s+'"></option>').join('')
 text('openCount',model.holes.length+' incomplete · '+model.pending.length+' waiting')
 text('openHint',model.holes.map(h=>h.rule+' needs '+h.fields.join(', ')).join(' / ')||model.pending.slice(0,1).map(h=>h.rule+' needs '+h.needs).join(''))
 $('json').value=pretty(model.program);text('key',model.key.slice(0,14));$('key').title=model.key
 $('undo').disabled=!past.length;$('redo').disabled=!future.length
 text('pendingTitle','Waiting roles · '+model.pending.length)
 text('pending',model.pending.map(x=>x.rule+' needs '+x.needs).join('\n')||'None')
 const decision=model.events.find(e=>/^(permit|block)\//.test(e.position))
 const sent=model.events.filter(e=>e.position.startsWith('sent/')).map(e=>e.position)
 const event=decision||model.events.at(-1)
 selectRule(event?.producer==='input'?null:event?.producer)
 await show(event?.id,0)
 const comparison=await ask(cmd('compare',{program:base,other:model.program}))
 showDiff(comparison.diff)
 text('effects',effects(comparison.impact))
 msg([message,model.events.length+' events',decision?.position,...sent].filter(Boolean).join('  ·  '))
}
async function load(p,note){return adopt(await run(p),note)}
async function adopt(result,note){
 if(model&&result.key!==model.key){past.push(model);future.length=0}
 model=result;await paint(note)
}
function save(x,n){
 const url=URL.createObjectURL(new Blob([pretty(x)+'\n'],{type:'application/json'}))
 const link=document.createElement('a');link.href=url;link.download=n+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
async function probe(){
 const r=await ask(returnQ())
 $('contacts').innerHTML=r.contacts.map(t=>'<tr class="'+(t.paths.length?'win':'')+'"><td>'+t.resident+'</td><td>'+(t.returns.join(' · ')||'—')+'</td><td>'+(t.paths.join(', ')||'—')+'</td></tr>').join('')
 text('finding','Recipients · '+(r.recipients.join(', ')||'none')+'   /   Bindings · '+r.bindings)
 msg('Return probe · '+$('mode').value+' · '+($('order').value||'no completions'))
}
function setup(g,order='LMR',mode='live'){
 ;[...'LMR'].forEach((v,i)=>$(v).value=g[i]);$('mode').value=mode;$('order').value=order;return probe()
}
function prepare(q){
 $('query').value=pretty(q);last=null;$('adopt').disabled=$('saveR').disabled=true;text('response','Inspect the request to produce a receipt.')
}
const jointUI=createJointUI(),serviceUI=createServiceUI()
const transitionUI=createTransitionUI()
const interpretUI=createInterpretUI()
const analyzeUI=createAnalyzeUI()
const ownershipUI=createOwnershipUI()
const commitmentUI=createCommitmentUI()
const contactsUI=createContactsUI()
const continuationUI=createContinuationUI()
const allocationUI=createAllocationUI()
const provisionUI=createProvisionUI()
const interpositionUI=createInterpositionUI()
const dependenceUI=createDependenceUI()
const resolutionUI=createResolutionUI()
const fidelityUI=createFidelityUI()
const bindingUI=createBindingUI()
const delegationUI=createDelegationUI()
const accessUI=createAccessUI()
const confinementUI=createConfinementUI()
const localityUI=createLocalityUI()
const individuationUI=createIndividuationUI()
const positionUI=createPositionUI()
const representationUI=createRepresentationUI()
const refusalUI=createRefusalUI()
const coverageUI=createCoverageUI()
const distinctionUI=createDistinctionUI()
const groundingUI=createGroundingUI()
const arrivalsUI=createArrivalsUI()
async function tab(t){
 view=t
 $('finiteTools').hidden=t==='allocation'||t==='provision'||t==='interposition'||t==='dependence'||t==='resolution'||t==='fidelity'||t==='binding'||t==='delegation'||t==='access'||t==='confinement'||t==='locality'||t==='individuation'||t==='position'||t==='representation'||t==='refusal'||t==='coverage'||t==='distinction'||t==='grounding'||t==='arrivals'||t==='continuation'||t==='contacts'||t==='commitment'||t==='ownership'||t==='analyze'||t==='interpret'||t==='transition'||t==='joint'||t==='service'
 for(const v of ['edit','joint','service','transition','interpret','analyze','ownership','commitment','contacts','continuation','arrivals','grounding','distinction','coverage','refusal','representation','position','individuation','locality','confinement','access','delegation','binding','fidelity','resolution','dependence','interposition','provision','allocation','return','agent']){$(v+'Tab').setAttribute('aria-pressed',String(t===v));$(v+'Pane').hidden=v!==t}
 text('title',({edit:'Receiving edits',joint:'Joint receiving',service:'Service & reuse',transition:'Live edits',interpret:'Interpreter',analyze:'Resources',ownership:'Ownership',commitment:'Commitment',contacts:'Contacts',continuation:'Continuation',arrivals:'Arrivals',grounding:'Grounding',distinction:'Distinction',coverage:'Coverage',refusal:'Refusal',representation:'Representation',position:'Position identity',individuation:'Individuation',locality:'Locality',confinement:'Confinement',access:'Access',delegation:'Delegation',binding:'Binding',fidelity:'Fidelity',resolution:'Resolution',dependence:'Dependence',interposition:'Interposition',provision:'Provision',allocation:'Allocation',return:'Return incidence',agent:'Agent console'})[t])
 if(t==='joint')return jointUI.open()
 if(t==='service')return serviceUI.open()
 if(t==='transition')return transitionUI.open()
 if(t==='interpret')return interpretUI.open()
 if(t==='analyze')return analyzeUI.open()
 if(t==='ownership')return ownershipUI.open()
 if(t==='commitment')return commitmentUI.open()
 if(t==='contacts')return contactsUI.open()
 if(t==='continuation')return continuationUI.open()
 if(t==='allocation')return allocationUI.open()
 if(t==='provision')return provisionUI.open()
 if(t==='interposition')return interpositionUI.open()
 if(t==='dependence')return dependenceUI.open()
 if(t==='resolution')return resolutionUI.open()
 if(t==='fidelity')return fidelityUI.open()
 if(t==='binding')return bindingUI.open()
 if(t==='delegation')return delegationUI.open()
 if(t==='access')return accessUI.open()
 if(t==='confinement')return confinementUI.open()
 if(t==='locality')return localityUI.open()
 if(t==='individuation')return individuationUI.open()
 if(t==='position')return positionUI.open()
 if(t==='representation')return representationUI.open()
 if(t==='refusal')return refusalUI.open()
 if(t==='coverage')return coverageUI.open()
 if(t==='distinction')return distinctionUI.open()
 if(t==='grounding')return groundingUI.open()
 if(t==='arrivals')return arrivalsUI.open()
 if(t==='return')await probe()
 else if(t==='agent'){if(!$('query').value)prepare(cmd('run',{program:model.program}));msg('Console · isolated request · draft unchanged')}
 else msg('Draft · '+model.events.length+' occurrences · '+model.program.rules.length+' rules')
}
for(const v of ['edit','joint','service','transition','interpret','analyze','ownership','commitment','contacts','continuation','arrivals','grounding','distinction','coverage','refusal','representation','position','individuation','locality','confinement','access','delegation','binding','fidelity','resolution','dependence','interposition','provision','allocation','return','agent'])bind(v+'Tab',()=>tab(v))
bind('rules',async e=>{
 const n=e.target.closest('[data-rule]')?.dataset.rule;if(!n)return
 selectRule(n);const found=model.events.find(v=>v.producer===n)
 await show(found?.id,0)
 if(!found)msg(n+' did not fire in this run. Its inputs are available for editing.')
})
bind('search',rules,'oninput')
function follow(e){const id=e.target.closest('[data-event]')?.dataset.event;if(id!==undefined)return show(Number(id))}
bind('uses',follow)
const useQuery=op=>{
 if(focused==null)throw Error('Select an occurrence first')
 return cmd(op,{program:model.program,id:focused,...(op==='withdraw'?{base:model.key}:{})})
}
bind('withdrawInput',async()=>{
 const current=model,result=await ask(useQuery('withdraw'))
 if(current===model)await adopt(result,'Selected input withdrawn · undo available')
})
const verifyQuery=()=>cmd('verify',{checkpoint:model.checkpoint})
async function verifyRun(proof){
 const current=model
 $('verification').hidden=true
 const report=await ask({...verifyQuery(),...(proof===undefined?{}:{proof})})
 if(current!==model)return
 const p=report.projection
 text('verification',[report.verdict+' · checkpoint replay',report.traceId===null?'':'trace ['+report.traceId+'] replay',
   'Projection · '+p.batches.length+' batches · '+p.incidences+' incidences · '+p.pending.length+' waiting · '+p.incomplete+' incomplete',
   report.receipt].filter(Boolean).join(' / '))
 $('verification').hidden=false
 msg('Verification · '+report.verdict+(report.verdict==='NOT-SAME'?' · inspect Verify run in Agent console':''),report.verdict==='NOT-SAME')
}
bind('verify',()=>verifyRun())
bind('loadProof',()=>$('proofFile').click())
bind('proofFile',async()=>{
 const f=$('proofFile').files[0];if(!f)return
 $('proofFile').value=''
 $('verification').hidden=true
 if(f.size>4194304)throw Error('File exceeds 4 MiB')
 const current=model,proof=json(await f.text())
 if(current===model)await verifyRun(proof)
},'onchange')
bind('events',follow);bind('diagram',follow)
bind('diagram',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();return follow(e)}},'onkeydown')
bind('add',()=>{selectRule(null);$('name').focus()})
bind('apply',async()=>load((await ask(proposed(0))).program,'Rule applied to draft'))
bind('withdraw',async()=>load((await ask(proposed(1))).program,'Rule withdrawn from draft'))
bind('undo',async()=>{if(past.length){future.push(model);model=past.pop();await paint('Undone')}})
bind('redo',async()=>{if(future.length){past.push(model);model=future.pop();await paint('Restored')}})
bind('parse',()=>load(json($('json').value),'Program loaded'))
bind('run',()=>load(model.program,'Draft executed'))
bind('slice',()=>{ancestry=1-ancestry;return show(focused,0)})
bind('pin',async()=>{base=model.program;await paint('Comparison baseline updated')})
bind('fixture',async()=>{
 const p=(await ask(cmd('sample'))).program
 p.batches=[['document','renderer',$('cache').value,'reader','select/'+$('reader').value],['edit/'+$('edit').value]]
 return load(p,'Fixture loaded')
})
const resumeQ=()=>cmd('resume',{checkpoint:model.checkpoint,batch:json($('batch').value)})
bind('resumeQ',()=>prepare(resumeQ()))
bind('resume',async()=>adopt(await ask(resumeQ()),'Verified prefix · continued from saved occurrences'))
bind('checkpoint',()=>save(model.checkpoint,'fabric-workspace'))
bind('traceSave',async()=>save(await ask(cmd('trace',{program:model.program,id:focused})),'fabric-trace'))
bind('setPurpose',()=>load({...model.program,purpose:$('purpose').value||null},'Functional request updated'))
if(library.length){
 const escapeLabel=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 $('library').innerHTML='<option value="">Open example…</option>'+library.map(item=>'<option value="'+item.id+'">'+item.id+' · '+escapeLabel(item.title)+'</option>').join('')
 $('libraryLabel').hidden=false
 bind('library',async()=>{
  const item=library.find(entry=>entry.id===$('library').value)
  if(!item)return
  const current=model
  try{
   const result=await ask(cmd('open',{checkpoint:item.checkpoint}))
   if(current!==model||$('library').value!==item.id)return
   await adopt(result,'Verified example · '+item.id+' · '+item.title)
  }catch(error){
   $('library').value=library.find(entry=>entry.checkpoint.receipt===model.checkpoint.receipt)?.id||''
   throw error
  }
 },'onchange')
}
bind('lesson',async()=>{
 const p={purpose:'Release the reviewed document when approval arrives',rules:[['receive document','document','document','review'],['release','review','approval','released'],['send receipt','released','released',null]],batches:[['document']]}
 $('batch').value='["approval"]'
 await load(p,'Enter confirmation as the missing output, then continue with approval')
 base=model.program;await paint('Complete the output of send receipt, then continue with approval')
 selectRule('send receipt');$('head').focus()
})
bind('export',()=>save(model.program,'fabric-program'))
bind('load',()=>$('file').click())
bind('file',async()=>{
 const f=$('file').files[0];if(!f)return
 $('file').value='';if(f.size>4194304)throw Error('File exceeds 4 MiB')
 const x=json(await f.text())
 if(!x||typeof x!=='object'||Array.isArray(x))throw Error('Expected a program, workspace or request')
 if(x.v===2&&x.op&&!x.verdict){prepare(x);return tab('agent')}
 if((x.checkpoint||x).format==='fabric-transition/1')return transitionUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-interpret/1')return interpretUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-analyze/1')return analyzeUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-ownership/1')return ownershipUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-commitment/1')return commitmentUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-contacts/1')return contactsUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-continuation/1')return continuationUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-allocation/1')return allocationUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-provision/1')return provisionUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-interposition/1')return interpositionUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-dependence/1')return dependenceUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-resolution/1')return resolutionUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-fidelity/1')return fidelityUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-binding/1')return bindingUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-delegation/1')return delegationUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-access/1')return accessUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-confinement/1')return confinementUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-locality/1')return localityUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-individuation/1')return individuationUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-position/1')return positionUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-representation/1')return representationUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-refusal/1')return refusalUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-coverage/1')return coverageUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-distinction/1')return distinctionUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-grounding/1')return groundingUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-arrivals/1')return arrivalsUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-service/1')return serviceUI.restore(x.checkpoint||x)
 if((x.checkpoint||x).format==='fabric-joint/1')return jointUI.restore(x.checkpoint||x)
 if(['format','receipt','events','checkpoint'].some(k=>Object.hasOwn(x,k))){
  const result=await ask(cmd('open',{checkpoint:x.checkpoint??x}))
  await tab('edit');return adopt(result,'Verified and reopened '+f.name)
 }
 await tab('edit');return load(x,'Opened '+f.name)
},'onchange')
for(const id of 'LMR'){
 const list=[]
 for(const a of 'ABCDE')for(const b of 'ABCDE')if(a!==b)list.push(a+b)
 $(id).innerHTML=list.map(v=>'<option>'+v+'</option>').join('')
 bind(id,probe,'onchange')
}
bind('mode',probe,'onchange');bind('observe',probe)
bind('unique',()=>setup(['AB','CA','AD']));bind('triangle',()=>setup(['AB','BC','CA']))
bind('duplicate',()=>setup(['AB','CA','AD'],'LMRL'));bind('erase',()=>setup(['AB','CA','AD'],'LMR','copy'))
bind('runQ',()=>prepare(cmd('run',{program:model.program})))
bind('describeQ',()=>prepare(cmd('describe')))
bind('traceQ',()=>{if(focused==null)throw Error('Select an occurrence first');prepare(cmd('trace',{program:model.program,id:focused}))})
bind('usesQ',()=>prepare(useQuery('uses')))
bind('withdrawQ',()=>prepare(useQuery('withdraw')))
bind('verifyQ',()=>prepare(verifyQuery()))
bind('compareQ',()=>prepare(cmd('compare',{program:base,other:model.program})))
bind('returnsQ',()=>prepare(returnQ()));bind('proposeQ',()=>prepare(proposed(0)))
bind('query',()=>{last=null;$('adopt').disabled=$('saveR').disabled=true;text('response','Request edited')},'oninput')
bind('send',async()=>{
 const q=$('query').value,r=await dispatch(json(q));if(q!==$('query').value)return
 last=r;text('response',pretty(last));$('adopt').disabled=!last.program;$('saveR').disabled=false;msg(last.verdict+' · console output · draft unchanged')
})
bind('adopt',async()=>{if(last?.checkpoint?.format==='fabric-allocation/1')return allocationUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-provision/1')return provisionUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-interposition/1')return interpositionUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-dependence/1')return dependenceUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-resolution/1')return resolutionUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-fidelity/1')return fidelityUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-binding/1')return bindingUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-delegation/1')return delegationUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-access/1')return accessUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-confinement/1')return confinementUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-locality/1')return localityUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-individuation/1')return individuationUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-position/1')return positionUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-representation/1')return representationUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-refusal/1')return refusalUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-coverage/1')return coverageUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-distinction/1')return distinctionUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-grounding/1')return groundingUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-arrivals/1')return arrivalsUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-continuation/1')return continuationUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-contacts/1')return contactsUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-commitment/1')return commitmentUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-ownership/1')return ownershipUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-analyze/1')return analyzeUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-interpret/1')return interpretUI.restore(last.checkpoint);if(last?.checkpoint?.format==='fabric-transition/1')return transitionUI.restore(last.checkpoint);if(last?.program){await tab('edit');await adopt(await ask(cmd('open',{checkpoint:last.checkpoint})),'Verified returned draft')}})
bind('saveQ',()=>save(json($('query').value),'request'));bind('saveR',()=>{if(last)save(last,'response')})
const ready=(async()=>{
 await setup(['AB','CA','AD'])
 base=(await ask(cmd('sample'))).program
 model=await run(base);await tab('edit')
 await load(base,'Local draft')
})().catch(err=>msg(err.message,1))
