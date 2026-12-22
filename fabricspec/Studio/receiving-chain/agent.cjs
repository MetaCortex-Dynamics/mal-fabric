'use strict'
;(()=>{
function open(bounded=false){
 const l=[],r=[]
 function accept(here,there,value,use){
  here.push(value)
  const limit=there.length
  for(let i=0;i<(bounded?limit:there.length);i++)use(value,there[i])
 }
 return {local:(v,next)=>accept(l,r,v,(a,b)=>next(a,b)),
         back:(v,next)=>accept(r,l,v,(a,b)=>next(b,a))}
}


const need=(v,k)=>{if(!v)throw Object.assign(Error(k),{reason:k})}
const sorted=o=>Array.isArray(o)?o.map(sorted):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,sorted(o[k])])):o
const canon=v=>JSON.stringify(sorted(v))
async function hash(bytes){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
}
async function bind(v){return {...v,receipt:await hash(new TextEncoder().encode(canon(v)))}}

const leaf=(value=2)=>({value,contact:open()})
function join(left,right){
 const x=leaf(left.value+right.value)
 x.parents=Object.freeze([left,right])
 return x
}

function book(){
 const seen=new Map(),openings=new Map(),nodes=[]
 function id(x){
   if(!seen.has(x)){
    const ordered=x.parents?.map(id)??[]
    if(!openings.has(x.contact))openings.set(x.contact,openings.size+1)
    const n=nodes.length+1
    seen.set(x,n);nodes.push({id:n,amount:x.value,contact:openings.get(x.contact),ordered})
   }
   return seen.get(x)
 }
 function witness(x,why_F,purpose){
    const n=id(x),{ordered,contact}=nodes[n-1]
    return {WHAT:n,HOW:'ordered receipt',WHENCE:{WHERE:contact,WHICH:{ordered},WHEN:n,BECAUSE:{why_F,'FOR-WHAT':purpose}}}
 }
 return {nodes,id,witness}
}

function walk(head,consume){
 let visit=leaf(0)
 for(let p=head;p;p=p.parents?.[0]){
   visit=join(visit,p)
   consume(visit)
 }
}
function form(visit,operand){
 let first=visit
 while(first.parents[0].parents)first=first.parents[0]
 const result=join(first.parents[1],operand)
 return join(visit,result)
}
function births(width,depths,reverse){
 const positions=[leaf()],made=[]
 while(positions.length<width)positions.unshift(join(positions[0],leaf(0)))
 const meet=(step,right)=>made.push(form(step,right))
 function supply(){
   for(const depth of depths){
    const operand=positions[depth-1]??leaf()
    operand.contact.back(operand,meet)
   }
 }
 if(reverse)supply()
 walk(positions[0],step=>step.parents[1].contact.local(step,meet))
 if(!reverse)supply()
 return made
}
function chain(schedule,consume,reverse=0){
 // An empty position accepts a continuation. A filled one offers its actual
 // word and successor. No user callback runs inside the switch.
 function position(){
  let pending=null
  let enter=f=>{pending={resume:f,rest:pending}}
  return {
   wait:f=>enter(f),
   fill(word,next){
    const deliver=f=>schedule(()=>f(word,next),f.actor,word)
    const batch=pending
    pending=null
    enter=deliver
    for(let p=batch;p;p=p.rest)deliver(p.resume)
   }
  }
 }
 const first=position()
 let end=first
 function publish(x){
  const here=end
  end=position()
  here.fill(x,end)
 }
 function visit(x){
  function arrived(y,next){
   const word=reverse?join(y,x):join(x,y)
   consume(word)
   next.wait(arrived)
  }
  arrived.actor=x;first.wait(arrived)
 }
 return reverse?[publish,visit]:[visit,publish]
}
function trace(result,id){
 const {nodes}=result
 need(Number.isInteger(id)&&id>=1&&id<=nodes.length,'record')
 const seen=new Set(),ordered=[]
 function visit(n){
   if(seen.has(n))return
   const t=nodes[n-1]
   t.ordered.forEach(visit);seen.add(n)
   const use=result.outputs.find(o=>o.WHAT===n)
   ordered.push({WHAT:n,amount:t.amount,HOW:t.ordered.length?'receive':'input',
     WHENCE:{WHERE:t.contact,WHICH:{ordered:t.ordered},WHEN:n,BECAUSE:use?.WHENCE.BECAUSE??{
       why_F:t.ordered.length?'These ordered operands supplied the sum.':'Supplied input.',
       'FOR-WHAT':t.ordered.length?'Form this occurrence.':'Begin a construction.'}}})
 }
 visit(id);return ordered
}
const status={v:2,standing:'PROPOSE',automaticSelection:'MAYBE'}
const events=/^(take|copy|withdraw):([1-9]\d{0,3})$/
const defaults=['left','left','right','right','drain']
function play({basis,mode,timing,nested,actions}){
 const acts=[],pairs=[],first=[],all=[],timeline=[],ready=[],removed=[]
 const rightPublishes=mode!=='reverse'
 const shared=leaf(2),grant=leaf(5)
 const binding=basis==='claims'?births(3,[2])[0]:null
 const held=binding?join(binding,leaf(3)):null
 let install=x=>{x.contact.local(grant,()=>{});install=()=>{}}
 // Each output presents only through its own actual left posting.
 function pass(pair,reader){
   pair.parents[0].contact.back(pair,(g,p)=>reader.push(join(g,p)))
 }
 let present=pair=>{present=()=>{};pass(pair,first)}
 let cursor=0
 function emit(pair){
   pairs.push(pair);present(pair);pass(pair,all)
   if(cursor<nested.length)post(nested[cursor++]==='R'?1:0)
 }
 function schedule(resume,visitor,published){
   if(timing==='inline')resume()
   else ready.push({resume,ends:rightPublishes?[visitor,published]:[published,visitor]})
 }
 const prior=open()
 const send=mode==='live'?[x=>prior.local(x,(l,r)=>emit(join(l,r))),x=>prior.back(x,(l,r)=>emit(join(l,r)))]:
     chain(schedule,emit,!rightPublishes)
 function post(side){
   const act=held?join(binding.parents[side],held):join(basis==='shared'?shared:leaf(2),leaf(3))
   if(!side)install(act)
   acts.push({act,side})
   send[side](act)
 }
 function take(n,op){
   need(n>=1&&n<=ready.length,'no such ready position')
   const [task]=ready.splice(n-1,1)
   if(op==='withdraw'){removed.push(task.ends);return}
   task.resume()
   if(op==='copy')task.resume()
 }
 for(const action of actions){
   if(action==='left'||action==='right')post(action==='left'?0:1)
   else if(action==='drain'){while(ready.length)take(1,'take')}
   else {const [,op,n]=events.exec(action);take(Number(n),op)}
   timeline.push({action,acts:acts.length,pairs:pairs.length,ready:ready.length})
 }
 return {acts,pairs,first,all,ready,removed,timeline,remaining:nested.slice(cursor)}
}
// Reader only. No identity comparisons, labels or observer totals govern the chain.
function summarize(r){
 const {id,nodes,witness}=book()
 const posts=r.acts.map(({act,side})=>({event:id(act),side:side?'right':'left',amount:act.value}))
 const expected=new Map()
 for(const {act:l,side:i} of r.acts)if(i===0){
   const line=new Map();expected.set(l,line)
   for(const {act:q,side:j} of r.acts)if(j===1)line.set(q,0)
 }
 const repeated=[],missing=[]
 const outputs=r.pairs.map(p=>{
   const [l,q]=p.parents,line=expected.get(l),count=line.get(q)
   need(Number.isInteger(count),'ordered parents')
   line.set(q,count+1)
   if(count)repeated.push([id(l),id(q)])
   return {amount:p.value,...witness(p,'These ordered postings met.','Supply an ordered result.')}
 })
 let size=0
 for(const [l,line] of expected)for(const [q,k] of line){
   size++;if(!k)missing.push([id(l),id(q)])
 }
 const reader=x=>({event:id(x),pair:id(x.parents[1]),ordered:x.parents[1].parents.map(id),amount:x.value})
 const readers={first:r.first.map(reader),all:r.all.map(reader)}
 const ready=r.ready.map(x=>x.ends.map(id)),withdrawn=r.removed.map(x=>x.map(id))
 const membership=repeated.length?'NOT-SAME':!size||ready.length||r.remaining?'MAYBE':missing.length?'NOT-SAME':'IF_THEN'
 return {membership,expected:size,posts,outputs,readers,missing,repeated,ready,withdrawn,nestedRemaining:r.remaining,timeline:r.timeline,nodes}
}
async function evaluate(program){
 const {basis,mode,timing,nested,actions}=program
 need(['shared','distinct','claims'].includes(basis),'basis')
 need(['chain','reverse','live'].includes(mode),'mode')
 need(['step','inline'].includes(timing)&&(mode!=='live'||timing==='inline'),'live requires inline')
 need(typeof nested==='string'&&/^[LR]{0,5}$/.test(nested),'nested script')
 need(Array.isArray(actions)&&actions.length<=64&&Array.from(actions).every(a=>typeof a==='string'&&(['left','right','drain'].includes(a)||events.test(a))),'schedule')
 need(actions.filter(x=>['left','right'].includes(x)).length<=16,'posting limit')
 return bind({format:'fabric-postings/1',program,result:summarize(play(program)),authority:'MAYBE',
   BECAUSE:'Publication, private entry and the delivery schedule are supplied. The comparison concerns this finite cut.'})
}
async function dispatch(request){
 try{
   const q=structuredClone(request),op=q?.op
   const allowed={chain:['basis','mode','timing','nested','actions'],act:['checkpoint','action'],verify:['checkpoint'],trace:['checkpoint','id']}
   need(q?.v===2&&typeof op==='string'&&Object.hasOwn(allowed,op),'operation')
   need(Object.keys(q).every(k=>k==='v'||k==='op'||allowed[op].includes(k)),'fields')
   if(op!=='chain')need(q.checkpoint?.format==='fabric-postings/1','checkpoint')
   const {basis='shared',mode='chain',timing='step',nested='',actions=defaults}=op==='chain'?q:q.checkpoint.program
   const p={basis,mode,timing,nested,actions}
   let checkpoint=await evaluate(p)
   if(op!=='chain')need(canon(checkpoint)===canon(q.checkpoint),'checkpoint replay')
   if(op==='act')checkpoint=await evaluate({...p,actions:[...actions,q.action]})
   return {...status,op,verdict:'IF_THEN',checkpoint,receipt:checkpoint.receipt,
     ...(op==='trace'?{trace:trace(checkpoint.result,q.id)}:{}),BECAUSE:checkpoint.BECAUSE}
 }catch(e){return {...status,verdict:'NO',issue:e.reason??'execution or shape',BECAUSE:'The request or checkpoint did not replay under the supplied rules.'}}
}
const api=Object.freeze({dispatch})
if(typeof module!=='undefined'){
 module.exports=api
 if(require.main===module){
  let q
  try{q=JSON.parse(require('node:fs').readFileSync(0,'utf8'))}catch{q=null}
  dispatch(q).then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1})
 }
}else window.Postings=api
})()