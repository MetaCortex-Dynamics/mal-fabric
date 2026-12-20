import assert from 'node:assert/strict'
import { run } from './receipts.mjs'
import { build, inputs } from './routes.mjs'

const rules = build()
const propose = target => run(rules, inputs('miss', 'print', target))
const print = propose('print')
const archive = propose('archive')
const prefix = r => r.events.slice(0, r.boundaries[0])
assert.deepEqual(prefix(print), prefix(archive))
assert(print.first.has('block/print') && archive.first.has('permit/archive'))

// Removing a downstream duty makes an earlier payable receipt disappear.
const old = inputs('miss', 'preview', 'print')
const broken = rules.filter(([name]) => name !== 'protect print via preview')
broken.push(['unearned clearance', 'waiting/preview', 'waiting/preview', 'free/preview'])
const fault = run(broken, old)
assert(run(rules, old).first.has('paid/preview'))
assert(fault.first.has('waiting/preview') && fault.first.has('sent/print'))
assert(!fault.first.has('paid/preview'))

const [start, edit] = inputs('miss', 'none', 'archive')
// Bypassing the deferred reply lets an already used body be redirected.
const early = run(rules, [[...start, 'reply'], edit])
assert(early.first.get('body').id < early.boundaries[0])
assert(early.first.has('permit/archive'))
// An absent input cannot be used to infer clearance.
const waiting = run(rules, [start.filter(p => p !== 'select/none'), edit])
assert(!waiting.first.has('release'))
// The grammar requires one command. Two different commands can both pay.
const double = run(rules, [start, edit, ['edit/print']])
assert(double.first.has('sent/print') && double.first.has('sent/archive'))
// The same occurrence value cannot authenticate its producer.
const forged = run(rules, [['document', 'renderer', 'permit/print']])
assert(forged.first.has('sent/print') && !forged.first.has('reader'))
// A repeated command can be hidden by a previously filled position.
const replay = run(rules, [start, edit, edit])
assert.equal(replay.events.filter(e => e.position === 'edit/archive').length, 2)
assert.equal(replay.events.filter(e => e.position === 'sent/archive').length, 1)
console.log('Matching prefix and six negative controls reproduced')
