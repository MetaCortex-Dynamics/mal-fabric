'use strict'
const {a,sdk,click,read,exportFile,sha,file}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const p={own:'A',site:'D',link:'D',end:'R'}
const root={root:['u','C']},left={birth:['left','A',[['seed','u']]]},right={birth:['right','A',[['seed','u']]]}
const joint=held=>({birth:['joint','A',[['first','left'],held?['second','right','held']:['second','right']]]})
const diamond=[root,left,right,joint(0)],pending=[root,left,right,joint(1)],release={release:['joint','second']}
const use=[{duty:'A'},{duty:'C'},{reply:'A'},{reply:'B'}]
const run=actions=>sdk.representation(p,actions)
async function test(){
 const demo=await run(diamond)
 a.deepEqual(demo.representatives,['u','left','right'])
 a.deepEqual(demo.controls.uncoveredByFirst,['right'])
 a.deepEqual(demo.controls.unsafeAll,['joint'])
 const hold=await run(pending),j=hold.occurrences[3]
 a.equal(j.eligible,'NO');a.equal(j.complete,'MAYBE');a.deepEqual(j.representatives,['left'])
 const live=await sdk.representationResume(hold.checkpoint,[release])
 a.deepEqual(live.occurrences[3].representatives,['left','right'])
 const proof=await sdk.representationTrace(live.checkpoint,live.focus)
 a(proof.events.some(e=>e.kind==='receipt'))
 a.equal((await sdk.representationVerify(live.checkpoint,proof)).verdict,'IF_THEN')
 proof.witnesses.at(-1).WHENCE.WHICH.ordered.reverse()
 a.equal((await sdk.representationVerify(live.checkpoint,proof)).issue,'proof-mismatch')
 const bad=structuredClone(live.checkpoint)
 bad.events[live.focus].parents.reverse();delete bad.receipt;bad.receipt=sha(JSON.stringify(bad))
 a.equal((await sdk.representationVerify(bad)).issue,'checkpoint-mismatch')
 const other=await run([root,right,left,joint(0)])
 a.deepEqual(other.occurrences.at(-1).routes,demo.occurrences.at(-1).routes)
 a.deepEqual(other.controls.uncoveredByFirst,['left'])
 const unseen=await run([root,{birth:['v','C',[['carrier','u','held']]]}])
 a.equal(unseen.occurrences[1].eligible,'MAYBE')
 const stale=await run([...pending,{stale:['joint','second']}])
 a.equal(stale.result,'MAYBE')
 const repeat=await run([...pending,release,release])
 a.equal(repeat.events.at(-1).detail.BECAUSE,'repeat')
 a.equal(repeat.occurrences[3].routes.length,2)
 const conflict=await run([...pending,{release:['joint','second','left']}])
 a.equal(conflict.result,'NOT-SAME')
 a.equal(conflict.occurrences[3].complete,'MAYBE')
 const branch=await run([{root:['b','B']},{root:['a','A']},{birth:['join','A',[['first','b'],['second','a']]]}])
 a.equal(branch.occurrences[2].eligible,'NO')
 a.equal(branch.occurrences[2].routes[0].steps[0].slot,1)
 const extended=await run([...diamond,{birth:['b','B',[['after','joint']]]},{birth:['c','C',[['after','b']]]},{birth:['a','A',[['after','c']]]}])
 a.deepEqual(extended.occurrences[5].representatives,['u'])
 a.equal(extended.occurrences[5].routes.length,2)
 a.deepEqual(extended.occurrences[6].representatives,['left','right'])
 const both=await run([...diamond,...use])
 a.deepEqual(both.offers,['B']);a.equal(both.supports.length,2)
 for(let i=0;i<=diamond.length+use.length;i++){
  const seq=diamond.concat(use),s=await run(seq.slice(0,i))
  a.deepEqual((await sdk.representationResume(s.checkpoint,seq.slice(i))).checkpoint,both.checkpoint)
 }
 a.equal((await run([root,root])).issue,'occurrence')
 a.equal((await run([left])).issue,'parent')
 a.equal((await run([root,{birth:['x','B',[['k','u'],['k','u']]]}])).issue,'role-alias')
 console.log('diamond',demo.receipt,'joint evidence',demo.focus,'pending',hold.receipt,'application',both.supports)
 await panel('representation','rp',p,diamond,async()=>{
  for(const [k,v] of Object.entries({Branch:branch,Conflict:conflict,Both:both,Repeat:extended,Pending:hold})){
   await click('rp'+k);a.deepEqual(await exportFile('rpSave'),v.checkpoint)
  }
  await file(hold.checkpoint,'rpFile');await click('rpRelease')
  a.deepEqual(await exportFile('rpSave'),live.checkpoint)
  a.match(read('rpSummary'),/left, right/)
 })
}
test().catch(e=>{console.error(e);process.exitCode=1})
