# Receiving edits while a request is pending

Can you redirect a document while a reader is waiting for a delivery receipt? [Run two proposals](demo.mjs) against the same pending request and follow the evidence for each answer.

This standalone FabricSpec example uses Node.js and built-in modules only. It models delivery in memory. It does no printing, storage or network I/O. The rules illustrate a finite receiving construction. They make no change to the repository's admission or execution specifications.

## Try it

From the repository root, with Node.js 22 or later (tested on 22.20.0), run

```sh
cd examples/receiving-edits
node demo.mjs
```

The first twelve events are identical, including the parents of every receipt. The proposed destination then changes. The two summary lines are

```text
miss  reader=print  edit=print  block/print  sent=preview
miss  reader=print  edit=archive  permit/archive  sent=archive
```

Why block printing when someone is waiting for print? The reader subscribed **before** the edit. The original job was bound to preview, so it could never pay that print subscription. Redirecting the job to print would let an old reader claim a newly introduced effect. The example protects both directions of the prior promise. An edit must preserve which earlier readers can receive payment and which cannot. A product that allows existing subscriptions to capture new work would need another contract.

The trace lists only events that contributed to the decision. Each line gives the event offset, position, producer and parent offsets. Two equal offsets mean the same receipt occupied both input roles. An event offset is local to one run.

Try a cache hit, a protected preview payment and a request with no subscription.

```sh
node demo.mjs hit none archive
node demo.mjs miss preview archive
node demo.mjs miss none archive
```

| Cache | Reader | Request print | Request archive |
| --- | --- | --- | --- |
| Hit | Any | Keep preview | Keep preview |
| Miss | Preview | Keep preview | Keep preview |
| Miss | Print | Keep preview | Send to archive |
| Miss | Archive | Send to print | Keep preview |
| Miss | None | Send to print | Send to archive |

## Follow a decision

[The route construction](routes.mjs) defines each rule with a name, two input positions and a destination. [The runner](receipts.mjs) fires each rule once when both inputs are present. It retains the first occurrence at each position and records later producers separately.

- With a cache hit, the earlier body commits to preview. Its delivery receipt is required to finish the subsequent edit request. A later result with the same value retains a distinct origin.
- With a miss, the original document request remains pending. The reader's response creates one subscription or explicitly declares none. That response also clears the other alternatives. Silence supplies no clearance.
- The proposed route needs clearance for both preview and its new destination. A decision releases the deferred rendering reply. The original request and that reply produce the result.

The example supplies one cache response, one reader choice and one edit from a fixed domain. The live rules receive no snapshot or decision from the checker. They rely on the deferred reply and the absence of unannounced producers. A general-purpose hot reload facility would also need to handle concurrent proposals and changes to that domain.

## Reproduce and challenge the result

```sh
node verify.mjs
node controls.mjs
node review.test.mjs
```

[The schedule checker](verify.mjs) derives an expected result from the subscription contract. It independently enumerates all orders of source deposits and enabled pair firings, including interleavings beyond the demo's two batches. It merges states only when the fired actions and first producers agree. Exact integer addition counts the remaining paths from each state.

| Measured on this example | Count |
| --- | ---: |
| Input fixtures | 16 |
| Permitted changes / retained routes | 4 / 12 |
| Reachable states across fixtures | 16,858 |
| Transitions | 62,722 |
| Maximal orders by path counting | 5,414,992,179,240 |

These counts describe a finite enumeration. They carry no schedule probabilities. [Six negative controls](controls.mjs) reproduce a lost payment, a reply that bypasses the decision, a missing response, conflicting edits, a forged permission and a duplicate command. The last three illustrate why one exclusive, faithfully delivered command is a premise.

## Review a single change offline

[The optional diagnostic](review.mjs) takes a snapshot of occupied positions and destinations with issued deliveries in flight. It follows obligations back through potential suppliers. It returns a reason and, for an indirect dependency, a path to the waiting receiver. It is conservative and applies only at the supplied prefix. No permission can be cached across later receipts on the strength of this check.

[The worked cases](review.test.mjs) show two failure modes.

1. Removing an untouched renderer cuts the route from image through packaging to an earlier acknowledgement. Nothing has reached the renderer yet, but the reader already depends on it.
2. A replacement produces an identical payment with a different parent. Comparing payment counts would miss that substitution.

The diagnostic inspects the supplied state. The live route example runs independently of it. Both are teaching examples for a bounded model with persistent positions and once-only rules.
