'use strict';
/* =================================================================
 * MODEL 1 — interval shapes. A note and an interval in; where the
 * upper note sits on the next string (or two strings over for the
 * octave) out, computed from the tuning — so the B-string shift
 * appears by itself rather than being stated as a rule.
 * ================================================================= */
(function () {
  var KINDS = ['m3', 'M3', 'P4', 'P5', 'P8'];
  var X0 = 34, FW = 21, Y0 = 26, SG = 18;
  function fx(f) { return f === 0 ? X0 - 12 : X0 + (f - 0.5) * FW; }
  function sy(s) { return Y0 + (s - 1) * SG; }

  function compute(p) {
    var iv = INTERVALS[KINDS[p.k]], low = noteAt(p.string, p.fret);
    var lowName = low.sharp;                          // name the lower note from the sharps list
    var upMidi = low.midi + iv.semi;
    var target = KINDS[p.k] === 'P8' ? p.string - 2 : p.string - 1;
    var tf = target >= 1 ? upMidi - OPEN_MIDI[target] : NaN;
    var crosses = (p.string >= 3 && target <= 2);      // the shape spans the G→B pair
    var d = tf - p.fret;
    return {
      iv: iv, kind: KINDS[p.k], low: low, lowName: lowName,
      upName: spellAbove(lowName, iv.semi, iv.letters),
      target: target, tf: tf, ok: target >= 1 && tf >= 0 && tf <= 15, d: d, crosses: crosses,
      shape: (KINDS[p.k] === 'P8' ? 'two strings over, ' : 'next string, ') +
        (d === 0 ? 'same fret' : d > 0 ? d + ' fret' + (d > 1 ? 's' : '') + ' up' : (-d) + ' fret' + (d < -1 ? 's' : '') + ' back')
    };
  }

  function draw(p, m) {
    var b = [], s, f;
    b.push(txt(X0, 12, 'FRETS 0–14 · STRING 1 ON TOP', { s: 8, f: FAINT, ls: 0.8 }));
    for (f = 0; f <= 14; f++) b.push(line(X0 + f * FW, sy(1), X0 + f * FW, sy(6), f === 0 ? INK : AX, f === 0 ? 3 : 1));
    for (s = 1; s <= 6; s++) {
      b.push(line(X0, sy(s), X0 + 14 * FW, sy(s), (s === 2 || s === 3) ? CLAY : AX, s === 2 || s === 3 ? 1.6 : 1 + (s - 1) * 0.25));
      b.push(txt(10, sy(s) + 3, OPEN_NAME[s], { a: 'middle', s: 8.5, f: FAINT }));
    }
    for (f = 3; f <= 12; f += 2) if (f !== 11) b.push(txt(fx(f), sy(6) + 16, String(f), { a: 'middle', s: 7.5, f: FAINT }));
    b.push(txt(X0 + 14 * FW, sy(6) + 16, 'G–B pair in clay', { a: 'end', s: 7.5, f: CLAY }));
    b.push('<circle cx="' + fx(p.fret) + '" cy="' + sy(p.string) + '" r="8" fill="' + INK + '"/>');
    b.push(txt(fx(p.fret), sy(p.string) + 3, m.lowName, { a: 'middle', s: 7.5, f: '#fff' }));
    if (m.ok) {
      b.push(line(fx(p.fret), sy(p.string), fx(m.tf), sy(m.target), CLAYD, 1.5, '3 2'));
      b.push('<circle cx="' + fx(m.tf) + '" cy="' + sy(m.target) + '" r="8" fill="' + CLAYD + '"/>');
      b.push(txt(fx(m.tf), sy(m.target) + 3, m.upName, { a: 'middle', s: 7.5, f: '#fff' }));
    }
    return svg('0 0 360 140', b.join(''));
  }

  function params() { return { string: +el('iv-s').value, fret: +el('iv-f').value, k: +el('iv-k').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('iv-s-v').textContent = p.string + ' (' + OPEN_NAME[p.string] + ')';
    el('iv-f-v').textContent = String(p.fret);
    el('iv-k-v').textContent = m.iv.name;
    el('iv-fig').innerHTML = draw(p, m);
    el('iv-ro-low').textContent = m.lowName;
    el('iv-ro-up').textContent = m.upName;
    el('iv-ro-shape').textContent = m.ok ? m.shape : 'off the neck';
    el('iv-ro-pos').textContent = m.ok ? 'string ' + m.target + ' · fret ' + m.tf : '—';
    var note;
    if (!m.ok) note = 'This shape runs off the neck from here. Move the starting fret.';
    else if (m.crosses) note = '<strong>This shape crosses the G–B pair</strong>, so it is one fret further up than the same interval on the other strings. The B string is tuned a major 3rd above G, not a 4th like every other pair.';
    else note = 'A <strong>' + m.iv.name + '</strong> (' + m.iv.semi + ' semitones) is ' + m.shape + '. Move the starting note anywhere off the G–B pair and the shape does not change — that is what makes intervals movable.';
    el('iv-note').innerHTML = note;
    if (st) st.refresh();
  }
  ['s', 'f', 'k'].forEach(function (k) { el('iv-' + k).addEventListener('input', render); });
  el('iv-play').addEventListener('click', function () { var m = compute(params()); Sound.tone(midiToFreq(m.low.midi), 0, 0.8); Sound.tone(midiToFreq(m.low.midi + m.iv.semi), 0.7, 1.1); });
  st = Stepper(el('ap-iv'), [
    { t: 'Start on a note and pick an interval. Its size is a fixed number of semitones.', lit: ['iv-ro-low'], v: function (m) { return m.iv.name + ' = ' + m.iv.semi + ' semitones'; } },
    { t: 'Spell the upper note by counting letters, then fix the accidental.', lit: ['iv-ro-up'], v: function (m) { return m.lowName + ' → ' + m.upName; } },
    { t: 'Neighbouring strings are a perfect 4th (5 semitones) apart, so the shape is that 5 subtracted from the interval.', lit: ['iv-ro-shape'], v: function (m) { return m.shape; } },
    { t: 'Across the G–B pair the strings are only 4 semitones apart, so every shape moves one fret up.', lit: ['iv-ro-pos'], v: function (m) { return m.crosses ? 'crosses G–B: +1 fret' : 'no G–B crossing'; } }
  ], function () { return compute(params()); });
  render();
})();

/* =================================================================
 * MODEL 2 — the triad builder. A root and a quality in; the three
 * notes spelled in thirds, the two thirds' sizes, and the shape on
 * strings 3-2-1 out.
 * ================================================================= */
(function () {
  var ROOTS_MAJ = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
  var ROOTS_MIN = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'E♭', 'B♭', 'F'];

  function compute(p) {
    var q = p.minor ? 'min' : 'maj', root = (p.minor ? ROOTS_MIN : ROOTS_MAJ)[p.r];
    var notes = triad(root, q);
    var t1 = mod12(pcOf(notes[1]) - pcOf(notes[0])), t2 = mod12(pcOf(notes[2]) - pcOf(notes[1]));
    // root on the G string, frets 2–13, so the 5th on the high E string is never below the nut
    var r = mod12(pcOf(root) - 7); if (r < 2) r += 12;
    var frets = [r, r + (q === 'maj' ? 4 : 3) - 4, r - 2];  // G, B, E strings
    return { q: q, root: root, notes: notes, t1: t1, t2: t2, frets: frets,
             name: root + (q === 'min' ? 'm' : '') };
  }

  function draw(p, m) {
    var b = [], X0 = 50, FW = 30, lo = Math.max(0, m.frets[2] - 1), hi = lo + 5;
    b.push(txt(20, 14, m.name + ' · ROOT POSITION ON STRINGS 3-2-1', { s: 8, f: FAINT, ls: 0.8 }));
    var ys = { 1: 32, 2: 54, 3: 76 };
    for (var f = 0; f <= 5; f++) b.push(line(X0 + f * FW, 32, X0 + f * FW, 76, lo === 0 && f === 0 ? INK : AX, lo === 0 && f === 0 ? 3 : 1));
    [1, 2, 3].forEach(function (s) {
      b.push(line(X0, ys[s], X0 + 5 * FW, ys[s], AX));
      b.push(txt(X0 - 10, ys[s] + 3, OPEN_NAME[s], { a: 'end', s: 8.5, f: FAINT }));
    });
    b.push(txt(X0 + 0.5 * FW, 92, 'fret ' + (lo + 1), { a: 'middle', s: 7.5, f: FAINT }));
    var cols = [CLAYD, '#3D6FA5', OLIVE], labels = ['R', '3', '5'];
    [[3, m.frets[0]], [2, m.frets[1]], [1, m.frets[2]]].forEach(function (sf, i) {
      var x = X0 + (sf[1] - lo - 0.5) * FW;
      b.push('<circle cx="' + x + '" cy="' + ys[sf[0]] + '" r="8.5" fill="' + cols[i] + '"/>');
      b.push(txt(x, ys[sf[0]] + 3, labels[i], { a: 'middle', s: 8, f: '#fff' }));
    });
    // the stack of thirds
    var bx = 230;
    b.push(txt(bx, 14, 'STACKED THIRDS', { s: 8, f: FAINT, ls: 0.8 }));
    [[m.notes[2], OLIVE, 26], [m.notes[1], '#3D6FA5', 56], [m.notes[0], CLAYD, 86]].forEach(function (n) {
      b.push(rect(bx, n[2], 46, 22, n[1], 5), txt(bx + 23, n[2] + 15, n[0], { a: 'middle', s: 10, f: '#fff' }));
    });
    b.push(txt(bx + 54, 54, (m.t2 === 4 ? 'major 3rd' : 'minor 3rd') + ' (' + m.t2 + ')', { s: 8, f: INK }));
    b.push(txt(bx + 54, 84, (m.t1 === 4 ? 'major 3rd' : 'minor 3rd') + ' (' + m.t1 + ')', { s: 8, f: INK }));
    return svg('0 0 360 112', b.join(''));
  }

  function params() { return { r: +el('tr-r').value, minor: el('tr-min').checked }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('tr-r-v').textContent = m.root;
    el('tr-fig').innerHTML = draw(p, m);
    el('tr-ro-notes').textContent = m.notes.join(' ');
    el('tr-ro-stack').textContent = (m.t1 === 4 ? 'M3' : 'm3') + ' + ' + (m.t2 === 4 ? 'M3' : 'm3');
    el('tr-ro-frets').textContent = m.frets.join(' · ');
    el('tr-note').innerHTML = m.q === 'maj'
      ? '<strong>' + m.name + ' major</strong>: a major 3rd on the bottom, a minor 3rd on top. Switch to minor and only the middle note moves — down one fret, one semitone. That single note is the whole difference you will learn to hear.'
      : '<strong>' + m.name + '</strong>: a minor 3rd on the bottom, a major 3rd on top — the same two thirds as major, swapped. The 5th does not move; the 3rd is one semitone lower.';
    if (st) st.refresh();
  }
  el('tr-r').addEventListener('input', render);
  el('tr-min').addEventListener('change', render);
  el('tr-play').addEventListener('click', function () {
    var m = compute(params()), base = OPEN_MIDI[3] + m.frets[0];
    var semis = m.q === 'maj' ? [0, 4, 7] : [0, 3, 7];
    semis.forEach(function (s, i) { Sound.tone(midiToFreq(base + s), i * 0.4, 0.6); });
    Sound.chord(semis.map(function (s) { return base + s; }), 1.4, 1.6);
  });
  st = Stepper(el('ap-tr'), [
    { t: 'Start on the root.', lit: ['tr-ro-notes'], v: function (m) { return m.root; } },
    { t: 'Skip a letter for the 3rd and the 5th: every other note of the alphabet.', lit: ['tr-ro-notes'], v: function (m) { return m.notes.join(' '); } },
    { t: 'Measure the two thirds. Major is big-then-small; minor is small-then-big.', lit: ['tr-ro-stack'], v: function (m) { return m.t1 + ' + ' + m.t2 + ' semitones'; } },
    { t: 'On strings 3-2-1 the root sits on the G string; the 3rd and 5th are on the B and E strings.', lit: ['tr-ro-frets'], v: function (m) { return 'frets ' + m.frets.join(', ') + ' (G, B, E strings)'; } }
  ], function () { return compute(params()); });
  render();
})();
