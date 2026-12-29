'use strict'
// Device grounding. Read-only: builds nothing on a device and runs nothing on one.
// A frame describes a device from its published description: every part rests on claims,
// every claim carries the source page and the exact words it rests on, and derived figures
// name the claims they come from. A run is then laid on the frame and read against it.
// Verdicts: SAME, NOT_SAME, MAYBE (an operand is missing), and IF_THEN / NOT_SAME for a whole check.
const crypto = require('node:crypto')

const norm = s => String(s).replace(/\s+/g, ' ').trim()
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex')
const whole = list => list.some(r => r.verdict === 'NOT_SAME') ? 'NOT_SAME' : list.some(r => r.verdict === 'MAYBE') ? 'MAYBE' : 'IF_THEN'
// unit: the letters right after the first number ('64-bit' -> 'bit', '4096 KB' -> 'kb'), or '' when none.
const unit = v => { const m = /-?\d[\d,]*(\.\d+)?[ -]?([A-Za-z]*)/.exec(String(v)); return m ? m[2].toLowerCase() : '' }
const num = v => { const m = /-?\d[\d,]*(\.\d+)?/.exec(String(v)); return m ? Number(m[0].replace(/,/g, '')) : null }

// Quantities used by grounding. Reading comparison retains its existing parsing policy.
function quantity(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null
  const match = /^([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:[Ee][+-]?\d+)?)(?:[ -]?(bit|KB|MHz))?$/.exec(String(value).trim())
  if (!match) return null
  const n = Number(match[1].replace(/,/g, ''))
  return Number.isFinite(n) ? { n, unit: match[2] || '' } : null
}

function compareUnits(a, b) {
  if (a === b) return 'SAME'
  // Both measure information, but this reader has no scale-conversion contract.
  if ([a, b].every(u => u === 'bit' || u === 'KB')) return 'MAYBE'
  return 'NOT_SAME'
}

function compareQuantities(a, b) {
  if (!a || !b) return 'MAYBE'
  const units = compareUnits(a.unit, b.unit)
  return units === 'SAME' && a.n !== b.n ? 'NOT_SAME' : units
}

// Finite grammar of the documented example. Match the claimed field and its scope.
const countWords = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const fields = new Map([
  ['Clusters', /^The TOY-9 device contains (\w+) clusters\.?$/],
  ['Units per cluster', /^Each cluster includes (\w+) units and \w+ routers?\.?$/],
  ['Lanes per unit', /^Each unit holds (\d+) lanes and \d+ KB of local memory\.?$/],
  ['Memory interface', /^The memory interface is (\d+-bit)$/]
])
function readField(claim) {
  const quote = norm(claim.quote)
  const scope = /^Shared cache per (\d+)-bit channel$/.exec(claim.what)
  if (scope) {
    const m = /^(\d+ KB) of shared cache per (\d+)-bit channel$/.exec(quote)
    if (!m) return {}
    if (m[2] !== scope[1]) return { conflict: true }
    return { amount: quantity(m[1]), channelBits: Number(m[2]) }
  }
  const m = fields.get(claim.what)?.exec(quote)
  if (!m) return {}
  const word = countWords.indexOf(m[1])
  return { amount: quantity(word < 0 ? m[1] : word) }
}

function textPages(bytes) {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    if (text.startsWith('%PDF-') || /[\u0000-\u0008\u000e-\u001f]/.test(text)) return []
    return text.split('\f').map(norm)
  } catch { return [] }
}

// Avoid accepting a fragment starting or ending inside a word or a number.
function onPage(page, quote) {
  const escaped = quote.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp('(?<![\\w.])' + escaped + '(?!\\w|\\.\\d)').test(page)
}

function verifyQuotes(frame, source = {}) {
  const bytes = source?.bytes
  const identity = bytes == null || !frame.source?.sha256 ? 'MAYBE'
    : sha256(bytes) === frame.source.sha256 ? 'SAME' : 'NOT_SAME'
  const pages = identity === 'SAME' ? textPages(bytes) : []
  const claims = frame.claims.map(c => {
    const page = Number.isInteger(c.page) ? pages[c.page - 1] : undefined
    const quote = typeof c.quote === 'string' ? norm(c.quote) : ''
    const occurrence = !quote || page === undefined ? 'MAYBE' : onPage(page, quote) ? 'SAME' : 'NOT_SAME'
    let support = 'MAYBE'
    if (occurrence === 'SAME') {
      const field = readField(c)
      support = field.conflict ? 'NOT_SAME' : compareQuantities(field.amount, quantity(c.value))
    }
    const verdict = occurrence === 'SAME' ? support : occurrence
    const row = { id: c.id, verdict, occurrence, support }
    if (!quote) row.why = 'empty quote'
    else if (page === undefined) row.why = 'verified source page unavailable'
    else if (occurrence === 'NOT_SAME') row.why = 'quote not on page ' + c.page
    else if (support !== 'SAME') row.why = 'quoted field or value ' + support
    return row
  })
  return { verdict: whole([{ verdict: identity }, ...claims]), source: identity, claims }
}

// The fixture records counted objects and per-object rates in the property label.
const countUnits = new Map([
  ['Clusters', 'cluster'], ['Units per cluster', 'unit/cluster'], ['Units', 'unit'],
  ['Lanes per unit', 'lane/unit'], ['Lanes', 'lane']
])
function declaredQuantity(item) {
  const q = quantity(item.value)
  if (!q) return null
  if (!q.unit && countUnits.has(item.what)) return { n: q.n, unit: countUnits.get(item.what) }
  const channels = /^(\d+)-bit channels$/.exec(item.what)
  if (!q.unit && channels) return { n: q.n, unit: 'channel@' + channels[1] }
  const cache = /^Shared cache per (\d+)-bit channel$/.exec(item.what)
  if (q.unit === 'KB' && cache) return { n: q.n, unit: 'KB/channel@' + cache[1] }
  return q
}

// A bare 32 denotes bits per channel only in the documented channel-width formula.
// Without source bytes, all arithmetic is conditional on the supplied claims.
function channelWidth(d, frame, admitted) {
  const scope = /^(\d+)-bit channels$/.exec(d.what)
  if (!scope || d.op !== 'div' || d.of?.length !== 2 || Number(scope[1]) !== d.of[1]) return null
  const bus = frame.claims.find(c => c.id === d.of[0] && c.what === 'Memory interface')
  if (!bus || !admitted.has(bus.id)) return null
  for (const c of frame.claims) {
    if (!admitted.has(c.id)) continue
    const field = readField(c)
    if (field.channelBits === d.of[1] && compareQuantities(field.amount, quantity(c.value)) === 'SAME') {
      return { n: field.channelBits, unit: 'bit/channel@' + scope[1] }
    }
  }
  return null
}

function combine(op, a, b) {
  let n, resultUnit
  if (op === 'sum' || op === 'sub') {
    const verdict = compareUnits(a.unit, b.unit)
    if (verdict !== 'SAME') return { verdict }
    n = op === 'sum' ? a.n + b.n : a.n - b.n
    resultUnit = a.unit
  } else if (op === 'mul') {
    if (!a.unit || !b.unit) resultUnit = a.unit || b.unit
    else if (a.unit.endsWith('/' + b.unit)) resultUnit = a.unit.split('/')[0]
    else if (b.unit.endsWith('/' + a.unit)) resultUnit = b.unit.split('/')[0]
    else return { verdict: 'MAYBE' }
    n = a.n * b.n
  } else {
    if (b.n === 0) return { verdict: 'MAYBE' }
    if (!b.unit) resultUnit = a.unit
    else if (b.unit === a.unit) resultUnit = ''
    else if (b.unit.startsWith(a.unit + '/')) resultUnit = b.unit.split('/')[1]
    else return { verdict: 'MAYBE' }
    n = a.n / b.n
  }
  return Number.isFinite(n) ? { n, unit: resultUnit } : { verdict: 'MAYBE' }
}

function checkDerived(frame, source) {
  const evidence = source === undefined ? null : verifyQuotes(frame, source)
  const values = new Map()
  for (const [i, c] of frame.claims.entries()) {
    if (!evidence || evidence.claims[i].verdict === 'SAME') values.set(c.id, declaredQuantity(c))
  }
  const admitted = new Set(values.keys())
  const rows = []
  for (const d of frame.derived || []) {
    values.delete(d.id)
    if (!['sum', 'sub', 'mul', 'div'].includes(d.op)) {
      rows.push({ id: d.id, verdict: 'NOT_SAME', why: 'unknown operator' })
      continue
    }
    if (!Array.isArray(d.of) || !d.of.length) {
      rows.push({ id: d.id, verdict: 'MAYBE', why: 'no operands' })
      continue
    }
    const width = channelWidth(d, frame, admitted)
    if (!width && d.op === 'div' && /^\d+-bit channels$/.test(d.what) && typeof d.of[1] === 'number') {
      rows.push({ id: d.id, verdict: 'MAYBE', why: 'channel-width literal lacks a matching source claim' })
      continue
    }
    const xs = d.of.map((ref, i) => typeof ref === 'number'
      ? (i === 1 && width ? width : quantity(ref)) : values.get(ref))
    if (xs.some(x => !x)) {
      rows.push({ id: d.id, verdict: 'MAYBE', why: 'missing or unsupported operand' })
      continue
    }
    let result = xs[0]
    for (const x of xs.slice(1)) {
      result = combine(d.op, result, x)
      if (result.verdict) break
    }
    const verdict = result.verdict || compareQuantities(result, declaredQuantity(d))
    if (verdict === 'SAME') values.set(d.id, result)
    rows.push({ id: d.id, verdict, ...(result.n !== undefined && { value: result.n, unit: result.unit }) })
  }
  return { verdict: whole(evidence ? [evidence, ...rows] : rows), derived: rows,
    basis: evidence ? 'source' : 'conditional' }
}

// frame.sites: { "<site>": ["<kind>", ...] }. placements: [{ item, site, kind }].
// SAME: the site exists and holds that kind. NOT_SAME: it does not, or two items share it (whatever their kinds). MAYBE: no site given.
function placeOnFrame(frame, placements) {
  const taken = new Map(), rows = []
  for (const p of placements) {
    if (!p.site) { rows.push({ item: p.item, verdict: 'MAYBE', why: 'no site' }); continue }
    const kinds = frame.sites[p.site]
    if (!kinds) { rows.push({ item: p.item, verdict: 'NOT_SAME', why: 'no such site on the device: ' + p.site }); continue }
    if (!kinds.includes(p.kind)) { rows.push({ item: p.item, verdict: 'NOT_SAME', why: p.site + ' holds ' + kinds.join(', ') + ', not ' + p.kind }); continue }
    const k = p.site
    if (taken.has(k)) { rows.push({ item: p.item, verdict: 'NOT_SAME', why: 'site collision with ' + taken.get(k) }); continue }
    taken.set(k, p.item); rows.push({ item: p.item, verdict: 'SAME' })
  }
  return { verdict: whole(rows), placements: rows }
}

// readings: [{ claim, value, from }], what the device itself reports. A reading names the claim it answers.
// A claim the device does not report stays MAYBE; it is listed so the gap is named, never filled.
function compareReadings(frame, readings) {
  const by = new Map(frame.claims.map(c => [c.id, c])), rows = []
  for (const r of readings) {
    const c = by.get(r.claim)
    if (!c) { rows.push({ claim: r.claim, verdict: 'MAYBE', why: 'no such claim in the frame' }); continue }
    const a = num(c.value), b = num(r.value)
    const ua = unit(c.value), ub = unit(r.value), units = ua !== '' && ub !== '' && ua !== ub
    rows.push({ claim: r.claim, verdict: a == null || b == null || units ? 'MAYBE' : a === b ? 'SAME' : 'NOT_SAME', frame: c.value, device: r.value, from: r.from, ...(units ? { why: 'units differ: ' + ua + ', ' + ub } : {}) })
  }
  const asked = new Set(readings.map(r => r.claim))
  const unread = (frame.reportable || []).filter(id => !asked.has(id)).map(id => ({ claim: id, verdict: 'MAYBE', why: 'the device did not report it' }))
  return { verdict: whole(rows.concat(unread)), readings: rows, unread }
}

module.exports = { verifyQuotes, checkDerived, placeOnFrame, compareReadings, sha256 }
