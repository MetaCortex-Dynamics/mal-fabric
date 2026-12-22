'use strict'
const {a,sdk,click,read}=require('./test-panel.cjs')
const panel=require('./panel-regression.cjs')
const p={rules:[['job','R','Y','done']],batches:[['R','V']]}
const action=(mode='request',cut=0,swap=0)=>[{transfer:['job','V',mode,cut,swap]}]
async function main(){
 for(const mode of ['request','direct','independent','silent'])for(const cut of [0,1]){
  const {delivery:d}=await sdk.continuation(p,action(mode,cut))
  a.equal(d.supply!==null,mode!=='silent'&&(!cut||mode==='independent'))
  a.equal(d.result!==null,mode!=='silent'&&!cut)
  a.equal(d.request!==null,mode==='request'&&!cut)
 }
 const variant=await sdk.continuation(p,action('request',0,1))
 a.equal(variant.delivery.faithful,'IF_THEN')
 a.equal(variant.delivery.intent,'NOT-SAME')
 a.equal(variant.delivery.result,null)
 const grow={rules:[['issue','A','B','C'],['extend','C','A','C']],batches:[['A','B']]}
 const r=await sdk.continuation(grow)
 a.deepEqual(r.launch.indispensable,['issue','extend'])
 a.deepEqual(r.retained.indispensable,['extend'])
 a.deepEqual(r.renewal.survivors,[])
 const dup=await sdk.continuation({...grow,rules:[...grow.rules,['sibling','A','B','C']]})
 a(dup.launch.cuts.some(x=>String(x)==='issue,sibling'))
 const renew=await sdk.continuation({rules:[['f','A','A','B'],['b','B','B','A']],batches:[['A']]})
 a.equal(renew.renewal.survivors.length,2)
 console.log('Direct, requested, independent and silent at both cuts. Changed intent, growth, retained and renewed support, alternate supply checked')
 let pass=0,total=0
 for(let n=0;n<729;n++)for(let mask=0;mask<8;mask++){
  const d=n.toString(3).padStart(6,'0').split('').map(x=>'ABC'[x])
  const rules=[['p',...d.slice(0,3)],['q',...d.slice(3)]],seeds=[...'ABC'].filter((_,i)=>mask&(1<<i))
  const s=new Set(seeds)
  for(let k=0;k<3;k++)for(const [,x,y,z] of rules)if(s.has(x)&&s.has(y))s.add(z)
  const paths=[...s].map(v=>[v])
  for(let k=0;k<3;k++)for(const path of paths.slice())if(path.length===k+1)for(const [,x,y,z] of rules)if(s.has(x)&&s.has(y)&&(path.at(-1)===x||path.at(-1)===y))paths.push([...path,z])
  const grows=paths.some(path=>path.length===4)
  const result=await sdk.continuation({rules,batches:[seeds]},[{steps:2}])
  a.equal(result.growth.survivors.length>0,grows)
  if(grows)pass++
  total++
 }
 a.equal(pass,2064)
 console.log(total,'independent bounded path checks,',pass,'growing rows')
 await panel('continuation','u',p,action(),async()=>{
  await click('uSwap');a.match(read('uService'),/Transfer · NOT-SAME/)
  await click('uCut');a.match(read('uService'),/Receipt · absent/)
  await click('uGrow');a.match(read('uSummary'),/Required at launch · issue, extend/)
  await click('uRenew');a.match(read('uSummary'),/Renewable · B, A/)
 })
}
main().catch(e=>{console.error(e);process.exitCode=1})
