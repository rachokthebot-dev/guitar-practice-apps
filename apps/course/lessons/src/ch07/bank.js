'use strict';
/* =================================================================
 * THE ITEM BANK — Week 7
 * Distractors: making ii dominant or V major-7th, moving the wrong
 * guide tone, treating the pentatonic as "anything goes", and hearing
 * ii – V – I as IV – V – I.
 * ================================================================= */
var TOPICS = ['ii – V – I', 'Guide tones', 'Pentatonic targets', 'Hearing ii – V – I'];

var BANK = [
  { id: 'a1', home: 1, topic: 1, type: 'mcq', short: 'ii–V–I in B♭',
    stem: 'What is ii7 – V7 – Imaj7 in B♭ major?',
    opts: [
      { t: 'Cm7 – F7 – B♭maj7', ok: true },
      { t: 'C7 – F7 – B♭maj7', why: 'ii is a minor 7th chord: C E♭ G B♭. E natural is not in B♭ major.' },
      { t: 'Cm7 – Fmaj7 – B♭maj7', why: 'V is a dominant 7th: F A C E♭.' },
      { t: 'Cm7 – F7 – B♭7', why: 'I is a major 7th: B♭ D F A.' }
    ] },
  { id: 'a2', home: 1, topic: 1, type: 'mcq', short: 'Grips up five frets',
    stem: 'You play ii – V – I in C with movable grips, then move every grip up 5 frets. Which key are you in?',
    opts: [
      { t: 'F', ok: true },
      { t: 'G', why: 'G is 7 frets above C.' },
      { t: 'D', why: 'D is 2 frets above C.' },
      { t: 'E♭', why: 'E♭ is 3 frets above C.' }
    ] },
  { id: 'a3', home: 1, topic: 1, type: 'mcq', short: 'Dm7, root on 5',
    stem: 'Dm7 with its root on string 5 at fret 5 (strings 5-4-3-2): which frets?',
    opts: [
      { t: 'x 5 7 5 6 x', ok: true },
      { t: 'x 5 7 5 7 x', why: 'F♯ on string 2 (fret 7) is a major 3rd: D7.' },
      { t: 'x 5 7 6 7 x', why: 'C♯ and F♯: Dmaj7.' },
      { t: 'x 5 5 5 6 x', why: 'Fret 5 on string 4 is G, not the 5th (A at fret 7).' }
    ] },

  { id: 't1', home: 2, topic: 2, type: 'mcq', short: 'Where the 7th of ii goes',
    stem: 'In C, the 7th of Dm7 is C. Where does it go in G7?',
    opts: [
      { t: 'Down a half step to B, the 3rd of G7', ok: true },
      { t: 'It stays on C', why: 'C is not in G7 (G B D F). It falls a half step to B.' },
      { t: 'Up to D', why: 'D is G7’s 5th; the guide-tone line moves to the nearest 3rd or 7th.' },
      { t: 'Down to A', why: 'A is not in G7.' }
    ] },
  { id: 't2', home: 2, topic: 2, type: 'mcq', short: 'The two guide tones',
    stem: 'Which two chord tones decide a seventh chord’s quality?',
    opts: [
      { t: 'The 3rd and the 7th', ok: true },
      { t: 'The root and the 5th', why: 'The root and 5th are the same in Cmaj7, C7 and Cm7 — they cannot tell them apart.' },
      { t: 'The root and the 3rd', why: 'The 3rd matters, but without the 7th you cannot tell maj7 from 7.' },
      { t: 'The 5th and the 7th', why: 'The 5th rarely changes the chord type; the 3rd does.' }
    ] },
  { id: 't3', home: 2, topic: 2, type: 'mcq', short: 'A guide-tone line in F',
    stem: 'In F, follow the 3rd of ii7 → the 7th of V7 → the 3rd of Imaj7.',
    opts: [
      { t: 'B♭ → B♭ → A', ok: true },
      { t: 'B♭ → A → A', why: 'That is the other line’s shape. B♭ (3rd of Gm7) is also the 7th of C7, so it holds first.' },
      { t: 'A → B♭ → A', why: 'The 3rd of Gm7 is B♭, not A.' },
      { t: 'G → C → F', why: 'Those are the roots, not the guide tones.' }
    ] },

  { id: 'p1', home: 3, topic: 3, type: 'mcq', short: 'C major pentatonic',
    stem: 'Which notes make the C major pentatonic?',
    opts: [
      { t: 'C D E G A', ok: true },
      { t: 'C D E F G', why: 'F is the 4th degree, which the pentatonic leaves out; A is missing.' },
      { t: 'C E G B', why: 'That is Cmaj7, a chord.' },
      { t: 'C D F G A', why: 'That set has F and no E — it is the F major pentatonic.' }
    ] },
  { id: 'p2', home: 3, topic: 3, type: 'mcq', short: 'Targets over G7 in C',
    stem: 'Over G7 in the key of C, which notes of the C major pentatonic are chord tones?',
    opts: [
      { t: 'G and D', ok: true },
      { t: 'C and E', why: 'Those are chord tones of Cmaj7, not G7.' },
      { t: 'A and E', why: 'Neither A nor E is in G7 (G B D F).' },
      { t: 'All five', why: 'Only notes in both the pentatonic and G B D F count: G and D.' }
    ] },
  { id: 'p3', home: 3, topic: 3, type: 'mcq', short: 'Why the pentatonic rarely clashes',
    stem: 'Why does the major pentatonic of the key rarely clash over ii – V – I?',
    opts: [
      { t: 'It leaves out the 4th and 7th degrees, the notes most likely to rub', ok: true },
      { t: 'It contains every chord tone of every chord', why: 'It does not: B and F, for example, are missing in C.' },
      { t: 'Because pentatonics are always in tune', why: 'Tuning is not the issue; the missing half steps are.' },
      { t: 'It does clash, so avoid it', why: 'It is one of the most used soloing sounds over these changes.' }
    ] },

  { id: 'h1', home: 4, topic: 4, type: 'mcq', short: 'Bass 2–5–1',
    stem: 'The bass goes 2 → 5 → 1 and the chords sound m7 → 7 → maj7. What is it?',
    opts: [
      { t: 'ii – V – I', ok: true },
      { t: 'IV – V – I', why: 'IV would put the bass on 4 and sound major.' },
      { t: 'vi – ii – V', why: 'That bass goes 6 → 2 → 5.' },
      { t: 'I – IV – V', why: 'That starts at home.' }
    ] },
  { id: 'h2', home: 4, topic: 4, type: 'mcq', short: 'The middle chord',
    stem: 'In ii – V – I, what kind of chord is the middle one?',
    opts: [
      { t: 'A dominant 7th', ok: true },
      { t: 'A major 7th', why: 'Only I and IV are major 7ths.' },
      { t: 'A minor 7th', why: 'The minor 7th is ii.' },
      { t: 'A half-diminished chord', why: 'That is vii.' }
    ] },
  { id: 'h3', home: 4, topic: 1, type: 'mcq', short: 'Review: V7 in A',
    stem: 'Review: what is V7 in A major?',
    opts: [
      { t: 'E7', ok: true },
      { t: 'Emaj7', why: 'V is a dominant 7th: E G♯ B D.' },
      { t: 'Em7', why: 'The triad on E in A major is major.' },
      { t: 'D7', why: 'D is IV in A.' }
    ] }
];

var QUIZ = [
  { id: 'q1', topic: 1, type: 'mcq', short: 'ii–V–I in G',
    stem: 'What is ii7 – V7 – Imaj7 in G?',
    opts: [
      { t: 'Am7 – D7 – Gmaj7', ok: true },
      { t: 'A7 – D7 – Gmaj7', why: 'ii is minor: A C E G.' },
      { t: 'Am7 – Dmaj7 – Gmaj7', why: 'V is a dominant 7th: D F♯ A C.' },
      { t: 'Am7 – D7 – G7', why: 'I is a major 7th: G B D F♯.' }
    ] },
  { id: 'q2', topic: 1, type: 'mcq', short: 'ii–V–I in D',
    stem: 'What is ii7 – V7 – Imaj7 in D?',
    opts: [
      { t: 'Em7 – A7 – Dmaj7', ok: true },
      { t: 'E7 – A7 – Dmaj7', why: 'ii is minor: E G B D.' },
      { t: 'Em7 – A7 – D7', why: 'I is a major 7th.' },
      { t: 'F♯m7 – A7 – Dmaj7', why: 'F♯m7 is iii7.' }
    ] },
  { id: 'q3', topic: 2, type: 'numeric', short: 'Total guide-tone movement',
    stem: 'Across ii7 – V7 – Imaj7, how many semitones do the two guide-tone lines move in total?',
    answer: 2, tol: 0,
    why: 'Each line has one half step and one held note: <strong>2</strong> semitones in all. That economy is why the progression sounds so smooth.' },
  { id: 'q4', topic: 2, type: 'mcq', short: 'The 7th of Am7, in G',
    stem: 'In G, where does the 7th of Am7 (G) go in D7?',
    opts: [
      { t: 'Down a half step to F♯, the 3rd of D7', ok: true },
      { t: 'It stays on G', why: 'G is not in D7 (D F♯ A C).' },
      { t: 'Up to A', why: 'A is D7’s 5th, not a guide tone.' },
      { t: 'Down to E', why: 'E is not in D7.' }
    ] },
  { id: 'q5', topic: 3, type: 'mcq', short: 'Targets over Cmaj7',
    stem: 'Over Cmaj7, which notes of the C major pentatonic are chord tones?',
    opts: [
      { t: 'C, E and G', ok: true },
      { t: 'D and A', why: 'D and A are not in Cmaj7 (C E G B).' },
      { t: 'G and D', why: 'Those are the targets over G7.' },
      { t: 'All five', why: 'D and A are not chord tones of Cmaj7.' }
    ] },
  { id: 'q6', topic: 3, type: 'mcq', short: 'Relative minor pentatonic',
    stem: 'Which minor pentatonic has the same five notes as C major pentatonic?',
    opts: [
      { t: 'A minor pentatonic', ok: true },
      { t: 'C minor pentatonic', why: 'C minor pentatonic is C E♭ F G B♭ — different notes.' },
      { t: 'E minor pentatonic', why: 'E minor pentatonic is E G A B D.' },
      { t: 'G minor pentatonic', why: 'G minor pentatonic is G B♭ C D F.' }
    ] },
  { id: 'q7', topic: 3, type: 'mcq', short: 'Following the changes',
    stem: 'What makes a pentatonic solo follow ii – V – I instead of ignoring it?',
    opts: [
      { t: 'Timing phrases to land on each chord’s tones as it arrives', ok: true },
      { t: 'Playing the scale up and down evenly', why: 'That fits, but it does not respond to the chords.' },
      { t: 'Playing faster on the V chord', why: 'Speed does not show the harmony; target notes do.' },
      { t: 'Avoiding the root of each chord', why: 'Roots are fine targets; the point is landing on any chord tone.' }
    ] },
  { id: 'q8', topic: 4, type: 'classify', short: 'Which chord is it',
    stem: 'In a ii – V – I, which chord matches each description?',
    cats: ['ii', 'V', 'I'],
    rows: [ { t: 'Minor 7th, bass on degree 2', cat: 'ii' }, { t: 'Dominant 7th, bass on degree 5', cat: 'V' }, { t: 'Major 7th, bass on degree 1', cat: 'I' } ],
    why: 'ii7 is minor, V7 dominant, Imaj7 major — and the bass rises a 4th each time.' },
  { id: 'q9', topic: 1, type: 'mcq', short: 'Review: Cmaj7, root on 5',
    stem: 'Review: Cmaj7 with the root on string 5 at fret 3 (strings 5-4-3-2)?',
    opts: [
      { t: 'x 3 5 4 5 x', ok: true },
      { t: 'x 3 5 3 5 x', why: 'B♭ on string 3 (fret 3) makes it C7.' },
      { t: 'x 3 5 3 4 x', why: 'B♭ and E♭: Cm7.' },
      { t: 'x 3 2 0 1 0', why: 'That is the open C chord — no 7th.' }
    ] },
  { id: 'q10', topic: 4, type: 'mcq', short: 'Review: dominant top note',
    stem: 'Review: in a dominant 7th chord, how far below the root above is the 7th?',
    opts: [
      { t: 'A whole step', ok: true },
      { t: 'A half step', why: 'A half step below is the major 7th.' },
      { t: 'A minor 3rd', why: 'That would be a 6th.' },
      { t: 'It is the same note', why: 'Then it would be the root.' }
    ] }
];
