# FabricSpec Python SDK

**0.1.0a1 • Public alpha • Python 3.11+ • Apache-2.0**

Preview a typed connection and a visual wire, compare the changes, commit one locally and replay the result. The included game example lets you see how one added route changes a guard's next action. The SDK accepts structured gesture records and runs locally without a service or API key.

[Installable wheel](dist/metacortex_fabricspec-0.1.0a1-py3-none-any.whl) · [Release record](RELEASE.md) · [Source and licenses](UPSTREAM.md)

## Install offline

Start in the directory containing this README. Use a fresh environment to avoid conflicts with other commands named `fabric`. The wheel includes all runtime dependencies. From a GitHub file page use **Download raw file** to save the wheel.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install --no-index --no-deps ./dist/metacortex_fabricspec-0.1.0a1-py3-none-any.whl
mkdir work
cd work
python -m fabricspec --version
python -m fabricspec replay
```

Expect `0.1.0a1` and a reference replay reporting `SAME` over 12 ticks. Use `python -m fabricspec`, `fabricspec` or `fabric` in the examples. Run from outside the package source directory so Python uses your installed wheel.

## First change

Run these in a clean directory. Each file output requires an unused path.

```sh
fabric examples inputs
fabric open --fixture visible --out npc.fabric
fabric check npc.fabric
fabric behavior npc.fabric
fabric preview npc.fabric --text inputs/approach-text.json --out change.json
fabric preview npc.fabric --visual inputs/approach-visual.json --out gesture.json
fabric diff npc.fabric change.json
fabric diff npc.fabric gesture.json
```

Look for a single new connection from enemy_approach.RESULT to action_bus.MEMBER. Both surfaces yield the same candidate digest beginning 435c3f3bba2d. The base remains 4929b244d95e. The proposal files retain distinct source data. Approval is bound to the exact review content.

```sh
fabric accept npc.fabric change.json
fabric check npc.fabric
fabric submit npc.fabric change.json
fabric behavior npc.fabric
fabric run npc.fabric --out capture.json
fabric replay capture.json --program npc.fabric
fabric tick capture.json 1
```

At tick 1 the original program stays in PATROL at (4, 0). The edited program selects APPROACH and moves to (3, 0). The fixture supplies the same twelve input observations to each. The program and derived binding changed. Each capture must be replayed against its own program. At input exhaustion the last status is still RUNNING.

ACCEPT stores local consent in npc.fabric.pending. You can withdraw it with `fabric reject npc.fabric change.json` before submission. SUBMIT checks the revision and content again, processes the full batch through the upstream adapter and atomically replaces the local file on success. Replaying an applied request fails. Pending consent prevents starting a new run. An already started SDK run remains on the old program until a commit requires reset.

## Explore failures

```sh
fabric preview npc.fabric --visual inputs/invalid-target.json --json
fabric open --fixture crossing --out boundary.fabric
fabric preview boundary.fabric --text inputs/approach-text.json --evidence missing_evidence --json
fabric diagnose blocked
fabric diagnose halted
fabric replay
```

The first command intentionally returns NO because RESULT is invalid at that target. The crossing command returns MAYBE and names the missing evidence. These commands exit nonzero. The final command re-executes the upstream DEMO-003 reference. That fixture has both the approach and flee routes. The reference differs from the one-route example.

Use `--json` after a subcommand for the SDK record on stdout. The CLI returns 0 on success, 2 on invocation or ordinary input errors, 3 for NO, 4 for MAYBE, 5 for NOT_SAME. Installation or Python startup failures may exit separately. Use `fabric inspect npc.fabric` to inspect the stored cells, placements, routes and review history. A preview can also use `--intent "make the enemy flee when health is low"` with the supplied grammar.

## Python SDK

```python
from fabricspec import Fabric, examples, replay

program = Fabric.create("agent.fabric")
review = program.preview(examples()["approach-text"])
print(program.diff(review))
# Perform these two calls only after reviewing the proposed change.
program.accept(review)
program.submit(review)
trace = program.run()
print(replay(trace, fabric=program))
print(program.behavior()["behavior"][1])
```

Open an existing file with `Fabric("agent.fabric")`. Use `run = program.reset()` then `run.step({"player_near": True, "health_low": False})` to advance a single tick. `run.trace()` returns the ordered receipts. Use `Problem.result` for structured refusal details. The editor accepts a single structured projection or an ordered array. It supports PLACE, MOVE, CONNECT, DISCONNECT, with visual aliases DRAG_IN, DRAG, WIRE, DELETE_ROUTE. The current visual input is a gesture record. There is no graphical editor in this package.

For a custom observation sequence, pass a nonempty JSON array of records containing exactly the two boolean keys player_near and health_low to `--inputs` on run, behavior and local replay. Keep the original input file with the capture. Receipts carry digests. They cannot reconstruct arbitrary observations.

## Verify and contribute

From the directory containing this README on Linux, verify the distribution with `sha256sum -c SHA256SUMS`. From the work directory with the environment active, run `python -B -m unittest discover -s ../tests -v`. Report the smallest public example, Python and OS versions, expected behavior and first differing tick or field.

## Scope and custody

- The alpha supports the built-in eight-cell fixture family, a fixed game adapter and local files. The game supplies the initial PATROL state, input rules and action semantics. Local acceptance records consent to the exact proposed change. It carries no external authority.
- Open programs created by this SDK. The loader reconstructs the program from the starting fixture and verified edits. Arbitrary third-party graphs are outside this version.
- Use trusted local files. The acceptance record does not authenticate a human reviewer. Keep .pending files and .lock directories out of version control. Locks coordinate cooperating local writers. Check for active writers before recovering a lock after a crash. Distributed concurrency and production isolation have not been validated.
- See [the release record](RELEASE.md) for the original wheel checksum and the status of its historical preview labels.
