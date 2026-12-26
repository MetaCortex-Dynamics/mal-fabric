'use strict'
// Device grounding on the made-up TOY-9 example, with one control per check that must refuse.
const a = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), g = require('./index.cjs')
const ex = f => path.join(__dirname, 'example', f)
const bytes = fs.readFileSync(ex('source.txt')), pages = bytes.toString('utf8').split('\f')
const frame = JSON.parse(fs.readFileSync(ex('frame.json'))), run = JSON.parse(fs.readFileSync(ex('run.json')))
const clone = o => JSON.parse(JSON.stringify(o))

// D: every claim's words are on the page it names, in the source bytes the frame names
const q = g.verifyQuotes(frame, { bytes, pages })
a.equal(q.verdict, 'IF_THEN'); a.equal(q.source, 'SAME'); a.equal(q.claims.filter(c => c.verdict === 'SAME').length, 5)
{ const f = clone(frame); f.claims[0].quote = 'The TOY-9 device contains four clusters.'; a.equal(g.verifyQuotes(f, { bytes, pages }).verdict, 'NOT_SAME') }
{ const f = clone(frame); f.claims[2].page = 2; a.equal(g.verifyQuotes(f, { bytes, pages }).claims[2].verdict, 'NOT_SAME') }
a.equal(g.verifyQuotes(frame, { bytes: Buffer.concat([bytes, Buffer.from(' ')]), pages }).verdict, 'NOT_SAME')
a.equal(g.verifyQuotes(frame, { pages }).source, 'MAYBE')
a.equal(g.verifyQuotes(frame, { pages }).verdict, 'MAYBE')

// derived figures follow from the claims they name
const d = g.checkDerived(frame)
a.equal(d.verdict, 'IF_THEN'); a.deepEqual(d.derived.map(r => r.value), [9, 36, 2, 64])
{ const f = clone(frame); f.derived[1].value = '32'; a.equal(g.checkDerived(f).verdict, 'NOT_SAME') }
{ const f = clone(frame); f.derived[0].of = ['clusters', 'absent']; const r = g.checkDerived(f); a.equal(r.derived[0].verdict, 'MAYBE'); a.equal(r.verdict, 'MAYBE') }

// R: a run lands only on sites the frame has, one item per site
const p = g.placeOnFrame(frame, run.placements)
a.equal(p.verdict, 'IF_THEN')
a.equal(g.placeOnFrame(frame, [{ item: 'x', site: 'C3/U0', kind: 'unit' }]).verdict, 'NOT_SAME')
a.equal(g.placeOnFrame(frame, [{ item: 'x', site: 'C0/R', kind: 'unit' }]).verdict, 'NOT_SAME')
a.equal(g.placeOnFrame(frame, [{ item: 'x', site: 'C0/U0', kind: 'unit' }, { item: 'y', site: 'C0/U0', kind: 'unit' }]).placements[1].verdict, 'NOT_SAME')
a.equal(g.placeOnFrame(frame, [{ item: 'x', kind: 'unit' }]).verdict, 'MAYBE')

// C: what the device reports against the frame; what it does not report stays MAYBE
const r = g.compareReadings(frame, run.readings)
a.equal(r.readings[0].verdict, 'SAME'); a.equal(r.unread.length, 1); a.equal(r.unread[0].claim, 'clusters'); a.equal(r.verdict, 'MAYBE')
a.equal(g.compareReadings(frame, run.readings.concat([{ claim: 'clusters', value: '3', from: 'device query' }])).verdict, 'IF_THEN')
a.equal(g.compareReadings({ claims: [{ id: 'bus', value: '64-bit' }] }, [{ claim: 'bus', value: '64 bytes' }]).verdict, 'MAYBE')
a.equal(g.compareReadings({ claims: [{ id: 'l2', value: '4096 KB' }] }, [{ claim: 'l2', value: '4096' }]).verdict, 'IF_THEN')
a.equal(g.placeOnFrame({ sites: { S: ['unit', 'router'] } }, [{ item: 'a', site: 'S', kind: 'unit' }, { item: 'b', site: 'S', kind: 'router' }]).verdict, 'NOT_SAME')
a.equal(g.compareReadings(frame, [{ claim: 'bus', value: '128', from: 'device query' }, { claim: 'clusters', value: 3 }]).verdict, 'NOT_SAME')

console.log('IF_THEN · device grounding: quotes, derived figures, placement, readings (TOY-9)')
