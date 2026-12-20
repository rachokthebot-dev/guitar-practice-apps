'use strict';
/* =================================================================
 * MUSIC — shared theory and sound for every chapter.
 *
 * Course-specific, so it lives beside helpers.js rather than in it:
 * the engine files stay exactly as the skill ships them. build.py
 * inlines this after helpers.js.
 *
 * Everything here is real arithmetic: 12-tone equal temperament from
 * A4 = 440 Hz, standard guitar tuning, scales spelled letter by letter.
 * ================================================================= */
var LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
var LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
var SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
var FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

/* Strings numbered the way guitarists do: 6 is the low E. MIDI numbers. */
var OPEN_MIDI = { 6: 40, 5: 45, 4: 50, 3: 55, 2: 59, 1: 64 };
var OPEN_NAME = { 6: 'E', 5: 'A', 4: 'D', 3: 'G', 2: 'B', 1: 'E' };

/* Whole and half steps of the major scale, in semitones. */
var MAJOR_STEPS = [2, 2, 1, 2, 2, 2, 1];
var MAJOR_DEGREE_SEMIS = [0, 2, 4, 5, 7, 9, 11];

function mod12(n) { return ((n % 12) + 12) % 12; }

function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

function hz(f) { return f.toFixed(1) + ' Hz'; }

/* "B♭" / "Bb" / "F♯" / "F#" → pitch class 0–11. */
function pcOf(name) {
  var pc = LETTER_PC[name.charAt(0)];
  for (var i = 1; i < name.length; i++) {
    var c = name.charAt(i);
    if (c === '♯' || c === '#') pc++;
    else if (c === '♭' || c === 'b') pc--;
  }
  return mod12(pc);
}

function accidental(n) {
  return n === 0 ? '' : n === 1 ? '♯' : n === 2 ? '𝄪' : n === -1 ? '♭' : n === -2 ? '𝄫' : '?';
}

/* The note at a string and fret. */
function noteAt(string, fret) {
  var midi = OPEN_MIDI[string] + fret;
  var pc = mod12(midi);
  return {
    midi: midi, pc: pc,
    sharp: SHARP_NAMES[pc], flat: FLAT_NAMES[pc],
    natural: SHARP_NAMES[pc].length === 1,
    octave: Math.floor(midi / 12) - 1,
    freq: midiToFreq(midi)
  };
}

/* Every fret 0..maxFret on a string where pitch class pc sits. */
function fretsOf(string, pc, maxFret) {
  var out = [];
  for (var f = 0; f <= maxFret; f++) if (mod12(OPEN_MIDI[string] + f) === pc) out.push(f);
  return out;
}

/* A major scale spelled properly: seven consecutive letters, each used
 * once, with whatever accidental lands it on the right pitch. */
function majorScale(root) {
  var rootPc = pcOf(root), li = LETTERS.indexOf(root.charAt(0)), out = [], pc = rootPc;
  for (var d = 0; d < 7; d++) {
    var letter = LETTERS[(li + d) % 7];
    var diff = mod12(pc - LETTER_PC[letter]);
    if (diff > 6) diff -= 12;                     // −1 is a flat, not 11 sharps
    out.push({ letter: letter, acc: diff, name: letter + accidental(diff), pc: pc });
    pc = mod12(pc + MAJOR_STEPS[d]);
  }
  return out;
}

/* The same pitches named from the sharps-only list — the beginner's
 * spelling, which repeats letters and skips others. */
function majorScaleSharpsOnly(root) {
  var pc = pcOf(root), out = [];
  for (var d = 0; d < 7; d++) {
    out.push({ name: SHARP_NAMES[pc], letter: SHARP_NAMES[pc].charAt(0), pc: pc });
    pc = mod12(pc + MAJOR_STEPS[d]);
  }
  return out;
}

/* ---------- sound ------------------------------------------------- *
 * One AudioContext, created on the first tap (iPad Safari will not
 * start audio outside a user gesture). Timbre is the oscillator type,
 * so the same drill can be heard in more than one colour.
 */
var Sound = (function () {
  var ctx = null, unmuted = false;
  /* iPhone's silent switch mutes Web Audio unless the page counts as media
   * playback: iOS 17+ says so through navigator.audioSession; older iOS
   * switches when an <audio> element plays, so a short silent clip starts too. */
  function playThroughSilentSwitch() {
    if (unmuted) return;
    unmuted = true;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try {
      var n = 2205, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
      function w(o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); }
      w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, 44100, true); v.setUint32(28, 88200, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
      w(36, 'data'); v.setUint32(40, n * 2, true);
      var a = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
      a.setAttribute('playsinline', '');
      var p = a.play(); if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  function c() {
    playThroughSilentSwitch();
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, at, dur, type, gain) {
    var a = c(); if (!a) return;
    var t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'triangle';
    o.frequency.value = freq;
    var peak = gain || 0.18;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function chord(midis, at, dur, type) {
    midis.forEach(function (m) { tone(midiToFreq(m), at, dur, type, 0.12); });
  }
  /* I–IV–V–I in a key whose tonic is MIDI number `tonic`. Returns the
   * time it takes, so a caller can place a note after it. */
  function cadence(tonic, type) {
    var I = [0, 4, 7], IV = [5, 9, 12], V = [-1, 2, 7], step = 0.7;
    [I, IV, V, I].forEach(function (ch, i) {
      chord(ch.map(function (s) { return tonic + s; }), i * step, step * 0.95, type);
    });
    return 4 * step;
  }
  return { tone: tone, chord: chord, cadence: cadence, ready: c };
})();

/* ---------- intervals and chords (Weeks 2–4) ---------------------- */

/* name, semitones, and how many letters up the upper note is spelled */
var INTERVALS = {
  m2: { name: 'minor 2nd', semi: 1, letters: 1 },  M2: { name: 'major 2nd', semi: 2, letters: 1 },
  m3: { name: 'minor 3rd', semi: 3, letters: 2 },  M3: { name: 'major 3rd', semi: 4, letters: 2 },
  P4: { name: 'perfect 4th', semi: 5, letters: 3 }, TT: { name: 'tritone', semi: 6, letters: 3 },
  P5: { name: 'perfect 5th', semi: 7, letters: 4 }, m6: { name: 'minor 6th', semi: 8, letters: 5 },
  M6: { name: 'major 6th', semi: 9, letters: 5 },  m7: { name: 'minor 7th', semi: 10, letters: 6 },
  M7: { name: 'major 7th', semi: 11, letters: 6 }, P8: { name: 'octave', semi: 12, letters: 7 }
};

/* Spell the note `semi` semitones and `letters` letter-names above `name`. */
function spellAbove(name, semi, letters) {
  var li = LETTERS.indexOf(name.charAt(0));
  var letter = LETTERS[(li + letters) % 7];
  var d = mod12(pcOf(name) + semi - LETTER_PC[letter]);
  if (d > 6) d -= 12;
  return letter + accidental(d);
}

var TRIAD = { maj: [['M3', 4, 2], ['P5', 7, 4]], min: [['m3', 3, 2], ['P5', 7, 4]], dim: [['m3', 3, 2], ['d5', 6, 4]] };

/* A triad spelled in thirds from its root. */
function triad(root, q) {
  return [root].concat(TRIAD[q].map(function (t) { return spellAbove(root, t[1], t[2]); }));
}

/* The quality of three stacked notes, from the sizes of their thirds. */
function qualityOf(a, b, c) {
  var t1 = mod12(pcOf(b) - pcOf(a)), t2 = mod12(pcOf(c) - pcOf(b));
  return t1 === 4 && t2 === 3 ? 'maj' : t1 === 3 && t2 === 4 ? 'min' : t1 === 3 && t2 === 3 ? 'dim' : t1 === 4 && t2 === 4 ? 'aug' : '?';
}

var ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

/* The seven chords of a major key: every other scale note, stacked. */
function diatonicTriads(key) {
  var s = majorScale(key).map(function (n) { return n.name; });
  return s.map(function (root, i) {
    var notes = [root, s[(i + 2) % 7], s[(i + 4) % 7]];
    var q = qualityOf(notes[0], notes[1], notes[2]);
    var rn = q === 'maj' ? ROMAN[i] : ROMAN[i].toLowerCase() + (q === 'dim' ? '°' : '');
    return { degree: i + 1, root: root, notes: notes, quality: q, roman: rn,
             name: root + (q === 'min' ? 'm' : q === 'dim' ? '°' : '') };
  });
}

/* The sharps or flats in a major key, in key-signature order. */
var SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'], FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
function keySignature(key) {
  var s = majorScale(key), sh = s.filter(function (n) { return n.acc > 0; }), fl = s.filter(function (n) { return n.acc < 0; });
  if (sh.length) return { sharps: sh.length, flats: 0, list: SHARP_ORDER.slice(0, sh.length).map(function (l) { return l + '♯'; }) };
  return { sharps: 0, flats: fl.length, list: FLAT_ORDER.slice(0, fl.length).map(function (l) { return l + '♭'; }) };
}

/* ---------- voicings, CAGED, sevenths, pentatonics (Weeks 5–8) ----- */

/* Close voicing search: the lowest bass fret where each next pitch class,
 * taken as the next one above, lands on the next string within 0–15. */
function voicing(pcs, strings) {
  for (var f0 = 0; f0 <= 15; f0++) {
    var m0 = OPEN_MIDI[strings[0]] + f0;
    if (mod12(m0) !== pcs[0]) continue;
    var mids = [m0], frets = [f0], ok = true;
    for (var i = 1; i < pcs.length; i++) {
      var m = mids[i - 1] + 1;
      while (mod12(m) !== pcs[i]) m++;
      var f = m - OPEN_MIDI[strings[i]];
      if (f < 0 || f > 15) { ok = false; break; }
      mids.push(m); frets.push(f);
    }
    if (ok) return { frets: frets, mids: mids };
  }
  return null;
}

/* The five open major-chord shapes, strings 6→1 (null = not played), and
 * which string carries the lowest root. Moving a shape up n frets keeps
 * its intervals, so every shape becomes a movable chord. */
var CAGED = {
  C: { frets: [null, 3, 2, 0, 1, 0], rootString: 5 },
  A: { frets: [null, 0, 2, 2, 2, 0], rootString: 5 },
  G: { frets: [3, 2, 0, 0, 0, 3], rootString: 6 },
  E: { frets: [0, 2, 2, 1, 0, 0], rootString: 6 },
  D: { frets: [null, null, 0, 2, 3, 2], rootString: 4 }
};
var CAGED_ORDER = ['C', 'A', 'G', 'E', 'D'];

/* Where shape `s` sits for a major chord on root pitch class `pc`:
 * the shift (0–11) from the open shape, and the moved frets. */
function cagedShape(s, pc) {
  var sh = CAGED[s], openRootFret = sh.frets[6 - sh.rootString];
  var shift = mod12(pc - mod12(OPEN_MIDI[sh.rootString] + openRootFret));
  return { shape: s, shift: shift, frets: sh.frets.map(function (f) { return f === null ? null : f + shift; }) };
}

var SEVENTH = {
  maj7: { sym: 'maj7', thirds: [4, 3, 4] }, dom7: { sym: '7', thirds: [4, 3, 3] },
  m7: { sym: 'm7', thirds: [3, 4, 3] }, m7b5: { sym: 'm7♭5', thirds: [3, 3, 4] }, dim7: { sym: '°7', thirds: [3, 3, 3] }
};

/* A seventh chord spelled in thirds: letters 0, 2, 4, 6 above the root. */
function seventh(root, type) {
  var t = SEVENTH[type].thirds, semi = 0, out = [root];
  for (var i = 0; i < 3; i++) { semi += t[i]; out.push(spellAbove(root, semi, 2 * (i + 1))); }
  return out;
}

function seventhTypeOf(notes) {
  var t = [1, 2, 3].map(function (i) { return mod12(pcOf(notes[i]) - pcOf(notes[i - 1])); }).join(',');
  for (var k in SEVENTH) if (SEVENTH[k].thirds.join(',') === t) return k;
  return '?';
}

/* The seven seventh chords of a major key. */
function diatonicSevenths(key) {
  var s = majorScale(key).map(function (n) { return n.name; });
  return s.map(function (root, i) {
    var notes = [root, s[(i + 2) % 7], s[(i + 4) % 7], s[(i + 6) % 7]];
    var type = seventhTypeOf(notes), r = ROMAN[i];
    var roman = type === 'maj7' ? r + 'maj7' : type === 'dom7' ? r + '7' : type === 'm7' ? r.toLowerCase() + '7' : r.toLowerCase() + 'ø7';
    return { degree: i + 1, root: root, notes: notes, type: type, roman: roman, name: root + SEVENTH[type].sym };
  });
}

var PENTA = { major: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10] };

/* ---------- modes, borrowed chords, secondary dominants (Weeks 9–12) */

var MODES = ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'];
var MODE_NAME = { ionian: 'Ionian', dorian: 'Dorian', phrygian: 'Phrygian', lydian: 'Lydian', mixolydian: 'Mixolydian', aeolian: 'Aeolian', locrian: 'Locrian' };
var MODE_DEGREE = { ionian: 0, dorian: 1, phrygian: 2, lydian: 3, mixolydian: 4, aeolian: 5, locrian: 6 };
var MAJOR_KEYS_BY_PC = { 0: 'C', 7: 'G', 2: 'D', 9: 'A', 4: 'E', 11: 'B', 6: 'F♯', 1: 'D♭', 8: 'A♭', 3: 'E♭', 10: 'B♭', 5: 'F' };

/* A mode = its parent major scale, started on another degree. */
function modeNotes(tonic, mode) {
  var deg = MODE_DEGREE[mode];
  var parentPc = mod12(pcOf(tonic) - MAJOR_DEGREE_SEMIS[deg]);
  var parent = MAJOR_KEYS_BY_PC[parentPc];
  // if the parent's spelling of the tonic differs (e.g. A♯ for B♭), respell the parent enharmonically
  var sc = majorScale(parent).map(function (n) { return n.name; });
  if (sc[deg] !== tonic) {
    var alt = { 'F♯': 'G♭', 'D♭': 'C♯', 'G♭': 'F♯', 'C♯': 'D♭', 'B': 'C♭', 'C♭': 'B' }[parent];
    if (alt) { var sc2 = majorScale(alt).map(function (n) { return n.name; }); if (sc2[deg] === tonic) { parent = alt; sc = sc2; } }
  }
  return { parent: parent, notes: sc.slice(deg).concat(sc.slice(0, deg)) };
}

/* Each note's degree label against the major scale on the same tonic: 1 2 ♭3 … */
function modeFormula(tonic, notes) {
  return notes.map(function (n, i) {
    var semi = mod12(pcOf(n) - pcOf(tonic)), d = semi - MAJOR_DEGREE_SEMIS[i];
    if (d > 6) d -= 12; if (d < -6) d += 12;
    return (d < 0 ? '♭' : d > 0 ? '♯' : '') + (i + 1);
  });
}

/* Triads on every degree of any 7-note scale, quality from the thirds. */
function scaleTriads(notes) {
  return notes.map(function (r, i) {
    var t = [r, notes[(i + 2) % 7], notes[(i + 4) % 7]], q = qualityOf(t[0], t[1], t[2]);
    return { root: r, notes: t, quality: q, name: r + (q === 'min' ? 'm' : q === 'dim' ? '°' : q === 'aug' ? '+' : '') };
  });
}

/* The dominant 7th that resolves to `target` (a note name): built a perfect 5th above it. */
function secondaryDominant(target) {
  var root = spellAbove(target, 7, 4);
  return { root: root, notes: seventh(root, 'dom7'), name: root + '7' };
}
