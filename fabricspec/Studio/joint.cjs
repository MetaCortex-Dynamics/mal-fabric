'use strict'
function createJoint(base){
 const format='fabric-joint/1',names='ABCDEF',max=256,queueMax=4096
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k)
 const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
 const need=(v,code,at)=>{if(!v)throw Object.assign(Error(code),{code,at})}
 function shape(x,req,opt,at){
  need(plain(x)&&req.every(k=>own(x,k))&&Object.keys(x).every(k=>req.includes(k)||opt.includes(k)),'shape',at)
 }
 function config(c){
  shape(c,['pairs','policy','ground'],[],'config')
  need(Array.isArray(c.pairs)&&c.pairs.length>=3&&c.pairs.length<=6&&Array.from(c.pairs).every(s=>typeof s==='string'&&/^[AD]{2}$/.test(s)),'pairs','config.pairs')
  need(['first','last','low','high'].includes(c.policy),'policy','config.policy')
  need(['A','B','C'].includes(c.ground),'ground','config.ground')
  return {pairs:[...c.pairs],policy:c.policy,ground:c.ground}
 }
 const canon=x=>Array.isArray(x)?x.map(canon):plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x
 async function digest(body){
  const bytes=new TextEncoder().encode(JSON.stringify(body))
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
 }
 // Use the same contact lists as the circuit module.
'use strict'
// Read only the positive site and link contacts in the supplied layout.
// New objects for each binding. No seat arithmetic or historical cutoff.
function circuit(layout){
 const {site,same,cross}=layout
 const S=(x,y)=>site[x].includes(y)
 const coincides=(x,y)=>S(x,y)&&S(y,x)
 function births(r,p,x){
  const out=[]
  if(S(p,x))for(const y of site[x])if(S(y,p)){
   if(coincides(r,y)&&cross[x].includes(y))out.push({seat:y,via:'return'})
   if(coincides(r,x)&&same[x].includes(y))out.push({seat:y,via:'resting'})
   if(coincides(r,p)&&same[x].includes(y))out.push({seat:y,via:'following'})
  }
  return out
 }
 return {births,S,link:(side,x,y)=>(side?cross:same)[x].includes(y)}
}
function seats(){
 return {site:[[0,1,3,4],[1,2,4,5],[2,0,5,3],[0,1,3,4],[1,2,4,5],[2,0,5,3]],
 same:[[0,1,2],[0,1,2],[0,1,2],[3,4,5],[3,4,5],[3,4,5]],
 cross:[[3,4,5],[3,4,5],[3,4,5],[0,1,2],[0,1,2],[0,1,2]]}
}

 const {births,S,link}=circuit(seats())
 const arm=j=>String(2+Math.floor(j/2))+(j%2?'R':'L')
 // Contact joins below take object references. The ledger and latest-site
 // observation never govern eligibility. Labels serve explicit host actions.
 function carrier(c,observe=1){
  const waiting=[],events=[],latest=[],actions=[],used=new Map(),roots=[]
  let offerId=0,issued=0,work=0
  function add(j,x,prior,t,repeatOf=null){
   const o={j,x,prior,sites:[],links:[],id:issued++}
   if(observe){
    events.push({id:o.id,arm:arm(j),seat:names[x],parents:t?parents(t):[],
     latestSite:t?latest[t.site.peer.j]:null,via:t?t.a.via:'root',repeatOf,offer:t?t.id:null})
    latest[j]=o.id
   }
   return o
  }
  function parents(t){return [t.o.id,t.site.peer.id,t.far.id]}
  function offer(o,site,far){
   need(++work<=150000,'join-limit','actions')
   if(!S(o.x,site.peer.x)||!link(o.j%2,o.x,far.x))return
   for(const a of births(0,o.prior?o.prior.x:names.indexOf(c.ground),o.x)){
    need(waiting.length<queueMax,'offer-limit','actions')
    waiting.push({id:offerId++,o,site,far,a,held:0})
   }
  }
  function meet(x,y){
   const pair=[[],[]]
   for(const [u,v] of [[x,y],[y,x]]){
    const s={peer:v,pair}
    u.sites.push(s)
    for(const f of u.links)offer(u,s,f)
   }
  }
  function connect(x,y){
   x.links.push(y);y.links.push(x)
   for(const s of x.sites)offer(x,s,y)
   for(const s of y.sites)offer(y,s,x)
  }
  function derive(t,repeatOf=null){
   need(remaining()>0,'birth-limit','actions')
   const {o,site,far,a}=t,child=add(o.j,a.seat,o,t,repeatOf)
   used.set(child.id,t)
   connect(child,far)
   const k=o.j%2
   site.pair[k].push(child)
   for(const peer of site.pair[1-k])meet(child,peer)
  }
  for(const ch of c.pairs.join(''))roots.push(add(roots.length,names.indexOf(ch),null))
  for(let j=0;j<roots.length;j+=2){
   meet(roots[j],roots[(j+roots.length-1)%roots.length])
   connect(roots[j],roots[j+1])
  }
  function next(){
   let pick
   for(const t of waiting)if(!t.held){
    if(!pick||c.policy==='last'||(c.policy==='low'&&t.o.j<pick.o.j)||(c.policy==='high'&&t.o.j>pick.o.j))pick=t
    if(c.policy==='first')break
   }
   return pick
  }
  function fire(t){waiting.splice(waiting.indexOf(t),1);derive(t)}
  function remaining(){return max+roots.length-issued}
  function record(action){need(actions.length<1024,'action-limit','actions');actions.push(action)}
  function apply(list){
   need(Array.isArray(list)&&list.length<=1024,'action-limit','actions')
   for(const act of list){
    need(plain(act)&&Object.keys(act).length===1,'action','actions')
    const [kind]=Object.keys(act),val=act[kind]
    need(Number.isSafeInteger(val)&&val>=0,'argument',kind)
    if(kind==='step'){
     need(val>0&&val<=max,'step-size','step')
     for(let i=0;i<val&&remaining();i++){
      const t=next()
      if(!t)break
      record({step:1});fire(t)
     }
    }else if(kind==='repeat'){
     need(used.has(val),'birth-required','repeat')
     record({repeat:val});derive(used.get(val),val)
    }else{
     need(['hold','release','fire'].includes(kind),'action','actions')
     const t=waiting.find(v=>v.id===val)
     need(t,'offer-required',kind)
     need(t.held===Number(kind==='release'),'hold-state',kind)
     record({[kind]:val})
     if(kind==='fire')fire(t)
     else t.held=Number(kind==='hold')
    }
   }
  }
  function state(){return !remaining()?'limit':next()?'ready':waiting.length?'held':'stalled'}
  function offers(){return waiting.map(t=>({id:t.id,arm:arm(t.o.j),seat:names[t.a.seat],parents:parents(t),via:t.a.via,held:t.held}))}
  async function snapshot(){
   const body={format,config:c,actions:[...actions],events:[...events],offers:offers()}
   return {...body,receipt:await digest(body)}
  }
  return {apply,state,remaining,snapshot,offers,events}
 }
 function trace(c,id){
  need(Number.isSafeInteger(id)&&id>=0&&id<c.events.length,'occurrence','id')
  const selected=new Set([id]),role=['own','site','link'],receivers=new Map()
  for(let i=id;i>=0;i--)if(selected.has(i)){
   c.events[i].parents.forEach((p,k)=>{
    selected.add(p)
    if(!receivers.has(p))receivers.set(p,[])
    receivers.get(p).push({event:i,role:role[k]})
   })
  }
  const events=c.events.filter(e=>selected.has(e.id))
  const witnesses=events.map(e=>({
   WHAT:e.id,
   HOW:e.parents.length?{via:e.via,prior:c.events[e.parents[0]].parents[0]??{ground:c.config.ground},reference:'A',repeatOf:e.repeatOf}:{root:e.seat},
   WHENCE:{WHERE:e.arm,WHICH:{seat:e.seat,ordered:e.parents.map((event,k)=>({role:role[k],event,seat:c.events[event].seat,arm:c.events[event].arm}))},
    WHEN:{offset:e.id},BECAUSE:{why_F:receivers.get(e.id)??{delivered:id},'FOR-WHAT':{requested:id,purpose:'Identify the actual receiving parents of this occurrence'}}}
  }))
  return {receipt:c.receipt,id,events,witnesses}
 }
 const operations={joint:[],jointResume:['checkpoint'],jointTrace:['checkpoint','id'],jointVerify:['checkpoint']}
 async function dispatch(q){
  if(!plain(q)||typeof q.op!=='string'||!own(operations,q.op)){
   const r=await base(q)
   if(q?.op==='describe'&&r.verdict==='IF_THEN'){
    Object.assign(r.operations,structuredClone(operations))
    Object.assign(r.optional,{joint:['config','checkpoint','actions'],jointResume:['actions'],jointVerify:['proof']})
    Object.assign(r.limits,{jointBirths:max,jointActions:1024,jointOffers:queueMax,jointJoins:150000})
    r.joint={format,requiresOneOf:['config','checkpoint'],example:{v:2,op:'joint',config:{pairs:['AD','DD','AA'],policy:'first',ground:'C'},actions:[{step:33}]},actions:['step','hold','release','fire','repeat']}
   }
   return r
  }
  const header={v:2,standing:'PROPOSE',op:q.op}
  try{
   need(q.v===2,'version','v')
   const open=own(q,'checkpoint'),run=q.op==='joint'||q.op==='jointResume'
   if(q.op==='jointResume')need(open,'missing','checkpoint')
   shape(q,['op','v',run&&!open?'config':'checkpoint',...(q.op==='jointTrace'?['id']:[])],run?['actions']:q.op==='jointVerify'?['proof']:[],'request')
   const old=q.checkpoint
   if(open){
    shape(old,['format','config','actions','events','offers','receipt'],[],'checkpoint')
    need(old.format===format,'format','checkpoint')
   }
   const c=config(open?old.config:q.config),f=carrier(c)
   const ok={...header,verdict:'IF_THEN'}
   let saved
   if(open){
    f.apply(old.actions);saved=await f.snapshot()
    need(JSON.stringify(canon(saved))===JSON.stringify(canon(old)),'checkpoint-mismatch','checkpoint')
   }
   if(q.op==='jointTrace')return {...ok,...trace(saved,q.id)}
   if(q.op==='jointVerify'){
    if(own(q,'proof')){
     const proof={v:2,standing:'PROPOSE',op:'jointTrace',verdict:'IF_THEN',...trace(saved,q.proof?.id)}
     need(JSON.stringify(canon(proof))===JSON.stringify(canon(q.proof)),'proof-mismatch','proof')
    }
    return {...ok,receipt:saved.receipt,traceId:q.proof?.id??null}
   }
   if(own(q,'actions'))f.apply(q.actions)
   const checkpoint=await f.snapshot()
   return {...ok,checkpoint,events:checkpoint.events,offers:checkpoint.offers,config:c,state:f.state(),remaining:f.remaining()}
  }catch(e){
   if(e.at)return {...header,verdict:'NO',issue:e.code,at:e.at}
   if(e instanceof RangeError)return {...header,verdict:'NO',issue:'depth',at:'request'}
   throw e
  }
 }
 return dispatch
}
if(typeof module!=='undefined')module.exports=createJoint
