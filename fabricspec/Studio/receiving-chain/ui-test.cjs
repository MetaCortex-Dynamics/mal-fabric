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
   await click(key)
   const r=await require('./agent.cjs').dispatch({v:2,op:'chain',...args})
   a.equal(text('pin'),'SHA-256 · '+r.receipt)
 }
 await click('demo');a.equal(text('firstState'),'0');a.equal(text('allState'),'2')
 await click('second');a.equal(text('firstState'),'1');a.equal(text('allState'),'2')
 await click('scan');a.match(text('notice'),/^NOT-SAME/)
 await click('pause');a.equal(text('pending'),'2 ready');await click('save')
 await click('withdraw');a.equal(text('pending'),'1 ready');await click('drain');a.match(text('notice'),/^NOT-SAME/)
 await click('restore');a.equal(text('pending'),'2 ready');await click('verify');a.match(text('status'),/Verified/)
 await click('drain');a.equal(text('pin'),first);a.match(text('proof'),/WHENCE/)
 await click('take');a.match(text('status'),/^NO/)
 await click('empty');await click('left');await click('right');await click('take');a.equal(text('firstState'),'1')
 await click('demo')
 await click('export');const q=JSON.parse(fields.json.value)
 fields.mode.value='reverse';fields.mode.oninput();a(fields.live.hidden)
 await click('draft');await click('demo');await click('import');a(fields.live.hidden)
 await click('run');a.equal(text('firstState'),'1')
 fields.node.value='1';await click('trace');a.match(text('proof'),/"WHAT": 1,/)
 const pending=click('demo');fields.mode.oninput();await pending;a(fields.live.hidden)
 q.result.expected=19;fields.json.value=JSON.stringify(q);await click('import');a.match(text('status'),/NO/)
 console.log('IF_THEN script digest, syntax, simulated DOM, all nine presets, readers, withdrawal, replay, stale edits',first)
}
main().catch(e=>{console.error(e.stack.slice(0,800));process.exitCode=1})
