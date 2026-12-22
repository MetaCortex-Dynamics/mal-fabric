'use strict'
const sdk=require('../sdk.cjs')
module.exports=async function examples(){
 const samples=[
  ['build','Build and package',[['compile','source','config','binary'],['assemble','binary','assets','package']],[['source','config'],['assets']]],
  ['order','Await payment',[['dispatch','invoice','payment','shipment']],[['invoice']]],
  ['branch','One input, two uses',[['draft','text','text','preview'],['review','text','style','report'],['combine','preview','report','summary']],[['text','style']]],
  ['edit','Complete a rule',[['combine','left','right',null]],[['left','right']]],
  ['repeat','Repeated input',[['first','ping','ping','ack']],[['ping','ping'],['ping']]]
 ]
 return Promise.all(samples.map(async ([id,title,rules,batches])=>{
  const result=await sdk.run({purpose:title,rules,batches})
  if(result.verdict!=='IF_THEN')throw Error('Example '+id+': '+result.issue)
  return {id,title,checkpoint:result.checkpoint}
 }))
}