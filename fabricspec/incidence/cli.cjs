'use strict'
// node cli.cjs viewer <physical.json> <out.json> [--groups groups.json] [--exclude-net N] [--seeds a,b] [--pins D|D+CE] [--clock-net N]
// node cli.cjs moves  <physical.json> <moves.json>
// groups.json: {"names":["port 1",...],"groups":[[cell,...],...],"pairs":[[1,2],...]} (1-based; pairs optional)
const fs=require('node:fs'),lib=require('./index.cjs')
const [cmd,phys,out,...rest]=process.argv.slice(2),opt=k=>{const i=rest.indexOf(k);return i<0?null:rest[i+1]}
if(!cmd||!phys)throw Error('usage: viewer <physical.json> <out.json> [options] | moves <physical.json> <moves.json>')
const model=lib.fromNextpnr(fs.readFileSync(phys))
if(cmd==='moves'){console.log(JSON.stringify(lib.checkMoves(model,JSON.parse(fs.readFileSync(out))),null,1));process.exit(0)}
const view=lib.toViewer(model);view.meta.source=require('node:path').basename(phys);const ex=(opt('--exclude-net')||'').split(',').filter(Boolean).map(Number)
const g=opt('--groups')&&JSON.parse(fs.readFileSync(opt('--groups')))
if(g){const meet=lib.meetings(model,g.groups,{excludeNets:ex}),ix=new Map(model.cells.name.map((n,i)=>[n,i]))
 const pairs=g.pairs||meet.pairs.filter(p=>p.exactPairCell).map(p=>p.groups)
 const firstTick=Math.min(...meet.pairs.filter(p=>p.exactPairCell).map(p=>p.exactPairCell.tick))
 view.ports=g.groups.map((cells,k)=>({k:k+1,name:(g.names||[])[k]||'group '+(k+1),cells:cells.map(n=>ix.get(n))}))
 view.lanes=pairs.map(([i,j])=>{const p=meet.pairs.find(q=>q.groups[0]===i&&q.groups[1]===j),c=p&&p.exactPairCell?ix.get(p.exactPairCell.cell):-1;return{i,j,common:[],parents:[],sinks:c>=0?[c]:[],span:0,meet:p&&p.exactPairCell?p.exactPairCell.tick:null}})
 view.meetings={firstPairTick:firstTick,pairs:meet.pairs.map(p=>({groups:p.groups,exact:p.exactPairCell&&p.exactPairCell.tick,first:p.first&&p.first.tick})),triples:meet.triples.map(t=>({groups:t.groups,exact:t.exactTripleCell&&t.exactTripleCell.tick,first:t.first&&t.first.tick}))}
 const solid=lib.mapToSolid(pairs);if(solid)view.solid=solid}
if(opt('--seeds')){const r=lib.reach(model,opt('--seeds').split(','),{pins:opt('--pins')||'D',clockNet:opt('--clock-net')==null?null:+opt('--clock-net')});view.reach={tick:r.tick.map(v=>v==null?-1:v),label:'Reach ('+(opt('--pins')||'D')+') from '+opt('--seeds')}}
fs.writeFileSync(out,JSON.stringify(view));console.log(out,model.meta.cells,'cells',view.solid?view.solid.solid:'no solid')
