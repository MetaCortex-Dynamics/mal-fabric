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

Run `node ../examples/agent-walk/demo.cjs` from this folder to inspect two
Canvas exports, a reversible edit, a local cycle and a guided reconstruction.
The [agent examples](../examples/agent-walk/README.md) also use the SDK to
trace what remains pending when one triangular face is missing.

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

The build generates the standalone HTML from the included modules, template and five examples. The tests cover the SDK, command line and Studio with a simulated document. Keep source files in UTF-8 with LF endings for reproducible builds.

**Compatibility** · Individuation uses `profile` for the profile event location. An earlier checkpoint or trace using another location label must be replayed from its original program and actions to generate a matching checkpoint and proof.
