'use strict'
// Incidence model of a placed netlist. Read-only: no placement, routing or device access.
// Input is the JSON netlist that nextpnr writes after placement (cells carry NEXTPNR_BEL).
const crypto=require('node:crypto')

const TYPES=['LUT','DFF','ALU','BSRAM','IO','OSC','OTHER']
const typeOf=t=>/^LUT/.test(t)?0:/^DFF/.test(t)?1:t==='ALU'?2:/SP|DP|BSRAM|ROM/.test(t)?3:/BUF|IOB/.test(t)?4:/OSC|PLL/.test(t)?5:6
const isReg=t=>/^(DFF|SDP|DP|SP)/.test(t)

// physical: parsed JSON or a Buffer/string. Returns a model with cells, incidences and slot data.
function fromNextpnr(physical,{maxFanout=64}={}){
 const raw=Buffer.isBuffer(physical)||typeof physical==='string'?Buffer.from(physical):null
 const doc=raw?JSON.parse(raw):physical
 const top=Object.values(doc.modules).reduce((a,b)=>Object.keys(b.cells||{}).length>Object.keys(a.cells||{}).length?b:a)
 const name=Object.keys(top.cells),idx=new Map(name.map((n,i)=>[n,i])),N=name.length
 const t=[],x=[],y=[],z=[],s=[],dD=[],ctl=[],ctlIdx=new Map(),drv=new Map(),sinks=new Map()
 for(const n of name){const c=top.cells[n]
  for(const [p,bits] of Object.entries(c.connections||{}))for(const b of bits){if(typeof b!=='number')continue
   if((c.port_directions||{})[p]==='output')drv.set(b,idx.get(n));else{if(!sinks.has(b))sinks.set(b,[]);sinks.get(b).push([idx.get(n),p])}}}
 for(const n of name){const c=top.cells[n],bel=(c.attributes||{}).NEXTPNR_BEL||'',m=bel.match(/^X(\d+)Y(\d+)\/([A-Z_]+?)(\d*)$/)
  t.push(typeOf(c.type));x.push(m?+m[1]:-1);y.push(m?+m[2]:-1);z.push(m&&m[4]!==''?+m[4]:0)
  s.push(parseInt((c.attributes||{}).BEL_STRENGTH||'0',2))
  if(/^DFF/.test(c.type)){const D=(c.connections.D||[])[0];dD.push(drv.has(D)?drv.get(D):-1)
   const sig=['CLK','CE','RESET','SET','PRESET','CLEAR'].map(p=>(c.connections[p]||['-'])[0]).join(',');if(!ctlIdx.has(sig))ctlIdx.set(sig,ctlIdx.size);ctl.push(ctlIdx.get(sig))}
  else{dD.push(-1);ctl.push(-1)}}
 const edges=[];let globalNets=0
 for(const [b,list] of sinks){if(!drv.has(b))continue;if(list.length>maxFanout){globalNets++;continue};for(const [j] of list)edges.push(drv.get(b),j)}
 return {meta:{sha256:raw?crypto.createHash('sha256').update(raw).digest('hex'):null,cells:N,edges:edges.length/2,globalNetsSkipped:globalNets},
  types:TYPES,cells:{name,t,x,y,z,s,dD,ctl},edges,_net:{top,idx,drv,sinks}}
}

// Strength classes nextpnr records: 6 user constraint, 5 locked by packing, 1 placer.
function placedBy(model){const {s,t,dD,x,y,z}=model.cells,N=s.length,out=new Array(N),ride=new Array(N).fill(-1)
 for(let i=0;i<N;i++)if(t[i]===1&&dD[i]>=0&&x[dD[i]]===x[i]&&y[dD[i]]===y[i]&&z[dD[i]]===z[i])ride[dD[i]]=i
 for(let i=0;i<N;i++)out[i]=s[i]>=6?'constraint':(t[i]===4||t[i]===6)&&s[i]>=5?'pin':'placer'
 for(let i=0;i<N;i++)if(s[i]===5&&ride[i]>=0)out[i]=out[ride[i]]==='constraint'?'packed-with-constraint':'placer'
 const count={};for(const v of out)count[v]=(count[v]||0)+1
 return {byCell:out,count}}

// Move checks. moves: [{cell, x, y, z?}]. Reports what the proposed sites break.
function checkMoves(model,moves){
 const C=model.cells,N=C.name.length,X=C.x.slice(),Y=C.y.slice(),Z=C.z.slice(),idx=new Map(C.name.map((n,i)=>[n,i]))
 const kind=i=>C.t[i]===2?0:C.t[i],key=(i)=>X[i]+','+Y[i]+','+kind(i)+','+Z[i]
 const moved=[]
 for(const m of moves){const i=typeof m.cell==='number'?m.cell:idx.get(m.cell);if(i==null)throw Error('unknown cell '+m.cell);X[i]=m.x;Y[i]=m.y;if(m.z!=null)Z[i]=m.z;moved.push(i)}
 const occ=new Map();for(let i=0;i<N;i++){const k=key(i);const a=occ.get(k);a?a.push(i):occ.set(k,[i])}
 const at=(x,y,k,z)=>occ.get(x+','+y+','+k+','+z)||[]
 const adj=adjacency(model),breaks=[],nm=i=>C.name[i]
 for(const i of moved){
  const others=at(X[i],Y[i],kind(i),Z[i]).filter(j=>j!==i);if(others.length)breaks.push({rule:'site-collision',cells:[nm(i),nm(others[0])]})
  if(C.t[i]===1){const l=at(X[i],Y[i],0,Z[i])[0];if(l!=null&&l!==C.dD[i])breaks.push({rule:'lut-dff-pair',cells:[nm(i),nm(l)]})
   const p=at(X[i],Y[i],1,Z[i]^1)[0];if(p!=null&&C.ctl[p]!==C.ctl[i])breaks.push({rule:'slice-control-set',cells:[nm(i),nm(p)]})}
  if(C.t[i]===0){const f=at(X[i],Y[i],1,Z[i])[0];if(f!=null&&C.dD[f]!==i)breaks.push({rule:'lut-dff-pair',cells:[nm(i),nm(f)]})}
  if(C.s[i]>=6)breaks.push({rule:'user-constraint-moved',cells:[nm(i)]})
  if(C.t[i]>=3)breaks.push({rule:'hard-block-moved',cells:[nm(i)]})
  if(C.t[i]===2)for(const j of adj[i])if(C.t[j]===2&&(X[j]-C.x[j]!==X[i]-C.x[i]||Y[j]-C.y[j]!==Y[i]-C.y[i])){breaks.push({rule:'carry-chain-split',cells:[nm(i),nm(j)]});break}
 }
 const grown=[],seen=new Set(moved)
 for(const i of moved)for(const j of adj[i]){if(seen.has(j)&&j<i)continue;const d0=Math.abs(C.x[i]-C.x[j])+Math.abs(C.y[i]-C.y[j]),d1=Math.abs(X[i]-X[j])+Math.abs(Y[i]-Y[j]);if(d1>d0)grown.push({from:nm(i),to:nm(j),before:d0,after:d1})}
 grown.sort((a,b)=>(b.after-b.before)-(a.after-a.before))
 return {verdict:breaks.length?'NOT-SAME':grown.length?'MAYBE':'IF_THEN',breaks,lengthened:grown}
}
function adjacency(model){if(model._adj)return model._adj;const N=model.cells.name.length,a=Array.from({length:N},()=>[]),E=model.edges;for(let k=0;k<E.length;k+=2){a[E[k]].push(E[k+1]);a[E[k+1]].push(E[k])};Object.defineProperty(model,'_adj',{value:a});return a}

// Reach from seed cells in register captures. pins 'D' follows data only (what a value reaches);
// 'D+CE' also follows clock enables (what a seed schedules). clockNet: the capturing clock's net bit,
// so other domains stop the reading. Clock, reset and set pins are never followed.
function reach(model,seeds,{pins='D',clockNet=null,throughMemory=false}={}){
 const {top,idx,drv}=model._net,cells=model.cells.name.map(n=>top.cells[n]),N=cells.length
 const loads=new Map
 for(let i=0;i<N;i++){const c=cells[i],ty=c.type,ff=/^DFF/.test(ty),mem=/^(SDP|DP|SP)$/.test(ty)
  if(mem&&!throughMemory)continue;if(ty==='DFFN')continue;if(ff&&clockNet!=null&&c.connections.CLK[0]!==clockNet)continue
  for(const [p,b] of Object.entries(c.connections)){if(c.port_directions[p]!=='input'||/CLK/.test(p))continue
   if(ff&&!(p==='D'||(pins==='D+CE'&&p==='CE')))continue
   for(const v of b)if(typeof v==='number'){if(!loads.has(v))loads.set(v,[]);loads.get(v).push(i)}}}
 const tick=new Array(N).fill(null),dq=[]
 for(const sd of seeds){const i=typeof sd==='number'?sd:idx.get(sd);if(i==null)throw Error('unknown seed '+sd);tick[i]=0;dq.push(i)}
 while(dq.length){const u=dq.shift();for(const [p,b] of Object.entries(cells[u].connections)){if(cells[u].port_directions[p]!=='output')continue
  for(const v of b)for(const j of loads.get(v)||[]){const w=tick[u]+(isReg(cells[j].type)?1:0);if(tick[j]==null||w<tick[j]){tick[j]=w;isReg(cells[j].type)?dq.push(j):dq.unshift(j)}}}}
 const histogram={};let reached=0;for(const v of tick)if(v!=null){reached++;histogram[v]=(histogram[v]||0)+1}
 return {tick,reached,histogram}
}

// First meeting of source groups. groups: array of arrays of seed cell names (one array per source,
// e.g. the cells of one oscillator). Each group's distance to every cell is its fewest captures along data,
// enable and clock pins (excluding the nets in excludeNets, e.g. a global clock): passing a cell costs 0,
// entering a register costs 1. A cell carries a group at tick t when that distance is at most t. For every
// pair and triple of groups: first := earliest tick some cell carries all of them; exact := earliest tick some
// cell carries exactly them. The reading depends on the netlist alone, not on any traversal order.
function meetings(model,groups,{excludeNets=[],maxTicks=32}={}){
 if(groups.length>30)throw Error('at most 30 groups')
 const {top,idx}=model._net,names=model.cells.name,cells=names.map(n=>top.cells[n]),N=cells.length,ex=new Set(excludeNets)
 const loads=new Map
 for(let i=0;i<N;i++){const c=cells[i],ff=/^DFF/.test(c.type);for(const [p,b] of Object.entries(c.connections)){if(c.port_directions[p]!=='input')continue;if(ff&&!['D','CE','CLK'].includes(p))continue;for(const v of b)if(typeof v==='number'&&!ex.has(v)){if(!loads.has(v))loads.set(v,[]);loads.get(v).push(i)}}}
 const out=u=>{const r=new Set;for(const [p,b] of Object.entries(cells[u].connections)){if(cells[u].port_directions[p]!=='output')continue;for(const v of b)for(const j of loads.get(v)||[])r.add(j)}return r}
 const dist=groups.map(g=>{const d=new Map,dq=[];for(const n of g){const i=typeof n==='number'?n:idx.get(n);if(i==null)throw Error('unknown cell '+n);d.set(i,0);dq.push(i)}
  while(dq.length){const u=dq.shift();for(const j of out(u)){const w=d.get(u)+(isReg(cells[j].type)?1:0);if(w>maxTicks)continue;if(!d.has(j)||w<d.get(j)){d.set(j,w);isReg(cells[j].type)?dq.push(j):dq.unshift(j)}}}
  return d})
 const G=groups.length,key=a=>a.join('-'),first=new Map,exact=new Map
 const better=(m,k,t,cell)=>{const o=m.get(k);if(!o||t<o.tick||(t===o.tick&&cell<o.cell))m.set(k,{tick:t,cell})}
 const touched=new Set;for(const d of dist)for(const i of d.keys())touched.add(i)
 for(const i of touched){const p=[];dist.forEach((d,k)=>{if(d.has(i))p.push([k+1,d.get(i)])});p.sort((x,y)=>x[1]-y[1]||x[0]-y[0]);const cell=names[i]
  for(let x=0;x<p.length;x++)for(let y=x+1;y<p.length;y++){better(first,key([p[x][0],p[y][0]].sort((u,v)=>u-v)),p[y][1],cell)
   if(G<=20)for(let z=y+1;z<p.length;z++)better(first,key([p[x][0],p[y][0],p[z][0]].sort((u,v)=>u-v)),p[z][1],cell)}
  for(const k of [2,3])if(p.length>=k&&!(p.length>k&&p[k][1]===p[k-1][1]))better(exact,key(p.slice(0,k).map(q=>q[0]).sort((u,v)=>u-v)),p[k-1][1],cell)}
 const pairs=[],triples=[]
 for(let a=1;a<=G;a++)for(let b=a+1;b<=G;b++){const k=key([a,b]);pairs.push({groups:[a,b],first:first.get(k)||null,exactPairCell:exact.get(k)||null})}
 if(G<=20)for(let a=1;a<=G;a++)for(let b=a+1;b<=G;b++)for(let c=b+1;c<=G;c++){const k=key([a,b,c]);triples.push({groups:[a,b,c],first:first.get(k)||null,exactTripleCell:exact.get(k)||null})}
 return {pairs,triples}
}

// Map an incidence graph (pairs of 1-based vertex labels) onto a regular solid by graph isomorphism.
const PHI=(1+Math.sqrt(5))/2
const SOLIDS={tetrahedron:[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]],octahedron:[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],
 cube:[[1,1,1],[1,1,-1],[1,-1,1],[1,-1,-1],[-1,1,1],[-1,1,-1],[-1,-1,1],[-1,-1,-1]],
 icosahedron:[[-1,PHI,0],[1,PHI,0],[-1,-PHI,0],[1,-PHI,0],[0,-1,PHI],[0,1,PHI],[0,-1,-PHI],[0,1,-PHI],[PHI,0,-1],[PHI,0,1],[-PHI,0,-1],[-PHI,0,1]]}
function mapToSolid(pairs){
 const n=Math.max(...pairs.flat()),A=Array.from({length:n},()=>new Set());pairs.forEach(([i,j])=>{A[i-1].add(j-1);A[j-1].add(i-1)})
 for(const [solid,V0] of Object.entries(SOLIDS)){if(V0.length!==n)continue
  const V=V0.map(v=>{const l=Math.hypot(...v);return v.map(c=>c/l)}),d=(a,b)=>Math.hypot(V[a][0]-V[b][0],V[a][1]-V[b][1],V[a][2]-V[b][2])
  let e=Infinity;for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)e=Math.min(e,d(a,b));const isE=(a,b)=>Math.abs(d(a,b)-e)<1e-9
  let edges=0;for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)if(isE(a,b))edges++;if(edges!==pairs.length)continue
  const order=[0];for(let k=0;k<order.length;k++)for(const m of A[order[k]])if(!order.includes(m))order.push(m);if(order.length!==n)continue
  const map=new Array(n).fill(-1),used=new Array(n).fill(false)
  const bt=k=>{if(k===n)return true;const q=order[k];for(let v=0;v<n;v++){if(used[v])continue;let ok=true;for(let r=0;r<k&&ok;r++){const o=order[r];if(A[q].has(o)!==isE(v,map[o]))ok=false}if(!ok)continue;map[q]=v;used[v]=true;if(bt(k+1))return true;used[v]=false}return false}
  if(bt(0))return {solid,vertices:map.map(v=>V[v])}}
 return null
}

module.exports=Object.freeze({fromNextpnr,placedBy,checkMoves,reach,meetings,mapToSolid,
 toViewer:(model,extra={})=>({meta:model.meta,types:model.types,cells:{...model.cells,tier:model.cells.name.map(()=>0),role:model.cells.name.map(()=>0)},roles:[''],edges:model.edges,...extra})})
