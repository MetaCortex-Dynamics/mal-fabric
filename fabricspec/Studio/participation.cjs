'use strict'
// No reverse references, destination field, global store, or equality
// operation on participants. Object allocation and sharing are assumptions.
function occurrence(kind){
 return {kind,uses:[],signals:[]}
}
function receive(left,right,kind){
 const child=occurrence(kind)
 left.uses.push({side:0,child})
 right.uses.push({side:1,child})
 return child
}
function complete(o,value){o.signals.push(value)}
function read(o){
 const out=[]
 for(const {child,side} of o.uses)for(const pulse of child.signals)
  out.push({role:child.kind,side,pulse})
 return out
}
function answer(o){
 const buckets=[[],[],[]]
 for(const contact of read(o))buckets[contact.role].push(contact)
 const bindings=[]
 for(const l of buckets[0])for(const m of buckets[1]){
  const lm=[l,m]
  for(const r of buckets[2])bindings.push([...lm,r])
 }
 return bindings
}
module.exports={occurrence,receive,complete,read,answer}
