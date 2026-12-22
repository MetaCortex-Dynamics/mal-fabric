'use strict'
// Lay out each rule with three local marks, followed by three
// banks of links for its left, right and output fields.
function layout(width,count){
 const rows=[]
 const base=width+3*count
 for(let i=0;i<count;i++){
  const left=width+3*i,right=left+1,ready=right+1,link=base+3*i*width
  for(let k=0;k<width;k++)rows.push([link+k,k,left])
  for(let k=0;k<width;k++)rows.push([link+width+k,k,right])
  rows.push([left,right,ready])
  for(let k=0;k<width;k++)rows.push([ready,link+2*width+k,k])
 }
 return {rows,size:base+3*width*count}
}
const inner=layout(3,2)
const outer=layout(inner.size,inner.rows.length)
const offset=inner.size+3*inner.rows.length
const code=inner.rows.flat().map((n,i)=>offset+i*inner.size+n)
module.exports={low:inner.rows,high:outer.rows,code}