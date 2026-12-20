// Offline review for a single edit at a specified prefix. This diagnostic
// reads a supplied snapshot. It never participates in the live route demo.
//
// Rows have the form [name, left, right, destination]. Replacement is a
// [left, right, destination] triple or null for deletion. Positions are
// strings. A hold is a conservative reason to investigate an edit.
export function review(rows, { occupied, inFlight = [] }, name, replacement) {
  const original = rows.find(row => row[0] === name)
  if (!original || new Set(rows.map(row => row[0])).size !== rows.length) {
    throw new Error('Expected a unique existing rule name')
  }
  if (replacement !== null && (!Array.isArray(replacement) || replacement.length !== 3)) {
    throw new Error('Expected three positions or null')
  }
  const seen = new Set(occupied)
  const before = original.slice(1)
  const versions = replacement === null ? [before] : [before, replacement]
  for (const [left, right] of versions) {
    for (const site of [left, right]) {
      if (seen.has(site)) return { verdict: 'NO', reason: 'prior receipt', site }
    }
  }

  // Work backwards from known debts. Record the first route to a debt
  // so that a developer can follow the affected supply to its receiver.
  const protectedBy = new Map()
  const queue = []
  function protect(site, witness) {
    if (protectedBy.has(site)) return
    protectedBy.set(site, witness)
    queue.push(site)
  }
  for (const site of inFlight) protect(site, { reason: 'issued delivery', site })
  for (const [receiver, left, right] of rows) {
    if (seen.has(left) === seen.has(right)) continue
    const site = seen.has(left) ? right : left
    protect(site, { reason: 'waiting receiver', receiver, site })
  }
  for (const site of queue) {
    for (const [rule, left, right, head] of rows) {
      if (head !== site) continue
      for (const input of [left, right]) protect(input, { rule, next: site })
    }
  }

  // A changed edge always leads to the proposed head. Starting from both
  // heads covers the suffix after the last changed edge of any affected path.
  for (const [, , head] of versions) {
    if (!protectedBy.has(head)) continue
    const path = []
    let site = head
    while (protectedBy.get(site).rule !== undefined) {
      const { rule, next } = protectedBy.get(site)
      path.push({ from: site, rule, to: next })
      site = next
    }
    return { verdict: 'NO', head, path, ...protectedBy.get(site) }
  }
  return { verdict: 'IF_THEN', reason: 'clear for this prefix' }
}
