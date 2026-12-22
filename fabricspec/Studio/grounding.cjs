'use strict'
function grounding(program,{record,events,need,plain}){
 const deps=typeof module==='undefined'?arrivalModules:require('./circuit.cjs')
 const names='ABCDEF',num=x=>names.indexOf(x),integer=Number.isSafeInteger
 need(plain(program)&&Object.keys(program).every(k=>['roots','mode','marks','toggle'].includes(k)),'shape','program')
 const {roots,mode,marks,toggle}=program
 need(typeof roots==='string'&&/^(?:[AD]{2}){3,7}$/.test(roots),'roots','program')
 need(['inlets','full','same','opposite','pair'].includes(mode),'mode','program')
 need(mode==='inlets'?typeof marks==='string'&&/^[CF-]+$/.test(marks)&&marks.length===roots.length:!Object.hasOwn(program,'marks'),'marks','program')
 need(!Object.hasOwn(program,'toggle')||mode!=='inlets'&&typeof toggle==='string'&&/^[A-F]{2}$/.test(toggle),'toggle','program')
 const initial={roots,mode,...(marks?{marks}:{}),...(toggle?{toggle}:{})}
 const geometry=deps.seats()
 if(toggle){
  const row=geometry.site[num(toggle[0])],y=num(toggle[1])
  if(row.includes(y))row.splice(row.indexOf(y),1);else row.push(y)
 }
 const {S,link,births}=deps.circuit(geometry)
 const same=(x,y)=>geometry.same[x].includes(y),cross=(x,y)=>geometry.cross[x].includes(y)
 const size=roots.length,arms=[...roots].map((_,j)=>String(2+(j>>1))+(j%2?'R':'L'))
 const peer=j=>(j+size+(j%2?1:-1))%size
 const heads=[...roots].map((seat,j)=>record('root',arms[j],{seat,from:marks&&marks[j]!=='-'?marks[j]:null}))
 const held=heads.map(j=>peer(j)),roles=['own','site','link'],detail=id=>events[id].detail
 const parents=j=>[heads[j],held[j],heads[j^1]]
 const eligible=j=>held[j]!=null&&S(num(detail(heads[j]).seat),num(detail(held[j]).seat))&&link(j%2,num(detail(heads[j]).seat),num(detail(heads[j^1]).seat))
 // Opening inspection is independent of later service. Enumerate only candidate covers.
 function covers(){
  const clauses=heads.filter(eligible).map(j=>parents(j))
  let best=size+1,example,ways=0
  const visit=bits=>{
   let count=0
   for(let s=bits;s;s&=s-1)count++
   if(count>best)return
   const missing=clauses.find(row=>!row.some(k=>bits>>k&1))
   if(!missing){if(count<best){ways=0;best=count;example=bits}ways++;return}
   if(count<best)for(const j of missing)if(!seen.has(bits|1<<j)){seen.add(bits|1<<j);visit(bits|1<<j)}
  }
  const seen=new Set()
  visit(0)
  return {minimum:best,ways,example:heads.map(j=>example>>j&1?'C':'-').join(''),
   missing:heads.filter(j=>eligible(j)&&parents(j).every(p=>detail(p).from===null)).map(j=>arms[j])}
 }
 const opening=mode==='inlets'?covers():null
 let count=0,cursor=0,pending=null,serial=0
 function start(j){
  const ids=parents(j),x=num(detail(ids[0]).seat),r=num(detail(ids[2]).seat)
  const row=geometry.site[x].map(k=>names[k])
  const required=mode==='pair'||mode==='inlets'?null:row.filter(z=>mode==='full'||(mode==='same'?same:cross)(x,num(z)))
  const trial={j,arm:arms[j],parents:ids,row,required,arrivals:[],offers:[],prefixes:[]}
  if(mode==='inlets')ids.forEach((id,k)=>{
   const {seat,from}=detail(id),q=num(seat)
   if(!from||!S(q,x)||!S(x,q))return
   for(const b of births(r,num(from),x)){
    let out=trial.offers.find(o=>o.seat===names[b.seat]&&o.via===b.via)
    if(!out)trial.offers.push(out={seat:names[b.seat],via:b.via,proofs:[]})
    out.proofs.push({role:roles[k],event:id,from,to:seat})
   }
  })
  else if(required?.length===0)join(trial,[])
  return trial
 }
 function join(t,indices){
  const x=num(detail(t.parents[0]).seat),r=num(detail(t.parents[2]).seat)
  const replies=indices.map(index=>({index,seat:t.arrivals[index].seat}))
  for(const seat of t.row){
   const y=num(seat)
   if(!replies.every(z=>S(num(z.seat),y)))continue
   const sameGate=S(r,x)&&same(x,y),oppositeGate=S(r,y)&&S(y,r)&&cross(x,y)
   if(!sameGate&&!oppositeGate)continue
   let out=t.offers.find(o=>o.seat===seat)
   if(!out)t.offers.push(out={seat,via:sameGate?'same':'return',proofs:[]})
   out.proofs.push(replies)
  }
 }
 function deliver(t,seat,origin){
  const i=t.arrivals.length
  const reason=origin!==t.activation?'stale':!t.row.includes(seat)?'outside':t.arrivals.some(a=>a.seat===seat&&a.verdict==='IF_THEN')?'repeat':'received'
  const ok=reason==='received'
  t.arrivals.push({seat,origin,verdict:ok?'IF_THEN':'NO',BECAUSE:reason})
  if(ok&&mode==='pair'){
   for(let k=0;k<i;k++){
    const w=t.arrivals[k],a=num(w.seat),b=num(seat)
    if(w.verdict==='IF_THEN'&&a!==b&&same(a,b)&&same(b,a))join(t,[k,i])
   }
  }else if(ok&&t.required.includes(seat)){
   const indices=t.required.map(z=>t.arrivals.findIndex(a=>a.seat===z&&a.verdict==='IF_THEN'))
   if(indices.every(k=>k>=0))join(t,indices)
  }
  t.prefixes.push(t.offers.map(o=>o.seat).sort().join(''))
 }
 function complete(j){
  const t=start(j)
  if(mode!=='inlets'){t.activation=null;for(const z of t.row)deliver(t,z,null)}
  return t
 }
 function choices(){return arms.flatMap((_,j)=>eligible(j)?[complete(j)]:[])}
 function commit(t,manual){
  const {j,parents:ids,offers}=t,p=peer(j)
  const released=held[p]===null?ids.slice(0,2):[]
  const {seat,via,proofs}=offers[0]
  const evidence=mode==='inlets'?{proofs}:{proofs,order:t.arrivals.map(a=>a.seat).join(''),required:t.required,activation:manual?t.activation:null,...(manual?{arrivals:t.arrivals}:{})}
  count++
  const id=record('birth',t.arm,{seat,via,from:mode==='inlets'?detail(ids[0]).seat:null,released,...evidence},manual?[...ids,t.founder]:ids,manual?[...roles,"founder"]:roles)
  heads[j]=id;held[j]=null
  if(released.length){held[j]=heads[p];held[p]=id}
  cursor=(j+1)%size
 }
 function act(key,v,at){
  if(key==='open'){
   need(mode!=='inlets'&&!pending&&arms.includes(v)&&eligible(arms.indexOf(v)),'opening',at)
   pending=start(arms.indexOf(v));pending.activation=++serial
  }else if(key==='reply'){
   need(pending&&Array.isArray(v)&&v.length===2&&integer(v[0])&&v[0]>=0&&v[0]<=serial&&typeof v[1]==='string'&&/^[A-F]{1,12}$/.test(v[1])&&pending.arrivals.length+v[1].length<=24,'reply',at)
   for(const z of v[1]){
    const t=pending
    const before=new Map(t.offers.map(o=>[o.seat,o.proofs.length]))
    deliver(t,z,v[0])
    const a=t.arrivals.at(-1)
    a.event=record('reply',z,{...a,activation:t.activation,arm:t.arm},t.parents,roles)
    for(const o of t.offers){
     for(const proof of o.proofs.slice(before.get(o.seat)??0)){
      const ids=proof.map(u=>t.arrivals[u.index].event)
      const id=record('support',t.arm,{seat:o.seat,activation:t.activation,via:o.via,proof},[...t.parents,...ids],[...roles,...proof.map(z=>'receiver '+z.seat)])
      t.founder??=id
     }
    }
   }
  }else if(key==='close'){
   need(pending&&['cancel','issue'].includes(v),'context',at)
   if(v==='issue'){
    need(!toggle,'altered-incidence',at)
    need(pending.offers.length===1,'single-offer-required',at)
    commit(pending,1)
   }
   pending=null
  }else{
   need(!pending&&!toggle,'locked',at)
   const schedule=key==='schedule'
   need(schedule?Array.isArray(v)&&v.length>0&&v.length<=4096:key==='step'&&integer(v)&&v>=1&&v<=4096,'action',at)
   for(let i=0;i<(schedule?v.length:v);i++){
    if(schedule)need(integer(v[i])&&v[i]>=0&&v[i]<size,'arm',at)
    const j=schedule?v[i]:arms.map((_,k)=>(cursor+k)%size).find(k=>eligible(k)&&complete(k).offers.length===1)
    if(j==null)break
    need(eligible(j),'ineligible',at)
    const t=complete(j)
    need(t.offers.length===1,'single-offer-required',at)
    commit(t,0)
   }
  }
 }
 function state(){
  const potential=choices().map(({arm,parents,offers})=>({arm,parents,offers}))
  const active=[...new Set([...heads,...held.filter(p=>p!=null)])].sort((a,b)=>a-b)
  const result=pending?pending.offers.length===0?'MAYBE':pending.offers.length===1?'IF_THEN':'NOT-SAME':potential.some(t=>t.offers.length===1)?'IF_THEN':'MAYBE'
  const BECAUSE=pending?'Delivered positions support '+pending.offers.length+' destination(s) in activation '+serial:'Complete delivery would support '+potential.filter(t=>t.offers.length===1).length+' arm(s)'
  return {opening,heads,held,active,potential,pending,births:count,result,BECAUSE,contract:toggle?'NOT-SAME':'IF_THEN'}
 }
 return {initial,act,state}
}
if(typeof module!=='undefined')module.exports=grounding
