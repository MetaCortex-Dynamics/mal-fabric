'use strict'
// Editable cache and reader example. A row is [name, left, right, output].
const rows=[
 ['request','document','document','pending'],
 ['cache hit','pending','hit','rendered'],
 ['cache miss','pending','miss','fresh'],
 ['claim body','rendered','rendered','body'],
 ['prior use','body','hit','committed'],
 ['bind preview','committed','committed','original'],
 ['prior payment','committed','sent/preview','prior']
]
const targets=['preview','print','archive'],readers=[...targets,'none']
for(const s of readers)rows.push(['read '+s,'reader','select/'+s,'waiting/'+s])
for(const s of targets){
 rows.push(['forward '+s,'sent/'+s,'sent/'+s,'receipt/'+s],
  ['pay '+s,'waiting/'+s,'receipt/'+s,'paid/'+s])
 for(const r of readers)if(r!==s)rows.push(['clear '+s+' via '+r,'waiting/'+r,'waiting/'+r,'free/'+s])
}
for(const t of targets.slice(1)){
 rows.push(['offer '+t,'pending','edit/'+t,'offer/'+t],
  ['open '+t,'free/preview','free/'+t,'open/'+t])
 for(const r of ['preview',t])rows.push(['protect '+t+' via '+r,'waiting/'+r,'waiting/'+r,'busy/'+t])
 rows.push(['consider '+t,'offer/'+t,'fresh','consider/'+t],
  ['permit '+t,'consider/'+t,'open/'+t,'permit/'+t],
  ['preserve '+t,'consider/'+t,'busy/'+t,'preserve/'+t],
  ['keep '+t,'preserve/'+t,'preserve/'+t,'original'],
  ['already sent '+t,'offer/'+t,'prior','fixed/'+t])
 for(const k of ['open','busy'])rows.push(['retain '+t+' '+k,'fixed/'+t,k+'/'+t,'retain/'+t])
 for(const k of ['preserve','retain'])rows.push([k+' decision '+t,k+'/'+t,k+'/'+t,'block/'+t])
 for(const k of ['permit','block'])rows.push([k+' release '+t,k+'/'+t,k+'/'+t,'release'])
 rows.push(['send '+t,'body','permit/'+t,'sent/'+t])
}
rows.push(['reply','release','renderer','reply'],['finish request','pending','reply','rendered'],['send preview','body','original','sent/preview'])
module.exports=rows