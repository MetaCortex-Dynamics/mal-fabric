'use strict'
function commitment(program,{record,events,need}){
 const surface=typeof module==='undefined'?createSurface:require('./surface.cjs')
 const initial=surface.validation().program(program),{rules,batches}=initial
 need(batches.length===1&&batches[0].length&&rules.length>0&&rules.length<=6&&rules.every(row=>!row.includes(null)),'domain','program')
 let capacity=rules.length,spend=0
 const contacts=[],groups=[],firings=[],support=new Set(batches[0])
 const actual=id=>contacts.find(c=>c.id===id)
 function add(id,position){contacts.push({id,position,live:1})}
 for(const name of batches[0])add(record('input',name,{}),name)
 for(const x of support)for(const [,l,r,h] of rules)if(support.has(l)&&support.has(r))support.add(h)
 function route([name,left,right,head]){
  const paths=new Map([[head,[]]])
  for(const [site,path] of paths)for(const [n,l,r,h] of rules)if(!paths.has(h)&&((l===site&&support.has(r))||(r===site&&support.has(l))))paths.set(h,[...path,n])
  return {descendants:[...paths.keys()],returnPath:paths.get(left)??paths.get(right)??null}
 }
 function act(k,v,at){
  if(k==='spend'){need(!firings.length&&!groups.length&&(v===0||v===1),'mode-before-use',at);spend=v;return}
  if(k==='capacity'){need(Number.isInteger(v)&&v>=1&&v<=6,'capacity',at);capacity=v;return}
  if(k==='fire'){
   need(Array.isArray(v)&&v.length===3,'firing',at)
   const [name,l,r]=v,row=rules.find(x=>x[0]===name),a=actual(l),b=actual(r)
   need(row&&a?.position===row[1]&&b?.position===row[2],'parents',at)
   need(a.live&&b.live,'spent',at)
   const id=record('fire',row[3],{rule:row,spend},[l,r],['left','right'])
   add(id,row[3])
   if(spend){a.live=0;b.live=0}
   firings.push({id,rule:name,parents:[l,r],...(spend?{descendants:null,returnPath:null,scope:'MAYBE'}:{...route(row),scope:'persistent'})})
   return
  }
  need(k==='returns'&&Array.isArray(v)&&v.length===3,'returns',at)
  const slots=new Map()
  const receipts=[]
  for(const [i,pair] of v.entries()){
   need(Array.isArray(pair)&&pair.length===2&&pair[0]!==pair[1]&&Array.from(pair).every(id=>actual(id)?.live),'pair',at)
   const role='LMR'[i],receipt=record('receive',role,{group:groups.length},pair,['left','right'])
   receipts.push(receipt)
   pair.forEach((id,j)=>{
    const endpoint=actual(id)
    const response=record('return',role,{side:j?'right':'left'},[receipt,id],['receipt','participant'])
    if(!slots.has(endpoint))slots.set(endpoint,{})
    slots.get(endpoint)[role]=response
   })
  }
  const answers=[]
  for(const [contact,returns] of slots){
   if(returns.L==null||returns.M==null||returns.R==null)continue
   const both=record('join','LM',{},[returns.L,returns.M],['L','M'])
   const all=record('join','LMR',{},[both,returns.R],['LM','R'])
   const result=record('answer',contact.position,{group:groups.length},[contact.id,all],['resident','joint'])
   answers.push({resident:contact.id,event:result})
  }
  groups.push({receipts,answers})
 }
 function state(){
  const linear=batches[0].length===1&&rules.every(([,a,b])=>a===b)
  let count=0,example=null
  const first=new Set()
  function search(position,path){
   if(path.length===capacity){
    if(new Set(path).size===rules.length){count++;first.add(path[0]);if(!example)example=path}
    return
   }
   for(const [name,l,,h] of rules)if(l===position)search(h,[...path,name])
  }
  if(linear)search(batches[0][0],[])
  const chain={capacity,verdict:!linear?'MAYBE':!count?'NO':count===1?'IF_THEN':'NOT-SAME',count:linear?count:null,first:[...first],example}
  return {spend,chain,contacts,firings,groups,support:[...support]}
 }
 return {initial,act,state}
}
if(typeof module!=='undefined')module.exports=commitment
