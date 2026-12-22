'use strict'
const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
process.chdir(__dirname)
const sha=x=>require('node:crypto').createHash('sha256').update(x).digest('hex')
const samples={}
const read=file=>structuredClone(samples[file])
const vm=require('node:vm'),cp=require('node:child_process')
const html=fs.readFileSync('index.html','utf8'),ids=Array.from(html.matchAll(/\bid="([\w-]+)"/g),m=>m[1])
a.equal(new Set(ids).size,ids.length)
const el=Object.fromEntries(ids.map(id=>[id,{value:'',setAttribute(k,v){this[k]=v},focus(){}}]))
const env={crypto:globalThis.crypto,TextEncoder,structuredClone,document:{getElementById:id=>{a(el[id],id);return el[id]}}}
const script=html.split('<script>')[1].split('</script>')[0]
const inject=script.replace(/\}\)\(\);\s*$/,'globalThis.test={ready,dispatch,load,get:()=>model};})();')
vm.runInNewContext(inject,env)
const dispatch=require('./agent.cjs')
// Self-contained oracle with linear first lookup.
const demo={subscriptions:['print','preview','archive','none'],targets:['print','archive'],
 inputs:(cache,reader,edit)=>[['document','renderer',cache,'reader','select/'+reader],['edit/'+edit]]}
const ref={
 run(rules,batches){
  const events=[],boundaries=[]
  for(const batch of batches){
   for(const position of batch)events.push({id:events.length,producer:'input',position,parents:[]})
   let size
   do{
    size=events.length
    for(const [producer,l,r,position] of rules){
     if(events.some(e=>e.producer===producer))continue
     const parents=[l,r].map(x=>events.findIndex(e=>e.position===x))
     if(!parents.includes(-1))events.push({id:events.length,producer,position,parents})
    }
   }while(events.length!==size)
   boundaries.push(events.length)
  }
  return {events,boundaries}
 },
 explain(events,id){
  const chosen=new Set([id])
  for(const event of events.slice().reverse())if(chosen.has(event.id))event.parents.forEach(p=>chosen.add(p))
  return events.filter(e=>chosen.has(e.id))
 }
}
const q=(op,args={})=>({v:2,op,...args})
const pretty=v=>JSON.stringify(v,null,2)
const plain=v=>JSON.parse(JSON.stringify(v))
async function both(request){
 const saved=JSON.stringify(request)
 const r=await dispatch(request)
 a.deepEqual(plain(await env.test.dispatch(request)),r)
 a.equal(JSON.stringify(request),saved)
 return r
}
const cli=(raw,exit=0,args=[])=>{
 const v=cp.spawnSync(process.execPath,[path.join(__dirname,'agent.cjs'),...args],{input:raw,encoding:'utf8'})
 a.equal(v.status,exit,v.stderr);return JSON.parse(v.stdout)
}
const click=(id,args={})=>el[id].onclick(args)
async function check(){
 await env.test.ready
 a(env.test.get(),el.status.textContent)
 const seed=await both(q('sample')),p=seed.program
 a.deepEqual(plain(env.test.get().program),p)
 a.deepEqual(p.rules,require('./cache-rules.cjs'))
 let traces=0
 for(const cache of ['hit','miss'])for(const reader of demo.subscriptions)for(const edit of demo.targets){
  const batches=demo.inputs(cache,reader,edit),program={rules:p.rules,batches,purpose:p.purpose}
  const baseline=ref.run(p.rules,batches)
  const request=q('run',{program}),r=await both(request)
  a.deepEqual(cli(JSON.stringify(request)),r);a.deepEqual(r.events,baseline.events);a.deepEqual(r.boundaries,baseline.boundaries)
  a.equal(r.key,sha(JSON.stringify(program)))
  el.cache.value=cache;el.reader.value=reader;el.edit.value=edit;await click('fixture')
  a.equal(env.test.get().key,r.key)
  for(const e of r.events){
   const receipt=await both(q('trace',{program,id:e.id}))
   a.deepEqual(receipt.events,ref.explain(baseline.events,e.id));traces++
   a.equal(receipt.receipt,r.checkpoint.receipt)
   a.equal(receipt.events.length,receipt.witnesses.length)
   for(const [j,w] of receipt.witnesses.entries()){
    const event=receipt.events[j],h=w.WHENCE
    a.equal(w.WHAT,event.id);a.equal(h.WHERE,event.position);a.equal(h.WHICH.producer,event.producer)
    a.equal(h.WHEN.batch,baseline.boundaries.findIndex(n=>n>event.id));a.equal(h.WHEN.offset,event.id)
    a.deepEqual(h.WHICH.ordered,event.parents.map((i,t)=>({role:t?'right':'left',event:i,position:baseline.events[i].position})))
    if(event.producer!=='input')a.deepEqual(w.HOW.rule,program.rules.find(row=>row[0]===event.producer))
    const grounds=receipt.events.flatMap(v=>v.parents.flatMap((i,t)=>i===event.id?[{event:v.id,receiver:v.producer,role:t?'right':'left'}]:[]))
    if(event.id!==e.id)a.deepEqual(h.BECAUSE.why_F,grounds)
    else a.deepEqual(h.BECAUSE.why_F,{delivered:e.id,position:e.position,via:e.producer})
    a.deepEqual(h.BECAUSE['FOR-WHAT'],{purpose:p.purpose,requested:e.id,position:e.position})
   }
  }
 }
 console.log('16 cache rule comparisons and CLI round trips,',traces,'event slices')
 const probe=q('propose',{program:p,base:seed.key,name:'new rule',row:['new rule','pending','reply','test']})
 const create=await both(probe);a(create.diff.added.includes('test'))
 const change=await both({...probe,base:create.key,program:create.program,row:['new rule','pending','pending','test']})
 a(change.diff.changed.includes('test'))
 const drop=await both({...probe,base:change.key,program:change.program,row:null});a.equal(drop.key,seed.key)
 const before={rules:[['a','x','x','Y'],['b','x','x','Y'],['c','Y','x','Z']],batches:[['x']]}
 const compare=await both(q('compare',{program:before,other:{...before,rules:[before.rules[1],before.rules[0],before.rules[2]]}}))
 a.deepEqual(compare.diff.changed,['Y','Z']);a.equal(compare.diff.added.length+compare.diff.lost.length,0)
 const bad=[null,{},q('typo'),q('constructor'),{...probe,base:'changed'},{...probe,row:null},{...probe,row:['oops','x','y','z']},
  q('run',{program:{...p,rules:[...p.rules,p.rules[0]]}}),q('run',{program:{...p,rules:[['x','y','a']]}}),
  q('run',{program:{...p,batches:[['<tag>']]}}),q('sample',{admin:1}),q('trace',{program:p,id:999}),q('returns',{pairs:['AA','BC','AC'],mode:'live'})]
 for(const request of bad)a.equal((await both(request)).verdict,'NO')
 a.equal(cli('{',2).issue,'json')
 a.equal(cli(JSON.stringify({...probe,base:'stale'}),2).issue,'stale-base')
 await click('add')
 for(const [i,id] of ['name','left','right','head'].entries())el[id].value=probe.row[i]
 await click('apply');a(env.test.get().events.some(e=>e.position==='test'))
 const newKey=env.test.get().key
 await click('undo');a.notEqual(env.test.get().key,newKey)
 await click('redo');a.equal(env.test.get().key,newKey)
 await click('rules',{target:{closest:()=>({dataset:{rule:'new rule'}})}})
 a.equal(el.name.value,'new rule');await click('withdraw');a.notEqual(env.test.get().key,newKey)
 const saved=env.test.get().key
 el.json.value='{' ;await click('parse');a.equal(el.status.className,'note error');a.equal(saved,env.test.get().key)
 await click('events',{target:{closest:()=>({dataset:{event:'0'}})}});await click('slice')
 a.equal(el.counts.textContent.split(' ')[0],'1')
 await click('agentTab');await click('traceQ');await click('send')
 a.equal(JSON.parse(el.response.textContent).events.length,1)
 await click('runQ');await click('send');a.equal(JSON.parse(el.response.textContent).key,saved)
 await click('adopt');a.equal(env.test.get().key,saved)
 await click('returnTab');await click('unique');a.match(el.finding.textContent,/Bindings · 1$/)
 await click('duplicate');a.match(el.finding.textContent,/Bindings · 2$/)
 await click('erase');a.match(el.finding.textContent,/Bindings · 0$/)
 await click('triangle');a.match(el.finding.textContent,/Bindings · 0$/)
 console.log('Editor round trips, console, undo/redo, substitution, presets and',bad.length+2,'refusals checked')
 await click('editTab')
 await click('lesson')
 const partial=plain(env.test.get())
 a.deepEqual(partial.holes,[{rule:'send receipt',fields:['output']}])
 a.deepEqual(partial.pending,[{rule:'release',needs:'approval'}])
 a.equal(el.name.value,'send receipt')
 const open=q('open',{checkpoint:partial.checkpoint})
 const restored=await both(open)
 a.deepEqual(restored.checkpoint,partial.checkpoint)
 a.deepEqual(cli(pretty(partial.checkpoint),0,['open']),restored)
 el.head.value='confirmation';await click('apply')
 const draft=plain(env.test.get())
 a.equal(draft.holes.length,0);a.equal(draft.pending.length,1)
 const next=q('resume',{checkpoint:draft.checkpoint,batch:['approval']})
 const later=await both(next)
 a.deepEqual(cli(pretty(draft.checkpoint),0,['resume','["approval"]']),later)
 a.deepEqual(later.events.slice(0,2),draft.events)
 a.equal(later.events.at(-1).position,'confirmation')
 a.deepEqual(later.events.at(-1).parents,[3,3])
 a.deepEqual(later.events[3].parents,[1,2])
 a.equal(later.continuedFrom,draft.checkpoint.receipt)
 await click('resume')
 a.equal(env.test.get().checkpoint.receipt,later.checkpoint.receipt)
 a.match(el.witness.textContent,/FOR-WHAT/)
 const repeated=await both(q('resume',{checkpoint:later.checkpoint,batch:['approval']}))
 a.equal(repeated.events.length,later.events.length+1);a.deepEqual(repeated.events[3].parents,[1,2])
 const trace=q('trace',{program:later.program,id:4}),answer=await both(trace)
 const noPurpose=await both({...trace,program:{...later.program,purpose:null}})
 a.deepEqual(answer.events,noPurpose.events)
 for(const w of noPurpose.witnesses){a.equal(w.WHENCE.BECAUSE['FOR-WHAT'],null);a.equal(w.verdict,'MAYBE')}
 for(const damage of ['parents','rule','boundary','missing','digest']){
  const checkpoint=structuredClone(later.checkpoint)
  if(damage==='parents')checkpoint.events[3].parents.reverse()
  if(damage==='rule')checkpoint.program.rules[1][3]='forged'
  if(damage==='boundary')checkpoint.boundaries[0]++
  if(damage==='missing')checkpoint.events.pop()
  if(damage==='digest')checkpoint.receipt='stale'
  a.equal((await both(q('open',{checkpoint}))).issue,'checkpoint-mismatch')
 }
 for(const [file,item] of Object.entries({'unfinished':partial.checkpoint,'pending':draft.checkpoint,'continue':next,'completed':later.checkpoint,'trace':answer})){
  samples[file]=structuredClone(item)
 }
 console.log('Persistent open roles, checkpoint resume, CLI restart, WHENCE, absent purpose, duplicate and five damaged records checked')
 await extensionChecks()
 {
  const library=await require('./examples.cjs')()
  for(const item of library){
   const previous=env.test.get().key
   a(el.library.innerHTML.includes(item.id+' · '+item.title))
   el.library.value=item.id
   await el.library.onchange()
   a.deepEqual(plain(env.test.get().checkpoint),item.checkpoint)
   a.equal((await both(q('verify',{checkpoint:item.checkpoint}))).verdict,'IF_THEN')
   await click('undo')
   a.equal(env.test.get().key,previous)
  }
  console.log(library.length,'example selections reopened, replayed, projected and undone')
 }
 const alphabet='ABCDE',pairs=[]
 for(const x of alphabet)for(const y of alphabet)if(x!==y)pairs.push(x+y)
 let k=0
 for(const l of pairs)for(const m of pairs)for(const r of pairs){
  const rs=[l,m,r],out=await both(q('returns',{pairs:rs,mode:'live'}))
  const mask=out.contacts.map(c=>c.paths.reduce((v,s)=>v|1<<(4*l.indexOf(s[0])+2*m.indexOf(s[1])+r.indexOf(s[2])),0))
  a.deepEqual(mask,[...alphabet].map(x=>rs.every(p=>p.includes(x))?1<<(4*l.indexOf(x)+2*m.indexOf(x)+r.indexOf(x)):0))
  k++
 }
 console.log(k,'return groups checked in both interfaces against direct role enumeration. Browser scripts used a DOM stub.')
}
async function extensionChecks(){
 const program={purpose:'Follow the receipt',rules:[['one','x','x','u'],['two','x','u','v'],['three','u','u','w'],['four','v','w','z']],batches:[['x','x'],[]]}
 const run=await both(q('run',{program}))
 const ask=(op,id)=>q(op,{program,id,...(op==='withdraw'?{base:run.key}:{})})
 const use=await both(ask('uses',0))
 a.deepEqual(use.uses,[{event:2,receiver:'one',role:'left'},{event:2,receiver:'one',role:'right'},{event:3,receiver:'two',role:'left'}])
 a.deepEqual(use.descendants,[2,3,4,5])
 a.deepEqual((await both(ask('uses',1))).uses,[])
 const first=await both(ask('withdraw',0)),second=await both(ask('withdraw',1))
 a.deepEqual(cli(JSON.stringify(ask('withdraw',0))),first)
 a.equal(first.key,second.key)
 a.equal(first.impact.firings.length,4)
 for(const f of first.impact.firings)a.deepEqual(f.reasons,['lineage','offset'])
 for(const f of second.impact.firings)a.deepEqual(f.reasons,['offset'])
 a.equal((await both(ask('withdraw',2))).issue,'input-required')
 a.equal((await both({...ask('withdraw',0),base:'stale'})).issue,'stale-base')
 a.equal((await both(ask('uses',-1))).issue,'missing-event')
 const delay={...program,batches:[['x'],['x']]}
 const delayed=await both(q('withdraw',{program:delay,id:0,base:(await dispatch(q('run',{program:delay}))).key}))
 a(delayed.impact.firings.every(f=>f.reasons.includes('batch')&&f.reasons.includes('lineage')))
 const checkpoint=read('completed'),proof=read('trace')
 const verify=q('verify',{checkpoint,proof}),verified=await both(verify)
 a.equal(verified.verdict,'IF_THEN')
 a.deepEqual(cli(JSON.stringify(verify)),verified)
 a.deepEqual(cli(pretty(checkpoint),0,['verify']),await both(q('verify',{checkpoint})))
 a.equal(verified.traceId,4)
 const forged=structuredClone(verify)
 forged.proof.witnesses.at(-1).WHENCE.WHICH.ordered.reverse()
 forged.proof.witnesses.at(-1).WHENCE.WHERE='other'
 a.equal((await both(forged)).issue,'proof-mismatch')
 const damaged=structuredClone(verify)
 damaged.checkpoint.pending.push({rule:'one',needs:'x'})
 a.equal((await both(damaged)).issue,'checkpoint-mismatch')
 const select=event=>click('events',{target:{closest:()=>({dataset:{event:String(event)}})}})
 const file=async(id,value)=>{el[id].files=[{size:100,name:'example.json',text:async()=>pretty(value)}];await el[id].onchange()}
 await file('file',read('unfinished'))
 a.equal(env.test.get().holes.length,1)
 await file('file',checkpoint)
 await click('verify')
 a.match(el.verification.textContent,/IF_THEN/)
 await file('proofFile',proof);a.match(el.verification.textContent,/trace \[4\]/)
 await file('proofFile',forged.proof);a.match(el.status.textContent,/proof-mismatch/)
 await file('file',damaged.checkpoint);a.match(el.status.textContent,/checkpoint-mismatch/)
 a.equal(env.test.get().key,checkpoint.key)
 await select(2)
 a.match(el.uses.innerHTML,/release · right/)
 await click('withdrawInput')
 a.equal(env.test.get().pending[0].needs,'approval')
 a.match(el.impact.textContent,/release.*lost/)
 await click('undo');a.equal(env.test.get().key,checkpoint.key)
 const noFormat=structuredClone(checkpoint);delete noFormat.format
 await file('file',noFormat);a.match(el.status.textContent,/format/)
 a.equal(env.test.get().key,checkpoint.key)
 await file('file',program);await select(0)
 await click('uses',{target:{closest:()=>({dataset:{event:'2'}})}})
 a.equal(el.origin.textContent,'Event 2')
 a(el.withdrawInput.disabled)
 await select(0)
 for(const [button,expected] of [['usesQ',use],['withdrawQ',first],['verifyQ',await both(q('verify',{checkpoint:run.checkpoint}))]]){
  await click('agentTab');await click(button);await click('send')
  a.deepEqual(JSON.parse(el.response.textContent),expected)
  a.equal(env.test.get().key,run.key)
 }
 await click('editTab');await click('withdrawInput')
 a.match(el.impact.textContent,/lineage/)
 a.equal(env.test.get().key,first.key)
 for (const [directory,op] of [['interrupted-receiving','job'],['receiving-chain','chain']]) {
  for (const args of Object.values(require('./'+directory+'/probe.cjs'))) {
   const result=await both(q(op,args))
   a.equal(result.verdict,'IF_THEN')
   a.equal((await both(q('verify',{checkpoint:result.checkpoint}))).verdict,'IF_THEN')
  }
 }
 console.log('Receiving presets and checkpoint replay agree in the combined Studio and SDK')
 console.log('Shared uses, duplicate withdrawal, delayed replacement, ordered trace replay, file loading, console and controls checked')
}
check().catch(e=>{console.error(e);process.exitCode=1})
