'use strict'
const a=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process')
const html=fs.readFileSync('index.html','utf8')
const code=html.match(/<script>([\s\S]*?)<\/script>/)[1]
a.equal(code,fs.readFileSync('agent.cjs','utf8')+'\n'+fs.readFileSync('studio.js','utf8'))
a(html.includes("script-src 'sha256-"+require('node:crypto').createHash('sha256').update(code).digest('base64')+"'"))
cp.execFileSync(process.execPath,['--check','-'],{input:code})
const fields=Object.fromEntries(Array.from(html.matchAll(/\bid="(\w+)"/g),m=>[m[1],{value:'',replaceChildren(){this.options=[]},add(o){this.options.push(o)}}]))
const doc={getElementById:k=>fields[k],createElement:()=>({})}
const click=k=>fields[k].onclick(),text=k=>fields[k].textContent
async function main(){
 await require('./studio.js')(doc,require('./agent.cjs').dispatch)
 const first=text('pin')
 const cases=require('./probe.cjs')
 for(const [key,args] of Object.entries(cases)){
   await click(key==='live'?'liveCase':key)
   const r=await require('./agent.cjs').dispatch({v:2,op:'job',...args})
   a.equal(text('pin'),'SHA-256 · '+r.receipt)
 }
 await click('top');a.match(text('notice'),/Pairing NOT-SAME .* Parents IF_THEN/);a.match(text('turns'),/#14 .*→ #15 /)
 await click('pause');a.equal(text('pending'),'4 waiting');await click('save')
 await click('resume');a.equal(text('pending'),'3 waiting');await click('withdraw');a.equal(text('pending'),'2 waiting')
 await click('restore');a.equal(text('pending'),'4 waiting');await click('verify');a.match(text('status'),/Verified/)
 for(const i of [1,3,2,4]){fields.turn.value=String(i);await click('resume')}
 a.equal(text('pin'),first);a.match(text('proof'),/WHENCE/)
 await click('resume');a.match(text('status'),/^NO/)
 await click('demo')
 await click('export');const q=JSON.parse(fields.json.value)
 fields.width.value='27';fields.depth.value='27';fields.depth.oninput();a(fields.live.hidden)
 await click('draft');await click('demo');await click('import');a(fields.live.hidden)
 await click('run');a.equal(text('oldState'),'4 continued')
 fields.node.value='1';await click('trace');a.match(text('proof'),/"WHAT": 1,/)
 const pending=click('demo');fields.depth.oninput();await pending;a(fields.live.hidden)
 q.result.original.received=19;fields.json.value=JSON.stringify(q);await click('import');a.match(text('status'),/NO/)
 console.log('IF_THEN script digest, syntax, simulated DOM, all nine presets, crossing, withdrawal, replay, stale edits',first)
}
main().catch(e=>{console.error(e.stack.slice(0,800));process.exitCode=1})
