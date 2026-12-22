'use strict'
// An occurrence has a seat and an opaque reference (the object itself).
// Neither the history nor event numbers are inputs to this function.
function localWindow(layout){
 const {S,link,births}=layout
 function matches(arm,peer,far,side,ground=2,depth=2){
  const x=arm.now.seat
  if(!link(side,x,far.now.seat))return []
  const out=[]
  for(const q of depth===2?[peer.now,peer.before]:[peer.now]){
   if(!q||!S(x,q.seat)||!S(q.seat,x))continue
   for(const b of births(0,arm.before?.seat??ground,x)){
    out.push({via:b.via,seat:b.seat,own:arm.now,site:q,link:far.now,previous:arm.before})
   }
  }
  return out
 }
 function start(initial,ground=2){
  const cells=initial.map(seat=>({now:Object.freeze({seat}),before:null}))
  const arms=cells.map((cell,j)=>({cell,peer:cells[(j+cells.length+(j%2?1:-1))%cells.length],far:cells[j^1],side:j%2}))
  const read=(j,depth)=>{const u=arms[j];return matches(u.cell,u.peer,u.far,u.side,ground,depth)}
  const options=(depth=2)=>arms.flatMap((_,j)=>read(j,depth).map(binding=>({j,binding})))
  function take(j){
   const choices=read(j,2)
   if(choices.length!==1)throw Error('one grounded binding required')
   const binding=choices[0],cell=cells[j],child=Object.freeze({seat:binding.seat})
   cell.before=cell.now;cell.now=child
   return {j,binding,child}
  }
  return {options,take,slots:()=>cells.map(c=>[c.now,c.before])}
 }
 return {start,matches}
}
if(typeof module!=='undefined')module.exports=localWindow
