'use strict'
const {a,sdk,el,click,read,file,exportFile,sha}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const program=(left='ABC',mode='shared',supports='')=>({mode,left:[...left],...(supports?{supports:[...supports]}:{})})
const de={end:'direct'},le={end:'left'},d=[1,2,3].map(direct=>({direct})),l=[1,2,3,4,5,6].map(left=>({left}))
const ordered=n=>[...d,...l.slice(0,n)],complete=[...ordered(3),de,le]
const late=[le,de,d[2],l[2],d[1],l[0],d[0]]
const run=(p,actions=complete)=>sdk.fidelity(p,actions)
async function test(){
 const waiting=await run(program(),late)
 a.equal(waiting.local,'MAYBE');a.deepEqual(waiting.pairs,[['A','A']])
 const restored=await sdk.fidelityResume(waiting.checkpoint,[l[1]])
 a.deepEqual(restored.history.at(-1).formed,[31,34,37])
 const clean=await run(program()),hidden=await run(program('ACB','shared','ABC'))
 a.deepEqual(clean.view,hidden.view);a.equal(hidden.local,'IF_THEN');a.equal(hidden.observer,'NOT-SAME')
 const crossed=await run(program('ACB')),changed=await run(program('ABC','shared','ACB'))
 a.deepEqual(crossed.view,changed.view);a.equal(changed.local,'NOT-SAME');a.equal(changed.observer,'MAYBE')
 a.deepEqual(crossed.pairs,[['A','A']]);a.deepEqual(crossed.grounds.at(-1).labels,['B','C'])
 const proof=await sdk.fidelityTrace(hidden.checkpoint,28)
 a.deepEqual(hidden.events[28].parents,[26,27])
 a.equal((await sdk.fidelityVerify(hidden.checkpoint,proof)).verdict,'IF_THEN')
 proof.witnesses.find(w=>w.WHAT===28).WHENCE.WHICH.ordered.reverse()
 a.equal((await sdk.fidelityVerify(hidden.checkpoint,proof)).issue,'proof-mismatch')
 const tampered=structuredClone(hidden.checkpoint)
 const second=tampered.events.find(e=>e.kind==='leg'&&e.position==='left'&&e.detail.slot===2)
 a.equal(second.parents[1],4)
 second.parents[1]=6;delete tampered.receipt;tampered.receipt=sha(JSON.stringify(tampered))
 a.equal((await sdk.fidelityVerify(tampered)).issue,'checkpoint-mismatch')
 const external=await run(program('XXX'))
 const legs=external.events.filter(e=>e.kind==='leg'&&e.position==='left')
 a.equal(new Set(legs.map(e=>e.parents[1])).size,1)
 a.equal(new Set(legs.map(e=>e.parents[0])).size,3)
 const duplicate=await run(program(),[...complete,...complete])
 a.deepEqual(duplicate.pairs,clean.pairs)
 a.equal((await run(program(),[{stale:de},{stale:le},...ordered(3)])).local,'MAYBE')
 for(const p of [{mode:'shared',left:['Z']},program('ABC','shared','AX'),program('AAAAAAA'),program('ABC','lookup')])a.equal((await run(p,[])).verdict,'NO')
 for(const q of [{direct:0},{left:4},{end:'right'},{stale:{stale:le}}])a.equal((await run(program(),[q])).verdict,'NO')
 const full=await run(program(),Array(256).fill(de))
 a.equal((await sdk.fidelityResume(full.checkpoint,[le])).issue,'action-limit')
 await panel('fidelity','fd',program(),late,async()=>{
  for(const [key,p,actions] of [
    ['Clean',program(),complete],['Cross',program('ACB'),complete],['Anonymous',program('ACB','anonymous'),complete],
    ['Hidden',program('ACB','shared','ABC'),complete],['Spurious',program('ABC','shared','ACB'),complete],
    ['Short',program('AB'),[...ordered(2),de]],['Extra',program('ABCA'),[...ordered(4),le]],['Open',program(),ordered(3)]
  ]){
   await click('fd'+key);a.deepEqual(await exportFile('fdSave'),(await run(p,actions)).checkpoint)
  }
  await file(waiting.checkpoint,'fdFile');await click('fdL2')
  a.deepEqual(await exportFile('fdSave'),restored.checkpoint)
  await click('fdClean');await click('fdPin');await click('fdHidden')
  a.match(read('fdComparison'),/Local event views match/);a.equal(el.fdEvent.value,'28')
  await click('fdVerify');a.match(read('status'),/IF_THEN/)
  await click('fdSpurious');a.equal(el.fdEvent.value,'28')
  el.fdOrder.value='ACB';el.fdSupports.value='';el.fdMode.value='anonymous';await click('fdReplay')
  a.equal((await exportFile('fdSave')).observer,'NOT-SAME')
  for(const [key,end] of [['Short','LE'],['Extra','DE']]){
   await click('fd'+key);a.match(read('fdSummary'),/Local · MAYBE/)
   await click('fd'+end);a.match(read('fdSummary'),/Local · NOT-SAME/)
  }
 })
 console.log('IF_THEN · early final successors, withheld middle, crossing, altered support, actual origins, pinned projection, 256 actions')
}
test().catch(e=>{console.error(e);process.exitCode=1})
