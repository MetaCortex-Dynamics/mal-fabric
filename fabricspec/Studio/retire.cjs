'use strict'
// Only finite seat contacts cross into the child. No archive or ordinal.
function retirement(layout){
 const {S,link}=layout
 const together=(x,y)=>S(x,y)&&S(y,x)
 const seats=[0,1,2,3,4,5]
 function arrive(p,x){
  const receives=Object.freeze(seats.filter(y=>S(y,p)))
  return Object.freeze({x,receives,connected:S(p,x),atRest:together(0,p)})
 }
 function next(o){
  const out=[],x=o.x
  if(o.connected)for(const y of o.receives)if(S(x,y)){
   if(together(0,y)&&link(1,x,y))out.push([y,'return'])
   if(together(0,x)&&link(0,x,y))out.push([y,'resting'])
   if(o.atRest&&link(0,x,y))out.push([y,'following'])
  }
  return out
 }
 function start(initial,intervention='none'){
  const arms=initial.map((x,j)=>({head:arrive(2,x),other:null,child:null,side:j%2}))
  for(const [j,u] of arms.entries()){
   u.far=arms[j^1];u.peer=arms[(j+arms.length+(j%2?1:-1))%arms.length]
   u.other=u.peer.head
  }
  function read(u){
   return u.other&&S(u.head.x,u.other.x)&&link(u.side,u.head.x,u.far.head.x)?next(u.head):[]
  }
  function choices(){
   return arms.flatMap((u,j)=>read(u).map(([x,via])=>({j,x,via,own:u.head,site:u.other,far:u.far.head})))
  }
  function take(j){
   const u=arms[j],offers=read(u)
   if(offers.length!==1)throw Error('unique service required')
   const [x,via]=offers[0],v=u.peer,own=u.head,site=u.other,far=u.far.head
   // Supply the child's phase contacts before exchanging the active head.
   const child=arrive(intervention==='forget'?2:own.x,x)
   u.head=child;u.other=null;u.child=child
   if(intervention==='early')v.other=null
   const joined=u.child&&v.child
   if(joined){
    u.other=v.child;v.other=u.child
    u.child=v.child=null
   }
   return {j,x,via,own,site,far,child,joined:joined?1:0}
  }
  function active(){return [...new Set(arms.flatMap(u=>[u.head,u.other,u.child]).filter(Boolean))]}
  return {choices,take,active}
 }
 return {start,arrive,next}
}
module.exports=retirement
