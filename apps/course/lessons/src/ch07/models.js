'use strict';
var CH7_KEYS = ['C', 'F', 'B♭', 'G', 'D', 'A'];

/* =================================================================
 * MODEL 1 — guide tones. A key in; ii7 – V7 – Imaj7 out, with each
 * chord's 3rd and 7th and the two lines they form, measured in
 * semitones. The half-step pull is computed, not asserted.
 * ================================================================= */
(function () {
  function compute(p) {
    var key = CH7_KEYS[p.k], s7 = diatonicSevenths(key), ch = [s7[1], s7[4], s7[0]];
    var thirds = ch.map(function (c) { return c.notes[1]; }), sevenths = ch.map(function (c) { return c.notes[3]; });
    var lineA = [sevenths[0], thirds[1], sevenths[2]];   // 7 → 3 → 7
    var lineB = [thirds[0], sevenths[1], thirds[2]];     // 3 → 7 → 3
    function mv(a, b) { var d = mod12(pcOf(b) - pcOf(a)); return d > 6 ? d - 12 : d; }
    var moves = [mv(lineA[0], lineA[1]), mv(lineA[1], lineA[2]), mv(lineB[0], lineB[1]), mv(lineB[1], lineB[2])];
    return { key: key, ch: ch, lineA: lineA, lineB: lineB, moves: moves,
             total: moves.reduce(function (n, d) { return n + Math.abs(d); }, 0) };
  }
  function draw(p, m) {
    var b = [], xs = [70, 180, 290];
    b.push(txt(14, 14, 'ii7 – V7 – Imaj7 IN ' + m.key + ' · GUIDE TONES', { s: 8, f: FAINT, ls: 0.8 }));
    m.ch.forEach(function (c, i) {
      b.push(rect(xs[i] - 42, 22, 84, 26, CLAY, 6), txt(xs[i], 39, c.name, { a: 'middle', s: 11, f: '#fff' }));
      b.push(txt(xs[i], 62, c.roman, { a: 'middle', s: 9, f: INK }));
    });
    var rows = [[m.lineA, ['7th', '3rd', '7th'], '#B07A1E', 92], [m.lineB, ['3rd', '7th', '3rd'], '#3D6FA5', 146]];
    rows.forEach(function (r) {
      for (var i = 0; i < 3; i++) {
        if (i < 2) {
          var same = r[0][i] === r[0][i + 1];
          b.push(line(xs[i] + 22, r[3], xs[i + 1] - 22, r[3], r[2], 2, same ? null : '4 3'));
          b.push(txt((xs[i] + xs[i + 1]) / 2, r[3] - 6, same ? 'stays' : 'half step', { a: 'middle', s: 7.5, f: r[2] }));
        }
        b.push('<circle cx="' + xs[i] + '" cy="' + r[3] + '" r="15" fill="' + r[2] + '"/>');
        b.push(txt(xs[i], r[3] + 4, r[0][i], { a: 'middle', s: 10, f: '#fff' }));
        b.push(txt(xs[i], r[3] + 25, r[1][i], { a: 'middle', s: 7.5, f: FAINT }));
      }
    });
    return svg('0 0 360 178', b.join(''));
  }
  function params() { return { k: +el('gt-k').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('gt-k-v').textContent = m.key + ' major';
    el('gt-fig').innerHTML = draw(p, m);
    el('gt-ro-chords').textContent = m.ch.map(function (c) { return c.name; }).join(' ');
    el('gt-ro-a').textContent = m.lineA.join(' → ');
    el('gt-ro-b').textContent = m.lineB.join(' → ');
    el('gt-ro-total').textContent = m.total + ' semitones';
    el('gt-note').innerHTML = 'Across the whole ii – V – I the two guide-tone lines move only <strong>' + m.total + ' semitones in total</strong>: each step is a half step down or no move at all. ' +
      'The 3rds and 7ths are what make each chord’s quality, so playing just these two notes per chord already outlines the progression — that is what “voice leading” means.';
    if (st) st.refresh();
  }
  el('gt-k').addEventListener('input', render);
  el('gt-play').addEventListener('click', function () {
    var m = compute(params());
    m.ch.forEach(function (c, i) {
      var r = 48 + pcOf(c.root); if (r > 53) r -= 12;
      var a = 60 + pcOf(m.lineA[i]), bb = 60 + pcOf(m.lineB[i]);
      if (a > 71) a -= 12; if (bb > 71) bb -= 12;
      Sound.tone(midiToFreq(r - 12), i * 1.1, 1.0, 'triangle', 0.2);
      Sound.chord([a, bb], i * 1.1, 1.0);
    });
  });
  st = Stepper(el('ap-gt'), [
    { t: 'Spell ii7, V7 and Imaj7 from the key.', lit: ['gt-ro-chords'], v: function (m) { return m.ch.map(function (c) { return c.name; }).join(' → '); } },
    { t: 'Follow the 7th of ii: it becomes the 3rd of V a half step lower, then holds as the 7th of I.', lit: ['gt-ro-a'], v: function (m) { return m.lineA.join(' → '); } },
    { t: 'Follow the 3rd of ii: it holds as the 7th of V, then falls a half step to the 3rd of I.', lit: ['gt-ro-b'], v: function (m) { return m.lineB.join(' → '); } },
    { t: 'Add up every move.', lit: ['gt-ro-total'], v: function (m) { return m.total + ' semitones'; } }
  ], function () { return compute(params()); });
  render();
})();

/* =================================================================
 * MODEL 2 — the pentatonic over each chord. A key and a chord of its
 * ii – V – I in; the major pentatonic, and which of its notes are
 * tones of that chord (the safest landing notes) out.
 * ================================================================= */
(function () {
  var PICK = [1, 4, 0];   // ii, V, I in diatonicSevenths order
  function compute(p) {
    var key = CH7_KEYS[p.k], scale = majorScale(key).map(function (n) { return n.name; });
    var penta = [0, 1, 2, 4, 5].map(function (i) { return scale[i]; });   // degrees 1 2 3 5 6
    var c = diatonicSevenths(key)[PICK[p.c]];
    var targets = penta.filter(function (n) { return c.notes.indexOf(n) >= 0; });
    return { key: key, penta: penta, c: c, targets: targets };
  }
  function draw(p, m) {
    var b = [];
    b.push(txt(14, 14, m.key + ' MAJOR PENTATONIC OVER ' + m.c.name, { s: 8, f: FAINT, ls: 0.8 }));
    m.penta.forEach(function (n, i) {
      var hit = m.targets.indexOf(n) >= 0, x = 22 + i * 64;
      b.push(rect(x, 28, 54, 40, hit ? CLAYD : '#FFFFFF', 8));
      if (!hit) b.push('<rect x="' + (x + 0.75) + '" y="28.75" width="52.5" height="38.5" rx="8" fill="none" stroke="' + AX + '"/>');
      b.push(txt(x + 27, 53, n, { a: 'middle', s: 13, f: hit ? '#fff' : INK }));
      b.push(txt(x + 27, 84, ['1', '2', '3', '5', '6'][i], { a: 'middle', s: 8, f: FAINT }));
    });
    b.push(txt(14, 108, m.c.name + ' = ' + m.c.notes.join(' '), { s: 9, f: INK }));
    b.push(rect(14, 118, 10, 10, CLAYD, 2), txt(28, 127, 'chord tone — a safe place to land', { s: 8, f: INK }));
    return svg('0 0 360 136', b.join(''));
  }
  function params() { return { k: +el('pt-k').value, c: +el('pt-c').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('pt-k-v').textContent = m.key + ' major';
    el('pt-c-v').textContent = m.c.roman;
    el('pt-fig').innerHTML = draw(p, m);
    el('pt-ro-penta').textContent = m.penta.join(' ');
    el('pt-ro-chord').textContent = m.c.name;
    el('pt-ro-t').textContent = m.targets.join(' ');
    el('pt-ro-n').textContent = m.targets.length + ' of 5';
    el('pt-note').innerHTML = 'Over <strong>' + m.c.name + '</strong>, ' + m.targets.length + ' of the five pentatonic notes are chord tones: ' + m.targets.join(', ') + '. ' +
      'The pentatonic has no 4th or 7th degree, so it never clashes badly — but it only <em>follows</em> the changes if you aim phrases at these notes as each chord arrives.';
    if (st) st.refresh();
  }
  ['k', 'c'].forEach(function (k) { el('pt-' + k).addEventListener('input', render); });
  st = Stepper(el('ap-pt'), [
    { t: 'The major pentatonic is degrees 1, 2, 3, 5 and 6 of the key.', lit: ['pt-ro-penta'], v: function (m) { return m.penta.join(' '); } },
    { t: 'Spell the chord you are over.', lit: ['pt-ro-chord'], v: function (m) { return m.c.notes.join(' '); } },
    { t: 'The notes in both are your targets for that chord.', lit: ['pt-ro-t'], v: function (m) { return m.targets.join(' '); } }
  ], function () { return compute(params()); });
  render();
})();
