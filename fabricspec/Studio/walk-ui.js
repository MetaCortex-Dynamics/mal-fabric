// Static playback of the published examples. This view owns no Studio checkpoint.
function createWalk(data) {
  const el = name => $('walk' + name)
  const mint = '#68e2c0', gold = '#ffbf64', blue = '#85bde9', red = '#ff9187'
  const ink = '#102735', faint = '#476679'
  const { actions, board } = data['c/construction.json']
  const comparison = data['c/comparison.json']
  const wires = data['canvas/program.json'].wires
  const cases = data['a/diamond.json']
  const pairing = data['b/pairings.json']
  const range = n => Array.from({ length: n }, (_, i) => i)
  const ids = xs => xs.map(n => 'P' + n).join(' · ')
  const num = s => Number(s.slice(1))
  const by = op => actions.filter(a => a[0] === op)
  const joints = by('corridor').map(a => a.slice(2).map(num))
  const triangles = by('figure').filter(a => a[1].startsWith('T')).map(a =>
    [...new Set(a.slice(2).flatMap(j => joints[num(j)]))])
  const carrier = wires.filter(([, to]) => to.startsWith('join_'))
    .reduce((pairs, [from, to]) => {
      const [, j, end] = to.split('_')
      pairs[j] ||= []
      pairs[j][end] = Number(from.split('_')[1])
      return pairs
    }, [])
  const figures = range(20).map(i => [...new Set(wires
    .filter(([, to]) => to.startsWith('close_' + i + '_'))
    .flatMap(([from]) => carrier[Number(from.split('_')[1])]))])
  const milestones = [4, 16, ...range(9).map(i => {
    const last = actions.findIndex(a => a[0] === 'figure' && a[1] === 'T' + (3 + i * 2))
    // Include the figure's comparisons and any receiver seals before the next edit.
    const next = actions.findIndex(([op], n) => n > last && ['ring','corridor','inherit'].includes(op))
    return next < 0 ? actions.length : next
  })]
  const modes = {
    Canvas: ['Canvas stages', 'Carrier wires · 596', 'Board wires · 18'],
    A: ['Open diamond', 'Duplicate joint', 'Full destination', 'Founding joint'],
    B: ['Local cycle and refused fit'],
    C: ['χ · Build two faces at a time', 'Ψ · Compare four-face increments', 'Inspect all 464 actions']
  }
  const labels = {
    Canvas: ['Rings','Joints','Inherit','Figures','Receipts','Feedback','Lamps','Board'],
    A: ['Before','Try cut','Restore'],
    B: ['Chain','Test 1','Pair 1','Test 2','Pair 2','Loose end'],
    C: ['Found','Triangle','Seed', ...range(8).map(i => 'χ ' + (i + 1)), 'Board']
  }
  const credits = {
    Canvas: 'Trial 17 · Builder exports. Stages group wires in export order. The diagram shows receiver incidence, not physical placement.',
    A: 'Branch A · Proposed by the builder. The examiner tested this move on fixtures. The four positions are schematic.',
    B: 'Branch B · Selected recorded calls, using local aliases. Carry and traversal calls between 280 and 287 are omitted.',
    C: 'Branch C · Guided reconstruction. C operated the tools. The examiner supplied guidance and compared the results. The spatial layout is illustrative.'
  }
  const files = {
    Canvas: ['canvas/build.txt','canvas/build_system.txt','canvas/program.json','canvas/system.json'],
    A: ['a/diamond.json','a/grow_triangle.txt'],
    B: ['b/pairings.json'],
    C: ['c/chi.txt','c/psi.txt','c/comparison.json','c/construction.json','c/phi.txt','c/policy.txt','c/outer.txt','c/inner.txt']
  }
  let key = 'C', mode = 0, step = 2, lastStep, timer, drag, frame
  let yaw = 0, pitch = 0, selected = -1
  const point = ([x,y]) => x + ',' + y
  const line = (a,b,color,width=2,style='') =>
    `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="${width}" ${style}/>`
  const poly = (pts,color,opacity) =>
    `<polygon points="${pts.map(point).join(' ')}" fill="${color}" opacity="${opacity}"/>`
  const label = ([x,y],s,color='#fff',cls='') =>
    `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="${color}" class="${cls}">${s}</text>`
  function node([x,y],name,color,r=17) {
    return `<circle cx="${x}" cy="${y}" r="${r+4}" fill="${color}" opacity=".12"/>` +
      `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}" stroke="${color}" stroke-width="2"/>` +
      label([x,y],name,color)
  }

  // Position the two five-member rings using only the recorded adjacencies.
  // This gives both builders a stable, rotatable view of their own numbering.
  function shell(edges) {
    const near = range(12).map(() => [])
    for (const [a,b] of edges) { near[a].push(b); near[b].push(a) }
    const top = [near[0][0]]
    while (top.length < 5) {
      top.push(near[top.at(-1)].find(n => near[0].includes(n) && !top.includes(n)))
    }
    const xyz = [[0,1,0]]
    function ring(i,h) {
      const t = i * Math.PI * 2 / 5
      return [2*Math.cos(t), h, 2*Math.sin(t)].map(x => x / Math.sqrt(5))
    }
    top.forEach((id,i) => {
      xyz[id] = ring(i,1)
      const other = near[id].find(n => n !== 0 && near[top[(i+1)%5]].includes(n))
      xyz[other] = ring(i+0.5,-1)
    })
    xyz[near.findIndex((_,i) => !xyz[i])] = [0,-1,0]
    return xyz
  }
  const geometry = { C: shell(joints), Canvas: shell(carrier) }
  function positions() {
    // Keep common receivers in the same place in both comparison views.
    if (key === 'C' && mode === 1) return geometry.C.map((_,i) => geometry.C[comparison.common[i]])
    return geometry[key]
  }
  function focus() {
    const center = [0,0,0]
    const xyz = positions()
    const target = selected >= 0 ? [selected] : frame.focus.length ? frame.focus : [0,1,2]
    for (const id of target) xyz[id].forEach((n,i) => { center[i] += n })
    const [x,y,z] = center
    // Prefer a nearby view with enough separation for all twelve labels.
    let best = -Infinity, view
    for (let a=-5; a<=5; a++) for (let b=-5; b<=5; b++) {
      yaw = Math.atan2(x,z) + a*.1
      pitch = Math.atan2(y,Math.hypot(x,z)) + b*.1
      const points = xyz.map(project)
      let gap = 60
      for (let i=1; i<points.length; i++) for (let j=0; j<i; j++) {
        gap = Math.min(gap,Math.hypot(points[i][0]-points[j][0],points[i][1]-points[j][1]))
      }
      const score = gap - .22*(a*a+b*b)
      if (score > best) { best = score; view = [yaw,pitch] }
    }
    ;[yaw,pitch] = view
  }
  function project([x,y,z]) {
    const d = z*Math.cos(yaw) + x*Math.sin(yaw)
    return [280 + 148*(x*Math.cos(yaw)-z*Math.sin(yaw)),
      180 - 148*(y*Math.cos(pitch)-d*Math.sin(pitch)), d*Math.cos(pitch)+y*Math.sin(pitch)]
  }
  function shape({vertices, edges, faces, fresh, focus, highlight=[], mesh = key === 'C' ? joints : carrier}) {
    const pts = positions().map(project)
    const at = i => pts[i]
    const depth = ids => ids.reduce((s,i) => s + at(i)[2], 0) / ids.length
    let svg = mesh.map(([a,b]) => line(at(a),at(b),faint,1,'stroke-dasharray="3 6" opacity=".48"')).join('')
    const layers = []
    faces.forEach((f,i) => {
      const z = depth(f)
      const accent = selected >= 0 ? f.includes(selected) : i >= faces.length - fresh
      layers.push([z, poly(f.map(at), accent ? gold : mint, accent ? .52 : .09 + .18*(1+z))])
    })
    for (const [a,b] of edges) {
      const z = depth([a,b])
      const changed = selected >= 0 ? a === selected || b === selected :
        highlight.some(f => f.includes(a) && f.includes(b))
      layers.push([z+.03, line(at(a),at(b), changed ? gold : mint,changed ? 4 : 2.3,
        !changed && z < 0 ? 'opacity=".42" stroke-dasharray="5 4"' : '')])
    }
    svg += layers.sort((a,b) => a[0]-b[0]).map(x => x[1]).join('')
    for (const i of range(vertices).sort((a,b) => at(a)[2]-at(b)[2])) {
      const active = selected >= 0 ? i === selected : focus.includes(i)
      svg += '<g data-receiver="'+i+'">'+node(at(i),'P'+i,active ? gold : at(i)[2] < 0 ? blue : mint, i >= 10 ? 18 : 16)+'</g>'
    }
    return svg
  }
  function shellFrame() {
    const all = mode === 2
    const count = all ? step+1 : milestones[Math.min(step,10)]
    const prefix = actions.slice(0,count)
    const total = op => prefix.filter(a => a[0] === op).length
    const n = prefix.filter(a => a[0] === 'figure' && a[1].startsWith('T')).length
    const faces = triangles.slice(0,n)
    const last = prefix.at(-1)
    let title, why, move, hot = [], fresh = 0
    if (all) {
      title = `Action ${count} · ${last[0]}`
      move = last.join('  ')
      why = ({
        ring:'Introduce a receiver with five positions.',
        corridor:'Connect two receivers with a new joint.',
        inherit:'Carry an existing connection into this joint at their shared receiver.',
        found:'Mark the founding joint.',
        figure:last[1].startsWith('T') ? 'Seat the triangle on these three joints.' : 'Close the five-joint figure around a receiver.',
        compare:'Route this figure’s receipt to its receiver for comparison.',
        lamps:'Connect the projection to the selected receiver and figure.',
        feedback:'Connect the figure’s receipt back to its receiver.',
        protect:'Add the protection associated with this receiver and figure.'
      })[last[0]]
      hot = last.slice(1).flatMap(x => x.startsWith('P') ? [num(x)] : x.startsWith('J') ? joints[num(x)] : [])
      if (last[0] === 'figure' && last[1].startsWith('T')) fresh = 1
      if (last[0] === 'corridor') hot = joints[num(last[1])]
    } else if (step < 3) {
      title = ['Found the first joint','Seat the first triangle','Start from four faces'][step]
      why = ['The first joint connects P0 and P1. The faint lines show the rest of the eventual shell.',
        'P2 connects to both ends of J0. Three joints now enclose one triangular face.',
        'Six receivers form the seed. Each χ step adds two faces. Drag to rotate the shell or use Focus to face the latest edit.'][step]
      hot = step === 0 ? [0,1] : [...new Set(faces.flat())]
      fresh = step === 2 ? 3 : step
      move = ['found(J0)   P0 ↔ P1','T0   P0 · P1 · P2','Next boundary   ' + ids(comparison.each_chi[0].in)][step]
    } else if (step <= 10) {
      const tick = comparison.each_chi[step-3]
      const [receiver,open] = tick.test
      title = tick.vac ? 'Extend to P'+receiver : 'Return to P'+receiver
      why = tick.vac ? `The receiving position has ${tick.vac} open ${tick.vac === 1 ? 'slot' : 'slots'}. C extends the boundary, seats two faces and checks the incoming side.` :
        open ? 'No vacancy remains here. C returns to P3 and seats two faces. The incoming side is still open.' :
          'The second return seats the last two faces at P1. This time the check finds the incoming side closed.'
      hot = [...new Set(tick.F.flat())]
      fresh = 2
      move = tick.F.map((f,i) => 'T'+(n-2+i)+'   '+ids(f)).join('\n') + '\nIncoming side   ' + (open ? 'Open' : 'Closed')
    } else {
      title = 'Connect the board'
      why = 'C completed 20 triangles, then requested board wiring and simulated execution. Inspect the final board routes in the construction record.'
      move = board.length + ' board wires\n' + board.slice(0,2).map(pair => pair.join(' → ')).join('\n')
    }
    return { title, why, move, vertices:total('ring'), edges:joints.slice(0,total('corridor')),
      faces, fresh, focus:hot, highlight:fresh ? faces.slice(-fresh) : hot.length === 2 ? [hot] : [] }
  }
  function compareFrame() {
    const n = 4 + step * 4
    const faces = comparison.psi.slice(0,n)
    const rename = face => face.map(id => comparison.common[id])
    const fresh = step ? 4 : 0
    const vertices = new Set(faces.flat()).size
    const mesh = joints.map(rename)
    const edges = mesh.filter(([a,b]) => faces.some(f => f.includes(a) && f.includes(b)))
    const newest = faces.slice(-4)
    return {
      vertices, mesh, edges, faces, fresh, focus:[...new Set(newest.flat())], highlight:newest,
      title: step ? 'Four faces in one increment' : 'The first guard stopped',
      why: step ? (step === 1 ? 'C placed the first increment by hand.' : 'C used the revised Ψ procedure.') +
        ' With the recorded renaming, these faces match χ steps ' + (2*step-1) + ' and ' + 2*step +
        '. The intermediate states differ.' :
        'The rule expected two vacancies at every position. C measured the four positions at the seam and revised the rule.',
      move: step ? newest.map(f => ids(f)).join('\n') :
        comparison.guard.map(([p,v]) => p+'   '+v+' open').join('\n')
    }
  }

  function canvasFrame() {
    const cuts = [36,96,330,450,582,594,596,614]
    const n = mode === 0 ? cuts[step] : (mode === 1 ? 0 : wires.length) + step + 1
    const phase = cuts.findIndex(k => n <= k)
    const [from,to] = n <= wires.length ? wires[n-1] : data['canvas/system.json'].wires[n-1-wires.length]
    const edges = carrier.slice(0,Math.max(0,Math.min(30,Math.floor((n-36)/2))))
    const faces = figures.slice(0,Math.max(0,Math.min(20,Math.floor((n-330)/3))))
    const [,id] = to.split('_')
    const joint = phase === 1 || phase === 2 ? carrier[Number(id)] : phase === 3 ? carrier[Number(from.split('_')[1])] : null
    const receiver = phase === 6 ? Number(from.split('_').at(-1)) : Number(id)
    const hot = joint || (phase !== 7 ? [receiver] : [])
    return {
      title:['Introduce the receivers','Connect the joints','Choose a founding joint','Close the figures',
        'Compare receipts','Feed receipts back','Connect the lamps','Wire the board'][phase],
      why:[
        'Each receiver gets three wires for clock, run and take. The dots represent receivers.',
        'Each corridor joins two receivers. A joint appears when both of its ends are wired.',
        'Joint 15 receives the founding inputs. The other joints inherit through shared receivers.',
        'The builder closes 20 triangles and 12 five-sided figures. The shaded faces show the triangles.',
        'Each receiving position compares the receipts for the figures that touch it.',
        'A receipt from each five-sided figure feeds back to its receiver.',
        'Two wires carry the gate and bus for the lamps at P5.',
        'The second Canvas connects the application to the board. One clock source drives two different targets.'
      ][phase],
      move: (phase === 7 ? 'Board wire '+(n-wires.length) : 'Carrier wire '+n) + '\n' + from+' → '+to,
      vertices:Math.ceil(Math.min(36,n)/3), edges, faces, fresh:0, focus:hot, highlight:joint ? [joint] : [],
      metrics:[['Receivers',Math.ceil(Math.min(36,n)/3)],['Joints',edges.length],['Wires',n]]
    }
  }

  function diamondFrame() {
    const fixture = cases[mode]
    const cut = step === 1 && mode === 0
    const blocked = step === 1 && mode !== 0
    const slots = cut ? fixture.after : fixture.vacancies
    const pts = [[142,180],[418,180],[280,54],[280,306]]
    const old = pts.slice(0,2), next = pts.slice(2)
    const active = blocked ? red : gold
    let svg = poly([pts[0],pts[2],pts[1],pts[3]], mint,.12)
    for (const a of old) for (const b of next) svg += line(a,b,mint,3)
    if (step === 1) svg += line(...(cut ? old : next),blocked ? red : blue,2,'stroke-dasharray="6 6"')
    svg += line(...(cut ? next : old),active,5)
    pts.forEach(([x,y],i) => {
      svg += node([x,y],'P'+i,(i < 2) !== cut ? active : mint,21)
      svg += label([x+(i%2 ? 72 : -72),y],slots[i]+' open','#d5efeb','walk-tag')
    })
    return {svg, title: ['Two triangles share a joint',blocked ? 'The cut is refused' : 'Move the shared joint','Restore the checkpoint'][step],
      why: step === 0 ? 'A proposed reusing the shared joint across the opposite corners. The four outer joints stay in place.' :
        step === 2 ? 'The examiner restored the starting configuration. Select another fixture to see which conditions prevent a cut.' :
          ['Each old endpoint gains a vacancy and each new one loses one. The cut moves vacancies without filling them.',
           'A joint already connects the proposed endpoints. A second copy was refused.',
           'One destination has no open slot. The cut cannot seat both ends.',
           'The starting joint is protected because it founded this construction.'][mode],
      move:step === 0 ? 'P0 ↔ P1   shared joint' : step === 2 ? 'Restore   '+fixture.restored : fixture.outcome,
      metrics:[['Corners',4],['Open slots',slots.slice(0,4).reduce((a,b)=>a+b,0)],['Moved',cut ? 1 : 0]],
      legend:[[mint,'Boundary'],[gold,'Shared joint'], ...(blocked ? [[red,'Refusal']] : [])] }
  }

  function cycleFrame() {
    const points = {}
    const order = ['e0','e1','e3','e4','e2']
    order.forEach((id,i) => {
      const t = 2*Math.PI*i/5
      points[id] = [247+139*Math.sin(t),180-139*Math.cos(t)]
    })
    const op = pairing.ops[step-1]
    const edits = pairing.ops.slice(0,step).filter(x => x.op === 'pair')
    const pairs = pairing.before.concat(edits.map(x => x.ends))
    const preview = op?.op === 'fits_pair'
    let svg = ''
    function arrow([a,b],color,dash=false) {
      const [x,y] = points[a], [u,v] = points[b]
      const len = Math.hypot(u-x,v-y), dx = (u-x)/len, dy = (v-y)/len
      const tip = [u-dx*27,v-dy*27]
      const back = s => [tip[0]-dx*15+dy*s,tip[1]-dy*15-dx*s]
      return line([x+dx*27,y+dy*27],back(0),color,3,dash ? 'stroke-dasharray="6 5"' : '') +
        poly([tip,back(7),back(-7)],color,1)
    }
    for (const pair of pairs) svg += arrow(pair, pair === op?.ends ? gold : mint)
    if (preview) svg += arrow(op.ends,gold,true)
    if (step === 5) {
      const target = pairing.occupied[pairing.fit.slot]
      points.loose = [57,302]
      svg += arrow(['loose',target],red,true) + node(points.loose,'loose',red,29)
    }
    for (const id of order) svg += node(points[id],id,op?.ends.includes(id) ? gold : mint,23)
    svg += label([247,171],pairs.length+' / 5',mint) + label([247,193],'pairings',blue,'walk-tag')
    return {svg, title:['An open chain','Check the first pair','Pair e3 with e4','Check the return','Close the five-end cycle','A loose end remains'][step],
      why: step === 0 ? 'Follow the arrows from e2 to e3. B needs two links to include e4 and return to e2.' :
        step === 5 ? 'B brought a loose end back after a traversal. Slot 4 still held e4. Completing a local cycle did not complete the larger construction.' :
          preview ? 'The dashed arrow shows the proposed pair. A fit check leaves the existing pairings unchanged.' :
            step === 2 ? 'The first new pairing brings e4 into the chain. A return to e2 is still missing.' : 'The second pairing completes one directed cycle through all five ends.',
      move: op ? op.n+'   '+op.op+'('+op.ends.join(', ')+')'+(preview ? ' → '+op.result : '') :
        step === 0 ? 'e2 → e0 → e1 → e3' : '287   fits(loose, slot 4) → '+pairing.fit.result,
      metrics:[['Ends',5],['Pairs',pairs.length],['Cycles',pairs.length === 5 ? 1 : 0]],
      legend:[[mint,'Paired'],step === 5 ? [red,'Refused'] : [gold,preview ? 'Proposed' : 'New pair']] }
  }
  function draw() {
    el('Art').innerHTML = '<svg viewBox="0 0 560 360" aria-hidden="true">' +
      (frame.svg || shape(frame)) + '</svg>'
  }
  function inspect(i) {
    selected = i
    el('Receiver').value = String(i)
    const neighbors = frame.edges.filter(edge => edge.includes(i)).flat().filter(n => n !== i)
    const count = frame.faces.filter(face => face.includes(i)).length
    el('Local').textContent = i < 0 ? '' :
      'P'+i+' · '+neighbors.length+' joints · '+count+' triangles'+
      (neighbors.length ? '\nNeighbors — '+ids(neighbors) : '')
  }
  function choose(i) {
    pause()
    inspect(i)
    focus()
    draw()
  }
  el('Receiver').onchange = e => choose(Number(e.target.value))
  function render(center=false) {
    const steps = (mode && key === 'Canvas') || (mode === 2 && key === 'C') ? [] :
      key === 'C' && mode === 1 ? ['Guard','Ψ 1','Ψ 2','Ψ 3','Ψ 4'] : labels[key]
    lastStep = (steps.length || (key === 'C' ? actions.length : mode === 1 ? wires.length : board.length))-1
    frame = key === 'Canvas' ? canvasFrame() : key === 'A' ? diamondFrame() :
      key === 'B' ? cycleFrame() : mode === 1 ? compareFrame() : shellFrame()
    const { title,why,move,svg } = frame
    const metrics = frame.metrics || [['Receivers',frame.vertices],['Joints',frame.edges.length],['Faces',frame.faces.length]]
    const legend = frame.legend || [[mint,'Built'],[gold,'In focus'],[faint,'Guide']]
    el('Spin').hidden = !!svg
    el('Inspect').hidden = !!svg
    if (!svg) {
      el('Receiver').innerHTML = '<option value="-1">Follow the current step</option>' +
        range(frame.vertices).map(i => '<option value="'+i+'">P'+i+'</option>').join('')
      inspect(selected < frame.vertices ? selected : -1)
    }
    el('Art').setAttribute('data-spin',svg ? 'no' : 'yes')
    el('Art').setAttribute('aria-label',title + '. ' + why + ' ' + move)
    if (center && !svg) focus()
    draw()
    el('Kind').textContent = { Canvas:'Canvas export', A:'Examiner fixture', B:'Recorded calls', C:'Guided reconstruction' }[key]
    el('Count').textContent = (step+1)+' / '+(lastStep+1)
    el('Step').textContent = title
    el('Why').textContent = why
    el('Move').textContent = move
    el('Credit').textContent = credits[key]
    el('Metrics').innerHTML = metrics.map(([name,n]) =>
      '<div><small>'+name+'</small><strong>'+n+'</strong></div>').join('')
    el('Legend').innerHTML = legend.map(([c,s]) =>
      '<span style="--swatch:'+c+'">'+s+'</span>').join('')
    el('Steps').hidden = !steps.length
    el('Compare').hidden = key !== 'C' || mode === 2 ||
      (mode === 0 && (step < 4 || step % 2 !== 0)) || (mode === 1 && step === 0)
    el('Compare').textContent = mode === 1 ? 'Compare with χ ' + (step*2-1) + ' + χ ' + step*2 :
      'Compare with Ψ ' + ((step-2)/2)
    el('Steps').innerHTML = steps.map((s,i) =>
      '<button data-jump="'+i+'" aria-pressed="'+(step===i)+'">'+s+'</button>').join('')
    el('Seek').max = lastStep
    el('Seek').value = step
    el('Seek').setAttribute('aria-valuetext',(step+1)+' of '+(lastStep+1)+' · '+title)
    el('Prev').disabled = step === 0
    el('Next').disabled = step === lastStep
    if (step === lastStep) pause()
  }
  function pause() {
    if (timer) clearInterval(timer)
    timer = null
    el('Play').textContent = step === lastStep ? 'Replay' : 'Play'
  }
  function seek(n) {
    step = Math.min(lastStep,Math.max(0,n))
    pause()
    render()
  }
  function source() {
    const item = data[el('File').value]
    el('Text').textContent = typeof item === 'string' ? item : pretty(item)
    el('Text').scrollTop = 0
  }
  function select(next,which=0,start=0,compare=false) {
    selected = compare && selected >= 0 ? comparison.common[selected] : -1
    key = next
    mode = which
    step = start
    pause()
    el('Play').textContent = 'Play'
    for (const name of Object.keys(modes)) el(name).setAttribute('aria-pressed',String(name === key))
    el('Mode').innerHTML = modes[key].map((s,i) => '<option value="'+i+'">'+s+'</option>').join('')
    el('Mode').value = String(mode)
    el('Mode').hidden = el('ModeName').hidden = modes[key].length === 1
    el('File').innerHTML = files[key].map(f => '<option>'+f+'</option>').join('')
    el('File').value = files[key][key === 'C' ? [0,1,3][mode] : key === 'Canvas' ? [0,2,3][mode] : 0]
    source()
    render(!compare)
  }
  function visible(open) {
    if (!open) pause()
    $('studioMain').hidden = $('studioNav').hidden = el('Tab').hidden = open
    el('Pane').hidden = !open
    if (open && !frame) select('C',0,2)
    if (open) el(key).focus()
    else el('Tab').focus()
  }
  el('Tab').onclick = () => visible(true)
  el('Exit').onclick = () => visible(false)
  for (const name of Object.keys(modes)) el(name).onclick = () => select(name)
  el('Mode').onchange = e => select(key,Number(e.target.value))
  el('File').onchange = source
  el('Compare').onclick = () => {
    if (el('Compare').hidden) return
    select('C',1-mode,mode === 1 ? 2+step*2 : (step-2)/2,true)
  }
  el('Steps').onclick = e => {
    const n = e.target.dataset.jump
    if (n === undefined) return
    seek(Number(n))
    el('Steps').querySelector?.('[aria-pressed=true]').focus()
  }
  el('Prev').onclick = () => seek(step-1)
  el('Next').onclick = () => seek(step+1)
  el('Seek').oninput = e => seek(Number(e.target.value))
  el('Reset').onclick = () => { selected = -1; seek(0); if (!frame.svg) { focus(); draw() } }
  el('Play').onclick = () => {
    if (timer) return pause()
    if (step === lastStep) seek(0)
    el('Play').textContent = 'Pause'
    timer = setInterval(() => { step++; render() }, lastStep > 40 ? 220 : 2300)
  }
  el('Focus').onclick = () => { focus(); draw() }
  el('Left').onclick = () => { yaw -= Math.PI/5; draw() }
  el('Right').onclick = () => { yaw += Math.PI/5; draw() }
  el('Art').onpointerdown = e => {
    if (frame.svg || !e.isPrimary) return
    drag = [e.clientX,e.clientY,yaw,pitch,e.target.closest('[data-receiver]')?.dataset.receiver]
    el('Art').setPointerCapture(e.pointerId)
  }
  el('Art').onpointermove = e => {
    if (!drag || !e.isPrimary) return
    yaw = drag[2] - (e.clientX-drag[0])/110
    pitch = drag[3] + (e.clientY-drag[1])/110
    draw()
  }
  el('Art').onpointerup = e => {
    if (!drag || !e.isPrimary) return
    if (drag[4] !== undefined && Math.hypot(e.clientX-drag[0],e.clientY-drag[1]) < 5) {
      const id = Number(drag[4])
      choose(selected === id ? -1 : id)
    }
    drag = null
  }
  el('Art').onlostpointercapture = () => { drag = null }
  if (globalThis.location?.hash === '#agent-walk') visible(true)
}
