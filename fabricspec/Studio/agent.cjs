'use strict'
const fs=require('node:fs')
const joint=require('./joint.cjs')(require('./surface.cjs')(require('./participation.cjs'),require('./cache-rules.cjs'),require('./inspection.cjs')(...require('./reducer.cjs'))))
const served=require('./service.cjs')(joint,require('./participation.cjs'))
const circuit=require('./circuit.cjs')
const beforeTransition=require('./release.cjs')(served,require('./retire.cjs'),circuit.circuit(circuit.seats()))
const beforeInterpret=require('./journal.cjs')(beforeTransition,'transition',require('./transition.cjs'),{"events":16384,"actions":256})
const beforeAnalyze=require('./journal.cjs')(beforeInterpret,'interpret',require('./interpret.cjs'),{"events":4096,"actions":64})
const beforeOwnership=require('./journal.cjs')(beforeAnalyze,'analyze',require('./analyze.cjs'),{"events":2400,"actions":64})
const beforeCommitment=require('./journal.cjs')(beforeOwnership,'ownership',require('./ownership.cjs'),{"events":12,"actions":64})
const beforeContacts=require('./journal.cjs')(beforeCommitment,'commitment',require('./commitment.cjs'),{"events":512,"actions":64})
const beforeContinuation=require('./journal.cjs')(beforeContacts,'contacts',require('./contacts.cjs'),{"events":256,"actions":64})
const beforeArrivals=require('./journal.cjs')(beforeContinuation,'continuation',require('./continuation.cjs'),{"events":512,"actions":64})
const beforeGrounding=require('./journal.cjs')(beforeArrivals,'arrivals',require('./arrivals.cjs'),{"events":512,"actions":64})
const beforeDistinction=require('./journal.cjs')(beforeGrounding,'grounding',require('./grounding.cjs'),{events:4200,actions:512})
const beforeCoverage=require('./journal.cjs')(beforeDistinction,'distinction',require('./distinction.cjs'),{events:4200,actions:512})
const beforeRefusal=require('./journal.cjs')(beforeCoverage,'coverage',require('./coverage.cjs'),{events:4200,actions:24})
const beforeRepresentation=require('./journal.cjs')(beforeRefusal,'refusal',require('./refusal.cjs'),{events:4200,actions:96})
const beforePosition=require('./journal.cjs')(beforeRepresentation,'representation',require('./representation.cjs'),{events:4200,actions:96})
const beforeIndividuation=require('./journal.cjs')(beforePosition,'position',require('./position.cjs'),{events:4200,actions:256})
const beforeLocality=require('./journal.cjs')(beforeIndividuation,'individuation',require('./individuation.cjs'),{events:4200,actions:256})
const beforeConfinement=require('./journal.cjs')(beforeLocality,'locality',require('./locality.cjs'),{events:4200,actions:256})
const beforeAccess=require('./journal.cjs')(beforeConfinement,'confinement',require('./confinement.cjs'),{events:4200,actions:256})
const beforeDelegation=require('./journal.cjs')(beforeAccess,'access',require('./access.cjs'),{events:4200,actions:256})
const beforeBinding=require('./journal.cjs')(beforeDelegation,'delegation',require('./delegation.cjs'),{events:4200,actions:256})
const beforeFidelity=require('./journal.cjs')(beforeBinding,'binding',require('./binding.cjs'),{events:4200,actions:256})
const beforeResolution=require('./journal.cjs')(beforeFidelity,'fidelity',require('./fidelity.cjs'),{events:4200,actions:256})
const beforeDependence=require('./journal.cjs')(beforeResolution,'resolution',require('./resolution.cjs'),{events:4200,actions:256})
const beforeInterposition=require('./journal.cjs')(beforeDependence,'dependence',require('./dependence.cjs'),{events:4200,actions:256})
const beforeProvision=require('./journal.cjs')(beforeInterposition,'interposition',require('./interposition.cjs'),{events:4200,actions:256})
const beforeAllocation=require('./journal.cjs')(beforeProvision,'provision',require('./provision.cjs'),{events:4200,actions:256})
const allocationDispatch=require('./journal.cjs')(beforeAllocation,'allocation',require('./allocation.cjs'),{events:4200,actions:256})
const dispatch=require('./receiving-dispatch.cjs')(allocationDispatch, q=>require('./interrupted-receiving/agent.cjs').dispatch(q), q=>require('./receiving-chain/agent.cjs').dispatch(q))
module.exports=dispatch
if(require.main===module){
 const out=x=>process.stdout.write(JSON.stringify(x)+'\n')
 const fail=(issue,verdict='NO')=>{out({v:2,standing:'PROPOSE',verdict,issue});process.exitCode=verdict==='NO'?2:1}
 async function main(){
  let q
  if(process.argv.length===3&&['describe','sample'].includes(process.argv[2]))q={v:2,op:process.argv[2]}
  else if(process.argv.length!==2&&!(['open','verify','serviceResume','serviceVerify','transitionResume','transitionVerify','interpretResume','interpretVerify','analyzeResume','analyzeVerify','ownershipResume','ownershipVerify','commitmentResume','commitmentVerify','contactsResume','contactsVerify','continuationResume','continuationVerify','arrivalsResume','arrivalsVerify','groundingResume','groundingVerify','distinctionResume','distinctionVerify','coverageResume','coverageVerify','refusalResume','refusalVerify','representationResume','representationVerify','positionResume','positionVerify','individuationResume','individuationVerify','localityResume','localityVerify','confinementResume','confinementVerify','accessResume','accessVerify','delegationResume','delegationVerify','bindingResume','bindingVerify','fidelityResume','fidelityVerify','resolutionResume','resolutionVerify','dependenceResume','dependenceVerify','interpositionResume','interpositionVerify','provisionResume','provisionVerify','allocationResume','allocationVerify'].includes(process.argv[2])&&process.argv.length===3)&&!(process.argv[2]==='resume'&&process.argv.length===4))return fail('usage')
  else {
   let bytes=0,parts=[]
   for await(const chunk of process.stdin){
    bytes+=chunk.length
    if(bytes>4194304)return fail('size')
    parts.push(chunk)
   }
   try{q=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts)).replace(/^\uFEFF/,''))
    if(['open','verify','serviceResume','serviceVerify','transitionResume','transitionVerify','interpretResume','interpretVerify','analyzeResume','analyzeVerify','ownershipResume','ownershipVerify','commitmentResume','commitmentVerify','contactsResume','contactsVerify','continuationResume','continuationVerify','arrivalsResume','arrivalsVerify','groundingResume','groundingVerify','distinctionResume','distinctionVerify','coverageResume','coverageVerify','refusalResume','refusalVerify','representationResume','representationVerify','positionResume','positionVerify','individuationResume','individuationVerify','localityResume','localityVerify','confinementResume','confinementVerify','accessResume','accessVerify','delegationResume','delegationVerify','bindingResume','bindingVerify','fidelityResume','fidelityVerify','resolutionResume','resolutionVerify','dependenceResume','dependenceVerify','interpositionResume','interpositionVerify','provisionResume','provisionVerify','allocationResume','allocationVerify'].includes(process.argv[2]))q={v:2,op:process.argv[2],checkpoint:q}
    if(process.argv[2]==='resume')q={v:2,op:'resume',checkpoint:q,batch:JSON.parse(process.argv[3])}
   }
   catch{return fail('json')}
  }
  const result=await dispatch(q)
  out(result);if(result.verdict==='NO')process.exitCode=2
 }
 main().catch(()=>fail('runtime','MAYBE'))
}
