# Incidence model

Look at a placed FPGA netlist in 3D and check what a proposed move would break. Node.js 22 or later, no install and no device access. The tools read the JSON that nextpnr writes after placement. They never place, route or program anything.

## Open the viewer

Open [viewer/index.html](viewer/index.html) in a current browser. It loads the [made-up example](example/), with four ring oscillators on the vertices of a tetrahedron and six joins on its edges. If your browser blocks local files, use **Data** to open `example/viewer.json`.

- **Color by** shows who fixed each cell's site (a user constraint, packing with a constrained flip-flop, or the placer), along with tier, pair, wire span, cell type or reach.
- **Explode** lifts cells by tier or by reach. **Unfold** plays the tiers in order.
- The solid above the die is matched to the netlist by graph isomorphism. No layout is chosen by hand. Lines lead from each vertex and edge to the cells that realize it. Click a vertex or an edge to light those cells.
- **Move mode** lets you drag a cell or nudge it with the arrow keys. The panel lists every rule the move breaks and every wire it lengthens. **Copy moves** gives the proposals as JSON. Nothing is placed or routed.

## Use it on your own netlist

    node cli.cjs viewer path/to/physical.json out.json --groups groups.json --exclude-net 11 --seeds a,b --pins D+CE --clock-net 11

`groups.json` names the source cells of each group, for example the stages of one oscillator, as in [example/groups.json](example/groups.json). `--exclude-net` leaves a global net out of the meeting test, normally the main clock. `--seeds` and `--pins` set the reach reading. Open `out.json` with **Data** in the viewer.

    node cli.cjs moves path/to/physical.json moves.json

This checks a list of `{cell, x, y, z}` moves and prints the verdict. A broken rule gives NOT-SAME. A legal move that lengthens a wire gives MAYBE. A move that changes nothing measured gives IF_THEN.

## Library

```js
const inc = require('./index.cjs')
const model = inc.fromNextpnr(require('node:fs').readFileSync('physical.json'))
inc.placedBy(model).count            // constraint, packed-with-constraint, placer, pin
inc.checkMoves(model, [{ cell: 'join12', x: 2, y: 2 }])
inc.reach(model, ['ring1_sync'], { pins: 'D', clockNet: 11 })
inc.meetings(model, groups, { excludeNets: [11] })   // first cell carrying each pair and triple
inc.mapToSolid([[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]])
```

**Move rules.** Four rules are site legality: a site collision; a flip-flop whose slot LUT does not drive its D input; two flip-flops sharing a slice with different clock, enable or reset; and a carry chain split. Two more rules flag that a user constraint or a hard block moved. Each wire's change in Manhattan tile distance is also reported. The rules follow the Gowin LUT/DFF slot and slice structure that nextpnr's himbaechel Gowin back end uses. They are local checks and cannot certify global fit or timing.

**Reach.** Reach counts register captures from the seed cells. `pins: 'D'` follows data inputs only, which shows where a seed's values go. `pins: 'D+CE'` also follows clock enables, which shows which captures a seed schedules. Clock, reset and set pins are never followed. Other clock domains, falling-edge flip-flops and, by default, memories stop the reading.

**Meetings.** For every pair and triple of groups, this finds the earliest capture at which one cell carries all of them, and whether some cell carries exactly that pair or triple. The tick counts structure only. It is not a measured time.

**Solids.** The solids are the tetrahedron, octahedron, cube and icosahedron. If the pairs do not form one of them, the result is null.

## Check

    node test.cjs

The test regenerates the example byte for byte, checks every operation on it, and confirms that `example/viewer.json` is current and that the viewer loads no remote script. Three.js r147 is included under [its MIT license](viewer/vendor/LICENSE-three).
