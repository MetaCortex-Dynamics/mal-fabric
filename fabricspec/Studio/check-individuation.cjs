'use strict'
const {a,sdk,click,read,file,exportFile,sha}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const local={binding:'local'},unbound={binding:'unbound'}
const L={deposit:'L'},R={deposit:'R'},u={probe:'u'},v={probe:'v'},start=[L,R,u,v]
const cross={return:['v','L']},close={snapshot:['u',['L']]},own=[...start,{return:['u','L']},{return:['v','R']}]
const run=(seq,p=local)=>sdk.individuation(p,seq)
async function test(){
 const wait=await run(own),shared=await run([...start,cross]),split=await run([...start,close])
 const relay=await run([...start,cross],unbound),partition=await run([...start,close],unbound)
 const early=await run([L,u,close,R]),conflict=await run([...start,close,cross]),stale=await run([...own,{stale:cross}])
 for(const [v,w] of [[shared,relay],[split,partition]]){
  a.equal(v.channel,w.channel);a.equal(w.position,'MAYBE')
  a.deepEqual(v.events.filter(e=>e.kind!=='observation'),w.events.filter(e=>e.kind!=='observation'))
  a.deepEqual(v.observations,w.observations)
 }
 a.equal(wait.position,'MAYBE');a.equal(shared.position,'IF_THEN');a.equal(split.position,'NOT-SAME')
 a.equal(conflict.position,'NO');a.equal(stale.position,'MAYBE');a.equal(early.position,'MAYBE')
 const proof=await sdk.individuationTrace(shared.checkpoint,shared.focus)
 const returnEvent=proof.events.find(e=>e.kind==='return')
 a.deepEqual(returnEvent.parents,[13,10]);a.deepEqual(returnEvent.roles,['bound probe','origin L'])
 a(proof.events.some(e=>e.kind==='profile'))
 a.equal((await sdk.individuationVerify(shared.checkpoint,proof)).verdict,'IF_THEN')
 proof.witnesses.find(e=>e.WHAT===returnEvent.id).WHENCE.WHICH.ordered.reverse()
 a.equal((await sdk.individuationVerify(shared.checkpoint,proof)).issue,'proof-mismatch')
 const corrupt=structuredClone(shared.checkpoint);corrupt.events[returnEvent.id].parents[1]=11;delete corrupt.receipt;corrupt.receipt=sha(JSON.stringify(corrupt))
 a.equal((await sdk.individuationVerify(corrupt)).issue,'checkpoint-mismatch')
 const old=await run([L,u,R,u,{snapshot:['u',['L'],0]}])
 a.equal(old.position,'MAYBE');a.equal(old.probes[0].post,0)
 const latest=await run([L,u,R,u,{snapshot:['u',['L'],1]}]);a.equal(latest.position,'NOT-SAME')
 for(const seq of [[...start,{return:['u','L',1]}],[u,L,{return:['u','L']}],[...start,{snapshot:['u',[]]}],[...start,{snapshot:['u',['R']]}]])a.equal((await run(seq)).position,'NO')
 a.equal((await run([L,R,cross])).issue,'probe-required')
 const noisy=await run([L,R,{interfere:'v'},u,v,{return:['v','I1']},cross])
 a.equal(noisy.position,'IF_THEN');a.equal(noisy.deposits.length,3)
 a.equal(noisy.events[noisy.deposits[0].id].detail.payload,noisy.events[noisy.deposits[2].id].detail.payload)
 a.equal((await run([L,L,R,R,u,v,cross])).deposits.length,2)
 const seq=Array.from({length:32},(_,i)=>({receive:i%2?['u','v']:['v','u']}))
 const extended=await run(seq)
 a.equal(extended.position,'MAYBE');a.equal(extended.events.length,42)
 const after=await sdk.individuationResume(extended.checkpoint,[...start,cross])
 a.equal(after.position,'IF_THEN')
 const trace=await sdk.individuationTrace(after.checkpoint,after.focus)
 a.equal(trace.events.filter(e=>e.kind==='receive').length,32)
 await panel('individuation','ix',local,own,async()=>{
  for(const [k,v] of Object.entries({Shared:shared,Split:split,Copied:relay,Separate:partition,Early:early,Conflict:conflict,Stale:stale})){
   await click('ix'+k);a.deepEqual(await exportFile('ixSave'),v.checkpoint)
  }
  await file(wait.checkpoint,'ixFile');await click('ixCross');a.match(read('ixSummary'),/Position · IF_THEN/)
  await click('ixContinue');a.match(read('ixSummary'),/Position · IF_THEN/)
  await click('ixClose');a.match(read('ixSummary'),/Position · NO/)
 })
 console.log('IF_THEN · snapshots, interference, stale, crossed probe, unbound, 32 continued receipts and replay')
}
test().catch(e=>{console.error(e);process.exitCode=1})
