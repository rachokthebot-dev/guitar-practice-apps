'use strict';
/* =================================================================
 * MODEL 1 — a triad plus a 7th. Root and type in; the four notes
 * spelled in thirds, the three thirds' sizes, and where the 7th sits
 * below the octave.
 * ================================================================= */
var CH6_ROOTS = ['C', 'G', 'D', 'A', 'E', 'F', 'B♭', 'E♭'];
var CH6_TYPES = ['maj7', 'dom7', 'm7', 'm7b5'];
var CH6_NAME = { maj7: 'major 7th chord', dom7: 'dominant 7th chord', m7: 'minor 7th chord', m7b5: 'half-diminished (m7♭5)' };

(function () {
  function compute(p) {
    var root = CH6_ROOTS[p.r], type = CH6_TYPES[p.t], notes = seventh(root, type), th = SEVENTH[type].thirds;
    var top = th[0] + th[1] + th[2];
    return { root: root, type: type, notes: notes, th: th, top: top, below: 12 - top, name: root + SEVENTH[type].sym };
  }
  function draw(p, m) {
    var b = [], cols = [CLAYD, '#3D6FA5', OLIVE, '#B07A1E'], labels = ['R', '3', '5', '7'];
    b.push(txt(20, 14, m.name + ' · BUILT IN THIRDS', { s: 8, f: FAINT, ls: 0.8 }));
    var semis = [0, m.th[0], m.th[0] + m.th[1], m.top];
    var y = scale(0, 12, 140, 26);
    b.push(line(70, y(12), 300, y(12), AX, 1, '3 3'), txt(304, y(12) + 3, 'octave', { s: 8, f: FAINT }));
    for (var s = 0; s <= 12; s++) b.push(line(64, y(s), 70, y(s), AX));
    semis.forEach(function (v, i) {
      b.push(rect(80 + i * 52, y(v) - 9, 44, 18, cols[i], 5));
      b.push(txt(102 + i * 52, y(v) + 4, m.notes[i], { a: 'middle', s: 10, f: '#fff' }));
      b.push(txt(102 + i * 52, 154, labels[i] + ' · ' + v, { a: 'middle', s: 8, f: INK }));
    });
    b.push(txt(20, y(m.top) + 4, m.below + ' below', { s: 8, f: CLAYD }));
    return svg('0 0 360 162', b.join(''));
  }
  function params() { return { r: +el('sv-r').value, t: +el('sv-t').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('sv-r-v').textContent = m.root;
    el('sv-t-v').textContent = SEVENTH[m.type].sym;
    el('sv-fig').innerHTML = draw(p, m);
    el('sv-ro-notes').textContent = m.notes.join(' ');
    el('sv-ro-thirds').textContent = m.th.map(function (x) { return x === 4 ? 'M3' : 'm3'; }).join(' + ');
    el('sv-ro-7').textContent = (m.top === 11 ? 'major 7th' : 'minor 7th') + ' (' + m.top + ')';
    el('sv-ro-below').textContent = m.below + ' semitone' + (m.below === 1 ? '' : 's');
    el('sv-note').innerHTML = '<strong>' + m.name + '</strong>, a ' + CH6_NAME[m.type] + ': ' + m.notes.join(' ') + '. ' +
      (m.top === 11 ? 'Its 7th sits a half step under the octave — that rub is the soft, “dreamy” colour of maj7.' :
       'Its 7th sits a whole step under the octave. ' + (m.type === 'dom7' ? 'With a major triad underneath, that is the dominant 7th: the chord that wants to resolve.' : m.type === 'm7' ? 'On a minor triad it sounds mellow and settled.' : 'On a diminished triad it is the vii chord of a major key.'));
    if (st) st.refresh();
  }
  ['r', 't'].forEach(function (k) { el('sv-' + k).addEventListener('input', render); });
  el('sv-play').addEventListener('click', function () {
    var m = compute(params()), base = 48 + pcOf(m.root), semis = [0, m.th[0], m.th[0] + m.th[1], m.top];
    semis.forEach(function (s, i) { Sound.tone(midiToFreq(base + s), i * 0.4, 0.6); });
    Sound.chord(semis.map(function (s) { return base + s; }), 1.8, 1.8);
  });
  st = Stepper(el('ap-sv'), [
    { t: 'Start with the triad: root, 3rd, 5th.', lit: ['sv-ro-notes'], v: function (m) { return m.notes.slice(0, 3).join(' '); } },
    { t: 'Stack one more third on top: that is the 7th.', lit: ['sv-ro-thirds'], v: function (m) { return m.th.join(' + ') + ' semitones'; } },
    { t: 'Measure the 7th from the root.', lit: ['sv-ro-7'], v: function (m) { return m.top + ' semitones'; } },
    { t: 'Or, easier to find on the guitar: how far below the octave it sits.', lit: ['sv-ro-below'], v: function (m) { return m.below + ' below the root’s octave'; } }
  ], function () { return compute(params()); });
  render();
})();

/* =================================================================
 * MODEL 2 — two movable grips. A seventh chord and a grip in; the
 * frets out, found by voicing search on the grip's strings.
 * ================================================================= */
(function () {
  var GRIPS = [
    { name: 'root on string 6 (drop-3)', strings: [6, 4, 3, 2], order: [0, 3, 1, 2] },   // R 7 3 5
    { name: 'root on string 5 (drop-2)', strings: [5, 4, 3, 2], order: [0, 2, 3, 1] }    // R 5 7 3
  ];
  var ROLE = ['R', '3', '5', '7'];

  function compute(p) {
    var root = CH6_ROOTS[p.r], type = CH6_TYPES[p.t], notes = seventh(root, type), g = GRIPS[p.g];
    var pcs = g.order.map(function (i) { return pcOf(notes[i]); });
    var v = voicing(pcs, g.strings);
    var six = [null, null, null, null, null, null];        // strings 6 → 1
    if (v) g.strings.forEach(function (s, i) { six[6 - s] = v.frets[i]; });
    return { root: root, type: type, notes: notes, g: g, v: v, six: six, name: root + SEVENTH[type].sym,
             stack: g.order.map(function (i) { return ROLE[i]; }).join(' – ') };
  }
  function draw(p, m) {
    var b = [], X0 = 40, FW = 38, Y0 = 26, SG = 18;
    if (!m.v) return svg('0 0 360 140', txt(20, 60, 'No fit between frets 0 and 15.', { s: 10, f: INK }));
    var lo = Math.max(0, Math.min.apply(null, m.v.frets) - 1);
    b.push(txt(X0, 12, m.name + ' · ' + m.g.name.toUpperCase(), { s: 8, f: FAINT, ls: 0.6 }));
    for (var s = 1; s <= 6; s++) {
      var used = m.g.strings.indexOf(s) >= 0;
      b.push(line(X0, Y0 + (s - 1) * SG, X0 + 5 * FW, Y0 + (s - 1) * SG, used ? INK : AX, used ? 1.3 : 0.8));
      b.push(txt(X0 - 10, Y0 + (s - 1) * SG + 3, used ? OPEN_NAME[s] : '×', { a: 'end', s: 8.5, f: used ? INK : FAINT }));
    }
    for (var f = 0; f <= 5; f++) b.push(line(X0 + f * FW, Y0, X0 + f * FW, Y0 + 5 * SG, lo === 0 && f === 0 ? INK : AX, lo === 0 && f === 0 ? 3 : 1));
    for (f = 1; f <= 5; f++) b.push(txt(X0 + (f - 0.5) * FW, Y0 + 5 * SG + 15, String(lo + f), { a: 'middle', s: 8, f: FAINT }));
    var cols = [CLAYD, '#3D6FA5', OLIVE, '#B07A1E'];
    m.g.strings.forEach(function (st, i) {
      var fr = m.v.frets[i], x = fr === 0 ? X0 - 14 : X0 + (fr - lo - 0.5) * FW, y = Y0 + (st - 1) * SG, role = m.g.order[i];
      b.push('<circle cx="' + x + '" cy="' + y + '" r="8.5" fill="' + cols[role] + '"/>');
      b.push(txt(x, y + 3, ROLE[role], { a: 'middle', s: 8, f: '#fff' }));
    });
    return svg('0 0 360 140', b.join(''));
  }
  function params() { return { r: +el('dv-r').value, t: +el('dv-t').value, g: +el('dv-g').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('dv-r-v').textContent = m.root;
    el('dv-t-v').textContent = SEVENTH[m.type].sym;
    el('dv-g-v').textContent = m.g.name;
    el('dv-fig').innerHTML = draw(p, m);
    el('dv-ro-frets').textContent = m.six.map(function (f) { return f === null ? 'x' : f; }).join(' ');
    el('dv-ro-stack').textContent = m.stack;
    el('dv-note').innerHTML = '<strong>' + m.name + '</strong>, ' + m.g.name + ': bottom to top ' + m.stack + '. ' +
      'Change the chord type and only one or two fingers move — the root stays put. That is why two grips, one per bass string, cover every seventh chord.';
    if (st) st.refresh();
  }
  ['r', 't', 'g'].forEach(function (k) { el('dv-' + k).addEventListener('input', render); });
  el('dv-play').addEventListener('click', function () { var m = compute(params()); if (m.v) Sound.chord(m.v.mids, 0, 1.8); });
  st = Stepper(el('ap-dv'), [
    { t: 'Put the root on the bass string of the grip.', lit: ['dv-ro-frets'], v: function (m) { return m.root + ' on string ' + m.g.strings[0]; } },
    { t: 'Stack the other three chord tones in the grip’s order, one per string.', lit: ['dv-ro-stack'], v: function (m) { return m.stack; } },
    { t: 'The middle string under the grip is skipped (root on 6) or the top string is left off (root on 5).', lit: ['dv-ro-frets'], v: function (m) { return m.six.map(function (f) { return f === null ? 'x' : f; }).join(' '); } }
  ], function () { return compute(params()); });
  render();
})();

/* =================================================================
 * MODEL 3 — the seventh chords of a key: every other scale note, four
 * deep, with the type read off the three thirds.
 * ================================================================= */
(function () {
  var KEYS = ['C', 'G', 'D', 'A', 'E', 'F', 'B♭'];
  function compute(p) { var key = KEYS[p.k], all = diatonicSevenths(key); return { key: key, all: all, c: all[p.d - 1] }; }
  function draw(p, m) {
    var b = [], w = 46;
    b.push(txt(12, 14, 'THE SEVENTH CHORDS OF ' + m.key + ' MAJOR', { s: 8, f: FAINT, ls: 0.8 }));
    var fill = { maj7: CLAY, dom7: '#B07A1E', m7: OAT, m7b5: '#F6F2EA' };
    m.all.forEach(function (c, i) {
      var x = 12 + i * (w + 2), on = i === p.d - 1;
      b.push(rect(x, 24, w, 56, on ? INK : fill[c.type], 6));
      b.push(txt(x + w / 2, 44, c.roman, { a: 'middle', s: 9, f: on || c.type === 'maj7' || c.type === 'dom7' ? '#fff' : INK }));
      b.push(txt(x + w / 2, 64, c.name, { a: 'middle', s: 8, f: on || c.type === 'maj7' || c.type === 'dom7' ? '#fff' : INK }));
    });
    [['maj7', 'maj7'], ['dom7', '7'], ['m7', 'm7'], ['m7b5', 'm7♭5']].forEach(function (k, i) {
      b.push(rect(12 + i * 80, 96, 10, 10, fill[k[0]], 2), txt(26 + i * 80, 105, k[1], { s: 8.5, f: INK }));
    });
    return svg('0 0 360 116', b.join(''));
  }
  function params() { return { k: +el('ds-k').value, d: +el('ds-d').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('ds-k-v').textContent = m.key + ' major';
    el('ds-d-v').textContent = String(p.d);
    el('ds-fig').innerHTML = draw(p, m);
    el('ds-ro-roman').textContent = m.c.roman;
    el('ds-ro-name').textContent = m.c.name;
    el('ds-ro-notes').textContent = m.c.notes.join(' ');
    el('ds-note').innerHTML = '<strong>' + m.c.roman + ' in ' + m.key + ' is ' + m.c.name + '</strong>. The pattern is the same in every major key: two maj7 chords (I and IV), one dominant 7 (V), three m7 (ii, iii, vi) and one m7♭5 (vii). Only V is a dominant 7th — which is why a 7 chord announces “this is the V”.';
    if (st) st.refresh();
  }
  ['k', 'd'].forEach(function (k) { el('ds-' + k).addEventListener('input', render); });
  st = Stepper(el('ap-ds'), [
    { t: 'Pick a degree of the key.', lit: ['ds-ro-name'], v: function (m) { return m.c.root; } },
    { t: 'Take every other scale note, four deep.', lit: ['ds-ro-notes'], v: function (m) { return m.c.notes.join(' '); } },
    { t: 'Read the type off the thirds, and write the numeral.', lit: ['ds-ro-roman'], v: function (m) { return m.c.roman + ' = ' + m.c.name; } }
  ], function () { return compute(params()); });
  render();
})();
