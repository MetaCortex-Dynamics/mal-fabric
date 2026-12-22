'use strict'
// Inputs to this observer are actual delivered evidence and the stated
// contract. No supplier layout, carrier address or copy identity enters.
function individuationLaw(reports,binding){
 const cross=[],closed=[],early=[],incompatible=[]
 for(const r of reports){
  const cut=r.cut
  if(!cut||cut.role!==r.role){incompatible.push({event:r.id,reason:'unbound probe role'});continue}
  for(const token of r.items){
   const d=cut.entries.find(item=>item.token===token)
   if(!d){incompatible.push({event:r.id,reason:'origin outside probe cut'});continue}
   if(d.role!==r.role)cross.push({event:r.id,origin:d.id,token})
  }
  if(!r.complete)continue
  const missing=cut.entries.filter(d=>!r.items.includes(d.token))
  if(missing.some(d=>d.role===r.role))incompatible.push({event:r.id,reason:'missing local deposit'})
  const other=missing.filter(d=>d.role!==r.role)
  if(!other.length)continue
  const witness={event:r.id,missing:other.map(d=>d.id)}
  if(cut.post)closed.push(witness)
  else early.push(witness)
 }
 const incompatibleEvidence=incompatible.length||cross.length&&(closed.length||early.length)
 const channel=incompatibleEvidence?'NO':cross.length?'IF_THEN':closed.length?'NOT-SAME':'MAYBE'
 const position=channel==='NO'?'NO':binding==='local'?channel:'MAYBE'
 const BECAUSE=incompatibleEvidence?'The delivered records conflict with probe scope or persistent storage.':
  binding==='unbound'?'The channel can be shared across copies or split within one position.':
  cross.length?'A deposited occurrence returned via the other bound role.':
  closed.length?'A complete probe after both deposits excludes the opposite occurrence.':
  'No cross return or complete separation witness has arrived.'
 return {channel,position,BECAUSE,cross,closed,early,incompatible}
}
function individuation(program,{record,events,need,plain}){
 need(plain(program)&&Object.keys(program).length===1&&['local','unbound'].includes(program.binding),'contract','program')
 const {binding}=program,initial={binding}
 const roots=['left','right'].map(side=>record('origin',side,{payload:'same'}))
 const heads={u:record('branch','u',{},[roots[0]],['parent']),v:record('branch','v',{},[roots[1]],['parent'])}
 const k=record('receiver','k')
 const site1=record('S','u to v',{},[heads.u,heads.v],['from','to'])
 const site2=record('S','v to u',{},[heads.v,heads.u],['from','to'])
 const opp1=record('O','u to k',{},[heads.u,k],['from','receiver'])
 const opp2=record('O','v to k',{},[heads.v,k],['from','receiver'])
 const scope=record('profile','profile',{profile:'IF_THEN',position:'MAYBE'},[site1,site2,opp1,opp2],['u to v','v to u','u to k','v to k'])
 const role=v=>['u','v'].includes(v),token=v=>typeof v==='string'&&/^(L|R|I[1-8])$/.test(v)
 const deposits=[],probes=[],reports=[],history=[],evidence=[],observations=[]
 let noise=0,focus=scope
 const result=()=>individuationLaw(reports,binding)
 const deposit=t=>deposits.find(d=>d.token===t)
 function analyze(r){
  const {channel,position,BECAUSE,cross,closed,early,incompatible}=result()
  const refs=channel==='NO'?
   (incompatible.length?[incompatible[0].event]:[cross[0].event,(closed[0]??early[0]).event]):
   channel==='IF_THEN'?[cross[0].event]:channel==='NOT-SAME'?[closed[0].event]:[r.id]
  const ordered=[...new Set([...refs,r.id])]
  const id=record('observation','position',{channel,position,BECAUSE,binding},[scope,...ordered],['profile',...ordered.map((v,i)=>v===r.id?'current delivery':'prior evidence '+(i+1))])
  evidence.push(id)
  return id
 }
 function act(key,v,at){
  const stale=key==='stale'
  if(stale){
   need(plain(v)&&Object.keys(v).length===1,'stale',at)
   key=Object.keys(v)[0];v=v[key]
   need(['return','snapshot'].includes(key),'stale',at)
  }
  let id
  if(key==='receive'){
   need(Array.isArray(v)&&v.length===2&&v.every(role),'receive',at)
   const [from,to]=v
   id=record('receive',to,{from,to,payload:'same'},[heads[from],heads[to],scope],['incoming','receiving history','contact profile'])
   heads[to]=id
  }else if(key==='deposit'||key==='interfere'){
   const extra=key==='interfere'
   need(extra?role(v)&&noise<8:['L','R'].includes(v),'deposit',at)
   const t=extra?'I'+(++noise):v,through=extra?v:v==='L'?'u':'v',prior=deposit(t)
   if(prior)id=record('repeat',through,{token:t},[prior.id],['original deposit'])
   else{
    id=record('deposit',through,{token:t,payload:'same'},[heads[through],scope],['bound history','activation'])
    deposits.push({id,token:t,role:through})
   }
  }else if(key==='probe'){
   need(role(v),'probe',at)
   const index=probes.length,post=deposit('L')&&deposit('R')?1:0
   id=record('probe',v,{index,role:v,post},[heads[v],scope,...deposits.map(d=>d.id)],['role history','activation',...deposits.map(d=>'prior deposit '+d.token)])
   probes.push({id,index,role:v,post,entries:deposits.slice()})
  }else if(key==='return'||key==='snapshot'){
   const complete=key==='snapshot'?1:0
   need(Array.isArray(v)&&[2,3].includes(v.length)&&role(v[0]),'delivery',at)
   const items=complete?v[1]:[v[1]]
   need(Array.isArray(items)&&items.length<=10&&items.every(token)&&new Set(items).size===items.length,'origins',at)
   const index=v.length===3?v[2]:probes.findLastIndex(p=>p.role===v[0])
   need(Number.isSafeInteger(index)&&index>=0&&index<probes.length,'probe-required',at)
   const cut=probes[index],origins=items.map(deposit).filter(Boolean)
   id=record(stale?'stale':key,v[0],{origin:stale?0:1,items,probe:index,complete},[cut.id,...origins.map(d=>d.id)],['bound probe',...origins.map(d=>'origin '+d.token)])
   if(!stale){
    const report={id,cut,role:v[0],items,complete}
    reports.push(report);observations.push({id,role:v[0],items,probe:index,complete})
    focus=analyze(report)
   }
  }else need(0,'action',at)
  if(stale||!['return','snapshot'].includes(key))focus=id
  const {channel,position}=result()
  history.push({event:id,channel,position})
 }
 function state(){
  const q=result()
  return {profile:'IF_THEN',...q,heads,deposits,probes,observations,evidence,history,focus,closure:'MAYBE'}
 }
 return {initial,act,state}
}
if(typeof module!=='undefined')module.exports=Object.assign(individuation,{law:individuationLaw})
