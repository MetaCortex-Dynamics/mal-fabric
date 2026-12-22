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
if(typeof module!=='undefined')module.exports={seats,circuit}
