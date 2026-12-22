<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-@HASH@'; base-uri 'none'; form-action 'none'">
<title>FabricSpec · One delivery per pair</title>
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
<main><header><p class="tag">FabricSpec / Contact 14 · Developer preview · PROPOSE</p>
<h1>Who receives the first pair?</h1>
<p>Post two words on each side. Compare two delivery orders. Both readers are attached to the first left posting. One attempts only the first delivery. The other attempts them all.</p><p><a href="../index.html">Back to Studio</a></p></header>
<section><h2>1 · Build a delivery schedule</h2>
<div class="row"><button class="go" id="demo">First in queue</button><button id="second">Second in queue</button><button id="pause">Pause before delivery</button><button id="reverse">Reverse publisher</button><button id="claims">Held claims</button><button id="extra">Reenter chain</button><button id="scan">Reenter live scan</button><button id="drop">Withdraw one</button><button id="copied">Copy one</button></div>
<div class="fields"><label>Receiving<select id="mode"><option value="chain">Right publishes</option><option value="reverse">Left publishes</option><option value="live">Live scan · inline only</option></select></label>
<label>Source<select id="basis"><option value="shared">Shared earlier word</option><option value="distinct">Distinct equal words</option><option value="claims">Visit and result claims</option></select></label>
<label>Resumption<select id="timing"><option value="step">Queue</option><option value="inline">Inline</option></select></label>
<label>Nested postings<input id="nested" maxlength="5" placeholder="LR or empty"></label></div>
<label>Actions · up to 64, including 16 postings<textarea id="actions" style="min-height:65px" rows="2"></textarea></label>
<div class="row"><button class="go" id="run">Run draft</button><button id="empty">Start empty</button><button id="left">Post left</button><button id="right">Post right</button><button id="undo">Undo</button></div>
<small>Each nested letter L or R adds a posting during the next pair’s delivery. Queue mode allows pausing between calls. The live scan requires inline delivery.</small>
<p id="status" role="status"></p></section>
<div id="live" hidden><section><h2>2 · Compare the readers</h2>
<div class="grid"><div class="use"><div class="tag">First only · uses</div><strong id="firstState"></strong><span id="firstDetail"></span></div><div class="use"><div class="tag">Every pair · uses</div><strong id="allState"></strong><span id="allDetail"></span></div></div>
<p id="notice"></p><small id="postings"></small><pre id="returns"></pre><pre id="gaps"></pre>
<h2>3 · Choose a continuation</h2>
<pre id="queue"></pre><div class="row"><label>Position <input id="turn" type="number" min="1" value="1"></label><button class="go" id="take">Take</button><button id="drain">Drain queue</button><button id="withdraw">Withdraw</button><button id="copy">Copy and run twice</button><span id="pending"></span></div>
<small>Positions change as the queue advances. Withdraw removes one pending call and prevents it advancing to later publications. Copy is a deliberate duplicate-delivery control.</small>
<details><summary>Action history</summary><pre id="timeline"></pre></details></section>
<section><h2>4 · Inspect ordered parents</h2>
<div class="row"><select id="node" aria-label="Record to trace"></select><button id="trace">Show WHENCE</button><button id="verify">Verify by replay</button></div>
<pre id="proof"></pre><small>Record numbers are local to the replay. WHEN is registration order in the evidence. See the timeline for delivery order.</small><code id="pin"></code></section></div>
<details open><summary>Save and reopen</summary>
<div class="row"><button id="save">Save cut</button><button id="restore">Restore cut</button><button id="export">Show checkpoint</button><button id="draft">Show draft</button><button id="import">Open JSON</button></div>
<textarea id="json" aria-label="Request or checkpoint" placeholder="Paste a request or saved checkpoint"></textarea>
<small>Save holds one cut until the page closes. Copy JSON to keep a draft or checkpoint. Imported drafts wait for Run draft.</small></details>
<details><summary>Which conditions are supplied?</summary>
<p>The host supplies a publishing direction, fresh postings, an uninterrupted handoff from waiting to delivering, and one invocation per continuation. A visitor follows the successor carried by each publication. This example uses serial JavaScript actions. Publication history remains available. Completion depends on scheduling.</p>
<p>The first left posting opens a contact. A reader receives through it only when the pair’s ordered left parent reaches that opening. Numerical labels and comparison counts are added after execution.</p></details></main><script>@CODE@</script></html>