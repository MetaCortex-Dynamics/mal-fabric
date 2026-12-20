// Each row is [rule name, left position, right position, output position].
// All possible routes are constructed before any input arrives.
export const targets = ['print', 'archive']
export const routes = ['preview', ...targets]
export const subscriptions = [...routes, 'none']

export function build() {
  const rows = []
  const pair = (...row) => rows.push(row)
  const copy = (name, from, to) => pair(name, from, from, to)

  copy('request', 'document', 'pending')
  pair('cache hit', 'pending', 'hit', 'rendered')
  pair('cache miss', 'pending', 'miss', 'fresh')
  copy('claim body', 'rendered', 'body')
  pair('prior use', 'body', 'hit', 'committed')
  copy('bind preview', 'committed', 'original')
  pair('prior payment', 'committed', 'sent/preview', 'prior')

  // A subscription is itself one side of a waiting join. The other side
  // comes through a relay. An exclusive alternative clears unused routes.
  for (const s of subscriptions) {
    pair('read ' + s, 'reader', 'select/' + s, 'waiting/' + s)
  }
  for (const r of routes) {
    copy('forward ' + r, 'sent/' + r, 'receipt/' + r)
    pair('pay ' + r, 'waiting/' + r, 'receipt/' + r, 'paid/' + r)
    for (const s of subscriptions) {
      if (s !== r) copy('clear ' + r + ' via ' + s, 'waiting/' + s, 'free/' + r)
    }
  }

  for (const r of targets) {
    pair('offer ' + r, 'pending', 'edit/' + r, 'offer/' + r)
    pair('open ' + r, 'free/preview', 'free/' + r, 'open/' + r)
    for (const side of ['preview', r]) {
      copy('protect ' + r + ' via ' + side, 'waiting/' + side, 'busy/' + r)
    }
    pair('consider ' + r, 'offer/' + r, 'fresh', 'consider/' + r)
    pair('permit ' + r, 'consider/' + r, 'open/' + r, 'permit/' + r)
    pair('preserve ' + r, 'consider/' + r, 'busy/' + r, 'preserve/' + r)
    copy('keep ' + r, 'preserve/' + r, 'original')
    pair('already sent ' + r, 'offer/' + r, 'prior', 'fixed/' + r)
    for (const state of ['open', 'busy']) {
      pair('retain ' + r + ' ' + state, 'fixed/' + r, state + '/' + r, 'retain/' + r)
    }
    for (const reason of ['preserve', 'retain']) {
      copy(reason + ' decision ' + r, reason + '/' + r, 'block/' + r)
    }
    for (const decision of ['permit', 'block']) {
      copy(decision + ' release ' + r, decision + '/' + r, 'release')
    }
    pair('send ' + r, 'body', 'permit/' + r, 'sent/' + r)
  }

  // Fresh rendering waits for disposition. A hit can have paid preview
  // before the edit arrived. Both producers keep distinct occurrence IDs.
  pair('reply', 'release', 'renderer', 'reply')
  pair('finish request', 'pending', 'reply', 'rendered')
  pair('send preview', 'body', 'original', 'sent/preview')
  return rows
}

export function inputs(cache, subscription, target) {
  if (!['hit', 'miss'].includes(cache) || !subscriptions.includes(subscription)
      || !targets.includes(target)) {
    throw new RangeError('Expected hit|miss, preview|print|archive|none, print|archive')
  }
  return [
    ['document', 'renderer', cache, 'reader', 'select/' + subscription],
    ['edit/' + target]
  ]
}
