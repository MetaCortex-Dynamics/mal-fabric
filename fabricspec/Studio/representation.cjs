'use strict'
// Each path is carried through a particular ordered role. The receiver has no
// access to a held role's parent until the corresponding receipt is delivered.
function representationLaw(nodes){
 const rows=[],first=new Map()
 let cost=0
 for(const node of nodes){
  const {label,seat,parents}=node
  const paths=[],pending=new Set()
  if(!first.has(seat))first.set(seat,node.index)
  for(const [slot,p] of parents.entries()){
   if(p.held){pending.add(label+'/'+p.role);continue}
   const parent=rows[p.index]
   for(const name of parent.pending)pending.add(name)
   const step={child:label,slot,role:p.role,parent:parent.label}
   for(const v of [{index:p.index,via:[]},...parent.paths]){
    cost+=1+v.via.length
    if(cost>12000)throw Object.assign(Error('path-limit'),{code:'path-limit',at:'genealogy'})
    paths.push({index:v.index,via:[step,...v.via]})
   }
  }
  const matches=paths.filter(p=>rows[p.index].seat===seat)
  const eligible=matches.length?'NO':pending.size?'MAYBE':'IF_THEN'
  const inherited=matches.filter(p=>rows[p.index].eligible==='IF_THEN')
  if(eligible==='IF_THEN')inherited.push({index:node.index,via:[]})
  const reps=[...new Set(inherited.map(p=>p.index))]
  const immediate=matches.some(p=>p.via.length===1)?'NO':parents.some(p=>p.held)?'MAYBE':'IF_THEN'
  const isFirst=first.get(seat)===node.index
  const firstCovered=isFirst||matches.some(p=>p.index===first.get(seat))
  rows.push({label,seat,eligible,complete:pending.size?'MAYBE':'IF_THEN',pending:[...pending],reps,inherited,paths,matches,immediate,isFirst,firstCovered})
 }
 return rows
}

function representation(program,{record,events,need,plain}){
 const deps=typeof module==='undefined'?arrivalModules:require('./circuit.cjs')
 const coverageModel=typeof module==='undefined'?coverageLaw:require('./coverage.cjs').law
 const name=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,23}$/.test(x)
 const seat=x=>typeof x==='string'&&/^[A-F]$/.test(x)
 need(plain(program)&&Object.keys(program).every(k=>['own','site','link','end'].includes(k)),'program','program')
 const {own,site,link,end}=program,initial={own,site,link,end}
 need([own,site,link].every(seat)&&['L','R'].includes(end),'opening','program')
 const {S,E,O,compute,translate,receives}=coverageModel(deps.seats(),initial)
 need(S(own,site)&&(end==='L'?E:O)(own,link),'ineligible','program')
 const base=['own','site','link'],roots=base.map(k=>record('application',k,{seat:initial[k]}))
 const scope=record('scope','local',{end},roots,base)
 const nodes=[],map=new Map(),conflicts=[],messages=[],claims=[],offers=[]
 const lifted=new Set(),classified=new Set(),seen=new Set()
 let rows=[],focus=scope
 function refresh(){
  rows=representationLaw(nodes)
  for(const [i,row] of rows.entries()){
   const node=nodes[i],visible=node.parents.filter(p=>!p.held)
   const evidence=visible.flatMap(p=>[nodes[p.index].evidence,...(p.receipt==null?[]:[p.receipt])])
   const key=JSON.stringify(evidence)
   if(node.key===key)continue
   node.key=key
   const detail={seat:row.seat,eligible:row.eligible,complete:row.complete,pending:row.pending,
    inherited:row.inherited.map(v=>({representative:nodes[v.index].label,roles:v.via.map(p=>p.role)})),
    BECAUSE:row.matches.length?'A proper same-seat ancestor participates.':row.pending.length?'Parent evidence remains open.':'The closed parent record has no same-seat ancestor.'}
   node.evidence=record('representation',node.label,detail,[node.event,...evidence],['occurrence',...visible.flatMap(p=>[p.role,...(p.receipt==null?[]:['disclosure '+p.role])])])
   focus=node.evidence
  }
  for(const [i,row] of rows.entries()){
   if(row.eligible!=='IF_THEN')continue
   for(const path of row.paths){
    const parent=rows[path.index]
    if(parent.eligible!=='IF_THEN'||!S(parent.seat,row.seat)||!E(parent.seat,row.seat))continue
    const key=JSON.stringify([i,path.index,path.via.map(e=>e.slot)])
    if(lifted.has(key))continue
    lifted.add(key)
    const reverse=row.seat+parent.seat
    const id=record('refusal',reverse,{verdict:'NO',from:parent.label,to:row.label,path:path.via,
     BECAUSE:'A proper same-half forward path links two representatives.'},
     [nodes[path.index].evidence,nodes[i].evidence],['source representative','target representative'])
    claims.push({reverse,id})
   }
  }
  signed()
 }
 function signed(){
  for(const {reverse,id} of claims){
   const answers=[]
   for(const d of messages.filter(m=>m.kind==='duty')){
    const key=id+'-'+d.id
    if(!classified.has(key)){
     classified.add(key)
     const paths=translate(reverse,d.seat)
     for(const answer of ['THIS','NO']){
      const group=paths.filter(p=>p[0]===answer)
      if(!group.length)continue
      const ref=record('classification',d.seat,{answer,paths:group},[id,d.id],['refusal','duty'])
      d.derived.push({claim:id,kind:'reverse',seat:d.seat,id:ref,answer})
     }
    }
    answers.push(...d.derived.filter(u=>u.claim===id))
   }
   for(const proof of compute([...messages,...answers],'signed').proofs){
    const key=JSON.stringify(proof)
    if(seen.has(key))continue
    seen.add(key)
    const ref=record('support',proof.seat,proof,[...roots,...proof.pair,...proof.grounds.flatMap(g=>[g.duty,g.response])],[...base,'reply 1','reply 2','duty 1','answer 1','duty 2','answer 2'])
    offers.push(ref)
   }
  }
 }
 function act(k,v,at){
  if(k==='root'||k==='birth'){
   need(nodes.length<48&&Array.isArray(v)&&v.length===(k==='root'?2:3)&&name(v[0])&&seat(v[1])&&!map.has(v[0]),'occurrence',at)
   const [label,s,list=[]]=v
   need(Array.isArray(list)&&list.length<=6&&(k==='root'||list.length>0),'roles',at)
   const parents=list.map(p=>{
    need(Array.isArray(p)&&(p.length===2||p.length===3&&p[2]==='held')&&name(p[0])&&map.has(p[1]),'parent',at)
    return {role:p[0],index:map.get(p[1]).index,held:p.length===3?1:0,receipt:null}
   })
   need(new Set(parents.map(p=>p.role)).size===parents.length,'role-alias',at)
   const visible=parents.filter(p=>!p.held)
   const event=record(k,label,{seat:s,slots:parents.map(p=>p.role),held:parents.filter(p=>p.held).map(p=>p.role)},visible.map(p=>nodes[p.index].event),visible.map(p=>p.role))
   const node={label,seat:s,index:nodes.length,event,parents}
   nodes.push(node);map.set(label,node);refresh()
  }else if(k==='release'||k==='stale'){
   need(Array.isArray(v)&&(v.length===2||v.length===3&&map.has(v[2]))&&map.has(v[0]),'delivery',at)
   const node=map.get(v[0]),p=node.parents.find(p=>p.role===v[1])
   need(p,'role',at)
   const from=v.length===3?map.get(v[2]):nodes[p.index]
   const issue=k==='stale'?'outside scope':from.index!==p.index?'conflicting parent':!p.held?'repeat':null
   const id=record('receipt',node.label,{role:p.role,verdict:issue==='conflicting parent'?'NOT-SAME':issue?'NO':'IF_THEN',BECAUSE:issue??'Disclosed ordered parent.'},[node.event,from.event],['receiving occurrence',p.role])
   focus=id
   if(issue==='conflicting parent')conflicts.push(id)
   if(!issue){p.held=0;p.receipt=id;refresh()}
  }else if(k==='duty'||k==='reply'){
   need(seat(v)&&(k==='duty'?receives(v):S(own,v))&&messages.filter(m=>m.kind===k).length<(k==='duty'?4:8),'delivery',at)
   focus=record(k,v,{},[scope],['application'])
   messages.push({kind:k,id:focus,seat:v,derived:[]})
   const prior=offers.length
   signed()
   if(offers.length>prior)focus=offers[prior]
  }else need(0,'action',at)
 }
 function state(){
  const occurrences=rows.map((r,i)=>({label:r.label,seat:r.seat,event:nodes[i].event,evidence:nodes[i].evidence,eligible:r.eligible,complete:r.complete,pending:r.pending,
   representatives:r.reps.map(j=>nodes[j].label),routes:r.inherited.map(p=>({representative:nodes[p.index].label,steps:p.via})),
   witnesses:r.matches.map(p=>({ancestor:nodes[p.index].label,steps:p.via}))}))
  const labels=pred=>rows.filter(pred).map(r=>r.label)
  const controls={first:labels(r=>r.isFirst),uncoveredByFirst:labels(r=>!r.firstCovered&&r.complete==='IF_THEN'),
   immediateExtra:labels(r=>r.immediate==='IF_THEN'&&r.eligible==='NO'),
   hiddenAsEmpty:labels(r=>r.eligible==='MAYBE'),unsafeAll:labels(r=>r.matches.length)}
  const result=conflicts.length?'NOT-SAME':rows.length&&rows.every(r=>r.complete==='IF_THEN')?'IF_THEN':'MAYBE'
  const BECAUSE=conflicts.length?'A conflicting delivery was excluded.':result==='MAYBE'?'No occurrences or unresolved branches.':'All declared branches are disclosed.'
  return {result,BECAUSE,focus,occurrences,representatives:labels(r=>r.eligible==='IF_THEN'),controls,conflicts,claims,supports:offers,offers:[...new Set(offers.map(i=>events[i].position))],closure:'MAYBE'}
 }
 return {initial,act,state}
}
if(typeof module!=='undefined')module.exports=Object.assign(representation,{law:representationLaw})
