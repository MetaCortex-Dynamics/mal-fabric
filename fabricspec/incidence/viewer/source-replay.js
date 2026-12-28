'use strict'
// Files stay in the browser. Only the independently rebuilt object can enter the witnessed renderer.
const SourceReplay = (() => {
  function sameJSON(a, b) {
    if (a === b) return true
    if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false
    if (Array.isArray(a) !== Array.isArray(b)) return false
    const keys = Object.keys(a)
    return keys.length === Object.keys(b).length &&
      keys.every(k => Object.hasOwn(b, k) && sameJSON(a[k], b[k]))
  }
  function options(text) {
    const o = JSON.parse(text.trim() || '{}')
    if (!o || typeof o !== 'object' || Array.isArray(o)) throw Error('Options must be a JSON object.')
    const allowed = ['excludeNets','seeds','pins','clockNet']
    for (const key of Object.keys(o)) if (!allowed.includes(key)) throw Error('Unknown replay option: ' + key)
    if ('excludeNets' in o && !(Array.isArray(o.excludeNets) && o.excludeNets.every(Number.isInteger))) throw Error('excludeNets requires integer net IDs.')
    if ('seeds' in o && !(Array.isArray(o.seeds) && o.seeds.every(s => typeof s === 'string' && s.length))) throw Error('seeds requires cell names.')
    if ('pins' in o && !['D','D+CE'].includes(o.pins)) throw Error('pins must be D or D+CE.')
    if ('clockNet' in o && o.clockNet !== null && !Number.isInteger(o.clockNet)) throw Error('clockNet requires an integer net ID.')
    return o
  }
  async function compare(saved, physical, groupsFile, reading) {
    const [submitted, bytes, groups] = await Promise.all([
      saved.text().then(JSON.parse),
      physical.arrayBuffer(),
      groupsFile ? groupsFile.text().then(JSON.parse) : null
    ])
    if (!groupsFile && submitted && ('ports' in submitted || 'solid' in submitted)) throw Error('Select the source groups used for this export.')
    if (!globalThis.crypto?.subtle) throw Error('Source replay requires Web Crypto. Open the viewer locally or on localhost.')
    const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
    const digest = Array.from(sum, b => b.toString(16).padStart(2,'0')).join('')
    const model = FabricSpecReplay.fromDocument(JSON.parse(new TextDecoder('utf-8', {ignoreBOM:true}).decode(bytes)), digest)
    const rebuilt = FabricSpecReplay.buildViewer(model, physical.name, groups, reading)
    const view = JSON.parse(JSON.stringify(rebuilt))
    return sameJSON(view, submitted) ? view : null
  }
  return Object.freeze({options, compare})
})()
