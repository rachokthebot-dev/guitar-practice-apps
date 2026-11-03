'use strict';
/* =================================================================
 * THE ITEM BANK — Week 11
 * Distractors: building the dominant a 4th up instead of a 5th, using
 * a major 7th, naming a secondary dominant by its root instead of its
 * target, and storing licks as frets.
 * ================================================================= */
var TOPICS = ['V of V', 'Secondary dominants', 'Licks in any key', 'Hearing them'];

var BANK = [
  { id: 'v1', home: 1, topic: 1, type: 'mcq', short: 'V of V in C',
    stem: 'What is V7/V in C major?',
    opts: [
      { t: 'D7', ok: true },
      { t: 'Dm7', why: 'Dm7 is the diatonic ii7. The secondary dominant raises its 3rd to F♯.' },
      { t: 'G7', why: 'G7 is the V7 itself, not its dominant.' },
      { t: 'Dmaj7', why: 'A secondary dominant is a dominant 7th, with C natural, not C♯.' }
    ] },
  { id: 'v2', home: 1, topic: 1, type: 'mcq', short: 'The outside note in D7',
    stem: 'In C major, which note of D7 is not in the key?',
    opts: [
      { t: 'F♯', ok: true },
      { t: 'D', why: 'D is in C major.' },
      { t: 'C', why: 'C is in C major — it is D7’s 7th.' },
      { t: 'A', why: 'A is in C major.' }
    ] },
  { id: 'v3', home: 1, topic: 1, type: 'mcq', short: 'Where to build it',
    stem: 'To build the secondary dominant of a target chord, start from…',
    opts: [
      { t: 'A perfect 5th above the target’s root', ok: true },
      { t: 'A perfect 4th above the target’s root', why: 'A 4th up gives the target’s IV, not its V.' },
      { t: 'A half step below the target’s root', why: 'That note is the dominant’s 3rd, not its root.' },
      { t: 'The tonic of the key', why: 'That only works when the target is IV.' }
    ] },

  { id: 's1', home: 2, topic: 2, type: 'mcq', short: 'V7/vi in C',
    stem: 'What is V7/vi in C major?',
    opts: [
      { t: 'E7', ok: true },
      { t: 'Em7', why: 'Em7 is the diatonic iii7. V7/vi needs G♯, the leading tone of A minor.' },
      { t: 'A7', why: 'A7 is V7/ii.' },
      { t: 'G7', why: 'G7 leads to C, not Am.' }
    ] },
  { id: 's2', home: 2, topic: 2, type: 'mcq', short: 'V7/ii in G',
    stem: 'What is V7/ii in G major?',
    opts: [
      { t: 'E7, resolving to Am', ok: true },
      { t: 'A7, resolving to D', why: 'That is V7/V in G.' },
      { t: 'D7, resolving to G', why: 'That is the ordinary V7 – I.' },
      { t: 'B7, resolving to Em', why: 'That is V7/vi in G.' }
    ] },
  { id: 's3', home: 2, topic: 2, type: 'mcq', short: 'Naming E7 in C',
    stem: 'In C major, E7 → Am. How is E7 best written?',
    opts: [
      { t: 'V7/vi', ok: true },
      { t: 'III', why: 'That names it by its root and hides its job, which is to lead to vi.' },
      { t: 'iii7', why: 'iii7 is Em7, the diatonic chord.' },
      { t: '♭VII', why: '♭VII in C is B♭.' }
    ] },

  { id: 'k1', home: 3, topic: 3, type: 'mcq', short: 'Storing a lick',
    stem: 'Why store a lick as degrees rather than frets?',
    opts: [
      { t: 'So it can be played in any key', ok: true },
      { t: 'Because frets are hard to remember', why: 'Frets are fine to remember; they only work in one key.' },
      { t: 'Because degrees sound better', why: 'The sound is the same; degrees make it portable.' },
      { t: 'To avoid using the guitar', why: 'You still play it — in more places.' }
    ] },
  { id: 'k2', home: 3, topic: 3, type: 'mcq', short: 'Pentatonic climb in A',
    stem: 'The lick 1 2 3 5 6 1 in A major is…',
    opts: [
      { t: 'A B C♯ E F♯ A', ok: true },
      { t: 'A B C E F A', why: 'A major has C♯ and F♯.' },
      { t: 'A B C♯ D E A', why: 'That uses 4 and 5, not 5 and 6.' },
      { t: 'G A B D E G', why: 'That is the same lick in G.' }
    ] },
  { id: 'k3', home: 3, topic: 4, type: 'mcq', short: 'Review: borrowed ♭VII in A',
    stem: 'Review from Week 10: ♭VII in A major is…',
    opts: [
      { t: 'G major', ok: true },
      { t: 'G♯ diminished', why: 'That is the diatonic vii°.' },
      { t: 'G minor', why: '♭VII is major.' },
      { t: 'F major', why: 'F is ♭VI in A.' }
    ] },

  { id: 'h1', home: 4, topic: 4, type: 'mcq', short: 'Expected minor, heard major',
    stem: 'In C, where you expect Dm you hear D7, and then G. What was it?',
    opts: [
      { t: 'V7/V', ok: true },
      { t: 'A borrowed chord', why: 'Borrowed chords come from C minor; D7 needs F♯, which is not in C minor either.' },
      { t: 'A key change to D', why: 'It resolves to G and the song stays in C.' },
      { t: 'ii7', why: 'ii7 is minor: Dm7.' }
    ] },
  { id: 'h2', home: 4, topic: 4, type: 'mcq', short: 'The tell-tale motion',
    stem: 'What is the most reliable cue for a secondary dominant by ear?',
    opts: [
      { t: 'A note outside the key rising a half step into the next chord', ok: true },
      { t: 'The music suddenly getting louder', why: 'Dynamics are not harmony.' },
      { t: 'Any major chord', why: 'I, IV and V are major too.' },
      { t: 'A minor chord', why: 'Secondary dominants are dominant 7ths, never minor.' }
    ] },
  { id: 'h3', home: 4, topic: 2, type: 'mcq', short: 'V7/IV in F',
    stem: 'What is V7/IV in F major?',
    opts: [
      { t: 'F7, resolving to B♭', ok: true },
      { t: 'C7, resolving to F', why: 'That is the ordinary V7 – I.' },
      { t: 'B♭7, resolving to E♭', why: 'E♭ is not IV of F.' },
      { t: 'Fmaj7, resolving to B♭', why: 'A secondary dominant is a dominant 7th: F A C E♭.' }
    ] }
];

var QUIZ = [
  { id: 'q1', topic: 1, type: 'mcq', short: 'V7/V in G',
    stem: 'What is V7/V in G major?',
    opts: [
      { t: 'A7', ok: true },
      { t: 'Am7', why: 'Am7 is ii7. V7/V needs C♯.' },
      { t: 'D7', why: 'D7 is V7 of G itself.' },
      { t: 'E7', why: 'E7 is V7/ii in G.' }
    ] },
  { id: 'q2', topic: 1, type: 'mcq', short: 'Spell D7',
    stem: 'Spell D7.',
    opts: [
      { t: 'D F♯ A C', ok: true },
      { t: 'D F A C', why: 'That is Dm7.' },
      { t: 'D F♯ A C♯', why: 'That is Dmaj7.' },
      { t: 'D F♯ A', why: 'That is the D triad — no 7th.' }
    ] },
  { id: 'q3', topic: 2, type: 'mcq', short: 'V7/vi in D',
    stem: 'What is V7/vi in D major?',
    opts: [
      { t: 'F♯7, resolving to Bm', ok: true },
      { t: 'B7, resolving to Em', why: 'Em is ii in D, so B7 is V7/ii. V7/vi leads to Bm.' },
      { t: 'A7, resolving to D', why: 'That is V7 – I.' },
      { t: 'C♯7, resolving to F♯m', why: 'That is V7/iii in D.' }
    ] },
  { id: 'q4', topic: 2, type: 'classify', short: 'Which target',
    stem: 'In C major, where does each chord lead?',
    cats: ['Dm', 'Em', 'F', 'G', 'Am'],
    rows: [ { t: 'A7', cat: 'Dm' }, { t: 'B7', cat: 'Em' }, { t: 'C7', cat: 'F' }, { t: 'D7', cat: 'G' }, { t: 'E7', cat: 'Am' } ],
    why: 'Each dominant 7th resolves down a perfect 5th: A→D, B→E, C→F, D→G, E→A.' },
  { id: 'q5', topic: 3, type: 'mcq', short: 'Land on the 3rd in C',
    stem: 'The lick 5 6 1 2 3 in C is…',
    opts: [
      { t: 'G A C D E', ok: true },
      { t: 'G A B C D', why: 'That is 5 6 7 1 2.' },
      { t: 'D E G A B', why: 'That is the lick in G.' },
      { t: 'E F G A B', why: 'That starts on degree 3.' }
    ] },
  { id: 'q6', topic: 3, type: 'mcq', short: 'Learning with LickBank',
    stem: 'After clipping a lick in LickBank, what comes next?',
    opts: [
      { t: 'Sing it, then work out its degrees against the key', ok: true },
      { t: 'Copy the frets from a video', why: 'That stores it as frets — one key only.' },
      { t: 'Play it as fast as possible', why: 'Speed comes after it is in your ear and in three keys.' },
      { t: 'File it away for later', why: 'Use it the same day, or it fades.' }
    ] },
  { id: 'q7', topic: 4, type: 'mcq', short: 'C7 in C',
    stem: 'In C major, a C7 chord appears and moves to F. What is it doing?',
    opts: [
      { t: 'Acting as V7/IV — B♭ pulls the ear toward F', ok: true },
      { t: 'Ending the song on I', why: 'The B♭ makes it a dominant that leads away to F.' },
      { t: 'It is a borrowed ♭VII', why: '♭VII in C is B♭ major, not C7.' },
      { t: 'It is a mistake', why: 'It is one of the most common secondary dominants.' }
    ] },
  { id: 'q8', topic: 4, type: 'mcq', short: 'Where the leading tone goes',
    stem: 'In E7 → Am, where does G♯ go?',
    opts: [
      { t: 'Up a half step to A', ok: true },
      { t: 'Down a half step to G', why: 'G is not in Am; the leading tone resolves up.' },
      { t: 'It stays', why: 'G♯ is not in Am.' },
      { t: 'Down to E', why: 'E is the 5th of Am, but G♯ is the leading tone of A and rises.' }
    ] },
  { id: 'q9', topic: 1, type: 'numeric', short: 'Semitones from F♯ to G',
    stem: 'How many semitones does F♯ (the 3rd of D7) move up to reach G?',
    answer: 1, tol: 0,
    why: '<strong>1</strong> — a half step, the same pull as the leading tone of any key.' },
  { id: 'q10', topic: 2, type: 'mcq', short: 'Review: iv in G',
    stem: 'Review from Week 10: iv in G major is…',
    opts: [
      { t: 'C minor', ok: true },
      { t: 'C major', why: 'That is the diatonic IV.' },
      { t: 'D minor', why: 'D is degree 5.' },
      { t: 'B♭ major', why: 'B♭ is ♭III in G.' }
    ] }
];
