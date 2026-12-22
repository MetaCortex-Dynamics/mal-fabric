'use strict'

const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const assert = require('node:assert/strict')

for (const directory of ['interrupted-receiving', 'receiving-chain']) {
  const root = path.join(__dirname, directory)
  const read = name => fs.readFileSync(path.join(root, name), 'utf8')
  const script = read('agent.cjs') + '\n' + read('studio.js')
  assert(!/<\/script/i.test(script))
  const digest = crypto.createHash('sha256').update(script).digest('base64')
  const template = read('studio.tpl')
  assert.equal(template.split('@CODE@').length, 2)
  assert.equal(template.split('@HASH@').length, 2)
  const html = template.replace('@CODE@', () => script).replace('@HASH@', digest)
  const target = path.join(root, 'index.html')
  if (process.argv.includes('--check')) assert.equal(read('index.html'), html)
  else fs.writeFileSync(target, html)
  console.log(directory, digest)
}
