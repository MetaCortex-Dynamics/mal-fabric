'use strict'
// The table is supplied. No row enumeration creates a duty or a reverse answer.
function coverageLaw(layout,program){
 const A='ABCDEFG',index=x=>A.indexOf(x)
 const {own:x,link:r}=program
 const row=(key,z)=>layout[key][index(z)].map(i=>A[i])
 const S=(u,v)=>row('site',u).includes(v)
 const E=(u,v)=>row('same',u).includes(v)
 const O=(u,v)=>row('cross',u).includes(v)
 const receives=t=>S(t,x)&&E(x,t)
 const gate=y=>S(r,x)&&E(x,y)||S(r,y)&&S(y,r)&&O(x,y)
 // Facts blocked for duty coverage have their own positive re-delivery.
 function compute(messages,mode){
  const duty=[],yes=[],no=[],replies=[],facts=[]
  for(const m of messages){
   if(m.stale&&mode!=='pool')continue
   if(m.kind==='reply')replies.push(m)
   else{
    const list=m.kind==='duty'?duty:m.kind==='fact'?facts:m.answer==='THIS'?yes:no
    if(m.kind==='duty'||!list.some(v=>v.seat===m.seat))list.push(m)
   }
  }
  const covers=(z,t)=>S(z,t)&&(!program.withheld?.includes(z+t)||facts.some(f=>f.seat===z+t))
  const conflict=yes.filter(p=>no.some(n=>n.seat===p.seat)).map(m=>m.seat)
  const tagged=duty.map(d=>({d,plus:yes.find(m=>m.seat===d.seat),minus:no.find(m=>m.seat===d.seat)}))
  const slots=[]
  if(mode==='seen')slots.push(tagged.map(({d})=>({d})))
  else for(const u of tagged)if(u.plus)for(const v of tagged){
   if(v.minus||mode==='silence'&&!v.plus)slots.push([{d:u.d,rail:u.plus},{d:v.d,rail:v.minus}])
  }
  const proofs=[]
  for(const [k,w] of replies.entries())for(const z of replies.slice(0,k+1)){
   if(!E(z.seat,w.seat)||!E(w.seat,z.seat))continue
   for(const y of row('site',x)){
    if(!gate(y)||!covers(z.seat,y)||!covers(w.seat,y))continue
    for(const group of slots){
     const grounds=group.map(({d,rail})=>{
      const paths=[z,w].filter(a=>covers(a.seat,d.seat)).map(a=>({reply:a.id,contact:a.seat+d.seat,fact:facts.find(m=>m.seat===a.seat+d.seat)?.id??null}))
      return {seat:d.seat,duty:d.id,answer:rail?.answer??(mode==='silence'?'silence':null),response:rail?.id??null,paths}
     })
     if(grounds.every(g=>g.paths.length))proofs.push({seat:y,routes:[z,w].map(a=>facts.find(f=>f.seat===a.seat+y)?.id??null),pair:[z.id,w.id],positions:[z.seat,w.seat],grounds})
    }
   }
  }
  return {proofs,conflict,duties:tagged.map(({d,plus,minus})=>({seat:d.seat,id:d.id,yes:plus?.id??null,no:minus?.id??null})),replies}
 }
 function translate(anchor,t){
  const [a,b]=anchor,paths=[]
  const mutual=(i,j)=>S(i,j)&&S(j,i)
  if(mutual(x,t))paths.push(['THIS',x,t])
  for(const c of row('site',a))if(S(c,b)){
   const edges=[[a,c],[c,b],[b,a]]
   for(const [from,to] of edges)if(mutual(t,from)&&mutual(x,to))paths.push(['NO',a,c,b,from,to])
  }
  return paths
 }
 return {S,E,O,receives,compute,translate}
}
function coverage(program,{record,events,need,plain}){
 const deps=typeof module==='undefined'?arrivalModules:require('./circuit.cjs')
 const seat=x=>typeof x==='string'&&/^[A-F]$/.test(x)
 need(plain(program)&&Object.keys(program).every(k=>['own','site','link','end','withheld','toggle'].includes(k)),'shape','program')
 const {own,site,link,end,withheld=[],toggle}=program
 need([own,site,link].every(seat)&&['L','R'].includes(end),'roles','program')
 need(!Object.hasOwn(program,'toggle')||toggle==='blind'||typeof toggle==='string'&&/^[SEO][A-F]{2}$/.test(toggle),'toggle','program')
 const initial={own,site,link,end,withheld,...(toggle?{toggle}:{})},layout=deps.seats()
 if(toggle==='blind'){
  layout.same['ABCDEF'.indexOf(own)].push(6)
  layout.site.push(['ABCDEF'.indexOf(own)]);layout.same.push(['ABCDEF'.indexOf(own),6]);layout.cross.push([])
 }else if(toggle){
  const n=c=>'ABCDEF'.indexOf(c),row=layout[{S:'site',E:'same',O:'cross'}[toggle[0]]][n(toggle[1])],y=n(toggle[2])
  if(row.includes(y))row.splice(row.indexOf(y),1);else row.push(y)
 }
 const {S,E,O,receives,compute,translate}=coverageLaw(layout,initial)
 need(S(own,site)&&(end==='L'?E:O)(own,link),'ineligible','program')
 need(Array.isArray(withheld)&&withheld.length<=12&&new Set(withheld).size===withheld.length&&withheld.every(f=>typeof f==='string'&&/^[A-F]{2}$/.test(f)&&S(f[0],f[1])),'facts','program')
 const roles=['own','site','link']
 const roots=roles.map(k=>record('root',k,{seat:program[k],end}))
 const activation=record('opening',end,{activation:1,layout:toggle??'intact',withheld},roots,roles)
 const messages=[],history=[],modes=['signed','seen','silence','pool']
 const live=Object.fromEntries(modes.map(k=>[k,new Map()]))
 const views={}
 let duties=[],conflict=[],faults=[]
 const project=(mode,event)=>{
  const observed=compute(messages,mode)
  if(mode==='signed'){duties=observed.duties;conflict=observed.conflict}
  const old=live[mode],now=new Map(),added=[],removed=[]
  for(const p of observed.proofs){
   const key=JSON.stringify(p)
   let id=old.get(key)
   if(id==null){
    const refs=[...roots,activation,...p.pair],slots=[...roles,'activation','reply 1','reply 2']
    for(const f of p.routes)if(f!=null){refs.push(f);slots.push('destination route')}
    for(const g of p.grounds){
     refs.push(g.duty);slots.push('duty '+g.seat)
     if(g.response!=null){refs.push(g.response);slots.push('reverse '+g.answer)}
     for(const u of g.paths)if(u.fact!=null){refs.push(u.fact);slots.push('contact '+u.contact)}
    }
    id=record('support',mode,{...p,mode},refs,slots)
    added.push(id)
   }
   now.set(key,id)
  }
  for(const [key,id] of old)if(!now.has(key)){
   removed.push(id)
   record('superseded',mode,{prior:id},[id,event],['prior support','new delivery'])
  }
  live[mode]=now
  const proofs=[...now.values()].sort((a,b)=>a-b)
  const offers=[...new Set(proofs.map(i=>events[i].detail.seat))].sort()
  views[mode]={offers,proofs,founder:proofs[0]??null}
  return {offers:offers.join(''),added,removed}
 }
 function act(key,v,at){
  const stale=key==='stale'
  if(stale){
   need(plain(v)&&Object.keys(v).length===1,'stale',at)
   key=Object.keys(v)[0];v=v[key]
  }
  const target=t=>seat(t)||toggle==='blind'&&t==='G'
  if(key==='anchor'){
   need(!stale&&typeof v==='string'&&/^[A-F]{2}$/.test(v),'anchor',at)
   const id=record('anchor',v,{answer:'NO',seat:v},[activation],['receiving context'])
   for(const d of duties){
    const paths=translate(v,d.seat)
    for(const answer of ['THIS','NO']){
     const actual=paths.filter(path=>path[0]===answer)
     if(!actual.length)continue
     const detail={kind:'reverse',seat:d.seat,answer,paths:actual,stale:0,origin:1}
     const derived=record('derived',d.seat,detail,[id,d.id],['anchor','duty'])
     messages.push({id:derived,...detail})
    }
   }
   const changes={}
   for(const mode of modes)changes[mode]=project(mode,id)
   if(S(v[0],v[1]))faults.push(id)
   history.push({event:id,changes})
   return
  }
  let answer,z=v
  if(key==='reverse'){
   need(Array.isArray(v)&&v.length===2&&target(v[0])&&['THIS','NO'].includes(v[1]),'reverse',at)
   ;[z,answer]=v
  }else if(key==='duty')need(target(z)&&receives(z)&&messages.filter(m=>m.kind==='duty').length<4,'duty',at)
  else if(key==='reply'){
   need(seat(z)&&S(own,z),'reply',at)
   need(messages.filter(m=>m.kind==='reply').length<8,'reply-limit',at)
  }else if(key==='fact')need(withheld.includes(z),'fact',at)
  else need(0,'action',at)
  const detail={kind:key,seat:z,...(answer?{answer}:{}),stale:stale?1:0,origin:stale?0:1,verdict:stale?'NO':'IF_THEN',BECAUSE:stale?'outside activation':'delivered'}
  const id=record(key,z,detail,[activation],['receiving context'])
  messages.push({id,...detail})
  const changes={}
  for(const mode of modes)changes[mode]=project(mode,id)
  // Compare supplied answers to the layout only after producing raw results.
  // This observer never supplies an absent reverse answer to the receiver.
  if(!stale&&key==='reverse'&&S(own,z)!==(answer==='THIS'))faults.push(id)
  history.push({event:id,changes})
 }
 for(const mode of modes)project(mode,activation)
 function state(){
  const diagnostic=toggle||conflict.length||faults.length
  const result=diagnostic?'NOT-SAME':views.signed.offers.length===1?'IF_THEN':views.signed.offers.length?'NOT-SAME':'MAYBE'
  const BECAUSE=diagnostic?'Changed layout or incompatible reverse evidence. Raw offers retained for comparison.':views.signed.proofs.length?'Both supplied signs and a covering pair participated.':'No covering pair with both delivered signs yet.'
  const outstanding=withheld.filter(contact=>!messages.some(m=>m.kind==='fact'&&!m.stale&&m.seat===contact))
  return {result,BECAUSE,views,duties,conflict,faults,outstanding,history,closure:'MAYBE'}
 }
 return {initial,act,state}
}
if(typeof module!=='undefined')module.exports=Object.assign(coverage,{law:coverageLaw})
