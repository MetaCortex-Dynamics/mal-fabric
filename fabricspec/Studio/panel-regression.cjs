'use strict'
const {a,sdk,cli,env,el,click,read,file,exportFile,sha}=require('./test-panel.cjs')
module.exports=async function panel(name,prefix,program,actions=[],extra=async()=>{}){
 const demo=await sdk[name](program,actions)
 a.equal(demo.verdict,'IF_THEN')
 a.deepEqual(cli({v:2,op:name,program,actions}),demo)
 const proof=await sdk[name+'Trace'](demo.checkpoint,demo.events.at(-1).id)
 const verified=await sdk[name+'Verify'](demo.checkpoint,proof)
 a.equal(verified.verdict,'IF_THEN')
 proof.witnesses.at(-1).WHENCE.WHERE='substituted'
 a.equal((await sdk[name+'Verify'](demo.checkpoint,proof)).issue,'proof-mismatch')
 const bad=structuredClone(demo.checkpoint)
 bad.events.at(-1).position='substituted'
 delete bad.receipt;bad.receipt=sha(JSON.stringify(bad))
 a.equal((await sdk[name+'Verify'](bad)).issue,'checkpoint-mismatch')
 a.deepEqual(cli(demo.checkpoint,[name+'Resume']),await sdk[name+'Resume'](demo.checkpoint))
 await env.check.ready;await click('lesson')
 const before=env.check.finite()
 await click(name+'Tab');await click(prefix+'Demo')
 a.deepEqual(await exportFile(prefix+'Save'),demo.checkpoint)
 await click(prefix+'Verify');a.match(read('status'),/IF_THEN/)
 await extra()
 await file(demo.checkpoint,prefix+'File')
 a.deepEqual(await exportFile(prefix+'Save'),demo.checkpoint)
 await click('editTab');a.equal(env.check.finite(),before)
 console.log(name,'ordered proof, resealed record, CLI, SDK, Studio controls, reopen and finite state checked')
}
