<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>FabricSpec · Local Studio</title>
<style>
*{box-sizing:border-box}
:root{--ink:#1a3041;--line:#d7dee4;--soft:#eef2f5;--a:#095c54;--mint:#e0f4ec;--warm:#fff1d6}
body{margin:0;background:#f4f6f7;color:var(--ink);font:15px/1.5 "Segoe UI",sans-serif}
header,.bar,nav,.row{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
header{background:#102635;color:white;padding:13px 2.5vw;gap:24px}
strong.logo{font-size:21px;letter-spacing:-.6px}strong.logo span{color:#8bd7bf;font-weight:400}
header small{color:#b2c6d1;letter-spacing:1px}
nav button{color:#cee0eb;background:none;border:1px solid transparent}
nav button[aria-pressed=true]{background:#264654;color:white}
main{max-width:1780px;margin:auto;padding:16px 2vw}
h1,h2,h3,p{margin:0}h1{font-size:23px;letter-spacing:-.6px}h2{font-size:17px}h3,.caps{font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#536978}
p{margin:6px 0}small,.muted{color:#546b7c}small{font-size:13px}.push{margin-left:auto}
button,select,input,textarea{font:inherit;color:inherit;background:white;border:1px solid #bdcbd5;border-radius:7px;padding:7px 11px;max-width:100%}
button,select{cursor:pointer}button{font-weight:600;font-size:14px}button:hover{border-color:#0f847c;color:#075a51;background:var(--mint)}button:disabled{opacity:.45;cursor:default}
button:focus-visible,select:focus-visible,textarea:focus-visible,input:focus-visible{outline:3px solid #309ba6;outline-offset:2px}
.primary{background:var(--a);border-color:var(--a);color:white}.warn{color:#9e412f}
label{font-size:13px;font-weight:600;display:block;margin-top:8px}label input,label textarea{width:100%;margin-top:3px;font-size:14px;font-weight:400}
code,pre,textarea,.mono{font:13px/1.45 Consolas,monospace;overflow-wrap:anywhere}pre{white-space:pre-wrap}
textarea{resize:vertical;width:100%}
.bar{margin-bottom:12px;gap:10px}
.panel{background:white;border:1px solid var(--line);border-radius:13px;padding:15px;min-width:0;box-shadow:0 2px 5px #15374c04}
.layout{display:grid;grid-template-columns:minmax(215px,.85fr) minmax(420px,2.15fr) minmax(250px,1.05fr);align-items:start;gap:13px}
.half{display:grid;grid-template-columns:1fr 1fr;gap:15px}
.stack>*+*{margin-top:13px}
.scroll{overflow:auto}.rules,.events{max-height:67vh;overflow:auto;margin-top:10px}.events{max-height:39vh}
.rules button,.events button{display:block;text-align:left;width:100%;border:1px solid transparent;border-bottom-color:#edf1f2;border-radius:4px;padding:8px;overflow-wrap:anywhere}
.rules small{display:block;font-size:12px;font-weight:400}.rules button[aria-pressed=true],.events button[aria-pressed=true]{background:var(--mint);border-color:#8ac4b5;color:#08584d}
.events button{display:grid;grid-template-columns:34px 1fr 1fr 64px;gap:5px;font-size:13px;align-items:center}
#search{width:100%;margin-top:12px}#diagram{background:radial-gradient(#d6e1e4 .8px,transparent .8px) 0 0/15px 15px,#f8fbfc;border:1px solid #e0e8eb;border-radius:10px;margin:12px 0;overflow:auto}
svg{display:block;width:100%;min-width:410px}g[role=button]{cursor:pointer}g[role=button]:hover rect,g[role=button]:focus rect{stroke:#d08230;stroke-width:2}
.badge{background:var(--mint);color:var(--a);font-size:12px;border-radius:20px;padding:4px 9px;font-weight:600}
.note{padding:10px 13px;background:var(--soft);border-radius:8px;font-size:14px;overflow-wrap:anywhere}
#status{margin-bottom:14px;border-left:4px solid #619e90}#status.error{background:var(--warm);border-color:#cc7c37}
#libraryLabel{margin:0}#library{max-width:min(70vw,320px)}#diff{white-space:pre-wrap}#witness,#uses,#impact,#effects{overflow:auto;max-height:32vh}#uses button{text-align:left;overflow-wrap:anywhere}#verification{margin-bottom:12px;border-left:4px solid var(--a)}details{margin-top:10px}summary{cursor:pointer;font-weight:600;font-size:14px}
table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid var(--line);text-align:left;padding:12px}th{font-size:13px}tr.win{background:var(--mint)}.legend{padding:8px;font-size:13px;color:#51697a}
#response{height:55vh;background:#152d3c;color:#def5ec;padding:14px;border-radius:8px;overflow:auto}
[hidden]{display:none!important}
@media(max-width:1080px){.layout{grid-template-columns:1fr 2fr}.layout>aside:last-child{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:14px}.layout>aside:last-child>*{margin-top:0}}
@media(max-width:720px){.layout,.half,.layout>aside:last-child{display:flex;flex-direction:column}.layout>*,.layout>aside:last-child>*{width:100%}.rules{max-height:190px}header{gap:9px}main{padding:12px}.push{margin-left:0}.panel{padding:12px}}
#jointPane .row{gap:8px}#jointPane h2{overflow-wrap:anywhere}
.joint-grid{display:grid;grid-template-columns:minmax(270px,1fr) minmax(248px,.8fr) minmax(355px,1.45fr);gap:14px;align-items:start}
.joint-config{align-items:flex-end}.joint-config label{margin:0}.joint-config select{display:block;margin-top:3px;font-size:14px}
#jCount{width:78px}#jOffer{width:100%}#jRing{margin-top:10px}
.joint-pair{display:flex;flex:1;gap:4px;min-width:136px}
.joint-pair button{flex:1;background:#edf3f7;border-color:#d4e1e8;font:13px Consolas,monospace;padding:8px 4px}
.joint-pair button:hover,#jParents button:hover{background:var(--mint);border-color:#0f847c}
#jEvents{max-height:64vh}#jEvents button{grid-template-columns:33px 29px 22px 1fr;align-items:center}
#jEvents button em{font:12px "Segoe UI",sans-serif;color:#865114}
#jEvents button[aria-pressed=true]{border-left:4px solid var(--a)}
.joint-grid article>.row+.row,.joint-parents,#jSite{margin:12px 0}
.joint-parents{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.joint-parents button{padding:9px 5px;background:#f7fafb;font:14px Consolas,monospace}
.joint-parents strong{display:block;text-transform:uppercase;font:600 11px "Segoe UI",sans-serif;letter-spacing:1.5px;color:#546b7c;margin-bottom:5px}
#jProof{overflow:auto;max-height:37vh}#jSite[data-differ="1"]{background:var(--warm);border-left:4px solid #c38831}
#jAncestry{padding-top:10px;max-height:260px;overflow:auto}
@media(max-width:1000px){.joint-grid{grid-template-columns:1fr 1fr}.joint-grid>article:last-child{grid-column:1/-1}#jEvents{max-height:46vh}}
@media(max-width:680px){.joint-grid{grid-template-columns:minmax(0,1fr)}#jEvents{max-height:26vh}.joint-config .push{margin-left:0}.joint-config label:first-child{width:100%}}
#servicePane select{display:block;width:100%;margin-top:4px}#sCount{width:78px;display:block}
#servicePane .row{gap:8px}#servicePane .row label{flex:1;margin:0;min-width:96px}#servicePane .joint-config label{flex:0 1 auto}
#sProof,#sAncestry{overflow:auto;max-height:41vh}#sAttempts{margin:14px 0}#sAttempts .row{border-bottom:1px solid var(--line);padding-bottom:10px}#sControls{margin:8px 0}
#sControls button{background:var(--warm);color:#78400f}#sSummary,#sRecipient{white-space:pre-line}#sSummary[data-earned="1"]{background:var(--mint)}
#sAncestry{padding-top:10px}#servicePane button{overflow-wrap:anywhere}
.journal .row{margin:10px 0}.journal select{display:block;margin-top:4px;width:100%}.journal pre{overflow:auto;max-height:38vh}.journal .note{white-space:pre-wrap}.journal button{overflow-wrap:anywhere}.journal .row label{flex:1;min-width:96px}.journal input{max-width:100%}.journal .joint-grid{grid-template-columns:repeat(3,minmax(0,1fr))}@media(max-width:980px){.journal .joint-grid{grid-template-columns:minmax(0,1fr)}}
__WALK_STYLE__
</style>
<header><strong class="logo">FabricSpec <span>Studio</span></strong><button id="walkTab">Agent walk</button><nav id="studioNav" aria-label="Workspace"><button id="editTab">Construction</button><button id="jointTab">Joint receiving</button><button id="serviceTab">Service &amp; reuse</button><button id="transitionTab">Live edits</button><button id="interpretTab">Interpreter</button><button id="analyzeTab">Resources</button><button id="ownershipTab">Ownership</button><button id="commitmentTab">Commitment</button><button id="contactsTab">Contacts</button><button id="continuationTab">Continuation</button><button id="arrivalsTab">Arrivals</button><button id="groundingTab">Grounding</button><button id="distinctionTab">Distinction</button><button id="coverageTab">Coverage</button><button id="refusalTab">Refusal</button><button id="representationTab">Representation</button><button id="positionTab">Position identity</button><button id="individuationTab">Individuation</button><button id="localityTab">Locality</button><button id="confinementTab">Confinement</button><button id="accessTab">Access</button><button id="delegationTab">Delegation</button><button id="bindingTab">Binding</button><button id="fidelityTab">Fidelity</button><button id="resolutionTab">Resolution</button><button id="dependenceTab">Dependence</button><button id="interpositionTab">Interposition</button><button id="provisionTab">Provision</button><button id="allocationTab">Allocation</button><button id="returnTab">Return contacts</button><button id="agentTab">Agent console</button></nav><small class="push">LOCAL</small></header>
<div style="padding:0.5rem 1rem"><a href="interrupted-receiving/index.html">Interrupted receiving</a> · <a href="receiving-chain/index.html">Receiving chain</a></div>
<main id="studioMain">
<div class="bar"><h1 id="title">Receiving edits</h1><div id="finiteTools" class="row" style="flex:1"><code id="key"></code><button class="push" id="undo">Undo</button><button id="redo">Redo</button><button id="checkpoint" class="primary">Save workspace</button><button id="export">Save program</button><button id="load">Open JSON</button><input id="file" type="file" accept=".json" hidden></div></div>
<div class="note" id="status" role="status" aria-live="polite"></div>
<section id="editPane">
<div class="panel bar"><button id="lesson">Start small</button><label id="libraryLabel" hidden>Example <select id="library" aria-label="Open a verified example"></select></label><strong>Fixture</strong><select id="cache" aria-label="Cache"><option>miss</option><option>hit</option></select><select id="reader" aria-label="Reader"><option>print</option><option>preview</option><option>archive</option><option>none</option></select><select id="edit" aria-label="Requested edit"><option>print</option><option>archive</option></select><button id="fixture">Load example</button><small>Replaces draft · undo available</small><button id="run" class="primary push">Run construction</button></div>
<div class="panel bar"><strong id="openCount"></strong><span id="openHint" class="muted"></span><label class="push">Next input batch <input id="batch" value='["approval"]' size="18"></label><button id="resume">Continue run</button><button id="traceSave">Save trace</button><button id="verify">Verify run</button><button id="loadProof">Verify trace file</button><input type="file" id="proofFile" accept=".json" hidden></div>
<div class="note" id="verification" hidden></div>
<div class="layout">
<aside class="panel"><div class="row"><h2 id="ruleCount">Rules</h2><button class="push" id="add">+ Rule</button></div>
<input type="search" id="search" placeholder="Find rule or position" aria-label="Search rules and positions"><div id="rules" class="rules"></div></aside>
<div class="stack"><article class="panel"><div class="row"><h2>Receiving relationship</h2><span id="origin" class="badge push"></span></div><div id="diagram"></div><p id="focus" class="mono"></p><details id="why" open><summary>WHENCE · selected consequence</summary><pre id="witness" class="note"></pre></details><div class="row"><h2>Downstream uses</h2><button id="withdrawInput" class="push warn" disabled>Withdraw selected input</button></div>
<p class="row" id="uses"></p><small id="downstream"></small>
<details id="impactPanel" hidden><summary>Last withdrawal · impact on rules</summary><pre class="note" id="impact"></pre></details></article>
<article class="panel"><div class="row"><h2>Occurrences</h2><small id="counts"></small><button id="slice" class="push">Show ancestry</button></div>
<div class="legend">Offset · Position · Producer · Parents</div><div class="events" id="events"></div>
<details><summary id="pendingTitle">Waiting roles</summary><pre id="pending"></pre></details></article></div>
<aside class="stack">
<article class="panel"><h2 id="formTitle">Propose a rule</h2>
<datalist id="sites"></datalist><label>Rule name<input id="name" maxlength="64"></label>
<label>Left input<input id="left" maxlength="64" list="sites"></label>
<label>Right input<input id="right" maxlength="64" list="sites"></label>
<label>Output<input id="head" maxlength="64" list="sites"></label>
<p class="row"><button id="apply" class="primary">Apply to draft</button><button id="withdraw" class="warn">Withdraw</button></p>
<small>Leave a position blank to retain an incomplete rule. Save workspace keeps the draft and the run. Save a program to keep your work. A rerun starts from its input batches.</small></article>
<article class="panel"><h2>Compare</h2><p id="diff" class="note"></p><details><summary>Rule effects</summary><pre id="effects" class="note"></pre></details><button id="pin">Use draft as baseline</button></article>
<article class="panel"><h2>Program JSON</h2><label>FOR-WHAT · declared purpose<input id="purpose" maxlength="256"></label><button id="setPurpose">Set purpose</button><label>Ordered rules and input batches<textarea spellcheck="false" id="json" rows="7"></textarea></label><button id="parse">Load draft</button></article>
</aside></div>
</section>
<section id="jointPane" class="stack" hidden>
<article class="panel">
<div class="row joint-config">
<label>Ring · 3–6 pairs<input id="jPairs" value="AA AD AA" maxlength="32" size="19" spellcheck="false"></label>
<label>Work order<select id="jPolicy"><option value="first">First</option><option value="last">Last</option><option value="low">Low</option><option value="high">High</option></select></label>
<label>Ground<select id="jGround"><option value="C">C · grounded</option><option value="A">A · cold</option><option value="B">B · blocked</option></select></label>
<button id="jStart">Start new ring</button><button class="push" id="jDemo">Explore birth 37</button>
</div>
<p class="muted">Enter AA, AD, DA or DD for each pair. Start replaces this run only. The ground and work order are supplied choices. The finite editor stays separate.</p>
<div id="jRing" class="row" aria-label="Latest occurrence on each arm"></div>
<details><summary>Latest by arm · work order and limits</summary>
<p>Each button visits the latest record on its arm. First and last use offer order. Low and high choose the lowest or highest available arm, then the first offer on that arm. Held bindings wait for release. Ground A can yield several alternatives.</p>
<p>Up to 256 births including repeats, 1,024 actions, 4,096 outstanding bindings and 150,000 join attempts. A bulk step stops at the birth cap or when no binding is ready. Other limit refusals keep the previous checkpoint.</p></details>
</article>
<div class="joint-grid">
<aside class="stack">
<article class="panel stack">
<div class="row"><h2>Run</h2><span class="badge push" id="jState"></span></div>
<div class="row"><button id="jStep" class="primary">Step</button><input type="number" aria-label="Steps" id="jCount" min="1" max="256" value="12"><button id="jBulk">Run steps</button></div>
<p id="jBalance" class="muted"></p>
<h2 id="jQueue">Bindings</h2>
<select id="jOffer" aria-label="Offered binding"></select>
<p class="mono" id="jContact"></p>
<div class="row"><button id="jHold">Hold</button><button id="jFire">Fire selected</button></div>
</article>
<article class="panel stack"><h2>Branch from a checkpoint</h2>
<div class="row"><button id="jPin">Pin here</button><button id="jReopen" disabled>Reopen pin</button></div>
<p class="muted" id="jPinned">One pin in this tab. Export to keep it after closing.</p>
<div class="row"><button id="jSave">Save joint run</button><button id="jLoad">Open joint run</button><input id="jFile" type="file" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="jReceipt"></pre>
<div class="row"><button id="jRequest">Save request</button><button id="jInspect">Inspect in console</button></div></details></article>
</aside>
<article class="panel">
<div class="row"><h2>History</h2><small class="push" id="jTotal"></small></div>
<div class="row"><button id="jDifferent">Find earlier site</button><button id="jNewest">Newest</button></div>
<p class="muted">Newest first · offset, arm, seat, route</p>
<div id="jEvents" class="events" aria-label="Joint history"></div>
</article>
<article class="panel">
<div class="row"><h2 id="jSelected">Birth</h2><span class="badge push" id="jVia"></span></div>
<p id="jFrom" class="muted"></p>
<div class="joint-parents" id="jParents"></div>
<div id="jSite" class="note"></div>
<div id="jRetirement" class="note" style="margin-bottom:12px"></div>
<div class="row"><button id="jBack">Back</button><button id="jTraceSave">Save trace</button><button id="jRepeat" class="warn">Repeat binding</button></div>
<div class="row"><button id="jVerify">Verify selection</button><button id="jTraceLoad">Verify trace file</button><input type="file" id="jTraceFile" accept=".json" hidden></div>
<p class="muted" id="jControl">Negative control · repeat reuses the actual binding and adds a new birth.</p>
<details open><summary>WHENCE · selected occurrence</summary><pre id="jProof" class="note"></pre></details>
<details><summary id="jAncestryTitle">Ordered ancestry</summary><div class="row" id="jAncestry"></div></details>
</article>
</div>
</section>
<section id="servicePane" class="stack" hidden>
<article class="panel">
<div class="row joint-config"><label>Transport<select id="sTransport"><option value="persistent">Persistent</option><option value="closed">Closed · one arrival</option><option value="copy">Copy · delayed twin</option></select></label>
<label>Attempts<input id="sCount" type="number" min="1" max="4" value="2"></label>
<button id="sStart">Start new run</button><button id="sIssue">+ Holder</button>
<button class="push primary" id="sDemo">Delayed unit example</button></div>
<p class="muted">Start creates a new run with one holder. Add holders to share the same X and Y terminals. Each attempt needs both services. A unit on the common contact can wake a scan.</p>
<details><summary>Supplied assumptions and limits</summary>
<p>Persistent work permits another discharge on the earlier evidence. Closed admits one emission and a single mandatory delivery per holder. Copy places two units in transport for each emission. Only the observer sees the waiting twin. A retained local contact acknowledges delivery. The shared unit has no destination.</p>
<p>First qualifying attempt in creation order supplies the holder's first credit. All qualifying joins remain recorded. Retirement marks the holder locally and leaves its evidence available. No external effects are invoked. Per run, up to 16 holders, four attempts per holder and 256 actions.</p></details></article>
<div class="joint-grid">
<aside class="stack">
<article class="panel stack">
<div class="row"><h2>Local work</h2><span class="badge push" id="sProfile"></span></div>
<div class="row"><label>Holder<select id="sHolder"></select></label><label>Attempt<select id="sAttempt"></select></label></div>
<div class="row"><button id="sX">Serve X</button><button id="sY">Serve Y</button><button class="primary" id="sScan">Scan</button></div>
<p class="note" id="sContact"></p>
<div class="row"><button id="sEmit">Discharge</button><button id="sRetire">Mark retired</button></div>
<h2>Transport observer</h2>
<select id="sPacket" aria-label="Pending unit"></select>
<div class="row"><button id="sDeliver">Deliver unit</button><span class="muted" id="sWaiting"></span></div>
<small>A delivery activates the shared contact. Scan to inspect local work.</small>
</article>
<article class="panel stack"><h2>Checkpoint</h2>
<div class="row"><button id="sSave">Save run</button><button id="sLoad">Open run</button><input id="sFile" type="file" accept=".json" hidden><button id="sInspect">Console</button></div>
<details><summary>Receipt and request</summary><pre id="sReceipt"></pre><button id="sRequest">Save request</button></details>
</article>
</aside>
<article class="panel">
<h2>Attribution</h2><p id="sSummary" class="note"></p>
<div class="stack" id="sAttempts"></div>
<h3>Unsafe controls</h3>
<div id="sControls" class="row"></div>
<p class="muted">Merged combines attempts of this holder. Pooled combines all holders. Only a local join earns service.</p>
<h2>Recipient</h2>
<p class="note" id="sRecipient"></p><div class="row" id="sEffects"></div>
<small>Presence records a holder once. The shared register records the last call, including repeats.</small>
</article>
<article class="panel">
<div class="row"><h2>Service history</h2><span class="badge push" id="sTotal"></span></div>
<label>Inspect occurrence<select id="sEvent"></select></label>
<p class="mono" id="sSelected"></p>
<div class="row" id="sParents"></div>
<div class="row"><button id="sVerify">Verify selection</button><button id="sTraceSave">Save trace</button><button id="sTraceOpen">Verify file</button><input id="sTraceFile" type="file" accept=".json" hidden></div>
<details open><summary>WHENCE · selected occurrence</summary><pre class="note" id="sProof"></pre></details>
<details><summary>Actual ancestry</summary><div class="row" id="sAncestry"></div></details>
</article></div></section>
<section class="journal stack" id="transitionPane" hidden>
<div class="panel"><div class="row"><button id="tDemo">In-flight edit</button><button id="tDraft">Start from Construction</button><button id="tRestart">Next call</button><span class="push badge" id="tVersion"></span></div>
<p>First receipt binds a rule. An issued result remains in flight until served. Edits apply to this workspace only. Starting from Construction copies the current applied program.</p>
<details><summary>Host assumptions</summary>First arrival, FIFO delivery, serial edits and distinct single-use grants are supplied. The guard protects outstanding partners and result destinations through both versions. No whole-call promise, authentication or physical retirement is assumed.</details></div>
<div class="joint-grid"><article class="panel"><h2>Field authority</h2>
<label>Rule<select id="tRule"></select></label><p id="tOriginal" class="mono"></p>
<label>Field<select id="tField"><option value="output">Output</option><option value="left">Left input</option><option value="right">Right input</option></select></label>
<label>Replacement position<input id="tValue" maxlength="64"></label><div class="row"><button id="tGrant">Request grant</button></div>
<label>Issued grants<select id="tTicket"></select></label><p id="tReason" class="note"></p>
<div class="row"><button id="tInstall" class="primary">Install</button><button id="tRevoke">Revoke</button><button id="tRenew">Renew</button></div>
<details><summary>Current program</summary><pre id="tProgram"></pre><button id="tExport">Export program</button></details></article>
<article class="panel"><h2>Delivery</h2><div class="row"><button class="primary" id="tStep">Step</button><button id="tRun">Serve queue</button><button id="tNext">Next batch</button></div>
<h3>In flight</h3><pre id="tQueue" class="note"></pre><h3>Waiting roles</h3><pre id="tPending" class="note"></pre>
<label>Additional input batch<input id="tInput" value='["Z"]'></label><div class="row"><button id="tAdd">Enqueue</button></div>
<h3>First receipts</h3><pre id="tReceived"></pre></article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="tEvent"></select></label>
<div class="row" id="tParents"></div>
<div class="row"><button id="tVerify">Verify selection</button><button id="tProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="tTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="tAncestry"></pre></details>
<div class="row"><button id="tSave">Save workspace</button><button id="tLoad">Open workspace</button><input type="file" id="tFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="tReceipt"></pre><div class="row"><button id="tRequest">Save request</button><button id="tInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="interpretPane" hidden>
<div class="panel"><div class="row"><button id="iDemo">Two-level example</button><button id="iDraft">Read Construction</button><button id="iExtra">Extra head</button><button id="iDefect">Remove outer fact</button><button id="iDifferent">Change encoded head</button></div>
<p>Two complete rules over A, B and C. Declared batches contribute one seed set. Presets open independent examples. Each change rebuilds one closed snapshot.</p>
<details><summary>What is supplied</summary>Trusted complete declarations, fixed interpreter layouts, least-closure computation and a host gate. Approval does not cover later additions or authenticate source declarations. The candidate changes A, B and C while retaining the other derived marks.</details></div>
<div class="joint-grid"><article class="panel"><h2>Application</h2>
<label>Finite program<textarea rows="8" spellcheck="false" id="iProgram"></textarea></label><button id="iRun">Read source</button>
<h3>Application links</h3><pre id="iLinks"></pre><label>Link number<input id="iLink" min="9" max="26" type="number" value="26"></label>
<div class="row"><button id="iAdd">Add</button><button id="iRemove">Remove</button><button id="iWithhold">Withhold absence</button><button id="iDeclare">Restore absence</button></div>
<label>Outer fact<input type="number" value="1682" id="iFact"></label>
<div class="row"><button id="iOmit">Omit</button><button id="iRestore">Restore</button></div>
<details><summary>Encoded facts</summary><pre id="iActive"></pre></details></article>
<article class="panel"><h2>Evidence</h2><pre id="iSummary" class="note"></pre>
<h3>Projected marks</h3><pre id="iMarks"></pre><label>Candidate A/B/C as JSON<input id="iCandidate" value='["A"]'></label>
<div class="row"><button id="iClaim">Check claim</button><button id="iReset">Use actual</button></div>
<pre class="note" id="iChecks"></pre><button id="iPermit">Withhold export</button>
<details><summary>Lower and outer projection</summary><pre id="iLevels"></pre></details></article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="iEvent"></select></label>
<div class="row" id="iParents"></div>
<div class="row"><button id="iVerify">Verify selection</button><button id="iProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="iTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="iAncestry"></pre></details>
<div class="row"><button id="iSave">Save workspace</button><button id="iLoad">Open workspace</button><input type="file" id="iFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="iReceipt"></pre><div class="row"><button id="iRequest">Save request</button><button id="iInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="analyzePane" hidden>
<article class="panel"><div class="row"><button id="aDemo">Parallel example</button><button id="aDraft">Analyze Construction</button><button id="aOrigin">Open source checkpoint</button><input id="aSource" type="file" accept=".json" hidden><button id="aTie">Founder tie</button><button id="aRoute">Earlier route</button></div>
<p>One service slot per recorded occurrence. Parallel service uses recorded parents and finite batch barriers. It does not reschedule the running workspace.</p>
<details><summary>Logical model and scope</summary>Every slot starts the lowest available offsets first. A record remains live between slots if a later recorded consumer still needs it. Retention counts the whole history. Non-finite imports project only recorded parent dependencies. Independent mark waves start each batch with its seeds. No clock, byte size, release authority or hardware performance is inferred.</details></article>
<div class="joint-grid"><article class="panel">
<h2>Budget</h2>
<label>Workers · 0 for unlimited<input id="aWorkers" type="number" min="0" max="65536" value="0"></label>
<label>Deadline in slots<input id="aDeadline" type="number" min="0" max="65536" value="0"></label>
<label>Retained records allowed<input id="aCapacity" type="number" min="0" max="65536" value="0"></label>
<div class="row"><button class="primary" id="aApply">Apply budget</button></div>
<small>Zero leaves that threshold open.</small><pre class="note" id="aSummary"></pre><h3>Work and use</h3><pre id="aMetrics"></pre>
<details><summary>Source receipt</summary><pre id="aBinding"></pre></details></article>
<article class="panel"><h2>Service slots</h2>
<p class="muted">Slot · parallel work · live after slot</p>
<div class="scroll" style="max-height:32vh" id="aChart"></div>
<h2>First mark waves</h2><pre class="note" id="aWaves"></pre>
<details><summary>Founder witnesses</summary><pre id="aFounders"></pre></details>
<details><summary>Service barriers</summary><pre id="aBarriers"></pre></details>
</article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="aEvent"></select></label>
<div class="row" id="aParents"></div>
<div class="row"><button id="aVerify">Verify selection</button><button id="aProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="aTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="aAncestry"></pre></details>
<div class="row"><button id="aSave">Save workspace</button><button id="aLoad">Open workspace</button><input type="file" id="aFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="aReceipt"></pre><div class="row"><button id="aRequest">Save request</button><button id="aInspect">Console</button></div></details></article></div></section>
<section id="ownershipPane" class="journal stack" hidden><article class="panel"><div class="row">
<button id="oDemo">Retained request</button><button id="oSplit">Split request</button><button id="oRival">Competing founders</button><button id="oDraft">Read Construction</button></div>
<p>One closed batch · at most eight inputs and rule deliveries combined. Each position retains its first arrival. Both roles can read it at once. The observer enumerates orders without choosing a live owner.</p></article>
<div class="joint-grid"><article class="panel"><h2>Contacts</h2><label>Program<textarea id="oProgram" rows="12"></textarea></label><label>Target<input id="oTarget" value="done"></label>
<div class="row"><button id="oRun" class="primary">Enumerate</button></div>
<pre id="oTokens"></pre><details><summary>Scope</summary>Each enabled delivery eventually runs once. A local return joins the actual incoming use to its resulting work. Future independent claims remain open. No authentication or exclusive physical resource is supplied.</details>
</article><article class="panel"><h2>All terminal orders</h2><pre id="oSummary" class="note"></pre>
<label>Witness order<select id="oVariant"></select></label><div class="row"><button id="oReplay">Replay witness</button></div><pre id="oOrder"></pre>
<h3>Waiting roles</h3><pre id="oPending"></pre><details><summary>Alternatives and counts</summary><pre id="oCases"></pre></details></article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="oEvent"></select></label>
<div class="row" id="oParents"></div>
<div class="row"><button id="oVerify">Verify selection</button><button id="oProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="oTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="oAncestry"></pre></details>
<div class="row"><button id="oSave">Save workspace</button><button id="oLoad">Open workspace</button><input type="file" id="oFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="oReceipt"></pre><div class="row"><button id="oRequest">Save request</button><button id="oInspect">Console</button></div></details></article></div></section>
<section id="commitmentPane" class="journal stack" hidden>
<div class="panel"><div class="row"><button id="cDemo">Three places</button><button id="cFour">Four places</button><button id="cCross">Cross twice</button><button id="cCommon">Shared returns</button><button id="cDraft">Read Construction</button></div>
<p>Logical completion, continued service and actual joint returns have separate conditions. The fixed declaration, supplied spending switch and three selected pairs are host inputs.</p></div>
<div class="joint-grid"><article class="panel"><h2>Declared work</h2>
<label>Program<textarea id="cProgram" rows="9"></textarea></label>
<label>Parent availability<select id="cMode"><option value="0">Persistent</option><option value="1">Spend on use</option></select></label>
<div class="row"><button id="cRun">Start program</button></div>
<label>Exact chain length<input id="cCount" type="number" min="1" max="6" value="3"></label><div class="row"><button id="cSet">Check chain</button></div>
<pre id="cChain" class="note"></pre></article>
<article class="panel"><h2>Actual occurrences</h2><pre id="cContacts"></pre>
<label>Rule and parent offsets<input id="cPair" value='["B",0,0]'></label>
<div class="row"><button id="cFire">Fire ordered pair</button></div>
<pre id="cRoute" class="note"></pre>
<label>Three ordered contact pairs<input id="cPairs" value='[[1,2],[3,1],[1,4]]'></label>
<div class="row"><button id="cMeet">Return to contacts</button></div><pre id="cAnswers" class="note"></pre></article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="cEvent"></select></label>
<div class="row" id="cParents"></div>
<div class="row"><button id="cVerify">Verify selection</button><button id="cProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="cTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="cAncestry"></pre></details>
<div class="row"><button id="cSave">Save workspace</button><button id="cLoad">Open workspace</button><input type="file" id="cFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="cReceipt"></pre><div class="row"><button id="cRequest">Save request</button><button id="cInspect">Console</button></div></details></article></div></section>
<section id="contactsPane" class="journal stack" hidden>
<article class="panel"><div class="row"><button id="kDemo">Held relay</button><button id="kRestore">Restore U</button><button id="kConflict">Incompatible paths</button><button id="kRenew">First duty sharing</button></div>
<p>Each contact has live uses. One response workspace follows only its own pulse. Path and renewal checks are independent bounded observers.</p></article>
<div class="joint-grid"><article class="panel"><h2>Build contacts</h2><label>Sources<input id="kSources" value='["X","Y"]'></label>
<div class="row"><button id="kRun">Start</button></div>
<label>Two node numbers and position<input id="kPair" value='[0,1,"U"]'></label><div class="row"><button id="kAdd">Add receiving contact</button></div>
<pre id="kNodes"></pre><label>Node<input type="number" min="0" id="kNode" value="2"></label><div class="row"><button id="kHold">Hold</button><button id="kRelease">Release</button><button id="kIssue">Issue</button><button class="primary" id="kScan">Scan</button></div></article>
<article class="panel"><h2>Return paths</h2><pre class="note" id="kWork"></pre>
<label>Paths required to meet<input id="kPaths" value='[["L","RL"],["R","LL"]]'></label><div class="row"><button id="kMeet">Check compatibility</button></div>
<pre id="kConflictResult"></pre>
<label>Duties, required first uses, initial offers<input id="kOptions" value='[3,[0,1],1]'></label><div class="row"><button id="kShare">Check first uses</button></div>
<pre id="kSharing"></pre></article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="kEvent"></select></label>
<div class="row" id="kParents"></div>
<div class="row"><button id="kVerify">Verify selection</button><button id="kProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="kTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="kAncestry"></pre></details>
<div class="row"><button id="kSave">Save workspace</button><button id="kLoad">Open workspace</button><input type="file" id="kFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="kReceipt"></pre><div class="row"><button id="kRequest">Save request</button><button id="kInspect">Console</button></div></details></article></div></section>
<section id="continuationPane" class="journal stack" hidden>
<article class="panel"><div class="row"><button id="uDemo">Request service</button><button id="uCut">Cut receipt</button><button id="uSwap">Exchange declaration</button><button id="uGrow">Retained input</button><button id="uRenew">Renew both</button><button id="uDraft">Read Construction</button></div>
<p>Separate tests for a designated pending job and for further work of any kind. The supply path, fixed successor declarations and continued service are supplied. No rule chooses an ultimate purpose.</p></article>
<div class="joint-grid"><article class="panel"><h2>Program</h2>
<label>One batch, up to eight rules<textarea id="uProgram" rows="9"></textarea></label>
<label>Blocked rule names<input id="uBlocked" value="[]"></label><label>Sample waves<input id="uSteps" type="number" min="1" max="24" value="6"></label>
<div class="row"><button id="uRun">Check continuation</button></div>
<h3>Successor test</h3><label>Job, supply, mode, cut and swap<input id="uOptions" value='["job","V","request",0,0]'></label><div class="row"><button id="uApply">Apply transfer</button></div><small>Modes · request, direct, independent, silent</small></article>
<article class="panel"><h2>Service of the job</h2><pre class="note" id="uService"></pre>
<h2>Depth and replacement</h2><pre class="note" id="uSummary"></pre><details><summary>All minimal rule cuts</summary><pre id="uCuts"></pre></details><details><summary>Descending sets</summary><pre id="uLayers"></pre></details></article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="uEvent"></select></label>
<div class="row" id="uParents"></div>
<div class="row"><button id="uVerify">Verify selection</button><button id="uProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="uTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="uAncestry"></pre></details>
<div class="row"><button id="uSave">Save workspace</button><button id="uLoad">Open workspace</button><input type="file" id="uFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="uReceipt"></pre><div class="row"><button id="uRequest">Save request</button><button id="uInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="arrivalsPane" hidden>
<article class="panel"><div class="row"><button id="vDemo">Entrance at birth 20</button><button id="vCurrent">Read Joint receiving</button><button id="vImport">Open joint checkpoint</button><input id="vSource" type="file" accept=".json" hidden><button id="vSquare">Square fanout</button><button id="vLocal">Delayed departure</button></div>
<p>Compare paired returns, separate local advances and verified joint history. Event offsets are archive references. Retiring an active reference leaves the archive intact.</p></article>
<div class="joint-grid"><article class="panel"><h2>Interventions</h2>
<label>Joint birth offset<input id="vBirth" type="number" min="0" value="20"></label>
<div class="row"><button id="vRead">Inspect birth</button></div>
<label>Marker ring · 3 to 7 links<input id="vRing" value="0101" maxlength="7"></label>
<div class="row"><button id="vStart">Start ring</button></div><label>Meeting site<input id="vSite" type="number" min="0" value="0"></label>
<div class="row"><button id="vMeet" class="primary">Meet</button><button id="vOne">Move left only</button></div>
<label>Local run · size, seed, lift, order<input id="vConfig" value="[4,10,14,0]"></label>
<div class="row"><button id="vBegin">Start local</button><button id="vStep">Step</button></div>
</article><article class="panel"><h2>Receiving evidence</h2><pre id="vSummary" class="note"></pre>
<pre id="vDetails"></pre>
<details><summary>Model boundary</summary>Ring service exchanges both holdings unless the unilateral control is selected. Local advances require two retained observations and a serial order. Joint projection requires ground C and no repeated service. The entrance and reference layouts are supplied. No proof of an unrestricted release or an identity from seat equality.</details></article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="vEvent"></select></label>
<div class="row" id="vParents"></div>
<div class="row"><button id="vVerify">Verify selection</button><button id="vProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="vTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="vAncestry"></pre></details>
<div class="row"><button id="vSave">Save workspace</button><button id="vLoad">Open workspace</button><input type="file" id="vFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="vReceipt"></pre><div class="row"><button id="vRequest">Save request</button><button id="vInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="groundingPane" hidden>
<article class="panel">
<div class="row"><button id="gSparse">Link supplies phase</button><button id="gDelay">Stop at 60</button><button id="gFull">Wait for B</button><button id="gDemo">A + B</button><button id="gOther">D + E</button><button id="gFault">Early C fault</button></div>
<p>Check the opening or deliver replies in order. Compare the first support with later alternatives. New starts replace this workspace. Save to branch.</p></article>
<div class="joint-grid"><article class="panel"><h2>Starting contacts</h2>
<label>Arm seats · 3 to 7 pairs of A or D<input id="gRoots" value="DADDAA" maxlength="14"></label>
<label>Receiving rule<select id="gMode"><option value="pair">Pair as replies arrive</option><option value="full">Full row</option><option value="same">Same half</option><option value="opposite">Opposite half</option><option value="inlets">Marked inlets</option></select></label>
<label>Inlets only · C, F or - per root<input id="gMarks" maxlength="14"></label>
<label>Row or pair only · toggle a site contact<input id="gToggle" maxlength="2" placeholder="AC"></label>
<div class="row"><button id="gBegin">Start</button><button id="gMin">Restart with minimum marks</button></div>
<label>Maximum births<input id="gCount" type="number" min="1" max="4096" value="1"></label>
<div class="row"><button id="gStep">Run rotating service</button></div></article>
<article class="panel"><h2>Delivery and support</h2>
<pre class="note" id="gSummary" aria-live="polite"></pre>
<label>Eligible arm<select id="gArm"></select></label><div class="row"><button id="gOpen">Open activation</button></div>
<label>Replies · up to 12 positions<input id="gWord" value="A" maxlength="12"></label>
<div class="row"><button id="gSend">Deliver</button><button id="gStale">Send stale</button><button class="primary" id="gIssue">Issue move</button><button id="gCancel">Cancel</button></div>
<details><summary>With complete delivery</summary><pre id="gDetails"></pre></details>
<details><summary>Supplied conditions</summary>Ring, contacts, receiver identity, activation scope, service and paired release are supplied. A new activation locks service until issue or cancellation. A changed layout permits observation only. Minimum placements are computed by an observer. The archive preserves earlier roles. No sender authentication or unrestricted progress follows.</details></article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="gEvent"></select></label>
<div class="row" id="gParents"></div>
<div class="row"><button id="gVerify">Verify selection</button><button id="gProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="gTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="gAncestry"></pre></details>
<div class="row"><button id="gSave">Save workspace</button><button id="gLoad">Open workspace</button><input type="file" id="gFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="gReceipt"></pre><div class="row"><button id="gRequest">Save request</button><button id="gInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="distinctionPane" hidden>
<article class="panel">
<div class="row"><button id="dxDemo">Cold cover</button><button id="dxRepeat">One position × 3</button><button id="dxDrop">Remove C duty</button><button id="dxWarm">After transfer</button><button id="dxSelf">Own inlet only</button><button id="dxCollapse">Collapse inlet</button><button id="dxScope">Stale B</button><button id="dxPool">Pool activations</button></div>
<p>Try one receipt in both roles. On a cold start the joint replies must cover each incoming same-half contact. After transfer, inspect the actual entrance that replaces this test. Save before starting a new example.</p></article>
<div class="joint-grid"><article class="panel"><h2>Starting contacts</h2>
<label>Arm seats · 3 to 7 pairs of A or D<input id="dxRoots" value="DADDAA" maxlength="14"></label>
<label>Receiving rule<select id="dxMode"><option value="hybrid">Cold then warm</option><option value="cover">Always cover</option><option value="self">Warm via own only</option><option value="warm">Warm only</option></select></label>
<label>Toggle one S, E or O entry · optional<input id="dxToggle" maxlength="3" placeholder="SAC"></label>
<div class="row"><button id="dxBegin">Start</button></div>
<label>Maximum births<input id="dxCount" type="number" min="1" max="4096" value="1"></label>
<div class="row"><button id="dxStep">Run rotating service</button></div></article>
<article class="panel"><h2>Delivery and support</h2>
<pre class="note" id="dxSummary" aria-live="polite"></pre>
<label>Eligible arm<select id="dxArm"></select></label><label>Diagnostic · optional<input id="dxProbe" placeholder="dropC, collapse or pool" maxlength="8"></label><div class="row"><button id="dxOpen">Open activation</button></div>
<label>Replies · up to 8 positions<input id="dxWord" value="B" maxlength="8"></label>
<div class="row"><button id="dxSend">Deliver</button><button id="dxStale">Send stale</button><button class="primary" id="dxIssue">Issue move</button><button id="dxCancel">Cancel</button></div>
<details><summary>With complete delivery</summary><pre id="dxDetails"></pre></details>
<details><summary>Supplied conditions</summary>Ring, contacts, receiver identity, activation scope, service and paired release are supplied. A new activation locks service until issue or cancellation. A changed layout or diagnostic permits observation only. Incoming coverage is a supplied universal obligation. A warm inlet must be carried by the own or opposite link occurrence. The archive preserves earlier roles. No sender authentication or unrestricted progress follows.</details></article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="dxEvent"></select></label>
<div class="row" id="dxParents"></div>
<div class="row"><button id="dxVerify">Verify selection</button><button id="dxProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="dxTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="dxAncestry"></pre></details>
<div class="row"><button id="dxSave">Save workspace</button><button id="dxLoad">Open workspace</button><input type="file" id="dxFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="dxReceipt"></pre><div class="row"><button id="dxRequest">Save request</button><button id="dxInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="coveragePane" hidden>
<article class="panel">
<div class="row"><button id="cvDemo">Open prefix</button><button id="cvLate">Late duty</button><button id="cvMissing">Missing duty</button><button id="cvHeld">Withheld contact</button><button id="cvRepeat">Repeat A</button><button id="cvComplete">Restore support</button><button id="cvConflict">Both signs at C</button><button id="cvSilent">Silent reverse</button><button id="cvExtra">Blind duty G</button><button id="cvAnchorDemo">One NO anchor</button></div>
<p>Compare a return against duties delivered so far. Inspect an earlier offer after a new duty arrives. Save the workspace before switching examples.</p></article>
<div class="joint-grid"><article class="panel"><h2>Opening contacts</h2>
<label>Editable program · JSON<textarea id="cvProgram" rows="7" spellcheck="false"></textarea></label>
<div class="row"><button id="cvBegin">Start from program</button></div>
<h2>Deliver separately</h2>
<label>Incoming duty<input id="cvDuty" maxlength="1" value="C"></label>
<div class="row"><button id="cvAdd">Deliver duty</button></div>
<label>Reverse at duty<input id="cvAt" maxlength="1" value="C"></label>
<label>Explicit response<select id="cvSign"><option>NO</option><option>THIS</option></select></label>
<div class="row"><button id="cvRespond">Deliver response</button></div>
<label>Reply position<input id="cvReply" maxlength="1" value="B"></label>
<div class="row"><button id="cvSend" class="primary">Deliver reply</button><button id="cvStale">Stale reply</button></div>
<label>Contact fact<input id="cvFact" maxlength="2" value="BC"></label>
<div class="row"><button id="cvSupply">Supply fact</button></div>
<label>Supplied NO anchor<input id="cvAnchor" maxlength="2" value="AC"></label>
<div class="row"><button id="cvTranslate">Classify delivered duties</button></div>
</article>
<article class="panel"><h2>Current evidence</h2>
<pre class="note" id="cvSummary" aria-live="polite"></pre>
<h2>Delivery history</h2><pre id="cvHistory"></pre>
<details><summary>Available proofs</summary><pre id="cvDetails"></pre></details>
<details><summary>Supplied conditions</summary>Seating, activation scope, explicit reverse responses including NO and the two-type rule are supplied. Silence and pooled scope are comparison controls. Only delivery creates a duty. The delivered prefix cannot establish that further duties are impossible. The archive preserves rejected or superseded offers.</details></article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="cvEvent"></select></label>
<div class="row" id="cvParents"></div>
<div class="row"><button id="cvVerify">Verify selection</button><button id="cvProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="cvTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="cvAncestry"></pre></details>
<div class="row"><button id="cvSave">Save workspace</button><button id="cvLoad">Open workspace</button><input type="file" id="cvFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="cvReceipt"></pre><div class="row"><button id="cvRequest">Save request</button><button id="cvInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="refusalPane" hidden>
<article class="panel">
<div class="row"><button id="rfDemo">C supplies A</button><button id="rfPending">Await contact</button><button id="rfSeed">First per seat</button><button id="rfHold">Held path</button><button id="rfChain">Two steps</button><button id="rfRoots">Unrelated roots</button><button id="rfFresh">A to fresh A</button><button id="rfAlias">Shared representative</button><button id="rfCross">Across halves</button><button id="rfConflict">Opposite evidence</button><button id="rfRebind">Rebind C</button><button id="rfStale">Stale contact</button></div>
<p>Follow the actual parent roles. Compare refusal for two occurrences with refusal for their positions. Save before switching examples.</p></article>
<div class="joint-grid"><article class="panel"><h2>Opening and binding</h2>
<label>Editable program · JSON<textarea id="rfProgram" rows="8" spellcheck="false"></textarea></label>
<div class="row"><button id="rfBegin">New opening</button></div>
<label>Next delivery · JSON<textarea id="rfAction" rows="3" spellcheck="false">{"site":"CA"}</textarea></label>
<div class="row"><button class="primary" id="rfDeliver">Deliver</button><button id="rfOutside">Send stale</button></div>
<h2>Contact receipts</h2>
<div class="row"><button id="rfSite">Supply forward</button><button id="rfSame">Supply same half</button><button id="rfReverse">Claim reverse</button><button id="rfRelease">Disclose v</button></div>
<label>Position<input id="rfSeat" maxlength="1" value="B"></label>
<div class="row"><button id="rfDuty">Deliver duty</button><button id="rfReply">Deliver reply</button></div>
</article>
<article class="panel"><h2>Reverse questions</h2>
<pre class="note" id="rfSummary" aria-live="polite"></pre>
<h2>Path and evidence</h2><pre id="rfPath"></pre>
<details><summary>Current records</summary><pre id="rfDetails"></pre></details>
<details><summary>Supplied conditions</summary>The six-position layout, scope, finite prior-parent construction and stable representative contract are supplied. Two positions may share a representative. The spatial refusal requires a supported occurrence distinction, the same half and forward contact. No move or permanent exclusion follows.</details></article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="rfEvent"></select></label>
<div class="row" id="rfParents"></div>
<div class="row"><button id="rfVerify">Verify selection</button><button id="rfProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="rfTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="rfAncestry"></pre></details>
<div class="row"><button id="rfSave">Save workspace</button><button id="rfLoad">Open workspace</button><input type="file" id="rfFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="rfReceipt"></pre><div class="row"><button id="rfRequest">Save request</button><button id="rfInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="representationPane" hidden>
<article class="panel"><div class="row">
<button id="rpDemo">Later representative</button><button id="rpBranch">Second parent</button><button id="rpPending">Hidden branch</button><button id="rpRepeat">Return to A</button><button id="rpConflict">Conflicting evidence</button><button id="rpBoth">Apply to opening</button></div>
<p>Inspect all qualifying occurrences and follow a return to the earlier seat on its actual branch. Save the workspace before starting a new example.</p></article>
<div class="joint-grid"><article class="panel"><h2>Construction</h2>
<label>Editable program · JSON<textarea id="rpProgram" rows="7" spellcheck="false"></textarea></label>
<div class="row"><button id="rpBegin">New workspace</button></div>
<label>Delivery · JSON<textarea id="rpAction" rows="4" spellcheck="false">{"birth":["next","B",[["after","joint"]]]}</textarea></label>
<div class="row"><button class="primary" id="rpDeliver">Deliver</button><button id="rpRelease">Disclose branch</button></div>
</article>
<article class="panel"><h2>Representatives</h2>
<pre class="note" id="rpSummary" aria-live="polite"></pre>
<h2>Actual ancestry</h2><pre id="rpPath"></pre>
<details><summary>First-only comparison</summary><pre id="rpDetails"></pre></details>
<details><summary>Supplied conditions</summary>Parent roles, position equality, the intact six-position contacts and scope are supplied. Role names must be unique within a birth. A withheld branch leaves its evidence open. The observer retains history. No permanent closure or movement follows.</details></article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="rpEvent"></select></label>
<div class="row" id="rpParents"></div>
<div class="row"><button id="rpVerify">Verify selection</button><button id="rpProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="rpTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="rpAncestry"></pre></details>
<div class="row"><button id="rpSave">Save workspace</button><button id="rpLoad">Open workspace</button><input type="file" id="rpFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="rpReceipt"></pre><div class="row"><button id="rpRequest">Save request</button><button id="rpInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="positionPane" hidden>
<article class="panel"><div class="row">
<button id="pxDemo">Two branches</button><button id="pxPending">Delayed contact</button><button id="pxClone">Cloned position</button><button id="pxStale">Stale delivery</button><button id="pxConflict">Conflict</button><button id="pxCrossed">Crossed receivers</button><button id="pxCycles">Shared triangles</button><button id="pxSink">Common sink</button><button id="pxSource">Common source</button><button id="pxOmit">Missing edge</button><button id="pxAnchor">Negative anchor</button><button id="pxJoin">Representatives</button></div>
<p>Ask what the received contacts establish about two occurrences. Follow the role buttons to their evidence. Save before switching examples.</p></article>
<div class="joint-grid"><article class="panel"><h2>Opening</h2>
<label>Editable program · JSON<textarea id="pxProgram" rows="7" spellcheck="false"></textarea></label>
<div class="row"><button id="pxBegin">Start from program</button></div>
<label>Delivery · JSON<textarea id="pxAction" rows="3" spellcheck="false">{"O":["v","k"]}</textarea></label>
<div class="row"><button class="primary" id="pxDeliver">Deliver</button><button id="pxOutside">Send stale</button></div>
<div class="row"><button id="pxFinish">Supply O(v,k)</button><button id="pxOppose">Supply O(u,v)</button></div>
<label>Project ancestry of<input id="pxTarget" value="joint" maxlength="24"></label>
<div class="row"><button id="pxProject">Check representatives</button></div>
</article>
<article class="panel"><h2>Position evidence</h2>
<pre class="note" id="pxSummary" aria-live="polite"></pre>
<h2>Delivery history</h2><pre id="pxHistory"></pre>
<details><summary>Witnesses and controls</summary><pre id="pxDetails"></pre></details>
<details><summary>Supplied conditions</summary>The contact geometry, activation and binding of a response to its endpoints are supplied. Equivalent contacts do not identify one physical carrier. Missing evidence stays open.</details></article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="pxEvent"></select></label>
<div class="row" id="pxParents"></div>
<div class="row"><button id="pxVerify">Verify selection</button><button id="pxProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="pxTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="pxAncestry"></pre></details>
<div class="row"><button id="pxSave">Save workspace</button><button id="pxLoad">Open workspace</button><input type="file" id="pxFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="pxReceipt"></pre><div class="row"><button id="pxRequest">Save request</button><button id="pxInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="individuationPane" hidden>
<article class="panel"><div class="row">
<button id="ixDemo">Own returns</button><button id="ixShared">Cross return</button><button id="ixSplit">Complete snapshot</button><button id="ixCopied">Shared relay</button><button id="ixSeparate">Separate stores</button><button id="ixEarly">Early snapshot</button><button id="ixConflict">Late contradiction</button><button id="ixStale">Stale return</button></div>
<p>Two branches have the same receiving profile. Compare histories and returned occurrences under a supplied storage contract. Save before switching examples.</p></article>
<div class="joint-grid"><article class="panel"><h2>Storage assumption</h2>
<label>Program · JSON<textarea id="ixProgram" rows="3" spellcheck="false"></textarea></label>
<div class="row"><button id="ixBegin">New activation</button></div>
<h2>Deposit and probe</h2>
<div class="row"><button id="ixLeft">L via u</button><button id="ixRight">R via v</button><button id="ixU">Probe u</button><button id="ixV">Probe v</button></div>
<div class="row"><button id="ixCross">Return L via v</button><button id="ixClose">Snapshot u with L</button><button id="ixContinue">Receive u → v</button></div>
<label>Delivery · JSON<textarea id="ixAction" rows="3" spellcheck="false">{"return":["v","L"]}</textarea></label>
<div class="row"><button class="primary" id="ixDeliver">Deliver</button><button id="ixOutside">Send stale</button></div>
</article>
<article class="panel"><h2>What the returns establish</h2>
<pre class="note" id="ixSummary" aria-live="polite"></pre>
<h2>Delivery history</h2><pre id="ixHistory"></pre>
<details><summary>Probes and evidence</summary><pre id="ixDetails"></pre></details>
<details><summary>Supplied conditions</summary>Active scope, branch contacts, equal payloads, faithful origin binding and preservation across a probe are supplied. Completeness applies only to an explicit snapshot. A shared channel establishes position only under faithful position-local storage. Missing evidence does not prove separation.</details></article><article class="panel">
<h2>Ordered receipt</h2><label>Inspect occurrence<select id="ixEvent"></select></label>
<div class="row" id="ixParents"></div>
<div class="row"><button id="ixVerify">Verify selection</button><button id="ixProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="ixTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="ixAncestry"></pre></details>
<div class="row"><button id="ixSave">Save workspace</button><button id="ixLoad">Open workspace</button><input type="file" id="ixFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="ixReceipt"></pre><div class="row"><button id="ixRequest">Save request</button><button id="ixInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="localityPane" hidden>
<article class="panel"><div class="row">
<button id="lcDemo">Delayed link</button><button id="lcChain">Through w</button><button id="lcShared">Shared relay</button><button id="lcSplit">Separate stores</button><button id="lcConflict">Late contradiction</button><button id="lcStale">Stale link</button><button id="lcOwn">Own returns</button><button id="lcHole">Missing self</button></div>
<p>Compare u and v after three equal-payload deposits. A complete list covers this cut only. Save before changing examples.</p></article>
<div class="joint-grid"><article class="panel"><h2>Report a return</h2>
<div class="row"><button id="lcBegin">Start empty</button><button id="lcUW">u via w</button><button id="lcWV">w via v</button><button id="lcUV">u via v</button><button id="lcClose">Only v at v</button></div>
<label>Report · JSON<textarea id="lcAction" rows="4" spellcheck="false">{"return":["w","v"]}</textarea></label>
<div class="row"><button class="primary" id="lcDeliver">Deliver</button><button id="lcOutside">Send stale</button></div>
<p>Use {"return":["u","v"]} for one deposit delivered via v. Use {"snapshot":["v",["v","w"]]} for a supplied complete list at v.</p>
<h2>Received evidence</h2><pre id="lcHistory"></pre>
</article><article class="panel"><h2>Can a stable binding explain this?</h2>
<pre id="lcSummary" class="note" aria-live="polite"></pre>
<h2>Conditional paths</h2><pre id="lcPath"></pre>
<details><summary>Reports and support</summary><pre id="lcDetails"></pre></details>
<details open><summary>What is supplied</summary>One activation, stable roles, distinct deposits and faithful reports. The tested contract makes a deposit available exactly within its position class. A reverse step applies that contract only. It adds no delivered return. A relay may span positions, and separate stores may occupy one position.</details></article><article class="panel"><h2>Ordered receipt</h2><label>Inspect occurrence<select id="lcEvent"></select></label>
<div class="row" id="lcParents"></div>
<div class="row"><button id="lcVerify">Verify selection</button><button id="lcProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="lcTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="lcAncestry"></pre></details>
<div class="row"><button id="lcSave">Save workspace</button><button id="lcLoad">Open workspace</button><input type="file" id="lcFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="lcReceipt"></pre><div class="row"><button id="lcRequest">Save request</button><button id="lcInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="confinementPane" hidden>
<article class="panel"><div class="row">
<button id="cnDemo">Left ready</button><button id="cnGuard">Retained refusal</button><button id="cnSwap">Same source, wrong path</button><button id="cnSilent">Silent listener</button><button id="cnBoth">Concurrent returns</button><button id="cnLate">After discharge</button><button id="cnStale">Stale offer</button></div>
<p>One source, two actual uses and two equal payloads. Follow the completion back from end through left or right to root. Save before changing examples.</p></article>
<div class="joint-grid"><article class="panel"><h2>Acceptance rule</h2>
<label>New activation<select id="cnMode"><option value="retained">Retained child</option><option value="payload">Payload alone</option></select></label>
<button id="cnBegin">Start empty</button>
<h2>Expose a completion</h2>
<div class="row"><button id="cnLeft">Finish left</button><button id="cnRight">Finish right</button></div>
<div class="row"><button id="cnLL">Left → left</button><button id="cnLR">Left → right</button><button id="cnRL">Right → left</button><button id="cnRR">Right → right</button></div>
<div class="row"><button id="cnSee">Observe left</button><button id="cnSeeRight">Observe right</button></div>
<label>Action · JSON<textarea id="cnAction" rows="3" spellcheck="false">{"offer":["left","right"]}</textarea></label>
<div class="row"><button id="cnDeliver">Apply action</button><button id="cnOutside">Send stale</button></div>
<h2>Action history</h2><pre id="cnHistory"></pre></article>
<article class="panel"><h2>Discharge and visibility</h2><pre id="cnSummary" class="note" aria-live="polite"></pre>
<h2>Ordered path</h2><pre id="cnPath"></pre>
<h2>Outside reads</h2><pre id="cnReads"></pre>
<details><summary>Pending uses and returns</summary><pre id="cnDetails"></pre></details>
<details open><summary>Supplied conditions</summary>Each branch retains a distinct child, and each use accepts once. Completed pulses remain exposed to the offered contacts. An outside read changes no pending use. A receipt can reveal a wrong return. Verification cannot authorize or prevent it.</details></article><article class="panel"><h2>Ordered receipt</h2><label>Inspect occurrence<select id="cnEvent"></select></label>
<div class="row" id="cnParents"></div>
<div class="row"><button id="cnVerify">Verify selection</button><button id="cnProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="cnTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="cnAncestry"></pre></details>
<div class="row"><button id="cnSave">Save workspace</button><button id="cnLoad">Open workspace</button><input type="file" id="cnFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="cnReceipt"></pre><div class="row"><button id="cnRequest">Save request</button><button id="cnInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="accessPane" hidden>
<article class="panel"><div class="row">
<button id="acDemo">Petition only</button><button id="acSolo">One reader</button><button id="acBoth">Forwarded reader</button><button id="acJoined">Two joint uses</button><button id="acNoAlias">No alias</button><button id="acSilent">Silent alias</button><button id="acLost">Petition bypassed</button><button id="acStale">Stale meet</button></div>
<p>Compare One reader and Forwarded reader. The source has the same local history. Only the simulation sees who acquired a contact and who heard a pulse. Save before switching examples.</p></article>
<div class="joint-grid"><article class="panel"><h2>Contact actions</h2>
<div class="row"><button id="acBegin">Start empty</button><button id="acFinish">Finish source</button></div>
<h3>Left</h3><div class="row"><button id="acAsk">Request</button><button id="acMeet">Meet</button><button id="acAlias">Alias</button><button id="acRead">Read</button></div>
<h3>Right</h3><div class="row"><button id="acAskR">Request</button><button id="acMeetR">Meet</button><button id="acAliasR">Alias</button><button id="acReadR">Read</button></div>
<div class="row"><button id="acForward">Forward left → right</button><button id="acBack">Forward right → left</button></div>
<label>Action · JSON<textarea id="acAction" rows="3" spellcheck="false">{"meet":"left"}</textarea></label>
<div class="row"><button id="acDeliver">Apply action</button><button id="acOutside">Send stale</button></div>
<h2>Simulation history</h2><pre id="acHistory"></pre></article>
<article class="panel"><h2>Original source view</h2><pre id="acSource" class="note" aria-live="polite"></pre>
<div class="row"><button id="acPin">Pin source view</button><button id="acClear">Clear pin</button></div>
<pre id="acComparison"></pre>
<h2>Simulation view</h2><pre id="acSummary" class="note" aria-live="polite"></pre>
<details><summary>Observed access and service</summary><pre id="acDetails"></pre></details>
<details open><summary>Supplied conditions</summary>Meet joins a petition and the live source in one use. The source serves that use at completion. An alias or onward transfer can give access without a new source use. The first acquisition stands. Reads do not subscribe a holder. The verifier records these differences without granting access.</details></article><article class="panel"><h2>Ordered receipt</h2><label>Inspect occurrence<select id="acEvent"></select></label>
<div class="row" id="acParents"></div>
<div class="row"><button id="acVerify">Verify selection</button><button id="acProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="acTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="acAncestry"></pre></details>
<div class="row"><button id="acSave">Save workspace</button><button id="acLoad">Open workspace</button><input type="file" id="acFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="acReceipt"></pre><div class="row"><button id="acRequest">Save request</button><button id="acInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="delegationPane" hidden>
<article class="panel"><div class="row">
<button id="dgDemo">Awaiting join</button><button id="dgRegular">Joined only</button><button id="dgDouble">Both routes</button><button id="dgForwardOnly">Forward only</button><button id="dgWithdraw">After withdrawal</button><button id="dgFresh">Fresh petition</button><button id="dgControl">Five emissions</button><button id="dgStale">Stale join</button></div>
<p>Can right receive the next occurrence if the joined use is withdrawn? Left retains its own service. Compare Joined only and Both routes with a pinned source view. Save before changing examples.</p></article>
<div class="joint-grid"><article class="panel"><h2>Service actions</h2>
<div class="row"><button id="dgBegin">Start empty</button><button id="dgAsk">Request right</button><button id="dgSponsor">Sponsor at left</button><button id="dgJoin">Join at source</button></div>
<div class="row"><button class="primary" id="dgEmit">Emit fresh work</button><button id="dgForward">Forward at left</button></div>
<div class="row"><button id="dgCut">Withdraw joined</button><button id="dgRemove">Withdraw forward</button></div>
<label>Action · JSON<textarea id="dgAction" rows="3" spellcheck="false">{"join":"source"}</textarea></label>
<div class="row"><button id="dgDeliver">Apply action</button><button id="dgOutside">Send stale</button></div>
<h2>Next emission</h2>
<button id="dgProbe">Compare two continuations</button>
<pre id="dgFork" aria-live="polite">Run the comparison to preserve two branches from the current checkpoint. Save before opening another branch.</pre>
<div class="row"><button id="dgBaseline" disabled>Open baseline</button><button id="dgWithout" disabled>Open without joined</button><button id="dgRestore" disabled>Reopen fork point</button></div>
<h2>Action history</h2><pre id="dgHistory"></pre></article>
<article class="panel"><h2>Simulation view</h2><pre id="dgSummary" class="note" aria-live="polite"></pre>
<h2>Actual right paths</h2><pre id="dgPaths"></pre>
<h2>Source view</h2><pre id="dgSource"></pre>
<div class="row"><button id="dgPin">Pin source view</button><button id="dgClear">Clear pin</button></div>
<pre id="dgComparison"></pre>
<h2>Original holder view</h2><pre id="dgHolder"></pre>
<details><summary>Receipt references</summary><pre id="dgDetails"></pre></details>
<details open><summary>Supplied conditions</summary>Left sponsors an actual petition at entry. The joined service can then deliver independently. Forwarding carries left’s receipt and adds no source step. A withdrawal affects future service only. The simulation tests these two routes. The source cannot exclude other readers.</details></article><article class="panel"><h2>Ordered receipt</h2><label>Inspect occurrence<select id="dgEvent"></select></label>
<div class="row" id="dgParents"></div>
<div class="row"><button id="dgVerify">Verify selection</button><button id="dgProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="dgTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="dgAncestry"></pre></details>
<div class="row"><button id="dgSave">Save workspace</button><button id="dgLoad">Open workspace</button><input type="file" id="dgFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="dgReceipt"></pre><div class="row"><button id="dgRequest">Save request</button><button id="dgInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="bindingPane" hidden>
<article class="panel"><div class="row">
<button id="bnDemo">Blocked B</button><button id="bnDelayed">Waiting for left A</button><button id="bnOrdinary">Intact order</button><button id="bnCross">Crossed succession</button><button id="bnMirror">Mirror deliveries</button><button id="bnArrival">Mirror by arrival</button><button id="bnHole">Missing middle</button><button id="bnStale">Stale A</button></div>
<p>All three emissions carry the same payload. The delivery controls name them A, B and C. The receiver sees local arrivals and predecessor use. Save before changing examples.</p></article>
<div class="joint-grid"><article class="panel">
<h2>Production and receipt</h2>
<label>Pairing rule<select id="bnMode"><option value="succession">Local succession</option><option value="arrival">Arrival order</option></select></label>
<label>Left production order<select id="bnOrder"><option>ABC</option><option>ACB</option><option>BAC</option><option>BCA</option><option>CAB</option><option>CBA</option></select></label>
<div class="row"><button id="bnBegin">Start empty</button><button id="bnReplay">Replay deliveries</button></div>
<h2>Deliver a leg</h2>
<div class="row"><button id="bnDA">Direct A</button><button id="bnDB">Direct B</button><button id="bnDC">Direct C</button></div>
<div class="row"><button id="bnLA">Left A</button><button id="bnLB">Left B</button><button id="bnLC">Left C</button></div>
<label>Delivery · JSON<textarea id="bnAction" rows="3" spellcheck="false">{"left":"A"}</textarea></label>
<div class="row"><button id="bnDeliver">Deliver</button><button id="bnOutside">Send stale</button></div>
<h2>Delivery history</h2><pre id="bnHistory"></pre></article>
<article class="panel"><h2>Source genealogy check</h2><pre class="note" id="bnSummary" aria-live="polite"></pre>
<h2>Direct and left pairs</h2><pre id="bnPairs"></pre>
<h2>Waiting legs</h2><pre id="bnPending"></pre>
<details><summary>Ordered references</summary><pre id="bnDetails"></pre></details>
<details open><summary>Supplied conditions</summary>Direct production is A, B, C. The left order is configurable. Each lane retains separate predecessor links and each leg is consumed once. Arrival mode omits the predecessor test. The checker compares origins after pairing. No name, event number or shared emission reference enters the pairing rule.</details></article><article class="panel"><h2>Ordered receipt</h2><label>Inspect occurrence<select id="bnEvent"></select></label>
<div class="row" id="bnParents"></div>
<div class="row"><button id="bnVerify">Verify selection</button><button id="bnProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="bnTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="bnAncestry"></pre></details>
<div class="row"><button id="bnSave">Save workspace</button><button id="bnLoad">Open workspace</button><input type="file" id="bnFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="bnReceipt"></pre><div class="row"><button id="bnRequest">Save request</button><button id="bnInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="fidelityPane" hidden>
<article class="panel"><div class="row">
<button id="fdDemo">Delayed item</button><button id="fdClean">Aligned offers</button><button id="fdCross">Crossed origins</button><button id="fdAnonymous">Anonymous crossing</button><button id="fdHidden">Hidden substitution</button><button id="fdSpurious">Changed support</button><button id="fdShort">Short lane</button><button id="fdExtra">Extra item</button><button id="fdOpen">Ends withheld</button></div>
<p>Compare the local decision with the simulation’s source genealogy. Deliveries address production slots, starting at 1. An end waits behind earlier work. Save before switching examples.</p></article>
<div class="joint-grid"><article class="panel">
<h2>Offer construction</h2>
<label>Receiving rule<select id="fdMode"><option value="shared">Shared offer</option><option value="anonymous">Anonymous succession</option></select></label>
<label>Left origins · up to six A, B, C or X<input id="fdOrder" value="ABC" maxlength="6"></label>
<label>Left supports · blank follows origins<input id="fdSupports" maxlength="6" placeholder="Same as origins"></label>
<div class="row"><button id="fdBegin">Start empty</button><button id="fdReplay">Replay deliveries</button></div>
<h2>Deliver by slot</h2>
<div class="row"><button id="fdD1">Direct 1</button><button id="fdD2">Direct 2</button><button id="fdD3">Direct 3</button><button id="fdDE">Direct end</button></div>
<div class="row"><button id="fdL1">Left 1</button><button id="fdL2">Left 2</button><button id="fdL3">Left 3</button><button id="fdL4">Left 4</button><button id="fdL5">Left 5</button><button id="fdL6">Left 6</button><button id="fdLE">Left end</button></div>
<label>Delivery · JSON<textarea id="fdAction" rows="3" spellcheck="false">{"left":2}</textarea></label>
<div class="row"><button id="fdDeliver">Deliver</button><button id="fdOutside">Send stale</button></div>
<h2>Delivery journal</h2><pre id="fdHistory"></pre></article>
<article class="panel"><h2>Local receiver</h2><pre id="fdSummary" class="note" aria-live="polite"></pre>
<div class="row"><button id="fdPin">Pin local view</button><button id="fdClear">Clear pin</button></div>
<pre id="fdComparison"></pre>
<details><summary>Local events</summary><pre id="fdView"></pre></details>
<h2>Simulation observer</h2><pre id="fdObserver" class="note" aria-live="polite"></pre>
<pre id="fdPairs"></pre><h2>Scheduling state</h2><pre id="fdPending"></pre>
<details><summary>Ordered references</summary><pre id="fdDetails"></pre></details>
<details open><summary>Supplied conditions</summary>Direct origins are ABC. X is an outside offer. Repeated letters produce distinct legs. A live offer reference is supplied in shared mode. The checker knows the origins. The receiver sees neither the names nor the delivery slots. Only an explicit end can close a lane.</details></article><article class="panel"><h2>Ordered receipt</h2><label>Inspect occurrence<select id="fdEvent"></select></label>
<div class="row" id="fdParents"></div>
<div class="row"><button id="fdVerify">Verify selection</button><button id="fdProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="fdTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="fdAncestry"></pre></details>
<div class="row"><button id="fdSave">Save workspace</button><button id="fdLoad">Open workspace</button><input type="file" id="fdFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="fdReceipt"></pre><div class="row"><button id="fdRequest">Save request</button><button id="fdInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="resolutionPane" hidden>
<article class="panel"><div class="row">
<button id="rsDemo">Held left result</button><button id="rsOrdered">Both results</button><button id="rsReverse">Right first</button><button id="rsBypass">First-child bypass</button><button id="rsHidden">Hidden copy</button><button id="rsLate">Late delivery</button><button id="rsDeep">Nested work</button><button id="rsEqual">Equal data</button></div>
<p>Each split creates two independent services. Compare Both results and Hidden copy with the root view pinned. Save before changing examples.</p></article>
<div class="joint-grid"><article class="panel">
<h2>Refine a request</h2>
<label>Receiving rule<select id="rsMode"><option value="joint">Ordered child data</option><option value="bypass">First child only</option></select></label>
<div class="row"><button id="rsBegin">Start empty</button><button id="rsReplay">Replay actions</button></div>
<label>Outstanding path<select id="rsChoice"></select></label>
<label>Data · 1 to 32 printable ASCII characters<input id="rsData" value="A" maxlength="32"></label>
<div class="row"><button id="rsSplit">Split path</button><button class="primary" id="rsSend">Deliver data</button><button id="rsCopy">Retain copy</button></div>
<label>Unregistered path<select id="rsCopyChoice"></select></label>
<div class="row"><button id="rsExtra">Deliver copy after successor</button></div>
<label>Action · JSON<textarea id="rsAction" rows="3" spellcheck="false">{"deliver":["rL","A"]}</textarea></label>
<div class="row"><button id="rsDeliver">Apply action</button><button id="rsOutside">Send stale</button></div>
<h2>Action journal</h2><pre id="rsHistory"></pre></article>
<article class="panel"><h2>Root view</h2><pre id="rsRoot" class="note" aria-live="polite"></pre>
<div class="row"><button id="rsPin">Pin root view</button><button id="rsClear">Clear pin</button></div>
<pre id="rsComparison"></pre>
<h2>Simulation observer</h2><pre id="rsSummary" class="note" aria-live="polite"></pre>
<h2>Earlier paths at succession</h2><pre id="rsEarlier"></pre>
<div class="row"><button id="rsInspectNext">Inspect successor</button></div>
<details><summary>Late receipts</summary><pre id="rsDetails"></pre></details>
<details open><summary>Supplied conditions</summary>The original request is replaced by two child services. The joint rule forms ordered data using both child results. A bypass accepts the first result. A hidden copy can deliver to the prior service without changing the successor. Root comparison includes only its data and subsequent work. Outstanding paths and copies belong to the simulation.</details></article><article class="panel"><h2>Ordered receipt</h2><label>Inspect occurrence<select id="rsEvent"></select></label>
<div class="row" id="rsParents"></div>
<div class="row"><button id="rsVerify">Verify selection</button><button id="rsProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="rsTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="rsAncestry"></pre></details>
<div class="row"><button id="rsSave">Save workspace</button><button id="rsLoad">Open workspace</button><input type="file" id="rsFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="rsReceipt"></pre><div class="row"><button id="rsRequest">Save request</button><button id="rsInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="dependencePane" hidden>
<article class="panel"><div class="row">
<button id="dpDemo">Held return</button><button id="dpComplete">Both retained</button><button id="dpEarly">Before terminal</button><button id="dpPartial">Prior returns in flight</button><button id="dpOne">One early arm</button><button id="dpSame">Literal early data</button><button id="dpTwin">Early replies</button><button id="dpDeep">Nested services</button></div>
<p>Extend either arm while it is moving outward. A joint terminal needs both operands. Each return action delivers one queued packet on its arm. Save before switching examples.</p></article>
<div class="joint-grid"><article class="panel">
<h2>Return policy</h2>
<label>At each added service<select id="dpMode"><option value="retained">Retain upstream contact</option><option value="immediate">Reply immediately</option></select></label>
<div class="row"><button id="dpBegin">Start empty</button><button id="dpReplay">Replay actions</button></div>
<h3>Left arm</h3>
<label>Terminal data<input id="dpDataL" value="A" maxlength="32"></label>
<div class="row"><button id="dpExtL">Extend left</button><button id="dpArrL">Arrive left</button><button id="dpRetL">Return left</button></div>
<h3>Right arm</h3>
<label>Terminal data<input id="dpDataR" value="B" maxlength="32"></label>
<div class="row"><button id="dpExtR">Extend right</button><button id="dpArrR">Arrive right</button><button id="dpRetR">Return right</button></div>
<label>Action · JSON<textarea id="dpAction" rows="3" spellcheck="false">{"return":"right"}</textarea></label>
<div class="row"><button id="dpDeliver">Apply action</button><button id="dpOutside">Send stale</button></div>
<h2>Action journal</h2><pre id="dpHistory"></pre></article>
<article class="panel"><h2>Root view</h2><pre id="dpRoot" class="note" aria-live="polite"></pre>
<div class="row"><button id="dpPin">Pin root view</button><button id="dpClear">Clear pin</button></div>
<pre id="dpComparison"></pre>
<h2>Simulation observer</h2><pre id="dpSummary" class="note" aria-live="polite"></pre>
<h2>Current work</h2><pre id="dpNow"></pre>
<h2>At succession</h2><pre id="dpEarlier"></pre>
<div class="row"><button id="dpInspectNext">Inspect successor</button><button id="dpInspectEnd">Inspect terminal</button></div>
<details><summary>Operand paths and queues</summary><pre id="dpDetails"></pre></details>
<details open><summary>Supplied conditions</summary>Each extension issues a fresh request. It either retains the upstream contact until actual downstream data arrive or sends the word early on forwarding. Root data alone cannot identify which occurred. The observer records terminal participation and waiting returns separately.</details></article><article class="panel"><h2>Ordered receipt</h2><label>Inspect occurrence<select id="dpEvent"></select></label>
<div class="row" id="dpParents"></div>
<div class="row"><button id="dpVerify">Verify selection</button><button id="dpProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="dpTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="dpAncestry"></pre></details>
<div class="row"><button id="dpSave">Save workspace</button><button id="dpLoad">Open workspace</button><input type="file" id="dpFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="dpReceipt"></pre><div class="row"><button id="dpRequest">Save request</button><button id="dpInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="interpositionPane" hidden>
<article class="panel"><div class="row">
<button id="ipDemo">Held y return</button><button id="ipDirect">Direct use</button><button id="ipRace">Use before insertion</button><button id="ipOffered">Pass to x</button><button id="ipXY">x then y</button><button id="ipYX">y then x</button><button id="ipEarly">Advance on x</button><button id="ipLater">y arrives later</button></div>
<p>v holds the offer from u. Use it directly or pass it to x. After x acts, use its supply at v to enable y. Return each contribution separately. Save before changing examples.</p></article>
<div class="joint-grid"><article class="panel">
<h2>Original service</h2>
<label>Rule at u<select id="ipMode"><option value="joint">Wait for both inserted contributions</option><option value="first">Advance on first contribution</option></select></label>
<label>Offered data<input id="ipData" value="A" maxlength="32"></label>
<div class="row"><button id="ipBegin">Start empty</button><button id="ipReplay">Replay actions</button></div>
<h3>Work at each holder</h3>
<div class="row"><button id="ipUse">Use at v</button><button id="ipInsert">Insert at v</button><button id="ipTakeX">Take at x</button><button id="ipTakeY">Take at y</button></div>
<h3>Deliver to u</h3>
<div class="row"><button id="ipRetV">Return v</button><button id="ipRetX">Return x</button><button id="ipRetY">Return y</button></div>
<label>Action · JSON<textarea id="ipAction" rows="3" spellcheck="false">{"return":"y"}</textarea></label>
<div class="row"><button id="ipDeliver">Apply action</button><button id="ipOutside">Send stale</button></div>
<h2>Action journal</h2><pre id="ipHistory"></pre></article>
<article class="panel"><h2>Root view</h2><pre id="ipRoot" class="note" aria-live="polite"></pre>
<div class="row"><button id="ipPin">Pin root view</button><button id="ipClear">Clear pin</button></div>
<pre id="ipComparison"></pre>
<h2>Current work</h2><pre id="ipNow"></pre><h2>Simulation observer</h2><pre id="ipSummary" class="note" aria-live="polite"></pre>
<h2>At succession</h2><pre id="ipEarlier"></pre>
<div class="row"><button id="ipInspectNext">Inspect successor</button><button id="ipInspectOffer">Inspect original offer</button></div>
<details><summary>Inputs and actual returns</summary><pre id="ipDetails"></pre></details>
<details open><summary>Supplied conditions</summary>One single-use offer and three return contacts are available for the original pending service. The offer grants v a choice between direct use and transfer. The inserted route can deliver x and y in either order. The observer can see outstanding service beyond the root data.</details></article><article class="panel"><h2>Ordered receipt</h2><label>Inspect occurrence<select id="ipEvent"></select></label>
<div class="row" id="ipParents"></div>
<div class="row"><button id="ipVerify">Verify selection</button><button id="ipProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="ipTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="ipAncestry"></pre></details>
<div class="row"><button id="ipSave">Save workspace</button><button id="ipLoad">Open workspace</button><input type="file" id="ipFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="ipReceipt"></pre><div class="row"><button id="ipRequest">Save request</button><button id="ipInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="provisionPane" hidden>
<article class="panel"><div class="row">
<button id="pvDemo">Waiting for reader</button><button id="pvSafe">Guarded handoff</button><button id="pvOther">Form before v</button><button id="pvLost">Overwrite at u</button><button id="pvLate">Read after overwrite</button><button id="pvSame">Equal data · guarded</button><button id="pvEqual">Equal data · lost</button></div>
<p>Each of four holdings already carries work. Complete the three donor duties to supply their next uses. The r reader still needs its original input. Save before switching cases.</p></article>
<div class="joint-grid"><article class="panel">
<h2>Occupied holdings</h2>
<label>Transfer policy<select id="pvMode"><option value="guarded">Wait for last r reader</option><option value="early">Transfer r on finish</option></select></label>
<div class="row"><label>Original p<input id="pvP" value="P" size="5" maxlength="32"></label><label>Donor b<input id="pvB" value="B" size="5" maxlength="32"></label><label>Donor f<input id="pvF" value="F" size="5" maxlength="32"></label><label>Donor r<input id="pvR" value="R" size="5" maxlength="32"></label></div>
<div class="row"><button id="pvBegin">Start occupied</button><button id="pvReplay">Replay actions</button></div>
<h3>Deliver productive work</h3>
<div class="row"><button id="pvFinishB">Finish b</button><button id="pvFinishF">Finish f</button><button id="pvFinishR">Finish r</button><button id="pvRead">Read original r</button></div>
<h3>Use the holdings</h3>
<div class="row"><button id="pvInsert">Insert at v</button><button id="pvMeetX">Meet at x</button><button id="pvMeetV">Meet at v</button><button id="pvForm">Form at u</button><button id="pvMeetY">Meet at y</button><button id="pvMeetU">Meet at u</button></div>
<label>Action · JSON<textarea id="pvAction" rows="3" spellcheck="false">{"read":"r"}</textarea></label>
<div class="row"><button id="pvDeliver">Apply action</button><button id="pvOutside">Send stale</button></div>
<h2>Action journal</h2><pre id="pvHistory"></pre></article>
<article class="panel"><h2>Current holdings</h2><pre id="pvNow" class="note" aria-live="polite"></pre>
<h2>Donor results</h2><pre id="pvResults"></pre>
<h2>Root view</h2><pre id="pvRoot"></pre><div class="row"><button id="pvPin">Pin root view</button><button id="pvClear">Clear pin</button></div>
<pre id="pvComparison"></pre>
<h2>Simulation observer</h2><pre id="pvSummary" class="note" aria-live="polite"></pre>
<div class="row"><button id="pvInspectNext">Inspect successor</button><button id="pvInspectRead">Inspect read</button><button id="pvInspectLost">Inspect overwrite</button></div>
<details open><summary>Supplied conditions</summary>Each service is finite. The fixed destinations are v for b, x for f and u for r. The reader keeps a live reference. Its original data are lost if formation writes the holding first. Output storage and routing are supplied. Recorded evidence supplies no holding.</details></article><article class="panel"><h2>Ordered receipt</h2><label>Inspect occurrence<select id="pvEvent"></select></label>
<div class="row" id="pvParents"></div>
<div class="row"><button id="pvVerify">Verify selection</button><button id="pvProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="pvTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="pvAncestry"></pre></details>
<div class="row"><button id="pvSave">Save workspace</button><button id="pvLoad">Open workspace</button><input type="file" id="pvFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="pvReceipt"></pre><div class="row"><button id="pvRequest">Save request</button><button id="pvInspect">Console</button></div></details></article></div></section>
<section class="journal stack" id="allocationPane" hidden>
<article class="panel"><div class="row">
<button id="alDemo">Both eligible</button><button id="alHeld">Waiting for c</button><button id="alFirst">One assigned</button><button id="alSplit">Stranded split</button><button id="alSingle">Three to left</button><button id="alReverse">Reversed roles</button></div>
<p>Each request needs B, F and R. Complete the three original duties, then choose who receives the actual holdings. Select Compare both to replay two alternative schedules from the same cut. Save before switching examples.</p></article>
<div class="joint-grid"><article class="panel">
<h2>Two equal requests</h2>
<label>Receiving rule<select id="alMode"><option value="joint">Joint receipt</option><option value="partial">Partial assignment</option></select></label>
<label>Shared data<input id="alData" value="A" maxlength="32"></label>
<div class="row"><button id="alBegin">Start empty</button><button id="alReplay">Replay actions</button></div>
<h3>Earlier duties</h3>
<div class="row"><button id="alFinishA">Finish a</button><button id="alFinishB">Finish b</button><button id="alFinishC">Finish c</button></div>
<h3>Receive holdings</h3>
<label>Joint donor order for B, F, R<select id="alOrder"><option>abc</option><option>acb</option><option>bac</option><option>bca</option><option>cab</option><option>cba</option></select></label>
<div class="row"><button id="alJoinLeft">Join left</button><button id="alJoinRight">Join right</button></div>
<label>Donor for next partial role<select id="alDonor"><option>a</option><option>b</option><option>c</option></select></label>
<div class="row"><button id="alTakeLeft">Take left</button><button id="alTakeRight">Take right</button></div>
<label>Action · JSON<textarea id="alAction" rows="3" spellcheck="false">{"finish":"c"}</textarea></label>
<div class="row"><button id="alDeliver">Apply action</button><button id="alOutside">Send stale</button></div>
<h2>Action journal</h2><pre id="alHistory"></pre></article>
<article class="panel"><h2>Receiver</h2>
<pre id="alSummary" class="note" aria-live="polite"></pre>
<pre id="alNow"></pre>
<h2>Two schedules from one cut</h2>
<p>With all three ready, try both destinations using the selected donor order. No branch is adopted until you open it.</p>
<div class="row"><button id="alCompare">Compare both</button><button id="alBase">Open cut</button><button id="alLeft">Open left</button><button id="alRight">Open right</button></div>
<pre id="alComparison" aria-live="polite"></pre>
<h2>Root view</h2><pre id="alRoot"></pre>
<div class="row"><button id="alInspectNext">Inspect successor</button><button id="alInspectSplit">Inspect first split</button></div>
<details><summary>Earlier results and available actions</summary><pre id="alDetails"></pre></details>
<details open><summary>Supplied conditions</summary>The two requests share one receiver. Each duty yields one holding on final use. Partial assignments are permanent. The scheduler selects a destination and order. Joint receipt consumes all three in one step. Neither priority nor future fairness follows.</details></article><article class="panel"><h2>Ordered receipt</h2><label>Inspect occurrence<select id="alEvent"></select></label>
<div class="row" id="alParents"></div>
<div class="row"><button id="alVerify">Verify selection</button><button id="alProof">Save trace</button></div>
<details open><summary>WHENCE</summary><pre class="note" id="alTrace"></pre></details>
<details><summary>Actual ancestry</summary><pre id="alAncestry"></pre></details>
<div class="row"><button id="alSave">Save workspace</button><button id="alLoad">Open workspace</button><input type="file" id="alFile" accept=".json" hidden></div>
<details><summary>Receipt and request</summary><pre id="alReceipt"></pre><div class="row"><button id="alRequest">Save request</button><button id="alInspect">Console</button></div></details></article></div></section>
<section id="returnPane" class="stack" hidden>
<div class="panel stack"><h2>Who can receive all three completions?</h2>
<p>A through E are separate occurrences made from identical parents. Each receipt uses two occurrences. A participant reads its own forward uses when the work completes.</p>
<div class="row"><label>L <select id="L"></select></label><label>M <select id="M"></select></label><label>R <select id="R"></select></label>
<label>Contacts <select id="mode"><option value="live">Retained</option><option value="copy">Detached copies</option><option value="pool">Pooled</option></select></label>
<label>Completions <input id="order" value="LMR" maxlength="6" size="7"></label><button id="observe" class="primary">Probe returns</button></div>
<div class="row"><button id="unique">One recipient</button><button id="triangle">Pairwise only</button><button id="duplicate">Repeat L</button><button id="erase">Detach uses</button></div>
<p class="note" id="finding"></p><div class="scroll"><table><thead><tr><th>Resident</th><th>Received roles</th><th>Paths through L, M, R</th></tr></thead><tbody id="contacts"></tbody></table></div>
<p class="muted">This model retains a live reference for each forward use. Each path names the actual participant supplying each return. Enter LMR twice to test repeat service. No consumption or automatic generation selection.</p></div></section>
<section id="agentPane" class="stack" hidden>
<article class="panel"><h2>One request for Studio and Node</h2><p>Send JSON to <code>node agent.cjs</code> over standard input. Requests run locally. Inspect the result before loading it into the draft.</p><div class="row"><button id="describeQ">Contract</button><button id="resumeQ">Resume workspace</button><button id="runQ">Run draft</button><button id="traceQ">Trace selection</button><button id="usesQ">Downstream uses</button><button id="withdrawQ">Preview input withdrawal</button><button id="verifyQ">Verify run</button><button id="proposeQ">Propose form</button><button id="compareQ">Compare baseline</button><button id="returnsQ">Return probe</button></div></article>
<div class="half"><article class="panel"><h2>Request</h2><label>fabric-local/2<textarea rows="20" spellcheck="false" id="query"></textarea></label><div class="row"><button id="send" class="primary">Inspect response</button><button id="saveQ">Save request</button></div></article>
<article class="panel"><h2>Response</h2><pre id="response"></pre><div class="row"><button id="adopt">Load returned program</button><button id="saveR">Save response</button></div></article></div>
</section>
<footer class="legend">Local software simulation · The finite editor uses the first arrival at each position and one firing per named rule. Return probes use separate persistent occurrences. Changes stay in this tab until saved.</footer>
</main>
__WALK_PANEL__
<script>__BUNDLE__</script>
</html>
