const {dispatch}=require('./agent.cjs'),q=require('./request.json')
const started=q.actions.slice(0,10),add=['oldResult','oldRole','oldSupply','oldVisitPlus','start:1','start:2','resume:1','resume:2']
const cases={demo:{},top:{mode:'top'},parent:{stage:'parent'},pause:{actions:started},cut:{actions:started.concat('withdraw:1','resume:3','resume:2','resume:4')},extra:{actions:add},live:{extent:'live',actions:add.concat('start:3','resume:3')},repeat:{actions:['oldResult',...q.actions]},foreign:{route:'all',change:'borrow',actions:[...q.actions,'freshResult','freshVisit','freshRole','freshSupply','start:5','resume:5']}}
module.exports=cases
if(require.main===module)(async()=>{
 for(const [k,args] of Object.entries(cases)){
   const s=await dispatch({v:2,op:'job',...args})
   if(!s.checkpoint)throw Error(JSON.stringify(s))
   const r=s.checkpoint.result
   console.log(k,r.pairing,r.enumeration,r.fidelity,r.original.received,r.fresh.received,r.pending.length,r.turns.map(t=>t.claim+'/'+(t.made[0]?.claim??'-')).join(','),s.receipt)
 }
})()