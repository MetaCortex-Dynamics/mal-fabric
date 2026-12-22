'use strict'
async function refusal(program,{record,events,plain,need,base:dispatch}){
 const browser=typeof module==='undefined'
 const layout=(browser?arrivalModules:require('./circuit.cjs')).seats()
 const law=browser?coverageLaw:require('./coverage.cjs').law
 const seat=z=>typeof z==='string'&&/^[A-F]$/.test(z)
 const name=z=>typeof z==='string'&&/^[a-zA-Z][a-zA-Z0-9_-]{0,23}$/.test(z)
 const edge=s=>typeof s==='string'&&/^[A-F]{2}$/.test(s)
 need(plain(program)&&Object.keys(program).every(k=>['own','site','link','end','contact','binding','source','target','held','founding'].includes(k)),'program','program')
 const {own,site,link,end,contact,binding,held=[],founding:seedInput}=program
 let {source='u',target='v'}=program
 need(!Object.hasOwn(program,'founding')||plain(seedInput),'founding','program')
 need([own,site,link].every(seat)&&['L','R'].includes(end)&&edge(contact)&&name(source)&&name(target)&&['stable','fresh','first'].includes(binding),'program','program')
 need(Array.isArray(held)&&held.length<=24&&held.every(name)&&new Set(held).size===held.length,'held','program')
 const initial={own,site,link,end,contact,binding,held,...(seedInput?{founding:seedInput}:{source,target})}
 const {S,E,O,compute,translate,receives}=law(layout,initial)
 need(S(own,site)&&(end==='L'?E:O)(own,link),'opening','program')
 const [t,x]=contact,reverse=x+t
 const base=['own','site','link'],roots=base.map(k=>record('role',k,{seat:initial[k]}))
 const activation=record('context',end,initial,roots,base)
 const nodes=new Map(),records=[],conflicts=[],history=[]
 const answers=[],messages=[],supports=[],derived=[]
 let occurrence=null,anchor=null,block=null
 // Walk real parent roles only. The queue order picks one shortest witness.
 function path(from,to){
  if(!nodes.has(from)||!nodes.has(to))return null
  const first=nodes.get(from),last=nodes.get(to)
  const queue=[[last,[]]],visited=new Set([last])
  for(const [child,rest] of queue){
   const e=events[child]
   if(e.kind!=='birth'||held.includes(e.position)&&!get('release',e.position))continue
   for(const [slot,parent] of e.parents.entries()){
    const steps=[{parent,role:e.roles[slot],slot,child},...rest]
    if(parent===first)return steps
    if(!visited.has(parent)){queue.push([parent,steps]);visited.add(parent)}
   }
  }
  return null
 }
 const get=(kind,z)=>records.find(e=>e.kind===kind&&e.value===z)
 const bound=(pos,label)=>records.find(e=>e.kind==='bind'&&e.value[0]===pos&&e.value[1]===label)
 const clash=(cause,ids)=>{
  const id=record('conflict','observer',{verdict:'NOT-SAME',BECAUSE:cause},ids,ids.map((_,k)=>'evidence '+(k+1)))
  conflicts.push(id);block??=id
 }
 function refresh(id){
  const prior=events[id]
  if(!occurrence){
   const forward=path(source,target),back=path(target,source)
   if(forward||back){
    const steps=forward||back,releases=steps.map(u=>get('release',events[u.child].position)?.id).filter(v=>v!=null)
    occurrence=record('genealogy',source+' to '+target,{reverse:forward?'NO':'IF_THEN',steps,
     BECAUSE:forward?'Proper participation excludes reverse participation for these two occurrences.':'The reverse participation is recorded.'},
     [nodes.get(source),nodes.get(target),...releases],['source','target',...releases.map(()=> 'disclosure')])
   }
  }
  const a=bound(t,source),b=bound(x,target),s=get('site',contact),h=get('same',contact)
  if(binding==='stable'&&prior.detail.origin===1&&prior.kind==='bind'){
   const [position,label]=prior.detail.value
   const other=records.find(e=>e.kind==='bind'&&e.value[0]===position&&e.value[1]!==label)
   if(other)clash('Two representatives at '+position,[other.id,id])
  }
  if(prior.detail.origin===1&&(prior.kind==='site'||prior.kind==='same')){
   const value=prior.detail.value
   if(!(prior.kind==='site'?S:E)(value[0],value[1]))clash('Claim conflicts with supplied incidence',[id,activation])
  }
  if(anchor==null&&block==null&&binding!=='fresh'&&a&&b&&s&&h&&occurrence!=null&&events[occurrence].detail.reverse==='NO'){
   anchor=record('refusal',reverse,{verdict:'NO',BECAUSE:'The stable representatives occur on a proper path with same-half forward contact.'},
    [activation,occurrence,a.id,b.id,s.id,h.id],['contract','genealogy','source binding','target binding','forward site','same half'])
  }
  if(anchor!=null&&block!=null&&!history.some(row=>row.block!=null)){
   record('suspended',reverse,{verdict:'NOT-SAME'},[anchor,block,...supports],['prior refusal','conflict',...supports.map(()=> 'prior support')])
  }
  if(anchor!=null&&block==null){
   for(const duty of messages.filter(m=>m.kind==='duty')){
    if(derived.includes(duty.id))continue
    derived.push(duty.id)
    const paths=translate(reverse,duty.seat)
    for(const sign of ['THIS','NO']){
     const witnessed=paths.filter(p=>p[0]===sign)
     if(!witnessed.length)continue
     const rid=record('classification',duty.seat,{answer:sign,paths:witnessed},[anchor,duty.id],['refusal','duty'])
     answers.push({kind:'reverse',id:rid,seat:duty.seat,answer:sign})
    }
   }
   const result=compute(messages.concat(answers),'signed')
   for(const proof of result.proofs){
    if(supports.some(p=>JSON.stringify(events[p].detail)===JSON.stringify(proof)))continue
    const refs=proof.grounds.flatMap(g=>[g.duty,g.response])
    supports.push(record('support',proof.seat,proof,[...roots,...proof.pair,...refs],[...base,'reply 1','reply 2','duty 1','answer 1','duty 2','answer 2']))
   }
  }
  history.push({event:id,occurrence,anchor,block,offers:block==null?supports.slice():[]})
 }
 // Optional finite construction. First service and all later returns remain visible.
 let founding=null
 if(seedInput){
  need(plain(seedInput)&&Object.keys(seedInput).every(k=>['seat','order','group'].includes(k))&&(!Object.hasOwn(seedInput,'group')||['each','all'].includes(seedInput.group))&&seat(seedInput.seat)&&Array.isArray(seedInput.order)&&seedInput.order.length<=12&&seedInput.order.every(k=>edge(k)&&S(...k)&&E(...k)),'founding','program')
  need(binding==='first'&&!held.length&&!Object.hasOwn(program,'source')&&!Object.hasOwn(program,'target'),'first-contract','program')
  const rules=[]
  for(const a of 'ABCDEF')for(const b of 'ABCDEF'){
   const k=a+b
   rules.push(['request'+k,'site'+k,'half'+k,'admit'+k],['accept'+k,'seat'+a,'admit'+k,'seat'+b])
  }
  const p={rules,batches:[['seat'+seedInput.seat],...(seedInput.group==='all'&&seedInput.order.length?[seedInput.order.flatMap(k=>['site'+k,'half'+k])]:seedInput.order.map(k=>['site'+k,'half'+k]))],purpose:'Trace the founding occurrence used at each position and distinguish a subsequent return.'}
  const data=await dispatch({v:2,op:'run',program:p})
  need(data.verdict==='IF_THEN','founding-evaluation','program')
  const {events:finite,receipt}=data.checkpoint
  const groups=new Map(),ids=[]
  for(const item of finite){
   const key='n'+item.id
   const refs=item.parents.map(i=>ids[i]),slots=item.parents.map((_,k)=>item.position.startsWith('seat')?['resident','admission'][k]:['site','same'][k])
   const id=record(refs.length?'birth':'root',key,{finite:item.id,position:item.position,producer:item.producer},refs,slots)
   ids.push(id);nodes.set(key,id)
   if(item.position.startsWith('seat')){
    const position=item.position.slice(4)
    if(!groups.has(position))groups.set(position,[])
    groups.get(position).push(item.id)
   }
  }
  const extract=all=>{
   const out=[]
   for(const [a,us] of groups)for(const [b,vs] of groups){
    if(!seedInput.order.includes(a+b))continue
    for(const u of (all?us:us.slice(0,1)))for(const v of (all?vs:vs.slice(0,1))){
     const found=path('n'+u,'n'+v)
     if(found)out.push({reverse:b+a,from:u,to:v,slots:found.map(step=>step.slot).reverse()})
    }
   }
   return out
  }
  founding={receipt,events:finite,first:extract(0),allControl:extract(1)}
  source=groups.has(t)?'n'+groups.get(t)[0]:'missingSource'
  target=groups.has(x)?'n'+groups.get(x)[0]:'missingTarget'
  for(const item of finite){
   const position=item.position,z=position.slice(4)
   if(position.startsWith('seat')){
    if(groups.get(z)[0]!==item.id)continue
    const id=record('bind',z,{value:[z,'n'+item.id],finite:item.id},[activation,ids[item.id]],['activation','representative'])
    records.push({id,kind:'bind',value:[z,'n'+item.id]})
   }else if(position.startsWith('site')||position.startsWith('half')){
    records.push({id:ids[item.id],kind:position.startsWith('site')?'site':'same',value:z})
   }
  }
  refresh(activation)
 }
 function act(key,v,at){
  const stale=key==='stale'
  if(stale){
   need(plain(v)&&Object.keys(v).length===1,'stale',at)
   key=Object.keys(v)[0];v=v[key]
  }
  let id
  if(key==='root'||key==='birth'){
   need(!stale&&!seedInput,'scope',at)
   const root=key==='root'
   if(!root)need(Array.isArray(v)&&v.length===2&&Array.isArray(v[1])&&v[1].length>0&&v[1].length<=6,'birth',at)
   const z=root?v:v[0],parents=root?[]:v[1]
   need(name(z)&&!nodes.has(z),'handle',at)
   need(parents.every(p=>Array.isArray(p)&&p.length===2&&name(p[0])&&nodes.has(p[1])),'parent',at)
   id=record(key,z,{held:held.includes(z)?1:0},parents.map(p=>nodes.get(p[1])),parents.map(p=>p[0]))
   nodes.set(z,id)
  }else{
   let parents=[activation],roles=['activation']
   if(key==='bind'){
    need(Array.isArray(v)&&v.length===2&&seat(v[0])&&nodes.has(v[1]),'binding',at)
    parents.push(nodes.get(v[1]));roles.push('representative')
   }else if(key==='release'){
    need(nodes.has(v)&&held.includes(v)&&events[nodes.get(v)].kind==='birth','held',at)
    parents.push(nodes.get(v));roles.push('disclosed birth')
   }else if(key==='site'||key==='same')need(edge(v),'contact',at)
   else if(key==='duty'||key==='reply'){
    need(seat(v)&&(key==='duty'?receives(v):S(own,v)),'delivery',at)
    need(messages.filter(m=>m.kind===key).length<(key==='duty'?4:8),'delivery-limit',at)
   }else need(0,'action',at)
   const later=key==='bind'&&binding==='first'&&records.some(e=>e.kind==='bind'&&e.value[0]===v[0])
   const detail={value:v,origin:stale?0:1,verdict:stale?'NO':later?'NOT-SAME':'IF_THEN',BECAUSE:stale?'outside activation':later?'first representative retained':'delivered'}
   id=record(key,Array.isArray(v)?v[0]:v,detail,parents,roles)
   if(!stale&&!later){
    records.push({id,kind:key,value:v})
    if(key==='duty'||key==='reply')messages.push({kind:key,id,seat:v})
   }
  }
  refresh(id)
 }
 function state(){
  const genealogy=events[occurrence]?.detail
  const occurrenceVerdict=genealogy?.reverse??'MAYBE'
  const positive=get('site',reverse)?.id??null
  const spatial=block!=null?'NOT-SAME':anchor!=null?'NO':positive!=null?'IF_THEN':'MAYBE'
  const offers=block!=null?[]:[...new Set(supports.map(id=>events[id].position))]
  const BECAUSE=block!=null?'Conflicting evidence suspends spatial use.':anchor!=null?'A proper parent path, stable binding and same-half forward contact exclude the reverse.':positive!=null?'The reverse contact was delivered.':'No spatial exclusion witness or direct reverse contact.'
  return {founding,source,target,occurrence:occurrenceVerdict,spatial,BECAUSE,occurrenceProof:occurrence,path:genealogy?.steps??[],
   positive,anchor,conflicts,block,offers,supports,history,closure:'MAYBE'}
 }
 return {initial,act,state}
}
if(typeof module!=='undefined')module.exports=refusal
