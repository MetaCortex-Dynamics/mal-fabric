'use strict'

// Read archived data only. The recorded procedures are never evaluated.
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { createHash } = require('node:crypto')
const sdk = require('../../fabricspec/sdk.cjs')
const read = file => readFileSync(join(__dirname, file))
const json = file => JSON.parse(read(file))
const sorted = numbers => [...numbers].sort((a, b) => a - b)
const faceSet = faces => faces.map(face => sorted(face).join('-')).sort()

function canvas(file, count) {
  const { schema, wires } = json('canvas/' + file)
  assert.equal(schema, 'fabricspec.tang.compose/1')
  assert.equal(wires.length, count)
  const sources = new Map(wires.map(([source, target]) => [target, source]))
  assert.equal(sources.size, count, 'Each target needs a single driver')
  return sources
}

function diamond() {
  const [open, ...controls] = json('a/diamond.json')
  // Move the common joint from receivers 0 and 1 to receivers 2 and 3.
  const after = open.vacancies.map((n, i) => n + (i < 2 ? 1 : -1))
  assert.deepEqual(after, open.after)
  const total = xs => xs.reduce((a, b) => a + b, 0)
  assert.equal(total(after), total(open.vacancies))
  assert.deepEqual([open.priorTraces, open.afterTraces], [6, 6])
  assert.deepEqual(controls.map(c => c.outcome),
    ['duplicate refused', 'no free slot', 'founding joint refused'])
  for (const c of [open, ...controls]) assert.equal(c.restored, 'IF_THEN')
  console.log('A · examiner fixture, vacancies', open.vacancies, '→', after)
}

function receiver() {
  const { before, ops, after, occupied, fit } = json('b/pairings.json')
  const next = new Map(before)
  for (const [i, step] of ops.entries()) {
    const [a, b] = step.ends
    if (step.op === 'fits_pair') {
      assert.equal(step.result, 'IF_THEN')
      assert(!next.has(a) && ![...next.values()].includes(b))
    } else {
      assert.equal(step.op, 'pair')
      assert.deepEqual(step.ends, ops[i - 1].ends)
      next.set(a, b)
    }
  }
  assert.deepEqual(next, new Map(after))
  const walk = [occupied[0]]
  for (let i = 0; i < 5; ++i) walk.push(next.get(walk.at(-1)))
  assert.equal(walk.at(-1), walk[0])
  assert.deepEqual(new Set(walk), new Set(occupied))
  assert.equal(occupied[fit.slot], 'e4')
  assert.equal(fit.result, 'NO')
  console.log('B ·', walk.join(' → '), '· loose end at occupied slot', fit.slot, fit.result)
}

function construction(board) {
  const { actions, board: routes } = json('c/construction.json')
  const { chi, psi, common, increments, each_chi: steps } = json('c/comparison.json')
  assert.equal(actions.length, 464)
  assert.equal(routes.length, board.size)
  assert.deepEqual(new Map(routes.map(([from, to]) => [to, from])), board)

  // Recover the three receivers of each triangular figure from joint endpoints.
  const joints = new Map()
  const faces = []
  for (const [op, id, ...args] of actions) {
    if (op === 'corridor') joints.set(id, args.map(p => Number(p.slice(1))))
    if (op !== 'figure' || !id.startsWith('T')) continue
    assert.equal(id, 'T' + faces.length)
    const endpoints = args.flatMap(j => joints.get(j))
    const vertices = [...new Set(endpoints)]
    assert.equal(vertices.length, 3)
    for (const v of vertices) assert.equal(endpoints.filter(x => x === v).length, 2)
    faces.push(sorted(vertices))
  }
  assert.equal(joints.size, 30)
  assert.equal(faces.length, 20)
  assert.deepEqual(faces, chi)
  assert.equal(steps.length, 8)
  assert.equal(increments.length, 4)
  assert.deepEqual(chi.slice(0, 4), psi.slice(0, 4))
  for (const [i, step] of steps.entries()) {
    const start = 4 + 2 * i
    assert.deepEqual(step.F.map(sorted), faces.slice(start, start + 2))
    if (i) assert.deepEqual(step.in, steps[i - 1].out)
  }
  assert.deepEqual(steps.slice(-2).map(s => s.test), [[3, true], [1, false]])
  for (const [i, increment] of increments.entries()) {
    const start = 4 + 4 * i
    const renamed = faces.slice(start, start + 4).map(f => f.map(v => common[v]))
    assert.deepEqual(faceSet(renamed), faceSet(increment))
    assert.deepEqual(faceSet(increment), faceSet(psi.slice(start, start + 4)))
  }
  console.log('C · 20 triangles · four paired increments match under the recorded renaming')
  return faces.slice(4)
}

// New SDK illustration. Each recorded face arrives as an input. Joining two
// produces a step receipt. Joining two adjacent steps produces one group.
async function receipts(faces) {
  const inputs = faces.map(f => 'face_' + f.join('_'))
  const rules = []
  for (let i = 0; i < 8; i++) {
    rules.push(['seat_' + i, inputs[2*i], inputs[2*i + 1], 'step_' + i])
    if (i % 2) rules.push(['join_' + i, 'step_' + (i - 1), 'step_' + i, 'group_' + ((i - 1) / 2)])
  }
  const cut = await sdk.run({
    purpose: 'Group recorded triangle receipts', rules, batches: [inputs.slice(0, -1)]
  })
  assert.equal(cut.verdict, 'IF_THEN')
  assert(cut.pending.some(p => p.needs === inputs.at(-1)))
  assert(!cut.events.some(e => e.position === 'group_3'))
  const done = await sdk.resume(cut.checkpoint, [inputs.at(-1)])
  assert.deepEqual(done.pending, [])
  const groups = done.events.filter(e => e.position.startsWith('group_'))
  assert.deepEqual(groups.map(e => e.position), ['group_0', 'group_1', 'group_2', 'group_3'])
  for (const group of groups) {
    const proof = await sdk.trace(done.program, group.id)
    assert.equal((await sdk.verify(done.checkpoint, proof)).verdict, 'IF_THEN')
  }
  console.log('SDK · pending', inputs.at(-1), '→ four verified group receipts')
}

async function main() {
  for (const { file, sha256 } of json('sources.json')) {
    assert.equal(createHash('sha256').update(read(file)).digest('hex'), sha256, file)
  }
  const carrier = canvas('program.json', 596)
  const board = canvas('system.json', 18)
  assert.equal(carrier.get('reply_5'), 'receipt_25_5')
  assert.equal(board.get('core_clk'), 'pin_clk')
  console.log('Canvas ·', carrier.size, 'carrier targets and', board.size, 'board targets')
  diamond()
  receiver()
  await receipts(construction(board))
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
