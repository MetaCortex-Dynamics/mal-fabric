'use strict'
function createProvisionUI(){
 const guarded={mode:'guarded',p:'P',b:'B',f:'F',r:'R'},early={...guarded,mode:'early'}
const b={finish:'b'},f={finish:'f'},r={finish:'r'},d={read:'r'},i={insert:'v'},x={meet:'x'},v={meet:'v'},h={form:'u'},y={meet:'y'},u={meet:'u'}
const held=[b,f,i,x,v,r],safe=[...held,d,h,y,u],other=[b,f,r,d,i,x,h,v,y,u],lost=[...held,h],late=[...lost,y,u,d]

 let pin
 function show(q){
  text('pvRoot','Result · '+JSON.stringify(q.value)+'\nNext work · '+JSON.stringify(q.successor)+'\nCompleteness · '+q.completeness)
  text('pvComparison',pin?((JSON.stringify(pin.root)===JSON.stringify(q.root)?'Root views match':'Root views differ')+
    '\nPinned provision · '+pin.provision):'Pin the root output before changing examples.')
 }
 const ui=journalPanel('provision','pv',start=>start(guarded,held),q=>{
  $('pvMode').value=q.initial.mode
  for(const k of ['p','b','f','r'])$('pv'+k.toUpperCase()).value=q.initial[k]
  show(q)
  text('pvSummary',['Provision · '+q.provision,q.BECAUSE,
   'Read origin · '+(q.readOrigin===null?'waiting':'#'+q.readOrigin),
   'First loss · '+(q.lostAt===null?'none':'#'+q.lostAt),'Evidence records · '+q.events.length].join('\n'))
  text('pvNow',q.holdings.map(o=>o.holding+' at '+o.at+' · '+JSON.stringify(o.value)+' · #'+o.event).join('\n')+
   '\nMeetings · '+(q.meetings.join(' → ')||'none'))
  text('pvResults',Object.entries(q.results).map(([k,a])=>k+' · '+(a?JSON.stringify(a):'pending')).join('\n'))
  $('pvInspectNext').disabled=q.successorEvent===null
  $('pvInspectRead').disabled=q.readEvent===null
  $('pvInspectLost').disabled=q.lostAt===null
  text('pvHistory',q.history.map((ids,n)=>JSON.stringify(q.actions[n])+'\n'+ids.map(k=>'#'+k+' '+q.events[k].kind).join(' · ')).join('\n')||'Four active holdings')
  return q.focus
 })
 ui.on('Pin',()=>{pin=ui.get();show(pin)})
 ui.on('Clear',()=>{pin=null;show(ui.get())})
 for(const [key,field] of [['Next','successorEvent'],['Read','readEvent'],['Lost','lostAt']])ui.on('Inspect'+key,()=>ui.inspect(ui.get()[field]))
 const current=()=>({mode:$('pvMode').value,p:$('pvP').value,b:$('pvB').value,f:$('pvF').value,r:$('pvR').value})
 ui.on('Begin',()=>ui.start(current()))
 ui.on('Replay',()=>ui.start(current(),ui.get().actions))
 for(const [key,p,actions] of [['Safe',guarded,safe],['Other',guarded,other],['Lost',early,lost],['Late',early,late],
   ['Same',{...guarded,r:'P'},safe],['Equal',{...early,r:'P'},late]])ui.on(key,()=>ui.start(p,actions))
 for(const [key,action] of [['FinishB',b],['FinishF',f],['FinishR',r],['Read',d],['Insert',i],['MeetX',x],['MeetV',v],['Form',h],['MeetY',y],['MeetU',u]])ui.on(key,()=>ui.act(action,'Action recorded'))
 ui.on('Deliver',()=>ui.act(json($('pvAction').value),'Action recorded'))
 ui.on('Outside',()=>ui.act({stale:json($('pvAction').value)},'Stale action'))
 return ui
}
