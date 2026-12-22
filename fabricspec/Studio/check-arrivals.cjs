'use strict'
const {a,sdk,click,read,el,file}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')

async function test(){
 const square=await sdk.arrivals({ring:'0101'},[0,2,1,3].map(meet=>({meet})))
 a.deepEqual(square.events[6].parents,[4,5])
 a.deepEqual(square.events[7].parents,[5,4])
 a.equal(square.ring,'0101')
 const opposite=await sdk.arrivals({ring:'0101'},[0,2,3,1].map(meet=>({meet})))
 a.equal(opposite.ring,square.ring)
 let count=0,unilateral=0
 for(let n=3;n<=7;n++)for(let code=0;code<2**n;code++){
  const ring=code.toString(2).padStart(n,'0')
  const r=await sdk.arrivals({ring})
  for(const i of r.ready){
   for(const side of ['left','right']){
    const single=await sdk.arrivals({ring},[{single:[i,side]}])
    a(!single.ready.includes(i));unilateral++
   }
   const both=await sdk.arrivals({ring},[{meet:i}])
   a.equal([...both.ring].filter(x=>x==='1').length,[...ring].filter(x=>x==='1').length)
   count++
  }
 }
 a.equal(count,382);a.equal(unilateral,764)
 console.log('Square both orders and',count,'eligible first sites and',unilateral,'unilateral controls')
 const local=[4,10,14,0],run=await sdk.arrivals({local},[{step:67}])
 a.deepEqual(run.events.at(-1).parents.map(id=>run.events[id].detail.offset),[42,64,65])
 a.equal(run.events[8+64].parents[1],8+44)
 let tests=0
 for(let n=3;n<=6;n++)for(let seed=1;seed<2**n-1;seed++)for(let v=0;v<4;v++){
  const cfg=[n,seed,seed^1,v]
  const work=await sdk.arrivals({local:cfg},[{step:96}])
  const items=work.events.slice(2*n)
  for(const e of items){
   a(['site','link','advance'].includes(e.kind))
   a(e.parents.every(j=>j>=0&&j<e.id))
   a.equal(e.parents.length,e.roles.length)
  }
  tests++
 }
 console.log(tests,'local configurations checked for ordered ancestry')
 const cfg={pairs:['DA','DD','AA'],policy:'first',ground:'C'}
 const {checkpoint}=await sdk.joint(cfg,[{step:15}])
 const result=await sdk.arrivals({checkpoint},[{birth:20}])
 a.equal(result.attribution,'IF_THEN')
 const e=result.entrance
 a.deepEqual(e.parents,[12,11,18]);a.equal(e.prior,9);a.equal(e.from,'F')
 a.deepEqual(e.inlet,['B'])
 a.equal(e.pooled.length,8);a.equal(e.one.length,4)
 a.deepEqual(e.two,['B'])
 a.deepEqual(e.routes.find(t=>t.from==='C').targets,e.inlet)
 const bad=structuredClone(checkpoint);bad.events[20].parents[1]=9
 a.equal((await sdk.arrivals({checkpoint:bad})).issue,'checkpoint-mismatch')
 const repeated=await sdk.jointResume(checkpoint,[{repeat:20}])
 a.equal((await sdk.arrivals({checkpoint:repeated.checkpoint})).attribution,'MAYBE')
 const cold=await sdk.joint({...cfg,ground:'A'})
 a.equal((await sdk.arrivals({checkpoint:cold.checkpoint})).attribution,'MAYBE')
 const held=await sdk.joint(cfg,[{hold:0},{step:96}])
 a.deepEqual((await sdk.arrivals({checkpoint:held.checkpoint})).held,[0])
 await panel('arrivals','v',{checkpoint},[{birth:20}],async()=>{
  a.match(read('vSummary'),/Entrance F → A/)
  await click('vSquare');a.match(read('vSummary'),/Ring · 0101/)
  await click('vLocal');a.match(read('vSummary'),/67 actions/)
  await file(checkpoint,'vSource')
  a.match(read('vSummary'),/Pooled · 8/)
  await click('vCurrent')
  a.match(read('vSummary'),/Attribution · IF_THEN/)
 })
 let births=0,rings=0
 for(let n=3;n<=6;n++)for(let seed=1;seed<2**n-1;seed++)for(const policy of ['first','last','low','high']){
  const pairs=Array.from({length:n},(_,i)=>(i%2?'D':'A')+(((seed>>i&1)^(i%2))?'D':'A'))
  const r=await sdk.joint({pairs,ground:'C',policy},[{step:96}])
  const view=await sdk.arrivals({checkpoint:r.checkpoint})
  a.equal(view.attribution,'IF_THEN')
  a(view.active.length<=view.bound)
  a.equal(view.slots.length,2*n)
  rings++;births+=r.events.length-2*n
 }
 console.log('Arrival comparison across',rings,'runs and',births,'births with alternating seed lift')
}
test().catch(e=>{console.error(e);process.exitCode=1})
