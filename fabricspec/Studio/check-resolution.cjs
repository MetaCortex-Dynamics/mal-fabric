'use strict'
const {a,sdk,el,click,read,file,exportFile,sha}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const joint={mode:'joint'},bypass={mode:'bypass'}
const split={split:'r'},left={deliver:['rL','A']},right={deliver:['rR','B']},copy={copy:'rR'},late={late:['rR','extra']}
const held=[split,right],ordered=[split,left,right],hidden=[split,copy,left,right],reverse=[...held,left]
const run=(actions,p=joint)=>sdk.resolution(p,actions)
async function test(){
 const pending=await run(held),resolved=await run(reverse),open=await run(held,bypass)
 a.equal(pending.resolution,'MAYBE');a.deepEqual(pending.pending,['rL'])
 a.deepEqual((await sdk.resolutionResume(pending.checkpoint,[left])).checkpoint,resolved.checkpoint)
 a.equal(resolved.successorEvent,8);a.deepEqual(resolved.events[6].parents,[1,5,4])
 a.deepEqual(resolved.events[8].parents,[7]);a.deepEqual(resolved.successor,['next',['A','B']])
 a.deepEqual(open.successor,['next','B']);a.deepEqual(open.atSuccessor.pending,['rL'])
 const proof=await sdk.resolutionTrace(resolved.checkpoint,8)
 a.equal((await sdk.resolutionVerify(resolved.checkpoint,proof)).verdict,'IF_THEN')
 proof.witnesses.find(w=>w.WHAT===6).WHENCE.WHICH.ordered.reverse()
 a.equal((await sdk.resolutionVerify(resolved.checkpoint,proof)).issue,'proof-mismatch')
 const changed=structuredClone(resolved.checkpoint)
 changed.events[6].parents[1]=4;delete changed.receipt;changed.receipt=sha(JSON.stringify(changed))
 a.equal((await sdk.resolutionVerify(changed)).issue,'checkpoint-mismatch')
 const quiet=await run(hidden),old=await run([...hidden,late,late])
 a.deepEqual(quiet.root,resolved.root);a.deepEqual(old.root,resolved.root)
 a.deepEqual(old.atSuccessor.copies,['rR']);a.deepEqual(old.copies,[]);a.deepEqual(old.late,['rR'])
 const rootProof=await sdk.resolutionTrace(old.checkpoint,old.successorEvent)
 a.equal(rootProof.events.filter(e=>e.kind==='copy'||e.kind==='copy delivery').length,0)
 a.deepEqual((await run([...hidden,late,late],bypass)).late,['rR','rR'])
 const splitLater=await run([split,right,{split:'rL'},{deliver:['rLR','C']},{deliver:['rLL','A']}])
 a.deepEqual(splitLater.value,[['A','C'],'B'])
 const stale=await run([split,{stale:copy},{stale:left},right])
 a.deepEqual(stale.pending,['rL']);a.deepEqual(stale.copies,[])
 const capture=await run([{copy:'r'},split,left,right,{late:['r','extra']}])
 a.deepEqual(capture.atSuccessor.copies,['r']);a.deepEqual(capture.root,resolved.root)
 for(const action of [{deliver:['r','']},{deliver:['r',4]},{split:'r1'},{stale:{stale:left}},{copy:'rL!'}])a.equal((await run([action])).verdict,'NO')
 const chain=Array.from({length:9},(_,i)=>({split:'r'+'L'.repeat(i)}))
 a.equal((await run(chain)).issue,'depth-limit')
 const full=await run(Array(256).fill(right));a.equal((await sdk.resolutionResume(full.checkpoint,[split])).issue,'action-limit')
 await panel('resolution','rs',joint,held,async()=>{
  for(const [key,p,actions] of [['Ordered',joint,ordered],['Reverse',joint,reverse],['Bypass',bypass,held],['Hidden',joint,hidden],['Late',joint,[...hidden,late]],
    ['Deep',joint,[split,{split:'rL'},{deliver:['rLL','A']},{deliver:['rLR','B']},{deliver:['rR','C']}]],
    ['Equal',joint,[split,left,{deliver:['rR','A']}]]]){
   await click('rs'+key);a.deepEqual(await exportFile('rsSave'),(await run(actions,p)).checkpoint)
  }
  await file(pending.checkpoint,'rsFile');el.rsData.value='A';await click('rsSend')
  a.deepEqual(await exportFile('rsSave'),resolved.checkpoint)
  await click('rsPin');await click('rsHidden');a.match(read('rsComparison'),/Root views match/)
  el.rsData.value='extra';await click('rsExtra');a.match(read('rsSummary'),/Late · rR/)
  await click('rsInspectNext');a.equal(el.rsEvent.value,'9');await click('rsVerify');a.match(read('status'),/IF_THEN/)
  await click('rsDemo');el.rsMode.value='bypass';await click('rsReplay')
  a.deepEqual(await exportFile('rsSave'),open.checkpoint)
  await click('rsBegin');await click('rsSplit');await click('rsCopy')
  a.match(read('rsSummary'),/Copies · rL/)
 })
 console.log('IF_THEN · dynamic refinement, copy before split, spare and late originals, role order, rehashed proof controls and UI comparison')
}
test().catch(e=>{console.error(e);process.exitCode=1})
