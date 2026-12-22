'use strict'
const {a,sdk,click,read}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const p={rules:[['A','b','b','c'],['B','a','a','b'],['C','a','a','a']],batches:[['a']]}
const crossing={...p,rules:[['A','b','b','b'],...p.rules.slice(1)]}
const use={fire:['B',0,0]}
async function main(){
 a.deepEqual((await sdk.commitment(p)).chain.example,['C','B','A'])
 a.deepEqual((await sdk.commitment(p,[{capacity:4}])).chain.example,['C','C','B','A'])
 const crossed=await sdk.commitment(crossing,[use,use])
 a.equal(crossed.firings[0].returnPath,null)
 a.deepEqual(crossed.firings.map(x=>x.parents),[[0,0],[0,0]])
 const opened=await sdk.commitment({...crossing,rules:[...crossing.rules,['path','b','b','a']]},[use])
 a.deepEqual(opened.firings[0].returnPath,['path'])
 a.equal((await sdk.commitment(p,[{spend:1},use,use])).issue,'spent')
 a.equal((await sdk.commitment(p,[use,{spend:1}])).verdict,'NO')
 const all=[1,2,3,4,5]
 const pairs=all.flatMap(i=>all.filter(j=>j!==i).map(j=>[i,j]))
 const calls=all.map(()=>({...use}))
 const counts=[0,0,0]
 for(const x of pairs)for(const y of pairs)for(const z of pairs){
  const r=await sdk.commitment(p,[...calls,{returns:[x,y,z]}])
  const ids=r.groups[0].answers.map(x=>x.resident)
  a.deepEqual(ids.sort(),all.filter(i=>x.includes(i)&&y.includes(i)&&z.includes(i)))
  counts[ids.length]++
 }
 a.deepEqual(counts,[5520,2400,80])
 console.log('Three/four places, crossing, restored path, spent parents and 8000 actual recipient counts',counts)
 await panel('commitment','c',p,[],async()=>{
  await click('cFour');a.match(read('cChain'),/C → C → B → A/)
  await click('cCross');a.match(read('cRoute'),/no return/)
  await click('cCommon');a.match(read('cAnswers'),/#1/)
 })
}
main().catch(e=>{console.error(e);process.exitCode=1})
