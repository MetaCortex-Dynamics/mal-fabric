'use strict'
// Contacts and ordered input positions are independent of the archive and schedule.
function distinctionLaw(layout){
 const alphabet='ABCDEF'
 const rows=key=>Object.fromEntries([...alphabet].map((z,i)=>[z,layout[key][i].map(k=>alphabet[k])]))
 const site=rows('site'),same=rows('same'),cross=rows('cross')
 const S=(a,b)=>site[a].includes(b),E=(a,b)=>same[a].includes(b),O=(a,b)=>cross[a].includes(b)
 function begin(own,link,mode,probe=''){
  const x=own.seat,r=link.seat
  const cold=mode==='cover'||(mode!=='warm'&&!own.from&&!link.from)
  const required=cold?same[x].filter(t=>S(t,x)&&probe!=='drop'+t):null
  const inlets=[]
  if(!cold){
   for(const [role,a] of [['own',own],['link',link]]){
    if(!a.from||role==='link'&&mode==='self')continue
    const p=probe==='collapse'?a.seat:a.from,q=a.seat
    if(S(p,q)&&S(q,x)&&S(x,q))inlets.push([role,p,q])
   }
  }
  return {x,r,row:site[x],gate:cold?'cold':'warm',required,inlets,probe,arrivals:[],offers:[],trials:0,prefixes:[]}
 }
 function put(t,w,origin){
  const i=t.arrivals.length,{x,r}=t
  const issue=!S(x,w)?'outside':origin!==t.activation&&t.probe!=='pool'?'stale':null
  t.arrivals.push({seat:w,origin,verdict:issue?'NO':'IF_THEN',BECAUSE:issue??(origin===t.activation?'received':'pooled')})
  const fresh=[]
  if(!issue)for(const [k,u] of t.arrivals.entries()){
   const z=u.seat
   if(u.verdict==='NO'||!E(z,w)||!E(w,z))continue
   t.trials++
   const grounds=[]
   if(t.required&&t.required.every(v=>S(z,v)||S(w,v)))grounds.push(['cover',...t.required])
   for(const [role,p,q] of t.inlets){
    if(S(z,x)&&S(w,p))grounds.push([role,p,q,z,w])
    if(S(w,x)&&S(z,p))grounds.push([role,p,q,w,z])
   }
   if(!grounds.length)continue
   for(const seat of t.row){
    if(!(S(z,seat)&&S(w,seat)))continue
    if(!(S(r,x)&&E(x,seat))&&!(S(r,seat)&&S(seat,r)&&O(x,seat)))continue
    let o=t.offers.find(v=>v.seat===seat)
    if(!o)t.offers.push(o={seat,proofs:[]})
    const proof={indices:[k,i],positions:[z,w],grounds}
    o.proofs.push(proof);fresh.push({seat,proof})
   }
  }
  t.prefixes.push(t.offers.map(o=>o.seat).sort().join(''))
  return fresh
 }
 return {begin,put,S,E,O}
}

function distinction(program,{record,events,need,plain}){
 const deps=typeof module==='undefined'?arrivalModules:require('./circuit.cjs')
 const keys=['roots','mode','toggle'],integer=Number.isSafeInteger
 need(plain(program)&&Object.keys(program).every(k=>keys.includes(k)),'shape','program')
 const {roots,mode,toggle}=program
 need(typeof roots==='string'&&/^(?:[AD]{2}){3,7}$/.test(roots),'roots','program')
 need(['hybrid','cover','warm','self'].includes(mode),'mode','program')
 need(!Object.hasOwn(program,'toggle')||typeof toggle==='string'&&/^[SEO][A-F]{2}$/.test(toggle),'toggle','program')
 const initial={roots,mode,...(toggle?{toggle}:{})}
 const layout=deps.seats()
 if(toggle){
  const num=z=>'ABCDEF'.indexOf(z)
  const row=layout[{S:'site',E:'same',O:'cross'}[toggle[0]]][num(toggle[1])],y=num(toggle[2])
  if(row.includes(y))row.splice(row.indexOf(y),1);else row.push(y)
 }
 const {begin,put,S,E,O}=distinctionLaw(layout)
 const size=roots.length,arms=[...roots].map((_,j)=>String(2+(j>>1))+(j%2?'R':'L'))
 const peer=j=>(j+size+(j%2?1:-1))%size
 const heads=[...roots].map((seat,j)=>record('root',arms[j],{seat,from:null}))
 const held=heads.map(j=>peer(j)),roles=['own','site','link'],detail=id=>events[id].detail
 const parents=j=>[heads[j],held[j],heads[j^1]]
 const eligible=j=>held[j]!=null&&S(detail(heads[j]).seat,detail(held[j]).seat)&&(j%2?O:E)(detail(heads[j]).seat,detail(heads[j^1]).seat)
 let count=0,cold=0,cursor=0,pending=null,serial=0
 function start(j,probe=''){
  const ids=parents(j)
  return {...begin(detail(ids[0]),detail(ids[2]),mode,probe),j,arm:arms[j],parents:ids}
 }
 function complete(j){
  const t=start(j)
  t.activation=null
  for(const z of t.row)put(t,z,null)
  return t
 }
 function choices(){return arms.flatMap((_,j)=>eligible(j)?[complete(j)]:[])}
 function commit(t,manual){
  const {j,parents:ids,offers}=t,p=peer(j)
  const released=held[p]===null?ids.slice(0,2):[]
  const {seat,proofs}=offers[0]
  const evidence={gate:t.gate,proofs,order:t.arrivals.map(a=>a.seat).join(''),activation:manual?t.activation:null}
  if(manual)evidence.arrivals=t.arrivals
  count++
  if(t.gate==='cold')cold++
  const id=record('birth',t.arm,{seat,from:t.x,released,...evidence},manual?[...ids,t.founder]:ids,manual?[...roles,'founder']:roles)
  heads[j]=id;held[j]=null
  if(released.length){held[j]=heads[p];held[p]=id}
  cursor=(j+1)%size
 }
 function act(key,v,at){
  if(key==='open'||key==='probe'){
   if(key==='probe')need(Array.isArray(v)&&v.length===2&&typeof v[1]==='string'&&/^(pool|collapse|drop[A-F])$/.test(v[1]),'probe',at)
   const j=arms.indexOf(key==='open'?v:v[0])
   need(!pending&&j>=0&&eligible(j),'opening',at)
   if(key==='probe'){
    const {required,inlets}=start(j)
    need(v[1]==='pool'||(v[1]==='collapse'?inlets.length:required?.includes(v[1][4])),'inapplicable',at)
   }
   pending=start(j,key==='probe'?v[1]:'');pending.activation=++serial
  }else if(key==='reply'){
   need(pending&&Array.isArray(v)&&v.length===2&&integer(v[0])&&v[0]>=0&&v[0]<=serial&&typeof v[1]==='string'&&/^[A-F]{1,8}$/.test(v[1])&&pending.arrivals.length+v[1].length<=8,'reply',at)
   for(const z of v[1]){
    const t=pending,fresh=put(t,z,v[0])
    const a=t.arrivals.at(-1)
    a.event=record('reply',z,{...a,activation:t.activation,arm:t.arm},t.parents,roles)
    for(const {seat,proof} of fresh){
     const ids=proof.indices.map(i=>t.arrivals[i].event)
     const id=record('support',t.arm,{seat,activation:t.activation,probe:t.probe,gate:t.gate,proof},[...t.parents,...ids],[...roles,'earlier or same','current'])
     t.founder??=id
    }
   }
  }else if(key==='close'){
   need(pending&&['cancel','issue'].includes(v),'context',at)
   if(v==='issue'){
    need(!toggle&&!pending.probe,'diagnostic-only',at)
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
  const potential=choices().map(({arm,gate,parents,offers})=>({arm,gate,parents,offers}))
  const active=[...new Set([...heads,...held.filter(p=>p!=null)])].sort((a,b)=>a-b)
  const result=pending?pending.offers.length===0?'MAYBE':pending.offers.length===1?'IF_THEN':'NOT-SAME':potential.some(t=>t.offers.length===1)?'IF_THEN':'MAYBE'
  const BECAUSE=pending?'Replies support '+pending.offers.length+' destination(s) in activation '+serial:'Complete delivery would support '+potential.filter(t=>t.offers.length===1).length+' arm(s)'
  return {heads,held,active,potential,pending,births:count,cold,warm:count-cold,result,BECAUSE,contract:toggle||pending?.probe?'NOT-SAME':'IF_THEN'}
 }
 return {initial,act,state}
}
if(typeof module!=='undefined')module.exports=Object.assign(distinction,{law:distinctionLaw})
