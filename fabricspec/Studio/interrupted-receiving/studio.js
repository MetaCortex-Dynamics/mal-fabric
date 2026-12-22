'use strict'
function mount(document,dispatch){
 const el=id=>document.getElementById(id),text=(id,value)=>el(id).textContent=value
 const controls=['change','mode','route','depth','width','stage','extent','actions']
 let current=null,saved=null,epoch=0
 const draft=()=>({v:2,op:'job',width:Number(el('width').value),depth:Number(el('depth').value),
   stage:el('stage').value,extent:el('extent').value,change:el('change').value,mode:el('mode').value,route:el('route').value,actions:el('actions').value.split(/\s+/).filter(Boolean)})
 function fields(p){
   for(const id of controls)el(id).value=id==='actions'?p.actions.join(' '):String(p[id])
 }
 function stale(message='Draft changed · Run draft to view a new result.'){
   epoch++;current=null;el('live').hidden=true;text('status',message)
 }
 function view(c){
   const r=c.result
   for(const [u,prefix] of [[r.original,'old'],[r.fresh,'new']]){
     text(prefix+'State',u.received?u.received+' continued':'Waiting')
     text(prefix+'Detail','Held #'+u.held+' · '+r.answers.filter(x=>x.held===u.held).length+' answers · '+u.aligned+' aligned outputs')
   }
   text('notice','Pairing '+r.pairing+' · Enumeration '+r.enumeration+' · Parents '+r.fidelity+' · '+r.outputs.length+' outputs')
   text('turns',r.turns.map(t=>t.turn+'  '+t.state+' · intended #'+t.claim+' + #'+t.answer+' → '+(t.made.map(x=>'#'+x.claim+' + #'+x.answer).join(', ')||'—')+' · '+t.exact).join('\n')||'No visit encountered.')
   text('pending',r.pending.length+' waiting')
   el('turn').value=String(r.pending[0]??1)
   text('returns',r.outputs.map(x=>'#'+x.WHAT+'  ·  amount '+x.amount+'  ·  '+x.fidelity+'\n  Claims #'+x.visitClaim+' and #'+x.resultClaim+'\n  Answers #'+x.visitAnswer+' and #'+x.resultAnswer+' · '+x.sameAnswer+
    '\n  Claim jobs #'+x.visitJob+' and #'+x.resultJob+' · '+x.sameJob+'\n  Supplied parents '+x.parents+' · Binding occurrence '+r.answers.find(a=>a.event===x.visitAnswer).binding).join('\n\n')||'No output yet.')
   text('timeline',r.timeline.map((t,i)=>(i+1)+'  '+t.action+' · '+t.answers+' answers → '+t.contributions+' contributions → '+t.outputs+' outputs').join('\n')||'No deliveries yet.')
   const select=el('node')
   select.replaceChildren()
   for(const n of r.nodes){
     const option=document.createElement('option')
     option.value=String(n.id)
     option.textContent='#'+n.id+' · '+n.amount+' · '+(n.ordered.map(id=>'#'+id).join(' + ')||'input')
     select.add(option)
   }
   select.value=String(r.outputs.find(x=>x.fidelity==='NOT-SAME')?.WHAT??r.outputs.at(-1)?.WHAT??r.answers.at(-1)?.event??r.original.held)
   text('pin','SHA-256 · '+c.receipt)
   el('live').hidden=false
 }
 async function show(id){
   const turn=epoch
   if(!current)return
   const r=await dispatch({v:2,op:'trace',checkpoint:current,id})
   if(epoch!==turn)return
   if(r.verdict==='NO'){stale('NO · '+r.issue);return}
   const root=r.trace.at(-1)
   text('proof',JSON.stringify(root,null,2)+'\n\nOrdered support\n'+r.trace.map(n=>'#'+n.WHAT+' · '+n.amount+' ← '+(n.WHENCE.WHICH.ordered.map(i=>'#'+i).join(' + ')||'input')+' · contact '+n.WHENCE.WHERE).join('\n'))
 }
 async function run(q){
   stale('Replaying…')
   const turn=epoch,r=await dispatch(q)
   if(turn!==epoch)return
   if(!r.checkpoint){stale('NO · '+r.issue);return}
   current=r.checkpoint
   fields(current.program);view(current)
   text('status',q.op==='verify'?'IF_THEN · Verified by replay.':'IF_THEN · Schedule replayed.')
   return show(Number(el('node').value))
 }
 const q={actions:["oldResult","oldRole","oldSupply","oldSupply","oldVisit","oldVisit","start:1","start:2","start:3","start:4","resume:1","resume:3","resume:2","resume:4"]}
 const started=q.actions.slice(0,10),add=['oldResult','oldRole','oldSupply','oldVisitPlus','start:1','start:2','resume:1','resume:2']
const cases={demo:{},top:{mode:'top'},parent:{stage:'parent'},pause:{actions:started},cut:{actions:started.concat('withdraw:1','resume:3','resume:2','resume:4')},extra:{actions:add},liveCase:{extent:'live',actions:add.concat('start:3','resume:3')},repeat:{actions:['oldResult',...q.actions]},foreign:{route:'all',change:'borrow',actions:[...q.actions,'freshResult','freshVisit','freshRole','freshSupply','start:5','resume:5']}}
 const choose=id=>run({v:2,op:'job',...cases[id]})
 const turn=op=>action(op+':'+el('turn').value)
 const action=a=>current?run({v:2,op:'act',checkpoint:current,action:a}):run({...draft(),actions:[...draft().actions,a]})
 const write=x=>{el('json').value=JSON.stringify(x,null,2)}
 for(const id of controls)el(id).oninput=()=>stale()
 const buttons={
  ...Object.fromEntries(Object.keys(cases).map(id=>[id,()=>choose(id)])),
  start:()=>turn('start'),resume:()=>turn('resume'),withdraw:()=>turn('withdraw'),
  empty:()=>run({...draft(),actions:[]}),run:()=>run(draft()),
  ...Object.fromEntries(['oldVisitPlus','oldVisit','oldResult','oldRole','oldSupply','ownSupply','freshVisit','freshResult','freshRole','freshSupply'].map(x=>[x,()=>action(x)])),
  undo:()=>run({...draft(),actions:draft().actions.slice(0,-1)}),
  trace:()=>show(Number(el('node').value)),verify:()=>run({v:2,op:'verify',checkpoint:current}),
  save:()=>{if(!current)return text('status','Run the draft first.');saved=structuredClone(current);text('status','Saved in this page.')},
  restore:()=>saved?run({v:2,op:'verify',checkpoint:saved}):text('status','Save a cut first.'),
  export:()=>current?write(current):text('status','Run the draft first.'),draft:()=>write({draft:draft()}),
  import:()=>{
   const q=JSON.parse(el('json').value)
   if(q?.draft){stale('Draft imported.');fields(q.draft);return}
   return run(q?.format?{v:2,op:'verify',checkpoint:q}:q)
  }
 }
 for(const [id,fn] of Object.entries(buttons))el(id).onclick=async()=>{try{await fn()}catch{stale('NO · Could not read this request.')}}
 return choose('demo')
}
if(typeof module!=='undefined')module.exports=mount
else mount(document,window.Job.dispatch)
