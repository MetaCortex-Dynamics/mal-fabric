'use strict'
function withRetirement(base,operator,layout){
 const f=operator(layout)
 const label='jointRetirement'
 const header={v:2,op:label,standing:'PROPOSE'}
 return async function dispatch(q){
  if(q?.op!==label){
   const r=await base(q)
   if(q?.op==='describe'&&r.verdict==='IF_THEN')r.operations.jointRetirement=['checkpoint']
   return r
  }
  if(q.v!==2||Object.keys(q).some(k=>!['v','op','checkpoint'].includes(k)))return {...header,verdict:'NO',issue:'shape',at:'request'}
  const replay=await base({v:2,op:'jointResume',checkpoint:q.checkpoint})
  if(replay.verdict!=='IF_THEN')return {...header,verdict:'NO',issue:replay.issue,at:replay.at}
  const {events,offers,config,checkpoint:{receipt}}=replay
  const out={...header,receipt}
  if(config.ground!=='C'||events.some(e=>e.repeatOf!==null))
   return {...out,verdict:'MAYBE',reason:'Requires ground C and one service per binding'}
  const count=2*config.pairs.length,arms=events.slice(0,count).map(e=>e.arm),seats='ABCDEF'
  const initial=config.pairs.join('').split('').map(x=>seats.indexOf(x))
  const state=f.start(initial),identity=new WeakMap(),steps=[]
  for(const t of state.choices()){identity.set(t.own,t.j);identity.set(t.far,t.j^1)}
  const id=o=>identity.get(o),parents=t=>[id(t.own),id(t.site),id(t.far)]
  const active=()=>state.active().map(id).sort((a,b)=>a-b)
  const mismatch=at=>({...out,verdict:'NOT-SAME',at})
  for(const e of events.slice(count)){
   const j=arms.indexOf(e.arm),t=state.choices().find(o=>o.j===j)
   if(!t||seats[t.x]!==e.seat||t.via!==e.via||parents(t).some((p,i)=>p!==e.parents[i]))return mismatch(e.id)
   const change=state.take(j)
   identity.set(change.child,e.id)
   const released=change.joined?e.parents.slice(0,2):[]
   steps.push({birth:e.id,released,children:change.joined?[e.latestSite,e.id]:[],active:active()})
  }
  const normalize=list=>list.map(x=>JSON.stringify(x)).sort().join('|')
  if(normalize(state.choices().map(t=>[arms[t.j],seats[t.x],parents(t),t.via]))!==normalize(offers.map(t=>[t.arm,t.seat,t.parents,t.via])))return mismatch('offers')
  return {...out,verdict:'IF_THEN',scope:'Local active references only. The journal and held offers remain intact.',steps,active:active(),bound:3*config.pairs.length}
 }
}
if(typeof module!=='undefined')module.exports=withRetirement
