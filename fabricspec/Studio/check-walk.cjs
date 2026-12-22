'use strict'

const { a, click, read, el, env } = require('./test-panel.cjs')
const { actions } = require('../../examples/agent-walk/c/construction.json')
const { chi, each_chi: steps } = require('../../examples/agent-walk/c/comparison.json')
const metrics = () => el.walkMetrics.innerHTML.match(/\d+/g).map(Number)
const seek = value => el.walkSeek.oninput({target:{value}})
const mode = value => el.walkMode.onchange({target:{value}})
const art = () => el.walkArt.innerHTML
const guides = () => art().match(/<line [^>]*stroke-dasharray="3 6"[^>]*>/g)
const focus = value => el.walkReceiver.onchange({target:{value}})

async function test() {
  await env.check.ready
  const before = env.check.finite()
  await click('walkTab')
  a.equal(el.studioMain.hidden, true)
  a.deepEqual(metrics(), [6,9,4])
  a.match(read('walkText'), /def χ/)
  await click('walkReset')
  a.deepEqual(metrics(), [2,1,0])
  await click('walkNext')
  a.deepEqual(metrics(), [3,3,1])
  await click('walkPrev')
  a.equal(el.walkPrev.disabled, true)

  let visited = 0
  for (const [name, sizes] of Object.entries({
    Canvas:[8,596,18], A:[3,3,3,3], B:[6], C:[12,5,464]
  })) {
    await click('walk'+name)
    for (const [id,size] of sizes.entries()) {
      mode(id)
      a.equal(el.walkSeek.max, size-1)
      for (let n=0; n<size; n++) {
        seek(n)
        a.doesNotMatch(art() + read('walkMove') + read('walkWhy'), /NaN|undefined|Infinity/)
        a.equal(read('walkCount'), (n+1)+' / '+size)
        a.equal(el.walkNext.disabled, n === size-1)
        if (name === 'C' && id === 2) {
          const prefix = actions.slice(0,n+1)
          const count = type => prefix.filter(x => x[0] === type).length
          a.deepEqual(metrics(), [count('ring'),count('corridor'),
            prefix.filter(x => x[0] === 'figure' && /^T/.test(x[1])).length])
          a.equal(read('walkMove'), actions[n].join('  '))
        }
        if (name === 'Canvas' && id) {
          const file = id === 1 ? 'program' : 'system'
          const pair = require('../../examples/agent-walk/canvas/'+file+'.json').wires[n]
          a.equal(read('walkMove').split('\n')[1], pair.join(' → '))
        }
        visited++
      }
    }
  }
  mode(0)
  for (const [i, tick] of steps.entries()) {
    seek(3+i)
    const n = 6+2*i
    a.equal(metrics()[2], n)
    for (const face of tick.F) a(read('walkMove').includes(face.map(x => 'P'+x).join(' · ')))
    a.equal(el.walkCompare.hidden, i%2 === 0)
    if (i%2 === 0) continue
    const shape = metrics()
    focus(6)
    const shot = art()
    const mesh = guides()
    a.equal(mesh.length, 30)
    await click('walkCompare')
    a.deepEqual(guides(), mesh, 'Changing receiver labels must preserve the projected guide edges')
    a.equal(el.walkReceiver.value, '7')
    a.equal(el.walkSeek.value, (i+1)/2)
    a.deepEqual(metrics(), shape)
    await click('walkCompare')
    a.equal(art(), shot)
    focus(-1)
  }
  for (let i=0; i<12; i++) {
    focus(i)
    a.equal(chi.filter(f => f.includes(i)).length,5)
    a.match(read('walkLocal'), /5 joints · 5 triangles/)
  }
  const prior = art()
  await click('walkRight')
  a.notEqual(art(),prior)
  mode(1)
  a.match(read('walkMove'),/P5   1 open/)
  await click('walkA')
  seek(1)
  a.deepEqual(metrics(),[4,10,1])
  a.match(art(),/3 open/)
  for (const [i, outcome] of ['duplicate refused','no free slot','founding joint refused'].entries()) {
    mode(i+1)
    seek(1)
    a.equal(read('walkMove'),outcome)
    a.equal(metrics()[2],0)
    seek(2)
    a.match(read('walkMove'),/IF_THEN/)
  }
  await click('walkB')
  const pairs = [3,3,4,4,5,5]
  for (const [i,n] of pairs.entries()) {
    seek(i)
    a.deepEqual(metrics(),[5,n,Number(n===5)])
  }
  a.match(read('walkMove'),/slot 4.*NO/)
  let tick
  env.setInterval = fn => { tick = fn; return 1 }
  env.clearInterval = () => { tick = null }
  await click('walkPlay')
  a.equal(el.walkSeek.value,0)
  for (let i=0; i<5; i++) tick()
  a.equal(tick,null)
  await click('walkPlay')
  await click('walkExit')
  a.equal(tick,null)
  a.equal(el.studioMain.hidden,false)
  a.equal(env.check.finite(),before)
  console.log('IF_THEN ·',visited,'agent walk positions, aligned comparisons, controls and draft isolation')
}
test().catch(err => { console.error(err);process.exitCode=1 })
