'use strict';
/* =================================================================
 * THE ITEM BANK — Week 4
 * Distractors: making ii/vi major (letter-thinking), confusing the
 * functions, reading a bass move as the wrong numeral, and month-one
 * review traps that tend to come back.
 * ================================================================= */
var TOPICS = ['Numerals', 'Function', 'Bass & ear', 'Review: Weeks 1–3'];

var BANK = [
  { id: 'p1', home: 1, topic: 1, type: 'mcq', short: 'I–IV–V in D',
    stem: 'What is I – IV – V in D major?',
    opts: [
      { t: 'D – G – A', ok: true },
      { t: 'D – G – Am', why: 'V is major in every major key: A C♯ E. C natural is not in D major.' },
      { t: 'D – F♯m – A', why: 'F♯m is iii, not IV.' },
      { t: 'D – Em – A', why: 'Em is ii. IV is the chord on the 4th degree, G.' }
    ] },
  { id: 'p2', home: 1, topic: 1, type: 'mcq', short: 'vi in A major',
    stem: 'What is the vi chord in A major?',
    opts: [
      { t: 'F♯m', ok: true },
      { t: 'F♯', why: 'From the A major scale, F♯ A C♯ is minor. A♯ is not in the key.' },
      { t: 'C♯m', why: 'C♯m is iii.' },
      { t: 'D', why: 'D is IV.' }
    ] },
  { id: 'p3', home: 1, topic: 1, type: 'classify', short: 'Numerals in E major',
    stem: 'In E major, which numeral is each chord?',
    cats: ['I', 'V', 'vi', 'IV'],
    rows: [ { t: 'C♯m', cat: 'vi' }, { t: 'A', cat: 'IV' }, { t: 'E', cat: 'I' }, { t: 'B', cat: 'V' } ],
    why: 'E major is E F♯ G♯ A B C♯ D♯: A is degree 4, B degree 5, C♯ degree 6 (and its chord is minor).' },

  { id: 'f1', home: 2, topic: 2, type: 'mcq', short: 'Two predominant chords',
    stem: 'Which two chords are both predominant?',
    opts: [
      { t: 'ii and IV', ok: true },
      { t: 'IV and V', why: 'V is dominant, not predominant.' },
      { t: 'vi and I', why: 'Both are tonic chords.' },
      { t: 'V and vii°', why: 'Both are dominant chords.' }
    ] },
  { id: 'f2', home: 2, topic: 2, type: 'mcq', short: 'Why vi stands in for I',
    stem: 'Why can vi stand in for I?',
    opts: [
      { t: 'It shares two of its three notes with I', ok: true },
      { t: 'It has the same root as I', why: 'The roots are different: in C, A versus C.' },
      { t: 'Both are major chords', why: 'vi is minor in a major key.' },
      { t: 'vi is the dominant', why: 'The dominant is V.' }
    ] },
  { id: 'f3', home: 2, topic: 2, type: 'mcq', short: 'ii–V–I in F',
    stem: 'What is ii – V – I in F major?',
    opts: [
      { t: 'Gm – C – F', ok: true },
      { t: 'G – C – F', why: 'ii is minor: G B♭ D. B natural is not in F major.' },
      { t: 'Am – C – F', why: 'Am is iii in F.' },
      { t: 'Gm – D – F', why: 'V in F is C, the chord on the 5th degree.' }
    ] },

  { id: 'b1', home: 3, topic: 3, type: 'mcq', short: 'Bass up a 4th from I',
    stem: 'From I, the bass goes up a perfect 4th. Which chord is it most likely to be?',
    opts: [
      { t: 'IV', ok: true },
      { t: 'V', why: 'V is a 5th up (or a 4th down).' },
      { t: 'vi', why: 'vi is a minor 3rd down.' },
      { t: 'ii', why: 'ii is a whole step up.' }
    ] },
  { id: 'b2', home: 3, topic: 3, type: 'mcq', short: 'Bass degrees to numerals',
    stem: 'In a major key the bass plays degrees 1 – 5 – 6 – 4. How is the progression written?',
    opts: [
      { t: 'I – V – vi – IV', ok: true },
      { t: 'I – V – VI – IV', why: 'The chord on degree 6 is minor in a major key, so it is lower-case: vi.' },
      { t: 'i – v – vi – iv', why: 'Lower case means minor. I, IV and V are major in a major key.' },
      { t: 'I – IV – V – I', why: 'That bass line would be 1 – 4 – 5 – 1.' }
    ] },
  { id: 'b3', home: 3, topic: 3, type: 'mcq', short: 'Down a minor 3rd from home',
    stem: 'The bass drops a minor 3rd from home and the chord sounds darker. Which numeral?',
    opts: [
      { t: 'vi', ok: true },
      { t: 'IV', why: 'IV is a 4th up (or a 5th down) from home.' },
      { t: 'V', why: 'V is a 5th up (or a 4th down).' },
      { t: 'iii', why: 'iii is a major 3rd up from home.' }
    ] },

  { id: 'x1', home: 4, topic: 4, type: 'mcq', short: 'A fair comparison',
    stem: 'What makes the monthly exam a fair comparison with the baseline?',
    opts: [
      { t: 'The same tests under the same conditions', ok: true },
      { t: 'Practising the exam tasks the day before', why: 'That measures rehearsal of the test, not the skill.' },
      { t: 'Comparing with someone else’s video', why: 'Compare yourself with your own baseline only — people start in different places.' },
      { t: 'Going by how the month felt', why: 'Feelings mislead, especially after mixed practice. The recording does not.' }
    ] },
  { id: 'x2', home: 4, topic: 4, type: 'mcq', short: 'Review: string 5, fret 7',
    stem: 'Review from Week 1: what note is at string 5, fret 7?',
    opts: [
      { t: 'E', ok: true },
      { t: 'D', why: 'D is fret 5 on the A string.' },
      { t: 'F', why: 'F is fret 8.' },
      { t: 'E♭', why: 'E♭ is fret 6.' }
    ] },
  { id: 'x3', home: 4, topic: 4, type: 'mcq', short: 'Review: E major triad',
    stem: 'Review from Week 2: which is an E major triad?',
    opts: [
      { t: 'E G♯ B', ok: true },
      { t: 'E G B', why: 'G is a minor 3rd above E: that is E minor.' },
      { t: 'E A♭ B', why: 'Same pitches as E G♯ B, but A is three letters up — a 3rd must be two letters up.' },
      { t: 'E G♯ B♭', why: 'B♭ is a diminished 5th above E; with G♯ it is not a standard triad.' }
    ] }
];

var QUIZ = [
  { id: 'q1', topic: 1, type: 'mcq', short: 'vi–IV–I–V in C',
    stem: 'What is vi – IV – I – V in C major?',
    opts: [
      { t: 'Am – F – C – G', ok: true },
      { t: 'A – F – C – G', why: 'vi is minor: A C E.' },
      { t: 'Am – F – C – Gm', why: 'V is major in a major key: G B D.' },
      { t: 'Am – Dm – C – G', why: 'Dm is ii. IV is F.' }
    ] },
  { id: 'q2', topic: 1, type: 'mcq', short: 'IV in E major',
    stem: 'What is IV in E major?',
    opts: [
      { t: 'A', ok: true },
      { t: 'Am', why: 'IV is major: A C♯ E, using the key’s C♯.' },
      { t: 'B', why: 'B is V.' },
      { t: 'F♯m', why: 'F♯m is ii.' }
    ] },
  { id: 'q3', topic: 2, type: 'classify', short: 'Sort by function',
    stem: 'Sort each chord by its usual function in a major key.',
    cats: ['Tonic', 'Predominant', 'Dominant'],
    rows: [ { t: 'I', cat: 'Tonic' }, { t: 'IV', cat: 'Predominant' }, { t: 'V', cat: 'Dominant' }, { t: 'ii', cat: 'Predominant' }, { t: 'vii°', cat: 'Dominant' } ],
    why: 'Tonic chords rest (I, vi, iii); predominant chords move away (IV, ii); dominant chords pull home (V, vii°).' },
  { id: 'q4', topic: 2, type: 'mcq', short: 'V to vi',
    stem: 'What is V – vi, in place of the expected V – I, called?',
    opts: [
      { t: 'A deceptive cadence', ok: true },
      { t: 'A perfect (authentic) cadence', why: 'That is V – I.' },
      { t: 'A plagal cadence', why: 'Plagal is IV – I, the “amen” cadence.' },
      { t: 'A half cadence', why: 'A half cadence ends on V.' }
    ] },
  { id: 'q5', topic: 3, type: 'mcq', short: 'The bass of ii–V–I',
    stem: 'How does the bass move in ii – V – I?',
    opts: [
      { t: 'Up a 4th, then up a 4th (each the same as down a 5th)', ok: true },
      { t: 'Up a whole step, then up a whole step', why: 'In C that would be D – E – F♯. ii – V – I is D – G – C.' },
      { t: 'Down a 3rd, then up a step', why: 'That is not this progression’s bass line.' },
      { t: 'Up a 5th, then down a 2nd', why: 'D up a 5th is A, not G.' }
    ] },
  { id: 'q6', topic: 4, type: 'mcq', short: 'Review: two frets up',
    stem: 'Review from Week 2: on the next string (not across G–B), two frets up is which interval?',
    opts: [
      { t: 'A perfect 5th', ok: true },
      { t: 'A perfect 4th', why: 'The perfect 4th is the same fret on the next string.' },
      { t: 'A major 3rd', why: 'The major 3rd is one fret back.' },
      { t: 'An octave', why: 'The octave is two strings over.' }
    ] },
  { id: 'q7', topic: 4, type: 'mcq', short: 'Review: vii° in G',
    stem: 'Review from Week 3: what is vii° in G major?',
    opts: [
      { t: 'F♯°', ok: true },
      { t: 'F°', why: 'The 7th degree of G major is F♯, not F.' },
      { t: 'F♯m', why: 'The chord on the 7th degree is diminished: F♯ A C.' },
      { t: 'G°', why: 'G is degree 1, and its chord is G major.' }
    ] },
  { id: 'q8', topic: 4, type: 'mcq', short: 'Review: 1st inversion bass',
    stem: 'Review from Week 3: in 1st inversion, which chord tone is in the bass?',
    opts: [
      { t: 'The 3rd', ok: true },
      { t: 'The root', why: 'Root in the bass is root position.' },
      { t: 'The 5th', why: '5th in the bass is 2nd inversion.' }
    ] },
  { id: 'q9', topic: 1, type: 'mcq', short: 'Which key',
    stem: 'G – D – Em – C is I – V – vi – IV in which key?',
    opts: [
      { t: 'G major', ok: true },
      { t: 'D major', why: 'In D the same numerals are D – A – Bm – G.' },
      { t: 'C major', why: 'In C they are C – G – Am – F.' },
      { t: 'E minor', why: 'Em is vi here, not the key. In a major-key reading, I is G.' }
    ] },
  { id: 'q10', topic: 3, type: 'mcq', short: 'Bass of I–IV–V–I in A',
    stem: 'What are the bass notes of I – IV – V – I in A major?',
    opts: [
      { t: 'A – D – E – A', ok: true },
      { t: 'A – C♯ – E – A', why: 'Those are the notes of the A chord itself, not the roots of I, IV and V.' },
      { t: 'A – B – C♯ – A', why: 'Those are degrees 1, 2 and 3.' },
      { t: 'A – D – E♭ – A', why: 'Degree 5 of A major is E. E♭ is not in the key.' }
    ] }
];
