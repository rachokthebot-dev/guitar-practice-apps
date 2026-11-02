'use strict';
/* =================================================================
 * MODEL 1 — one progression, any key. Roman numerals and a key in;
 * the chords, their bass notes, and the bass line's moves out.
 * ================================================================= */
(function () {
  var KEYS = ['C', 'G', 'D', 'A', 'E', 'F'];
  var PROGS = [
    { name: 'I – IV – V – I', deg: [1, 4, 5, 1] },
    { name: 'I – V – vi – IV', deg: [1, 5, 6, 4] },
    { name: 'vi – IV – I – V', deg: [6, 4, 1, 5] },
    { name: 'I – vi – IV – V', deg: [1, 6, 4, 5] },
    { name: 'ii – V – I', deg: [2, 5, 1] }
  ];
  var MOVE = { 0: 'stays', 1: 'up a half step', 2: 'up a whole step', 3: 'up a minor 3rd', 4: 'up a major 3rd', 5: 'up a 4th',
               '-1': 'down a half step', '-2': 'down a whole step', '-3': 'down a minor 3rd', '-4': 'down a major 3rd', '-5': 'down a 4th', 6: 'a tritone' };

  function compute(p) {
    var key = KEYS[p.k], prog = PROGS[p.p], chords = diatonicTriads(key);
    var seq = prog.deg.map(function (d) { return chords[d - 1]; });
    // bass moves the shortest way: within ±6 semitones
    var moves = [];
    for (var i = 1; i < seq.length; i++) {
      var d = mod12(pcOf(seq[i].root) - pcOf(seq[i - 1].root)); if (d > 6) d -= 12;
      moves.push(d);
    }
    return { key: key, prog: prog, seq: seq, moves: moves,
             link: '/chordcraft?key=' + key + '&prog=' + prog.deg.map(function (d) { return chords[d - 1].roman.replace('°', ''); }).join('-') };
  }

  function draw(p, m) {
    var b = [], n = m.seq.length, w = 300 / n;
    b.push(txt(30, 14, m.prog.name + ' IN ' + m.key + ' MAJOR', { s: 8, f: FAINT, ls: 0.8 }));
    var y = scale(0, 7, 120, 30);             // bass degree, 1 at the bottom
    m.seq.forEach(function (c, i) {
      var x = 30 + i * w;
      b.push(rect(x + 3, 22, w - 6, 28, c.quality === 'maj' ? CLAY : OAT, 5));
      b.push(txt(x + w / 2, 41, c.name, { a: 'middle', s: 11, f: c.quality === 'maj' ? '#fff' : INK }));
      b.push(txt(x + w / 2, 64, c.roman, { a: 'middle', s: 10, f: INK }));
    });
    // bass line as a step plot of scale degrees
    b.push(txt(30, 84, 'BASS LINE · SCALE DEGREE', { s: 8, f: FAINT, ls: 0.8 }));
    var OFF = 54;                             // the plot sits below the chord row and its label
    [1, 4, 5, 6].forEach(function (d) { b.push(line(30, y(d) + OFF, 330, y(d) + OFF, G100), txt(24, y(d) + OFF + 3, String(d), { a: 'end', s: 7.5, f: FAINT })); });
    var pts = [];
    m.seq.forEach(function (c, i) {
      var x0 = 30 + i * w + 8, x1 = 30 + (i + 1) * w - 8, yy = y(c.degree) + OFF;
      pts.push(x0 + ',' + yy, x1 + ',' + yy);
      b.push('<circle cx="' + (x0 + x1) / 2 + '" cy="' + yy + '" r="4.5" fill="' + CLAYD + '"/>');
      b.push(txt((x0 + x1) / 2, yy - 8, c.root, { a: 'middle', s: 8.5, f: INK }));
    });
    b.push('<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + CLAYD + '" stroke-width="2"/>');
    return svg('0 0 360 184', b.join(''));
  }

  function params() { return { k: +el('pg-k').value, p: +el('pg-p').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('pg-k-v').textContent = m.key + ' major';
    el('pg-p-v').textContent = m.prog.name;
    el('pg-fig').innerHTML = draw(p, m);
    el('pg-ro-chords').textContent = m.seq.map(function (c) { return c.name; }).join(' ');
    el('pg-ro-bass').textContent = m.seq.map(function (c) { return c.root; }).join(' ');
    el('pg-ro-deg').textContent = m.seq.map(function (c) { return c.degree; }).join(' ');
    el('pg-ro-moves').textContent = m.moves.map(function (d) { return (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d); }).join(' ');
    el('pg-link').href = m.link;
    el('pg-note').innerHTML = 'The bass of <strong>' + m.prog.name + '</strong> moves ' +
      m.moves.map(function (d) { return MOVE[d]; }).join(', then ') +
      '. Change the key and every chord name changes, but these moves — and the numerals — stay identical. That is what you listen for.';
    if (st) st.refresh();
  }
  ['k', 'p'].forEach(function (k) { el('pg-' + k).addEventListener('input', render); });
  el('pg-play').addEventListener('click', function () {
    var m = compute(params());
    m.seq.forEach(function (c, i) {
      var r = 48 + pcOf(c.root); if (r > 54) r -= 12;               // keep the roots in one octave
      var semis = [0, mod12(pcOf(c.notes[1]) - pcOf(c.root)), mod12(pcOf(c.notes[2]) - pcOf(c.root))];
      Sound.tone(midiToFreq(r - 12), i * 0.9, 0.85, 'triangle', 0.22);
      Sound.chord(semis.map(function (s) { return r + s; }), i * 0.9, 0.85);
    });
  });
  st = Stepper(el('ap-pg'), [
    { t: 'A progression is written as numerals: positions in the key, not letters.', lit: ['pg-ro-deg'], v: function (m) { return m.prog.name; } },
    { t: 'Look each numeral up in the key’s seven chords.', lit: ['pg-ro-chords'], v: function (m) { return m.seq.map(function (c) { return c.name; }).join(' → '); } },
    { t: 'The bass plays each chord’s root.', lit: ['pg-ro-bass'], v: function (m) { return m.seq.map(function (c) { return c.root; }).join(' '); } },
    { t: 'Measure each bass move, the short way round. These moves are what your ear recognises.', lit: ['pg-ro-moves'], v: function (m) { return m.moves.join(', ') + ' semitones'; } }
  ], function () { return compute(params()); });
  render();
})();

/* =================================================================
 * MODEL 2 — function by shared notes. A chord of the key in; how many
 * notes it shares with I (home) and with V (tension) out. The shared
 * notes explain why vi can stand in for I and vii° for V.
 * ================================================================= */
(function () {
  var FN = { 1: 'tonic', 3: 'tonic', 6: 'tonic', 2: 'predominant', 4: 'predominant', 5: 'dominant', 7: 'dominant' };
  var KEYS = ['C', 'G', 'D', 'A', 'E', 'F'];

  function compute(p) {
    var key = KEYS[p.k], ch = diatonicTriads(key), c = ch[p.d - 1], I = ch[0], V = ch[4];
    var share = function (a, b) { return a.notes.filter(function (n) { return b.notes.indexOf(n) >= 0; }); };
    return { key: key, ch: ch, c: c, withI: share(c, I), withV: share(c, V), fn: FN[p.d] };
  }

  function draw(p, m) {
    var b = [], cols = { tonic: OLIVE, predominant: '#3D6FA5', dominant: CLAYD };
    b.push(txt(14, 14, 'FUNCTION OF EACH CHORD IN ' + m.key + ' MAJOR', { s: 8, f: FAINT, ls: 0.8 }));
    var groups = [['tonic', [1, 3, 6]], ['predominant', [2, 4]], ['dominant', [5, 7]]];
    groups.forEach(function (g, gi) {
      var x = 14 + gi * 114;
      b.push(txt(x, 34, g[0].toUpperCase(), { s: 8, f: cols[g[0]], ls: 0.8 }));
      g[1].forEach(function (d, i) {
        var c = m.ch[d - 1], on = d === p.d;
        b.push(rect(x, 42 + i * 30, 100, 24, on ? cols[g[0]] : G100, 5));
        b.push(txt(x + 8, 58 + i * 30, c.roman, { s: 10, f: on ? '#fff' : INK }));
        b.push(txt(x + 92, 58 + i * 30, c.name, { a: 'end', s: 9, f: on ? '#fff' : INK }));
      });
    });
    b.push(txt(14, 150, 'Shares with I: ' + (m.withI.join(' ') || 'nothing') + '   ·   with V: ' + (m.withV.join(' ') || 'nothing'), { s: 9, f: INK }));
    return svg('0 0 360 160', b.join(''));
  }

  function params() { return { k: +el('fn-k').value, d: +el('fn-d').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('fn-k-v').textContent = m.key + ' major';
    el('fn-d-v').textContent = m.c.roman;
    el('fn-fig').innerHTML = draw(p, m);
    el('fn-ro-chord').textContent = m.c.name;
    el('fn-ro-fn').textContent = m.fn;
    el('fn-ro-i').textContent = String(m.withI.length);
    el('fn-ro-v').textContent = String(m.withV.length);
    el('fn-note').innerHTML = '<strong>' + m.c.roman + ' (' + m.c.name + ')</strong> shares ' + m.withI.length + ' note' + (m.withI.length === 1 ? '' : 's') + ' with I and ' +
      m.withV.length + ' with V. ' + (p.d === 6 ? 'Two notes in common with I is why vi can stand in for home — the “deceptive” move V → vi surprises the ear but still lands.' :
      p.d === 7 ? 'vii° shares two notes with V, including the leading tone, which is why it pulls home as strongly as V does.' :
      p.d === 1 ? 'I is home: the chord everything else is heard against.' :
      'Chords that share notes do similar jobs; that is the logic behind grouping them by function.');
    if (st) st.refresh();
  }
  ['k', 'd'].forEach(function (k) { el('fn-' + k).addEventListener('input', render); });
  st = Stepper(el('ap-fn'), [
    { t: 'Pick a chord of the key.', lit: ['fn-ro-chord'], v: function (m) { return m.c.roman + ' = ' + m.c.name; } },
    { t: 'Count the notes it shares with I, the home chord.', lit: ['fn-ro-i'], v: function (m) { return m.withI.join(' ') || 'none'; } },
    { t: 'Count the notes it shares with V, the tension chord.', lit: ['fn-ro-v'], v: function (m) { return m.withV.join(' ') || 'none'; } },
    { t: 'Its function is the job it usually does: rest, move away, or pull home.', lit: ['fn-ro-fn'], v: function (m) { return m.fn; } }
  ], function () { return compute(params()); });
  render();
})();
