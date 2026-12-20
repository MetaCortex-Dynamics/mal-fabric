import assert from 'node:assert/strict'
import { run } from './receipts.mjs'
import { review } from './review.mjs'

const rows = [
  ['render', 'document', 'document', 'image'],
  ['package', 'image', 'image', 'parcel'],
  ['acknowledge', 'reader', 'parcel', 'paid']
]
const request = { occupied: ['reader'] }
const remove = (program, state) => review(program, state, 'render', null)

// The same deletion was clear one event earlier.
assert.equal(remove(rows, { occupied: [] }).verdict, 'IF_THEN')
const hold = remove(rows, request)
assert.deepEqual(hold, {
  verdict: 'NO', reason: 'waiting receiver', receiver: 'acknowledge',
  site: 'parcel', head: 'image',
  path: [{ from: 'image', rule: 'package', to: 'parcel' }]
})
const batches = [['reader'], ['document']]
assert(run(rows, batches).first.has('paid'))
assert(!run(rows.slice(1), batches).first.has('paid'))
assert.equal(remove(rows, { occupied: ['document'] }).reason, 'prior receipt')
assert.equal(remove(rows, { occupied: [], inFlight: ['parcel'] }).reason, 'issued delivery')
assert.equal(review(rows, request, 'render', ['reader', 'document', 'new']).reason, 'prior receipt')

// A replacement can change the producer without changing payment.
// Both routes deliver a parcel. The earlier receipt chooses its founder.
const alternate = [
  ['alternate', 'document', 'document', 'draft'],
  ...rows
]
const replacement = ['document', 'document', 'parcel']
const changed = [['alternate', ...replacement], ...rows]
assert.equal(review(alternate, request, 'alternate', replacement).head, 'parcel')
function paidBy(program) {
  const { events, first } = run(program, batches)
  return events[first.get('paid').parents[1]].producer
}
assert.equal(paidBy(alternate), 'package')
assert.equal(paidBy(changed), 'alternate')
console.log('Deletion held:', hold)
console.log('Payment preserved, producer changed:', paidBy(alternate), '->', paidBy(changed))
