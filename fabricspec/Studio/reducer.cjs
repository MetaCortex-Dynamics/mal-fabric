'use strict'
// Four ordered operations for a two-input rule. Keep the canonical
// byte representation stable across platforms for exported receipts.
const rows=[
 ['left_link','left_value','left_arrived'],
 ['right_link','right_value','right_arrived'],
 ['left_arrived','right_arrived','ready'],
 ['ready','head_link','head_value']
]
const text='[\n '+rows.map(r=>JSON.stringify(r)).join(',\n ')+'\n]\n'
module.exports=[rows,require('node:crypto').createHash('sha256').update(text).digest('hex')]