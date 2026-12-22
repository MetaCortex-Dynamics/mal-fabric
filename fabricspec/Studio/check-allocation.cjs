'use strict'
const {a,sdk,el,click,read,file,exportFile,sha}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const joint={mode:'joint',value:'A'},partial={mode:'partial',value:'A'}
const fa={finish:'a'},fb={finish:'b'},fc={finish:'c'},ready=[fa,fb,fc],waiting=[fb,fa]
const take=(s,k)=>({take:[s,k]}),join=(s,order='abc')=>({join:[s,...order]})
const first=[...ready,take('left','a')],split=[...first,take('right','b'),take('left','c')],single=[...first,take('left','b'),take('left','c')]
const reverse=[...ready,join('right','cba')]
const run=(actions,p=joint)=>sdk.allocation(p,actions)
async function test(){
 const base=await run(ready),pending=await run(waiting),done=await run([...ready,join('left')]),rev=await run(reverse)
 a.equal(base.alternatives.length,12);a.equal(pending.alternatives.length,0)
 a.deepEqual((await sdk.allocationResume(base.checkpoint,[join('left')])).checkpoint,done.checkpoint)
 a.deepEqual((await sdk.allocationResume(base.checkpoint,[join('right','cba')])).checkpoint,rev.checkpoint)
 a.equal(done.successorEvent,10);a.deepEqual(done.events[8].parents,[0,5,6,7]);a.deepEqual(rev.events[8].parents,[1,7,6,5])
 a.deepEqual(done.root,rev.root);a.deepEqual(done.pending,['right']);a.deepEqual(rev.pending,['left'])
 const proof=await sdk.allocationTrace(done.checkpoint,10)
 a.equal((await sdk.allocationVerify(done.checkpoint,proof)).verdict,'IF_THEN')
 a.deepEqual(proof.events.filter(e=>e.kind==='duty').map(e=>e.id),[2,3,4])
 a.deepEqual(proof.events.filter(e=>e.kind==='request').map(e=>e.id),[0])
 proof.witnesses.find(w=>w.WHAT===8).WHENCE.WHICH.ordered.reverse()
 a.equal((await sdk.allocationVerify(done.checkpoint,proof)).issue,'proof-mismatch')
 for(const mutated of [[1,5,6,7],[0,7,6,5],[0,5,5,7]]){
  const changed=structuredClone(done.checkpoint)
  changed.events[8].parents=mutated;delete changed.receipt;changed.receipt=sha(JSON.stringify(changed))
  a.equal((await sdk.allocationVerify(changed)).issue,'checkpoint-mismatch')
 }
 const stuck=await run(split,partial),one=await run(first,partial)
 a.equal(stuck.splitAt,9);a.equal(stuck.allocation,'NOT-SAME');a.deepEqual(stuck.possible,[])
 a.deepEqual(stuck.pending,['left','right']);a.deepEqual(one.possible,['left'])
 a.deepEqual((await run(single,partial)).root,done.root)
 const late=await run([...waiting,join('left'),{stale:fc},fc,join('right'),join('left')])
 a.deepEqual(late.root,done.root);a.equal(late.winner,'right')
 for(const action of [{join:['left','a','b','a']},{take:['none','a']},{finish:'X'},{stale:{stale:fb}},{join:['right','a']}])a.equal((await run([action])).verdict,'NO')
 for(const value of ['',4,'a'.repeat(33)])a.equal((await run([],{mode:'joint',value})).verdict,'NO')
 const full=await run(Array(256).fill(fa));a.equal((await sdk.allocationResume(full.checkpoint,[fb])).issue,'action-limit')
 await panel('allocation','al',joint,ready,async()=>{
  for(const [key,p,actions] of [['Held',joint,waiting],['Split',partial,split],['First',partial,first],['Single',partial,single],['Reverse',joint,reverse]]){
   await click('al'+key);a.deepEqual(await exportFile('alSave'),(await run(actions,p)).checkpoint)
  }
  await file(base.checkpoint,'alFile');el.alOrder.value='abc'
  await click('alCompare');a.match(read('alComparison'),/Root views match/)
  a.deepEqual(await exportFile('alSave'),base.checkpoint)
  await click('alLeft');a.deepEqual(await exportFile('alSave'),done.checkpoint)
  await click('alInspectNext');a.equal(el.alEvent.value,'10');await click('alVerify');a.match(read('status'),/IF_THEN/)
  await click('alRight');a.deepEqual(await exportFile('alSave'),(await run([...ready,join('right')])).checkpoint)
  await click('alBase');a.deepEqual(await exportFile('alSave'),base.checkpoint)
  await click('alSplit');await click('alInspectSplit');a.equal(el.alEvent.value,'9')
  await click('alDemo');el.alMode.value='partial';el.alData.value='Z';await click('alReplay')
  el.alOrder.value='cba';await click('alCompare');await click('alRight')
  const trial=await run([...ready,...[...'cba'].map(k=>take('right',k))],{mode:'partial',value:'Z'})
  a.deepEqual(await exportFile('alSave'),trial.checkpoint)
  await click('alBase');el.alDonor.value='a';await click('alTakeLeft');el.alDonor.value='b';await click('alTakeRight')
  a.match(read('alSummary'),/NOT-SAME/)
  await click('alHeld');await click('alJoinLeft');await click('alFinishC');await click('alJoinRight')
  a.deepEqual(await exportFile('alSave'),(await run([...waiting,join('left','cba'),fc,join('right','cba')])).checkpoint)
 })
 console.log('IF_THEN · both saved forks, all donor orders, no priority, early split, repeated, stale and delayed work, swapped ancestry and rehashed controls')
}
test().catch(e=>{console.error(e);process.exitCode=1})
