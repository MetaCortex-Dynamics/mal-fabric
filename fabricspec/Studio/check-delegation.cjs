'use strict'
const {a,sdk,el,click,read,file,exportFile,sha}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const req={request:'right'},sponsor={sponsor:'left'},join={join:'source'},emit={emit:'source'}
const forward={forward:'left'},cut={withdraw:'joined'},remove={withdraw:'forward'}
const pending=[req,sponsor],joined=[...pending,join],regular=[...joined,emit,emit],double=[...joined,forward,emit,emit]
const run=actions=>sdk.delegation({},actions)
async function test(){
 const plain=await run(regular),both=await run(double)
 a.deepEqual(plain.source,both.source);a.notDeepEqual(plain.holder,both.holder)
 a.deepEqual(plain.right,both.right);a.deepEqual(both.paths,[['joined','forward'],['joined','forward']])
 a.deepEqual(both.events[6].parents,[5,4,0])
 a.deepEqual(both.events[5].parents,[3,4])
 a.deepEqual(both.events[17].parents,[15,16])
 a.deepEqual(both.events[15].parents,[6,13]);a.deepEqual(both.events[16].parents,[7,14])
 a.deepEqual(both.events[14].parents,[3,13])
 const proof=await sdk.delegationTrace(both.checkpoint,17)
 a.deepEqual(proof.events.map(e=>e.id),[0,1,2,3,4,5,6,7,13,14,15,16,17])
 a.equal((await sdk.delegationVerify(both.checkpoint,proof)).verdict,'IF_THEN')
 proof.witnesses.find(w=>w.WHAT===17).WHENCE.WHICH.ordered.reverse()
 a.equal((await sdk.delegationVerify(both.checkpoint,proof)).issue,'proof-mismatch')
 const changed=structuredClone(both.checkpoint)
 changed.events[6].parents[0]=4;delete changed.receipt;changed.receipt=sha(JSON.stringify(changed))
 a.equal((await sdk.delegationVerify(changed)).issue,'checkpoint-mismatch')
 const fresh=await run([...joined,emit,cut,...joined,emit])
 a.notEqual(fresh.deliveries[0].origin,fresh.deliveries[1].origin)
 a.equal(fresh.events[fresh.deliveries[0].uses[0]].parents[0],6)
 a.notEqual(fresh.events[fresh.deliveries[1].uses[0]].parents[0],6)
 a.deepEqual((await run([...joined,cut,sponsor,join,emit])).right,[])
 const ignored=await run([...joined,{stale:cut},{stale:forward},{stale:emit},emit])
 a.deepEqual(ignored.paths,[['joined']])
 for(const action of [{withdraw:'left'},{forward:'right'},{request:'left'},{stale:{stale:join}}])a.equal((await run([action])).verdict,'NO')
 const full=await run([...joined,forward,...Array(252).fill(emit)])
 a.equal(full.right.length,252);a.equal((await sdk.delegationResume(full.checkpoint,[emit])).issue,'action-limit')
 await panel('delegation','dg',{},pending,async()=>{
  for(const [k,actions] of Object.entries({Begin:[],Regular:regular,Double:double,ForwardOnly:[forward,emit,emit],Withdraw:[...joined,emit,cut,emit],Fresh:fresh.actions,Control:[emit,...joined,emit,forward,emit,cut,emit,remove,emit],Stale:[...pending,{stale:join},emit]})){
   await click('dg'+k);a.deepEqual(await exportFile('dgSave'),(await run(actions)).checkpoint)
  }
  await click('dgRegular');const view=read('dgSource')
  await click('dgPin');await click('dgDouble')
  a.equal(read('dgSource'),view);a.match(read('dgComparison'),/Source views match/)
  for(const [key,point] of [['Double',both],['Regular',plain]]){
   await click('dg'+key);await click('dgProbe')
   a.match(read('dgFork'),/Without joined/)
   a.deepEqual(await exportFile('dgSave'),point.checkpoint)
   for(const [button,actions] of [['Without',[cut,emit]],['Baseline',[emit]],['Restore',[]]]){
    await click('dg'+button)
    const cp=(await sdk.delegationResume(point.checkpoint,actions)).checkpoint
    a.deepEqual(await exportFile('dgSave'),cp)
    await click('dgVerify');a.match(read('status'),/IF_THEN/)
   }
  }
  await click('dgBegin');await click('dgAsk');await click('dgSponsor')
  el.dgAction.value=JSON.stringify(join);await click('dgOutside')
  a.match(read('dgSummary'),/Necessity · MAYBE/)
  await click('dgJoin');await click('dgEmit')
  a.match(read('dgSummary'),/Necessity · IF_THEN/)
  await click('dgForward');await click('dgCut');a.match(read('dgSummary'),/Necessity · NO/)
  await click('dgRemove');a.match(read('dgSummary'),/Necessity · MAYBE/)
 })
 console.log('IF_THEN · pinned source, two saved forks, actual dual return, fresh rejoin, stale, 256 actions and presets')
}
test().catch(e=>{console.error(e);process.exitCode=1})
