'use strict'
// Only supplied reports enter the comparison. A path in the conditional
// class calculation never adds a return to the received evidence.
function localityLaw(facts){
 const roles=['u','v','w'],links={u:[],v:[],w:[]},excluded=[]
 for(const f of facts){
  if(f.kind==='exclusion'){excluded.push(f);continue}
  const {from,via}=f
  links[from].push({from,to:via,use:'forward',report:f})
  links[via].push({from:via,to:from,use:'reverse',report:f})
 }
 function walk(start){
  const paths={[start]:[]},pending=[start]
  for(const role of pending)for(const e of links[role]){
   if(paths[e.to])continue
   paths[e.to]=[...paths[role],e];pending.push(e.to)
  }
  return paths
 }
 const via=Object.fromEntries(roles.map(k=>[k,walk(k)]))
 let conflict=null,apart=null
 for(const f of excluded){
  const path=via[f.from][f.via]
  if(path&&(!conflict||path.length<conflict.path.length))conflict={path,exclusion:f}
  for(const [i,j] of [[f.from,f.via],[f.via,f.from]]){
   const left=via.u[i],right=via[j].v
   if(left&&right&&!apart)apart={left,exclusion:f,right}
  }
 }
 const same=via.u.v
 const conditional=conflict?'NO':same?'IF_THEN':apart?'NOT-SAME':'MAYBE'
 const BECAUSE=conflict?'A complete list excludes a deposit inside its required class.':
  same?'Positive reports connect u and v under the faithful binding.':
  apart?'A complete list separates their required classes.':
  'Both a shared class and separate classes still fit the received evidence.'
 const witness=conflict|| (same?{path:same}:apart)
 const support=witness?[...new Set([...(witness.path||witness.left).map(e=>e.report.event),...(witness.exclusion?[witness.exclusion.event]:[]),...(witness.right||[]).map(e=>e.report.event)])]:[]
 const classes=[]
 for(const k of roles)if(!classes.some(c=>c.includes(k)))classes.push(roles.filter(j=>via[k][j]))
 return {conditional,position:'MAYBE',contract:conflict?'NO':'IF_THEN',BECAUSE,classes,witness,support}
}
function locality(program,{record,need,plain}){
 need(plain(program)&&!Object.keys(program).length,'program','program')
 const roles=['u','v','w'],role=x=>roles.includes(x)
 const roots={},deposits={}
 for(const k of roles)roots[k]=record('origin',k,{payload:'same'})
 for(const k of roles)deposits[k]=record('deposit',k,{payload:'same'},[roots[k]],['origin'])
 const cut=record('cut','activation',{},roles.map(k=>deposits[k]),roles.map(k=>'deposit '+k))
 const premise=record('contract','conditional',{test:'One stable position per role. Returns available exactly within one position.'},[cut],['fixed cut'])
 const intrinsic='A relay can span positions and one position can serve separate stores.'
 const facts=[],history=[]
 let focus=premise,q=localityLaw(facts)
 function act(key,v,at){
  const stale=key==='stale'
  if(stale){
   need(plain(v)&&Object.keys(v).length===1,'stale',at)
   key=Object.keys(v)[0];v=v[key]
  }
  need(['return','snapshot'].includes(key)&&Array.isArray(v)&&v.length===2,'report',at)
  const complete=key==='snapshot'
  const via=complete?v[0]:v[1],items=complete?v[1]:[v[0]]
  need(role(via)&&Array.isArray(items)&&items.length<=3&&items.every(role)&&new Set(items).size===items.length,'roles',at)
  const detail={kind:key,via,items}
  let event
  if(stale){
   event=record('stale',via,detail,[cut],['excluded by scope'])
   focus=event
  }else{
   if(complete)event=record('snapshot',via,detail,[roots[via],cut,...items.map(k=>deposits[k])],['receiver','fixed cut',...items.map(k=>'received deposit '+k)])
   else event=record('return',via,detail,[deposits[items[0]],roots[via],cut],['deposited occurrence','receiver','fixed cut'])
   for(const from of items)facts.push({kind:'return',from,via,event})
   if(complete)for(const from of roles)if(!items.includes(from))facts.push({kind:'exclusion',from,via,event})
   q=localityLaw(facts)
   const refs=[...new Set([...(q.conditional==='MAYBE'?facts.map(f=>f.event):q.support),event])]
   focus=record('comparison','u and v',{conditional:q.conditional,position:q.position,BECAUSE:q.BECAUSE,witness:q.witness},[premise,...refs],['supplied contract',...refs.map(n=>n===event?'current report':'prior report '+n)])
  }
  history.push({event,focus,conditional:q.conditional})
 }
 function state(){
  return {...q,intrinsic,roots,deposits,cut,history,focus,observed:facts.filter(f=>f.kind==='return'),refusals:facts.filter(f=>f.kind==='exclusion'),closure:'MAYBE'}
 }
 return {initial:{},act,state}
}
if(typeof module!=='undefined')module.exports=Object.assign(locality,{law:localityLaw})
