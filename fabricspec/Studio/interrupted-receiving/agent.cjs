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
const make=join
function service(where,deliver){
 function finish(left,right){
  const [ticket,held]=left.parents,[supply]=right.parents
  let u=ticket.parents[0],v=supply.parents[0],path=supply
  while(u.parents&&v.parents){
   path=make(path,make(u,v))
   u=u.parents[0];v=v.parents[0]
  }
  if(u.parents||v.parents)return
  const role=make(left,make(ticket.parents[1].parents[1],ticket.parents[0].parents[1]))
  const operand=make(right,make(supply.parents[1],supply.parents[1].parents[1]))
  deliver(make(make(make(role,operand),path),held))
 }
 function meet(held,offer){offer(held)}
 function wait(b,job){
  const held=make(b,job)
  where(b).local(held,meet)
  return held
 }
 function roles(b,expose){
  let step={value:0,contact:open()}
  for(let x=b.parents[1].parents[0];x;x=x.parents?.[0]){
   step=make(step,x)
   const visit=step
   expose(()=>{
    const ticket=make(visit,b)
    where(b).back(held=>held.contact.local(make(ticket,held),finish),meet)
    return ticket
   })
  }
 }
 function supply(b){where(b).back(held=>held.contact.back(make(b,held),finish),meet)}
 return {wait,roles,supply}
}
const status={v:2,standing:'PROPOSE',automaticSelection:'MAYBE'}
const labels=['oldVisit','oldVisitPlus','oldResult','oldRole','oldSupply','ownSupply','freshVisit','freshResult','freshRole','freshSupply']
const modes=['retained','top']
const defaults=["oldResult","oldRole","oldSupply","oldSupply","oldVisit","oldVisit","start:1","start:2","start:3","start:4","resume:1","resume:3","resume:2","resume:4"]
const command=/^(start|resume|withdraw):([1-9][0-9]{0,3})$/
// Each station belongs to one actual job or one actual operand. The call
// discipline supplies non-interruptible frame setup and restoration.
function station(){
 const lanes=[[open()],[open()]]
 return {
   enter(i){lanes[i].push(open())},leave(i){lanes[i].pop()},
   current(i){return lanes[i].at(-1)},clear(i){lanes[i][0]=open()}
 }
}
const actual=a=>a.parents[0].parents[0].parents[1].parents[0].parents[0]
function receiver(mode,record,stage){
 function finish(v,x){record.outputs.push(join(v,x))}
 function route(side){
   function receive(here,there,claim,answer,where,next){
     function start(){
       here.enter(side);there.enter(side)
       const inlet=there.current(side)
       here.current(side).local(claim,next)
       return send=>{
         try{if(send)(mode==='retained'?inlet:there.current(side)).back(answer,next)}
         finally{there.leave(side);here.leave(side)}
       }
     }
     if(side||stage!==where)start()(true)
     else record.turns.push({claim,answer,start,state:'queued'})
   }
   function paired(claim,answer){
     const contribution=join(claim,answer)
     record.parts.push(contribution)
     if(side)answer.contact.back(contribution,finish)
     else answer.contact.local(contribution,finish)
   }
   function afterJob(claim,answer){
     receive(claim.parents[0].guard,actual(answer).parents[side].guard,claim,answer,'parent',paired)
   }
   return function encounter(claim,answer){
     record.encounters.push([side,claim,answer])
     receive(claim.parents[1].station,answer.parents[1].station,claim,answer,'job',afterJob)
   }
 }
 const stages=[route(0),route(1)]
 return {
   claim(c,i,extra){
     c.parents[0].contact.local(c,(claim,answer)=>{
       stages[i](claim,answer)
       if(extra){const send=extra;extra=null;send()}
     })
   },
   send(answer,project){
     record.answers.push(answer)
     for(const i of [0,1])project(actual(answer),i).contact.back(answer,stages[i])
   }
 }
}
// The schedule has handles to continuations. Only the original closure
// delivers an answer. The trace reader never supplies a claim or target.
function advance(record,action){
 const [,op,n]=command.exec(action),turn=record.turns[n-1]
 need(turn,'absent turn')
 if(op==='start'){
   need(turn.state==='queued','start requires queued turn')
   turn.send=turn.start();turn.state='posted'
 }else if(op==='withdraw'){
   need(['queued','posted'].includes(turn.state),'withdraw requires pending turn')
   if(turn.send)turn.send(false)
   turn.state='withdrawn'
 }else{
   need(turn.state==='posted','resume requires posted turn')
   const begin=record.parts.length
   turn.send(true);turn.state='resumed'
   turn.made=record.parts.slice(begin)
 }
}
function play({width,depth,mode,change,route,actions,extent,stage}){
 const record={answers:[],parts:[],outputs:[],encounters:[],timeline:[],turns:[]}
 const birth=()=>{
   const b=births(width,[depth])[0]
   for(const operand of b.parents)operand.guard=station()
   // Select the traversal policy on fresh, unpublished visit contacts.
   b.parents[0].contact=open(extent==='fixed')
   return b
 }
 const receive=receiver(mode,record,stage)
 function begin(binding,policy){
   const project=policy==='all'?(_,i)=>binding.parents[i]:(b,i)=>b.parents[i]
   const where=policy==='all'||policy==='forward'?()=>binding.contact:b=>b.contact
   const server=service(where,answer=>receive.send(answer,project))
   const held=server.wait(binding,leaf(3))
   held.station=station()
   const claims=[]
   function post(i,extra){
     const claim=join(binding.parents[i],held)
     claims.push(claim)
     receive.claim(claim,i,extra)
   }
   const tickets=[]
   function wire(source){
     const at=[]
     server.roles(source,t=>at.push(t))
     return {
       visit:()=>post(0),result:()=>post(1),plus:()=>post(0,()=>server.supply(source)),
       role:()=>tickets.push(at[depth-1]()),supply:()=>server.supply(source),
       original:()=>server.supply(binding)
     }
   }
   return {wire,binding,held,claims,tickets}
 }
 const original=Object.freeze(birth()),old=begin(original,route)
 const other=Object.freeze(birth()),fresh=begin(other,'separate')
 const source=change==='own'?original:change==='rebuild'?join(...original.parents):
   join((change==='unused'?birth():other).parents[0],original.parents[1])
 if(route==='preserve'&&change!=='own')source.contact=original.contact
 Object.freeze(source)
 const x=old.wire(source),y=fresh.wire(other)
 const controls={oldVisit:x.visit,oldVisitPlus:x.plus,oldResult:x.result,oldRole:x.role,oldSupply:x.supply,ownSupply:x.original,
    freshVisit:y.visit,freshResult:y.result,freshRole:y.role,freshSupply:y.supply}
 for(const action of actions){
   if(command.test(action))advance(record,action)
   else controls[action]()
   record.timeline.push({action,answers:record.answers.length,encounters:record.encounters.length,
     contributions:record.parts.length,outputs:record.outputs.length})
 }
 return {...record,old,fresh,source}
}
// All names and identity comparisons below are readout after firing.
function summarize(run){
 const {nodes,id,witness}=book()
 function lane(x){
   return {held:id(x.held),binding:id(x.binding),claims:x.claims.map(id),tickets:x.tickets.map(id)}
 }
 const original=lane(run.old),fresh=lane(run.fresh),offered=id(run.source)
 const verdict=x=>x?'IF_THEN':'NOT-SAME'
 const answers=run.answers.map(answer=>{
   const [evidence,held]=answer.parents,[joint,tail]=evidence.parents
   const [left,right]=joint.parents,[ticket,h]=left.parents[0].parents,[source,k]=right.parents[0].parents
   need(h===held&&k===held,'answer use')
   let u=ticket.parents[0],v=source.parents[0]
   const links=[]
   for(let p=tail;p!==source;p=p.parents[0])links.push(p.parents[1])
   links.reverse()
   for(const step of links){
     need(step.parents[0]===u&&step.parents[1]===v,'ordered descent')
     u=u.parents[0];v=v.parents[0]
   }
   need(!u.parents&&!v.parents,'incomplete descent')
   return {event:id(answer),held:id(held),source:id(source),ticket:id(ticket),amount:answer.value,
     links:links.map(id),binding:verdict(source===held.parents[0]),
     formation:verdict(source.parents[0].parents[1]===source.parents[1].parents[1])}
 })
 const encounters=run.encounters.map(([side,c,a])=>({side:side?'result':'visit',claim:id(c),answer:id(a),
   claimHeld:id(c.parents[1]),answerHeld:id(a.parents[1])}))
 const parts=run.parts.map(id)
 const outputs=run.outputs.map(t=>{
   const [v,x]=t.parents,[vc,va]=v.parents,[xc,xa]=x.parents
   const vh=vc.parents[1],xh=xc.parents[1],h=va.parents[1]
   const sameAnswer=va===xa,sameJob=vh===h&&xh===h&&xa.parents[1]===h
   const producer=a=>a.parents[0].parents[0].parents[1].parents[0].parents[0]
   const matched=vc.parents[0]===producer(va).parents[0]&&xc.parents[0]===producer(xa).parents[1]
   return {visitClaim:id(vc),resultClaim:id(xc),visitAnswer:id(va),resultAnswer:id(xa),visitJob:id(vh),resultJob:id(xh),
      carried:[id(h),id(xa.parents[1])],sameAnswer:verdict(sameAnswer),sameJob:verdict(sameJob),
      parents:verdict(matched),amount:t.value,
      fidelity:verdict(sameAnswer&&sameJob&&matched),
      ...witness(t,'The visit and result contributions met at a continuing opening.','Combine both actual contributions.') }
 })
 for(const lane of [original,fresh]){
   lane.received=outputs.filter(x=>x.sameAnswer==='IF_THEN'&&x.carried[0]===lane.held).length
   lane.aligned=outputs.filter(x=>x.fidelity==='IF_THEN'&&x.carried[0]===lane.held).length
 }
 const turns=run.turns.map(({state,claim,answer,made=[]},i)=>{
   const eligible=claim.parents[1]===answer.parents[1]&&claim.parents[0]===actual(answer).parents[0]
   const exact=state!=='resumed'?'MAYBE':verdict(eligible?
     made.length===1&&made[0].parents[0]===claim&&made[0].parents[1]===answer:!made.length)
   return {turn:i+1,state,claim:id(claim),answer:id(answer),eligible:verdict(eligible),exact,
     made:made.map(t=>({event:id(t),claim:id(t.parents[0]),answer:id(t.parents[1])}))}
 })
 const pending=turns.filter(t=>t.state==='posted'||t.state==='queued').map(t=>t.turn)
 const keys=encounters.map(t=>t.claim+'-'+t.answer)
 const enumeration=keys.length?verdict(new Set(keys).size===keys.length):'MAYBE'
 const pairing=turns.some(t=>t.exact==='NOT-SAME')?'NOT-SAME':
   pending.length||!turns.some(t=>t.state==='resumed')?'MAYBE':'IF_THEN'
 return {original,fresh,offered,answers,encounters,parts,outputs,turns,pending,enumeration,pairing,timeline:run.timeline,nodes,
    fidelity:outputs.some(x=>x.fidelity==='NOT-SAME')?'NOT-SAME':outputs.length?'IF_THEN':'MAYBE'}
}
async function evaluate(program){
 const {width,depth,mode,change,route,actions,stage,extent}=program
 need(['fixed','live'].includes(extent)&&['job','parent'].includes(stage),'interruption')
 need([3,27].includes(width)&&Number.isInteger(depth)&&depth>=1&&depth<=width,'width or depth')
 need(modes.includes(mode),'receiving mode')
 need(['borrow','own','unused','rebuild'].includes(change),'formation')
 need(['forward','preserve','all','separate'].includes(route),'delivery')
 need(Array.isArray(actions)&&actions.length<=64&&actions.filter(x=>labels.includes(x)).length<=20&&Array.from(actions).every(x=>labels.includes(x)||typeof x==='string'&&command.test(x)),'schedule')
 return bind({format:'fabric-opening/1',program,result:summarize(play(program)),authority:'MAYBE',
   BECAUSE:'The installed listening places determine actual use. Private openings, uninterrupted entry, one-shot resumption and the traversal policy are supplied.'})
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
async function dispatch(request){
 try{
   const q=structuredClone(request),op=q?.op
   const allowed={job:['width','depth','change','route','mode','actions','stage','extent'],act:['checkpoint','action'],
     withdraw:['checkpoint','turn'],verify:['checkpoint'],trace:['checkpoint','id']}
   need(q?.v===2&&typeof op==='string'&&Object.hasOwn(allowed,op),'operation')
   need(Object.keys(q).every(k=>k==='v'||k==='op'||allowed[op].includes(k)),'fields')
   if(op!=='job')need(q.checkpoint?.format==='fabric-opening/1','checkpoint')
   const {width=3,depth=2,change='own',route='forward',mode='retained',actions=defaults,stage='job',extent='fixed'}=op==='job'?q:q.checkpoint.program
   const p={width,depth,change,route,mode,actions,stage,extent}
   let checkpoint=await evaluate(p)
   if(op!=='job')need(canon(checkpoint)===canon(q.checkpoint),'checkpoint replay')
   if(op==='act')checkpoint=await evaluate({...p,actions:[...actions,q.action]})
   if(op==='withdraw'){
     need(Number.isInteger(q.turn),'turn')
     checkpoint=await evaluate({...p,actions:[...actions,'withdraw:'+q.turn]})
   }
   return {...status,op,verdict:'IF_THEN',checkpoint,receipt:checkpoint.receipt,
     ...(op==='trace'?{trace:trace(checkpoint.result,q.id)}:{}),BECAUSE:checkpoint.BECAUSE}
 }catch(e){return {...status,verdict:'NO',issue:e.reason??'execution or shape',BECAUSE:'Request or replay did not meet the supplied conditions.'}}
}
const api=Object.freeze({dispatch})
if(typeof module!=='undefined'){
 module.exports=api
 if(require.main===module){
  let q
  try{q=JSON.parse(require('node:fs').readFileSync(0,'utf8'))}catch{q=null}
  dispatch(q).then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1})
 }
}else window.Job=api
})()