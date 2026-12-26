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

// source: { bytes (Buffer), pages: [text of page 1, page 2, ...] }. The frame names the sha256 it was read from.
function verifyQuotes(frame, source) {
  const shaOk = source.bytes ? sha256(source.bytes) === frame.source.sha256 : null
  const claims = frame.claims.map(c => {
    const page = source.pages[c.page - 1]
    if (page == null) return { id: c.id, verdict: 'MAYBE', why: 'page ' + c.page + ' not in the source' }
    return norm(page).includes(norm(c.quote)) ? { id: c.id, verdict: 'SAME' } : { id: c.id, verdict: 'NOT_SAME', why: 'quote not on page ' + c.page }
  })
  const rows = shaOk === false ? [{ id: 'source', verdict: 'NOT_SAME', why: 'sha256 of the source is not the one the frame names' }, ...claims]
    : shaOk == null ? [{ id: 'source', verdict: 'MAYBE', why: 'no source bytes given' }, ...claims] : claims
  return { verdict: whole(rows), source: shaOk == null ? 'MAYBE' : shaOk ? 'SAME' : 'NOT_SAME', claims }
}

// derived: { id, value, op: 'mul' | 'div' | 'sub' | 'sum', of: [claim id | derived id | number, ...] }
function checkDerived(frame) {
  const val = new Map(frame.claims.map(c => [c.id, num(c.value)]))
  const rows = []
  for (const d of frame.derived || []) {
    const xs = d.of.map(o => typeof o === 'number' ? o : val.get(o))
    if (xs.some(x => x == null)) { rows.push({ id: d.id, verdict: 'MAYBE', why: 'operand missing: ' + d.of.filter((o, i) => xs[i] == null).join(', ') }); continue }
    const r = d.op === 'mul' ? xs.reduce((a, b) => a * b) : d.op === 'div' ? xs.reduce((a, b) => a / b) : d.op === 'sub' ? xs.reduce((a, b) => a - b) : xs.reduce((a, b) => a + b)
    val.set(d.id, r)
    rows.push({ id: d.id, verdict: r === num(d.value) ? 'SAME' : 'NOT_SAME', value: r })
  }
  return { verdict: whole(rows), derived: rows }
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
