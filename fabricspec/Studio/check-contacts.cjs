'use strict'
const {a,sdk,click,read}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const p={sources:['X','Y']}
const actions=[{pair:[0,1,'U']},{pair:[0,1,'V']},{pair:[2,2,'L']},{pair:[2,2,'M']},{pair:[4,5,'Q']},{hold:2},{issue:6},{scan:1},{pair:[3,3,'N']},{issue:7},{scan:1}]
const run=actions=>sdk.contacts(p,actions)
async function test(){
 const a1=['L','RL'],a2=['R','LL']
 for(const x of [a1,a2])a.equal((await run([{meet:[x]}])).meeting.verdict,'IF_THEN')
 a.equal((await run([{meet:[a1,a2]}])).meeting.verdict,'NO')
 a.equal((await run([{meet:[['L','R'],['LL','R']]}])).meeting.verdict,'NO')
 const r=await run(actions)
 a.deepEqual(r.work[0].minimal,[[2],[4,5]])
 a.deepEqual(r.work.map(w=>w.outlets),[[],[0,1]])
 const next=await sdk.contactsResume(r.checkpoint,[{release:2},{scan:1}])
 a.deepEqual(next.work[0].outlets,[0,1])
 a.equal(next.work[0].signals[6],r.work[0].signals[6])
 const alternate=structuredClone(actions);alternate[3].pair=[3,3,'M']
 a.deepEqual((await run(alternate)).work[0].indispensable,[])
 a.deepEqual((await run([{renewal:[3,[0,1],1]}])).sharing.forced,[0,1])
 a.deepEqual((await run([{renewal:[3,[0,1],2]}])).sharing.forced,[])
 let count=0
 for(let i=0;i<4;i++)for(let j=0;j<9;j++)for(let k=0;k<16;k++){
  const triples=[i,j,k].map((x,n)=>({pair:[x%(n+2),Math.floor(x/(n+2)),'N']}))
  const s=await run([...triples,{issue:4},{scan:1}])
  const paths=n=>n<2?[[]]:s.nodes[n].parents.flatMap(x=>paths(x).map(t=>n===4?t:[n,...t]))
  const alternatives=paths(4)
  const sets=[[2],[3],[2,3]].filter(set=>alternatives.every(t=>t.some(n=>set.includes(n))))
  a.deepEqual(s.work[0].minimal,sets.filter(set=>!sets.some(o=>o.length<set.length)))
  count++
 }
 console.log('Checked',count,'ordered pair layouts by independent paths, separate claims, shared cycle, first-use renewal, missing relay and release')
 await panel('contacts','k',p,actions,async()=>{
  await click('kRestore');a.match(read('kWork'),/Node 6 → 0, 1/)
  await click('kConflict');a.match(read('kConflictResult'),/^NO/)
  await click('kRenew');a.match(read('kSharing'),/Forced duties · 0, 1/)
 })
}
test().catch(e=>{console.error(e);process.exitCode=1})
