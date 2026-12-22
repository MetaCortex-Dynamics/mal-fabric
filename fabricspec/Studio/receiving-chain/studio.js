'use strict'
function mount(document,dispatch){
 const el=id=>document.getElementById(id),text=(id,value)=>el(id).textContent=value
 const controls=['basis','mode','timing','nested','actions']
 let current=null,saved=null,epoch=0
 const draft=()=>({v:2,op:'chain',mode:el('mode').value,basis:el('basis').value,timing:el('timing').value,nested:el('nested').value,actions:el('actions').value.split(/\s+/).filter(Boolean)})
 function fields(p){
   for(const id of controls)el(id).value=id==='actions'?p.actions.join(' '):String(p[id])
 }
 function stale(message='Draft changed · Run draft to view a new result.'){
   epoch++;current=null;el('live').hidden=true;text('status',message)
 }
 function view(c){
   const r=c.result
   const edges=p=>p.map(n=>'#'+n).join(' + ')
   for(const k of ['first','all']){
     const seen=r.readers[k]
     text(k+'State',String(seen.length))
     text(k+'Detail',seen.map(x=>'#'+x.event+' via '+edges(x.ordered)).join(' · ')||'No use at the first left posting.')
   }
   text('notice',r.membership+' · '+r.outputs.length+' deliveries · '+r.expected+' intended · '+r.missing.length+' missing · '+r.repeated.length+' extra')
   text('pending',r.ready.length+' ready')
   text('queue',r.ready.map((p,i)=>(i+1)+'  '+edges(p)).join('\n')||'Queue empty')
   el('turn').value='1'
   text('returns',r.outputs.map((o,i)=>(i+1)+'  '+edges(o.WHENCE.WHICH.ordered)+'  →  #'+o.WHAT+'  ·  '+o.amount).join('\n')||'No deliveries yet.')
   text('timeline',r.timeline.map((t,i)=>(i+1)+'  '+t.action+' · '+t.acts+' postings · '+t.pairs+' deliveries · '+t.ready+' ready').join('\n'))
   text('postings',r.posts.map(x=>x.side+' #'+x.event).join(' · ')||'No postings yet')
   text('gaps','Missing  '+(r.missing.map(edges).join(', ')||'—')+'\nExtra  '+(r.repeated.map(edges).join(', ')||'—')+'\nWithdrawn  '+(r.withdrawn.map(edges).join(', ')||'—')+'\nNested script remaining  '+(r.nestedRemaining||'—'))
   const select=el('node')
   select.replaceChildren()
   for(const n of r.nodes){
     const option=document.createElement('option')
     option.value=String(n.id)
     option.textContent='#'+n.id+' · '+n.amount+' · '+(n.ordered.map(id=>'#'+id).join(' + ')||'input')
     select.add(option)
   }
   select.value=String(r.outputs[0]?.WHAT??r.posts.at(-1)?.event??'')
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
   if(el('node').value)return show(Number(el('node').value))
   text('proof','Post a word to inspect its parents.')
 }
const start=['left','left','right','right']
const nested={timing:'inline',nested:'R',actions:['right','left']}
const cases={demo:{},second:{actions:[...start,'take:2','drain']},pause:{actions:start},reverse:{mode:'reverse'},claims:{basis:'claims'},extra:nested,scan:{...nested,mode:'live'},drop:{actions:[...start,'withdraw:1','drain']},copied:{actions:[...start,'copy:1','drain']}}
 const choose=id=>run({v:2,op:'chain',...cases[id]})
 const turn=op=>action(op+':'+el('turn').value)
 const action=a=>current?run({v:2,op:'act',checkpoint:current,action:a}):run({...draft(),actions:[...draft().actions,a]})
 const write=x=>{el('json').value=JSON.stringify(x,null,2)}
 for(const id of controls)el(id).oninput=()=>stale()
 const buttons={
  ...Object.fromEntries(Object.keys(cases).map(id=>[id,()=>choose(id)])),
  copy:()=>turn('copy'),take:()=>turn('take'),withdraw:()=>turn('withdraw'),
  empty:()=>run({...draft(),actions:[]}),run:()=>run(draft()),
  ...Object.fromEntries(['left','right','drain'].map(x=>[x,()=>action(x)])),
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
else mount(document,window.Postings.dispatch)
