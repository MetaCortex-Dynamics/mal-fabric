'use strict'

// Two customers are waiting for a batch of three identical parts.
// Keep a single saved cut and compare both possible deliveries.
const assert = require('node:assert/strict')
const sdk = require('./sdk.cjs')

async function main() {
  const finishes = ['a', 'b', 'c'].map(finish => ({ finish }))
  const base = await sdk.allocation({ mode: 'joint', value: 'part' }, finishes)
  assert.deepEqual(base.possible, ['left', 'right'])

  async function deliver(side) {
    const run = await sdk.allocationResume(base.checkpoint, [
      { join: [side, 'a', 'b', 'c'] }
    ])
    const proof = await sdk.allocationTrace(run.checkpoint, run.successorEvent)
    const check = await sdk.allocationVerify(run.checkpoint, proof)
    assert.equal(check.verdict, 'IF_THEN')
    assert.equal(check.receipt, run.receipt)
    const join = proof.witnesses.find(w => w.HOW.kind === 'join')
    assert.equal(join.WHENCE.WHERE, side)
    console.log('Served', side, 'pending', run.pending, 'receipt', run.receipt)
    console.log('Ordered inputs', join.WHENCE.WHICH.ordered)
    return run
  }

  const left = await deliver('left')
  const right = await deliver('right')
  assert.deepEqual(left.root, right.root)
  assert.notDeepEqual(left.pending, right.pending)
  assert.notEqual(left.receipt, right.receipt)
  assert.deepEqual(base.pending, ['left', 'right'])

  const split = await sdk.allocation({ mode: 'partial', value: 'part' }, [
    ...finishes, { take: ['left', 'a'] }, { take: ['right', 'b'] }
  ])
  assert.equal(split.allocation, 'NOT-SAME')
  assert.deepEqual(split.ready, ['c'])
  assert.deepEqual(split.possible, [])
  console.log('First split at event', split.splitAt, 'unassigned', split.ready)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
