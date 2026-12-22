# Contact 13 · Which claim resumes?

Developer preview under PROPOSE. Open index.html offline or run agent.cjs with Node 22.20.0. Both use the same program. The Studio and SDK require no predecessor installation.

## Compare crossings

1. **Keep opening** starts four turns from two separately born visit claims and two answers. Each claim has the same ordered parents as the other. Every answer already has its result contribution. Turn 1 resumes before turns 2, 3 and 4 have finished. All four use their intended claim.
2. **Read current top** uses the most recent exposed opening at resumption instead. The first turn now receives claim 15 in place of 14. Four outputs still have matching parents and job. The pairing column shows why this is a different execution. Select the claim or output in **Inspect ordered parents** and use **Show WHENCE**.
3. **Pause all four**, save the cut, then resume turn 1 and withdraw turn 2. Only the other two remain pending. Restore and resume 1, 3, 2, 4 to recover the initial receipt. Choose **Show checkpoint** and copy the JSON for use after the page closes. **Open JSON** accepts a request, checkpoint or exported draft. Drafts wait for **Run draft**.
4. **Repeat result** makes eight outputs from four visit encounters. **Forward borrowed visit** redirects a borrowed visit, which fails its actual operand meeting. Independent fresh work still returns. **Fixed extent** and **Live enumeration** present another answer during the first visit meeting. Look for the repeated pair under live enumeration.

## Programmatic use

From PowerShell in this directory, run `Get-Content -Raw request.json | node agent.cjs`. The CLI reads one JSON request. The SDK exports dispatch. This example resumes an outstanding encounter from the included pause preset.

```js
const { dispatch } = require('./agent.cjs')
async function example() {
  const pause = require('./probe.cjs').pause
  const first = await dispatch({ v: 2, op: 'job', ...pause })
  const cut = await dispatch({ v: 2, op: 'withdraw', checkpoint: first.checkpoint, turn: 2 })
  const { checkpoint } = await dispatch({ v: 2, op: 'act', checkpoint: cut.checkpoint, action: 'resume:1' })
  const id = checkpoint.result.outputs[0].WHAT
  const { trace } = await dispatch({ v: 2, op: 'trace', checkpoint, id })
  console.log(checkpoint.result.pending, trace.at(-1))
}
example()
```

The default request is request.json. The nine independent Studio fixtures are exported by probe.cjs. The live fixture maps to the liveCase button. Start with actions set to an empty array to build another example. Each new presentation creates its own claim.

| Job option | Accepted values |
|---|---|
| width, depth | 3 or 27, depth from 1 to width |
| mode | retained or top |
| stage | job or parent, the visit meeting to split. Result contributions proceed immediately. |
| extent | fixed or live, applied to the visit opening |
| change | own, borrow a fresh visit, unused for an unrelated visit, rebuild using both original operands |
| route | forward the binding, preserve its opening, all to redirect provisional role meetings too, separate to retain separate service contacts |
| actions | Up to 64 total, including up to 20 ordinary deliveries |

Ordinary deliveries are oldVisit, oldResult, oldRole, oldSupply, ownSupply, freshVisit, freshResult, freshRole, freshSupply and oldVisitPlus. The first four use the original claims and the presented ticket or supply. ownSupply supplies the original binding. oldVisitPlus posts an original visit and presents one additional supply from inside its first meeting if an answer is already there. An empty opening triggers no additional supply.

Turn actions use one-based scheduling handles. start:1 posts the waiting visit, resume:1 delivers the actual retained answer to its destination and withdraw:1 suppresses that one queued or posted continuation. Withdrawal keeps earlier deliveries and all other turns. A missing or completed turn cannot resume again. Resume order can cross start order. Each action runs synchronously. A posted turn can persist through a saved checkpoint because replay reconstructs its actual openings from the original sequence.

act appends one action. withdraw appends the corresponding withdrawal by turn. verify checks a complete fabric-opening/1 checkpoint. trace also takes a local record id and produces ordered WHENCE. Contact 12 remains independently replayable in its earlier format.

Execution IF_THEN means the request ran. A malformed request or inconsistent replay gives NO. Inspect checkpoint.result separately. Pairing checks the intended visit against what actually met, including an expected absence when a job or operand is different. Enumeration checks repeated use of the same claim and answer. Output fidelity checks answer, job and operands. Pairing stays MAYBE for pending turns unless a mismatch already occurred, and also if no turn resumed. A blocked visit can have IF_THEN pairing without an output. The result's pending list refers to queued and posted visits only. Unmet jobs, claims, answers and result contributions remain inspectable separately.