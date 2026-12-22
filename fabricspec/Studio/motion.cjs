'use strict'
// Every row lists the positively incident seats. No history, empty
// reading, ownership bit, reservation or shared event in this primitive.
const near=[[0,1,3,4],[1,2,4,5],[2,0,5,3]]
const turns=[[0,1,2],[3,4,5]]
const local=(x,y)=>near[x%3].includes(y)
const along=(x,z,side)=>turns[(x<3?0:1)^side].includes(z)
const next=x=>(x+1)%6
function fabric(n,seed,lift){
 const arms=[]
 for(let j=0;j<n;j++){
  const h=lift>>j&1
  arms.push({s:3*h,side:0},{s:3*(h^(seed>>j&1)),side:1})
 }
 for(let i=0;i<arms.length;i++){
  arms[i].far=arms[i^1];arms[i].mate=arms[(i+(i%2?1:-1)+2*n)%(2*n)]
 }
 return arms
}
function holds(a,what){
 return what==='site'?local(a.s,a.mate.s):along(a.s,a.far.s,a.side)
}
function step(a){a.s=next(a.s)}
module.exports={fabric,holds,step,local,along,next}
