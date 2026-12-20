import assert from 'node:assert/strict'
import { run, explain } from './receipts.mjs'
import { build, inputs } from './routes.mjs'

// Rebuild every firing order independently of run(). State includes each
// fired action and the first founder at every position. Two schedules with
// different founders cannot be merged just because the output values match.
function enumerate(rules, sources, expected) {
  const actions = sources.map(s => ['input/' + s, null, null, s]).concat(rules)
  const bits = actions.map((_, i) => 1n << BigInt(i))
  const visited = new Map()
  let transitions = 0

  function visit(mask, first) {
    // Only multiply produced positions need an explicit founder in the key.
    const key = [mask, ...shared.map(site => first.get(site) ?? -1)].join(',')
    if (visited.has(key)) return visited.get(key)
    let paths = 0n
    for (const [i, [name, left, right, site]] of actions.entries()) {
      if (mask & bits[i]) continue
      if (left !== null && (!first.has(left) || !first.has(right))) continue
      const founder = s => actions[first.get(s)][0]
      if (site.startsWith('permit/')) {
        assert.equal(site, expected.decision)
        assert(!first.has('body'))
        assert(first.has('pending') && !first.has('reply'))
      }
      if (site === 'release') assert(first.has(expected.decision))
      if (site.startsWith('sent/')) assert.equal(site, expected.delivery)
      if (name === 'finish request') {
        assert.equal(founder(left), 'request')
        assert.equal(founder(right), 'reply')
      }
      if (name === 'claim body') {
        assert.equal(founder(left), expected.founder)
        assert.equal(founder(right), expected.founder)
      }
      if (site.startsWith('paid/')) {
        assert.equal(founder(left), 'read preview')
        assert.equal(founder(right), 'forward preview')
      }
      const next = new Map(first)
      if (!next.has(site)) next.set(site, i)
      transitions++
      paths += visit(mask | bits[i], next)
    }
    if (paths === 0n) {
      const matches = prefix => [...first.keys()].filter(p => p.startsWith(prefix))
      assert.deepEqual(matches('sent/'), [expected.delivery])
      assert.deepEqual(matches('paid/'), expected.payments)
      assert.deepEqual([...matches('permit/'), ...matches('block/')], [expected.decision])
      assert(mask & bits[finish])
      assert.equal(actions[first.get('rendered')][0], expected.founder)
      paths = 1n
    }
    visited.set(key, paths)
    return paths
  }

  const outputs = actions.map(row => row[3])
  const shared = [...new Set(outputs.filter((v, j) => outputs.indexOf(v) !== j))]
  const finish = actions.findIndex(row => row[0] === 'finish request')
  assert(finish >= 0)
  const paths = visit(0n, new Map())
  return { paths, states: visited.size, transitions }
}

// Derive the expected choice from the contract, without consulting the rules.
function contract(cache, reader, target) {
  const touched = cache === 'hit'
  const paidBefore = reader === 'preview'
  const paidAfter = reader === target
  const change = !touched && paidBefore === paidAfter
  return {
    decision: (change ? 'permit/' : 'block/') + target,
    delivery: 'sent/' + (change ? target : 'preview'),
    payments: paidBefore ? ['paid/preview'] : [],
    founder: touched ? 'cache hit' : 'finish request'
  }
}

const rules = build()
assert.equal(new Set(rules.map(row => row[0])).size, rules.length)
let paths = 0n, states = 0, transitions = 0, fixtures = 0, permits = 0
for (const cache of ['hit', 'miss']) {
  for (const reader of ['preview', 'print', 'archive', 'none']) {
    for (const target of ['print', 'archive']) {
      const batches = inputs(cache, reader, target)
      const expected = contract(cache, reader, target)
      const result = enumerate(rules, batches.flat(), expected)
      paths += result.paths
      states += result.states
      transitions += result.transitions
      fixtures++
      if (expected.decision.startsWith('permit/')) permits++
      for (const reverse of [false, true]) {
        const { first, events } = run(rules, batches, reverse)
        const select = prefix => events.map(e => e.position).filter(p => p.startsWith(prefix))
        assert.deepEqual(select('sent/'), [expected.delivery])
        assert.deepEqual(select('paid/'), expected.payments)
        assert.deepEqual([...select('permit/'), ...select('block/')], [expected.decision])
        const body = first.get('body')
        const origin = first.get('rendered')
        assert.equal(origin.producer, expected.founder)
        assert.deepEqual(body.parents, [origin.id, origin.id])
        assert.equal(select('rendered').length, cache === 'hit' ? 2 : 1)
        // Reconstruct actual input roles independent of the runner's first map.
        for (const e of events) {
          if (e.producer === 'input') continue
          const [, a, b, output] = rules.find(row => row[0] === e.producer)
          assert.equal(e.position, output)
          for (const [j, site] of [a, b].entries()) {
            const index = events.findIndex(p => p.position === site)
            assert(index >= 0 && index < e.id)
            assert.equal(e.parents[j], index)
          }
        }
        const trace = explain(events, first.get(expected.decision).id)
        assert(trace.some(e => e.position === 'edit/' + target))
      }
    }
  }
}
assert.equal(fixtures, 16)
assert.equal(permits, 4)
console.log('Fixtures', fixtures, 'permits', permits, 'blocks', fixtures - permits)
console.log('States', states, 'transitions', transitions, 'maximal orders', String(paths))
