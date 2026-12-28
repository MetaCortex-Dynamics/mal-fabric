'use strict'
// node cli.cjs viewer <physical.json> <out.json> [--groups groups.json] [--exclude-net N] [--seeds a,b] [--pins D|D+CE] [--clock-net N]
// node cli.cjs moves  <physical.json> <moves.json>
// groups.json supplies source groups and optional names. Legacy pairs have no effect.
const fs=require('node:fs'),lib=require('./index.cjs')
const [cmd,phys,out,...rest]=process.argv.slice(2),opt=k=>{const i=rest.indexOf(k);return i<0?null:rest[i+1]}
if(!cmd||!phys)throw Error('usage: viewer <physical.json> <out.json> [options] | moves <physical.json> <moves.json>')
const model=lib.fromNextpnr(fs.readFileSync(phys))
if(cmd==='moves'){console.log(JSON.stringify(lib.checkMoves(model,JSON.parse(fs.readFileSync(out))),null,1));process.exit(0)}
const {buildViewer} = require('./projection.cjs')
const groups = opt('--groups') && JSON.parse(fs.readFileSync(opt('--groups')))
const view = buildViewer(model, require('node:path').basename(phys), groups, {
 excludeNets:(opt('--exclude-net') || '').split(',').filter(Boolean).map(Number),
 seeds:opt('--seeds') ? opt('--seeds').split(',') : [],
 pins:opt('--pins') || 'D',
 clockNet:opt('--clock-net') == null ? null : Number(opt('--clock-net'))
})
fs.writeFileSync(out,JSON.stringify(view));console.log(out,model.meta.cells,'cells',view.solid?view.solid.solid:'no solid')
