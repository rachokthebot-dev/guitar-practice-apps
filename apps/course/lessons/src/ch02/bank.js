'use strict';
/* =================================================================
 * THE ITEM BANK — Week 2
 * Distractors are the real early mistakes: applying the 4th-tuning
 * shape across the G–B pair, spelling an interval by fret count,
 * moving the 5th instead of the 3rd, hearing mood instead of the 3rd.
 * ================================================================= */
var TOPICS = ['Strings 4 & 3', 'Intervals', 'Triads', 'Ear: degrees 1–5 & quality'];

var BANK = [
  { id: 's1', home: 1, topic: 1, type: 'mcq', short: 'String 4, fret 5',
    stem: 'What note is at string 4 (D), fret 5?',
    opts: [
      { t: 'G', ok: true },
      { t: 'F', why: 'F is fret 3 on the D string: D0, E2, F3, G5.' },
      { t: 'A', why: 'A is fret 7.' },
      { t: 'G♯', why: 'G♯ is fret 6 — one past G.' }
    ] },
  { id: 's2', home: 1, topic: 1, type: 'mcq', short: 'B on the G string',
    stem: 'On string 3 (G), at which fret is B?',
    opts: [
      { t: 'Fret 4', ok: true },
      { t: 'Fret 2', why: 'Fret 2 is A. B is a whole step higher.' },
      { t: 'Fret 5', why: 'Fret 5 is C. Counting the B–C half step as a whole step lands one fret too high.' },
      { t: 'Fret 3', why: 'Fret 3 is A♯/B♭.' }
    ] },
  { id: 's3', home: 1, topic: 1, type: 'mcq', short: 'Octave from string 4',
    stem: 'C is at string 4, fret 10. Where is the octave-shape C one octave up?',
    opts: [
      { t: 'String 2, fret 13', ok: true },
      { t: 'String 2, fret 12', why: 'Two frets up is the rule from strings 6 and 5. From string 4 the shape crosses the G–B pair, so it is three frets up.' },
      { t: 'String 3, fret 10', why: 'Same fret on the next string is a perfect 4th: that note is F.' }
    ] },

  { id: 'i1', home: 2, topic: 2, type: 'numeric', short: 'Semitones in a 5th',
    stem: 'How many semitones are in a perfect 5th?',
    answer: 7, tol: 0,
    why: '<strong>7</strong>: C to G is C–C♯–D–D♯–E–F–F♯–G. A perfect 4th is 5; mixing the two is the usual slip.' },
  { id: 'i2', home: 2, topic: 2, type: 'mcq', short: 'A 5th above A, next string',
    stem: 'A is at string 6, fret 5. Where is the perfect 5th above it on string 5?',
    opts: [
      { t: 'Fret 7', ok: true },
      { t: 'Fret 5', why: 'Same fret on the next string is a perfect 4th (D). The 5th is two frets up.' },
      { t: 'Fret 4', why: 'One fret back on the next string is a major 3rd (C♯).' },
      { t: 'Fret 9', why: 'Fret 9 on string 5 is F♯, a major 6th above A.' }
    ] },
  { id: 'i3', home: 2, topic: 2, type: 'mcq', short: 'Major 3rd above E♭',
    stem: 'What is a major 3rd above E♭?',
    opts: [
      { t: 'G', ok: true },
      { t: 'G♭', why: 'G♭ is a minor 3rd above E♭ — three semitones, one short.' },
      { t: 'A♭', why: 'A♭ is a perfect 4th above E♭.' },
      { t: 'F𝄪', why: 'F𝄪 is the same pitch as G, but a 3rd is two letters up: E → F → G. F is only one letter up, so it would be a kind of 2nd.' }
    ] },

  { id: 't1', home: 3, topic: 3, type: 'mcq', short: 'A minor triad',
    stem: 'Which notes make an A minor triad?',
    opts: [
      { t: 'A C E', ok: true },
      { t: 'A C♯ E', why: 'C♯ is a major 3rd above A. That is A major.' },
      { t: 'A C E♭', why: 'E♭ lowers the 5th as well. A minor 3rd plus a minor 3rd is a diminished triad.' },
      { t: 'A B E', why: 'B is a 2nd, not a 3rd. A triad skips a letter each time: A, C, E.' }
    ] },
  { id: 't2', home: 3, topic: 3, type: 'mcq', short: 'Major to minor',
    stem: 'D major is D F♯ A. What changes to make D minor?',
    opts: [
      { t: 'F♯ drops to F', ok: true },
      { t: 'A drops to A♭', why: 'The 5th is the same in major and minor. Lowering it makes a different chord.' },
      { t: 'D rises to D♯', why: 'The root names the chord; changing it changes the chord entirely.' },
      { t: 'F♯ rises to G', why: 'G would be a 4th above D — that is a suspended chord, not minor.' }
    ] },
  { id: 't3', home: 3, topic: 3, type: 'numeric', short: 'D minor on the B string',
    stem: 'D major sits at frets 7 · 7 · 5 on strings 3-2-1. For D minor, which fret is the note on string 2?',
    answer: 6, tol: 0,
    why: 'The 3rd drops one semitone: fret 7 → <strong>6</strong> (F). The root (fret 7) and the 5th (fret 5) stay put.' },

  { id: 'e1', home: 4, topic: 4, type: 'mcq', short: 'Tense, resolves to 3',
    stem: 'After a cadence, a note feels tense and wants to fall to 3. Which degree is it?',
    opts: [
      { t: '4', ok: true },
      { t: '2', why: '2 is tense too, but it falls to 1.' },
      { t: '5', why: '5 is stable — part of the tonic chord.' },
      { t: '7', why: '7 is tense but pulls up to 1. It arrives in Week 3.' }
    ] },
  { id: 'e2', home: 4, topic: 4, type: 'mcq', short: 'Telling major from minor',
    stem: 'What should you listen for to tell a major triad from a minor one?',
    opts: [
      { t: 'The 3rd: one semitone higher in major', ok: true },
      { t: 'Whether it sounds happy or sad', why: 'Mood depends on tempo, register and context — a fast minor riff can sound fierce. The 3rd is the reliable cue.' },
      { t: 'The 5th', why: 'The 5th is identical in major and minor.' },
      { t: 'How high the root is', why: 'The register changes nothing about quality.' }
    ] },
  { id: 'e3', home: 4, topic: 3, type: 'classify', short: 'Major or minor from the notes',
    stem: 'Sort each triad.',
    cats: ['Major', 'Minor'],
    rows: [
      { t: 'G B D', cat: 'Major' },
      { t: 'E G B', cat: 'Minor' },
      { t: 'F A C', cat: 'Major' },
      { t: 'D F A', cat: 'Minor' },
      { t: 'B♭ D F', cat: 'Major' }
    ],
    why: 'Measure the bottom third: G→B, F→A and B♭→D are major 3rds (4 semitones); E→G and D→F are minor 3rds (3).' }
];

var QUIZ = [
  { id: 'q1', topic: 1, type: 'mcq', short: 'String 3, fret 9',
    stem: 'What note is at string 3 (G), fret 9?',
    opts: [
      { t: 'E', ok: true },
      { t: 'D', why: 'D is fret 7 on the G string.' },
      { t: 'F', why: 'F is fret 10.' },
      { t: 'E♭', why: 'E♭ is fret 8.' }
    ] },
  { id: 'q2', topic: 1, type: 'mcq', short: 'String 4, fret 3',
    stem: 'What note is at string 4 (D), fret 3?',
    opts: [
      { t: 'F', ok: true },
      { t: 'E', why: 'E is fret 2. After E comes F one fret later, at the natural half step.' },
      { t: 'F♯', why: 'F♯ is fret 4.' },
      { t: 'G', why: 'G is fret 5.' }
    ] },
  { id: 'q3', topic: 2, type: 'numeric', short: 'Semitones in a minor 3rd',
    stem: 'How many semitones are in a minor 3rd?',
    answer: 3, tol: 0,
    why: '<strong>3</strong>. A major 3rd is 4.' },
  { id: 'q4', topic: 2, type: 'mcq', short: 'Major 3rd across G–B',
    stem: 'From the open G string, where is the major 3rd above (B) on string 2?',
    opts: [
      { t: 'The open B string (fret 0)', ok: true },
      { t: 'Nowhere — “one fret back” from open is off the neck', why: 'That applies the usual major-3rd shape. Across the G–B pair every shape moves one fret up, so “one back” becomes “same fret”.' },
      { t: 'Fret 4', why: 'Fret 4 on the B string is D♯.' },
      { t: 'Fret 1', why: 'Fret 1 on the B string is C, a perfect 4th above G.' }
    ] },
  { id: 'q5', topic: 2, type: 'mcq', short: 'Perfect 4th above B♭',
    stem: 'What is a perfect 4th above B♭?',
    opts: [
      { t: 'E♭', ok: true },
      { t: 'D♯', why: 'Same pitch, wrong letter: a 4th is three letters up, B → C → D → E.' },
      { t: 'E', why: 'E is six semitones above B♭ — a tritone, not a perfect 4th.' },
      { t: 'D', why: 'D is a major 3rd above B♭.' }
    ] },
  { id: 'q6', topic: 3, type: 'mcq', short: 'F♯ minor',
    stem: 'Which is F♯ minor?',
    opts: [
      { t: 'F♯ A C♯', ok: true },
      { t: 'F♯ A♯ C♯', why: 'A♯ is a major 3rd above F♯: that is F♯ major.' },
      { t: 'F♯ A C', why: 'C is a diminished 5th above F♯, making a diminished triad.' },
      { t: 'G♭ A D♭', why: 'G♭ to A skips a letter (G → A is a 2nd), so the chord is misspelled even though the pitches match.' }
    ] },
  { id: 'q7', topic: 3, type: 'mcq', short: 'C minor on strings 3-2-1',
    stem: 'C major is at frets 5 · 5 · 3 on strings 3-2-1. What are the frets for C minor?',
    opts: [
      { t: '5 · 4 · 3', ok: true },
      { t: '5 · 5 · 2', why: 'That lowers the 5th, not the 3rd. C E G♭ is not a standard triad.' },
      { t: '5 · 4 · 2', why: 'Lowering both the 3rd and the 5th gives C diminished (C E♭ G♭).' },
      { t: '4 · 4 · 3', why: 'Moving the root changes which chord it is.' }
    ] },
  { id: 'q8', topic: 4, type: 'classify', short: 'Degrees 1–5 by feel',
    stem: 'After a cadence, sort each degree.',
    cats: ['Stable', 'Tense'],
    rows: [
      { t: '1', cat: 'Stable' }, { t: '2', cat: 'Tense' }, { t: '3', cat: 'Stable' },
      { t: '4', cat: 'Tense' }, { t: '5', cat: 'Stable' }
    ],
    why: '1, 3 and 5 are the tonic chord, so they rest. 2 falls to 1 and 4 falls to 3.' },
  { id: 'q9', topic: 1, type: 'mcq', short: 'The odd string pair',
    stem: 'Which pair of neighbouring strings is NOT a perfect 4th apart?',
    opts: [
      { t: 'G and B', ok: true },
      { t: 'B and E', why: 'B to E is a perfect 4th (5 frets), like every other pair except one.' },
      { t: 'D and G', why: 'D to G is a perfect 4th.' },
      { t: 'A and D', why: 'A to D is a perfect 4th.' }
    ] },
  { id: 'q10', topic: 4, type: 'mcq', short: 'Same root, different quality',
    stem: 'A major and a minor triad on the same root differ by…',
    opts: [
      { t: 'The 3rd, by one semitone', ok: true },
      { t: 'The 5th, by one semitone', why: 'The 5th is the same in both.' },
      { t: 'Every note, by one semitone', why: 'Only one note moves.' },
      { t: 'The root, by a whole step', why: 'The root is what they share.' }
    ] }
];
