'use strict';
/* =================================================================
 * MODEL 1 — secondary dominants. A key and a target chord in; the
 * dominant 7th built a perfect 5th above the target, the note(s) it
 * brings from outside the key, and the half-step pull into the target.
 * ================================================================= */
(function () {
  var KEYS = ['C', 'G', 'D', 'F', 'A'];
  var TARGETS = [{ label: 'ii', i: 1 }, { label: 'iii', i: 2 }, { label: 'IV', i: 3 }, { label: 'V', i: 4 }, { label: 'vi', i: 5 }];
  function compute(p) {
    var key = KEYS[p.k], tg = TARGETS[p.t], chords = diatonicTriads(key), target = chords[tg.i];
    var sd = secondaryDominant(target.root), scale = majorScale(key).map(function (n) { return n.name; });
    var outside = sd.notes.filter(function (n) { return scale.indexOf(n) < 0; });
    var lead = sd.notes[1];   // the 3rd of the dominant: a half step below the target's root
    return { key: key, tg: tg, target: target, sd: sd, outside: outside, lead: lead,
             leadStep: mod12(pcOf(target.root) - pcOf(lead)) };
  }
  function draw(p, m) {
    var b = [];
    b.push(txt(16, 14, 'V7/' + m.tg.label + ' IN ' + m.key + ' MAJOR', { s: 8, f: FAINT, ls: 0.8 }));
    b.push(rect(30, 26, 120, 30, CLAYD, 6), txt(90, 46, m.sd.name, { a: 'middle', s: 12, f: '#fff' }), txt(90, 70, 'V7/' + m.tg.label, { a: 'middle', s: 9, f: INK }));
    b.push(rect(210, 26, 120, 30, OAT, 6), txt(270, 46, m.target.name, { a: 'middle', s: 12, f: INK }), txt(270, 70, m.tg.label, { a: 'middle', s: 9, f: INK }));
    b.push(line(156, 41, 202, 41, INK, 1.5), '<polygon points="202,37 202,45 208,41" fill="' + INK + '"/>');
    m.sd.notes.forEach(function (n, j) {
      var out = m.outside.indexOf(n) >= 0;
      b.push(rect(30 + j * 30, 84, 26, 22, out ? CLAYD : G100, 4), txt(43 + j * 30, 99, n, { a: 'middle', s: 9, f: out ? '#fff' : INK }));
    });
    m.target.notes.forEach(function (n, j) { b.push(rect(225 + j * 30, 84, 26, 22, G100, 4), txt(238 + j * 30, 99, n, { a: 'middle', s: 9, f: INK })); });
    b.push(txt(16, 132, m.lead + ' (3rd of ' + m.sd.name + ') → ' + m.target.root + ' (root of ' + m.target.name + '): ' + (m.leadStep === 1 ? 'a half step up' : m.leadStep + ' semitones'), { s: 9, f: INK }));
    b.push(txt(16, 148, 'Clay = outside ' + m.key + ' major.', { s: 8, f: FAINT }));
    return svg('0 0 360 156', b.join(''));
  }
  function params() { return { k: +el('sd-k').value, t: +el('sd-t').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('sd-k-v').textContent = m.key + ' major';
    el('sd-t-v').textContent = m.tg.label;
    el('sd-fig').innerHTML = draw(p, m);
    el('sd-ro-name').textContent = m.sd.name;
    el('sd-ro-notes').textContent = m.sd.notes.join(' ');
    el('sd-ro-out').textContent = m.outside.join(' ') || 'none';
    el('sd-ro-to').textContent = m.target.name;
    el('sd-note').innerHTML = '<strong>' + m.sd.name + '</strong> is the V7 of ' + m.target.name + ': it treats ' + m.target.name + ' as a temporary home. Its 3rd, ' + m.lead + ', is a half step under ' + m.target.root +
      ' — a borrowed leading tone — which is why it pulls so hard. ' + (m.outside.length ? 'The outside note' + (m.outside.length > 1 ? 's ' : ' ') + m.outside.join(' and ') + (m.outside.length > 1 ? ' are' : ' is') + ' the giveaway by ear.' : '');
    if (st) st.refresh();
  }
  ['k', 't'].forEach(function (k) { el('sd-' + k).addEventListener('input', render); });
  el('sd-play').addEventListener('click', function () {
    var m = compute(params()), base = 48 + pcOf(m.key); if (base > 53) base -= 12;
    function play(notes, root, at) { var r = base + mod12(pcOf(root) - pcOf(m.key)); Sound.chord(notes.map(function (n) { return r + mod12(pcOf(n) - pcOf(root)); }), at, 1.0); Sound.tone(midiToFreq(r - 12), at, 1.0, 'triangle', 0.18); }
    var I = diatonicTriads(m.key)[0];
    play(I.notes, I.root, 0); play(m.sd.notes, m.sd.root, 1.1); play(m.target.notes, m.target.root, 2.2);
  });
  st = Stepper(el('ap-sd'), [
    { t: 'Pick a chord of the key to aim at.', lit: ['sd-ro-to'], v: function (m) { return m.target.name; } },
    { t: 'Build a dominant 7th a perfect 5th above its root — the V7 of that chord.', lit: ['sd-ro-name'], v: function (m) { return m.sd.name; } },
    { t: 'Spell it.', lit: ['sd-ro-notes'], v: function (m) { return m.sd.notes.join(' '); } },
    { t: 'The note(s) not in the key are what you hear as the surprise.', lit: ['sd-ro-out'], v: function (m) { return m.outside.join(' ') || 'none'; } }
  ], function () { return compute(params()); });
  render();
})();

/* =================================================================
 * MODEL 2 — one lick, any key. A lick (as distances from the key's
 * root) and a key in; its notes, and a fingering found inside one
 * position around the E-shape root on string 6.
 * ================================================================= */
(function () {
  var KEYS = ['G', 'A', 'C', 'D', 'E', 'F'];
  var LICKS = [
    { name: 'Pentatonic climb', deg: '1 2 3 5 6 1', s: [[0, 0], [2, 1], [4, 2], [7, 4], [9, 5], [12, 7]] },
    { name: 'Land on the 3rd', deg: '5 6 1 2 3', s: [[7, 4], [9, 5], [12, 7], [14, 8], [16, 9]] },
    { name: 'Blue-note slide', deg: '1 ♭3 3 5 6 5', s: [[0, 0], [3, 2], [4, 2], [7, 4], [9, 5], [7, 4]] }
  ];
  function compute(p) {
    var key = KEYS[p.k], lick = LICKS[p.l], pc = pcOf(key);
    var r = fretsOf(6, pc, 11)[0], lo = Math.max(0, r - 1), hi = r + 4, tonic = OPEN_MIDI[6] + r;
    var prev = 6, pos = [];
    lick.s.forEach(function (n) {
      var midi = tonic + n[0], pick = null;
      for (var s = 6; s >= 1; s--) {
        var f = midi - OPEN_MIDI[s];
        if (f >= lo && f <= hi && s <= prev) { pick = { s: s, f: f }; break; }
      }
      pos.push(pick);
      if (pick) prev = pick.s;
    });
    return { key: key, lick: lick, r: r, lo: lo, hi: hi, notes: lick.s.map(function (n) { return spellAbove(key, n[0], n[1]); }), pos: pos };
  }
  function draw(p, m) {
    var b = [], X0 = 40, n = m.hi - m.lo + 1, FW = 280 / n, Y0 = 26, SG = 17;
    function fx(f) { return X0 + (f - m.lo + 0.5) * FW; }
    b.push(txt(X0, 12, m.lick.name.toUpperCase() + ' IN ' + m.key + ' · FRETS ' + m.lo + '–' + m.hi, { s: 8, f: FAINT, ls: 0.6 }));
    for (var f = 0; f <= n; f++) { var nut = m.lo === 0 && f === 1; b.push(line(X0 + f * FW, Y0, X0 + f * FW, Y0 + 5 * SG, nut ? INK : AX, nut ? 3 : 1)); }
    for (var s = 1; s <= 6; s++) { b.push(line(X0, Y0 + (s - 1) * SG, X0 + n * FW, Y0 + (s - 1) * SG, AX, 0.8 + (s - 1) * 0.2)); b.push(txt(X0 - 10, Y0 + (s - 1) * SG + 3, OPEN_NAME[s], { a: 'end', s: 8, f: FAINT })); }
    for (f = m.lo; f <= m.hi; f++) b.push(txt(fx(f), Y0 + 5 * SG + 15, String(f), { a: 'middle', s: 7.5, f: FAINT }));
    var pts = [];
    m.pos.forEach(function (q, i) {
      if (!q) return;
      var x = fx(q.f), y = Y0 + (q.s - 1) * SG;
      pts.push(x + ',' + y);
      b.push('<circle cx="' + x + '" cy="' + y + '" r="8" fill="' + (i === m.pos.length - 1 ? CLAYD : INK) + '"/>');
      b.push(txt(x, y + 3, String(i + 1), { a: 'middle', s: 8, f: '#fff' }));
    });
    b.unshift('<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + CLAY + '" stroke-width="1.5" stroke-dasharray="3 2"/>');
    return svg('0 0 360 140', b.join(''));
  }
  function params() { return { k: +el('lk-k').value, l: +el('lk-l').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('lk-k-v').textContent = m.key + ' major';
    el('lk-l-v').textContent = m.lick.name;
    el('lk-fig').innerHTML = draw(p, m);
    el('lk-ro-deg').textContent = m.lick.deg;
    el('lk-ro-notes').textContent = m.notes.join(' ');
    el('lk-ro-pos').textContent = m.pos.map(function (q) { return q ? q.s + ':' + q.f : '?'; }).join(' ');
    el('lk-note').innerHTML = 'Learned as degrees (' + m.lick.deg + '), the lick moves to any key: in ' + m.key + ' it is ' + m.notes.join(' ') + ', inside frets ' + m.lo + '–' + m.hi + '. Same shape, new root on string 6 — that is what “learn it in three keys” trains.';
    if (st) st.refresh();
  }
  ['k', 'l'].forEach(function (k) { el('lk-' + k).addEventListener('input', render); });
  el('lk-play').addEventListener('click', function () {
    var m = compute(params()), t = OPEN_MIDI[6] + m.r + 12;
    m.lick.s.forEach(function (n, i) { Sound.tone(midiToFreq(t + n[0]), i * 0.3, 0.28); });
  });
  st = Stepper(el('ap-lk'), [
    { t: 'Store the lick as degrees, not frets.', lit: ['lk-ro-deg'], v: function (m) { return m.lick.deg; } },
    { t: 'Spell it in the new key.', lit: ['lk-ro-notes'], v: function (m) { return m.notes.join(' '); } },
    { t: 'Find each note inside one position around the key’s root on string 6 (string:fret).', lit: ['lk-ro-pos'], v: function (m) { return m.pos.map(function (q) { return q ? q.s + ':' + q.f : '?'; }).join(' '); } }
  ], function () { return compute(params()); });
  render();
})();
