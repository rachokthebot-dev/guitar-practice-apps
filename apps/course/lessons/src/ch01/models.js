'use strict';
/* =================================================================
 * MODEL 1 — the fretboard locator. String + fret in, note out, from
 * standard tuning and equal temperament — nothing is looked up.
 * ================================================================= */
(function () {
  var X0 = 34, FW = 25, Y0 = 30, SG = 18;          // nut x, fret width, top string y, string gap
  function fx(f) { return f === 0 ? X0 - 12 : X0 + (f - 0.5) * FW; }
  function sy(s) { return Y0 + (s - 1) * SG; }

  function compute(p) {
    var n = noteAt(p.string, p.fret);
    // the octave shape: the same note one octave up, two strings over
    var os = p.string - 2, of = null;
    if (os >= 1) {
      of = n.midi + 12 - OPEN_MIDI[os];
      if (of < 0 || of > 15) of = null;
    }
    return {
      n: n,
      label: n.natural ? n.sharp : n.sharp + ' / ' + n.flat,
      sci: (n.natural ? n.sharp : n.sharp) + n.octave,
      octString: os, octFret: of
    };
  }

  function draw(p, m) {
    var b = [], s, f;
    b.push(txt(X0, 16, 'FRETS 0–12 · STRING 1 (HIGH E) ON TOP', { s: 8, f: FAINT, ls: 0.8 }));
    [3, 5, 7, 9].forEach(function (k) { b.push('<circle cx="' + fx(k) + '" cy="' + (sy(3) + SG / 2) + '" r="3.5" fill="' + G100 + '"/>'); });
    b.push('<circle cx="' + fx(12) + '" cy="' + (sy(2) + SG / 2) + '" r="3.5" fill="' + G100 + '"/>');
    b.push('<circle cx="' + fx(12) + '" cy="' + (sy(4) + SG / 2) + '" r="3.5" fill="' + G100 + '"/>');
    for (f = 0; f <= 12; f++) b.push(line(X0 + f * FW, sy(1), X0 + f * FW, sy(6), f === 0 ? INK : AX, f === 0 ? 3 : 1));
    for (s = 1; s <= 6; s++) {
      b.push(line(X0, sy(s), X0 + 12 * FW, sy(s), AX, 1 + (s - 1) * 0.25));
      b.push(txt(10, sy(s) + 3, OPEN_NAME[s], { a: 'middle', s: 8.5, f: FAINT }));
    }
    for (f = 1; f <= 12; f++) b.push(txt(fx(f), sy(6) + 18, String(f), { a: 'middle', s: 7.5, f: FAINT }));
    if (p.naturals) {
      [6, 5].forEach(function (st) {
        for (var k = 0; k <= 12; k++) {
          var nn = noteAt(st, k);
          if (!nn.natural) continue;
          b.push('<circle cx="' + fx(k) + '" cy="' + sy(st) + '" r="6.5" fill="' + OAT + '"/>');
          b.push(txt(fx(k), sy(st) + 3, nn.sharp, { a: 'middle', s: 7.5, f: INK }));
        }
      });
    }
    if (m.octFret !== null) {
      b.push('<circle cx="' + fx(m.octFret) + '" cy="' + sy(m.octString) + '" r="7" fill="none" stroke="' + OLIVE + '" stroke-width="2"/>');
    }
    b.push('<circle cx="' + fx(p.fret) + '" cy="' + sy(p.string) + '" r="8" fill="' + CLAYD + '"/>');
    b.push(txt(fx(p.fret), sy(p.string) + 3.5, m.n.sharp, { a: 'middle', s: 8, f: '#fff' }));
    return svg('0 0 360 150', b.join(''));
  }

  function params() {
    return { string: +el('fb-s').value, fret: +el('fb-f').value, naturals: el('fb-nat').checked };
  }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('fb-s-v').textContent = p.string + ' (' + OPEN_NAME[p.string] + ')';
    el('fb-f-v').textContent = p.fret === 0 ? 'open' : String(p.fret);
    el('fb-fig').innerHTML = draw(p, m);
    el('fb-ro-note').textContent = m.label;
    el('fb-ro-name').textContent = m.sci;
    el('fb-ro-hz').textContent = hz(m.n.freq);
    el('fb-ro-oct').textContent = m.octFret === null ? 'off the neck' : 'string ' + m.octString + ' · fret ' + m.octFret;
    var note;
    if (p.fret === 12) {
      note = '<strong>Fret 12 is the open string again, an octave up</strong> — the same letter, double the frequency (' + hz(m.n.freq) + ' vs ' + hz(m.n.freq / 2) + '). Everything you learn on frets 0–11 repeats above it.';
    } else if (!m.n.natural) {
      note = '<strong>' + m.label + '</strong> has two names. Which one you write depends on the key — Chapter 1’s third chunk shows why — but the fret is the same either way.';
    } else if ((p.string === 6 || p.string === 5) && (m.n.sharp === 'F' || m.n.sharp === 'C')) {
      note = '<strong>' + m.n.sharp + ' sits only one fret above ' + (m.n.sharp === 'F' ? 'E' : 'B') + '</strong>. E–F and B–C are the two natural half steps — the only places two letter names are neighbours on the neck.';
    } else if (m.octFret !== null) {
      note = 'The olive ring is the <strong>octave shape</strong>: the same note one octave up, two strings over, ' + (p.string >= 5 ? 'two frets up' : 'three frets up — the B string shifts the shape by one') + '. Use it to check a note you are unsure of.';
    } else {
      note = 'On the top two strings the octave shape runs off the neck. Use fret 12 instead: it is always the open string an octave up.';
    }
    el('fb-note').innerHTML = note;
    if (st) st.refresh();
  }
  ['s', 'f'].forEach(function (k) { el('fb-' + k).addEventListener('input', render); });
  el('fb-nat').addEventListener('change', render);
  el('fb-play').addEventListener('click', function () { var m = compute(params()); Sound.tone(m.n.freq, 0, 1.2); });
  st = Stepper(el('ap-fb'), [
    { t: 'Each fret raises the pitch by one <strong>half step</strong> (one semitone). Count up from the open string’s letter.', lit: ['fb-ro-note'], v: function (m) { return m.label; } },
    { t: 'Equal temperament makes every fret the same ratio, 2<sup>1/12</sup>. Twelve of them double the frequency.', lit: ['fb-ro-hz'], v: function (m) { return hz(m.n.freq); } },
    { t: 'The scientific name adds the octave number, so G2 and G3 are told apart.', lit: ['fb-ro-name'], v: function (m) { return m.sci; } },
    { t: 'The octave shape gives you a second place to check the same letter.', lit: ['fb-ro-oct'], v: function (m) { return m.octFret === null ? 'off the neck here' : 'string ' + m.octString + ', fret ' + m.octFret; } }
  ], function () { return compute(params()); });
  render();
})();

/* =================================================================
 * MODEL 2 — the scale speller. A root and the step pattern in; the
 * seven notes out, spelled one letter each. The trap switch names
 * the same pitches from the sharps-only list instead.
 * ================================================================= */
(function () {
  var ROOTS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];

  function compute(p) {
    var root = ROOTS[p.root];
    var notes = p.sharpsOnly ? majorScaleSharpsOnly(root) : majorScale(root);
    var counts = {};
    notes.forEach(function (n) { counts[n.letter] = (counts[n.letter] || 0) + 1; });
    var twice = Object.keys(counts).filter(function (k) { return counts[k] > 1; });
    var missing = LETTERS.filter(function (l) { return !counts[l]; });
    var sharps = 0, flats = 0;
    notes.forEach(function (n) { if (n.name.indexOf('♯') >= 0) sharps++; if (n.name.indexOf('♭') >= 0) flats++; });
    // the scale along the low E string, from the lowest root fret
    var f0 = fretsOf(6, pcOf(root), 11)[0], frets = [f0];
    MAJOR_STEPS.forEach(function (s) { frets.push(frets[frets.length - 1] + s); });
    return {
      root: root, notes: notes, twice: twice, missing: missing,
      used: 7 - missing.length, sharps: sharps, flats: flats, frets: frets
    };
  }

  function draw(p, m) {
    var b = [], x0 = 10, w = 43, bw = 33;
    b.push(txt(x0, 12, 'THE STEP PATTERN · W W H W W W H', { s: 8, f: FAINT, ls: 0.8 }));
    m.notes.concat([{ name: m.notes[0].name }]).forEach(function (n, i) {
      var x = x0 + i * w, bad = p.sharpsOnly && m.twice.indexOf(n.name.charAt(0)) >= 0 && i < 7;
      var ends = i === 0 || i === 7;
      b.push(rect(x, 24, bw, 30, ends ? CLAY : bad ? '#F3D9CE' : OAT, 6));
      b.push(txt(x + bw / 2, 43.5, n.name, { a: 'middle', s: 11, f: ends ? '#fff' : INK }));
      b.push(txt(x + bw / 2, 68, String(i === 7 ? 1 : i + 1), { a: 'middle', s: 8, f: FAINT }));
      if (i < 7) {   // the step sits in the gap it describes
        var half = MAJOR_STEPS[i] === 1;
        b.push(txt(x + bw + (w - bw) / 2, 43, half ? 'H' : 'W', { a: 'middle', s: 8.5, f: half ? CLAYD : FAINT }));
      }
    });
    b.push(txt(x0, 92, 'ALONG THE LOW E STRING · FRET NUMBERS', { s: 8, f: FAINT, ls: 0.8 }));
    var lo = m.frets[0], hi = m.frets[7], fxs = scale(lo - 0.6, hi + 0.6, x0 + 6, 350);
    b.push(line(x0 + 6, 110, 350, 110, AX, 1.5));
    for (var f = lo; f <= hi; f++) b.push(line(fxs(f), 104, fxs(f), 116, G100, 1));
    m.frets.forEach(function (f, i) {
      var ends = i === 0 || i === 7;
      b.push('<circle cx="' + fxs(f).toFixed(1) + '" cy="110" r="6" fill="' + (ends ? CLAYD : INK) + '"/>');
      b.push(txt(fxs(f), 130, String(f), { a: 'middle', s: 8, f: FAINT }));
    });
    return svg('0 0 360 140', b.join(''));
  }

  function params() { return { root: +el('sc-r').value, sharpsOnly: el('sc-trap').checked }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('sc-r-v').textContent = m.root;
    el('sc-fig').innerHTML = draw(p, m);
    el('sc-ro-scale').textContent = m.notes.map(function (n) { return n.name; }).join(' ');
    el('sc-ro-acc').textContent = m.sharps ? m.sharps + '♯' : m.flats ? m.flats + '♭' : 'none';
    el('sc-ro-letters').textContent = m.used + ' of 7' + (m.twice.length ? ' · ' + m.twice.join(', ') + ' twice' : '');
    el('sc-ro-frets').textContent = m.frets.join(' ');
    var note;
    if (p.sharpsOnly && m.twice.length) {
      note = '<strong>Broken spelling.</strong> Naming every black-key note as a sharp gives ' + m.twice.join(', ') + ' twice and no ' + m.missing.join(', ') + '. The sound is identical, but now the 4th and the 3rd share a letter and no chord built on this scale will spell right. One letter per degree is the rule.';
    } else if (p.sharpsOnly) {
      note = 'In ' + m.root + ' the sharps-only names happen to be correct, which is why the mistake survives in sharp keys. Switch to F or B♭ and watch it break.';
    } else if (m.sharps + m.flats === 0) {
      note = '<strong>C major has no sharps or flats</strong> — it is the white keys. Every other major scale is the same step pattern started somewhere else, so it needs accidentals to keep the half steps between 3–4 and 7–8.';
    } else {
      note = 'Same pattern, new start: <strong>' + m.root + ' major</strong> needs ' + (m.sharps ? m.sharps + ' sharp' + (m.sharps > 1 ? 's' : '') : m.flats + ' flat' + (m.flats > 1 ? 's' : '')) + ' to keep the half steps between degrees 3–4 and 7–8. Each letter still appears exactly once.';
    }
    el('sc-note').innerHTML = note;
    if (st) st.refresh();
  }
  el('sc-r').addEventListener('input', render);
  el('sc-trap').addEventListener('change', render);
  el('sc-play').addEventListener('click', function () {
    var m = compute(params()), base = OPEN_MIDI[6] + m.frets[0];
    m.frets.forEach(function (f, i) { Sound.tone(midiToFreq(base + (f - m.frets[0])), i * 0.42, 0.5); });
  });
  st = Stepper(el('ap-sc'), [
    { t: 'Start on the root and walk the pattern: whole, whole, half, whole, whole, whole, half.', lit: ['sc-ro-scale'], v: function (m) { return m.notes.map(function (n) { return n.name; }).join(' '); } },
    { t: 'Give each step the <strong>next letter</strong>, then add whatever sharp or flat makes it the right pitch.', lit: ['sc-ro-letters'], v: function (m) { return m.used + ' of 7 letters used'; } },
    { t: 'Count the accidentals. That number is the key signature you will meet in Week 3.', lit: ['sc-ro-acc'], v: function (m) { return m.sharps ? m.sharps + ' sharp(s)' : m.flats ? m.flats + ' flat(s)' : 'no accidentals'; } },
    { t: 'On one string the pattern is literally the fret gaps: +2 +2 +1 +2 +2 +2 +1.', lit: ['sc-ro-frets'], v: function (m) { return 'frets ' + m.frets.join(', '); } }
  ], function () { return compute(params()); });
  render();
})();

/* =================================================================
 * MODEL 3 — the degree listener. A key and a scale degree in; the
 * note, its distance from home, its pitch and its pull out. The play
 * button sets the key with a cadence first, the way the ear drills do.
 * ================================================================= */
(function () {
  var KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
  var PULL = {
    1: ['home', 'the most stable note — everything resolves here'],
    2: ['tense', 'leans down to 1'],
    3: ['stable', 'part of the tonic chord'],
    4: ['tense', 'leans down to 3'],
    5: ['stable', 'part of the tonic chord'],
    6: ['tense', 'leans down to 5'],
    7: ['tense', 'the leading tone — pulls up to 1']
  };

  function compute(p) {
    var key = KEYS[p.key], tonicMidi = 48 + pcOf(key);   // tonic in octave 3
    var semi = MAJOR_DEGREE_SEMIS[p.deg - 1];
    var name = majorScale(key)[p.deg - 1].name;
    return {
      key: key, tonic: tonicMidi, semi: semi, name: name,
      freq: midiToFreq(tonicMidi + semi), tonicFreq: midiToFreq(tonicMidi),
      fn: PULL[p.deg][0], why: PULL[p.deg][1]
    };
  }

  function draw(p, m) {
    var b = [], x = scale(0, 12, 30, 330);
    b.push(txt(30, 16, 'SEMITONES ABOVE THE TONIC · ' + m.key + ' MAJOR', { s: 8, f: FAINT, ls: 0.8 }));
    b.push(line(30, 60, 330, 60, AX, 1.5));
    for (var s = 0; s <= 12; s++) b.push(line(x(s), 56, x(s), 64, AX));
    var scaleNotes = majorScale(m.key);
    MAJOR_DEGREE_SEMIS.concat([12]).forEach(function (sm, i) {
      var d = i === 7 ? 1 : i + 1, on = d === p.deg && (i < 7 || p.deg === 1);
      var stable = d === 1 || d === 3 || d === 5;
      if (i === 7 && p.deg === 1) on = false;
      b.push('<circle cx="' + x(sm) + '" cy="60" r="' + (on ? 11 : 8) + '" fill="' + (on ? CLAYD : stable ? OAT : '#FFFFFF') + '" stroke="' + (stable || on ? 'none' : INK) + '" stroke-width="1.2"/>');
      b.push(txt(x(sm), 63.5, String(d), { a: 'middle', s: on ? 10 : 8.5, f: on ? '#fff' : INK }));
      b.push(txt(x(sm), 86, i === 7 ? scaleNotes[0].name : scaleNotes[i].name, { a: 'middle', s: 8, f: FAINT }));
    });
    b.push(rect(30, 104, 9, 9, OAT, 2), txt(43, 112, 'stable (1 3 5)', { s: 8, f: INK }));
    b.push('<rect x="130.5" y="104.5" width="8" height="8" rx="2" fill="#FFFFFF" stroke="' + INK + '" stroke-width="1.2"/>', txt(143, 112, 'tense — wants to move', { s: 8, f: INK }));
    return svg('0 0 360 125', b.join(''));
  }

  function params() { return { key: +el('dg-k').value, deg: +el('dg-d').value, sine: el('dg-sine').checked }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('dg-k-v').textContent = m.key + ' major';
    el('dg-d-v').textContent = String(p.deg);
    el('dg-fig').innerHTML = draw(p, m);
    el('dg-ro-note').textContent = m.name;
    el('dg-ro-semi').textContent = String(m.semi);
    el('dg-ro-hz').textContent = hz(m.freq);
    el('dg-ro-fn').textContent = m.fn;
    el('dg-note').innerHTML = '<strong>Degree ' + p.deg + ' in ' + m.key + ' is ' + m.name + '</strong>, ' + m.semi + ' semitone' + (m.semi === 1 ? '' : 's') + ' above ' + m.key + '. Heard after a cadence it sounds <em>' + m.fn + '</em> — ' + m.why + '. Change the key and the note name changes, but the feeling of degree ' + p.deg + ' does not. That feeling is what you are training.';
    if (st) st.refresh();
  }
  ['k', 'd'].forEach(function (k) { el('dg-' + k).addEventListener('input', render); });
  el('dg-sine').addEventListener('change', render);
  el('dg-play').addEventListener('click', function () {
    var p = params(), m = compute(p), type = p.sine ? 'sine' : 'triangle';
    var t = Sound.cadence(m.tonic, type);
    Sound.tone(m.freq, t + 0.5, 1.4, type, 0.22);
  });
  st = Stepper(el('ap-dg'), [
    { t: 'The cadence I–IV–V–I tells your ear where home is. Without it, a single note has no degree.', lit: ['dg-ro-note'], v: function (m) { return m.key + ' is home'; } },
    { t: 'The degree is a distance from home, counted in semitones along the major scale.', lit: ['dg-ro-semi'], v: function (m) { return m.semi + ' semitones up'; } },
    { t: 'Its pitch is the tonic’s frequency times 2<sup>semitones/12</sup>.', lit: ['dg-ro-hz'], v: function (m) { return hz(m.tonicFreq) + ' × 2^(' + m.semi + '/12) = ' + hz(m.freq); } },
    { t: 'And its <strong>pull</strong>: 1, 3 and 5 rest; the others lean toward them. Name the pull and you can name the degree.', lit: ['dg-ro-fn'], v: function (m) { return m.fn + ' — ' + m.why; } }
  ], function () { return compute(params()); });
  render();
})();
