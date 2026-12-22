'use strict'
const {a,sdk,el,click,read,file,exportFile,sha}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const intact={mode:'succession',left:['A','B','C']},cross={...intact,left:['A','C','B']},arrival={...intact,mode:'arrival'}
const da={direct:'A'},db={direct:'B'},dc={direct:'C'},la={left:'A'},lb={left:'B'},lc={left:'C'}
const ordinary=[da,la,db,lb,dc,lc],mirror=[dc,db,da,la,lb,lc],delayed=[db,dc,lb,lc,da]
const run=(actions,program=intact)=>sdk.binding(program,actions)
async function test(){
 const initial=await run([db,lb]),waiting=await run(delayed)
 a.deepEqual(initial.blocked,{direct:[['B','A']],left:[['B','A']]})
 const restored=await sdk.bindingResume(waiting.checkpoint,[la])
 a.deepEqual(restored.history.at(-1).formed,[21,24,27])
 a.deepEqual(restored.pairs,[['A','A'],['B','B'],['C','C']])
 a.deepEqual(restored.events[27].parents,[25,26])
 a.deepEqual(restored.events[25].parents,[14,22]);a.deepEqual(restored.events[26].parents,[16,23])
 const proof=await sdk.bindingTrace(restored.checkpoint,27)
 a.equal((await sdk.bindingVerify(restored.checkpoint,proof)).verdict,'IF_THEN')
 proof.witnesses.find(w=>w.WHAT===27).WHENCE.WHICH.ordered.reverse()
 a.equal((await sdk.bindingVerify(restored.checkpoint,proof)).issue,'proof-mismatch')
 const changed=structuredClone(restored.checkpoint)
 changed.events[26].parents[1]=22;delete changed.receipt;changed.receipt=sha(JSON.stringify(changed))
 a.equal((await sdk.bindingVerify(changed)).issue,'checkpoint-mismatch')
 for(const p of [intact,cross,arrival]){
  const seq=await run([...ordinary,...ordinary],p)
  a.deepEqual(seq.pairs,(await run(ordinary,p)).pairs)
  a.equal(seq.grounds.length,3)
  const stale=await run([{stale:da},{stale:la}],p)
  a.deepEqual(stale.missing,{direct:intact.left,left:p.left})
 }
 for(const action of [{direct:'X'},{left:3},{stale:{stale:la}},{match:'A'}])a.equal((await run([action])).verdict,'NO')
 for(const program of [{...intact,left:['A','B','B']},{...intact,lookup:1},{...intact,mode:'label'}])a.equal((await run([],program)).verdict,'NO')
 const full=await run(Array(256).fill(db))
 a.equal((await sdk.bindingResume(full.checkpoint,[la])).issue,'action-limit')
 await panel('binding','bn',intact,[db,lb],async()=>{
  for(const [k,p,actions] of [['Delayed',intact,delayed],['Ordinary',intact,ordinary],['Cross',cross,ordinary],['Mirror',intact,mirror],['Arrival',arrival,mirror],['Hole',intact,[da,la,dc,lc]],['Stale',intact,[{stale:la},{stale:da},db,lb]]]){
   await click('bn'+k);a.deepEqual(await exportFile('bnSave'),(await run(actions,p)).checkpoint)
  }
  await file(waiting.checkpoint,'bnFile');await click('bnLA')
  a.deepEqual(await exportFile('bnSave'),restored.checkpoint)
  await click('bnVerify');a.match(read('status'),/IF_THEN/)
  await click('bnMirror');el.bnMode.value='arrival';await click('bnReplay')
  a.deepEqual(await exportFile('bnSave'),(await run(mirror,arrival)).checkpoint)
  await click('bnOrdinary');el.bnOrder.value='ACB';await click('bnReplay')
  a.deepEqual(await exportFile('bnSave'),(await run(ordinary,cross)).checkpoint)
  a.match(read('bnSummary'),/Binding · NOT-SAME/);a.match(read('bnPairs'),/B \+ C/)
  await click('bnDemo');await click('bnDA');await click('bnLA');await click('bnDC');await click('bnLC')
  a.match(read('bnSummary'),/Completion · IF_THEN/)
 })
 console.log('IF_THEN · restored 3 pairs, prior use, rehashed substitution, crossed order, transport replay, stale, 256 actions')
}
test().catch(e=>{console.error(e);process.exitCode=1})
