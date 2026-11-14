# RUN RECORD — Independent check of SPEC_FPP_GRL_CORRESPONDENCE_001 v0.1.35 (PROPOSED)

```text
OBJECT   := SPEC_FPP_GRL_CORRESPONDENCE_001_v0.1.35_PROPOSED.mal
SHA-256  := EBEE51FC36E41D37B8D87A8447F9E5A8292D9D9468076160E836081BC625AA90   (SAME as expected)
BYTES    := 86970 (SAME as expected); 775 lines, LF only, terminal newline
DATE     := 2026-11-14
CHECKER  := independent subagent (did not draft the object); read-only; Python run with `python3 -I`; no network
KIND     := PROPOSE-side check. No authority to promote, decide or discharge. Nothing executed on any world or device.
DIFF BASES:= contacts/V0132.mal 29AEEED5D7FB74B43AA916F8D09C7417E6F381A19CBEC43A3AD1419AAB425A4A (79032 bytes, 727 lines);
             contacts/PRIOR_v0.1.34.mal C01BB91187F641D30FB20F4C65032A485039C258A721F1C54A117E5EAC8AB6F0 (86406 bytes, 771 lines)
PRIOR RECORD := contacts/PRIOR_RUN_RECORD_0134.md 0730D25B855DC11F15BAD61187B5BD82BCCCE4975B7C68B4B0D92EC501F19930 (read first)
METHOD   := SPEC_MAL_SPECIFICATION_SYSTEM_002 v0.3.1 110D3C5E…5EFE; W10 delta 01105ECC…29C2; errata E93318BC…7BCC, 70C2D093…8735;
            promotion receipt 16ACC1C9…6B4E (all rehashed from method/)
VERDICTS := IF_THEN / NOT_SAME / NO / MAYBE; meet NO > NOT_SAME > MAYBE > IF_THEN
```
Line numbers are v0.1.35's unless prefixed "V0132 L" or "0134 L". Contact locators are 1-based file lines. For every part of the
file that is byte-same as v0.1.34 (everything outside section 2a's hunks), the prior record's verdicts are carried by reference
and were not re-reviewed, except the mechanical tests of sections 1–4, which were rerun on these bytes.

## 1. Custody — IF_THEN

- Spec sha256 and byte count SAME as expected.
- `sha256sum -c MANIFEST.sha256`: 52 of 52 OK (spec, 50 contacts, inputs/seed_36.mal).
- CONTACTS: 64 hash declarations (L381–L444), no identifier repeated. 45 held, every one SAME as its held file. 19 named and not
  held (reported, not failures): FPP, SKEL, FRAME, JUNCTIONS, INV, PROOF, TICK, TRACE, BIND, GROUND, CGRL_TEXT, SAY, THERMAL_V014,
  HAND, N6, W10D, CARRIER, CERT, JOINT_APP. Held and in the manifest, not declared in CONTACTS: CODEX_V0116_010.txt (as in V0132),
  PRIOR_v0.1.33.mal, PRIOR_RUN_RECORD_0133.md, PRIOR_v0.1.34.mal, PRIOR_RUN_RECORD_0134.md (the four are cited in the CHANGE
  0.1.35 note by shortened hash, as earlier notes cite their drafts and run records, L41, L48).
- Third vector, arguments 1–12 (L749–L760): every hash SAME as its CONTACTS line; arguments 4–12 (R243, R239, R240, R199, C0853,
  C1032, C1305, C1330, C1339) SAME as held files; arguments 1–3 (CERT, JOINT_APP, CARRIER) not held.
- Fourth vector, arguments 1–8 (L765–L772): every hash SAME as its CONTACTS line; all held and SAME except CARRIER (not held).
- Seed: inputs/seed_36.mal is 7686 bytes, sha256 0DD1A5F78093F2430399C5684C7771A3BE15495D3F0A885CB7450EF299C7FAEC, SAME as the
  second vector's declaration (L740–L741). Its bytes occur verbatim in the spec exactly once (L478–L580 with the newline that
  ends L580): domain line, seed block, four laws.

## 2. Diffs

### 2a. PRIOR_v0.1.34.mal → v0.1.35 — IF_THEN

Every hunk (0134 lines → v0.1.35 lines), with the character-level change of each single-line hunk:

| Hunk | Change | Listed difference |
|---|---|---|
| 4 → 4 | `0.1.34` → `0.1.35` (one character) | VERSION |
| 7 → 7 | `CHANGE 0.1.34:` → `CHANGE 0.1.35:` | CHANGE note |
| 10–14 → 10–15 | account of the two withdrawn drafts; "those joins" → "the agreement joins of those links" | CHANGE note |
| 16 → 17 | item (2) reworded | CHANGE note |
| 18 → 19–20 | item (3) gains the L415 clause | CHANGE note |
| 25–33 → 27–37 | new item (8); old (8)–(12) renumbered (9)–(13) and reworded | CHANGE note |
| 35–36 → 39–40 | "the third obligation" → "the third obligation except (8)" | CHANGE note |
| 453 → 457 | `the predecessor` → `v0.1.19` (the `'s` kept); nothing else | CONTACTS line (V0132 L415) |
| 585 → 589 | `the replaced realization` → `replacement realization`; nothing else | R_DELTA, two words |
| 611 → 615 | appended: ` The promotion of v0.1.32 met it for that map (RV0132 L35–L36).`; old bytes are a prefix | third obligation's DISCHARGE |
| 625 → 629 | `(C0853 L63; C1339 L99)` → `(C1339 L99); the five IF_THEN are C0853 L12–L15 and L18`; nothing else | SOURCE USE (fold and unfolding), locator 1 |
| 626 → 630 | `(C1339 L30)` → `(C1339 L30, L33)`; nothing else | SOURCE USE (fold and unfolding), locator 2 |

0134 L1–L3, L5–L6 = L1–L3, L5–L6. 0134 L37–L771 = L41–L775 line for line except the five lines above (735 lines compared).
No other byte differs. Nothing outside the listed differences.

### 2b. V0132.mal → v0.1.35 against the CHANGE 0.1.35 note — IF_THEN (one wording remark)

Hunks (V0132 lines → v0.1.35 lines): 4→4; 6→6–40; 336→370; insert after 402→437–444; 411→453; 415→457; insert after 427→470–473;
465–466→511–512; 473→519; 482–484→528–530; 537–545→583–591; 559→605; 569→615; 572–576→618–622; 578→624 and insert before
579→625–634; 581–607→637–649; 656–657→698–700; 659→702; 662–666→705–709; 668–671→711–714; 697–698→740–741; 705→748;
713–715→756–763. No other byte differs.

| Item | Result |
|---|---|
| (1) VERSION; SUPERSEDES; note | IF_THEN. L4; L6 (names v0.1.32, RV0132, V0132's hash, contact V0132); note L7–L40. |
| (2) TARGET (L336) | IF_THEN. One insertion before the first full stop: " where an FPP fold is identified on it, with the unfolding account carried beside it where the tick is an unfolding" — a condition and a clause on the unfolding account, as the note now says. |
| (3) CONTACTS | IF_THEN. Eight declarations after CEFF's (V0132 L402), in the order listed; V0132 L411 now begins "Earlier promoted version" (quotation exact); in V0132 L415 "the predecessor's" (exact in V0132 L415) becomes "v0.1.19's" (exact at L457), nothing else on that line; four lines (L470–L473) after V0132 L427. |
| (4) Seed | IF_THEN. V0132 L465–L466, L473, L482–L484; every line in each range differs. Same three rewordings in inputs/seed_36.mal (it occurs verbatim in the spec). |
| (5) O_ line (L537) | IF_THEN. Two sentences appended; old bytes are a prefix. |
| (6) restrictions | IF_THEN. One sentence appended at each of V0132 L538–L542, L544, L545; four at L543. Old bytes are a prefix of each new line. |
| (7) REQUIRED (L559) | IF_THEN (bytes same as v0.1.34; prior record's verdict carried). |
| (8) third obligation's DISCHARGE (L569) | IF_THEN. One sentence appended; old bytes are a prefix. V0132 L568 (the first DISCHARGE line) is byte-same and not in the stated place. |
| (9) SOURCE USE (two subjects) (L572, L573–L574, L575–L576, L578) | IF_THEN. Four places; every listed line differs; L577 byte-same and not in a range. L572: " in v0.1.23" inserted and "not a held decision" → "decided as stated below" ("who proposed it and that it is decided"). L573–L574: "This file … adds … changes" → "v0.1.23 … added … changed". L575–L576: the sentence on the form. L578: `"not yet bound"` dropped. |
| (10) new paragraph | IF_THEN. Ten lines (L625–L634), before the q₃ line (V0132 L579, byte-same at L635). |
| (11) readings block (L581–L607) | IF_THEN. 27 lines replaced by thirteen (L637–L649); V0132 L580 and L608 are blank and unchanged. |
| (12) notes for the third vector | IF_THEN. V0132 L656–L657 (both change; two lines become three, L698–L700); L659; seven verdict lines L662–L666, L668, L669 (L661 and L667 byte-same, not listed); L670–L671 (both change). Remark (wording, no verdict change): "the sentence on R199" is the R199 clause of the inputs sentence, whose full stop becomes a semicolon; the reworded R239/R240 sentence also adds the rule "where records differ … are the ones taken". |
| (13) vectors | IF_THEN. Second vector: sha256 line and the byte count in the input_path line (V0132 L697–L698; the note gives no numbers for them); the column it expects (L742–L745) byte-same as V0132 L699–L702. Third vector: L705; five arguments after L712 (L712 byte-same, stated as "after"); L713–L715. |
| "Unchanged, byte for byte" | IF_THEN, each named part compared: DATE; four laws; the seed's other 33 cells and the atoms; SUBJECT, STATUS, LAW_CLAUSE and REQUIRED of the first obligation; the second obligation except REQUIRED; the third obligation except the second DISCHARGE line; the recombination readings block; the terminal; notes for the fourth vector; first and fourth declarations. No hunk falls in any of them. |
| Counts stated in the note | all SAME: thirteen items; eight declarations; four lines; three cells; two sentences; one sentence × 7; four sentences; one sentence (8); four places; ten lines; thirteen lines; seven of nine; last two lines; five arguments. |
| Quotations in the note | "Earlier promoted version", "the predecessor's", "v0.1.19's": exact. |
| Older notes | IF_THEN. V0132 L7–L335 = L41–L369, byte-same (CHANGE 0.1.32 at L41–L47). |
| Changed bytes not enumerated | none found. |
| Enumerated changes not in diff | none found. |

## 3. Markers — IF_THEN (three line-start remarks, MAYBE)

- The terminal header string occurs exactly once in the file, as the whole line L686; O_exec (L691) and O_next (L692) follow it.
- `// RESTRICTION READINGS, RECOMBINATION` at line start: exactly once (L651). `// VECTORS`: exactly once (L735).
- Lines new or changed relative to V0132 that begin (after `//` and indentation, case-insensitive) with the listed words:
  - "expected": only L761–L763 (`expected_type`, `expected_bytes`, `expected_sha256`), the third vector's own declaration lines.
    No line of the CHANGE note begins with "expected" (0134 L33's "expected byte count" is reworded). **L36** begins
    `expects does not change.` — prose in the CHANGE note; "expects" is not the word "expected" and does not carry the prefix
    "expected"; reported because a recognizer keyed on a shorter prefix would see it. MAYBE.
  - "argument_": L756–L760 (`argument_8` … `argument_12`), the third vector's own lines.
  - "V1 "–"V4 ": L748 (`V3 JOINT_WITNESS(…`), its own line. The eight new CONTACTS declarations (`V0132: …` at L444 among them)
    do not match.
  - Later headers' words: L370 TARGET, L605 REQUIRED, L618 and L625 SOURCE USE, L637 RESTRICTION READINGS and its nine verdict
    lines (L639, L641–L645, L647–L649), L705–L709, L711–L712 (the table), L740 `sha256`, L741 `input_path`: field lines in their
    own places.
  - **L700** begins `scopes, and where records differ` — prose in the notes for the third vector (the vectors' `Scope:` lines are
    L738, L747). Byte-same as 0134 L696. MAYBE.
  - **L634** begins `O_ line's condition.` — prose; the terminal's `O_exec` / `O_next` and the obligation lines begin `O_`.
    Byte-same as 0134 L630. MAYBE.
  - L8 begins with the second obligation's identifier followed by " for link" (retained notes have such lines; precedent).
    L713 begins `reach:`; no header or vector prefix matches it.

## 4. CHECK_FORM

| Test | Verdict | BECAUSE |
|---|---|---|
| W1 | IF_THEN | L1 identifier, L2 status, L3 authority, L4 version. |
| W2 | IF_THEN | Exactly one seed block (L480–L564); 36 cells, each B(OP) with B in WHAT/HOW/FOR_WHAT and OP among the 15 operators; 15 carrier atoms; no entry repeats. |
| W3 | IF_THEN | Each of the 36 cells carries its reading as its comment. |
| W4 | IF_THEN | The four laws byte-same as the method's (L566–L580). |
| W5 | IF_THEN | Four `law` declarations, no other. |
| W6 | IF_THEN | L686–L693, byte-same as V0132's terminal: 36 seed + 51 derived (41 layer-1 + 10 WHENCE) = 87; 18 PENDING named (recomputed from the seed set under the four laws: the same 18); O_exec; O_next with three obligations. |
| W7 | IF_THEN | Four vectors inside the bytes, each with exact input and exact expected output. Recomputation below. |
| W8 | MAYBE | Operand: the v3 engine's admission of these bytes (HARD_P5, structural fail). Not available to this checker. |
| W9 | IF_THEN (own reading) | No retired token (atom, hydrogen, particle, element, singularity, entropy, tie, wave) outside comments; no line that differs from V0132 carries one even as a mention. Native parse not available. |
| W10 | MAYBE | W10.1: each of the three obligations in O_next has LAW_CLAUSE (L595, L608, L613, byte-same as V0132); every contact id in them (FPP, SKEL, FRAME, JUNCTIONS, INV, PROOF, TICK, TRACE, BIND, GROUND, CGRL_TEXT) is bound with a hash; locator resolution is MAYBE, operand: the bytes of those eleven contacts (not held). W10.2: IF_THEN on the declared subjects, as promoted. W10.3: IF_THEN, no DEPENDENCY is declared. W10.4: own reading IF_THEN — HOW(NO) routes (d) and (g) (L495–L500) name the term-at-a-time and separately-checked routes; native lexical recognizer unavailable. |
| **Meet** | **MAYBE** | On W8 and W10. No NO and no NOT_SAME among W1–W10. V1 declares IF_THEN; with W8 and W10 unevaluated this checker's meet is MAYBE, the state RV0132 L23–L28 records for v0.1.32. |

W7 recomputation:
- Second vector: input 7686 bytes, sha256 0DD1A5F78093F2430399C5684C7771A3BE15495D3F0A885CB7450EF299C7FAEC, SAME as L740–L741 and
  verbatim in the spec. Expected column: 105 bytes, 87 × 1, 18 × 0, sha256 679CCCE3E567C61F24D600FBBB0F826CDCA84F3A4172583CB0DE4E90B012E2F3
  (recomputed from the declared byte list; SAME as declared; byte-same as V0132's). In groups of seven the column has ten groups
  of 7, one of 5 and four of 3, which is the multiset the seed set gives (NO: five cells present; CAN_CANNOT, MUST_LET,
  TOGETHER_ALONE, EVERY_SOME: three each). Axis and witness order (E1, ABI 2a) are not held; not executed (no engine here).
- Third vector, from L704–L712 (nine lines, LF-separated, no terminal newline): 143 bytes, sha256
  FAC091FD1F20194C52F13AEE825020506D9C47ABA8DA2702E41C86079EFB7EE0; equal to the declared byte list (L762), count (L761) and
  sha256 (L763).
- Fourth vector, from L724–L732: 176 bytes, sha256 C2E97218EF487FEC447CD26883AB93BFE8F5CC9C1705EE3A7B091F65830EBEA9; equal to
  L773–L775; byte-same as V0132's.
- The third vector's `R_DELTA NO` and `JOINT NO` are its exact expected output, not a CHECK_FORM verdict on this file.

## 5. The lines that differ from v0.1.34, against held bytes

### 5a. CONTACTS, L457 — IF_THEN
"CPLR is its reading of v0.1.19's restrictions on link 2 → 3". CPLR L1: "**R_DELTA is IF_THEN on link 2 → 3. The joint reading of
v0.1.19 as written is NO**"; L5 links "SPEC_FPP_GRL_CORRESPONDENCE_001_v0.1.19_PROPOSED.mal" (V3 declaration, L370–413); L7: "The
governing restrictions are [v0.1.19, L302–310]". CPLR reads v0.1.19, on link 2 → 3. The sentence no longer depends on which
version is the predecessor.

### 5b. Third obligation's DISCHARGE, L615 — IF_THEN
"The promotion of v0.1.32 met it for that map (RV0132 L35–L36)." RV0132 L35–L36: "- Meets the object's DISCHARGE line for the map
(O_GRL_RELATION_KINDS_NO_FPP_MAP), as the promotions of v0.1.5, v0.1.11 and / v0.1.19 did for theirs." RV0132 L4, L12–L14: the act
is PROMOTE of the v0.1.32 bytes 29AEEED5…5A4A. Carried, character for character in substance; "that map" parallels "those maps".
STATUS: PENDING (L611) and the first DISCHARGE sentence ("met by the promotion of these bytes") are byte-same, as in every
promoted predecessor.

### 5c. R_DELTA, L589 — IF_THEN
"BORN, replacement realization and heat are not labelled δ without another bound account (C1339 L95)". C1339 L95: "Do not label
BORN, replacement realization or heat as δ without another bound account." The three nouns are the contact's, in its order and
its words; "or" under "Do not" becomes "and" under "are not" (same reading).

### 5d. SOURCE USE (fold and unfolding), L629–L630 — IF_THEN (one remark, MAYBE)
- "(C1339 L99)" after "five restrictions IF_THEN, R_ONE and R_ARITY MAYBE, R_DELTA NO and the joint reading NO". C1339 L99: "The
  five settled findings remain carried. The tested joint identification on 6 → 7 and 7 → 8 remains **NO**, through R_DELTA; the
  independent stability questions remain **MAYBE**." It carries the five, the NO through R_DELTA and the MAYBE. Remark (MAYBE,
  locator form): L99 does not use the word IF_THEN (supplied by the next clause) and does not name R_ONE and R_ARITY (they are
  named with MAYBE at C0853 L11, L17 and C1339 L96, cited at L639, L647 and L590).
- "the five IF_THEN are C0853 L12–L15 and L18": C0853 L12 R_MANY **IF_THEN**; L13 R_ADMISSION "**IF_THEN** for R_ADMISSION’s MUST
  condition"; L14 R_FOLDABLE_ONES "**IF_THEN** for this four-root accounting"; L15 R_POLARITY "**IF_THEN** under the held
  member-by-identity reading"; L18 R_DIRECTION **IF_THEN**. Five lines, five IF_THEN; L16 (R_DELTA) and L17 (R_ARITY) are MAYBE
  and are not in the range. The line that reads R_DELTA and the joint meet MAYBE (C0853 L63) is no longer cited beside the NO.
- "The one strict link is link 2 → 3 (C1339 L30, L33)": L30 "There is exactly one retained strict link to which the calibrated
  condition applies positively:"; L33 "link 2 → 3" (L31 blank, L32 a code fence). Both carried.

### 5e. CHANGE 0.1.35 note, account of the two withdrawn drafts (L11–L15) — IF_THEN
- v0.1.33: PRIOR_v0.1.33.mal is B0F835AD…71EB; PRIOR_RUN_RECORD_0133.md is 7B51C031…ACCA. Both SAME (prefix and suffix).
- "eight NOT_SAME, the first being that it gave R_DELTA and the joint reading as IF_THEN and MAYBE where the contacts read NO":
  PRIOR_RUN_RECORD_0133.md lists F1–F8 NOT_SAME (L293–L300; L315 "Reading review: eight NOT_SAME"); F1: "R_DELTA "IF_THEN" and
  JOINT "MAYBE" relabel the contacts' NO". SAME.
- v0.1.34: PRIOR_v0.1.34.mal is C01BB911…B6F0; PRIOR_RUN_RECORD_0134.md is 0730D25B…9930. Both SAME.
- "ONE NOT_SAME, corrected in (3)": PRIOR_RUN_RECORD_0134.md has one NOT_SAME, G1 (its L349, L375, L399): 0134 L453, "CPLR is its
  reading of the predecessor's restrictions on link 2 → 3", byte-same as V0132 L415. Item (3) of the note: "in L415 "the
  predecessor's" becomes "v0.1.19's"". G1 is the line item (3) corrects. SAME.
- "Two unpromoted drafts were checked independently and are withdrawn": both records are independent-check records; neither
  draft has a promotion record among the contacts; "withdrawn" is the drafter's own act (no held record needed or contradicting).
- "This version is drafted from V0132": the diff base is V0132 and section 2b finds only the enumerated changes.
- "has no native check": no native reply on these bytes is among the contacts; nothing contradicts it.

### 5f. Present-tense sentences and the change of predecessor

Searched outside the retained CHANGE notes (L41–L369, history) for "predecessor", "this successor", "this file", "pending
promotion", "PROMOTED" / "promoted", also "this specification", "these bytes", "this version", "successor":

| Line | Text | Verdict |
|---|---|---|
| L6 | "v0.1.32, PROMOTED (receipt RV0132); … predecessor preserved (contact V0132)" | IF_THEN (RV0132 L4, L12–L17). |
| L7 | "Successor to the promoted v0.1.32 (contact V0132; receipt RV0132)" | IF_THEN. |
| L371 | METHOD "promoted 2026-11-02 16:47" | not about this object's predecessor; byte-same. |
| L376 | ORIGIN: `2026-11-11 23:36 "now" (draft this successor)` | MAYBE. Byte-same as V0132, where "this successor" already did not denote v0.1.32 (the entry is of 2026-11-11); not made false by the change of predecessor, but "this" does not denote v0.1.35 and ORIGIN has no entry for this draft (prior record 7.4). |
| L379 | "the restriction texts that need a successor" (of R292 L11) | history of a statement; IF_THEN. |
| L448, L453 | "Earlier promoted version: V0111 …", "Earlier promoted version: V0119 …" | IF_THEN. |
| L457 | "CPLR is its reading of v0.1.19's restrictions" | IF_THEN (5a). The only CONTACTS sentence that was false in v0.1.34; corrected. |
| L463 | "the unpromoted v0.1.25 draft" | IF_THEN (history). |
| L472–L473 | "The promoted predecessor of this file is V0132, with RV0132, Claude's record of Devon's promotion of it (2026-11-14 00:57 "promote")" | IF_THEN (RV0132 L6). |
| L490, L515–L516, L560, L587, L604, L662, L680–L681 | "predecessor openings", "successor's F", "predecessor identities", "predecessor coupled state → successor coupled state" | world-state vocabulary, not versions; not affected. |
| L605 | "these bytes record that act and do not perform it" | byte-same as v0.1.34; carried (G11). |
| L609 | "this specification is that map, pending promotion" | IF_THEN: these bytes are PROPOSED (L2). |
| L614 | "met by the promotion of these bytes, recorded by its receipt" | conditional on promotion; IF_THEN. |
| L618, L622 | "decided as stated below"; "That form stands by Devon's promotion of v0.1.32 (RV0132 L32–L34)" | IF_THEN (byte-same as v0.1.34; RV0132 L32–L34). |
| L627, L701, L720, L736, L741 | "This file therefore states …", "this file's restriction texts", "this file's R_REC texts", "CHECK_FORM(this file)", "of this file, byte for byte" | each true of these bytes. |
| L675 | "This does not change the promoted obligation’s status." | a quotation of CRJA L31; history. |
| L714 | "a successor binds them as arguments" | about a later version; IF_THEN. |

No present-tense sentence outside the retained notes is made false by V0132 now being the predecessor.

## 6. G1–G20 of PRIOR_RUN_RECORD_0134.md in v0.1.35

| Prior | State | Where |
|---|---|---|
| G1 (NOT_SAME, CPLR "the predecessor's") | **closed** | L457; note item (3). |
| G2 (W8; W10.1 locators; W10.4 recognizer; V1 vs meet; vectors not executed) | carried | section 4; L37 still says neither vector has been executed on these bytes. |
| G3 (prose line starts) | narrowed | "expected byte count" is gone (L35–L37 reworded); L700 "scopes," and L634 "O_ line's condition." are byte-same; L36 now begins "expects". |
| G4 (note wording) | closed in the note; one residue | Items (2), (9), (12) now describe what changed. L631 (byte-same) still says "a condition is added to TARGET". |
| G5 ("the replaced realization") | **closed** | L589 has C1339 L95's words (5c). |
| G6 (C0853 L63 beside the NO) | **closed** | L629 (5d). |
| G7 (C1339 L30 only) | **closed** | L630 "(C1339 L30, L33)" (5d). |
| G8 (WHAT(MAYBE) second clause) | carried | L529–L530 byte-same. |
| G9 (R199, R155 in FOR_WHAT(BECAUSE)'s list; R201 cited nowhere; "seed readings and RESTRICTION READINGS only") | carried | L513, L446–L447 byte-same. |
| G10 (no "rested on by" list for the new contacts) | carried | L470–L473 byte-same. |
| G11 (discharge recorded, STATUS PENDING, in O_next) | carried | L605–L606, L692 byte-same. |
| G12 (C1339 L88 names SUBJECT; whether the condition changes the obligation) | carried | L594, L631–L633 byte-same. |
| G13 (target link 7 → 8 and REQUIRED against the condition and the NO) | carried | L370, L592, L583, L649 byte-same. |
| G14 (seed cells in tension, carried by a proposal sentence outside the seed bytes) | carried | L503–L504, L521–L522, L487–L489, L550–L558, L515; L633–L634. |
| G15 (tail of SOURCE USE (two subjects)) | carried | L622–L624 byte-same. |
| G16 ("is proposed as NOT_SAME" beside "decided") | carried | L596, L618 byte-same. |
| G17 (R_FOLDABLE_ONES open operand; R_MANY and R243 L15) | carried | L587, L643, L707, L528 byte-same. |
| G18 (no order among the five 2026-11-14 readings in the rule) | carried | L699–L702, L748–L760 byte-same. The paragraph at L629 now separates the five IF_THEN (C0853) from the NO (C1339); the notes for the third vector do not. |
| G19 (DISCHARGE list stopped at v0.1.19) | **closed** | L615 (5b); note item (8). |
| G20 (small ambiguities; what the R_DELTA NO is a verdict of) | narrowed | The note's "those joins" is now "the agreement joins of those links" (L10). Carried: "beside it" (L370, L583), "those agreement joins" (L589), "settles it" (L590), the parenthesis at L519, the vector line `R_DELTA NO`. |

## 7. Other points in the differing lines

1. MAYBE (form): the five IF_THEN have two locators in the file — the CHANGE note keeps "five restrictions IF_THEN (C0853 L63)"
   (L9), the paragraph now gives "C0853 L12–L15 and L18" (L629). Both are accurate (L63: "five IF_THEN restrictions").
2. MAYBE (form): L629's "(C1339 L99)" stands for five clauses of which the contact line words three (5d).
3. MAYBE (wording, residue of G4): L631 "a condition is added to TARGET" beside note item (2) "a condition and a clause on the
   unfolding account".
4. Form only: L629 is now one long line in a wrapped paragraph (as L619, L623 already are). L615 puts the v0.1.32 sentence after
   "reading R210 L9–L13.", so the receipts are listed in two sentences; nothing is misattributed.
5. The version numbers 0.1.33 and 0.1.34 have no retained CHANGE note (earlier unpromoted drafts have notes labelled
   "(unpromoted)", L48); the CHANGE 0.1.35 note names both drafts, their hashes and their records and says they are withdrawn and
   that this version is drafted from V0132. Consistent with the diff; noted only.
6. Nothing in the differing lines was found wrong or unsupported.

## Findings table

| # | Verdict | v0.1.35 lines | Cause |
|---|---|---|---|
| — | (no NOT_SAME, no NO) | | |
| H1 (G2) | MAYBE | whole file | W8; W10.1 locators in eleven contacts not held; W10.4 native recognizer; V1 declares IF_THEN against a MAYBE meet; second and third vectors not executed. |
| H2 (G3) | MAYBE | L36, L700, L634 | Prose lines beginning "expects", "scopes," and "O_ ". |
| H3 | MAYBE | L376 | ORIGIN's "(draft this successor)" is of 2026-11-11; no ORIGIN entry for this draft. Byte-same as V0132. |
| H4 | MAYBE | L629, L9 | "(C1339 L99)" does not word IF_THEN or name R_ONE / R_ARITY; two locators for the five IF_THEN. |
| H5 (G4 residue) | MAYBE | L631 | "a condition is added to TARGET" beside note item (2). |
| H6 (G8) | MAYBE | L529–L530 | WHAT(MAYBE)'s second clause is a negative finding. |
| H7 (G9) | MAYBE | L513; L446–L447 | BECAUSE list keeps R199, R155; R201 cited nowhere outside CONTACTS. |
| H8 (G10) | MAYBE | L470–L473 | No list of the places that rest on the new contacts. |
| H9 (G11) | MAYBE | L605–L606, L692 | Discharge recorded; STATUS PENDING; in O_next. |
| H10 (G12) | MAYBE | L594, L631–L633 | C1339 L88 asks a change at SUBJECT; whether conditioning the O_ line and TARGET changes the obligation. |
| H11 (G13) | MAYBE | L370, L592, L583, L649 | Target link 7 → 8 and REQUIRED against the condition and the NO. |
| H12 (G14) | MAYBE | L503–L504, L521–L522, L487–L489, L550–L558, L515 | Seed cells carried only by L633–L634, a proposal sentence outside the seed bytes. |
| H13 (G15) | MAYBE | L622–L624 | Tail names "no shed receipt is located" and MAYBE, not NO. |
| H14 (G16) | MAYBE | L596 | "is proposed as NOT_SAME" beside L618 "decided". |
| H15 (G17) | MAYBE | L587, L643, L707, L528 | R_FOLDABLE_ONES open operand; R_MANY and R243 L15. |
| H16 (G18) | MAYBE | L699–L702, L748–L760 | No order among the five 2026-11-14 readings in the rule. |
| H17 (G20) | MAYBE | L370, L583, L589, L590, L519, L709 | Small ambiguities of reference; what `R_DELTA NO` is a verdict of. |

CHECK_FORM meet: MAYBE (no NO, no NOT_SAME in W1–W10). Custody: IF_THEN. Diff against v0.1.34: IF_THEN. Diff against V0132 and
the CHANGE 0.1.35 note: IF_THEN. Third and fourth vectors' expected bytes: SAME as recomputed. Review of the differing lines: no
NOT_SAME, no NO. Prior G1, G5, G6, G7, G19 closed; G3, G4, G20 narrowed; G2, G8–G18 carried.

## For the drafter: must change before handover (NOT_SAME / NO)

None.

## For the drafter: open operands (MAYBE)

1. H1 (G2) — W8 (engine admission); W10.1 locator resolution in the eleven LAW_CLAUSE contacts not held (FPP, SKEL, FRAME, JUNCTIONS, INV, PROOF, TICK, TRACE, BIND, GROUND, CGRL_TEXT); W10.4 native recognizer; V1 declares IF_THEN while this checker's form meet is MAYBE (the state at RV0132 L23–L28); the second and third vectors have not been executed on these bytes (L37 says so).
2. H2 (G3, narrowed) — L36 begins "expects does not change." (not the word "expected"; a shorter-prefix recognizer would see it); L700 begins "scopes,"; L634 begins "O_ line's condition." All three are prose. Native lexical recognizer not available to this checker.
3. H3 — L376: ORIGIN's `2026-11-11 23:36 "now" (draft this successor)` is byte-same as V0132 and does not denote v0.1.35; ORIGIN has no entry for the drafting of this successor (the CHANGE note gives the sources).
4. H4 — L629: "(C1339 L99)" follows five clauses; L99 words the NO through R_DELTA, "five settled findings" and "the independent stability questions remain MAYBE", and does not name R_ONE or R_ARITY (C0853 L11, L17; C1339 L96). The five IF_THEN are located at C0853 L63 in the CHANGE note (L9) and at C0853 L12–L15, L18 in L629; both accurate.
5. H5 (G4 residue) — L631: "a condition is added to TARGET"; note item (2) now says "a condition and a clause on the unfolding account".
6. H6 (G8) — L529–L530: the second clause of WHAT(MAYBE) is accurate to C1339 L103 but is not a reading of something carried MAYBE.
7. H7 (G9) — L513: FOR_WHAT(BECAUSE)'s BECAUSE list keeps R199 and R155 though the clause they grounded is gone. L446–L447: "They support seed readings and RESTRICTION READINGS only" — R201 is cited nowhere outside CONTACTS; R155, R098, DSUB, R199 are in no RESTRICTION READINGS line.
8. H8 (G10) — L470–L473: the new contacts have no "rested on by" list (CN0125 L464–L465 and CEFF L468–L469 have one). Nothing stated is false; if a list is added it must include the seed cells FOR_WHAT(INSIDE_OUTSIDE) and WHAT(MAYBE).
9. H9 (G11) — L605–L606, L692: whether Devon's DECIDE on v0.1.32's obligation (RDREC L10–L11) carries to the byte-same obligation of these bytes; STATUS: PENDING and O_next membership rest on "states only what these bytes can state"; no DISCHARGE line on the second obligation.
10. H10 (G12) — L594, L631–L633: C1339 L88 lists its change at SUBJECT (V0132 L548); SUBJECT's bytes are unchanged and the distinction is in the O_ line (disclosed). Whether the new condition changes the first obligation is Devon's.
11. H11 (G13) — L370, L592, L583, L649: TARGET keeps link 7 → 8 for the first obligation while the identification on that link is NO; what REQUIRED asks there, and on which retained tick the junction-product fold is identified (C1339 L30–L33: one strict link, 2 → 3, the second obligation's subject). Left to Devon at L632–L633.
12. H12 (G14) — L503–L504, L521–L522, L487–L489, L550–L558, L515: seed cells that speak of "FPP's fold of that tick", "the fold's coupling", the candidate MANY → ONE and "this fold", carried only by L633–L634, a sentence in a paragraph marked as a proposal and outside the seed bytes (inputs/seed_36.mal does not carry it).
13. H13 (G15) — L622–L624: the tail covers lines that say "no shed receipt is located" or MAYBE; the first obligation's lines now also say NO, and R_DELTA (not a cell) names link 2 → 3 for its calibration.
14. H14 (G16) — L596: "Its subject is proposed as NOT_SAME …" beside L618 "decided as stated below" and L621–L622 "That form stands by Devon's promotion of v0.1.32".
15. H15 (G17) — L587, L643, L707, L528: R_FOLDABLE_ONES still names "Open operand FPP_PRODUCT_FOLDABLE_ONE_MEMBERSHIP_AND_Q1_CONTRIBUTION"; the block reads IF_THEN "for the four-root accounting", the vector line is unscoped, and neither the block nor WHAT(MAYBE) says whether the operand is closed, narrowed or carried. R_MANY: R243 L15 (MAYBE) is not addressed by C0853 L12.
16. H16 (G18) — L699–L702, L748–L760: the rule takes "the 2026-11-14 readings" where records differ, but C0853 L16/L63, C1032 and C1305 read R_DELTA and the joint line MAYBE while C1330 and C1339 read NO; the order among arguments 8–12 is stated only at L646 (and, for the paragraph, at L629). CERT, R239 and R240 read other links and remain arguments.
17. H17 (G20, narrowed) — "beside it" (L370, L583); "those agreement joins" (L589) without antecedent in its sentence; "settles it" (L590); the mixed parenthesis at L519; and `R_DELTA NO` (L709) as a verdict of the identification on links where the restriction's own text says it applies only on an identified fold (worded at L645–L646, not expressible in the vector line).

OVERALL: no NOT_SAME and no NO exists in custody, either diff, CHECK_FORM (form meet MAYBE on W8 and W10) or the review of the lines that differ from v0.1.34; the prior record's one NOT_SAME (G1) is closed at L457; the third vector's expected `R_DELTA NO` / `JOINT NO` is its exact output, SAME as recomputed, and is not a NO finding.
