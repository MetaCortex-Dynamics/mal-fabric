'use strict'
const lib = require('./index.cjs')

// The CLI and the browser build the complete export from the same meeting records.
function buildViewer(model, source, g, {excludeNets = [], seeds = [], pins = 'D', clockNet = null} = {}) {
 const view = lib.toViewer(model)
 view.meta.source = source
 if (g) {
  const index = new Map(model.cells.name.map((name, id) => [name, id]))
  const owner = new Map()
  view.ports = g.groups.map((group, k) => {
   const cells = group.map(seed => {
    const id = typeof seed === 'number' ? seed : index.get(seed)
    if (!Number.isInteger(id) || id < 0 || id >= model.cells.name.length) {
     throw Error('unknown source cell ' + seed)
    }
    if (owner.has(id) && owner.get(id) !== k) {
     throw Error('shared source cell across groups: ' + model.cells.name[id])
    }
    owner.set(id, k)
    return id
   })
   return {k:k+1, name:(g.names || [])[k] || 'group ' + (k+1), cells}
  })
  const meet = lib.meetings(model, view.ports.map(port => port.cells), {excludeNets})
  const exact = meet.pairs.filter(pair => pair.exactPairCell)
  view.lanes = exact.map(({groups:[i,j], exactPairCell:{cell,tick}}) => {
   if (!index.has(cell)) throw Error('unresolved receiving cell ' + cell)
   return {i, j, common:[], parents:[], sinks:[index.get(cell)], span:0, meet:tick}
  })
  view.meetings = {
   firstPairTick: exact.length ? Math.min(...view.lanes.map(lane => lane.meet)) : null,
   pairs: meet.pairs.map(p => ({groups:p.groups, exact:p.exactPairCell && p.exactPairCell.tick, first:p.first && p.first.tick})),
   triples: meet.triples.map(t => ({groups:t.groups, exact:t.exactTripleCell && t.exactTripleCell.tick, first:t.first && t.first.tick}))
  }
  const pairs = exact.map(pair => pair.groups)
  // mapToSolid infers the vertex count from edge labels. Include isolated declared groups in the decision.
  if (pairs.length && new Set(pairs.flat()).size === view.ports.length) {
   const solid = lib.mapToSolid(pairs)
   if (solid) view.solid = solid
  }
 }
 if (seeds.length) {
  const reading = lib.reach(model, seeds, {pins, clockNet})
  view.reach = {tick:reading.tick.map(t => t == null ? -1 : t), label:'Reach (' + pins + ') from ' + seeds.join(',')}
 }
 return view
}
module.exports = {buildViewer}
