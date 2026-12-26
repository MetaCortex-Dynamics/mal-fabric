# Device grounding

Build a model of a device from its published description, then check a run against it.
Every part of the model rests on a claim. A claim names the source page and the exact words
it rests on, and the source is named by its sha256. A derived figure names the claims it
comes from. Nothing here touches a device.

The checks run in three steps. Each step reads only what the step before it fixed.

| Step | Function | Reads | SAME | NOT_SAME | MAYBE |
|---|---|---|---|---|---|
| D | `verifyQuotes(frame, {bytes, pages})` | the source | the words are on the named page | the words are not there, or the bytes are not the named source | the page is missing, or no bytes were given |
| D | `checkDerived(frame)` | the claims | the figure follows | it does not | an operand is missing |
| R | `placeOnFrame(frame, placements)` | the frame's sites | the site exists and holds that kind | no such site, wrong kind, or two items on one site | no site given |
| C | `compareReadings(frame, readings)` | what the device reports | the device's value equals the claim | it differs | the device does not report it, or the two carry different units |

A whole check reads `IF_THEN` when every row is SAME, `NOT_SAME` when any row is, and `MAYBE` otherwise.
A claim the device does not report is listed as MAYBE, so the gap is named and never filled.

## Example

`example/` holds TOY-9, a made-up device: its description (`source.txt`, pages split by form feeds),
its frame (`frame.json`) and a run (`run.json`). Run `node test.cjs`. Each check is also run
against a control that must refuse: a changed quote, a quote on the wrong page, altered
source bytes, a wrong derived figure, a site that does not exist, a wrong kind of site,
two items on one site, and a wrong reading.

## Frame

```json
{ "source": { "title": "…", "sha256": "…" },
  "claims":  [{ "id": "clusters", "what": "Clusters", "value": "3", "page": 2, "quote": "…" }],
  "derived": [{ "id": "units", "value": "9", "op": "mul", "of": ["clusters", "units.per.cluster"] }],
  "sites":   { "C0/U0": ["unit"] },
  "reportable": ["clusters", "bus"] }
```

`reportable` lists the claims a device can be asked about. A reading names the claim it answers.
