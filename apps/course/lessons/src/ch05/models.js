'use strict';
/* =================================================================
 * MODEL 1 — CAGED. A major chord and one of the five open shapes in;
 * the shape moved up the neck to that chord out. Every chord tone on
 * the neck is computed, and each shape is checked to play only them.
 * ================================================================= */
(function () {
  var ROOTS = ['C', 'G', 'D', 'A', 'E', 'F', 'B♭', 'E♭'];
  var X0 = 28, FW = 20.5, Y0 = 44, SG = 17;   // shape names sit in their own row above the neck
  function fx(f) { return f === 0 ? X0 - 11 : X0 + (f - 0.5) * FW; }
  function sy(s) { return Y0 + (s - 1) * SG; }

  function compute(p) {
    var root = ROOTS[p.r], pc = pcOf(root), s = CAGED_ORDER[p.s];
    var all = CAGED_ORDER.map(function (k) { return cagedShape(k, pc); });
    var me = all[p.s];
    var tones = [0, 4, 7].map(function (x) { return mod12(pc + x); });
    var played = me.frets.filter(function (f) { return f !== null; });
    return {
      root: root, pc: pc, shape: s, me: me, all: all, tones: tones,
      order: all.slice().sort(function (a, b) { return a.shift - b.shift; }).map(function (x) { return x.shape; }),
      lo: Math.min.apply(null, played), hi: Math.max.apply(null, played),
      rootFret: me.frets[6 - CAGED[s].rootString], rootString: CAGED[s].rootString
    };
  }

  function draw(p, m) {
    var b = [], s, f;
    b.push(txt(X0, 11, m.root + ' MAJOR · EVERY CHORD TONE, FRETS 0–15', { s: 8, f: FAINT, ls: 0.6 }));
    // the window of the selected shape
    b.push(rect(X0 + (Math.max(m.lo, 1) - 1) * FW, Y0 - 9, (m.hi - Math.max(m.lo, 1) + 1) * FW, 5 * SG + 18, '#F7E9E1', 4));
    for (f = 0; f <= 15; f++) b.push(line(X0 + f * FW, sy(1), X0 + f * FW, sy(6), f === 0 ? INK : AX, f === 0 ? 3 : 0.8));
    for (s = 1; s <= 6; s++) b.push(line(X0, sy(s), X0 + 15 * FW, sy(s), AX, 0.8 + (s - 1) * 0.2));
    [3, 5, 7, 9, 12, 15].forEach(function (k) { b.push(txt(fx(k), sy(6) + 15, String(k), { a: 'middle', s: 7.5, f: FAINT })); });
    var cols = {}; cols[m.tones[0]] = CLAYD; cols[m.tones[1]] = '#3D6FA5'; cols[m.tones[2]] = OLIVE;
    var inShape = {};
    m.me.frets.forEach(function (fr, i) { if (fr !== null) inShape[(6 - i) + ':' + fr] = true; });
    for (s = 1; s <= 6; s++) for (f = 0; f <= 15; f++) {
      var pc = mod12(OPEN_MIDI[s] + f);
      if (!(pc in cols)) continue;
      var on = inShape[s + ':' + f];
      b.push('<circle cx="' + fx(f) + '" cy="' + sy(s) + '" r="' + (on ? 6.5 : 4) + '" fill="' + cols[pc] + '"' + (on ? '' : ' opacity="0.35"') + '/>');
    }
    // the five shapes' names at their positions
    m.all.forEach(function (c) {
      var x = X0 + (c.shift + 0.5) * FW;
      if (c.shift <= 14) b.push(txt(x, Y0 - 16, c.shape, { a: 'middle', s: 9, f: c.shape === m.shape ? CLAYD : FAINT }));
    });
    b.push(rect(250, 154, 8, 8, CLAYD, 2), txt(261, 161, 'R', { s: 8, f: INK }), rect(275, 154, 8, 8, '#3D6FA5', 2), txt(286, 161, '3', { s: 8, f: INK }), rect(300, 154, 8, 8, OLIVE, 2), txt(311, 161, '5', { s: 8, f: INK }));
    return svg('0 0 360 168', b.join(''));
  }

  function params() { return { r: +el('cg-r').value, s: +el('cg-s').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('cg-r-v').textContent = m.root;
    el('cg-s-v').textContent = m.shape + ' shape';
    el('cg-fig').innerHTML = draw(p, m);
    el('cg-ro-frets').textContent = m.me.frets.map(function (f) { return f === null ? 'x' : f; }).join(' ');
    el('cg-ro-pos').textContent = 'frets ' + m.lo + '–' + m.hi;
    el('cg-ro-root').textContent = 'string ' + m.rootString + ' · fret ' + m.rootFret;
    el('cg-ro-order').textContent = m.order.join(' ');
    el('cg-note').innerHTML = 'The <strong>' + m.shape + ' shape</strong> of ' + m.root + ' is the open ' + m.shape + ' chord moved up ' + m.me.shift + ' fret' + (m.me.shift === 1 ? '' : 's') +
      (m.me.shift > 0 ? ', with your first finger doing the nut’s job' : '') + '. Up the neck the shapes always come in the order <strong>' + m.order.join(' → ') + '</strong> — the word CAGED, started from whichever shape sits lowest.';
    if (st) st.refresh();
  }
  ['r', 's'].forEach(function (k) { el('cg-' + k).addEventListener('input', render); });
  el('cg-play').addEventListener('click', function () {
    var m = compute(params());
    m.me.frets.forEach(function (f, i) { if (f !== null) Sound.tone(midiToFreq(OPEN_MIDI[6 - i] + f), i * 0.08, 1.4, 'triangle', 0.1); });
  });
  st = Stepper(el('ap-cg'), [
    { t: 'Each open chord shape has a root on a known string.', lit: ['cg-ro-root'], v: function (m) { return m.shape + ' shape: root on string ' + m.rootString; } },
    { t: 'Slide the shape until that root lands on your chord’s root; every other note moves with it.', lit: ['cg-ro-frets'], v: function (m) { return 'moved up ' + m.me.shift + ': ' + m.me.frets.map(function (f) { return f === null ? 'x' : f; }).join(' '); } },
    { t: 'The shape covers a small window of the neck.', lit: ['cg-ro-pos'], v: function (m) { return 'frets ' + m.lo + '–' + m.hi; } },
    { t: 'The five windows tile the neck in CAGED order.', lit: ['cg-ro-order'], v: function (m) { return m.order.join(' → '); } }
  ], function () { return compute(params()); });
  render();
})();

/* =================================================================
 * MODEL 2 — the scale around a shape. A key and a CAGED shape in; the
 * major-scale notes inside that shape's window out, chord tones marked.
 * ================================================================= */
(function () {
  var KEYS = ['C', 'G', 'D', 'A', 'E', 'F'];
  var X0 = 40, FW = 44, Y0 = 26, SG = 17;

  function compute(p) {
    var key = KEYS[p.k], pc = pcOf(key), c = cagedShape(CAGED_ORDER[p.s], pc);
    var played = c.frets.filter(function (f) { return f !== null; });
    var lo = Math.max(0, Math.min.apply(null, played) - 1), hi = Math.min(15, Math.max.apply(null, played) + 1);
    var scale = majorScale(key), pcs = scale.map(function (n) { return n.pc; });
    var notes = [], chordTones = 0;
    for (var s = 1; s <= 6; s++) for (var f = lo; f <= hi; f++) {
      var x = mod12(OPEN_MIDI[s] + f), d = pcs.indexOf(x);
      if (d < 0) continue;
      var ct = d === 0 || d === 2 || d === 4;
      if (ct) chordTones++;
      notes.push({ s: s, f: f, d: d + 1, ct: ct, name: scale[d].name });
    }
    return { key: key, shape: CAGED_ORDER[p.s], c: c, lo: lo, hi: hi, notes: notes, chordTones: chordTones };
  }

  function draw(p, m) {
    var b = [], n = m.hi - m.lo + 1, fw = Math.min(FW, 300 / n);
    function fx(f) { return X0 + (f - m.lo + 0.5) * fw; }
    b.push(txt(X0, 12, m.key + ' MAJOR AROUND THE ' + m.shape + ' SHAPE · FRETS ' + m.lo + '–' + m.hi, { s: 8, f: FAINT, ls: 0.6 }));
    // columns are frets lo..hi; with an open-string column the nut sits after it
    for (var f = 0; f <= n; f++) { var nut = m.lo === 0 && f === 1; b.push(line(X0 + f * fw, Y0, X0 + f * fw, Y0 + 5 * SG, nut ? INK : AX, nut ? 3 : 1)); }
    for (var s = 1; s <= 6; s++) {
      b.push(line(X0, Y0 + (s - 1) * SG, X0 + n * fw, Y0 + (s - 1) * SG, AX, 0.8 + (s - 1) * 0.2));
      b.push(txt(X0 - 10, Y0 + (s - 1) * SG + 3, OPEN_NAME[s], { a: 'end', s: 8, f: FAINT }));
    }
    for (f = m.lo; f <= m.hi; f++) b.push(txt(fx(f), Y0 + 5 * SG + 15, String(f), { a: 'middle', s: 7.5, f: FAINT }));
    m.notes.forEach(function (q) {
      var x = fx(q.f), y = Y0 + (q.s - 1) * SG;
      b.push('<circle cx="' + x + '" cy="' + y + '" r="7" fill="' + (q.d === 1 ? CLAYD : q.ct ? OAT : '#FFFFFF') + '" stroke="' + (q.ct ? 'none' : INK) + '"/>');
      b.push(txt(x, y + 3, String(q.d), { a: 'middle', s: 7.5, f: q.d === 1 ? '#fff' : INK }));
    });
    return svg('0 0 360 140', b.join(''));
  }

  function params() { return { k: +el('sb-k').value, s: +el('sb-s').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('sb-k-v').textContent = m.key + ' major';
    el('sb-s-v').textContent = m.shape + ' shape';
    el('sb-fig').innerHTML = draw(p, m);
    el('sb-ro-win').textContent = 'frets ' + m.lo + '–' + m.hi;
    el('sb-ro-n').textContent = String(m.notes.length);
    el('sb-ro-ct').textContent = String(m.chordTones);
    el('sb-note').innerHTML = 'Inside the ' + m.shape + '-shape window of ' + m.key + ' sit ' + m.notes.length + ' scale notes, ' + m.chordTones +
      ' of them chord tones (1, 3, 5, filled). The open circles are the passing notes between them. Learn the scale <strong>as the chord plus its neighbours</strong> and every position has a built-in map of where to land.';
    if (st) st.refresh();
  }
  ['k', 's'].forEach(function (k) { el('sb-' + k).addEventListener('input', render); });
  st = Stepper(el('ap-sb'), [
    { t: 'Start from the chord shape: its window of frets.', lit: ['sb-ro-win'], v: function (m) { return 'frets ' + m.lo + '–' + m.hi; } },
    { t: 'Fill in every note of the key inside that window.', lit: ['sb-ro-n'], v: function (m) { return m.notes.length + ' notes'; } },
    { t: 'The chord tones are the strong landing points.', lit: ['sb-ro-ct'], v: function (m) { return m.chordTones + ' chord tones'; } },
    { t: 'Do this for all five shapes and the scale covers the whole neck, joined end to end.', lit: [], v: function () { return 'five positions'; } }
  ], function () { return compute(params()); });
  render();
})();
