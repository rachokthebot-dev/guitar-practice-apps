'use strict';
/* =================================================================
 * THE ITEM BANK — Week 3
 * Distractors: building a chord from its letter instead of the scale
 * (minor V, major vii), reading a slash chord as two chords, adding
 * sharps out of order, mixing up which tense degree goes where.
 * ================================================================= */
var TOPICS = ['Strings 2 & 1', 'Inversions', 'Chords of a key', 'Key signatures & ear'];

var BANK = [
  { id: 'n1', home: 1, topic: 1, type: 'mcq', short: 'String 2, fret 6',
    stem: 'What note is at string 2 (B), fret 6?',
    opts: [
      { t: 'F', ok: true },
      { t: 'E', why: 'E is fret 5 on the B string. F comes one fret later, across the natural half step.' },
      { t: 'F♯', why: 'F♯ is fret 7.' },
      { t: 'G', why: 'G is fret 8.' }
    ] },
  { id: 'n2', home: 1, topic: 1, type: 'mcq', short: 'String 1, fret 8',
    stem: 'What note is at string 1 (high E), fret 8?',
    opts: [
      { t: 'C', ok: true },
      { t: 'B', why: 'B is fret 7 — the same as on the low E string.' },
      { t: 'D', why: 'D is fret 10.' },
      { t: 'C♯', why: 'C♯ is fret 9.' }
    ] },
  { id: 'n3', home: 1, topic: 1, type: 'mcq', short: 'Checking a note on string 1',
    stem: 'What is the quickest reliable check for a note on string 1?',
    opts: [
      { t: 'The same fret on string 6', ok: true },
      { t: 'The same fret on string 2', why: 'String 2 is tuned a perfect 4th lower than string 1, so the same fret is a different note.' },
      { t: 'The same fret on string 5', why: 'String 5 is A. Same fret there is a different note — the two E strings are the only matching pair.' }
    ] },

  { id: 'v1', home: 2, topic: 2, type: 'mcq', short: 'What C/E means',
    stem: 'A chord chart says <strong>C/E</strong>. What does it mean?',
    opts: [
      { t: 'C major with E as the lowest note (1st inversion)', ok: true },
      { t: 'Play C, then E', why: 'A slash chord is one chord: the letter after the slash is its bass note.' },
      { t: 'E minor with a C added', why: 'The chord is C major. E is only the bass.' },
      { t: 'C major in 2nd inversion', why: '2nd inversion has the 5th, G, in the bass: C/G.' }
    ] },
  { id: 'v2', home: 2, topic: 2, type: 'mcq', short: 'Naming an inversion',
    stem: 'A G major triad is voiced, bottom to top, B D G. Which inversion is it?',
    opts: [
      { t: '1st inversion', ok: true },
      { t: 'Root position', why: 'Root position has the root, G, at the bottom.' },
      { t: '2nd inversion', why: '2nd inversion has the 5th, D, at the bottom.' },
      { t: 'It is not a G chord', why: 'The same three notes in any order make the same chord. Only the bass note changes the inversion.' }
    ] },
  { id: 'v3', home: 2, topic: 2, type: 'mcq', short: 'Bass of A minor, 2nd inversion',
    stem: 'A minor (A C E) in 2nd inversion: which note is lowest?',
    opts: [
      { t: 'E', ok: true },
      { t: 'C', why: 'C, the 3rd, in the bass is 1st inversion.' },
      { t: 'A', why: 'The root in the bass is root position.' },
      { t: 'G', why: 'G is not in A minor.' }
    ] },

  { id: 'd1', home: 3, topic: 3, type: 'mcq', short: 'V in G major',
    stem: 'In G major, what is the V chord?',
    opts: [
      { t: 'D major', ok: true },
      { t: 'D minor', why: 'Built from the G major scale, the chord on D is D F♯ A — major. F natural is not in the key.' },
      { t: 'C major', why: 'C is the IV chord in G.' },
      { t: 'F♯ diminished', why: 'F♯° is vii° in G.' }
    ] },
  { id: 'd2', home: 3, topic: 3, type: 'mcq', short: 'The diminished chord in D',
    stem: 'Which chord is diminished in D major?',
    opts: [
      { t: 'C♯°', ok: true },
      { t: 'B°', why: 'B° is the vii° of C major. In D the 7th degree is C♯.' },
      { t: 'F♯m', why: 'F♯m is iii in D — minor, not diminished.' },
      { t: 'E°', why: 'E is degree 2 in D, and its chord is E minor.' }
    ] },
  { id: 'd3', home: 3, topic: 3, type: 'classify', short: 'Quality of each numeral',
    stem: 'In any major key, sort each chord by quality.',
    cats: ['Major', 'Minor', 'Diminished'],
    rows: [
      { t: 'ii', cat: 'Minor' }, { t: 'V', cat: 'Major' }, { t: 'vii°', cat: 'Diminished' },
      { t: 'vi', cat: 'Minor' }, { t: 'IV', cat: 'Major' }
    ],
    why: 'I, IV and V are major; ii, iii and vi are minor; vii° is diminished. Upper-case numerals are major, lower-case minor, and ° marks diminished.' },

  { id: 'k1', home: 4, topic: 4, type: 'mcq', short: 'Sharps in A major',
    stem: 'How many sharps does A major have, and which?',
    opts: [
      { t: 'Three: F♯ C♯ G♯', ok: true },
      { t: 'Three: F♯ C♯ D♯', why: 'Sharps are added in the order F C G D A E B, so the third sharp is G♯.' },
      { t: 'Two: F♯ C♯', why: 'That is D major.' },
      { t: 'Four: F♯ C♯ G♯ D♯', why: 'That is E major.' }
    ] },
  { id: 'k2', home: 4, topic: 4, type: 'mcq', short: 'The note that rises to 1',
    stem: 'After a cadence, a note pulls up to the tonic by a half step. Which degree?',
    opts: [
      { t: '7, the leading tone', ok: true },
      { t: '6', why: '6 leans down to 5.' },
      { t: '4', why: '4 leans down to 3.' },
      { t: '2', why: '2 leans down to 1, by a whole step.' }
    ] },
  { id: 'k3', home: 4, topic: 4, type: 'mcq', short: 'What diminished is',
    stem: 'A diminished triad is built from…',
    opts: [
      { t: 'A minor 3rd and another minor 3rd', ok: true },
      { t: 'A major 3rd and a minor 3rd', why: 'That is a major triad.' },
      { t: 'A minor 3rd and a major 3rd', why: 'That is a minor triad.' },
      { t: 'A major 3rd and another major 3rd', why: 'That is an augmented triad, which does not appear in a major key.' }
    ] }
];

var QUIZ = [
  { id: 'q1', topic: 1, type: 'mcq', short: 'String 2, fret 3',
    stem: 'What note is at string 2 (B), fret 3?',
    opts: [
      { t: 'D', ok: true },
      { t: 'C', why: 'C is fret 1 on the B string.' },
      { t: 'E', why: 'E is fret 5.' },
      { t: 'D♯', why: 'D♯ is fret 4.' }
    ] },
  { id: 'q2', topic: 1, type: 'mcq', short: 'String 1, fret 5',
    stem: 'What note is at string 1, fret 5?',
    opts: [
      { t: 'A', ok: true },
      { t: 'G', why: 'G is fret 3.' },
      { t: 'B', why: 'B is fret 7.' },
      { t: 'A♯', why: 'A♯ is fret 6.' }
    ] },
  { id: 'q3', topic: 2, type: 'mcq', short: 'F major, 1st inversion',
    stem: 'Which is F major in 1st inversion, bottom to top?',
    opts: [
      { t: 'A C F', ok: true },
      { t: 'C F A', why: 'C in the bass is the 5th: 2nd inversion.' },
      { t: 'F A C', why: 'That is root position.' },
      { t: 'A C E', why: 'A C E is A minor.' }
    ] },
  { id: 'q4', topic: 2, type: 'mcq', short: 'Reading F/C',
    stem: 'What is <strong>F/C</strong>?',
    opts: [
      { t: 'F major with C in the bass — 2nd inversion', ok: true },
      { t: 'F major in 1st inversion', why: '1st inversion has the 3rd, A, in the bass.' },
      { t: 'A C chord with F on top', why: 'The letter before the slash names the chord; the letter after it is the bass.' },
      { t: 'F, then C', why: 'A slash chord is one chord.' }
    ] },
  { id: 'q5', topic: 3, type: 'mcq', short: 'vi in F major',
    stem: 'What is the vi chord in F major?',
    opts: [
      { t: 'D minor', ok: true },
      { t: 'D major', why: 'In F major the chord on D is D F A — minor. F♯ is not in the key.' },
      { t: 'B♭ major', why: 'B♭ is IV in F.' },
      { t: 'A minor', why: 'Am is iii in F.' }
    ] },
  { id: 'q6', topic: 3, type: 'mcq', short: 'ii in A major',
    stem: 'What is the ii chord in A major?',
    opts: [
      { t: 'B minor', ok: true },
      { t: 'B major', why: 'From the A major scale, B D F♯ is minor. D♯ is not in A major.' },
      { t: 'C♯ minor', why: 'C♯m is iii.' },
      { t: 'D major', why: 'D is IV.' }
    ] },
  { id: 'q7', topic: 3, type: 'classify', short: 'Chords in C major',
    stem: 'Is each chord one of the seven chords of C major?',
    cats: ['In C major', 'Not in C major'],
    rows: [
      { t: 'Dm', cat: 'In C major' }, { t: 'D', cat: 'Not in C major' }, { t: 'Em', cat: 'In C major' },
      { t: 'E', cat: 'Not in C major' }, { t: 'B°', cat: 'In C major' }
    ],
    why: 'C major’s chords are C Dm Em F G Am B°. D major needs F♯ and E major needs G♯, neither of which is in the key.' },
  { id: 'q8', topic: 4, type: 'mcq', short: 'Flats in B♭ major',
    stem: 'Which flats are in B♭ major?',
    opts: [
      { t: 'B♭ and E♭', ok: true },
      { t: 'B♭ only', why: 'One flat, B♭, is F major.' },
      { t: 'B♭, E♭ and A♭', why: 'Three flats is E♭ major.' },
      { t: 'E♭ and A♭', why: 'Flats are added in the order B E A D G C F, so any key with flats has B♭ first.' }
    ] },
  { id: 'q9', topic: 4, type: 'mcq', short: 'Leans down to 5',
    stem: 'After a cadence, which degree leans down to 5?',
    opts: [
      { t: '6', ok: true },
      { t: '4', why: '4 leans down to 3.' },
      { t: '7', why: '7 pulls up to 1.' },
      { t: '2', why: '2 leans down to 1.' }
    ] },
  { id: 'q10', topic: 3, type: 'mcq', short: 'Where diminished lives',
    stem: 'In a major key, the only diminished chord is built on which degree?',
    opts: [
      { t: '7', ok: true },
      { t: '2', why: 'The ii chord is minor.' },
      { t: '4', why: 'The IV chord is major.' },
      { t: '6', why: 'The vi chord is minor.' }
    ] }
];
