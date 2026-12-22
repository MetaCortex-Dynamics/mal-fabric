'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const cp = require('node:child_process')
const sdk = require('./sdk.cjs')

async function main() {
  const studio = path.join(__dirname, 'Studio')
  cp.execFileSync(process.execPath, [path.join(studio, 'build-receiving.cjs'), '--check'], {stdio:'inherit'})
  for (const [directory, op, format] of [
    ['interrupted-receiving', 'job', 'fabric-opening/1'],
    ['receiving-chain', 'chain', 'fabric-postings/1']
  ]) {
    const root = path.join(studio, directory)
    const direct = require(path.join(root, 'agent.cjs')).dispatch
    const probes = require(path.join(root, 'probe.cjs'))
    for (const options of Object.values(probes)) {
      const request = {v:2, op, ...options}
      const result = await sdk.dispatch(request)
      assert.deepEqual(result, await direct(request))
      assert.equal(result.verdict, 'IF_THEN')
      assert.equal(result.checkpoint.format, format)
      assert.equal((await sdk.receivingVerify(result.checkpoint)).verdict, 'IF_THEN')
      const edited = structuredClone(result.checkpoint)
      edited.receipt = 'changed'
      assert.equal((await sdk.receivingVerify(edited)).verdict, 'NO')
      const trace = await sdk.receivingTrace(result.checkpoint, result.checkpoint.result.nodes[0].id)
      assert.equal(trace.verdict, 'IF_THEN')
    }
    cp.execFileSync(process.execPath, ['ui-test.cjs'], {cwd:root,stdio:'inherit'})
  }
  for (const op of ['interruptedReceiving','receivingChain']) {
    assert.equal((await sdk.dispatch({v:2,op,options:{actions:[]}})).verdict,'IF_THEN')
    assert.equal((await sdk.dispatch({v:2,op,options:{op:'describe'}})).verdict,'NO')
  }
  const cut = await sdk.receivingChain({actions:['left','left','right','right']})
  const next = await sdk.receivingAct(cut.checkpoint,'take:2')
  const result = await sdk.receivingAct(next.checkpoint,'drain')
  assert.equal(result.checkpoint.result.membership,'IF_THEN')
  assert.equal(result.checkpoint.result.readers.first.length,1)
  assert.equal(result.checkpoint.result.readers.all.length,2)
  const input = JSON.stringify({v:2,op:'chain'})
  const cli = JSON.parse(cp.execFileSync(process.execPath,[path.join(studio,'agent.cjs')],{input,encoding:'utf8'}))
  assert.deepEqual(cli,await sdk.receivingChain())
  for (const directory of ['interrupted-receiving','receiving-chain']) {
    assert(fs.readFileSync(path.join(studio,'index.html'),'utf8').includes(directory+'/index.html'))
  }
  console.log('IF_THEN · receiving SDK, CLI, replay, Studio presets and compatibility')
}

main().catch(err => {console.error(err); process.exitCode=1})
