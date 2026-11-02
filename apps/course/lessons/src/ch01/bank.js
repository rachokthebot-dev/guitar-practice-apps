'use strict';
/* =================================================================
 * THE ITEM BANK — Week 1
 *
 * Every wrong option is a mistake guitarists actually make in their
 * first weeks of theory: counting letters instead of frets, naming
 * every black-key note as a sharp, hearing a note as an interval from
 * the last chord instead of a role in the key.
 * ================================================================= */
var TOPICS = ['Alphabet & steps', 'Fretboard map', 'Major scale', 'Scale degrees'];

var BANK = [
  /* ---- checkpoint 1: the alphabet and the two half steps ---- */
  { id: 'ab1', home: 1, topic: 1, type: 'mcq', short: 'The natural half steps',
    stem: 'Which pair of natural notes is only <em>one fret</em> apart on any string?',
    opts: [
      { t: 'B and C', ok: true },
      { t: 'G and A', why: 'G♯/A♭ sits between them, so G to A is two frets — a whole step. Only E–F and B–C are neighbours.' },
      { t: 'C and D', why: 'C♯/D♭ is between them: a whole step, two frets.' },
      { t: 'D and E', why: 'D♯/E♭ is between them: a whole step. The half step comes right after E, at E–F.' }
    ] },
  { id: 'ab2', home: 1, topic: 1, type: 'numeric', short: 'Frets from A to D',
    stem: 'On one string, how many frets up from A is the next D?',
    answer: 5, tol: 0,
    why: 'A→B is 2, B→C is 1, C→D is 2: <strong>5 frets</strong>. Counting the letters (A, B, C, D) gives 3 or 4 — the classic error. Count the gaps, and remember the half step at B–C.' },
  { id: 'ab3', home: 1, topic: 1, type: 'mcq', short: 'One half step above E',
    stem: 'What note is one half step (one fret) above E?',
    opts: [
      { t: 'F', ok: true },
      { t: 'F♯', why: 'F♯ is two frets above E — a whole step. There is no black-key note between E and F, so the very next fret is F.' },
      { t: 'E♭', why: 'E♭ is one fret <em>below</em> E. Up the neck is up in pitch.' },
      { t: 'D♯', why: 'D♯ is the same fret as E♭ — one below E, not above.' }
    ] },

  /* ---- checkpoint 2: the fretboard map ---- */
  { id: 'fb1', home: 2, topic: 2, type: 'mcq', short: 'A on the low E string',
    stem: 'On the low E string (string 6), at which fret is A?',
    opts: [
      { t: 'Fret 5', ok: true },
      { t: 'Fret 3', why: 'Counting letters E, F, G, A gives 3 — but E→F is 1 fret and F→G and G→A are 2 each. Fret 3 is G.' },
      { t: 'Fret 7', why: 'Fret 7 on string 6 is B. You may be thinking of the tuning trick, where fret 5 of one string matches the next open string.' },
      { t: 'Fret 4', why: 'Fret 4 is G♯/A♭ — one fret short.' }
    ] },
  { id: 'fb2', home: 2, topic: 2, type: 'mcq', short: 'The octave shape from string 5',
    stem: 'C is at string 5, fret 3. Using the octave shape, where is the C one octave higher?',
    opts: [
      { t: 'String 3, fret 5', ok: true },
      { t: 'String 4, fret 5', why: 'One string over and two frets up is a 5th, not an octave — that note is G. The octave shape skips a string.' },
      { t: 'String 3, fret 6', why: 'The extra fret only applies when the shape crosses the B string (from string 4 or 3). From string 5 to 3 it is two frets up.' },
      { t: 'String 1, fret 8', why: 'That is a C, but two octaves up. The octave shape lands two strings over, not four.' }
    ] },
  { id: 'fb3', home: 2, topic: 2, type: 'classify', short: 'Natural notes on the low strings',
    stem: 'Sort each position. Natural notes are the seven letters with no sharp or flat.',
    cats: ['Natural note', 'Sharp / flat'],
    rows: [
      { t: 'String 6, fret 8', cat: 'Natural note' },
      { t: 'String 6, fret 6', cat: 'Sharp / flat' },
      { t: 'String 5, fret 2', cat: 'Natural note' },
      { t: 'String 5, fret 4', cat: 'Sharp / flat' },
      { t: 'String 5, fret 10', cat: 'Natural note' }
    ],
    why: 'String 6: E0 F1 G3 A5 B7 C8 D10 E12, so fret 8 is C and fret 6 is A♯/B♭. String 5: A0 B2 C3 D5 E7 F8 G10 A12, so fret 2 is B, fret 10 is G, and fret 4 is C♯/D♭.' },

  /* ---- checkpoint 3: the major scale ---- */
  { id: 'sc1', home: 3, topic: 3, type: 'mcq', short: 'The sharps in D major',
    stem: 'D major has two sharps. Which two?',
    opts: [
      { t: 'F♯ and C♯', ok: true },
      { t: 'F♯ only', why: 'That is G major. In D the 7th degree is C, and it must be raised to C♯ so the step from 7 to 8 is a half step.' },
      { t: 'F♯ and G♯', why: 'G♯ would leave a whole step between degrees 3 and 4. D major needs the half step F♯–G, so G stays natural.' },
      { t: 'C♯ and G♯', why: 'C♯ and G♯ appear in A major, alongside F♯. D major has F♯ and C♯ only.' }
    ] },
  { id: 'sc2', home: 3, topic: 3, type: 'mcq', short: 'Spelling F major',
    stem: 'Which is F major, correctly spelled?',
    opts: [
      { t: 'F G A B♭ C D E', ok: true },
      { t: 'F G A A♯ C D E', why: 'Same pitches, broken spelling: A appears twice and B is missing. One letter per degree, so the 4th is B♭, not A♯.' },
      { t: 'F G A B C D E', why: 'B natural makes 3→4 a whole step and 4→5 a half step. That is a different scale (the Lydian mode, Week 9), not F major.' },
      { t: 'F G A B♭ C D E♭', why: 'E♭ makes the step from 7 to 8 a whole step. The major scale ends on a half step, E→F.' }
    ] },
  { id: 'sc3', home: 3, topic: 3, type: 'numeric', short: 'Degree 5 of G along string 6',
    stem: 'G is at fret 3 of the low E string. Walking the major scale up the same string, at which fret is degree 5?',
    answer: 10, tol: 0,
    why: 'From fret 3 add the first four steps, W W H W = 2 + 2 + 1 + 2 = 7, giving <strong>fret 10</strong>: D, the 5th of G. Adding four whole steps (fret 11) misses the half step between 3 and 4.' },

  /* ---- checkpoint 4: scale degrees ---- */
  { id: 'dg1', home: 4, topic: 4, type: 'mcq', short: 'Why the cadence comes first',
    stem: 'Degree drills play a short chord sequence (a cadence) before the test note. Why?',
    opts: [
      { t: 'A degree is a note’s role in a key, so the ear needs to hear where home is first', ok: true },
      { t: 'So you can measure the interval from the last chord’s top note', why: 'That turns the drill back into interval counting. The point is to hear the note against the key as a whole, which is how music is heard.' },
      { t: 'To tell you the key’s letter name', why: 'You do not need the name. The cadence gives the feeling of home, which is why the same drill works in any key.' },
      { t: 'To warm up the ear before the real test', why: 'The cadence is not a warm-up. Without it a single note has no degree at all.' }
    ] },
  { id: 'dg2', home: 4, topic: 4, type: 'mcq', short: 'Degree 3 in G',
    stem: 'In G major, which note is degree 3?',
    opts: [
      { t: 'B', ok: true },
      { t: 'A', why: 'A is degree 2. Degree 1 is G itself.' },
      { t: 'C', why: 'C is degree 4 — one half step above B.' },
      { t: 'B♭', why: 'B♭ is the <em>minor</em> 3rd (♭3), which belongs to G minor, not G major.' }
    ] },
  { id: 'dg3', home: 4, topic: 4, type: 'classify', short: 'Stable or tense degrees',
    stem: 'After a cadence, sort each degree by how it feels.',
    cats: ['Stable', 'Tense'],
    rows: [
      { t: '1', cat: 'Stable' },
      { t: '2', cat: 'Tense' },
      { t: '3', cat: 'Stable' },
      { t: '5', cat: 'Stable' },
      { t: '7', cat: 'Tense' },
      { t: '4', cat: 'Tense' }
    ],
    why: '1, 3 and 5 are the notes of the tonic chord, so they rest. 2 leans to 1, 4 leans to 3, and 7 — the leading tone — pulls hardest, up to 1.' }
];

/* ---- quiz: the same ideas, unfamiliar clothes ---- */
var QUIZ = [
  { id: 'q1', topic: 1, type: 'numeric', short: 'Frets from B to E',
    stem: 'On one string, how many frets up from B is the next E?',
    answer: 5, tol: 0,
    why: 'B→C is 1, C→D is 2, D→E is 2: <strong>5 frets</strong>. Counting letters gives 3; forgetting the B–C half step gives 6.' },
  { id: 'q2', topic: 2, type: 'mcq', short: 'String 5, fret 7',
    stem: 'What note is at string 5, fret 7?',
    opts: [
      { t: 'E', ok: true },
      { t: 'D', why: 'D is at fret 5 on string 5. The landmarks are A0, B2, C3, D5, E7.' },
      { t: 'F', why: 'F is fret 8 — one past E, across the E–F half step.' },
      { t: 'E♭', why: 'E♭ (D♯) is fret 6.' }
    ] },
  { id: 'q3', topic: 3, type: 'mcq', short: 'A major, spelled',
    stem: 'Which is A major?',
    opts: [
      { t: 'A B C♯ D E F♯ G♯', ok: true },
      { t: 'A B C♯ D E F♯ G', why: 'G natural leaves a whole step from 7 to 8. Raise it to G♯.' },
      { t: 'A B C D E F G', why: 'That is A natural minor — the 3rd, 6th and 7th are all lowered.' },
      { t: 'A B D♭ D E G♭ A♭', why: 'The pitches are right but the spelling skips C, F and G and repeats D and A. One letter per degree.' }
    ] },
  { id: 'q4', topic: 3, type: 'mcq', short: 'The key of B♭ major',
    stem: 'Which statement about B♭ major is correct?',
    opts: [
      { t: 'It has two flats: B♭ and E♭', ok: true },
      { t: 'It has one flat: B♭', why: 'One flat (B♭) is F major. In B♭ the 4th degree is E♭.' },
      { t: 'It uses A♯ and D♯', why: 'Those are the same pitches named from the sharps list. In B♭ major they must be B♭ and E♭ so every letter appears once.' },
      { t: 'It has three flats: B♭, E♭ and A♭', why: 'Three flats is E♭ major. B♭ major keeps A natural as its 7th degree.' }
    ] },
  { id: 'q5', topic: 4, type: 'mcq', short: 'The note that wants to rise',
    stem: 'Over a C drone you sing a note that feels as if it must move up to C. Which degree is it most likely to be?',
    opts: [
      { t: '7 (B), the leading tone', ok: true },
      { t: '2 (D)', why: '2 is tense, but it leans <em>down</em> to 1.' },
      { t: '4 (F)', why: '4 leans down to 3, not up to 1.' },
      { t: '5 (G)', why: '5 is stable — it is part of the tonic chord, so it does not need to move.' }
    ] },
  { id: 'q6', topic: 2, type: 'numeric', short: 'Frets to double the frequency',
    stem: 'Every fret multiplies the frequency by the same ratio. After how many frets has the frequency doubled?',
    answer: 12, tol: 0,
    why: 'Each fret is ×2<sup>1/12</sup>, so 12 frets give ×2: <strong>12</strong>, the octave. That is why fret 12 is the open string again.' },
  { id: 'q7', topic: 3, type: 'classify', short: 'Notes in D major',
    stem: 'Is each note in the D major scale?',
    cats: ['In D major', 'Not in D major'],
    rows: [
      { t: 'F♯', cat: 'In D major' },
      { t: 'F', cat: 'Not in D major' },
      { t: 'C♯', cat: 'In D major' },
      { t: 'G', cat: 'In D major' },
      { t: 'G♯', cat: 'Not in D major' }
    ],
    why: 'D major is D E F♯ G A B C♯. F natural and G♯ are each one fret away from a scale note, which is why they are easy to mix up.' },
  { id: 'q8', topic: 2, type: 'mcq', short: 'The octave shape from G',
    stem: 'G is at string 6, fret 3. Where is the octave-shape G one octave up?',
    opts: [
      { t: 'String 4, fret 5', ok: true },
      { t: 'String 4, fret 6', why: 'The extra fret only applies when the shape crosses the B string. From string 6 to 4 it is two frets up.' },
      { t: 'String 5, fret 5', why: 'One string over and two frets up gives D, a 5th above G — not an octave.' },
      { t: 'String 4, fret 3', why: 'Same fret two strings over is F, not G. The shape moves up two frets.' }
    ] },
  { id: 'q9', topic: 1, type: 'mcq', short: 'Which pair has a note between',
    stem: 'Which pair of natural notes has a sharp/flat note between them?',
    opts: [
      { t: 'F and G', ok: true },
      { t: 'E and F', why: 'E–F is one of the two natural half steps — nothing sits between them.' },
      { t: 'B and C', why: 'B–C is the other natural half step. No black-key note between.' }
    ] },
  { id: 'q10', topic: 4, type: 'mcq', short: 'Degree 5 of E major',
    stem: 'What is degree 5 of E major?',
    opts: [
      { t: 'B', ok: true },
      { t: 'A', why: 'A is degree 4 of E major.' },
      { t: 'C♯', why: 'C♯ is degree 6.' },
      { t: 'G♯', why: 'G♯ is degree 3.' }
    ] }
];
