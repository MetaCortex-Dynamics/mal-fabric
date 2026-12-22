'use strict'

const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')

// Embed only the published examples. Never fetch a record from a live desk.
module.exports = function walkData() {
  const dir = join(__dirname, '../../examples/agent-walk')
  const records = {}
  for (const { file, sha256 } of require(join(dir, 'sources.json'))) {
    const bytes = readFileSync(join(dir, file))
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, file)
    const text = bytes.toString('utf8')
    records[file] = file.endsWith('.json') ? JSON.parse(text) : text
  }
  return records
}
