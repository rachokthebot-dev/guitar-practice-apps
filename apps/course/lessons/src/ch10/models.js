'use strict';
var MODE_COLOUR_DEG = { ionian: null, dorian: 6, phrygian: 2, lydian: 4, mixolydian: 7, aeolian: null, locrian: 5 };
var MODE_COLOUR_TXT = {
  ionian: 'the major scale itself', dorian: 'natural minor with a raised 6', phrygian: 'natural minor with a lowered 2',
  lydian: 'major with a raised 4', mixolydian: 'major with a lowered 7', aeolian: 'the natural minor scale', locrian: 'minor with ♭2 and ♭5 — rarely used as a home'
};

/* =================================================================
 * MODEL 1 — the mode explorer (as in Week 9). A tonic and a mode in; the notes (from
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
 * MODEL 2 — borrowed chords. A major key and a chord from its parallel
 * minor in; the chord, the note it borrows (not in the major key), and
 * the diatonic chord on the same degree it replaces.
 * ================================================================= */
(function () {
  var KEYS = ['C', 'G', 'D', 'A', 'E', 'F'];
  var PICK = [{ label: '♭III', i: 2 }, { label: 'iv', i: 3 }, { label: '♭VI', i: 5 }, { label: '♭VII', i: 6 }];
  function compute(p) {
    var key = KEYS[p.k], pk = PICK[p.c];
    var minor = scaleTriads(modeNotes(key, 'aeolian').notes), major = diatonicTriads(key);
    var c = minor[pk.i], scale = majorScale(key).map(function (n) { return n.name; });
    var borrowed = c.notes.filter(function (n) { return scale.indexOf(n) < 0; });
    return { key: key, pk: pk, c: c, borrowed: borrowed, replaces: major[pk.i] };
  }
  function draw(p, m) {
    var b = [];
    b.push(txt(16, 14, m.key + ' MAJOR BORROWING ' + m.pk.label + ' FROM ' + m.key + ' MINOR', { s: 8, f: FAINT, ls: 0.6 }));
    [[m.replaces, 'in ' + m.key + ' major', 40], [m.c, 'borrowed ' + m.pk.label, 200]].forEach(function (r, i) {
      var ch = r[0], x = r[2];
      b.push(rect(x, 26, 120, 28, i ? CLAYD : OAT, 6), txt(x + 60, 45, ch.name, { a: 'middle', s: 12, f: i ? '#fff' : INK }));
      b.push(txt(x + 60, 70, r[1], { a: 'middle', s: 8, f: FAINT }));
      ch.notes.forEach(function (n, j) {
        var hot = i === 1 && m.borrowed.indexOf(n) >= 0;
        b.push(rect(x + 8 + j * 36, 80, 32, 22, hot ? CLAYD : G100, 4), txt(x + 24 + j * 36, 95, n, { a: 'middle', s: 10, f: hot ? '#fff' : INK }));
      });
    });
    b.push(txt(180, 45, '→', { a: 'middle', s: 14, f: INK }));
    b.push(txt(16, 128, 'Clay notes come from the parallel minor; the rest are already in ' + m.key + ' major.', { s: 8, f: INK }));
    return svg('0 0 360 140', b.join(''));
  }
  function params() { return { k: +el('bc-k').value, c: +el('bc-c').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('bc-k-v').textContent = m.key + ' major';
    el('bc-c-v').textContent = m.pk.label;
    el('bc-fig').innerHTML = draw(p, m);
    el('bc-ro-name').textContent = m.c.name;
    el('bc-ro-notes').textContent = m.c.notes.join(' ');
    el('bc-ro-borrowed').textContent = m.borrowed.join(' ');
    el('bc-ro-replaces').textContent = m.replaces.name;
    el('bc-note').innerHTML = '<strong>' + m.pk.label + ' in ' + m.key + ' is ' + m.c.name + '</strong>, borrowed from ' + m.key + ' minor. Its outside note' + (m.borrowed.length > 1 ? 's' : '') + ' (' + m.borrowed.join(', ') + ') ' +
      (m.borrowed.length > 1 ? 'are' : 'is') + ' what you hear as the sudden darker colour — the same home, a minor shadow.';
    if (st) st.refresh();
  }
  ['k', 'c'].forEach(function (k) { el('bc-' + k).addEventListener('input', render); });
  el('bc-play').addEventListener('click', function () {
    var m = compute(params()), base = 48 + pcOf(m.key); if (base > 53) base -= 12;
    function play(ch, at) { var r = base + mod12(pcOf(ch.notes[0]) - pcOf(m.key)); Sound.chord(ch.notes.map(function (n) { return r + mod12(pcOf(n) - pcOf(ch.notes[0])); }), at, 1.0); }
    var I = diatonicTriads(m.key)[0];
    play(I, 0); play(m.c, 1.1); play(I, 2.2);
  });
  st = Stepper(el('ap-bc'), [
    { t: 'Build the chord on the same degree of the parallel minor (same home note, minor scale).', lit: ['bc-ro-name'], v: function (m) { return m.c.name; } },
    { t: 'Spell it.', lit: ['bc-ro-notes'], v: function (m) { return m.c.notes.join(' '); } },
    { t: 'Find the note(s) that are not in the major key.', lit: ['bc-ro-borrowed'], v: function (m) { return m.borrowed.join(' '); } },
    { t: 'That is the chord it stands in for.', lit: ['bc-ro-replaces'], v: function (m) { return m.replaces.name + ' → ' + m.c.name; } }
  ], function () { return compute(params()); });
  render();
})();
