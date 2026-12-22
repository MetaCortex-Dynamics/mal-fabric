'use strict'
const {a,sdk,el,click,read,file,exportFile,sha}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const retained={mode:'retained'},immediate={mode:'immediate'}
const u={extend:'left'},v={extend:'right'},l={arrive:['left','A']},r={arrive:['right','B']},x={return:'left'},y={return:'right'}
const held=[u,v,l,r,x,y,x],complete=[...held,y],early=[u,v,x,y],same=[u,v,{arrive:['left','early']},{arrive:['right','early']},x,y,x,y]
const partial=[u,v,l,r,x,y],one=[u,l,r,x,x,y],deep=[u,u,v,r,l,x,y,x,x,y]
const run=(actions,p=retained)=>sdk.dependence(p,actions)
async function test(){
 const pending=await run(held),resolved=await run(complete),before=await run(early,immediate)
 a.equal(pending.dependence,'MAYBE');a.deepEqual(pending.queues,{left:[],right:[13]})
 a.deepEqual((await sdk.dependenceResume(pending.checkpoint,[y])).checkpoint,resolved.checkpoint)
 a.equal(resolved.successorEvent,17);a.deepEqual(resolved.events[16].parents,[14,15])
 a.deepEqual(resolved.events[11].parents,[1,10]);a.deepEqual(resolved.successor,['next',['A','B']])
 a.deepEqual(before.successor,['next',['early','early']]);a.equal(before.atSuccessor.terminal,null)
 const proof=await sdk.dependenceTrace(resolved.checkpoint,17)
 a.equal((await sdk.dependenceVerify(resolved.checkpoint,proof)).verdict,'IF_THEN')
 proof.witnesses.find(w=>w.WHAT===16).WHENCE.WHICH.ordered.reverse()
 a.equal((await sdk.dependenceVerify(resolved.checkpoint,proof)).issue,'proof-mismatch')
 const changed=structuredClone(resolved.checkpoint)
 changed.events[11].parents[1]=12;delete changed.receipt;changed.receipt=sha(JSON.stringify(changed))
 a.equal((await sdk.dependenceVerify(changed)).issue,'checkpoint-mismatch')
 const match=await run(same),twin=await run(same,immediate)
 a.deepEqual(match.root,twin.root);a.deepEqual(twin.root,before.root)
 for(const [q,n] of [[match,1],[twin,0]]){
  const trace=await sdk.dependenceTrace(q.checkpoint,q.successorEvent)
  a.equal(trace.events.filter(e=>e.kind==='terminal').length,n)
 }
 a.deepEqual(twin.atSuccessor.ready,{left:1,right:1});a.deepEqual(twin.late,['left','right'])
 const lone=await run(one,immediate)
 a.equal(lone.dependence,'NOT-SAME');a.equal(lone.resolution,'IF_THEN')
 a.deepEqual(lone.operands.map(o=>o.terminal),[null,lone.terminalEvent])
 const staged=await run([x,l,{stale:v},l,u,r,y,{stale:x}])
 a.deepEqual(staged.terminal,['A','B']);a.equal(staged.successor,null);a.deepEqual(staged.ready,{left:1,right:0})
 const nested=await run(deep);a.deepEqual(nested.root,resolved.root)
 a.deepEqual(nested.events[nested.terminalEvent].parents.map(id=>nested.events[id].detail.value),['A','B'])
 for(const action of [{arrive:['left','']},{arrive:['left',4]},{extend:'up'},{stale:{stale:x}},{return:'both'}])a.equal((await run([action])).verdict,'NO')
 const steps=[...Array(126).fill(u),r,l,y,...Array(127).fill(x)]
 const full=await run(steps)
 a.deepEqual(full.root,resolved.root);a.deepEqual(full.depth,{left:126,right:0})
 a.equal((await sdk.dependenceResume(full.checkpoint,[x])).issue,'action-limit')
 await panel('dependence','dp',retained,held,async()=>{
  for(const [key,p,actions] of [['Complete',retained,complete],['Early',immediate,early],['Partial',immediate,partial],['One',immediate,one],
    ['Same',retained,same],['Twin',immediate,same],['Deep',retained,deep]]){
   await click('dp'+key);a.deepEqual(await exportFile('dpSave'),(await run(actions,p)).checkpoint)
  }
  await file(pending.checkpoint,'dpFile');await click('dpRetR')
  a.deepEqual(await exportFile('dpSave'),resolved.checkpoint)
  await click('dpInspectNext');a.equal(el.dpEvent.value,'17');await click('dpVerify');a.match(read('status'),/IF_THEN/)
  await click('dpInspectEnd');a.equal(el.dpEvent.value,'7')
  await click('dpSame');await click('dpPin');await click('dpTwin');a.match(read('dpComparison'),/Root views match/)
  await click('dpDemo');el.dpMode.value='immediate';await click('dpReplay')
  a.deepEqual(await exportFile('dpSave'),(await run(held,immediate)).checkpoint)
  await click('dpBegin');await click('dpExtL');await click('dpExtR');await click('dpRetL');await click('dpRetR')
  a.deepEqual(await exportFile('dpSave'),before.checkpoint)
 })
 console.log('IF_THEN · held, staged, duplicate and stale packets, role order, one-arm mixed result, matched projections, 126 extensions, rehashed proof controls and Studio comparison')
}
test().catch(e=>{console.error(e);process.exitCode=1})
