'use strict'
const fs=require('node:fs'),a=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path')
const dispatch=require('./agent.cjs')
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
const ids=[...html.matchAll(/\bid="([\w-]+)"/g)].map(m=>m[1])
a.equal(new Set(ids).size,ids.length)
const el=Object.fromEntries(ids.map(k=>[k,{value:'',setAttribute(key,value){this[key]=value},focus(){}}]))
const script=html.split('<script>')[1].split('</script>')[0]
let download
const env={crypto:globalThis.crypto,TextEncoder,structuredClone,Blob,URL:{createObjectURL:blob=>blob,revokeObjectURL(){}},setTimeout:fn=>fn(),
 document:{getElementById:id=>{a(el[id],id);return el[id]},createElement:name=>{a.equal(name,'a');return {click(){download=this.href}}}}}
vm.runInNewContext(script.replace(/\}\)\(\);\s*$/,'globalThis.check={ready,finite:()=>JSON.stringify([model,past,future]),dispatch};})();'),env)
const click=(key,ev={})=>el[key].onclick(ev)
const read=key=>el[key].textContent
const exportFile=async key=>{download=null;await click(key);a(download,key);return JSON.parse(await download.text())}
const save=()=>exportFile('sSave')
const file=async (data,key='sFile')=>{
 const raw=JSON.stringify(data)
 el[key].files=[{name:'fixture.json',size:raw.length,text:async()=>raw}]
 await el[key].onchange()
}
const sdk=require('../sdk.cjs'),cp=require('node:child_process')
const sha=x=>require('node:crypto').createHash('sha256').update(x).digest('hex')
const cli=(v,args=[],exit=0)=>{
 const result=cp.spawnSync(process.execPath,[path.join(__dirname,'agent.cjs'),...args],{input:JSON.stringify(v),encoding:'utf8'})
 a.equal(result.status,exit,result.stderr)
 return JSON.parse(result.stdout)
}
const scan={scan:1},serve=(h,i,k)=>({serve:[h,i,k]})
const profile={transport:'copy'}
const original=[{issue:1},serve(0,0,'X'),serve(0,0,'Y'),scan,{emit:0},{deliver:0},{retire:0}]
const demo=[...original,{issue:2},serve(1,0,'X'),serve(1,1,'Y'),{deliver:1},scan]
const due=[serve(1,0,'Y'),scan,{emit:1},{deliver:2},{retire:1}]
const paid=x=>x.earned!==null
async function controls(){
 const closed=await sdk.service({transport:'closed'},original),stale=await sdk.service(profile,original)
 a.deepEqual(closed.events,stale.events)
 a.equal(closed.holders[0].drainage,'IF_THEN')
 a.equal(stale.holders[0].drainage,'MAYBE')
 a.equal(stale.packets.filter(x=>x.delivered===null).length,1)
 a.equal((await sdk.serviceResume(closed.checkpoint,[{emit:0}])).issue,'closed')
 const quiet=await sdk.serviceResume(stale.checkpoint,[{issue:2},{deliver:1},scan])
 a.equal(quiet.holders[1].earned,null)
 a.notEqual(quiet.holders[1].pooled,null)
 const calls=await sdk.service({transport:'persistent'},[...original,{issue:1},serve(1,0,'X'),serve(1,0,'Y'),scan,{emit:1},{emit:0}])
 a.deepEqual(calls.recipient,{presence:[0,1],last:0,calls:3})
 a.equal(calls.holders[0].emissions.length,2)
 a.equal(calls.holders[0].drainage,'MAYBE')
 console.log('Closed vs invisible copy, stale unit without fresh work, repeated A B A and persistent presence')
 const both=await sdk.service(profile,[{issue:2},serve(0,1,'Y'),serve(0,1,'X'),serve(0,0,'Y'),serve(0,0,'X'),scan])
 const row=both.holders[0]
 a(row.attempts.every(x=>x.join!==null))
 a.equal(both.events[row.earned].parents[1],row.attempts[0].join)
 const again=await sdk.serviceResume(both.checkpoint,[serve(0,0,'X'),scan])
 a.equal(again.holders[0].attempts[0].X.length,2)
 a.equal(again.holders[0].earned,row.earned)
 const variants=[{issue:5},{serve:[0,2,'X']},{serve:[0,0,'Z']},{retire:0},{deliver:0},{emit:0},{scan:0},{hidden:0}]
 for(const item of variants)a.equal((await sdk.service(profile,[{issue:1},item])).verdict,'NO')
 a.equal((await sdk.service(profile,Array(17).fill({issue:1}))).issue,'holder-limit')
 a.equal((await sdk.service(profile,Array(257).fill(scan))).issue,'actions')
 console.log('Both qualifying joins preserved, first attempt order, repeated service, malformed and limit controls')
}
async function sweep(){
 const prefix=[...original,{issue:2}]
 let total=0,earned=0
 const alphabet=[serve(1,0,'X'),serve(1,0,'Y'),serve(1,1,'X'),serve(1,1,'Y'),{deliver:1},scan]
 async function walk(word){
  const actions=word.map(i=>alphabet[i])
  const expected=word.includes(0)&&word.includes(1)||word.includes(2)&&word.includes(3)
  const result=await sdk.service(profile,[...prefix,...actions,scan])
  if(word.filter(i=>i===4).length>1)a.equal(result.issue,'packet')
  else{
   a.equal(result.verdict,'IF_THEN')
   a.equal(paid(result.holders[1]),expected)
   if(expected)earned++
  }
  total++
  if(word.length<4)for(let i=0;i<alphabet.length;i++)await walk([...word,i])
 }
 await walk([])
 a.equal(total,1555)
 console.log('Enumerated',total,'words up to length four including refused second delivery of a packet. Earned',earned)
}
async function replay(){
 const result=await sdk.service(profile,demo)
 a.deepEqual(cli({v:2,op:'service',config:profile,actions:demo}),result)
 const c=result.checkpoint
 for(let k=0;k<=demo.length;k++){
  const cut=await sdk.service(profile,demo.slice(0,k))
  a.deepEqual((await sdk.serviceResume(cut.checkpoint,demo.slice(k))).checkpoint,c)
 }
 a.deepEqual(cli(c,['serviceVerify']),await sdk.serviceVerify(c))
 a.deepEqual(cli(c,['serviceResume']),await sdk.serviceResume(c))
 const id=result.holders[1].merged
 const proof=await sdk.serviceTrace(c,id)
 a.equal((await sdk.serviceVerify(c,proof)).traceId,id)
 a.deepEqual(proof.witnesses.at(-1).WHENCE.WHICH.ordered.map(x=>x.role),['holder','X','Y','activation'])
 a(proof.events.some(e=>e.kind==='deliver'&&e.action===10))
 for(const e of c.events){
  const report=await sdk.serviceTrace(c,e.id)
  const last=report.witnesses.at(-1)
  a.equal(last.WHAT,e.id)
  a.deepEqual(last.WHENCE.WHICH.ordered.map(x=>x.event),e.parents)
  a.equal(last.WHENCE.WHERE,e.where)
  a.equal(last.WHENCE.WHEN.offset,e.id)
  a.equal((await sdk.serviceVerify(c,report)).verdict,'IF_THEN')
 }
 const altered=structuredClone(proof)
 altered.witnesses.at(-1).WHENCE.WHICH.ordered.reverse()
 a.equal((await sdk.serviceVerify(c,altered)).issue,'proof-mismatch')
 for(const mutate of [
  x=>x.events[id].parents.reverse(),
  x=>x.events[id].parents[1]=x.holders[0].attempts[0].X[0],
  x=>x.holders[1].earned=id,
  x=>x.packets[1].copy=0,
  x=>x.holders[0].drainage='IF_THEN'
 ]){
  const forged=structuredClone(c);mutate(forged)
  delete forged.receipt;forged.receipt=sha(JSON.stringify(forged))
  a.equal((await sdk.serviceVerify(forged)).issue,'checkpoint-mismatch')
  a.equal(cli(forged,['serviceResume'],2).issue,'checkpoint-mismatch')
 }
 console.log('All 13 splits and',c.events.length,'event traces replayed. Five resealed substitutions and modified trace refused')
 return {result,proof,altered}
}
async function ui({result,proof,altered}){
 await env.check.ready
 await click('lesson');const before=env.check.finite()
 await click('jointTab');const joint=await exportFile('jSave')
 await click('serviceTab');await click('sDemo')
 a.deepEqual(await save(),result.checkpoint)
 a.match(read('sSummary'),/earned waiting/)
 a.deepEqual(await exportFile('sTraceSave'),proof)
 await click('sVerify');a.match(read('status'),/verified service trace/)
 await file(altered,'sTraceFile');a.match(read('status'),/proof-mismatch/)
 await click('sY');await click('sScan')
 a.match(read('sSummary'),/earned #/)
 await click('sEmit');await click('sDeliver');await click('sRetire')
 const earned=await sdk.service(profile,[...demo,...due])
 a.deepEqual(await save(),earned.checkpoint)
 a.equal(earned.holders[1].drainage,'MAYBE')
 el.sHolder.value='0';await el.sHolder.onchange();await click('sEmit')
 a.match(read('sRecipient'),/Last call · H0\nCalls · 3/)
 await file(result.checkpoint)
 a.deepEqual(await save(),result.checkpoint)
 const request=await exportFile('sRequest')
 await click('sInspect');await click('send')
 a.deepEqual(JSON.parse(read('response')),await dispatch(request))
 await click('editTab');a.equal(env.check.finite(),before)
 await file(earned.checkpoint,'file');a.equal(el.servicePane.hidden,false)
 await click('jointTab');a.deepEqual(await exportFile('jSave'),joint)
 await click('serviceTab')
 el.sTransport.value='closed';el.sCount.value='1';await click('sStart')
 for(const k of ['sX','sY','sScan','sEmit','sDeliver','sRetire'])await click(k)
 a.equal(el.sEmit.disabled,true)
 a.match(read('sSummary'),/Drainage · IF_THEN/)
 a.deepEqual(await save(),(await sdk.service({transport:'closed'},original)).checkpoint)
 console.log('Studio controls, delayed and closed examples, proof, checkpoint and CLI request parity. Finite and joint state retained.')
}
async function test(){await controls();await sweep();await ui(await replay())}
test().catch(e=>{console.error(e);process.exitCode=1})
