'use strict'
const {a,env,el,read,click,exportFile,file,sdk,sha,cli}=require('./test-panel.cjs')
const p={rules:[['first','A','A','B'],['second','B','B','C']],batches:[['A']]}
const test=(actions=[])=>sdk.interpret(p,actions)
async function main(){
 const r=await test()
 a.deepEqual(r.exported,['A','B','C'])
 const t=await sdk.interpretTrace(r.checkpoint,r.events.at(-1).id)
 a(t.events.some(e=>e.kind==='present'&&e.detail.fact===26))
 a(t.events.some(e=>e.kind==='outer-fact'&&e.detail.fact===1682))
 const ancestry=new Set([r.events.at(-1).parents[0]])
 for(const id of ancestry)for(const parent of r.events[id].parents)ancestry.add(parent)
 for(const fact of [26,1682])a([...ancestry].some(i=>r.events[i].detail.fact===fact))
 a.equal((await sdk.interpretVerify(r.checkpoint,t)).verdict,'IF_THEN')
 t.witnesses.at(-1).WHENCE.WHICH.ordered.reverse()
 a.equal((await sdk.interpretVerify(r.checkpoint,t)).issue,'proof-mismatch')
 const damaged=structuredClone(r.checkpoint);damaged.exported.length=0;delete damaged.receipt;damaged.receipt=sha(JSON.stringify(damaged))
 a.equal((await sdk.interpretVerify(damaged)).issue,'checkpoint-mismatch')
 a.deepEqual(cli({v:2,op:'interpret',program:p}),r)
 a.deepEqual(cli(r.checkpoint,['interpretVerify']),await sdk.interpretVerify(r.checkpoint))
 const conflict=await test([{add:24}])
 a.equal(conflict.admission,'NO');a.deepEqual(conflict.observed,r.source)
 a.equal((await test([{withhold:25}])).admission,'NO')
 const changed=await test([{remove:26},{add:24}])
 a.equal(changed.admission,'IF_THEN');a.equal(changed.closure,'IF_THEN')
 a.equal(changed.sourceAgreement,'NOT-SAME')
 const defective=await test([{omit:1682}])
 a.equal(defective.projectionAgreement,'NOT-SAME')
 a.equal(defective.sourceAgreement,'NOT-SAME')
 a.deepEqual(defective.observed,['A','B'])
 const deficient=await test([{claim:['A']}])
 a.equal(deficient.closure,'NOT-SAME');a(deficient.certificate.openRows.length)
 const unsupported=await test([{omit:1682},{claim:['A','B','C']}])
 a.deepEqual(unsupported.certificate.unsupported,[2])
 for(const x of [conflict,changed,defective,deficient,unsupported,await test([{permit:0}])])a.deepEqual(x.exported,[])
 const repaired=await sdk.interpretResume(defective.checkpoint,[{restore:1682}])
 a.deepEqual(repaired.exported,r.exported)
 a.deepEqual(repaired,await sdk.dispatch({v:2,op:'interpretResume',checkpoint:defective.checkpoint,actions:[{restore:1682}]}))
 a.deepEqual(repaired.checkpoint,(await test([{omit:1682},{restore:1682}])).checkpoint)
 console.log('Application link 26 and interpreter link 1682 in actual C ancestry. Checkpoint, proof, omitted absence, conflict, edit, candidate, permission, CLI and restore checked.')
 await env.check.ready
 await click('interpretTab');await click('iDemo')
 a.deepEqual(await exportFile('iSave'),r.checkpoint)
 for(const [button,expected] of [['iExtra',conflict],['iDifferent',changed],['iDefect',defective]]){
  await click(button);a.deepEqual(await exportFile('iSave'),expected.checkpoint)
 }
 await click('iDemo');el.iCandidate.value='["A"]';await click('iClaim')
 a.deepEqual(await exportFile('iSave'),deficient.checkpoint)
 await file(r.checkpoint,'iFile');await click('iVerify');a.match(read('status'),/IF_THEN/)
 el.iProgram.value=JSON.stringify({...p,batches:[['B']]});await click('iRun')
 a.deepEqual((await exportFile('iSave')).source,['B','C'])
 console.log('Packaged UI controls, amended program and workspace round trip checked')
 let total=0
 for(let n=0;n<729;n++){
  const digits=n.toString(3).padStart(6,'0').split('').map(x=>'ABC'[x])
  const rules=[['first',...digits.slice(0,3)],['second',...digits.slice(3)]]
  for(let m=0;m<8;m++){
   const seeds=[...'ABC'].filter((_,i)=>m&(1<<i))
   const expected=new Set(seeds)
   for(let k=0;k<2;k++)for(const [,x,y,z] of rules)if(expected.has(x)&&expected.has(y))expected.add(z)
   const actual=await sdk.interpret({rules,batches:[seeds]})
   a.deepEqual(actual.exported,[...expected].sort())
   a.deepEqual(actual.interpretation.lower,actual.interpretation.projected)
   total++
  }
 }
 console.log(total,'encoded programs and seed sets including empty seed and repeated operands')
}
main().catch(e=>{console.error(e);process.exitCode=1})
