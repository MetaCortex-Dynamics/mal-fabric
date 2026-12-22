<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-@HASH@'; base-uri 'none'; form-action 'none'">
<title>FabricSpec · Crossing turns</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f3ee;color:#132f32;font:16px/1.5 system-ui}main{max-width:1080px;margin:auto;padding:clamp(14px,3vw,36px)}
header,section,details{margin-bottom:18px}header{border-top:4px solid #126456;padding-top:15px}
h1,h2,p{margin:0 0 9px}h1{font-size:clamp(30px,4vw,44px);line-height:1.15;letter-spacing:-.04em}h2{font-size:19px}small,.tag{font-size:13px;color:#436361}.tag{letter-spacing:.10em;text-transform:uppercase;font-weight:700}
section,details{background:#fff;border:1px solid #c5d4cd;border-radius:14px;padding:clamp(12px,2vw,22px);min-width:0}button,input,select,textarea{font:inherit;border-radius:6px;border:1px solid #91aaa3;color:inherit;background:white;max-width:100%;padding:8px 11px}
button,summary{cursor:pointer;font-weight:600}button{font-size:14px;min-height:41px}button:hover{background:#ecf6ed}button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #c58532}
.go{background:#126456;color:#fff;border-color:#126456}.go:hover{background:#0b4f4a}.row,.fields{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 12px}.fields label{flex:auto;font-size:14px;font-weight:600}.fields select,.fields input{display:block;width:100%;margin-top:4px;font-weight:400}input[type=number]{max-width:110px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:12px 0}.use{padding:16px;background:#e8f5f1;border-radius:9px;min-width:0}.use:nth-child(2){background:#edf1f9}
strong{font-size:20px;display:block}#notice{border-left:4px solid #b47527;padding:4px 12px;min-height:32px}#status{font-weight:600;color:#17534c}.mono,pre,textarea,code{font:14px/1.55 ui-monospace,Consolas,monospace;overflow-wrap:anywhere;white-space:pre-wrap}pre{max-height:360px;overflow:auto;margin:7px 0}#proof{background:#123436;color:#f3fcfe;padding:16px;border-radius:8px;min-height:80px}textarea{width:100%;min-height:150px}#pin{display:block;color:#4a6767;font-size:12px}#returns{padding:10px;background:#f4f6f5}
@media(max-width:620px){.grid{grid-template-columns:1fr}.fields label{flex-basis:45%}button{flex-grow:1}.fields input[type=number]{max-width:100%}h2{font-size:18px}}
</style>
<main><header><p class="tag">FabricSpec / Contact 13 · Developer preview · PROPOSE</p>
<h1>Which claim resumes?</h1>
<p>Two equal claims meet two answers. Start all four turns, then finish them in order 1, 3, 2, 4. Compare which claim each answer actually used.</p><p><a href="../index.html">Back to Studio</a></p></header>
<section><h2>1 · Choose a comparison</h2>
<div class="row"><button class="go" id="demo">Keep opening</button><button id="top">Read current top</button><button id="parent">Pause at parent</button><button id="pause">Pause all four</button><button id="cut">Withdraw first</button><button id="repeat">Repeat result</button><button id="foreign">Forward borrowed visit</button><button id="extra">Fixed extent</button><button id="liveCase">Live enumeration</button></div>
<div class="fields">
<label>Destination<select id="mode"><option value="retained">Retain opening</option><option value="top">Look up at resume</option></select></label>
<label>Split visit at<select id="stage"><option value="job">Job opening</option><option value="parent">Parent opening</option></select></label>
<label>Visit enumeration<select id="extent"><option value="fixed">Fix prior extent</option><option value="live">Follow append</option></select></label>
<label>Presented binding<select id="change"><option value="borrow">Borrow live visit</option><option value="own">Original</option><option value="unused">Unused visit</option><option value="rebuild">Rebuilt</option></select></label>
<label>Routing<select id="route"><option value="forward">Forward binding</option><option value="preserve">Keep opening</option><option value="all">Forward all</option><option value="separate">Separate</option></select></label>
<label>Width<select id="width"><option>3</option><option>27</option></select></label><label>Depth<input id="depth" type="number" min="1" max="27" value="2"></label></div>
<label>Schedule · up to 64 actions including at most 20 deliveries<textarea id="actions" style="min-height:80px" rows="3"></textarea></label>
<div class="row"><button class="go" id="run">Run draft</button><button id="empty">Start empty</button><button id="undo">Undo</button></div>
<details><summary>Append a delivery</summary><div class="row">
<button id="oldVisitPlus">Visit + supply on first meeting</button><button id="oldVisit">Old visit</button><button id="oldResult">Old result</button><button id="oldRole">Old role</button><button id="oldSupply">Presented supply</button><button id="ownSupply">Original supply</button></div>
<div class="row"><button id="freshVisit">Fresh visit</button><button id="freshResult">Fresh result</button><button id="freshRole">Fresh role</button><button id="freshSupply">Fresh supply</button></div></details>
<small>Each preset starts a new comparison. Withdraw discards one queued or posted visit turn. Both jobs are already waiting at the empty cut.</small>
<p id="status" role="status"></p></section>
<div id="live" hidden><section><h2>2 · Compare actual uses</h2>
<div class="grid"><div class="use"><div class="tag">Original job</div><strong id="oldState"></strong><span id="oldDetail"></span></div><div class="use"><div class="tag">Fresh job</div><strong id="newState"></strong><span id="newDetail"></span></div></div>
<p id="notice"></p><p class="tag">Visit turns · claim + answer</p>
<div class="row"><label>Turn <input type="number" id="turn" min="1" value="1"></label><button id="start">Start</button><button class="go" id="resume">Resume</button><button id="withdraw">Withdraw</button><span id="pending"></span></div>
<pre id="turns"></pre><small>Pairing compares what each turn used with its own intended pair. Enumeration flags duplicate meetings of the very same claim and answer. Withdrawing a turn does not recall other work.</small><pre id="returns"></pre><p class="tag">Delivery sequence</p><pre id="timeline"></pre>
<small>Cards count outputs attributable to one answer. An output can pass the parent check even when it took a different claim. Parent fidelity checks whether the actual claims used the supplied visit and result. It cannot authenticate a binding.</small></section>
<section><h2>3 · Inspect ordered parents</h2>
<div class="row"><select id="node" aria-label="Record to trace"></select><button id="trace">Show WHENCE</button><button id="verify">Verify by replay</button></div>
<pre id="proof"></pre><small>Record numbers are local to the replay. WHEN is registration order in the evidence. See the timeline for delivery order.</small><code id="pin"></code></section></div>
<details open><summary>Save and reopen</summary>
<div class="row"><button id="save">Save cut</button><button id="restore">Restore cut</button><button id="export">Show checkpoint</button><button id="draft">Show draft</button><button id="import">Open JSON</button></div>
<textarea id="json" aria-label="Request or checkpoint" placeholder="Paste a request or saved checkpoint"></textarea>
<small>Save holds one cut until the page closes. Copy JSON to keep a draft or checkpoint. Imported drafts wait for Run draft.</small></details>
<details><summary>Which conditions are supplied?</summary>
<p>Each claim and answer is a separate occurrence. The host supplies private job and parent openings, uninterrupted entry and one completion or withdrawal per turn. The receiver retains its opening before suspension. The top control instead looks up the latest opening at resume. Stack entries have no individual exit effects. This example models serialized actions with crossing intervals.</p>
<p>Visit + supply presents one new supply inside the first meeting with an already offered answer. A fixed extent visits only the original offers. Live enumeration can reach the new offer again. Both versions use append-only lists. Neither establishes unique ticket origin or support for parallel mutation.</p></details></main><script>@CODE@</script></html>