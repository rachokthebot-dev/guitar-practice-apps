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
  var ctx = null;
  function c() {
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
