'use strict'
// Handles join receipts at shared endpoints. They never supply a position test.
function positionLaw(facts,cells,via,common){
 const book=new Map(),out=new Map(),edges=[],negative=[]
 for(const fact of facts){
  const key=[fact.kind,fact.from,fact.to].join('/')
  if(book.has(key))continue
  book.set(key,fact)
  const start=fact.kind+'/'+fact.from
  if(!out.has(start))out.set(start,[])
  out.get(start).push(fact)
  if(fact.kind==='S')edges.push(fact)
  if(fact.kind==='NO')negative.push(fact)
 }
 const lookup=(kind,x,y)=>book.get([kind,x,y].join('/'))
 const S=(x,y)=>lookup('S',x,y),O=(x,y)=>lookup('O',x,y)
 const shared=(x,y)=>(out.get('O/'+x)||[]).filter(f=>O(y,f.to)).map(f=>[f,O(y,f.to)])
 const contradictory=negative.flatMap(n=>S(n.from,n.to)?[[n,S(n.from,n.to)]]:[])
 return function query(u,v){
  const same=[],different=[]
  function add(list,rule,participants,roles){
   if(participants.every(Boolean))list.push({rule,events:participants.map(t=>t.id),roles})
  }
  const opposites=shared(u,v)
  for(const pair of opposites){
   add(same,'mutual',[S(u,v),S(v,u),...pair],['u to v','v to u','u to k','v to k'])
   if(common){
    const [p,q]=common
    for(const [x,y,h,i] of [[u,v,'u','v'],[v,u,'v','u']]){
     const cycle=[S(x,y),S(y,p),S(p,x)]
     const roles=[h+' to '+i,i+' to p','p to '+h]
     add(same,'common sink',[...cycle,S(u,q),S(v,q),S(p,q),...pair],[...roles,'u to q','v to q','p to q','u to k','v to k'])
     add(same,'common source',[...cycle,S(q,u),S(q,v),S(q,p),...pair],[...roles,'q to u','q to v','q to p','u to k','v to k'])
    }
   }
   for(const pq of edges){
    const {from:p,to:q}=pq
    add(same,'cycles',[pq,S(q,u),S(u,p),S(q,v),S(v,p),...pair],['p to q','q to u','u to p','q to v','v to p','u to k','v to k'])
   }
  }
  for(const [x,y,role] of [[u,v,'u to v'],[v,u,'v to u']]){
   add(different,'opposite',[O(x,y)],[role])
   add(different,'direct NO',[lookup('NO',x,y)],[role])
  }
  for(const n of negative){
   const {from:a,to:b}=n
   for(const ac of out.get('S/'+a)||[]){
    const c=ac.to
    if(via&&!via.includes(c)||!S(c,b)||!S(b,a))continue
    for(const [x,y] of [[a,c],[c,b],[b,a],[c,a],[b,c],[a,b]]){
     add(different,'negative triangle',[n,ac,S(c,b),S(b,a),S(u,x),S(x,u),S(v,y),S(y,v)],
      ['NO a to b','a to c','c to b','b to a','u to role','role to u','v to role','role to v'])
    }
   }
  }
  const conflict=contradictory.length||same.length&&different.length
  const profile=conflict?'NO':same.length?'IF_THEN':different.length?'NOT-SAME':'MAYBE'
  const position=cells==='clones'&&profile==='IF_THEN'?'MAYBE':profile
  return {profile,position,same,different,contradictory}
 }
}
function position(program,{record,need,plain,events}){
 const label=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,23}$/.test(x)
 need(plain(program)&&Object.keys(program).every(k=>['pair','cells','occurrences','via','common'].includes(k)),'shape','program')
 const {pair,cells,occurrences,via,common}=program
 need(Array.isArray(occurrences)&&occurrences.length&&occurrences.length<=32&&Array.isArray(pair)&&pair.length===2&&['single','clones'].includes(cells),'opening','program')
 const initial={pair,cells,occurrences,...(via?{via}:{}),...(common?{common}:{})},nodes=new Map()
 for(const item of occurrences){
  need(Array.isArray(item)&&item.length===2&&label(item[0])&&!nodes.has(item[0])&&Array.isArray(item[1])&&item[1].length<=6,'occurrence','program')
  const [handle,parents]=item
  need(parents.every(p=>Array.isArray(p)&&p.length===2&&label(p[0])&&nodes.has(p[1])),'parent','program')
  const id=record(parents.length?'birth':'root',handle,{},parents.map(p=>nodes.get(p[1]).id),parents.map(p=>p[0]))
  nodes.set(handle,{id,parents})
 }
 need(pair.every(k=>nodes.has(k)),'query','program')
 need(!Object.hasOwn(program,'via')||Array.isArray(via)&&via.length<=32&&via.every(x=>nodes.has(x)),'via','program')
 need(!Object.hasOwn(program,'common')||Array.isArray(common)&&common.length===2&&common.every(x=>nodes.has(x)),'common','program')
 const ids=pair.map(k=>nodes.get(k).id)
 const scope=record('query','local',{pair,cells},ids,['u','v'])
 const facts=[],history=[],catalog=new Map(),conflicts=[]
 const proofs={same:[],different:[]}
 let profile='MAYBE',position='MAYBE',projection=null,focus=scope
 function storeProof(u,v,q){
  const witnesses={same:[],different:[]}
  for(const category of ['same','different'])for(const p of q[category]){
   const key=JSON.stringify([u,v,p.rule,p.events,p.roles])
   if(!catalog.has(key)){
    const ref=record('comparison',p.rule,{u,v,category,profile:category==='same'?'IF_THEN':'NOT-SAME'},
     [nodes.get(u).id,nodes.get(v).id,...p.events],['u','v',...p.roles])
    catalog.set(key,ref)
   }
   witnesses[category].push(catalog.get(key))
  }
  return witnesses
 }
 function evaluate(event){
  const q=positionLaw(facts,cells,via,common)(...pair)
  const witness=storeProof(...pair,q)
  const previous=profile
  profile=q.profile;position=q.position
  proofs.same=witness.same;proofs.different=witness.different
  if(profile==='NO'&&previous!=='NO'){
   const evidence=q.contradictory.length?q.contradictory[0].map(t=>t.id):[proofs.same[0],proofs.different[0]]
   conflicts.push(record('conflict','query',{profile},evidence,['first claim','competing claim']))
  }
  focus=conflicts[0]??proofs.same[0]??proofs.different[0]??event
  history.push({event,profile,position})
 }
 function project(target){
  // Every proper ancestor must be compared by received evidence. Handle
  // identity is used only to follow declarations and retain distinct paths.
  const query=positionLaw(facts,cells,via,common),active=new Set([target])
  for(const handle of active)for(const [,parent] of nodes.get(handle).parents)active.add(parent)
  const rows=[],byHandle=new Map()
  let budget=0
  for(const [handle,n] of nodes){
   if(!active.has(handle))continue
   const routes=[]
   for(const [slot,[role,parent]] of n.parents.entries()){
    const step={handle,slot,role,parent}
    for(const r of [{ancestor:parent,path:[]},...byHandle.get(parent).routes]){
     budget+=r.path.length+1;need(budget<=4096,'route-limit','projection')
     routes.push({ancestor:r.ancestor,path:[step,...r.path]})
    }
   }
   const refs=[n.id,...n.parents.map(p=>byHandle.get(p[1]).evidence)],roles=['subject',...n.parents.map(p=>p[0])]
   const checks=[]
   for(const ancestor of new Set(routes.map(r=>r.ancestor))){
    const q=query(handle,ancestor),supports=storeProof(handle,ancestor,q)
    checks.push({ancestor,position:q.position,supports})
    for(const p of [...supports.same,...supports.different]){refs.push(p);roles.push('comparison '+ancestor)}
   }
   const same=checks.filter(t=>t.position==='IF_THEN').map(t=>t.ancestor)
   const conflict=checks.some(t=>t.position==='NO')
   const pending=checks.some(t=>t.position==='MAYBE')
   const eligible=conflict?'NOT-SAME':same.length?'NO':pending?'MAYBE':'IF_THEN'
   const complete=conflict||pending||n.parents.some(p=>byHandle.get(p[1]).complete!=='IF_THEN')?'MAYBE':'IF_THEN'
   const inherited=conflict?[]:routes.filter(t=>same.includes(t.ancestor)&&byHandle.get(t.ancestor).eligible==='IF_THEN')
   if(eligible==='IF_THEN')inherited.push({ancestor:handle,path:[]})
   const representatives=[...new Set(inherited.map(t=>t.ancestor))]
   const evidence=record('representation',handle,{eligible,complete,representatives,checks,inherited},refs,roles)
   const row={handle,eligible,complete,representatives,checks,inherited,evidence}
   rows.push(row);byHandle.set(handle,{...row,routes})
  }
  focus=rows.at(-1).evidence
  return {target,rows}
 }
 function act(key,v,at){
  if(key==='project'){
   need(nodes.has(v),'target',at)
   projection=project(v)
   return
  }
  const stale=key==='stale'
  if(stale){
   need(plain(v)&&Object.keys(v).length===1,'stale',at)
   key=Object.keys(v)[0];v=v[key]
  }
  need(['S','O','NO'].includes(key)&&Array.isArray(v)&&v.length===2&&v.every(k=>nodes.has(k)),'contact',at)
  const [from,to]=v
  const event=record(key,from+' to '+to,{from,to,origin:stale?0:1,verdict:stale?'NO':'IF_THEN',BECAUSE:stale?'outside activation':'delivered'},
   [scope,nodes.get(from).id,nodes.get(to).id],['scope','from','to'])
  if(!stale)facts.push({kind:key,from,to,id:event})
  projection=null
  evaluate(event)
 }
 function state(){
  const BECAUSE=profile==='NO'?'Competing contact evidence.':profile==='NOT-SAME'?'The contacts distinguish the two profiles.':profile==='MAYBE'?'No complete local witness yet.':cells==='clones'?'Profile coincidence leaves cloned positions unresolved.':'Profile coincidence under the supplied singleton condition.'
  return {profile,position,BECAUSE,history,proofs,conflicts,focus,projection}
 }
 return {initial,act,state}
}
if(typeof module!=='undefined')module.exports=Object.assign(position,{law:positionLaw})
