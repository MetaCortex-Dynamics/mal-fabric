'use strict'
// Every directed contact is provisioned once. An occurrence is fresh even
// when issued on an entrance already used by an earlier occurrence.
function phase(layout,contacts,rest,ground){
 const {S,link,births}=contacts
 const match=(x,y)=>S(x,y)&&S(y,x)
 const ports=layout.site.map((row,p)=>row.map(x=>Object.freeze({from:p,to:x})))
 const inlet=(p,x)=>ports[p].find(t=>t.to===x)
 function anchored(x,witness=ground){
  const out=[]
  for(const p of layout.same[rest])for(const b of births(rest,p,x)){
   const trio=[p,x,b.seat]
   if(trio.some(u=>match(rest,u))&&trio.some(u=>match(witness,u)))out.push(b)
  }
  return out
 }
 function supported(e,mode){
  if(mode==='inlet')return births(rest,e.port.from,e.port.to)
  if(mode==='two')return anchored(e.seat)
  if(mode==='one')return anchored(e.seat,rest)
  if(mode==='pooled')return ports.flatMap(row=>row.filter(t=>t.to===e.seat).flatMap(t=>births(rest,t.from,e.seat)))
  throw Error('mode')
 }
 function start(initial,mode){
  const admit=(p,x)=>Object.freeze(mode==='inlet'?{port:inlet(p,x)}:{seat:x})
  const pos=o=>mode==='inlet'?o.port.to:o.seat
  const arms=initial.map((x,j)=>({now:admit(ground,x),end:j%2,ready:null}))
  for(const [j,a] of arms.entries()){
   a.link=arms[j^1];a.peer=arms[(j+arms.length+(a.end?1:-1))%arms.length]
   a.site=a.peer.now
  }
  function read(a){
   if(!a.site||!S(pos(a.now),pos(a.site))||!link(a.end,pos(a.now),pos(a.link.now)))return []
   return supported(a.now,mode)
  }
  const choices=()=>arms.flatMap((a,j)=>read(a).map(b=>({j,x:b.seat,via:b.via,own:a.now,site:a.site,far:a.link.now})))
  function take(j){
   const a=arms[j],p=a.peer,r=read(a)
   if(r.length!==1)throw Error('no unique offer')
   const own=a.now,site=a.site,far=a.link.now,{seat:x,via}=r[0]
   const child=admit(pos(own),x)
   a.now=child;a.ready=child;a.site=null
   const complete=!!p.ready
   if(complete){a.site=p.ready;p.site=child;a.ready=p.ready=null}
   return {child,own,site,far,via,x,close:Number(complete)}
  }
  return {choices,take,heads:()=>arms.map(a=>a.now),active:()=>[...new Set(arms.flatMap(a=>[a.now,a.ready,a.site]).filter(Boolean))]}
 }
 return {ports,inlet,supported,anchored,start}
}
if(typeof module!=='undefined')module.exports=phase
