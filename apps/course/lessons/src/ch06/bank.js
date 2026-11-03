'use strict';
/* =================================================================
 * THE ITEM BANK — Week 6
 * Distractors: reading "7" as "maj7", mixing the two grips' orders,
 * swapping the 3rd for the 7th, and naming sevenths by mood.
 * ================================================================= */
var TOPICS = ['Seventh chords', 'Two grips', 'Sevenths of a key', 'Hearing sevenths'];

var BANK = [
  { id: 's1', home: 1, topic: 1, type: 'mcq', short: 'What C7 contains',
    stem: 'Which notes make C7?',
    opts: [
      { t: 'C E G B♭', ok: true },
      { t: 'C E G B', why: 'B natural is the major 7th: that is Cmaj7. A plain “7” means the minor 7th.' },
      { t: 'C E♭ G B♭', why: 'E♭ makes the triad minor: that is Cm7.' },
      { t: 'C E G B♭ D', why: 'Adding D (the 9th) makes C9.' }
    ] },
  { id: 's2', home: 1, topic: 1, type: 'mcq', short: 'Cmaj7 vs C7',
    stem: 'What is the only difference between Cmaj7 and C7?',
    opts: [
      { t: 'The 7th: B in Cmaj7, B♭ in C7', ok: true },
      { t: 'The 3rd', why: 'Both have E, a major 3rd — both are built on a major triad.' },
      { t: 'The 5th', why: 'Both have G.' },
      { t: 'The root', why: 'Both are built on C.' }
    ] },
  { id: 's3', home: 1, topic: 1, type: 'numeric', short: 'Semitones to a major 7th',
    stem: 'How many semitones from the root to a major 7th?',
    answer: 11, tol: 0,
    why: '<strong>11</strong> — one semitone short of the octave. A minor 7th is 10.' },

  { id: 'd1', home: 2, topic: 2, type: 'mcq', short: 'Root-on-6 order',
    stem: 'In the grip with the root on string 6 (strings 6, 4, 3, 2), what is the order bottom to top?',
    opts: [
      { t: 'R – 7 – 3 – 5', ok: true },
      { t: 'R – 3 – 5 – 7', why: 'That close stack is too tight to finger on adjacent strings; the grip spreads it.' },
      { t: 'R – 5 – 7 – 3', why: 'That is the root-on-5 grip.' },
      { t: '3 – 5 – 7 – R', why: 'The grip has the root in the bass.' }
    ] },
  { id: 'd2', home: 2, topic: 2, type: 'mcq', short: 'G7, root on 6',
    stem: 'G7 with the root on string 6 at fret 3: which frets (string 6 → 1)?',
    opts: [
      { t: '3 x 3 4 3 x', ok: true },
      { t: '3 x 4 4 3 x', why: 'F♯ on string 4 (fret 4) is the major 7th: that is Gmaj7.' },
      { t: '3 x 3 3 3 x', why: 'B♭ on string 3 makes the triad minor: Gm7.' },
      { t: '3 x 3 3 2 x', why: 'Minor 3rd and lowered 5th: Gm7♭5.' }
    ] },
  { id: 'd3', home: 2, topic: 2, type: 'mcq', short: 'The muted string',
    stem: 'In the root-on-6 grip, which string between the notes is muted?',
    opts: [
      { t: 'String 5', ok: true },
      { t: 'String 4', why: 'String 4 carries the 7th.' },
      { t: 'String 3', why: 'String 3 carries the 3rd.' },
      { t: 'String 6', why: 'String 6 carries the root.' }
    ] },

  { id: 'k1', home: 3, topic: 3, type: 'mcq', short: 'V7 in G',
    stem: 'What is V7 in G major?',
    opts: [
      { t: 'D7', ok: true },
      { t: 'Dmaj7', why: 'From the G major scale, D F♯ A C has C natural — a minor 7th. Dominant, not major 7th.' },
      { t: 'Dm7', why: 'The triad on D in G major is major (F♯).' },
      { t: 'Gmaj7', why: 'Gmaj7 is Imaj7.' }
    ] },
  { id: 'k2', home: 3, topic: 3, type: 'mcq', short: 'The only dominant 7th',
    stem: 'In a major key, which numeral is the only dominant 7th?',
    opts: [
      { t: 'V7', ok: true },
      { t: 'Imaj7', why: 'I is a major 7th chord.' },
      { t: 'IVmaj7', why: 'IV is a major 7th chord too.' },
      { t: 'ii7', why: 'ii is a minor 7th chord.' }
    ] },
  { id: 'k3', home: 3, topic: 3, type: 'classify', short: 'Type of each seventh',
    stem: 'In any major key, sort each chord by type.',
    cats: ['maj7', '7', 'm7', 'm7♭5'],
    rows: [ { t: 'I', cat: 'maj7' }, { t: 'ii', cat: 'm7' }, { t: 'V', cat: '7' }, { t: 'vii', cat: 'm7♭5' }, { t: 'IV', cat: 'maj7' } ],
    why: 'I and IV are maj7; V is the one dominant 7; ii, iii and vi are m7; vii is m7♭5.' },

  { id: 'h1', home: 4, topic: 4, type: 'mcq', short: 'Minor triad heard',
    stem: 'You hear a seventh chord whose triad is clearly minor. Of maj7, 7 and m7, which is it?',
    opts: [
      { t: 'm7', ok: true },
      { t: 'maj7', why: 'maj7 is built on a major triad.' },
      { t: '7', why: 'The dominant 7th is built on a major triad.' },
      { t: 'You cannot tell from the triad', why: 'Of these three, only m7 has a minor triad.' }
    ] },
  { id: 'h2', home: 4, topic: 4, type: 'mcq', short: 'Major triad, whole step',
    stem: 'The triad is major and the top note sits a whole step below the root above. What is it?',
    opts: [
      { t: 'A dominant 7th', ok: true },
      { t: 'A major 7th', why: 'In maj7 the top note is a half step below the root.' },
      { t: 'A minor 7th', why: 'The triad would be minor.' },
      { t: 'A half-diminished chord', why: 'That has a diminished triad.' }
    ] },
  { id: 'h3', home: 4, topic: 4, type: 'mcq', short: 'Where maj7’s 7th sits',
    stem: 'How far below the octave is the 7th of a maj7 chord?',
    opts: [
      { t: 'A half step', ok: true },
      { t: 'A whole step', why: 'A whole step below the octave is the minor 7th, used in 7, m7 and m7♭5.' },
      { t: 'A minor 3rd', why: 'That would be a 6th, not a 7th.' },
      { t: 'It is the octave', why: 'Then it would be the root again.' }
    ] }
];

var QUIZ = [
  { id: 'q1', topic: 1, type: 'mcq', short: 'Spell Dm7',
    stem: 'Which is Dm7?',
    opts: [
      { t: 'D F A C', ok: true },
      { t: 'D F♯ A C', why: 'F♯ makes the triad major: D7.' },
      { t: 'D F A C♯', why: 'C♯ is a major 7th: a minor-major 7th chord, not m7.' },
      { t: 'D F A♭ C', why: 'A♭ lowers the 5th: Dm7♭5.' }
    ] },
  { id: 'q2', topic: 1, type: 'mcq', short: 'Spell Bm7♭5',
    stem: 'Which is Bm7♭5?',
    opts: [
      { t: 'B D F A', ok: true },
      { t: 'B D F♯ A', why: 'F♯ is a perfect 5th: that is Bm7.' },
      { t: 'B D♯ F♯ A', why: 'That is B7.' },
      { t: 'B D F A♭', why: 'A♭ is a diminished 7th: that is B°7, fully diminished.' }
    ] },
  { id: 'q3', topic: 2, type: 'mcq', short: 'Fmaj7, root on 6',
    stem: 'Fmaj7 with the root on string 6 at fret 1: which frets (string 6 → 1)?',
    opts: [
      { t: '1 x 2 2 1 x', ok: true },
      { t: '1 x 1 2 1 x', why: 'E♭ on string 4 (fret 1) is the minor 7th: F7.' },
      { t: '1 x 1 1 1 x', why: 'A♭ on string 3 makes the triad minor: Fm7.' },
      { t: '1 3 3 2 1 1', why: 'That is the full F major barre chord — no 7th.' }
    ] },
  { id: 'q4', topic: 2, type: 'mcq', short: 'Root-on-5 order',
    stem: 'In the root-on-5 grip (strings 5, 4, 3, 2), what is the order bottom to top?',
    opts: [
      { t: 'R – 5 – 7 – 3', ok: true },
      { t: 'R – 7 – 3 – 5', why: 'That is the root-on-6 grip.' },
      { t: 'R – 3 – 7 – 5', why: 'The 5th sits right above the root in this grip.' },
      { t: 'R – 3 – 5 – 7', why: 'That close stack is not this grip.' }
    ] },
  { id: 'q5', topic: 3, type: 'mcq', short: 'iii7 in D',
    stem: 'What is iii7 in D major?',
    opts: [
      { t: 'F♯m7', ok: true },
      { t: 'F♯7', why: 'The triad on F♯ in D major is minor (A natural).' },
      { t: 'F♯maj7', why: 'Its 7th is E, a minor 7th above F♯.' },
      { t: 'Em7', why: 'Em7 is ii7.' }
    ] },
  { id: 'q6', topic: 3, type: 'mcq', short: 'I and IV in F',
    stem: 'What are Imaj7 and IVmaj7 in F major?',
    opts: [
      { t: 'Fmaj7 and B♭maj7', ok: true },
      { t: 'Fmaj7 and Bmaj7', why: 'The 4th degree of F major is B♭.' },
      { t: 'F7 and B♭7', why: 'Both are major 7ths in a major key; only V is a dominant 7.' },
      { t: 'Fmaj7 and C7', why: 'C7 is V7.' }
    ] },
  { id: 'q7', topic: 4, type: 'classify', short: 'Name the seventh by ear',
    stem: 'Name each chord from what you hear.',
    cats: ['maj7', '7', 'm7'],
    rows: [
      { t: 'Major triad, top note a half step below the root', cat: 'maj7' },
      { t: 'Major triad, top note a whole step below the root', cat: '7' },
      { t: 'Minor triad, top note a whole step below the root', cat: 'm7' }
    ],
    why: 'Triad first (major or minor), then the gap between the 7th and the root above: half step = maj7, whole step = 7 or m7.' },
  { id: 'q8', topic: 4, type: 'mcq', short: 'The chord that wants to move',
    stem: 'Which seventh chord most strongly wants to resolve?',
    opts: [
      { t: 'The dominant 7th', ok: true },
      { t: 'The major 7th', why: 'maj7 is a stable tonic colour — it can end a song.' },
      { t: 'The minor 7th', why: 'm7 is mellow and fairly settled.' },
      { t: 'A plain major triad', why: 'A major triad is the most stable of all.' }
    ] },
  { id: 'q9', topic: 2, type: 'mcq', short: 'Review: G shape of A',
    stem: 'Review from Week 5: the G shape of A major sits at which fret?',
    opts: [
      { t: 'Fret 2', ok: true },
      { t: 'Fret 5', why: 'Fret 5 holds the E shape of A.' },
      { t: 'Fret 7', why: 'Fret 7 holds the D shape of A.' },
      { t: 'Fret 0', why: 'That is the open A shape.' }
    ] },
  { id: 'q10', topic: 3, type: 'mcq', short: 'Review: vi–IV–I–V in C',
    stem: 'Review from Week 5: what is vi – IV – I – V in C?',
    opts: [
      { t: 'Am – F – C – G', ok: true },
      { t: 'A – F – C – G', why: 'vi is minor.' },
      { t: 'Am – Fm – C – G', why: 'IV is major.' },
      { t: 'Am – F – C – Gm', why: 'V is major.' }
    ] }
];
