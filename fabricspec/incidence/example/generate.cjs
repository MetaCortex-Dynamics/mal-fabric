'use strict'
// Writes example/physical.json: a small made-up placed netlist in nextpnr's JSON form.
// Four free-running rings, one per vertex of a tetrahedron, each synchronised to one clock.
// Six joins each read two synchronised rings, one per tetrahedron edge. Sites are illustrative.
const fs=require('node:fs'),path=require('node:path')
let net=10;const N=()=>net++,cells={},bin=v=>v.toString(2).padStart(32,'0')
const add=(name,type,bel,strength,dirs,conns,params={})=>{cells[name]={hide_name:0,type,parameters:params,attributes:{NEXTPNR_BEL:bel,BEL_STRENGTH:bin(strength)},port_directions:dirs,connections:conns}}
const pin=N(),clk=N(),start=N()
add('clk_ibuf','IBUF','X0Y6/IOBA',5,{I:'input',O:'output'},{I:[pin],O:[clk]})
add('start_lut','LUT1','X1Y6/LUT0',5,{I0:'input',F:'output'},{I0:[start],F:[N()]})
const startD=net-1;add('start','DFF','X1Y6/DFF0',6,{CLK:'input',D:'input',Q:'output'},{CLK:[clk],D:[startD],Q:[start]})
const corner=[[2,2],[11,2],[2,11],[11,11]],sync=[]
for(let k=0;k<4;k++){const [cx,cy]=corner[k],stage=[];for(let s=0;s<5;s++)stage.push(N())
 add('ring'+(k+1)+'s1','LUT2',`X${cx}Y${cy}/LUT0`,6,{I0:'input',I1:'input',F:'output'},{I0:[stage[4]],I1:[start],F:[stage[0]]})
 for(let s=1;s<5;s++)add('ring'+(k+1)+'s'+(s+1),'LUT1',`X${cx}Y${cy}/LUT${s}`,6,{I0:'input',F:'output'},{I0:[stage[s-1]],F:[stage[s]]})
 const tq=N(),tl=N(),sq=N(),sl=N()
 add('ring'+(k+1)+'_toggle_lut','LUT1',`X${cx+1}Y${cy}/LUT0`,5,{I0:'input',F:'output'},{I0:[tq],F:[tl]},{INIT:bin(1)})
 add('ring'+(k+1)+'_toggle','DFF',`X${cx+1}Y${cy}/DFF0`,6,{CLK:'input',D:'input',Q:'output'},{CLK:[stage[4]],D:[tl],Q:[tq]})
 add('ring'+(k+1)+'_sync_lut','LUT1',`X${cx+1}Y${cy}/LUT1`,5,{I0:'input',F:'output'},{I0:[tq],F:[sl]})
 add('ring'+(k+1)+'_sync','DFF',`X${cx+1}Y${cy}/DFF1`,6,{CLK:'input',D:'input',Q:'output'},{CLK:[clk],D:[sl],Q:[sq]})
 sync.push(sq)}
const edges=[[1,2],[1,3],[1,4],[2,3],[2,4],[3,4]],joinSite=[[6,2],[2,6],[6,6],[7,7],[11,6],[6,11]],joined=[]
edges.forEach(([a,b],e)=>{const [x,y]=joinSite[e],f=N(),q=N()
 add(`join${a}${b}_lut`,'LUT2',`X${x}Y${y}/LUT0`,1,{I0:'input',I1:'input',F:'output'},{I0:[sync[a-1]],I1:[sync[b-1]],F:[f]})
 add(`join${a}${b}`,'DFF',`X${x}Y${y}/DFF0`,1,{CLK:'input',D:'input',Q:'output'},{CLK:[clk],D:[f],Q:[q]});joined.push(q)})
// One cell that reads every join, so the faces have no cell of their own.
const all=N();add('whole_lut','LUT4','X7Y8/LUT0',1,{I0:'input',I1:'input',I2:'input',I3:'input',F:'output'},{I0:[joined[0]],I1:[joined[1]],I2:[joined[3]],I3:[joined[5]],F:[all]})
add('whole','DFF','X7Y8/DFF0',1,{CLK:'input',D:'input',Q:'output'},{CLK:[clk],D:[all],Q:[N()]})
const doc={creator:'made-up example, mal-fabric incidence',modules:{top:{settings:{},attributes:{},ports:{clk_i:{direction:'input',bits:[pin]}},cells,netnames:{clk:{bits:[clk]}}}}}
fs.writeFileSync(path.join(__dirname,'physical.json'),JSON.stringify(doc,null,1)+'\n')
console.log(Object.keys(cells).length,'cells')
