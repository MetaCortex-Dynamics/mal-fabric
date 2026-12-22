# Contact 14 · Who receives the first pair?

Developer preview under PROPOSE. Open index.html offline or use Node 22.20.0 and agent.cjs. Both contain the same implementation. Standalone use requires no sibling files.

## See the difference

1. Choose **First in queue**. Four ordered pairs arrive with value 10 each. The first pair uses left posting 5, so the first-only reader attached to posting 3 receives nothing. The reader attempting every pair receives two.
2. Choose **Second in queue**. The same postings now deliver 3 + 7 first. The first-only reader receives once. The other reader still gets the same two eligible pairs. Select either read from the ordered parent list to inspect its own WHENCE, including the grant and the pair actually received.
3. **Pause before delivery** leaves two ready calls. Save this cut. Choose **Withdraw**, then **Drain queue**. Two pairs are missing because the withdrawn visitor never reaches its successor. Restore, set Position to 2, choose **Take** and **Drain queue**. This recreates the second schedule.
4. **Copy one** deliberately invokes one call twice. Compare **Reenter chain** and **Reenter live scan**. Both post a new right word during the first delivery. Live scan revisits the added word. **Reverse publisher** changes who walks the chain while keeping the two operand roles in order. **Held claims** uses two visit and two result claims on one job.
5. **Show checkpoint** writes a complete cut to the text box. Copy the JSON to keep it after closing. **Open JSON** accepts an SDK request, checkpoint or draft. Edited drafts wait for **Run draft**. **Save cut** keeps one cut in this page only.

## SDK and CLI

Use `Get-Content -Raw request.json | node agent.cjs` in PowerShell. Standard input takes a single JSON request. In JavaScript use the same asynchronous dispatch as Studio.

```js
const { dispatch } = require('./agent.cjs')
async function example() {
  const request = { v: 2, op: 'chain', actions: ['left','left','right','right'] }
  const cut = await dispatch(request)
  const take = await dispatch({ v: 2, op: 'act', checkpoint: cut.checkpoint, action: 'take:2' })
  const { checkpoint } = await dispatch({ v: 2, op: 'act', checkpoint: take.checkpoint, action: 'drain' })
  const id = checkpoint.result.readers.first[0].event
  console.log((await dispatch({ v: 2, op: 'trace', checkpoint, id })).trace)
}
example()
```

| Option | Values |
|---|---|
| mode | chain for publication on the right, reverse for publication on the left, live for the scan control |
| basis | shared for one earlier word plus distinct posting acts, distinct for equal-valued separate earlier words, claims for Contact 13 operands combined with the same held job |
| timing | step for a selectable queue, inline for immediate delivery. Live requires inline. |
| nested | Up to five L or R letters. One is consumed during each next emission. This can cause immediate nested emissions. |
| actions | Up to 64 steps including up to 16 ordinary left or right postings. Empty starts before any posting. |

Actions left and right post. take:1, copy:1 and withdraw:1 address a one-based position in the current queue. Positions change after each selection. drain delivers the ready queue in order until empty. Drain does not discard parked visitors waiting for a future publication. Schedules are supplied. No clock is inferred.

request.json contains the defaults. probe.cjs exports all nine Studio examples as option objects. act appends one action. trace accepts an occurrence id local to a replay. verify takes a fabric-postings/1 checkpoint and replays every step. The interrupted receiving example uses fabric-opening/1.

A request returns IF_THEN when it runs and NO on shape, queue or replay refusal. Read checkpoint.result.membership separately. A repeated pair forces NOT-SAME. Otherwise a ready queue, no opposing pair or unissued nested postings leave MAYBE. On a completed cut, a missing pair forces NOT-SAME and complete membership gives IF_THEN. The judgment covers the postings at that cut. It predicts no unseen work. The readers report distinct use occurrences. Missing, repeated and withdrawn pairs use ordered parent numbers for inspection only.