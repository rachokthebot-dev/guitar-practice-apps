'use strict';
/* =================================================================
 * MODEL 1 — a melody as degrees. A tune (as scale degrees) and a key
 * in; its notes, its contour, and how it moves — steps, skips and
 * repeats — out. All four tunes are traditional or public domain.
 * ================================================================= */
(function () {
  var TUNES = [
    { name: 'Ode to Joy (Beethoven)', deg: [3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 3, 2, 2] },
    { name: 'Twinkle, Twinkle', deg: [1, 1, 5, 5, 6, 6, 5, 4, 4, 3, 3, 2, 2, 1] },
    { name: 'Mary Had a Little Lamb', deg: [3, 2, 1, 2, 3, 3, 3, 2, 2, 2, 3, 5, 5] },
    { name: 'Frère Jacques', deg: [1, 2, 3, 1, 1, 2, 3, 1, 3, 4, 5, 3, 4, 5] }
  ];
  var KEYS = ['C', 'G', 'D', 'F', 'A'];

  function compute(p) {
    var t = TUNES[p.t], key = KEYS[p.k], sc = majorScale(key).map(function (n) { return n.name; });
    var steps = 0, skips = 0, repeats = 0;
    for (var i = 1; i < t.deg.length; i++) {
      var d = Math.abs(t.deg[i] - t.deg[i - 1]);
      if (d === 0) repeats++; else if (d === 1) steps++; else skips++;
    }
    return { t: t, key: key, notes: t.deg.map(function (d) { return sc[d - 1]; }), steps: steps, skips: skips, repeats: repeats,
             lo: Math.min.apply(null, t.deg), hi: Math.max.apply(null, t.deg) };
  }
  function draw(p, m) {
    var b = [], n = m.t.deg.length, w = 320 / n, y = scale(1, 6, 128, 34);
    b.push(txt(20, 14, m.t.name.toUpperCase() + ' IN ' + m.key, { s: 8, f: FAINT, ls: 0.6 }));
    for (var d = 1; d <= 6; d++) b.push(line(30, y(d), 350, y(d), d === 1 ? AX : G100), txt(24, y(d) + 3, String(d), { a: 'end', s: 7.5, f: FAINT }));
    var pts = [];
    m.t.deg.forEach(function (d, i) {
      var x = 30 + (i + 0.5) * w;
      pts.push(x + ',' + y(d));
      if (i > 0) {
        var jump = Math.abs(d - m.t.deg[i - 1]);
        if (jump >= 2) b.push(line(30 + (i - 0.5) * w, y(m.t.deg[i - 1]), x, y(d), CLAYD, 2));
      }
    });
    b.push('<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + INK + '" stroke-width="1.2" stroke-opacity="0.35"/>');
    m.t.deg.forEach(function (d, i) {
      var x = 30 + (i + 0.5) * w;
      b.push('<circle cx="' + x + '" cy="' + y(d) + '" r="6.5" fill="' + (d === 1 ? CLAYD : d === 3 || d === 5 ? OAT : '#FFFFFF') + '" stroke="' + INK + '" stroke-width="0.8"/>');
      b.push(txt(x, 148, m.notes[i], { a: 'middle', s: 8, f: INK }));
    });
    b.push(txt(350, 14, 'clay line = a skip', { a: 'end', s: 7.5, f: CLAYD }));
    return svg('0 0 360 156', b.join(''));
  }
  function params() { return { t: +el('ml-t').value, k: +el('ml-k').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('ml-t-v').textContent = m.t.name;
    el('ml-k-v').textContent = m.key + ' major';
    el('ml-fig').innerHTML = draw(p, m);
    el('ml-ro-deg').textContent = m.t.deg.join(' ');
    el('ml-ro-notes').textContent = m.notes.join(' ');
    el('ml-ro-moves').textContent = m.steps + ' steps · ' + m.skips + ' skips · ' + m.repeats + ' repeats';
    el('ml-ro-first').textContent = String(m.t.deg[0]);
    var moves = m.steps + m.skips + m.repeats;
    el('ml-note').innerHTML = '<strong>' + m.t.name + '</strong> starts on degree ' + m.t.deg[0] + ' and moves by step ' + m.steps + ' times out of ' + moves +
      ', skips ' + m.skips + ' time' + (m.skips === 1 ? '' : 's') + ', and repeats ' + m.repeats + '. Melodies are mostly steps and repeats: once you know the first degree, following the contour gets you most of the way.';
    if (st) st.refresh();
  }
  ['t', 'k'].forEach(function (k) { el('ml-' + k).addEventListener('input', render); });
  el('ml-play').addEventListener('click', function () {
    var m = compute(params()), tonic = 60 + pcOf(m.key); if (tonic > 66) tonic -= 12;
    var t = Sound.cadence(tonic - 12, 'triangle') + 0.5;
    m.t.deg.forEach(function (d, i) { Sound.tone(midiToFreq(tonic + MAJOR_DEGREE_SEMIS[d - 1]), t + i * 0.45, 0.42, 'triangle', 0.2); });
  });
  st = Stepper(el('ap-ml'), [
    { t: 'Find the first note’s degree against the cadence.', lit: ['ml-ro-first'], v: function (m) { return 'degree ' + m.t.deg[0]; } },
    { t: 'Follow the contour: up, down or repeat, step or skip.', lit: ['ml-ro-moves'], v: function (m) { return m.steps + ' steps, ' + m.skips + ' skips'; } },
    { t: 'Write the degrees.', lit: ['ml-ro-deg'], v: function (m) { return m.t.deg.join(' '); } },
    { t: 'Turn them into note names in the key — and play them to check.', lit: ['ml-ro-notes'], v: function (m) { return m.notes.join(' '); } }
  ], function () { return compute(params()); });
  render();
})();
