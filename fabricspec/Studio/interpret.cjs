'use strict'
function interpret(program,{record,events,need}){
 const surface=typeof module==='undefined'?createSurface:require('./surface.cjs')
 const {low,high,code}=typeof module==='undefined'?interpreterData:require('./interpreter-data.cjs')
 const initial=surface.validation().program(program)
 const names=['A','B','C'],valid=x=>names.includes(x)
 need(initial.rules.length===2&&initial.rules.every(row=>row.slice(1).every(valid))&&initial.batches.flat().every(valid),'two-rows-ABC','program')
 const seeds=[...new Set(initial.batches.flat().map(x=>names.indexOf(x)))].sort()
 const rows=initial.rules.map(row=>row.slice(1).map(x=>names.indexOf(x)))
 const links=new Set(rows.flat().map((x,i)=>9+3*i+x)),outer=new Set(code),missing=new Set()
 let claim=null,permission=1
 function act(key,value,at){
  if(key==='claim'){
   need(value===null||Array.isArray(value)&&Array.from(value).every(valid)&&new Set(value).size===value.length,'claim',at)
   claim=value;return
  }
  need(Number.isSafeInteger(value),'argument',at)
  if(key==='permit'){need(value===0||value===1,'permission',at);permission=value;return}
  if(key==='omit'||key==='restore'){
   need(code.includes(value),'outer-fact',at)
   if(key==='omit')outer.delete(value);else outer.add(value)
   return
  }
  need(value>=9&&value<=26,'link',at)
  if(key==='remove')links.delete(value)
  else if(key==='add')links.add(value)
  else if(key==='withhold')missing.add(value)
  else if(key==='declare')missing.delete(value)
  else need(0,'action',at)
 }
 const ordered=s=>[...s].sort((a,b)=>a-b)
 const verdict=b=>b?'IF_THEN':'NOT-SAME'
 function state(){
  // Snapshot interventions rebuild the current proof. There is no live withdrawal of a prior mark.
  events.length=0
  const seedMarks=new Map(seeds.map(x=>[x,record('seed',names[x],{address:x})]))
  const facts=new Map(),fields=[]
  for(let i=0;i<6;i++){
   const parents=[],roles=[],addresses=[]
   for(let k=0;k<3;k++){
    const n=9+i*3+k
    const status=links.has(n)?'present':missing.has(n)?'unreported':'absent'
    const id=record(status,'link '+n,{fact:n,address:names[k],slot:Math.floor(i/3),role:['left','right','output'][i%3]})
    if(links.has(n)){facts.set(n,id);addresses.push(names[k])}
    if(status!=='unreported'){parents.push(id);roles.push(names[k])}
   }
   const accepted=addresses.length===1&&parents.length===3
   const field={slot:Math.floor(i/3),role:['left','right','output'][i%3],addresses,verdict:accepted?'IF_THEN':'NO'}
   fields.push({...field,event:record('field','field '+i,field,parents,roles)})
  }
  const admission=fields.every(x=>x.verdict==='IF_THEN')?'IF_THEN':'NO'
  const admitted=record('admission','snapshot',{admission},fields.map(x=>x.event),fields.map(x=>x.slot+' '+x.role))
  const declarations=ordered(outer).map(n=>[n,record('outer-fact','fact '+n,{fact:n})])
  function close(label,triples,pairs){
   const marks=new Map(pairs)
   let changed
   do{
    changed=0
    triples.forEach(([a,b,c],slot)=>{
     if(!marks.has(a)||!marks.has(b)||marks.has(c))return
     const event=record('derive',label+' '+c,{level:label,slot,row:[a,b,c]},[marks.get(a),marks.get(b)],['left','right'])
     marks.set(c,event);changed++
    })
   }while(changed)
   return marks
  }
  const direct=close('source',rows,seedMarks)
  const lower=close('lower',low,[...seedMarks,...facts])
  const upper=close('outer',high,[...seedMarks,...facts,...declarations])
  const set=(map,width)=>ordered(map.keys()).filter(x=>x<width)
  const abc=m=>set(m,3).map(i=>names[i])
  const source=abc(direct),observed=abc(upper)
  const candidate=new Set([...ordered(upper.keys()).filter(x=>x>=3),...(claim??observed).map(k=>names.indexOf(k))])
  const certificate={missingSeeds:[...seedMarks.keys(),...facts.keys(),...outer].filter(n=>!candidate.has(n)),
    openRows:high.flatMap(([x,y,z],i)=>candidate.has(x)&&candidate.has(y)&&!candidate.has(z)?[i]:[]),
    unsupported:ordered(candidate).filter(n=>!upper.has(n))}
  const closure=verdict(Object.values(certificate).every(xs=>!xs.length))
  const projectionAgreement=verdict(String(set(lower,27))===String(set(upper,27)))
  const sourceAgreement=verdict(String(source)===String(observed))
  const check=(name,detail,maps)=>{
   const pairs=maps.flatMap(([label,map])=>[...map.entries()].map(([i,event])=>[label+' '+i,event]))
   return record('check',name,detail,pairs.map(x=>x[1]),pairs.map(x=>x[0]))
  }
  const proof=check('closure',{closure,certificate,claim},[['outer',upper]])
  const both=check('projection',{projectionAgreement},[['lower',lower],['outer',new Map([...upper].filter(([i])=>i<27))]])
  const match=check('source',{sourceAgreement},[['source',direct],['outer',new Map([...upper].filter(([i])=>i<3))]])
  const permit=record('permission','export',{permission})
  const allowed=permission&&[admission,closure,projectionAgreement,sourceAgreement].every(v=>v==='IF_THEN')
  const gate=record('gate','export',{verdict:allowed?'IF_THEN':'NO'},[admitted,proof,both,match,permit],['admission','closure','projection','source','permission'])
  const exported=allowed?observed:[]
  for(const x of exported)record('export',x,{address:x},[upper.get(names.indexOf(x)),gate],['actual','gate'])
  return {source,observed,exported,fields,admission,closure,projectionAgreement,sourceAgreement,certificate,permission,claim,
   gate,links:ordered(links),omitted:code.filter(x=>!outer.has(x)),withheld:ordered(missing),
   interpretation:{lower:set(lower,27),projected:set(upper,27),outer:ordered(upper.keys()),outerFacts:ordered(outer)}}
 }
 return {initial,act,state}
}
if(typeof module!=='undefined')module.exports=interpret
