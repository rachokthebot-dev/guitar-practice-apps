'use strict';
var MODE_COLOUR_DEG = { ionian: null, dorian: 6, phrygian: 2, lydian: 4, mixolydian: 7, aeolian: null, locrian: 5 };
var MODE_COLOUR_TXT = {
  ionian: 'the major scale itself', dorian: 'natural minor with a raised 6', phrygian: 'natural minor with a lowered 2',
  lydian: 'major with a raised 4', mixolydian: 'major with a lowered 7', aeolian: 'the natural minor scale', locrian: 'minor with ♭2 and ♭5 — rarely used as a home'
};

/* =================================================================
 * MODEL 1 — the mode explorer. A tonic and a mode in; the notes (from
 * the parent major scale), each degree against the major scale on the
 * same tonic, and the colour note out.
 * ================================================================= */
(function () {
  var TONICS = ['C', 'D', 'E', 'F', 'G', 'A', 'B♭'];
  function compute(p) {
    var tonic = TONICS[p.t], mode = MODES[p.m], r = modeNotes(tonic, mode), f = modeFormula(tonic, r.notes);
    var cd = MODE_COLOUR_DEG[mode];
    return { tonic: tonic, mode: mode, parent: r.parent, notes: r.notes, f: f, colour: cd ? f[cd - 1] : '—', colourNote: cd ? r.notes[cd - 1] : null };
  }
  function draw(p, m) {
    var b = [], x0 = 76, w = 40, maj = majorScale(m.tonic).map(function (n) { return n.name; });   // room for the row labels on the left
    b.push(txt(12, 14, m.tonic + ' ' + MODE_NAME[m.mode].toUpperCase() + ' AGAINST ' + m.tonic + ' MAJOR', { s: 8, f: FAINT, ls: 0.6 }));
    b.push(txt(x0 - 6, 44, 'major', { a: 'end', s: 7.5, f: FAINT }), txt(x0 - 6, 92, MODE_NAME[m.mode].toLowerCase(), { a: 'end', s: 7.5, f: FAINT }));
    for (var i = 0; i < 7; i++) {
      var x = x0 + i * w, diff = m.notes[i] !== maj[i];
      b.push(rect(x, 28, w - 6, 26, G100, 5), txt(x + (w - 6) / 2, 45, maj[i], { a: 'middle', s: 10, f: FAINT }));
      b.push(rect(x, 76, w - 6, 26, diff ? CLAYD : OAT, 5), txt(x + (w - 6) / 2, 93, m.notes[i], { a: 'middle', s: 10, f: diff ? '#fff' : INK }));
      b.push(txt(x + (w - 6) / 2, 120, m.f[i], { a: 'middle', s: 9, f: diff ? CLAYD : INK }));
      if (diff) b.push(line(x + (w - 6) / 2, 56, x + (w - 6) / 2, 74, CLAYD, 1.5, '2 2'));
    }
    b.push(txt(12, 140, 'Clay = changed from major. Parent scale: ' + m.parent + ' major.', { s: 8, f: INK }));
    return svg('0 0 360 150', b.join(''));
  }
  function params() { return { t: +el('md-t').value, m: +el('md-m').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('md-t-v').textContent = m.tonic;
    el('md-m-v').textContent = MODE_NAME[m.mode];
    el('md-fig').innerHTML = draw(p, m);
    el('md-ro-notes').textContent = m.notes.join(' ');
    el('md-ro-f').textContent = m.f.join(' ');
    el('md-ro-parent').textContent = m.parent + ' major';
    el('md-ro-colour').textContent = m.colour;
    el('md-note').innerHTML = '<strong>' + m.tonic + ' ' + MODE_NAME[m.mode] + '</strong> is ' + MODE_COLOUR_TXT[m.mode] + '. It uses the notes of ' + m.parent + ' major, but with ' + m.tonic + ' as home. ' +
      (m.colourNote ? 'Its colour note is <strong>' + m.colourNote + '</strong> (' + m.colour + '): lean on it over a ' + m.tonic + ' drone and the mode announces itself.' : '');
    if (st) st.refresh();
  }
  ['t', 'm'].forEach(function (k) { el('md-' + k).addEventListener('input', render); });
  el('md-play').addEventListener('click', function () {
    var m = compute(params()), tonic = 48 + pcOf(m.tonic); if (tonic > 53) tonic -= 12;
    Sound.tone(midiToFreq(tonic - 12), 0, 16 * 0.36 + 0.6, 'sine', 0.12);
    var semis = m.notes.map(function (n) { return mod12(pcOf(n) - pcOf(m.tonic)); }).concat([12]);
    semis.concat(semis.slice(0, 7).reverse()).forEach(function (s, i) { Sound.tone(midiToFreq(tonic + 12 + s), 0.3 + i * 0.36, 0.34); });
  });
  st = Stepper(el('ap-md'), [
    { t: 'A mode uses the notes of a parent major scale…', lit: ['md-ro-parent'], v: function (m) { return m.parent + ' major'; } },
    { t: '…started from a different note, which becomes home.', lit: ['md-ro-notes'], v: function (m) { return m.notes.join(' '); } },
    { t: 'Compare it with the major scale on the same home note.', lit: ['md-ro-f'], v: function (m) { return m.f.join(' '); } },
    { t: 'The degree that differs from plain major or minor is the colour.', lit: ['md-ro-colour'], v: function (m) { return m.colour; } }
  ], function () { return compute(params()); });
  render();
})();

/* =================================================================
 * MODEL 2 — the vamp. Dorian or Mixolydian on a tonic in; the two
 * chords that make the classic vamp, built from the mode, and where
 * the colour note sits inside the second chord.
 * ================================================================= */
(function () {
  var TONICS = ['D', 'A', 'E', 'G', 'C', 'F'];
  var SET = [{ mode: 'dorian', second: 3, label: 'i – IV' }, { mode: 'mixolydian', second: 6, label: 'I – ♭VII' }];
  var ROLE = ['root', '3rd', '5th'];
  function compute(p) {
    var tonic = TONICS[p.t], s = SET[p.m], r = modeNotes(tonic, s.mode), tri = scaleTriads(r.notes);
    var a = tri[0], c = tri[s.second], colour = r.notes[MODE_COLOUR_DEG[s.mode] - 1];
    return { tonic: tonic, s: s, a: a, c: c, colour: colour, role: ROLE[c.notes.indexOf(colour)] };
  }
  function draw(p, m) {
    var b = [];
    b.push(txt(20, 14, m.tonic + ' ' + MODE_NAME[m.s.mode].toUpperCase() + ' · ' + m.s.label, { s: 8, f: FAINT, ls: 0.8 }));
    [m.a, m.c].forEach(function (ch, i) {
      var x = 40 + i * 160;
      b.push(rect(x, 26, 120, 30, i ? CLAYD : OAT, 6), txt(x + 60, 46, ch.name, { a: 'middle', s: 12, f: i ? '#fff' : INK }));
      ch.notes.slice().reverse().forEach(function (n, j) {
        var hit = n === m.colour;
        b.push(rect(x + 30, 66 + j * 24, 60, 20, hit ? CLAYD : G100, 4), txt(x + 60, 80 + j * 24, n, { a: 'middle', s: 10, f: hit ? '#fff' : INK }));
      });
    });
    b.push(txt(180, 46, '↔', { a: 'middle', s: 14, f: INK }));
    b.push(txt(20, 150, 'Colour note ' + m.colour + ' is the ' + m.role + ' of ' + m.c.name + '.', { s: 9, f: INK }));
    return svg('0 0 360 158', b.join(''));
  }
  function params() { return { t: +el('vp-t').value, m: +el('vp-m').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('vp-t-v').textContent = m.tonic;
    el('vp-m-v').textContent = MODE_NAME[m.s.mode];
    el('vp-fig').innerHTML = draw(p, m);
    el('vp-ro-vamp').textContent = m.a.name + ' – ' + m.c.name;
    el('vp-ro-colour').textContent = m.colour;
    el('vp-ro-role').textContent = m.role + ' of ' + m.c.name;
    el('vp-note').innerHTML = 'The vamp <strong>' + m.a.name + ' – ' + m.c.name + '</strong> (' + m.s.label + ') rocks between home and the one chord that contains the colour note, ' + m.colour + '. ' +
      (m.s.mode === 'dorian' ? 'In natural minor that chord would be minor (iv); in Dorian it is major, because of the raised 6.' : 'In major that chord would not exist; ♭VII is built on the lowered 7th itself.');
    if (st) st.refresh();
  }
  ['t', 'm'].forEach(function (k) { el('vp-' + k).addEventListener('input', render); });
  el('vp-play').addEventListener('click', function () {
    var m = compute(params()), base = 48 + pcOf(m.tonic); if (base > 53) base -= 12;
    [m.a, m.c, m.a, m.c].forEach(function (ch, i) {
      var r = base + mod12(pcOf(ch.root) - pcOf(m.tonic));
      Sound.chord(ch.notes.map(function (n) { var x = r + mod12(pcOf(n) - pcOf(ch.root)); return x; }), i * 1.1, 1.0);
      Sound.tone(midiToFreq(base - 12), i * 1.1, 1.0, 'sine', 0.1);
    });
  });
  st = Stepper(el('ap-vp'), [
    { t: 'Build triads from the mode, like the chords of a key.', lit: ['vp-ro-vamp'], v: function (m) { return m.a.name + ' and ' + m.c.name; } },
    { t: 'Find the colour note.', lit: ['vp-ro-colour'], v: function (m) { return m.colour; } },
    { t: 'The vamp’s second chord is the one that holds it.', lit: ['vp-ro-role'], v: function (m) { return m.role + ' of ' + m.c.name; } }
  ], function () { return compute(params()); });
  render();
})();
