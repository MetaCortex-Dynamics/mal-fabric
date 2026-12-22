'use strict'
// Execution holds object references only. The recorder below cannot act
// as a receipt gate. Each use can accept one completion, by construction.
function confinementUse(holder){
 return {holder,child:{},accepted:null}
}
function confinementAccept(use,pulse,mode){
 if(!pulse)return 'unfinished'
 if(use.accepted)return 'spent'
 if(mode==='retained'&&pulse.source!==use.child)return 'foreign'
 if(mode==='payload'&&pulse.payload!=='same')return 'payload'
 use.accepted={source:use.holder,payload:pulse.payload}
 return 'accepted'
}
function confinement(program,{record,need,plain}){
 need(plain(program)&&Object.keys(program).length===1&&['retained','payload'].includes(program.mode),'mode','program')
 const {mode}=program,names=['left','right'],root={},paths={},ids=new WeakMap()
 const tag=(object,...args)=>{const id=record(...args);ids.set(object,id);return id}
 const rootEvent=tag(root,'origin','root',{mode,acceptance:'once per use'})
 const forward={}
 for(const name of names){
  const outer=confinementUse(root),inner=confinementUse(outer.child)
  paths[name]={outer,inner}
  const mid=tag(outer.child,'receive',name,{payload:'same'},[rootEvent],['source'])
  const a=tag(outer,'retain','root',{branch:name},[rootEvent,mid],['holder','actual child'])
  const end=tag(inner.child,'receive','end',{payload:'same'},[mid],['incoming use'])
  const b=tag(inner,'retain',name,{branch:name},[mid,end],['holder','actual child'])
  forward[name]={occurrences:[rootEvent,mid,end],uses:[a,b]}
 }
 const returns=[],wrong=[],observations=[],history=[]
 let focus=0
 function report(key,value,stale){
  const [from,to]=key==='offer'?value:[value,key==='observe'?'outside':value]
  const detail={key,from,to}
  if(stale)return record('stale','outside activation',detail)
  const terminal=paths[from].inner.child
  if(key==='finish'){
   if(terminal.pulse)return record('repeat','end',detail,[ids.get(terminal.pulse)],['original finish'])
   terminal.pulse={source:terminal,payload:'same'}
   return tag(terminal.pulse,'finish','end',{...detail,payload:'same'},[ids.get(terminal)],['completed child'])
  }
  const pulse=terminal.pulse
  const use=key==='observe'?null:paths[to].inner
  // Availability and acceptance precede readout. The outside listener
  // can read the exposed payload but has no use to discharge.
  const heard=pulse?.payload
  const status=use?confinementAccept(use,pulse,mode):pulse?'heard':'unfinished'
  if(status==='accepted')confinementAccept(paths[to].outer,use.accepted,'retained')
  const parents=[ids.get(pulse||terminal)],roles=[pulse?'completion':'unfinished child']
  if(use){parents.push(ids.get(use));roles.push('addressed use')}
  if(status==='spent'){parents.push(ids.get(use.accepted));roles.push('prior discharge')}
  const event=record(key,to,{...detail,status,heard:heard??null},parents,roles)
  if(pulse&&(!use||pulse.source!==use.child))observations.push({event,from,to,payload:heard,completion:ids.get(pulse),status})
  if(status!=='accepted')return event
  const middle=tag(use.accepted,'discharge',to,{from,to,mode},[ids.get(use),event],['retained use','accepted offer'])
  const outer=paths[to].outer
  const route=pulse.source===use.child?'IF_THEN':'NOT-SAME'
  const end=tag(outer.accepted,'return','root',{from,to,route},[ids.get(outer),middle],['source use','middle discharge'])
  const path={event:end,from,to,route,completion:ids.get(pulse),offer:event,discharge:middle,
    occurrences:[ids.get(pulse.source),ids.get(use.holder),ids.get(outer.holder)],uses:[ids.get(use),ids.get(outer)]}
  returns.push(path)
  if(route==='NOT-SAME')wrong.push(path)
  return end
 }
 const outcome=()=>({
  route:wrong.length?'NOT-SAME':returns.length?'IF_THEN':'MAYBE',
  observation:observations.length?'NOT-SAME':'MAYBE',
  secrecy:observations.length?'NO':'MAYBE'
 })
 function act(key,value,at){
  const stale=key==='stale'
  if(stale){
   need(plain(value)&&Object.keys(value).length===1,'stale',at)
   key=Object.keys(value)[0];value=value[key]
  }
  if(key==='offer')need(Array.isArray(value)&&value.length===2&&value.every(k=>names.includes(k)),'offer',at)
  else need(['finish','observe'].includes(key)&&names.includes(value),'action',at)
  focus=report(key,value,stale)
  history.push({event:focus,...outcome()})
 }
 function state(){
  const uses=names.map(name=>{
   const {inner,outer}=paths[name]
   return {name,completion:ids.get(inner.child.pulse)??null,discharge:ids.get(inner.accepted)??null,returned:ids.get(outer.accepted)??null}
  })
  const pending=uses.filter(x=>x.discharge===null).map(x=>x.name)
  const finished=uses.filter(x=>x.completion!==null).map(x=>x.name)
  const BECAUSE=wrong.length?'An accepted pulse returned through a different interior use.':
   returns.length?'Each accepted pulse retraced its own ordered uses.':'No completion has returned to the source yet.'
  const visibility=observations.length?'An outside listener or a different use received an exposed pulse.':'No observation was reported. Exclusivity remains unproved.'
  return {...outcome(),BECAUSE,visibility,forward,uses,pending,finished,returns,wrong,observations,history,focus,closure:'MAYBE'}
 }
 return {initial:{mode},act,state}
}
if(typeof module!=='undefined')module.exports=confinement
