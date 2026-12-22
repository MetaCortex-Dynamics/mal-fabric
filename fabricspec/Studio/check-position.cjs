'use strict'
const {a,sdk,click,read,file,exportFile,sha}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const p={cells:'single',pair:['u','v'],occurrences:[['left',[]],['right',[]],['u',[['start','left']]],['v',[['start','right']]],['k',[]],['other',[]]]}
const S=(a,b)=>({S:[a,b]}),O=(a,b)=>({O:[a,b]})
const d=[S('u','v'),S('v','u'),O('u','k'),O('v','k')],partial=d.slice(0,-1)
const more=names=>({...p,occurrences:[...p.occurrences,...names.map(z=>[z,[]])]})
const run=(actions,program=p)=>sdk.position(program,actions)
async function test(){
 const direct=await run(d),wait=await run(partial),clone=await run(d,{...p,cells:'clones'})
 a.equal(direct.profile,'IF_THEN');a.equal(wait.profile,'MAYBE')
 a.equal(clone.profile,'IF_THEN');a.equal(clone.position,'MAYBE')
 const proof=await sdk.positionTrace(direct.checkpoint,direct.focus)
 a.deepEqual(proof.events.filter(e=>e.kind==='root').map(e=>e.position),['left','right','k'])
 a.deepEqual(proof.events.at(-1).parents,[2,3,7,8,9,10])
 a.equal((await sdk.positionVerify(direct.checkpoint,proof)).verdict,'IF_THEN')
 proof.witnesses.at(-1).WHENCE.WHICH.ordered.reverse()
 a.equal((await sdk.positionVerify(direct.checkpoint,proof)).issue,'proof-mismatch')
 const bad=structuredClone(direct.checkpoint)
 bad.events[10].parents[2]=5;delete bad.receipt;bad.receipt=sha(JSON.stringify(bad))
 a.equal((await sdk.positionVerify(bad)).issue,'checkpoint-mismatch')
 const crossed=await run([...partial,O('v','other')]),stale=await run([...partial,{stale:d[3]}])
 for(const v of [stale,crossed,await run([...partial,d[2]])])a.equal(v.profile,'MAYBE')
 const diff=await run([O('v','u')]),negative=await run([{NO:['u','v']}])
 a.equal(diff.position,'NOT-SAME');a.equal(negative.position,'NOT-SAME')
 const conflict=await run([...d,O('u','v')])
 a.equal(conflict.profile,'NO');a.equal(conflict.conflicts.length,1)
 const cycles=[S('p','q'),S('q','u'),S('u','p'),S('q','v'),S('v','p'),...d.slice(2)]
 const extra=more(['p','q']),tri=await run(cycles,extra)
 a.equal(tri.profile,'IF_THEN');a.equal(tri.proofs.same.length,1)
 const split=await run([S('p','q'),S('q','u'),S('u','p'),S('h','j'),S('j','v'),S('v','h'),...d.slice(2)],more(['p','q','h','j']))
 a.equal(split.profile,'MAYBE')
 const route=[{NO:['a','b']},S('a','c'),S('c','b'),S('b','a'),S('u','a'),S('a','u'),S('v','b'),S('b','v')]
 const ar={...more(['a','c','b']),via:['c']},anchor=await run(route,ar)
 a.equal(anchor.profile,'NOT-SAME')
 for(const [seq,q,complete] of [[d,p,direct],[cycles,extra,tri],[route,ar,anchor]]){
  for(let i=0;i<=seq.length;i++){
   const cut=await run(seq.slice(0,i),q)
   const final=await sdk.positionResume(cut.checkpoint,seq.slice(i))
   a.deepEqual(final.checkpoint,complete.checkpoint)
   if(i<seq.length)a.equal((await run(seq.filter((_,j)=>i!==j),q)).profile,'MAYBE')
  }
 }
 const at={pair:['u','joint'],cells:'single',occurrences:[['root',[]],['u',[['seed','root']]],['v',[['seed','root']]],['joint',[['first','u'],['second','v']]]]}
 const inputs=[O('u','root'),O('v','root'),O('joint','root'),S('u','joint'),S('joint','u'),S('v','joint'),S('joint','v'),{project:'joint'}]
 const join=await run(inputs,at)
 a.deepEqual(join.projection.rows.at(-1).representatives,['u','v'])
 const hidden=await run(inputs.filter((_,i)=>i!==6),at)
 a.equal(hidden.projection.rows.at(-1).complete,'MAYBE')
 a.equal(hidden.projection.rows.at(-1).eligible,'NO')
 const open=await run(inputs,{...at,cells:'clones'})
 a.equal(open.projection.rows.at(-1).eligible,'MAYBE')
 const renamed=await run(d.map(v=>Object.fromEntries(Object.entries(v).map(([k,x])=>[k,x.map(z=>'r'+z)]))),{cells:'single',pair:['ru','rv'],occurrences:['ru','rv','rk'].map(z=>[z,[]])})
 a.equal(renamed.profile,direct.profile)
 a.equal((await run([{E:['u','v']}])).issue,'contact')
 console.log('direct',direct.receipt,'focus',direct.focus,'cycles',tri.focus,'anchor',anchor.focus,'join',join.focus)
 const common={...extra,common:['p','q']}
 const joined=[S('u','v'),S('v','p'),S('p','u'),S('u','q'),S('v','q'),...d.slice(2)]
 const sink=[...joined,S('p','q')],source=[...joined.slice(0,3),S('q','u'),S('q','v'),S('q','p'),...d.slice(2)]
 const out={Omit:await run(joined,common),Sink:await run(sink,common),Source:await run(source,common)}
 for(const seq of [sink,source]){
  a.equal((await run(seq,extra)).profile,'MAYBE')
  for(const deliveries of [seq,[S('v','u'),S('u','p'),S('p','v'),...seq.slice(3)]]){
   const final=await run(deliveries,common)
   a.equal(final.profile,'IF_THEN')
   for(let i=0;i<8;i++)a.equal((await run(deliveries.filter((_,j)=>j!==i),common)).profile,'MAYBE')
  }
 }
 console.log('common sink',out.Sink.receipt,'source',out.Source.receipt,'omission',out.Omit.profile)
 await panel('position','px',p,d,async()=>{
  for(const [k,v] of Object.entries({...out,Cycles:tri,Pending:wait,Stale:stale,Clone:clone,Conflict:conflict,Anchor:anchor,Join:join,Crossed:crossed})){
   await click('px'+k);a.deepEqual(await exportFile('pxSave'),v.checkpoint)
  }
  await file(wait.checkpoint,'pxFile');await click('pxFinish')
  a.deepEqual(await exportFile('pxSave'),direct.checkpoint)
  await click('pxOppose');a.match(read('pxSummary'),/Profile · NO/)
 })
}
test().catch(e=>{console.error(e);process.exitCode=1})
