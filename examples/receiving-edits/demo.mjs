import { run, explain } from './receipts.mjs'
import { build, inputs, routes } from './routes.mjs'

function demo(cache, reader, target) {
  const { events, first, boundaries } = run(build(), inputs(cache, reader, target))
  const decision = ['permit', 'block'].map(d => d + '/' + target).find(d => first.has(d))
  const sent = routes.filter(r => first.has('sent/' + r))
  if (!decision || sent.length !== 1) throw new Error('Expected one disposition and one delivery')
  console.log([cache, 'reader=' + reader, 'edit=' + target, decision, 'sent=' + sent[0]].join('  '))
  console.log('Events before the edit:', boundaries[0])
  for (const e of explain(events, first.get(decision).id)) {
    console.log(String(e.id).padStart(3), e.position, '<-', e.producer, e.parents.join(', '))
  }
}

const args = process.argv.slice(2)
if (!args.length) {
  demo('miss', 'print', 'print')
  demo('miss', 'print', 'archive')
} else if (args.length === 3) {
  demo(...args)
} else {
  throw new Error('Usage: node demo.mjs [hit|miss preview|print|archive|none print|archive]')
}
