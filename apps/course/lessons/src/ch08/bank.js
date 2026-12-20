'use strict';
/* =================================================================
 * THE ITEM BANK — Week 8
 * Distractors: hunting notes on the guitar, guessing each note from
 * scratch, expecting leaps, and forgetting the chord under the melody.
 * ================================================================= */
var TOPICS = ['Dictation method', 'Steps & contour', 'Bass and melody', 'Review: Weeks 5–7'];

var BANK = [
  { id: 'm1', home: 1, topic: 1, type: 'mcq', short: 'Before writing a melody',
    stem: 'What should you be able to do before you try to write a melody down?',
    opts: [
      { t: 'Sing it back from memory', ok: true },
      { t: 'Play it on the guitar', why: 'Playing comes after. If you cannot sing it, loop a shorter piece until you can.' },
      { t: 'Know the song’s title', why: 'The title does not help you hear degrees.' },
      { t: 'Find the chords online', why: 'Chords help later, but the melody has to be in your ear first.' }
    ] },
  { id: 'm2', home: 1, topic: 1, type: 'mcq', short: 'The one note to name first',
    stem: 'Which note do you identify first, by singing to home?',
    opts: [
      { t: 'The first note of the phrase', ok: true },
      { t: 'The highest note', why: 'The highest note is easy to notice but tells you less; start where the phrase starts.' },
      { t: 'Every note, one at a time, from scratch', why: 'After the first, follow the contour from note to note instead of starting over.' },
      { t: 'The last note', why: 'The last note often is home, which helps check — but you write from the beginning.' }
    ] },
  { id: 'm3', home: 1, topic: 1, type: 'mcq', short: 'Why not hunt on the guitar',
    stem: 'Why not find a melody’s notes by trying frets until it sounds right?',
    opts: [
      { t: 'It trains your fingers to search, not your ear to hear degrees', ok: true },
      { t: 'It is too slow to ever work', why: 'It does work, eventually — it just skips the skill this week is building.' },
      { t: 'The guitar is usually out of tune', why: 'Tuning is not the problem.' },
      { t: 'Melodies are never on the guitar', why: 'They are; the guitar is the check, not the method.' }
    ] },

  { id: 'c1', home: 2, topic: 2, type: 'mcq', short: 'How melodies mostly move',
    stem: 'How do most melodies mostly move?',
    opts: [
      { t: 'By step and by repeating notes', ok: true },
      { t: 'By large leaps', why: 'Leaps happen, but steps and repeats dominate — Ode to Joy has no leap at all in its first phrase.' },
      { t: 'Only on chord tones', why: 'Passing notes between chord tones are common.' },
      { t: 'Up the scale and back down', why: 'That is an exercise, not a typical melody.' }
    ] },
  { id: 'c2', home: 2, topic: 2, type: 'mcq', short: 'Ode to Joy in G',
    stem: 'Ode to Joy starts 3 3 4 5. In G major, which notes are those?',
    opts: [
      { t: 'B B C D', ok: true },
      { t: 'E E F G', why: 'That is the key of C. In G, degree 3 is B.' },
      { t: 'B B C♯ D', why: 'The 4th degree of G major is C natural.' },
      { t: 'G G A B', why: 'Those are degrees 1 1 2 3.' }
    ] },
  { id: 'c3', home: 2, topic: 2, type: 'numeric', short: 'Twinkle’s one skip',
    stem: 'Twinkle, Twinkle begins 1 1 5. How many scale steps is the skip from 1 up to 5?',
    answer: 4, tol: 0,
    why: '1 → 2 → 3 → 4 → 5 is <strong>4</strong> steps — the leap of a 5th that makes the tune recognisable.' },

  { id: 'b1', home: 3, topic: 3, type: 'mcq', short: 'Which pass first',
    stem: 'In a two-pass transcription, which comes first?',
    opts: [
      { t: 'The bass, to get the chords', ok: true },
      { t: 'The melody', why: 'Possible, but the chords make the melody much easier — so they come first.' },
      { t: 'The drums', why: 'Rhythm matters, but this method is about pitches.' },
      { t: 'The lyrics', why: 'Lyrics do not tell you degrees.' }
    ] },
  { id: 'b2', home: 3, topic: 3, type: 'mcq', short: 'Downbeat over IV',
    stem: 'A bar sits on the IV chord. Which degrees is a downbeat melody note most likely to be?',
    opts: [
      { t: '4, 6 or 1', ok: true },
      { t: '1, 3 or 5', why: 'Those are the tones of I. Over IV the chord tones are 4, 6 and 1.' },
      { t: '5, 7 or 2', why: 'Those are the tones of V.' },
      { t: 'Any of the seven equally', why: 'Strong beats favour chord tones — that is the shortcut.' }
    ] },
  { id: 'b3', home: 3, topic: 4, type: 'mcq', short: 'Review: G7, root on 6',
    stem: 'Review from Week 6: G7 with the root on string 6?',
    opts: [
      { t: '3 x 3 4 3 x', ok: true },
      { t: '3 x 4 4 3 x', why: 'That is Gmaj7.' },
      { t: '3 x 3 3 3 x', why: 'That is Gm7.' },
      { t: '3 2 0 0 0 3', why: 'That is the open G major chord — no 7th.' }
    ] },

  { id: 'r1', home: 4, topic: 4, type: 'mcq', short: 'Review: ii–V–I in F',
    stem: 'Review from Week 7: ii7 – V7 – Imaj7 in F?',
    opts: [
      { t: 'Gm7 – C7 – Fmaj7', ok: true },
      { t: 'G7 – C7 – Fmaj7', why: 'ii is minor.' },
      { t: 'Gm7 – Cmaj7 – Fmaj7', why: 'V is a dominant 7th.' },
      { t: 'Am7 – C7 – Fmaj7', why: 'Am7 is iii7.' }
    ] },
  { id: 'r2', home: 4, topic: 4, type: 'mcq', short: 'Review: CAGED order',
    stem: 'Review from Week 5: after the E shape, which shape comes next up the neck?',
    opts: [
      { t: 'The D shape', ok: true },
      { t: 'The C shape', why: 'C follows D.' },
      { t: 'The G shape', why: 'G comes before E.' },
      { t: 'The A shape', why: 'A follows C.' }
    ] },
  { id: 'r3', home: 4, topic: 4, type: 'mcq', short: 'Review: maj7 by ear',
    stem: 'Review from Week 6: a major triad with its top note a half step below the root above is…',
    opts: [
      { t: 'A major 7th chord', ok: true },
      { t: 'A dominant 7th chord', why: 'The dominant 7th sits a whole step below.' },
      { t: 'A minor 7th chord', why: 'The triad would be minor.' },
      { t: 'A major triad with a doubled root', why: 'Then the top note would be the root itself.' }
    ] }
];

var QUIZ = [
  { id: 'q1', topic: 1, type: 'mcq', short: 'Step 1 of the method',
    stem: 'What is the first step of melody dictation?',
    opts: [
      { t: 'Find home', ok: true },
      { t: 'Write the first note name', why: 'You cannot name a degree without home.' },
      { t: 'Find the first note on the guitar', why: 'The guitar is for checking at the end.' },
      { t: 'Count the notes', why: 'Counting does not help you hear them.' }
    ] },
  { id: 'q2', topic: 2, type: 'mcq', short: 'Mary in D',
    stem: 'Mary Had a Little Lamb starts 3 2 1 2 3 3 3. In D major?',
    opts: [
      { t: 'F♯ E D E F♯ F♯ F♯', ok: true },
      { t: 'E D C D E E E', why: 'That is the key of C.' },
      { t: 'F E D E F F F', why: 'The 3rd degree of D major is F♯.' },
      { t: 'A G F♯ G A A A', why: 'That starts on degree 5.' }
    ] },
  { id: 'q3', topic: 2, type: 'classify', short: 'Step, skip or repeat',
    stem: 'Classify each move between degrees.',
    cats: ['Step', 'Skip', 'Repeat'],
    rows: [ { t: '3 → 4', cat: 'Step' }, { t: '1 → 5', cat: 'Skip' }, { t: '2 → 2', cat: 'Repeat' }, { t: '5 → 3', cat: 'Skip' }, { t: '2 → 1', cat: 'Step' } ],
    why: 'Neighbouring degrees are steps; a gap of two or more degrees is a skip; the same degree is a repeat.' },
  { id: 'q4', topic: 3, type: 'mcq', short: 'Downbeat over V',
    stem: 'Over the V chord, which degrees is a downbeat melody note most likely to be?',
    opts: [
      { t: '5, 7 or 2', ok: true },
      { t: '1, 3 or 5', why: 'Those are the tones of I.' },
      { t: '4, 6 or 1', why: 'Those are the tones of IV.' },
      { t: '6, 1 or 3', why: 'Those are the tones of vi.' }
    ] },
  { id: 'q5', topic: 1, type: 'mcq', short: 'When you cannot sing it back',
    stem: 'You cannot sing a phrase back. What next?',
    opts: [
      { t: 'Loop a shorter piece of it until you can', ok: true },
      { t: 'Start writing anyway', why: 'Writing what you cannot recall is guessing.' },
      { t: 'Look the melody up', why: 'That skips the skill.' },
      { t: 'Move on to the next song', why: 'Shorter loops solve this almost every time.' }
    ] },
  { id: 'q6', topic: 4, type: 'mcq', short: 'Review: guide tones in G',
    stem: 'Review: in G, where does the 3rd of Am7 (C) go in D7?',
    opts: [
      { t: 'It stays: C is the 7th of D7', ok: true },
      { t: 'Down to B', why: 'B is not in D7 (D F♯ A C).' },
      { t: 'Up to D', why: 'D is the root of D7, not a guide tone.' },
      { t: 'Down to A', why: 'A is the 5th of D7.' }
    ] },
  { id: 'q7', topic: 4, type: 'mcq', short: 'Review: scale around a shape',
    stem: 'Review from Week 5: in a scale position, the filled dots mark…',
    opts: [
      { t: 'The chord tones', ok: true },
      { t: 'The notes to avoid', why: 'They are the strongest notes to land on.' },
      { t: 'Notes outside the key', why: 'Every note in the window is in the key.' },
      { t: 'The pentatonic only', why: 'They mark 1, 3 and 5.' }
    ] },
  { id: 'q8', topic: 3, type: 'mcq', short: 'Why bass first',
    stem: 'Why transcribe the bass before the melody?',
    opts: [
      { t: 'The chords narrow down which melody notes are likely', ok: true },
      { t: 'The bass is always louder', why: 'Often it is not; the reason is what it tells you.' },
      { t: 'Melodies have no relation to the chords', why: 'Strong-beat melody notes are usually chord tones.' },
      { t: 'It is quicker to finish', why: 'The point is accuracy, not speed.' }
    ] },
  { id: 'q9', topic: 2, type: 'numeric', short: 'Steps in Frère Jacques',
    stem: 'Frère Jacques begins 1 2 3 1. How many of its three moves are steps?',
    answer: 2, tol: 0,
    why: '1 → 2 and 2 → 3 are steps; 3 → 1 is a skip: <strong>2</strong>.' },
  { id: 'q10', topic: 4, type: 'mcq', short: 'Review: E shape of A',
    stem: 'Review from Week 5: where is the E shape of A major?',
    opts: [
      { t: 'Fret 5', ok: true },
      { t: 'Fret 0', why: 'That is the open A shape.' },
      { t: 'Fret 7', why: 'Fret 7 holds the D shape of A.' },
      { t: 'Fret 2', why: 'Fret 2 holds the G shape of A.' }
    ] }
];
