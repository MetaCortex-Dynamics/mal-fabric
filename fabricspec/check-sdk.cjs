'use strict'
const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const sdk=require('./sdk.cjs')
const sha=x=>require('node:crypto').createHash('sha256').update(x).digest('hex')
const inspect=require('./Studio/inspection.cjs')
const [rows,pin]=require('./Studio/reducer.cjs')
async function main(){
 const seed=await sdk.sample()
 a.deepEqual(Object.keys((await sdk.describe()).operations).sort(),Object.keys(sdk).filter(k=>k!=='dispatch').sort())
 a.equal((await sdk.open(seed.checkpoint)).key,seed.key)
 const draft=await sdk.propose(seed.program,seed.key,'extra',['extra','document','later','arrived'])
 a.equal(draft.pending.at(-1).needs,'later')
 const resumed=await sdk.resume(draft.checkpoint,['later'])
 const proof=await sdk.trace(resumed.program,resumed.events.at(-1).id)
 a.equal((await sdk.verify(resumed.checkpoint,proof)).verdict,'IF_THEN')
 a.deepEqual((await sdk.compare(draft.program,resumed.program)).impact.pending.left,[{rule:'extra',needs:'later'}])
 const id=resumed.events.find(e=>e.position==='later').id
 a.equal((await sdk.uses(resumed.program,id)).uses[0].role,'right')
 const removal=await sdk.withdraw(resumed.program,resumed.key,id)
 a.deepEqual(removal.pending,draft.pending)
 a.equal((await sdk.returns(['AB','CA','AD'],'live')).bindings,1)
 console.log('SDK round trip complete')
 const triples=[]
 for(const x of ['a','b','c'])for(const y of ['a','b','c'])for(const z of ['a','b','c'])triples.push([x,y,z])
 let count=0
 for(const x of triples)for(const y of triples)for(let mask=0;mask<8;mask++){
  const program={rules:[['first',...x],['second',...y]],batches:[['a','b','c'].filter((s,i)=>mask&(1<<i))]}
  const run=await sdk.run(program),report=await sdk.verify(run.checkpoint)
  a.equal(report.verdict,'IF_THEN',JSON.stringify({program,report}))
  a.equal(report.projection.incidences,8)
  count++
 }
 a.equal(count,5832)
 console.log(count,'two-row programs with seed choices checked by the reducer')
 const program={rules:[['one','a','b','u'],['two','b','a','v'],['dormant','z','z','z'],['hole',null,'b','q']],batches:[[],['a'],[],['b'],['a']]}
 const result=await sdk.run(program)
 const report=await sdk.verify(result.checkpoint)
 a.equal(report.verdict,'IF_THEN')
 a.equal(report.projection.incomplete,1)
 a.deepEqual(report.projection.batches.map(b=>b.ready),[0,0,0,2,2])
 for(let i=0;i<rows.length;i++){
  const broken=inspect(rows.filter((r,j)=>j!==i),'negative-control')
  a.equal(broken.checkMarks(program,result).verdict,'NOT-SAME')
 }
 const weak=structuredClone(rows);weak[2][1]='left_arrived'
 const diagnostic=inspect(weak,'negative-control').checkMarks(program,result)
 a.equal(diagnostic.verdict,'NOT-SAME')
 a.deepEqual(diagnostic.batches[1].extra,['u'])
 const ordered=structuredClone(result.checkpoint)
 ordered.events[2].parents.reverse()
 const {receipt,...body}=ordered
 ordered.receipt=sha(JSON.stringify(body))
 a.equal((await sdk.open(ordered)).issue,'checkpoint-mismatch')
 a.equal((await sdk.verify(ordered)).issue,'checkpoint-mismatch')
 const limit={rules:Array.from({length:256},(_,j)=>['r'+j,'x'+j,'x'+j,'x'+(j+1)]).reverse(),
 batches:Array.from({length:32},()=>Array(64).fill('x0'))}
 const full=await sdk.run(limit)
 a.equal(full.events.length,2304)
 a.equal((await sdk.verify(full.checkpoint)).verdict,'IF_THEN')
 a.equal((await sdk.resume(full.checkpoint,[])).issue,'batches')
 console.log('Empty batches, isolated slots, missing role, unsupported cycle, four deleted rows, weakened conjunction, rehashed reverse order and 2,304-event limit checked')
}
main().catch(e=>{console.error(e);process.exitCode=1})
