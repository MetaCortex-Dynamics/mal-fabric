# FabricSpec SDK and Studio

Use Studio to edit a program, deliver inputs, trace ordered results and reopen saved work. The CommonJS SDK and the JSON command line use the same operations. No package installation or server is required.

## Open Studio

Open [Studio/index.html](Studio/index.html) in a current browser. Select **Construction → Start small**. Fill in the missing output with `confirmation`, apply the change and resume with `approval`. Select the last result to inspect its ordered inputs. Save the workspace to continue later.

For a second example, choose **Allocation → Both eligible → Compare both**. Open each branch to see which request received the three holdings and which is still pending. **Stranded split** shows what happens when partial assignments are permanent.

## Compare two deliveries

Run `node compare.cjs` here. The [example](compare.cjs) saves a cut after
three identical parts become available. Either customer can receive them.
Both runs deliver the same parts, yet each receipt names a different
request and leaves the other pending. Inspect the first ordered input of
each join to see which request it used.

The final run assigns one part to each customer. The third part is
still available, but neither customer can now receive three. In joint mode
a single operation takes all three together. The caller chooses the
recipient. This bounded example assumes exclusive operations and provides
no automatic scheduling, fairness guarantee or distributed locking.

## Explore the agent walk

Open [Agent walk](Studio/index.html#agent-walk) locally or choose **Agent walk**
at the top of Studio. The four examples play offline. Choose **Back to Studio**
to return to your existing workspace and draft.

1. **Wire the carrier** follows the builder's two Canvas exports. Switch from
   stages to individual wires to see the source and target of each connection.
2. **Cut a diamond** shows the examiner's test of A's proposed edit.
   Compare the open case with three refusals and restore the starting state.
3. **Close a cycle** follows B's local pairings. A dashed arrow previews
   the next pairing. Step past closure to see why the loose end stayed loose.
4. **Build the shell** starts at C's four-face seed. Choose **Restart** to
   see the founding joint. Play or scrub forward to 20 faces. At every
   second χ step, compare the matching Ψ increment in the same view.
   Switch to **Inspect all 464 actions** for the recorded construction order.

Drag the shell to rotate it. Select a receiver in the diagram or the inspector
to follow its neighbors and triangles through later steps. **Focus** brings
the selection forward. The guide lines and spatial layout illustrate the
recorded connections. The controls only change the view. **Inspect the
recorded material** opens the source listings and saved data as text.

Run `node ../examples/agent-walk/demo.cjs` from this folder for the separate
SDK example that traces what remains pending when one triangular face is missing.


## Incidence model of a placed netlist

Open [incidence/viewer/index.html](incidence/viewer/index.html) to view a placed FPGA netlist in 3D, match it to a regular solid by incidence, and check what a proposed cell move breaks. Run `node incidence/cli.cjs viewer` on your own nextpnr `physical.json`. See [the incidence guide](incidence/README.md). It is read-only and separate from the SDK operations above.

## Interrupted receiving and receiving chains

Open [Interrupted receiving](Studio/interrupted-receiving/index.html) to pause an encounter, resume it out of order and inspect which claim actually participated. Open [Receiving chain](Studio/receiving-chain/index.html) to compare delivery order, withdrawals, repeated delivery and reentrant posting. Both examples are available from Studio. They can also run offline individually.

```js
const sdk = require('./sdk.cjs')

async function example() {
  const cut = await sdk.receivingChain({ actions: ['left', 'left', 'right', 'right'] })
  const first = await sdk.receivingAct(cut.checkpoint, 'take:2')
  const result = await sdk.receivingAct(first.checkpoint, 'drain')
  console.log(result.checkpoint.result.readers)
}
example()
```

The SDK accepts `job` and `chain` requests through dispatch. The helper methods `interruptedReceiving`, `receivingChain`, `receivingAct`, `receivingVerify` and `receivingTrace` are also available. The existing checkpoint formats and CLI remain supported. Checkpoint replay routes by the recorded format.

See [interrupted receiving usage](Studio/interrupted-receiving/README.md) and [chain usage](Studio/receiving-chain/README.md) for the operations and controls.

These developer previews require private openings, uninterrupted primitive updates, supplied execution schedules, and one-use continuations for complete delivery. The chain orientation and publication order are supplied. A first-only reader can distinguish two schedules with identical membership, and the live-scan control can duplicate delivery. Unrestricted concurrency, autonomous wakeup and physical reclamation remain MAYBE.

### Reproduce

With Node.js 22.20.0, run from this directory.

    node Studio/build-receiving.cjs
    node Studio/build.cjs
    node test.cjs

The test suite replays nine presets per receiving example, checks receipts and ordered parent identity, refuses altered checkpoints and checks parity between the combined browser script and the SDK. The original standalone studies qualified 2,520 interruption orders, 20,160 withdrawals, and both chain orientations across 256 nested cases each. Those results describe the bounded models. The public tests reproduce representative controls and exercise the integrated entry points.

## Use the SDK

Run with Node.js 22 or later from this folder.

~~~js
const sdk = require('./sdk.cjs')

async function run() {
  const start = await sdk.run({
    purpose: 'Dispatch a paid order',
    rules: [['dispatch', 'invoice', 'payment', 'shipment']],
    batches: [['invoice']]
  })
  const sent = await sdk.resume(start.checkpoint, ['payment'])
  const proof = await sdk.trace(sent.program, sent.events.at(-1).id)
  const check = await sdk.verify(sent.checkpoint, proof)
  console.log(start.pending, sent.events.at(-1), check.verdict)
}

run().catch(console.error)
~~~

A finite rule is an ordered array of name, left input, right input and output. Each rule fires once on its first available inputs. Other workspaces specify their own receiving rules. Keep the full checkpoint for replay. A receipt checks reproducibility and gives no proof of authorship.

## Use the command line

~~~sh
node Studio/agent.cjs describe
node Studio/agent.cjs sample
echo '{"v":2,"op":"allocation","program":{"mode":"joint","value":"A"},"actions":[{"finish":"a"},{"finish":"b"},{"finish":"c"},{"join":["left","a","b","c"]}]}' | node Studio/agent.cjs
~~~

Use `sdk.describe()` for operation names, fields and limits. The command line accepts one JSON request on standard input. In Studio, the Agent console can prepare the same request. Check the response verdict before reading outputs. A refused request returns `NO` with an issue. A replayable run can still expose a pending or conflicting outcome in its operation-specific fields.

## Rebuild and test

~~~sh
node Studio/build.cjs
node Studio/build.cjs --check
node test.cjs
~~~

The build generates the standalone HTML from the modules, templates, five
editor examples and [agent walk records](../examples/agent-walk/README.md).
Keep that examples directory beside the SDK in the repository when rebuilding.
The build checks the recorded file hashes before embedding them. The tests
cover the SDK, command line and Studio with a simulated document. Keep source
files in UTF-8 with LF endings for reproducible builds.

**Compatibility** · Individuation uses `profile` for the profile event location. An earlier checkpoint or trace using another location label must be replayed from its original program and actions to generate a matching checkpoint and proof.
