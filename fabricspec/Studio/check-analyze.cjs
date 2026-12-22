'use strict'
const {a,env,el,read,click,exportFile,file,sdk,sha,cli}=require('./test-panel.cjs')
const p={rules:[['one','A','A','x'],['two','A','B','y'],['three','x','y','z']],batches:[['A','B']]}
const budget=[{workers:1},{deadline:4},{capacity:5}]
async function cases(){
 const r=await sdk.analyze(p)
 a.equal(r.resources.retained,5)
 a.equal(r.resources.roleReads,6)
 a.equal(r.resources.distinctUses,5)
 a.equal(r.resources.peakLive,2)
 a.deepEqual(r.timing.loads,[2,2,1])
 a.equal(r.waves.batches[0].direct,2);a.equal(r.waves.batches[0].lifted,6)
 const slow=await sdk.analyzeResume(r.checkpoint,budget)
 a.deepEqual(slow.checks,{deadline:'NO',capacity:'IF_THEN'})
 a.equal(slow.timing.slots,5);a.equal(slow.timing.depth,3)
 const proof=await sdk.analyzeTrace(r.checkpoint,2)
 a.deepEqual(proof.events.at(-1).parents,[0,0])
 a.deepEqual(proof.witnesses.at(-1).WHENCE.WHICH.ordered.map(x=>x.role),['left','right'])
 a.equal((await sdk.analyzeVerify(r.checkpoint,proof)).traceId,2)
 proof.witnesses.at(-1).WHENCE.WHICH.ordered.reverse()
 a.equal((await sdk.analyzeVerify(r.checkpoint,proof)).issue,'proof-mismatch')
 const bad=structuredClone(slow.checkpoint);bad.timing.depth=99;delete bad.receipt;bad.receipt=sha(JSON.stringify(bad))
 a.equal((await sdk.analyzeVerify(bad)).issue,'checkpoint-mismatch')
 a.deepEqual(cli({v:2,op:'analyze',program:p}),r)
 a.deepEqual(cli(r.checkpoint,['analyzeVerify']),await sdk.analyzeVerify(r.checkpoint))
 const barrier=await sdk.analyze({...p,batches:[['A'],[],['B']]})
 a.equal(barrier.timing.depth,5)
 a.deepEqual(barrier.timing.barriers.map(x=>x.slots),[2,0,3])
 const dorm=await sdk.analyze({rules:[['cycle','X','X','X']],batches:[[]]})
 a.equal(dorm.timing.slots,0);a.equal(dorm.resources.retained,0)
 a.equal((await sdk.analyze(p,[{workers:-1}])).issue,'budget')
 console.log('Rereads, budgets, transient frontier, barriers, dormant cycles, CLI, altered proof and resealed schedule checked')
 const imports=[
  await sdk.run(p),
  await sdk.joint({pairs:['AD','DD','AA'],policy:'first',ground:'C'},[{step:33}]),
  await sdk.service({transport:'copy'},[{issue:1},{serve:[0,0,'X']},{serve:[0,0,'Y']},{scan:1}]),
  await sdk.transition(p,[{step:3}]),
  await sdk.interpret({rules:[['first','A','A','B'],['last','B','B','C']],batches:[['A']]})
 ]
 for(const {checkpoint} of imports){
  const result=await sdk.analyze({checkpoint},[{workers:2}])
  a.equal(result.origin.receipt,checkpoint.receipt)
  a.equal(result.resources.retained,checkpoint.events.length)
  a(Math.max(...result.timing.loads)<=2)
  for(const event of result.events){
   a.deepEqual(event.parents,checkpoint.events[event.id].parents)
   for(const k of event.parents)a(result.events[k].detail.slot<event.detail.slot)
  }
  const damaged=structuredClone(checkpoint);damaged.receipt='old'
  a.equal((await sdk.analyze({checkpoint:damaged})).verdict,'NO')
 }
 console.log('All five supported imports and damaged-origin refusals checked')
 await env.check.ready
 await click('analyzeTab');await click('aDemo')
 a.deepEqual(await exportFile('aSave'),r.checkpoint)
 el.aWorkers.value='1';el.aDeadline.value='4';el.aCapacity.value='5';await click('aApply')
 a.deepEqual(await exportFile('aSave'),slow.checkpoint)
 await click('aVerify');a.match(read('status'),/IF_THEN/)
 await click('aTie');a.match(read('aWaves'),/Ties · 1/)
 await click('aRoute');a.match(read('aWaves'),/Other founders · 1/)
 await file(imports[1].checkpoint,'aSource')
 a.equal((await exportFile('aSave')).origin.receipt,imports[1].checkpoint.receipt)
 await file(dorm.checkpoint,'aFile');await click('aVerify')
 a.match(read('status'),/IF_THEN/)
 console.log('Packaged Studio budgets, tie, alternate founder, source file, empty workspace verification checked')
}
async function waves(){
 let total=0
 for(let n=0;n<729;n++)for(let m=0;m<8;m++){
  const digits=n.toString(3).padStart(6,'0').split('').map(k=>'ABC'[k])
  const program={rules:[['p',...digits.slice(0,3)],['q',...digits.slice(3)]],batches:[[...'ABC'].filter((s,k)=>m&(1<<k))]}
  const first=new Map(program.batches[0].map(k=>[k,0]))
  for(let k=0;k<3;k++)for(const [,x,y,z] of program.rules)if(first.has(x)&&first.has(y))
   first.set(z,Math.min(first.get(z)??Infinity,1+Math.max(first.get(x),first.get(y))))
  const expected=Math.max(0,...first.values())
  const result=await sdk.analyze(program)
  const b=result.waves.batches[0]
  a.equal(b.direct,expected)
  a.equal(b.projection,'IF_THEN')
  a(b.lifted>=b.direct*3)
  for(const mark of b.founders)a.equal(mark.wave,first.get(mark.position))
  a.equal(result.timing.slots,result.timing.depth)
  total++
 }
 console.log(total,'rule and seed combinations. Independent first-mark depth, reducer projections and unrestricted slots checked.')
}
cases().then(waves).catch(e=>{console.error(e);process.exitCode=1})
