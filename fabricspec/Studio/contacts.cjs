'use strict'
function contacts(program,{record,events,plain,need}){
 const surface=typeof module==='undefined'?createSurface:require('./surface.cjs')
 need(plain(program)&&Object.keys(program).length===1&&Array.isArray(program.sources)&&program.sources.length>=1&&program.sources.length<=4,'sources','program')
 const name=x=>surface.validation().name(x,'position')
 const initial={sources:Array.from(program.sources,name)},nodes=[],work=[],uses=[],support=[]
 let meeting=null,sharing=null
 function node(position,parents){
  const id=nodes.length,event=record(parents.length?'receive':'outlet',position,{id},parents.map(p=>nodes[p].event),parents.length?['left','right']:[])
  nodes.push({id,event,position,parents,held:0});uses.push([]);support.push(event)
  parents.forEach((n,i)=>uses[n].push({child:id,role:i?'right':'left'}))
 }
 for(const x of initial.sources)node(x,[])
 const valid=x=>Number.isInteger(x)&&x>=0&&x<nodes.length
 function cuts(target){
  const candidates=nodes.filter(n=>n.parents.length&&n.id<target).map(n=>n.id),minimal=[]
  for(let mask=1;mask<(1<<candidates.length);mask++){
   const set=candidates.filter((n,k)=>mask&(1<<k))
   if(minimal.some(c=>c.every(n=>set.includes(n))))continue
   const live=new Set([target])
   for(const n of live)for(const p of nodes[n].parents)if(!set.includes(p))live.add(p)
   if(!initial.sources.some((_,i)=>live.has(i)))minimal.push(set)
  }
  return minimal
 }
 function scan(){
  // Independent pulse workspaces. Only a local child use and local support
  // can produce a response. The observer's cut inventory is never consulted.
  for(const q of work){
   for(const n of nodes.slice().reverse()){
    if(n.held||q.signals[n.id]!=null)continue
    const use=uses[n.id].find(u=>q.signals[u.child]!=null)
    if(!use)continue
    q.signals[n.id]=record('respond',n.position,{id:n.id,side:use.role},[q.signals[use.child],support[n.id]],['child','support'])
   }
   q.outlets=nodes.filter(n=>!n.parents.length&&q.signals[n.id]!=null).map(n=>n.id)
  }
 }
 function meet(pairs,at){
  need(Array.isArray(pairs)&&pairs.length>0&&pairs.length<=12,'meet',at)
  const words=new Map()
  for(const pair of pairs){
   need(Array.isArray(pair)&&pair.length===2,'pair',at)
   for(const path of pair){
    need(typeof path==='string'&&/^[LR]{1,5}$/.test(path),'path',at)
    for(let i=0;i<=path.length;i++)words.set(path.slice(0,i),path.slice(0,i))
   }
  }
  function find(x){while(words.get(x)!==x)x=words.get(x);return x}
  function union(x,y){x=find(x);y=find(y);if(x===y)return 0;words.set(y,x);return 1}
  for(const pair of pairs)union(...pair)
  let changed,edges
  do{
   changed=0;edges=new Map()
   for(const path of words.keys())if(path){
    const from=find(path.slice(0,-1)),side=path.at(-1)
    if(!edges.has(from))edges.set(from,new Map())
    const table=edges.get(from)
    if(table.has(side))changed+=union(table.get(side),path)
    else table.set(side,find(path))
   }
  }while(changed)
  const seen=new Set(),order=[]
  function visit(x,prior){
   if(prior.includes(x))return [...prior.slice(prior.indexOf(x)),x]
   if(seen.has(x))return
   for(const y of edges.get(x)?.values()??[]){
    const cycle=visit(y,[...prior,x]);if(cycle)return cycle
   }
   seen.add(x);order.push(x)
  }
  const cycle=visit('',[])??null
  const classes=[...words.keys()].map(path=>[path,find(path)])
  return {pairs,classes,cycle,order:cycle?[]:order,verdict:cycle?'NO':'IF_THEN'}
 }
 function renewal(v,at){
  need(Array.isArray(v)&&v.length===3,'renewal',at)
  const [count,requires,seeds]=v
  need(Number.isInteger(count)&&count>=2&&count<=5&&[1,2].includes(seeds)&&Array.isArray(requires)&&requires.length>0&&new Set(requires).size===requires.length&&Array.from(requires).every(n=>Number.isInteger(n)&&n>=0&&n<count),'renewal',at)
  const options=Array.from({length:count},()=>new Map())
  let histories=0
  function walk(path,done){
   if(done.size===count){
    histories++
    for(const [duty,offer] of path)if(!options[duty].has(offer))options[duty].set(offer,path)
    return
   }
   const ready=requires.every(n=>done.has(n))
   for(let duty=0;duty<count;duty++)if(!done.has(duty)){
    done.add(duty)
    for(let i=0;i<seeds+Number(ready);i++)walk([...path,[duty,i]],done)
    done.delete(duty)
   }
  }
  walk([],new Set())
  return {count,requires,seeds,histories,forced:options.flatMap((m,k)=>m.size===1?[k]:[]),witnesses:options.map(m=>[...m.values()])}
 }
 function act(k,v,at){
  if(k==='pair'){
   need(Array.isArray(v)&&v.length===3&&valid(v[0])&&valid(v[1])&&nodes.length-initial.sources.length<10,'pair',at)
   node(name(v[2]),v.slice(0,2))
  }else if(k==='hold'||k==='release'){
   const n=nodes[v]
   need(valid(v)&&n.held===Number(k==='release'),'support',at)
   n.held=1-n.held
   support[v]=record(k,n.position,{id:v},[support[v]],['previous'])
  }else if(k==='issue'){
   need(valid(v)&&work.length<8,'target',at)
   const n=nodes[v],signals=Array(nodes.length).fill(null)
   signals[v]=record('issue',n.position,{id:v},[n.event],['actual'])
   const minimal=cuts(v)
   work.push({target:v,signals,outlets:n.parents.length?[]:[v],minimal,indispensable:minimal.filter(c=>c.length===1).flat()})
  }else if(k==='scan'){need(v===1,'scan',at);scan()}
  else if(k==='meet'){meeting=meet(v,at);record('observer','meeting',meeting)}
  else if(k==='renewal'){sharing=renewal(v,at);record('observer','renewal',{input:v,forced:sharing.forced,histories:sharing.histories})}
  else need(0,'action',at)
 }
 return {initial,act,state:()=>({nodes,work,meeting,sharing})}
}
if(typeof module!=='undefined')module.exports=contacts
