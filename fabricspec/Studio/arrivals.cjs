'use strict'
async function arrivals(program,{record,events,need,plain,base}){
 const browser=typeof module==='undefined'
 const deps=browser?arrivalModules:{
  phase:require('./phase.cjs'),localWindow:require('./window.cjs'),motion:require('./motion.cjs'),
  ...require('./circuit.cjs')}
 const {phase,localWindow,motion,circuit,seats}=deps
 const symbols='ABCDEF'
 need(plain(program)&&Object.keys(program).length===1,'shape','program')
 if(Object.hasOwn(program,'ring')){
  need(typeof program.ring==='string'&&/^[01]{3,7}$/.test(program.ring),'ring','program')
  const holdings=[...program.ring].map((x,i)=>({position:Number(x),event:record('marker','link '+i,{side:Number(x)})}))
  const n=holdings.length
  const ready=i=>holdings[(i+n-1)%n].position===1&&holdings[i].position===0
  function act(key,v,at){
   const single=key==='single'
   need(key==='meet'||single&&Array.isArray(v)&&v.length===2&&['left','right'].includes(v[1]),'meeting',at)
   const i=single?v[0]:v
   need(Number.isInteger(i)&&i>=0&&i<n&&ready(i),'not-ready',at)
   const left=holdings[(i+n-1)%n],right=holdings[i]
   const event=record(single?'single':'meet','site '+i,{mode:single?v[1]:'both'},[left.event,right.event],['left','right'])
   if(!single||v[1]==='left'){left.position=0;left.event=event}
   if(!single||v[1]==='right'){right.position=1;right.event=event}
  }
  return {initial:program,act,state:()=>({mode:'ring',ring:holdings.map(x=>x.position).join(''),holdings,
   ready:holdings.flatMap((_,i)=>ready(i)?[i]:[])})}
 }
 if(Object.hasOwn(program,'local')){
  const list=program.local
  need(Array.isArray(list)&&list.length===4&&Array.from(list).every(x=>Number.isInteger(x)&&x>=0),'local','program')
  const [n,seed,lift,order]=list
  need(n>=3&&n<=7&&seed<2**n&&lift<2**n&&order<4,'local','program')
  const arms=motion.fabric(n,seed,lift),roots=arms.length
  const heads=arms.map((a,i)=>record('root','arm '+i,{seat:symbols[a.s]})),observations=arms.map(()=>[null,null])
  const js=arms.map((_,i)=>order%2?roots-1-i:i)
  const ops=order%2?[1,0,2]:[0,1,2]
  const choices=order<2?js.flatMap(j=>ops.map(k=>[j,k])):ops.flatMap(k=>js.map(j=>[j,k]))
  let count=0
  const allowed=([j,k])=>k===2?observations[j].every(x=>x!==null):observations[j][k]===null&&motion.holds(arms[j],k?'link':'site')
  function act(key,n,at){
   need(key==='step'&&Number.isInteger(n)&&n>=1&&count+n<=384,'local-limit',at)
   for(let i=0;i<n;i++){
    const next=choices.find(allowed)
    if(!next)break
    const [j,k]=next
    const own=heads[j],where='arm '+j
    if(k===2){
     motion.step(arms[j])
     heads[j]=record('advance',where,{offset:count,seat:symbols[arms[j].s]},[own,...observations[j]],['own','site','link'])
     observations[j]=[null,null]
    }else{
     const p=k?j^1:(j+roots+(j%2?1:-1))%roots
     observations[j][k]=record(k?'link':'site',where,{offset:count,seat:symbols[arms[j].s],other:symbols[arms[p].s]},[own,heads[p]],['own',k?'opposite':'peer'])
    }
    count++
   }
  }
  return {initial:program,act,state:()=>({mode:'local',count,heads,observations,ready:choices.filter(allowed)})}
 }
 need(Object.hasOwn(program,'checkpoint'),'source','program')
 const run=await base({v:2,op:'jointResume',checkpoint:program.checkpoint})
 need(run.verdict==='IF_THEN',run.issue,run.at)
 const {config,checkpoint,events:history}=run
 const retirement=await base({v:2,op:'jointRetirement',checkpoint})
 const layout=seats(),contacts=circuit(layout),ports=phase(layout,contacts,0,2)
 const count=config.pairs.length*2
 for(const item of history){
  const {id,arm,seat,parents,via,latestSite,repeatOf}=item
  record(via,arm,{seat,latestSite,repeatOf,offset:id},parents,parents.length?['own','site','link']:[])
 }
 let focus=history.length>count?history.at(-1).id:null
 function act(key,id,at){
  need(key==='birth'&&Number.isInteger(id)&&id>=count&&id<history.length,'birth',at)
  focus=id
 }
 function state(){
  const summary={mode:'joint',focus,receipt:checkpoint.receipt,retirement:retirement.verdict,held:run.offers.filter(o=>o.held).map(o=>o.id)}
  if(retirement.verdict!=='IF_THEN')return {...summary,attribution:'MAYBE',reason:retirement.reason??'retirement mismatch'}
  const arms=history.slice(0,count).map(e=>e.arm),initial=config.pairs.join('').split('').map(x=>symbols.indexOf(x))
  const window=localWindow(contacts).start(initial),inlets=ports.start(initial,'inlet')
  const ids=new WeakMap()
  window.slots().forEach(([now],i)=>ids.set(now,i))
  inlets.heads().forEach((o,i)=>ids.set(o,i))
  function signature(t){return [arms[t.j],symbols[t.x],ids.get(t.own),ids.get(t.site),ids.get(t.far),t.via]}
  const win=depth=>window.options(depth).map(({j,binding:b})=>signature({j,...b,x:b.seat,far:b.link}))
  const same=(left,right)=>JSON.stringify(left.map(x=>JSON.stringify(x)).sort())===JSON.stringify(right.map(x=>JSON.stringify(x)).sort())
  const losses=[]
  for(const e of history.slice(count)){
   const actual=[e.arm,e.seat,...e.parents,e.via],j=arms.indexOf(e.arm)
   const selected=list=>list.some(x=>same([x],[actual]))
   const projected=win(2)
   if(!selected(projected)||!same(projected,inlets.choices().map(signature)))return {...summary,attribution:'NOT-SAME',at:e.id}
   if(!selected(win(1)))losses.push(e.id)
   ids.set(window.take(j).child,e.id)
   ids.set(inlets.take(j).child,e.id)
  }
  const offered=run.offers.map(e=>[e.arm,e.seat,...e.parents,e.via])
  const agreement=same(win(2),offered)&&same(inlets.choices().map(signature),offered)
  let entrance=null
  if(focus!==null){
   const e=history[focus],own=history[e.parents[0]],prior=history[own.parents[0]]
   const from=prior?.seat??'C',x=symbols.indexOf(own.seat),p=symbols.indexOf(from)
   const alternatives=mode=>ports.supported({port:ports.inlet(p,x),seat:x},mode).map(b=>symbols[b.seat])
   const routes=ports.ports.flat().filter(t=>t.to===x).map(port=>({
    from:symbols[port.from],targets:ports.supported({port},'inlet').map(b=>symbols[b.seat])}))
   entrance={from,to:own.seat,prior:prior?.id??null,parents:e.parents,actual:e.seat,inlet:alternatives('inlet'),pooled:alternatives('pooled'),one:alternatives('one'),two:alternatives('two'),routes}
  }
  return {...summary,attribution:agreement?'IF_THEN':'NOT-SAME',entrance,losses,slots:window.slots().map(pair=>pair.map(x=>ids.get(x)??null)),
   active:retirement.active,bound:retirement.bound,released:retirement.steps.find(x=>x.birth===focus)?.released??[]}
 }
 return {initial:{checkpoint},act,state}
}
if(typeof module!=='undefined')module.exports=arrivals
