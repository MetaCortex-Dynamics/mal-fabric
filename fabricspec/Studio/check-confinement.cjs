'use strict'
const {a,sdk,el,click,read,file,exportFile,sha}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const retained={mode:'retained'},payload={mode:'payload'}
const l={finish:'left'},r={finish:'right'},see={observe:'left'}
const ll={offer:['left','left']},lr={offer:['left','right']},rr={offer:['right','right']}
const both=[l,r,ll,rr],run=(actions,program=retained)=>sdk.confinement(program,actions)
async function test(){
 const waiting=await run([l]),good=await run([l,ll]),guard=await run([l,lr]),swap=await run([l,lr],payload)
 const after=await run([l,ll,see])
 a.deepEqual(good.returns,after.returns);a.deepEqual(good.uses,after.uses)
 a.deepEqual(good.events,after.events.slice(0,-1))
 a.equal(after.observations[0].payload,'same');a.equal(after.secrecy,'NO')
 a.equal(guard.observations[0].status,'foreign');a.deepEqual(guard.uses,waiting.uses)
 a.equal(good.route,'IF_THEN');a.equal(swap.route,'NOT-SAME')
 a.deepEqual(good.returns[0].occurrences,[3,1,0]);a.deepEqual(swap.returns[0].occurrences,[3,5,0])
 a.deepEqual(good.returns[0].uses,[4,2]);a.deepEqual(swap.returns[0].uses,[8,6])
 const proof=await sdk.confinementTrace(swap.checkpoint,12)
 a.deepEqual(proof.events.map(e=>e.id),[0,1,3,5,6,7,8,9,10,11,12])
 a.equal((await sdk.confinementVerify(swap.checkpoint,proof)).verdict,'IF_THEN')
 proof.witnesses.find(w=>w.WHAT===10).WHENCE.WHICH.ordered.reverse()
 a.equal((await sdk.confinementVerify(swap.checkpoint,proof)).issue,'proof-mismatch')
 const altered=structuredClone(swap.checkpoint)
 altered.events[10].parents[1]=4;delete altered.receipt;altered.receipt=sha(JSON.stringify(altered))
 a.equal((await sdk.confinementVerify(altered)).issue,'checkpoint-mismatch')
 const cold=await run([{stale:l},ll]);a.deepEqual(cold.finished,[]);a.deepEqual(cold.events[9].parents,[])
 const early=await run([lr,l]);a.equal(early.observation,'MAYBE');a.equal(early.route,'MAYBE')
 for(const p of [retained,payload]){
  const paid=await run([...both,lr],p)
  a.equal(paid.returns.length,2);a.equal(paid.observations[0].status,'spent')
  const stale=await run([l,{stale:see},{stale:lr},ll],p)
  a.equal(stale.route,'IF_THEN');a.equal(stale.secrecy,'MAYBE')
  const dup=await run([l,l,ll,ll],p)
  a.equal(dup.returns.length,1);a.equal(dup.uses[0].completion,9)
 }
 for(const action of [{finish:'end'},{observe:'outside'},{offer:['left','root']},{stale:{stale:l}},{offer:['left','right',1]}])a.equal((await run([action])).verdict,'NO')
 a.equal((await run([],{mode:'retained',grant:'right'})).verdict,'NO')
 const full=await run(Array(256).fill(l))
 a.equal((await sdk.confinementResume(full.checkpoint,[ll])).issue,'action-limit')
 await panel('confinement','cn',retained,[l],async()=>{
  for(const [k,actions] of Object.entries({Guard:[l,lr],Swap:[l,lr],Both:both,Silent:[l,ll,see],Late:[...both,lr],Stale:[l,{stale:lr}]})){
   await click('cn'+k);a.deepEqual(await exportFile('cnSave'),(await run(actions,k==='Swap'?payload:retained)).checkpoint)
  }
  await file(waiting.checkpoint,'cnFile')
  await click('cnLR');a.match(read('cnReads'),/foreign/)
  await click('cnLL');a.match(read('cnSummary'),/Route · IF_THEN/)
  await click('cnSee');a.match(read('cnReads'),/outside/)
  await click('cnRight');await click('cnRR');a.match(read('cnSummary'),/Pending uses · none/)
  await click('cnVerify');a.match(read('status'),/IF_THEN/)
  el.cnMode.value='payload';await click('cnBegin');await click('cnLeft')
  el.cnAction.value=JSON.stringify(lr);await click('cnOutside');a.match(read('cnSummary'),/Secrecy · MAYBE/)
  await click('cnDeliver');a.match(read('cnSummary'),/Route · NOT-SAME/)
 })
 console.log('IF_THEN · outside read, spent target, same-root substitution, role reversal, independent returns, stale, 256 actions and presets')
}
test().catch(e=>{console.error(e);process.exitCode=1})
