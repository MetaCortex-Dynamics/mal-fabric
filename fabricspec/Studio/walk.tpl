<main id="walkPane" hidden aria-label="Agent walk">
  <div class="walk-heading">
    <div><h1>Agent walk</h1><p>Follow a construction, one change at a time.</p></div>
    <button id="walkExit">← Back to Studio</button>
  </div>
  <div class="walk-cases" role="group" aria-label="Choose a recording">
    <button id="walkCanvas"><span>Trial 17</span>Wire the carrier</button>
    <button id="walkA"><span>Branch A</span>Cut a diamond</button>
    <button id="walkB"><span>Branch B</span>Close a cycle</button>
    <button id="walkC"><span>Branch C</span>Build the shell</button>
  </div>
  <div class="walk-layout">
    <div class="walk-player">
      <div class="walk-stage">
        <div class="walk-top"><span id="walkKind"></span><span id="walkCount"></span></div>
        <div id="walkArt" role="img"></div>
        <div class="walk-bottom">
          <div id="walkLegend"></div>
          <div id="walkSpin" class="row">
            <button id="walkLeft" aria-label="Rotate left">↶</button>
            <button id="walkRight" aria-label="Rotate right">↷</button>
            <button id="walkFocus">Focus</button>
          </div>
        </div>
      </div>
      <div class="walk-controls">
        <button id="walkPlay" class="primary">Play</button>
        <button id="walkPrev" aria-label="Previous step">‹</button>
        <input id="walkSeek" type="range" min="0" value="0" aria-label="Recording step">
        <button id="walkNext" aria-label="Next step">›</button>
        <button id="walkReset" aria-label="Restart recording">Restart</button>
      </div>
    </div>
    <aside class="walk-info panel">
      <label for="walkMode" id="walkModeName">View</label>
      <select id="walkMode"></select>
      <div id="walkMetrics"></div>
      <div aria-live="polite" aria-atomic="true">
        <h2 id="walkStep"></h2>
        <p id="walkWhy"></p>
        <pre id="walkMove"></pre>
      </div>
      <div id="walkSteps" aria-label="Jump to a step"></div>
      <button id="walkCompare" hidden></button>
      <div id="walkInspect">
        <label for="walkReceiver">Inspect a receiver</label>
        <select id="walkReceiver"></select>
        <p id="walkLocal" aria-live="polite"></p>
      </div>
      <small id="walkCredit"></small>
    </aside>
  </div>
  <details id="walkSource"><summary>Inspect the recorded material</summary>
    <label for="walkFile">Source</label><select id="walkFile"></select>
    <pre id="walkText" tabindex="0"></pre>
  </details>
</main>
