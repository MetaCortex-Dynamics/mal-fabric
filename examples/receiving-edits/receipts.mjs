// A pair rule fires once. The first occurrence at a position fills its roles.
// Later producers remain in the history even when their output is identical.
export function run(rules, batches, reverse = false) {
  const events = []
  const first = new Map()
  const used = new Set()
  const boundaries = []

  function emit(producer, position, parents) {
    const event = Object.freeze({
      id: events.length, producer, position, parents: Object.freeze(parents)
    })
    if (!first.has(position)) first.set(position, event)
    events.push(event)
  }

  const order = reverse ? [...rules].reverse() : rules
  for (const batch of batches) {
    for (const position of batch) emit('input', position, [])
    let before
    do {
      before = events.length
      for (const [name, left, right, output] of order) {
        if (used.has(name) || !first.has(left) || !first.has(right)) continue
        used.add(name)
        emit(name, output, [first.get(left).id, first.get(right).id])
      }
    } while (events.length !== before)
    boundaries.push(events.length)
  }
  return { events, first, boundaries }
}

// Traverse the recorded parents, including both roles of a repeated input.
export function explain(events, id) {
  const selected = new Set()
  function visit(index) {
    if (selected.has(index)) return
    if (!events[index]) throw new RangeError('Missing occurrence ' + index)
    selected.add(index)
    for (const parent of events[index].parents) {
      if (parent >= index) throw new RangeError('Parent must precede its use')
      visit(parent)
    }
  }
  visit(id)
  return events.filter(event => selected.has(event.id))
}
