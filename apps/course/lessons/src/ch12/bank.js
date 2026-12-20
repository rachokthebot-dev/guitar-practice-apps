'use strict';
/* =================================================================
 * THE ITEM BANK — Week 12
 * Distractors: landing on approach notes, running scales without
 * targets, filling every beat, and — in the final quiz — the classic
 * traps from across the course.
 * ================================================================= */
var TOPICS = ['Target notes', 'Approach notes', 'Phrasing', 'The whole course'];

var BANK = [
  { id: 't1', home: 1, topic: 1, type: 'mcq', short: 'What to land on',
    stem: 'Which chord tones make the strongest targets for following the changes?',
    opts: [
      { t: 'The 3rd and the 7th', ok: true },
      { t: 'The root and the 5th', why: 'They are safe, but they do not show the chord’s quality.' },
      { t: 'Any scale note', why: 'Any scale note fits; the 3rd and 7th show which chord you are on.' },
      { t: 'The highest note available', why: 'Register does not follow the harmony.' }
    ] },
  { id: 't2', home: 1, topic: 1, type: 'mcq', short: 'From E to Am7',
    stem: 'Your line is on E (3rd of Cmaj7). Am7 comes next; its 3rd is C and its 7th is G. Which is nearer?',
    opts: [
      { t: 'G — three semitones up', ok: true },
      { t: 'C — four semitones down', why: 'Four is further than three.' },
      { t: 'E — it is in Am7', why: 'E is Am7’s 5th: a chord tone, but not a 3rd or 7th.' },
      { t: 'A — the root', why: 'The root is not one of the two guide tones.' }
    ] },
  { id: 't3', home: 1, topic: 1, type: 'numeric', short: 'Line movement in ii–V–I',
    stem: 'A target line through Dm7 – G7 – Cmaj7 goes F – F – E. How many semitones does it move in total?',
    answer: 1, tol: 0,
    why: 'F to F is 0, F to E is 1: <strong>1</strong> semitone for the whole progression.' },

  { id: 'a1', home: 2, topic: 2, type: 'mcq', short: 'Half step below E',
    stem: 'In C, what is the chromatic approach note a half step below E?',
    opts: [
      { t: 'D♯', ok: true },
      { t: 'E♭', why: 'Same pitch, but an approach from below is spelled from the letter below (D), raised.' },
      { t: 'D', why: 'D is a whole step below E.' },
      { t: 'F', why: 'F is a half step above.' }
    ] },
  { id: 'a2', home: 2, topic: 2, type: 'mcq', short: 'An enclosure',
    stem: 'Which is an enclosure of G in C major?',
    opts: [
      { t: 'A – F♯ – G', ok: true },
      { t: 'F♯ – G – A', why: 'That passes through G and leaves it. An enclosure ends on the target.' },
      { t: 'A – G – F♯', why: 'That ends on the approach note.' },
      { t: 'G – A – G', why: 'That is a neighbour figure, starting on the target.' }
    ] },
  { id: 'a3', home: 2, topic: 2, type: 'mcq', short: 'Where the approach goes',
    stem: 'Where should a chromatic approach note fall in time?',
    opts: [
      { t: 'Just before the beat, with the target on the beat', ok: true },
      { t: 'On the beat, held', why: 'Holding the outside note on the beat sounds like a wrong note.' },
      { t: 'At the end of the phrase', why: 'Ending on it leaves the phrase unresolved.' },
      { t: 'Anywhere', why: 'Timing is what makes it sound intentional.' }
    ] },

  { id: 'p1', home: 3, topic: 3, type: 'mcq', short: 'Leaving space',
    stem: 'Why rest in the middle of a solo?',
    opts: [
      { t: 'Space shapes phrases so the listener hears ideas, not a stream', ok: true },
      { t: 'To rest your hand', why: 'A nice side effect; the musical reason is phrasing.' },
      { t: 'Because you ran out of notes', why: 'Rests are a choice, not a failure.' },
      { t: 'It is optional decoration', why: 'Space is one of the most important parts of phrasing.' }
    ] },
  { id: 'p2', home: 3, topic: 3, type: 'mcq', short: 'Call and response',
    stem: 'What is call and response in a solo?',
    opts: [
      { t: 'A short idea followed by a varied answer to it', ok: true },
      { t: 'Playing the melody, then the chords', why: 'That is accompaniment, not phrasing.' },
      { t: 'Alternating loud and soft notes', why: 'That is dynamics.' },
      { t: 'Repeating one phrase exactly', why: 'The response varies the call.' }
    ] },
  { id: 'p3', home: 3, topic: 4, type: 'mcq', short: 'Review: what rereading is',
    stem: 'Review from Chapter 0: which of these is retrieval practice?',
    opts: [
      { t: 'Spelling a chord from memory, then checking', ok: true },
      { t: 'Reading the chord chart again', why: 'Rereading feels fluent but builds weaker memory.' },
      { t: 'Watching a lesson twice', why: 'Rewatching is rereading.' },
      { t: 'Highlighting the hard parts', why: 'Highlighting marks the problem without practising the answer.' }
    ] },

  { id: 'r1', home: 4, topic: 4, type: 'mcq', short: 'Review: degree that rises',
    stem: 'Review: which degree pulls up to 1?',
    opts: [
      { t: '7', ok: true },
      { t: '2', why: '2 falls to 1.' },
      { t: '4', why: '4 falls to 3.' },
      { t: '6', why: '6 falls to 5.' }
    ] },
  { id: 'r2', home: 4, topic: 4, type: 'mcq', short: 'Review: V7 in E',
    stem: 'Review: what is V7 in E major?',
    opts: [
      { t: 'B7', ok: true },
      { t: 'Bmaj7', why: 'V is a dominant 7th: B D♯ F♯ A.' },
      { t: 'Bm7', why: 'The triad on B in E major is major.' },
      { t: 'A7', why: 'A is IV in E.' }
    ] },
  { id: 'r3', home: 4, topic: 4, type: 'mcq', short: 'Review: Mixolydian',
    stem: 'Review: Mixolydian is…',
    opts: [
      { t: 'Major with a lowered 7', ok: true },
      { t: 'Minor with a raised 6', why: 'That is Dorian.' },
      { t: 'Major with a raised 4', why: 'That is Lydian.' },
      { t: 'Minor with a lowered 2', why: 'That is Phrygian.' }
    ] }
];

var QUIZ = [
  { id: 'q1', topic: 1, type: 'mcq', short: 'Line through I–IV–V–I',
    stem: 'In C, a target line through Cmaj7 – Fmaj7 – G7 – Cmaj7 starting on E goes…',
    opts: [
      { t: 'E – E – F – E', ok: true },
      { t: 'E – A – B – E', why: 'Those are all 3rds, but the line jumps; E is the 7th of Fmaj7 and stays put.' },
      { t: 'C – F – G – C', why: 'Those are roots, not 3rds and 7ths.' },
      { t: 'E – F – G – E', why: 'G is the root of G7, not a guide tone.' }
    ] },
  { id: 'q2', topic: 2, type: 'mcq', short: 'Half step below C',
    stem: 'In C, what is the half step below the target C?',
    opts: [
      { t: 'B', ok: true },
      { t: 'B♭', why: 'B♭ is a whole step below C.' },
      { t: 'C♭', why: 'Same pitch as B, but spelled from the letter below C, which is B.' },
      { t: 'D♭', why: 'D♭ is above C.' }
    ] },
  { id: 'q3', topic: 3, type: 'mcq', short: 'Starting off the beat',
    stem: 'What does starting a phrase on the “and” of 1 do?',
    opts: [
      { t: 'It breaks the predictable on-the-beat pattern and adds forward motion', ok: true },
      { t: 'It puts you out of time', why: 'It is in time — just not on the downbeat.' },
      { t: 'It changes the key', why: 'Rhythm does not change the key.' },
      { t: 'Nothing; it sounds the same', why: 'Listeners hear the displacement immediately.' }
    ] },
  { id: 'q4', topic: 4, type: 'mcq', short: 'Fretboard',
    stem: 'From the whole course: what note is at string 4, fret 7?',
    opts: [
      { t: 'A', ok: true },
      { t: 'G', why: 'G is fret 5 on the D string.' },
      { t: 'B', why: 'B is fret 9.' },
      { t: 'A♯', why: 'A♯ is fret 8.' }
    ] },
  { id: 'q5', topic: 4, type: 'mcq', short: 'Chords of a key',
    stem: 'From the whole course: vii° in D major is…',
    opts: [
      { t: 'C♯°', ok: true },
      { t: 'C°', why: 'The 7th degree of D major is C♯.' },
      { t: 'C♯m', why: 'The chord on the 7th degree is diminished.' },
      { t: 'B°', why: 'B° belongs to C major.' }
    ] },
  { id: 'q6', topic: 4, type: 'mcq', short: 'Secondary dominant',
    stem: 'From the whole course: in G major, what is V7/V?',
    opts: [
      { t: 'A7', ok: true },
      { t: 'D7', why: 'D7 is V7 itself.' },
      { t: 'Am7', why: 'Am7 is ii7; V7/V needs C♯.' },
      { t: 'E7', why: 'E7 is V7/ii.' }
    ] },
  { id: 'q7', topic: 4, type: 'mcq', short: 'Borrowed chord',
    stem: 'From the whole course: ♭VI in C major is…',
    opts: [
      { t: 'A♭ major', ok: true },
      { t: 'A minor', why: 'Am is the diatonic vi.' },
      { t: 'A♭ minor', why: 'The chord on ♭6 in C minor is major.' },
      { t: 'B♭ major', why: 'B♭ is ♭VII.' }
    ] },
  { id: 'q8', topic: 4, type: 'classify', short: 'Which mode',
    stem: 'From the whole course: name each mode from its colour.',
    cats: ['Dorian', 'Mixolydian', 'Lydian', 'Phrygian'],
    rows: [ { t: 'major with ♯4', cat: 'Lydian' }, { t: 'minor with ♮6', cat: 'Dorian' }, { t: 'minor with ♭2', cat: 'Phrygian' }, { t: 'major with ♭7', cat: 'Mixolydian' } ],
    why: 'Lydian ♯4, Dorian ♮6, Phrygian ♭2, Mixolydian ♭7 — each one note away from plain major or minor.' },
  { id: 'q9', topic: 1, type: 'mcq', short: 'Why 3rds and 7ths',
    stem: 'Why does a line of 3rds and 7ths make the changes audible without chords?',
    opts: [
      { t: 'They are the notes that define each chord’s quality', ok: true },
      { t: 'They are always the highest notes', why: 'Register has nothing to do with it.' },
      { t: 'They are in every chord', why: 'Each chord has its own 3rd and 7th — that is the point.' },
      { t: 'They are the roots', why: 'The roots are what the bass plays.' }
    ] },
  { id: 'q10', topic: 4, type: 'mcq', short: 'After the course',
    stem: 'What keeps these skills from fading after the course?',
    opts: [
      { t: 'Continuing spaced reviews, weekly transcription and monthly tests', ok: true },
      { t: 'Rereading the lessons once a month', why: 'Rereading is the weakest option; retrieval and spacing keep skills alive.' },
      { t: 'Nothing — twelve weeks makes it permanent', why: 'Unpractised skills fade; spacing is what keeps them.' },
      { t: 'Practising only what is already easy', why: 'That feels good but trains nothing new.' }
    ] }
];
