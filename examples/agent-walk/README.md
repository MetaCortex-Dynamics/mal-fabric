# FabricSpec agent walk

What changes when a builder can see only the receiving end of a connection?
These examples follow a complete wiring job, a reversible edit, an unfinished
local construction and a guided reconstruction. Each has a different witness
for what the builder achieved.

Open [Agent walk in Studio](../../fabricspec/Studio/index.html#agent-walk)
locally to play the examples, rotate the geometry and inspect the recorded
steps. In **Build the shell**, select **χ 2** and then **Compare with Ψ 1**
to see the same four new faces grouped differently. The player preserves
the view angle and maps the receiver labels using the recorded comparison.

For the command-line demonstration, run from the repository root with
Node.js 22 or later.

```sh
node examples/agent-walk/demo.cjs
```

[The demo](demo.cjs) reads the saved data and exercises the [JavaScript SDK](../../fabricspec/README.md).
It needs no packages, network, participant session or hardware. The source
listings use an earlier experimental Canvas or a local tool interface.
They are preserved as text for study. The demo never evaluates them.

## 1. Connect the carrier and the board

The Trial 17 builder used [two families of figures](canvas/build.txt) to
derive a carrier. Each joint belongs to two pentagons. The builder found
the endpoints from that incidence, founded joint 15 and assigned inheritance
to the remaining joints. The [carrier export](canvas/program.json) gives
each of its 596 targets one driver. For example, `receipt_25_5` feeds
`reply_5`.

A [second Canvas](canvas/build_system.txt) wired 18 [board targets](canvas/system.json).
Look for `pin_clk` driving both `boot_master` and `core_clk`. A source may
fan out while each target still has one driver. The demo checks both
exports and compares the board mapping with C's later construction,
independently of insertion order. The original examiner tested the
application in simulation. This example checks the recorded wiring only.

## 2. A proposed a reversible edit

A's [triangle growth procedure](a/grow_triangle.txt) takes a checkpoint,
pairs two ends and carries the free end of a new joint around the other
connections. A refused fit or failed trace restores the checkpoint.
The procedure is an unfinished builder's contribution.

A separately proposed cutting a diamond by moving the joint shared by
two triangles to their opposite receivers. The [examiner fixture](a/diamond.json)
recorded six directed traces before and after. The vacancies changed from
`[2, 2, 3, 3]` to `[3, 3, 2, 2]`. All ten remain. A duplicate connection,
a full destination and a protected founding joint each prevented the edit.
The examiner ran those tests. A's own end-to-end execution remains open.

## 3. B closed a local cycle and still had a loose end

Read [the two edits](b/pairings.json) in order. The directed chain
`e2 → e0 → e1 → e3` lacked a return. B checked and added `e3 → e4`,
then checked and added `e4 → e2`. All five ends now participate in one cycle.
B later sought a place for a loose end. The requested slot already held
`e4`, and the tool returned `NO`. Closing this receiver left the larger
construction unfinished.

The fixture uses local aliases in recorded slot order. It skips the
intervening carry and traversal calls. The occupied slots agreed before
and after that traversal.

## 4. C reconstructed a complete geometry under guidance

C received historical guidance and implemented these operations on the
experimental interface. The original examiner supplied rules, support
operations and checks. This is evidence of guided acquisition.

- [Φ](c/phi.txt) grows while there is a vacancy, then caps. The [policy](c/policy.txt)
  puts Φ in the operator expression. It preserves the submitted expression
  even though the adapter recorded a separate entry call.
- [Outer](c/outer.txt) uses distinct new receivers around a boundary.
  [Inner](c/inner.txt) shares an apex.
- The first Ψ guard expected two vacancies at every position. The observed
  seam had `[2, 1, 1, 2]`. C made the first increment by hand and called
  [the revised Ψ](c/psi.txt) three more times.
- Starting from the four seed faces, C applied [χ](c/chi.txt) eight times.
  Each application added two faces. C checked the incoming side after
  seating. It stayed open at the first return and closed at the second.

The [construction](c/construction.json) contains 464 ordered actions and
18 board connections. An action can produce several wires. The demo
recovers the 20 triangles from 30 pairs of joint endpoints and checks them
against the [examiner comparison](c/comparison.json). Keeping receivers
0–5 fixed and exchanging 6↔7, 8↔9 and 10↔11 makes each pair of χ steps
match the corresponding four-face Ψ increment. This comparison concerns
face sets on this trajectory. Intermediate states and execution order
remain distinct.

## Try the SDK with one face missing

The final part of the demo is a new adaptation. It takes C's sixteen
post-seed faces in recorded order. A rule joins each pair into a step,
then another joins adjacent steps into a group. Withhold the last face
and `seat_7` remains pending for `face_1_3_11`. Deliver it to the saved
checkpoint and inspect the four group receipts with `sdk.trace` and
`sdk.verify`. This illustrates ordered receipt dependencies. The SDK
does not execute the historical geometry procedures.

## Evidence boundary

[Source records](sources.json) give the original relative location,
source SHA-256, extraction scope and saved example SHA-256. The demo
checks the example bytes. The private archive is unnecessary for the run.
The history and session material remain outside this repository. A digest
binds bytes. Authorship and the division of work come from the recorded
examination. These examples carry PROPOSE standing.
