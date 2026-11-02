'use strict';
/* =================================================================
 * MODEL 1 — inversions on a string set. A triad, a set of three
 * adjacent strings and an inversion in; the close voicing out, found
 * by search: the lowest bass fret where each next chord tone, taken
 * as the next one above, lands on the next string between frets 0–15.
 * ================================================================= */
(function () {
  var ROOTS_MAJ = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
  var ROOTS_MIN = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'E♭', 'B♭', 'F'];
  var INV = ['root position', '1st inversion', '2nd inversion'];
  var ROLE = ['root', '3rd', '5th'];

  function voicing(order, strings) {
    for (var f0 = 0; f0 <= 15; f0++) {
      var m0 = OPEN_MIDI[strings[0]] + f0;
      if (mod12(m0) !== order[0]) continue;
      var mids = [m0], frets = [f0], ok = true;
      for (var i = 1; i < 3; i++) {
        var m = mids[i - 1] + 1;
        while (mod12(m) !== order[i]) m++;
        var f = m - OPEN_MIDI[strings[i]];
        if (f < 0 || f > 15) { ok = false; break; }
        mids.push(m); frets.push(f);
      }
      if (ok) return { frets: frets, mids: mids };
    }
    return null;
  }

  function compute(p) {
    var q = p.minor ? 'min' : 'maj', root = (p.minor ? ROOTS_MIN : ROOTS_MAJ)[p.r];
    var notes = triad(root, q);                                 // [R, 3, 5] spelled
    var idx = [[0, 1, 2], [1, 2, 0], [2, 0, 1]][p.inv];         // bottom → top
    var strings = [p.set + 2, p.set + 1, p.set];                // e.g. set 1 = strings 3, 2, 1
    var v = voicing(idx.map(function (i) { return pcOf(notes[i]); }), strings);
    return {
      q: q, root: root, name: root + (q === 'min' ? 'm' : ''), notes: notes, idx: idx, strings: strings, v: v,
      stacked: idx.map(function (i) { return notes[i]; }), bass: notes[idx[0]], bassRole: ROLE[idx[0]],
      span: v ? Math.max.apply(null, v.frets) - Math.min.apply(null, v.frets) : 0
    };
  }

  function draw(p, m) {
    var b = [], X0 = 40, FW = 36, Y0 = 26, SG = 18;
    var lo = m.v ? Math.max(0, Math.min.apply(null, m.v.frets) - 1) : 0;
    b.push(txt(X0, 12, m.name + ' · ' + INV[p.inv].toUpperCase() + ' · STRINGS ' + m.strings.join('-'), { s: 8, f: FAINT, ls: 0.6 }));
    for (var s = 1; s <= 6; s++) {
      var on = m.strings.indexOf(s) >= 0;
      b.push(line(X0, Y0 + (s - 1) * SG, X0 + 6 * FW, Y0 + (s - 1) * SG, on ? INK : AX, on ? 1.4 : 0.8));
      b.push(txt(X0 - 10, Y0 + (s - 1) * SG + 3, OPEN_NAME[s], { a: 'end', s: 8.5, f: on ? INK : FAINT }));
    }
    for (var f = 0; f <= 6; f++) b.push(line(X0 + f * FW, Y0, X0 + f * FW, Y0 + 5 * SG, lo === 0 && f === 0 ? INK : AX, lo === 0 && f === 0 ? 3 : 1));
    for (f = 1; f <= 6; f++) b.push(txt(X0 + (f - 0.5) * FW, Y0 + 5 * SG + 16, String(lo + f), { a: 'middle', s: 8, f: FAINT }));
    if (m.v) {
      var cols = { 0: CLAYD, 1: '#3D6FA5', 2: OLIVE };
      m.strings.forEach(function (st, i) {
        var fr = m.v.frets[i], x = fr === 0 ? X0 - 14 : X0 + (fr - lo - 0.5) * FW, y = Y0 + (st - 1) * SG;
        b.push('<circle cx="' + x + '" cy="' + y + '" r="8.5" fill="' + cols[m.idx[i]] + '"/>');
        b.push(txt(x, y + 3, ['R', '3', '5'][m.idx[i]], { a: 'middle', s: 8, f: '#fff' }));
      });
    }
    b.push(rect(282, 30, 9, 9, CLAYD, 2), txt(295, 38, 'root', { s: 8, f: INK }));
    b.push(rect(282, 46, 9, 9, '#3D6FA5', 2), txt(295, 54, '3rd', { s: 8, f: INK }));
    b.push(rect(282, 62, 9, 9, OLIVE, 2), txt(295, 70, '5th', { s: 8, f: INK }));
    return svg('0 0 360 140', b.join(''));
  }

  function params() { return { r: +el('in-r').value, minor: el('in-min').checked, set: +el('in-set').value, inv: +el('in-inv').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('in-r-v').textContent = m.name;
    el('in-set-v').textContent = m.strings.join('-');
    el('in-inv-v').textContent = INV[p.inv];
    el('in-fig').innerHTML = draw(p, m);
    el('in-ro-stack').textContent = m.stacked.join(' ');
    el('in-ro-bass').textContent = m.bass + ' (' + m.bassRole + ')';
    el('in-ro-frets').textContent = m.v ? m.v.frets.join(' · ') : 'none';
    el('in-ro-span').textContent = m.span + ' fret' + (m.span === 1 ? '' : 's');
    el('in-note').innerHTML = !m.v ? 'No close voicing fits between frets 0 and 15 here.' :
      '<strong>' + m.name + ' in ' + INV[p.inv] + '</strong>: the lowest note is the ' + m.bassRole + ' (' + m.bass + '). Same three notes as root position, re-stacked. ' +
      (p.inv === 0 ? 'Cycle through the inversions and the shape climbs the neck — three shapes cover any triad in a 12-fret stretch.' :
       'Chord charts write this as <strong>' + m.name + '/' + m.bass + '</strong>: the chord, then the bass note.');
    if (st) st.refresh();
  }
  ['r', 'set', 'inv'].forEach(function (k) { el('in-' + k).addEventListener('input', render); });
  el('in-min').addEventListener('change', render);
  el('in-play').addEventListener('click', function () {
    var m = compute(params()); if (!m.v) return;
    m.v.mids.forEach(function (x, i) { Sound.tone(midiToFreq(x), i * 0.4, 0.6); });
    Sound.chord(m.v.mids, 1.4, 1.6);
  });
  st = Stepper(el('ap-in'), [
    { t: 'An inversion is decided by which chord tone is lowest.', lit: ['in-ro-bass'], v: function (m) { return m.bass + ' is the ' + m.bassRole; } },
    { t: 'Stack the other two above it, each the next chord tone up.', lit: ['in-ro-stack'], v: function (m) { return m.stacked.join(' → '); } },
    { t: 'Put one note on each string of the set.', lit: ['in-ro-frets'], v: function (m) { return m.v ? 'frets ' + m.v.frets.join(', ') : 'no fit'; } },
    { t: 'Close voicings stay within a small stretch of the neck.', lit: ['in-ro-span'], v: function (m) { return m.span + '-fret span'; } }
  ], function () { return compute(params()); });
  render();
})();

/* =================================================================
 * MODEL 2 — the chords of a key. Every other note of the scale,
 * stacked from each degree; the quality read off the sizes of the
 * two thirds. Nothing about I-ii-iii-IV-V-vi-vii° is typed in.
 * ================================================================= */
(function () {
  var KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
  var QNAME = { maj: 'major', min: 'minor', dim: 'diminished', aug: 'augmented' };

  function compute(p) {
    var key = KEYS[p.k], chords = diatonicTriads(key), c = chords[p.d - 1];
    var t1 = mod12(pcOf(c.notes[1]) - pcOf(c.notes[0])), t2 = mod12(pcOf(c.notes[2]) - pcOf(c.notes[1]));
    return { key: key, chords: chords, c: c, t1: t1, t2: t2, sig: keySignature(key) };
  }

  function draw(p, m) {
    var b = [], w = 46;
    b.push(txt(12, 14, 'THE CHORDS OF ' + m.key + ' MAJOR', { s: 8, f: FAINT, ls: 0.8 }));
    m.chords.forEach(function (c, i) {
      var x = 12 + i * (w + 2), on = i === p.d - 1;
      var fill = on ? CLAYD : c.quality === 'maj' ? OAT : c.quality === 'min' ? '#EDE6DA' : '#F6F2EA';
      b.push(rect(x, 24, w, 50, fill, 6));
      if (!on && c.quality === 'dim') b.push('<rect x="' + (x + 0.75) + '" y="24.75" width="' + (w - 1.5) + '" height="48.5" rx="6" fill="none" stroke="' + INK + '" stroke-dasharray="2 2"/>');
      b.push(txt(x + w / 2, 44, c.roman, { a: 'middle', s: 11, f: on ? '#fff' : INK }));
      b.push(txt(x + w / 2, 62, c.name, { a: 'middle', s: 9, f: on ? '#fff' : INK }));
    });
    b.push(txt(12, 92, 'major = UPPER-CASE · minor = lower-case · diminished = lower-case + °', { s: 7.5, f: FAINT }));
    // the stack for the selected chord, read off the scale
    var sc = majorScale(m.key);
    b.push(txt(12, 114, 'EVERY OTHER SCALE NOTE FROM DEGREE ' + p.d, { s: 8, f: FAINT, ls: 0.8 }));
    for (var i = 0; i < 7; i++) {
      var deg = (p.d - 1 + i) % 7, pick = i === 0 || i === 2 || i === 4, x = 12 + i * 48;
      b.push(rect(x, 122, 42, 24, pick ? CLAY : G100, 5));
      b.push(txt(x + 21, 138, sc[deg].name, { a: 'middle', s: 10, f: pick ? '#fff' : FAINT }));
    }
    return svg('0 0 360 156', b.join(''));
  }

  function params() { return { k: +el('dc-k').value, d: +el('dc-d').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('dc-k-v').textContent = m.key + ' major';
    el('dc-d-v').textContent = String(p.d);
    el('dc-fig').innerHTML = draw(p, m);
    el('dc-ro-roman').textContent = m.c.roman;
    el('dc-ro-name').textContent = m.c.name;
    el('dc-ro-notes').textContent = m.c.notes.join(' ');
    el('dc-ro-thirds').textContent = (m.t1 === 4 ? 'M3' : 'm3') + ' + ' + (m.t2 === 4 ? 'M3' : 'm3');
    el('dc-note').innerHTML = '<strong>' + m.c.roman + ' in ' + m.key + ' is ' + m.c.name + '</strong>, a ' + QNAME[m.c.quality] + ' triad. ' +
      'Change the key: the chord names change, the pattern of qualities — major, minor, minor, major, major, minor, diminished — never does. ' +
      (m.sig.list.length ? m.key + ' major has ' + m.sig.list.length + ' ' + (m.sig.sharps ? 'sharp' : 'flat') + (m.sig.list.length > 1 ? 's' : '') + ': ' + m.sig.list.join(' ') + '.' : 'C major has no sharps or flats.');
    if (st) st.refresh();
  }
  ['k', 'd'].forEach(function (k) { el('dc-' + k).addEventListener('input', render); });
  el('dc-play').addEventListener('click', function () {
    var m = compute(params()), base = 48 + pcOf(m.c.root);
    var semis = [0, mod12(pcOf(m.c.notes[1]) - pcOf(m.c.root)), mod12(pcOf(m.c.notes[2]) - pcOf(m.c.root))];
    Sound.chord(semis.map(function (s) { return base + s; }), 0, 1.6);
  });
  st = Stepper(el('ap-dc'), [
    { t: 'Start on a degree of the scale.', lit: ['dc-ro-name'], v: function (m) { return 'degree ' + m.c.degree + ': ' + m.c.root; } },
    { t: 'Take every other scale note above it — no sharps or flats from outside the key.', lit: ['dc-ro-notes'], v: function (m) { return m.c.notes.join(' '); } },
    { t: 'Measure the two thirds; their sizes decide the quality.', lit: ['dc-ro-thirds'], v: function (m) { return m.t1 + ' + ' + m.t2 + ' semitones'; } },
    { t: 'Write it as a Roman numeral: the degree, with case and ° showing the quality.', lit: ['dc-ro-roman'], v: function (m) { return m.c.roman; } }
  ], function () { return compute(params()); });
  render();
})();
