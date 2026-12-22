'use strict'
function continuation(program,{record,events,need}){
 const surface=typeof module==='undefined'?createSurface:require('./surface.cjs')
 const data=typeof module==='undefined'?interpreterData:require('./interpreter-data.cjs')
 const initial=surface.validation().program(program)
 const {rules,batches}=initial,seeds=batches[0]
 need(batches.length===1&&rules.length>=1&&rules.length<=8&&rules.every(r=>!r.includes(null)),'one-batch-eight-rows','program')
 const names=rules.map(r=>r[0])
 let blocked=[],steps=6,transfer=null
 function act(key,v,at){
  if(key==='steps'){need(Number.isInteger(v)&&v>=1&&v<=24,'steps',at);steps=v;return}
  if(key==='block'){need(Array.isArray(v)&&Array.from(v).every(x=>names.includes(x))&&new Set(v).size===v.length,'block',at);blocked=v;return}
  need(key==='transfer'&&Array.isArray(v)&&v.length===5&&names.includes(v[0])&&['request','direct','independent','silent'].includes(v[2])&&[0,1].includes(v[3])&&[0,1].includes(v[4]),'transfer',at)
  surface.validation().name(v[1],at);transfer=v
 }
 function support(rows,start){
  const s=new Set(start)
  for(const x of s)for(const [,l,r,h] of rows)if(s.has(l)&&s.has(r))s.add(h)
  return s
 }
 function descend(rows,s,both){
  let live=new Set(s)
  const layers=[[...live]]
  for(;;){
   const next=new Set()
   for(const [,l,r,h] of rows)if(s.has(l)&&s.has(r)&&(both?live.has(l)&&live.has(r):live.has(l)||live.has(r)))next.add(h)
   if(next.size===live.size)return {survivors:[...next],layers}
   layers.push([...next]);live=next
  }
 }
 function minimal(rows,start){
  const cuts=[]
  for(let mask=0;mask<1<<rows.length;mask++){
   const cut=rows.filter((row,i)=>mask&(1<<i)).map(r=>r[0])
   if(cuts.some(list=>list.every(n=>cut.includes(n))))continue
   const active=rows.filter(r=>!cut.includes(r[0]))
   if(!descend(active,support(active,start),0).survivors.length){
    if(!mask)return {verdict:'MAYBE',cuts:[],indispensable:[]}
    cuts.push(cut)
   }
  }
  return {verdict:'IF_THEN',cuts,indispensable:cuts.filter(c=>c.length===1).flat()}
 }
 function handoff(rows,roots){
  if(!transfer)return null
  const [job,available,mode,cut,swap]=transfer
  const row=rows.find(r=>r[0]===job)
  need(row&&row[1]!==row[2]&&roots.has(row[1])&&roots.has(available)&&!roots.has(row[2]),'requires-pending-job','transfer')
  const [,left,right,out]=row
  const receipt=cut?null:record('receive',left,{job},[roots.get(left)],['source'])
  const v=roots.get(available)
  const request=mode==='request'&&receipt!=null?record('request',right,{job},[receipt],['holder']):null
  const driver=mode==='request'?request:mode==='direct'?receipt:mode==='independent'?v:null
  const claims=[9,12,16,19,22,26],links=claims.slice()
  if(swap)links[2]=15
  const marks=new Map(),facts=[]
  if(driver!=null){
   for(const fact of links){
    const id=record('transfer','link '+fact,{fact,mode},[driver,v],['driver','available'])
    facts.push(id);marks.set(fact,id)
   }
   marks.set(0,record('seed','A',{job},[v],['availability']))
  }
  let size
  do{
   size=marks.size
   data.low.forEach(([a,b,h],slot)=>{
    if(marks.has(a)&&marks.has(b)&&!marks.has(h))marks.set(h,record('interpret','address '+h,{slot},[marks.get(a),marks.get(b)],['left','right']))
   })
  }while(marks.size>size)
  const intent=facts.length?(claims.every((x,i)=>x===links[i])?'IF_THEN':'NOT-SAME'):'MAYBE'
  const installation=record('compare','declared intent',{claims,intent},facts,facts.map((_,i)=>'field '+i))
  const local=new Set(facts.length?[0]:[])
  const decoded=links.map((n,i)=>n-(9+3*i))
  for(const site of local)for(const i of [0,3])if(local.has(decoded[i])&&local.has(decoded[i+1]))local.add(decoded[i+2])
  const faithful=!facts.length?'MAYBE':[0,1,2].every(n=>marks.has(n)===local.has(n))?'IF_THEN':'NOT-SAME'
  const checked=record('compare','installed closure',{faithful},[...marks.values()],[...marks.keys()].map(n=>'mark '+n))
  const supply=faithful==='IF_THEN'&&intent==='IF_THEN'&&marks.has(2)?record('supply',right,{mode},[marks.get(2),installation,checked],['result','intent','closure']):null
  const result=supply!=null&&receipt!=null?record('fulfill',out,{job},[receipt,supply],['left','right']):null
  return {job,available,mode,cut,swap,receipt,request,links:facts.length?links:[],intent,faithful,output:[0,1,2].filter(n=>marks.has(n)),supply,result,
   pending:receipt!=null&&result==null?right:null}
 }
 function state(){
  events.length=0
  const rows=rules.filter(r=>!blocked.includes(r[0])),s=support(rows,seeds)
  const roots=new Map()
  for(const x of seeds){const e=record('input',x,{});if(!roots.has(x))roots.set(x,e)}
  const growth=descend(rows,s,0),renewal=descend(rows,s,1)
  const launch=minimal(rows,seeds),retained=minimal(rows,s)
  let live=new Map(roots)
  const depth=new Map([...roots.values()].map(id=>[id,0]))
  let maxDepth=0
  for(let wave=1;wave<=steps;wave++){
   const previous=live;live=new Map(previous)
   for(const [rule,l,r,h] of rows)if(previous.has(l)&&previous.has(r)){
    const parents=[previous.get(l),previous.get(r)],height=1+Math.max(...parents.map(i=>depth.get(i)))
    const e=record('sample',h,{rule,wave,height},parents,['left','right'])
    depth.set(e,height);maxDepth=Math.max(maxDepth,height)
    if(!live.has(h)||height>depth.get(live.get(h)))live.set(h,e)
   }
  }
  const delivery=handoff(rows,roots)
  return {blocked,steps,growth,renewal,launch,retained,maxDepth,delivery}
 }
 return {initial,act,state}
}
if(typeof module!=='undefined')module.exports=continuation
