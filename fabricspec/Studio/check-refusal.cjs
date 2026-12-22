'use strict'
const {a,sdk,click,read,exportFile,sha,file}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const p={own:'A',site:'D',link:'D',end:'R',contact:'CA',binding:'stable'}
const root={root:'u'},child={birth:['v',[['own','u']]]},bind=[{bind:['C','u']},{bind:['A','v']}]
const f={site:'CA'},h={same:'CA'},use=[{duty:'A'},{duty:'C'},{reply:'A'},{reply:'B'}]
const prefix=[root,child,...bind,h,...use],full=[...prefix,f]
const run=(seq,extra={})=>sdk.refusal({...p,...extra},seq)
async function test(){
 const open=await run(prefix),ok=await run(full)
 a.equal(open.occurrence,'NO');a.equal(open.spatial,'MAYBE');a.equal(open.anchor,null)
 a.equal(ok.spatial,'NO');a.deepEqual(ok.offers,['B'])
 a.deepEqual(ok.path,[{parent:4,role:'own',slot:0,child:5}])
 for(let k=0;k<=full.length;k++){
  const t=await run(full.slice(0,k))
  a.deepEqual((await sdk.refusalResume(t.checkpoint,full.slice(k))).checkpoint,ok.checkpoint)
 }
 const held=await run(full,{held:['v']})
 a.equal(held.occurrence,'MAYBE');a.equal(held.spatial,'MAYBE')
 const late=await sdk.refusalResume(held.checkpoint,[{stale:{release:'v'}}])
 a.equal(late.anchor,null)
 const released=await sdk.refusalResume(held.checkpoint,[{release:'v'}])
 const proof=await sdk.refusalTrace(released.checkpoint,released.supports[0])
 a(proof.events.some(e=>e.kind==='release'))
 a.equal((await sdk.refusalVerify(released.checkpoint,proof)).verdict,'IF_THEN')
 const q=proof.witnesses.find(w=>w.WHAT===released.anchor)
 q.WHENCE.WHICH.ordered.reverse()
 a.equal((await sdk.refusalVerify(released.checkpoint,proof)).issue,'proof-mismatch')
 const chain=await run([root,{root:'h'},{birth:['m',[['site','u']]]},{birth:['v',[['own','h'],['link','m']]]},...bind,f,h,...use])
 a.deepEqual(chain.path.map(s=>s.role),['site','link'])
 const slice=await sdk.refusalTrace(chain.checkpoint,chain.supports[0])
 a(slice.events.some(e=>e.position==='h'))
 const bad=structuredClone(chain.checkpoint)
 bad.events[chain.path[1].child].parents.reverse()
 delete bad.receipt;bad.receipt=sha(JSON.stringify(bad))
 a.equal((await sdk.refusalVerify(bad)).issue,'checkpoint-mismatch')
 const roots=await run([root,{root:'v'},...bind,f,h,...use])
 a.equal(roots.occurrence,'MAYBE');a.equal(roots.spatial,'MAYBE')
 const fresh=await run([root,child,{bind:['A','u']},{bind:['A','v']},{site:'AA'},{same:'AA'}],{contact:'AA',binding:'fresh'})
 a.equal(fresh.occurrence,'NO');a.equal(fresh.spatial,'IF_THEN');a.equal(fresh.anchor,null)
 const alias=await run([root,bind[0],{bind:['A','u']},f,h],{target:'u'})
 a.equal(alias.occurrence,'MAYBE');a.equal(alias.spatial,'MAYBE')
 const cross=await run([root,child,{bind:['D','u']},bind[1],{site:'DA'},{site:'AD'}],{contact:'DA'})
 a.equal(cross.occurrence,'NO');a.equal(cross.spatial,'IF_THEN')
 const conflict=await run([...full,{site:'AC'}]),rebinding=await run([...full,{bind:['C','v']}])
 for(const t of [conflict,rebinding]){
  a.equal(t.spatial,'NOT-SAME');a.equal(t.anchor,ok.anchor);a.deepEqual(t.offers,[])
  a.deepEqual(t.events.slice(0,ok.events.length),ok.events)
 }
 const stale=await run([...prefix,{stale:f}])
 a.equal(stale.spatial,'MAYBE')
 a.equal((await run([...full,{stale:{site:'AC'}},{stale:{bind:['C','v']}}])).spatial,'NO')
 a.equal((await run([child])).issue,'parent')
 a.equal((await run([root,root])).issue,'handle')
 const seed=await run(use,{binding:'first',founding:{seat:'C',order:['CC','CA','AB','BC']}})
 a.equal(seed.source,'n0');a.equal(seed.target,'n8');a.deepEqual(seed.offers,['B'])
 a.deepEqual(seed.founding.first.map(v=>v.reverse),['AC','BA'])
 a(seed.founding.allControl.some(v=>v.reverse==='CC'))
 console.log('demo',ok.receipt,'anchor',ok.anchor,'support',ok.supports,'seed',seed.receipt)
 await panel('refusal','rf',p,full,async()=>{
  for(const [key,v] of Object.entries({Seed:seed,Hold:held,Chain:chain,Pending:open,Roots:roots,Fresh:fresh,Alias:alias,Cross:cross,Conflict:conflict,Rebind:rebinding,Stale:stale})){
   await click('rf'+key);a.deepEqual(await exportFile('rfSave'),v.checkpoint)
  }
  await file(held.checkpoint,'rfFile');await click('rfRelease')
  a.deepEqual(await exportFile('rfSave'),released.checkpoint)
  await click('rfPending');await click('rfSite')
  a.match(read('rfSummary'),/Covered offers · B/)
  a.deepEqual(await exportFile('rfSave'),ok.checkpoint)
 })
}
test().catch(e=>{console.error(e);process.exitCode=1})
