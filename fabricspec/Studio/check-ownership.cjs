'use strict'
const {a,sdk,el,click,read,exportFile}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const program={rules:[['lookup','R','T','A'],['receive','R','A','done']],batches:[['R','T']]}
async function main(){
 const q=(rules,batch)=>sdk.ownership({rules,batches:[batch]})
 const r=await sdk.ownership(program)
 a.equal(r.histories,2);a.deepEqual(r.completion.values,['right'])
 const x=await q([program.rules[0],['copy','R','R','copy'],['receive','copy','A','done']],['R','T'])
 a.equal(x.completion.verdict,'NOT-SAME')
 for(const c of x.candidates){
  const witness=await sdk.ownershipResume(x.checkpoint,[{order:c.order}])
  const e=witness.events.find(t=>t.detail.token===c.founder)
  a.equal(e.parents[0]>e.parents[1]?'left':'right',c.side)
 }
 for(const order of [['i0'],['i0','i0'],['r0','i0','i1','r1']])a.equal((await sdk.ownershipResume(r.checkpoint,[{order}])).verdict,'NO')
 const aliases=await q([['alias','X','X','A']],['X','X'])
 a.deepEqual(aliases.completion.values,['both']);a.equal(aliases.supplier.verdict,'NOT-SAME')
 const loop=await q([['first','X','X','A'],['loop','A','A','A']],['X'])
 a.deepEqual(loop.founder.values,['r0'])
 const waiting=await q([['waiting','X','Q','waiting'],['one','X','X','done'],['two','Y','Y','done']],['X','Y'])
 a.equal(waiting.founder.verdict,'NOT-SAME');a.equal(waiting.pending.length,1)
 a.equal(waiting.histories,6);a.equal(waiting.futureExclusion,'MAYBE');a(waiting.localReturn!==null)
 a.equal((await q([],Array(8).fill('A'))).histories,40320)
 a.equal((await q([],Array(9).fill('A'))).verdict,'NO')
 console.log('All 40,320 orders at eight independent deliveries, forced role, split, tied alias, alternatives, blocked and incomplete orders checked')
 await panel('ownership','o',program,[],async()=>{
  await click('oSplit');a.match(read('oSummary'),/Last role · NOT-SAME/)
  el.oVariant.value='1';await click('oReplay')
  a.deepEqual((await exportFile('oSave')).order,x.candidates[1].order)
  await click('oRival');a.match(read('oSummary'),/Founder · NOT-SAME/)
 })
}
main().catch(e=>{console.error(e);process.exitCode=1})
