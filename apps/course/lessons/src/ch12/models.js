'use strict';
/* =================================================================
 * MODEL 1 — a target-note path. A progression of seventh chords in;
 * a line that lands on the 3rd or 7th of every chord, each time
 * choosing whichever is nearest the last note (ties go down).
 * ================================================================= */
(function () {
  var KEYS = ['C', 'G', 'F', 'D'];
  var PROGS = [{ name: 'I – vi – ii – V', deg: [1, 6, 2, 5] }, { name: 'ii – V – I', deg: [2, 5, 1] }, { name: 'I – IV – V – I', deg: [1, 4, 5, 1] }];
  function mv(a, b) { var d = mod12(pcOf(b) - pcOf(a)); return d > 6 ? d - 12 : d === 6 ? -6 : d; }
  function compute(p) {
    var key = KEYS[p.k], pr = PROGS[p.p], s7 = diatonicSevenths(key), ch = pr.deg.map(function (d) { return s7[d - 1]; });
    var path = [ch[0].notes[1]], roles = ['3rd'], moves = [];
    for (var i = 1; i < ch.length; i++) {
      var prev = path[i - 1], c3 = ch[i].notes[1], c7 = ch[i].notes[3];
      var d3 = mv(prev, c3), d7 = mv(prev, c7);
      var pick3 = Math.abs(d3) < Math.abs(d7) || (Math.abs(d3) === Math.abs(d7) && d3 <= d7);
      path.push(pick3 ? c3 : c7); roles.push(pick3 ? '3rd' : '7th'); moves.push(pick3 ? d3 : d7);
    }
    return { key: key, pr: pr, ch: ch, path: path, roles: roles, moves: moves,
             total: moves.reduce(function (n, d) { return n + Math.abs(d); }, 0) };
  }
  function draw(p, m) {
    var b = [], n = m.ch.length, w = 320 / n;
    b.push(txt(20, 14, m.pr.name + ' IN ' + m.key + ' · ONE NOTE PER CHORD', { s: 8, f: FAINT, ls: 0.6 }));
    var semis = [0], y = scale(-8, 8, 150, 70);
    for (var i = 1; i < m.path.length; i++) semis.push(semis[i - 1] + m.moves[i - 1]);
    var pts = [];
    m.ch.forEach(function (c, i) {
      var x = 20 + (i + 0.5) * w;
      b.push(rect(x - w / 2 + 6, 24, w - 12, 26, CLAY, 6), txt(x, 41, c.name, { a: 'middle', s: 10, f: '#fff' }));
      pts.push(x + ',' + y(semis[i]));
    });
    b.push('<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + INK + '" stroke-width="1.5"/>');
    m.path.forEach(function (nn, i) {
      var x = 20 + (i + 0.5) * w;
      b.push('<circle cx="' + x + '" cy="' + y(semis[i]) + '" r="13" fill="' + (m.roles[i] === '3rd' ? '#3D6FA5' : '#B07A1E') + '"/>');
      b.push(txt(x, y(semis[i]) + 4, nn, { a: 'middle', s: 10, f: '#fff' }));
      b.push(txt(x, y(semis[i]) + 25, m.roles[i], { a: 'middle', s: 7.5, f: FAINT }));
    });
    return svg('0 0 360 180', b.join(''));
  }
  function params() { return { k: +el('tg-k').value, p: +el('tg-p').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('tg-k-v').textContent = m.key + ' major';
    el('tg-p-v').textContent = m.pr.name;
    el('tg-fig').innerHTML = draw(p, m);
    el('tg-ro-chords').textContent = m.ch.map(function (c) { return c.name; }).join(' ');
    el('tg-ro-path').textContent = m.path.join(' ');
    el('tg-ro-total').textContent = m.total + ' semitones';
    el('tg-note').innerHTML = 'Landing on <strong>' + m.path.join(' → ') + '</strong> — a 3rd or 7th on every chord — the line moves only ' + m.total + ' semitones in total. Play just these notes, one per bar, and the changes are audible with no chords at all. Then decorate the line; never lose it.';
    if (st) st.refresh();
  }
  ['k', 'p'].forEach(function (k) { el('tg-' + k).addEventListener('input', render); });
  el('tg-play').addEventListener('click', function () {
    var m = compute(params()), base = 60 + pcOf(m.path[0]); if (base > 66) base -= 12;
    var cur = base;
    m.ch.forEach(function (c, i) {
      var r = 48 + pcOf(c.root); if (r > 54) r -= 12;
      if (i > 0) cur += m.moves[i - 1];
      Sound.chord(c.notes.map(function (n) { return r + mod12(pcOf(n) - pcOf(c.root)); }), i * 1.2, 1.1);
      Sound.tone(midiToFreq(cur + 12), i * 1.2, 1.1, 'triangle', 0.22);
    });
  });
  st = Stepper(el('ap-tg'), [
    { t: 'Spell each chord of the progression.', lit: ['tg-ro-chords'], v: function (m) { return m.ch.map(function (c) { return c.name; }).join(' → '); } },
    { t: 'Start on the 3rd of the first chord. For each next chord, take its 3rd or 7th, whichever is nearer.', lit: ['tg-ro-path'], v: function (m) { return m.path.join(' → '); } },
    { t: 'Add up the moves: a good target line barely moves.', lit: ['tg-ro-total'], v: function (m) { return m.total + ' semitones'; } }
  ], function () { return compute(params()); });
  render();
})();

/* =================================================================
 * MODEL 2 — approach notes. A key and a target degree in; the
 * chromatic note below it, the scale note above it, and the enclosure
 * (above, below, target).
 * ================================================================= */
(function () {
  var KEYS = ['C', 'G', 'F', 'D', 'A'];
  function compute(p) {
    var key = KEYS[p.k], sc = majorScale(key).map(function (n) { return n.name; }), t = sc[p.d - 1];
    var li = LETTERS.indexOf(t.charAt(0)), letter = LETTERS[(li + 6) % 7];
    var d = mod12(pcOf(t) - 1 - LETTER_PC[letter]); if (d > 6) d -= 12;
    var below = letter + accidental(d), above = sc[p.d % 7];
    return { key: key, t: t, below: below, above: above, enc: [above, below, t], inKey: sc.indexOf(below) >= 0 };
  }
  function draw(p, m) {
    var b = [];
    b.push(txt(16, 14, 'APPROACHING ' + m.t + ' (DEGREE ' + p.d + ') IN ' + m.key, { s: 8, f: FAINT, ls: 0.6 }));
    var y = { above: 44, t: 84, below: 124 };
    b.push(rect(150, y.t - 16, 60, 32, CLAYD, 8), txt(180, y.t + 5, m.t, { a: 'middle', s: 14, f: '#fff' }));
    b.push(rect(40, y.above - 14, 56, 28, OAT, 6), txt(68, y.above + 5, m.above, { a: 'middle', s: 12, f: INK }), txt(68, y.above - 19, 'scale step above', { a: 'middle', s: 7.5, f: FAINT }));
    b.push(rect(40, y.below - 14, 56, 28, m.inKey ? OAT : '#FFFFFF', 6), '<rect x="40.75" y="' + (y.below - 13.25) + '" width="54.5" height="26.5" rx="6" fill="none" stroke="' + INK + '" stroke-dasharray="' + (m.inKey ? '0' : '3 2') + '"/>', txt(68, y.below + 5, m.below, { a: 'middle', s: 12, f: INK }), txt(68, y.below + 26, 'half step below', { a: 'middle', s: 7.5, f: FAINT }));
    b.push(line(98, y.above, 146, y.t - 6, INK, 1.2), line(98, y.below, 146, y.t + 6, INK, 1.2));
    b.push(txt(240, 64, 'enclosure:', { s: 8, f: FAINT }), txt(240, 84, m.enc.join(' → '), { s: 11, f: INK }));
    return svg('0 0 360 156', b.join(''));
  }
  function params() { return { k: +el('ap-k').value, d: +el('ap-d').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('ap-k-v').textContent = m.key + ' major';
    el('ap-d-v').textContent = String(p.d);
    el('ap-fig').innerHTML = draw(p, m);
    el('ap-ro-t').textContent = m.t;
    el('ap-ro-below').textContent = m.below;
    el('ap-ro-above').textContent = m.above;
    el('ap-ro-enc').textContent = m.enc.join(' ');
    el('ap-note').innerHTML = 'To land on <strong>' + m.t + '</strong>, arrive from a half step below (' + m.below + (m.inKey ? ', already in the key' : ', a passing note from outside the key') + ') or a scale step above (' + m.above + '), or surround it: ' + m.enc.join(' → ') + '. Put the target on the beat and the approach just before it.';
    if (st) st.refresh();
  }
  ['k', 'd'].forEach(function (k) { el('ap-' + k).addEventListener('input', render); });
  st = Stepper(el('ap-ap'), [
    { t: 'Choose the note you want to land on.', lit: ['ap-ro-t'], v: function (m) { return m.t; } },
    { t: 'Approach from a half step below…', lit: ['ap-ro-below'], v: function (m) { return m.below + ' → ' + m.t; } },
    { t: '…or from the scale note above…', lit: ['ap-ro-above'], v: function (m) { return m.above + ' → ' + m.t; } },
    { t: '…or both: the enclosure.', lit: ['ap-ro-enc'], v: function (m) { return m.enc.join(' → '); } }
  ], function () { return compute(params()); });
  render();
})();
