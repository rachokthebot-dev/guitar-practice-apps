'use strict';
/* =================================================================
 * THE ITEM BANK — Week 5
 * Distractors: treating CAGED shapes as fixed chords, losing the
 * order, misplacing a shape's root string, checking answers before
 * guessing, and reading a vi-first loop as I-first.
 * ================================================================= */
var TOPICS = ['CAGED shapes', 'Scale positions', 'Transcription method', 'Progressions by ear'];

var BANK = [
  { id: 'g1', home: 1, topic: 1, type: 'mcq', short: 'E shape up three frets',
    stem: 'The open E shape, moved up 3 frets with the open strings barred, is which chord?',
    opts: [
      { t: 'G major', ok: true },
      { t: 'E major', why: 'Moving the shape moves the chord. Its root, on string 6, is now at fret 3: G.' },
      { t: 'A major', why: 'A would be the E shape at fret 5.' },
      { t: 'F major', why: 'F is the E shape at fret 1.' }
    ] },
  { id: 'g2', home: 1, topic: 1, type: 'mcq', short: 'After the open C shape',
    stem: 'For a C chord, which shape comes next up the neck after the open C shape?',
    opts: [
      { t: 'The A shape, at fret 3', ok: true },
      { t: 'The G shape', why: 'G comes after A. The order is C → A → G → E → D.' },
      { t: 'The E shape', why: 'E comes fourth for C (fret 8).' },
      { t: 'The D shape', why: 'D is last for C, at fret 10.' }
    ] },
  { id: 'g3', home: 1, topic: 1, type: 'mcq', short: 'Root of the A shape',
    stem: 'Where is the lowest root of the A shape?',
    opts: [
      { t: 'String 5', ok: true },
      { t: 'String 6', why: 'The A shape does not use string 6. Roots on string 6 belong to the E and G shapes.' },
      { t: 'String 4', why: 'String 4 carries the root of the D shape.' },
      { t: 'String 1', why: 'String 1 holds the 5th (E) in the open A shape.' }
    ] },

  { id: 'b1', home: 2, topic: 2, type: 'mcq', short: 'What the filled dots are',
    stem: 'In a scale position built around a chord shape, the filled dots (1, 3 and 5) are…',
    opts: [
      { t: 'Chord tones — strong notes to land on', ok: true },
      { t: 'Passing notes to avoid', why: 'The passing notes are the open circles between them.' },
      { t: 'The only notes you are allowed to play', why: 'All the scale notes are available; the chord tones are where phrases sound resolved.' },
      { t: 'Notes outside the key', why: 'Every dot in the window is in the key.' }
    ] },
  { id: 'b2', home: 2, topic: 2, type: 'mcq', short: 'Positions to cover the neck',
    stem: 'How many shape-based positions join up to cover the whole neck?',
    opts: [
      { t: 'Five', ok: true },
      { t: 'Seven', why: 'Seven is the number of scale degrees. The positions follow the five CAGED shapes.' },
      { t: 'Three', why: 'Three would leave gaps.' },
      { t: 'Twelve', why: 'Twelve is the number of frets before the pattern repeats.' }
    ] },
  { id: 'b3', home: 2, topic: 2, type: 'mcq', short: 'G major, E shape',
    stem: 'G major around the E shape sits at about which frets?',
    opts: [
      { t: '2–6', ok: true },
      { t: '7–11', why: 'The E-shape G has its root at fret 3 on string 6, so the window is around frets 2–6.' },
      { t: '0–4', why: 'That window holds the open G shape.' },
      { t: '10–14', why: 'That is too high for the E shape of G (fret 15 would be the octave).' }
    ] },

  { id: 't1', home: 3, topic: 3, type: 'mcq', short: 'When to check TheoryTab',
    stem: 'In Progression Detective, when do you look at a published analysis?',
    opts: [
      { t: 'After you have guessed the numerals and played them along with the record', ok: true },
      { t: 'Before you start, to know what to listen for', why: 'Then you are reading, not hearing. The guess does the learning, even when wrong.' },
      { t: 'Never', why: 'Checking afterwards is the feedback that makes the guess useful.' },
      { t: 'Instead of listening when the bass is hard to hear', why: 'Slow and loop the section first; check only after you have an answer.' }
    ] },
  { id: 't2', home: 3, topic: 3, type: 'mcq', short: 'Stems at a slow tempo',
    stem: 'In Shreddy you mute a stem with the tempo at 0.8×. What happens?',
    opts: [
      { t: 'The pitch shifts too — keep stems at 1.0×, or slow the full mix', ok: true },
      { t: 'Nothing changes except the stem goes quiet', why: 'In stems mode, tempo changes resample the audio, so pitch moves with speed.' },
      { t: 'The song speeds up', why: 'The tempo stays where you set it; it is the pitch that drifts.' },
      { t: 'The stem is deleted', why: 'Muting is reversible.' }
    ] },
  { id: 't3', home: 3, topic: 3, type: 'mcq', short: 'The first step',
    stem: 'What is the first step of Progression Detective?',
    opts: [
      { t: 'Find home — the note the song rests on', ok: true },
      { t: 'Write down the chord names', why: 'You cannot name chords reliably until you know the key.' },
      { t: 'Look the song up', why: 'That skips the listening.' },
      { t: 'Find the guitar part', why: 'The bass, not the guitar, leads to the numerals.' }
    ] },

  { id: 'p1', home: 4, topic: 4, type: 'mcq', short: 'Bass 6 4 1 5',
    stem: 'The bass plays degrees 6 – 4 – 1 – 5 and the chords sound minor, major, major, major. What is the progression?',
    opts: [
      { t: 'vi – IV – I – V', ok: true },
      { t: 'VI – IV – I – V', why: 'The chord on 6 is minor in a major key: lower-case vi.' },
      { t: 'vi – iv – I – V', why: 'iv would be minor, but the chord on 4 sounded major.' },
      { t: 'I – V – vi – IV', why: 'Same four chords, but this loop starts on vi.' }
    ] },
  { id: 'p2', home: 4, topic: 4, type: 'mcq', short: 'Same chords, new order',
    stem: 'What do I – V – vi – IV and vi – IV – I – V have in common?',
    opts: [
      { t: 'The same four chords in a different order', ok: true },
      { t: 'Nothing', why: 'They use exactly the same chords: I, IV, V and vi.' },
      { t: 'The same bass line', why: 'The bass follows the order, so it differs.' },
      { t: 'The same first chord', why: 'One starts on I, the other on vi.' }
    ] },
  { id: 'p3', home: 4, topic: 4, type: 'mcq', short: 'vi–IV–I–V in G',
    stem: 'What is vi – IV – I – V in G major?',
    opts: [
      { t: 'Em – C – G – D', ok: true },
      { t: 'E – C – G – D', why: 'vi is minor: E G B.' },
      { t: 'Em – Cm – G – D', why: 'IV is major: C E G.' },
      { t: 'Em – C – G – Dm', why: 'V is major: D F♯ A.' }
    ] }
];

var QUIZ = [
  { id: 'q1', topic: 1, type: 'mcq', short: 'A shape at fret 5',
    stem: 'The A shape with its root at fret 5 of string 5 is which chord?',
    opts: [
      { t: 'D major', ok: true },
      { t: 'A major', why: 'The open A shape has its root at fret 0. At fret 5 the root is D.' },
      { t: 'E major', why: 'E would be the A shape at fret 7.' },
      { t: 'C major', why: 'C is the A shape at fret 3.' }
    ] },
  { id: 'q2', topic: 1, type: 'mcq', short: 'Highest shape of C',
    stem: 'For C major, which shape sits highest below fret 12?',
    opts: [
      { t: 'D shape, at fret 10', ok: true },
      { t: 'E shape', why: 'The E shape of C is at fret 8, below the D shape.' },
      { t: 'G shape', why: 'The G shape of C is at fret 5.' },
      { t: 'A shape', why: 'The A shape of C is at fret 3.' }
    ] },
  { id: 'q3', topic: 1, type: 'classify', short: 'Root string of each shape',
    stem: 'Which string carries each shape’s lowest root?',
    cats: ['String 6', 'String 5', 'String 4'],
    rows: [ { t: 'E shape', cat: 'String 6' }, { t: 'A shape', cat: 'String 5' }, { t: 'D shape', cat: 'String 4' }, { t: 'C shape', cat: 'String 5' }, { t: 'G shape', cat: 'String 6' } ],
    why: 'Open E and G have their roots on string 6; open A and C on string 5; open D on string 4.' },
  { id: 'q4', topic: 2, type: 'mcq', short: 'Why build scales on shapes',
    stem: 'Why learn each scale position around a chord shape?',
    opts: [
      { t: 'The chord tones show where phrases can land', ok: true },
      { t: 'It means learning fewer notes', why: 'The scale has the same notes either way; the shape organises them.' },
      { t: 'It makes everything sound jazzy', why: 'The sound depends on what you play, not how you learned it.' },
      { t: 'It avoids the root', why: 'The root is the strongest landing note of all.' }
    ] },
  { id: 'q5', topic: 1, type: 'mcq', short: 'Order from the G shape',
    stem: 'Starting from the G shape, what order do the shapes come in going up the neck?',
    opts: [
      { t: 'G – E – D – C – A', ok: true },
      { t: 'G – A – C – D – E', why: 'That is alphabetical. The cycle is C A G E D, continued from G.' },
      { t: 'G – C – A – E – D', why: 'C follows D, not G.' },
      { t: 'G – D – E – A – C', why: 'E follows G directly.' }
    ] },
  { id: 'q6', topic: 3, type: 'mcq', short: 'Bass hard to hear',
    stem: 'You cannot hear a song’s bass clearly. What is the best next step?',
    opts: [
      { t: 'Loop the section slowed down, or isolate the bass', ok: true },
      { t: 'Look up the chords', why: 'That skips the listening the exercise exists for. Check only after guessing.' },
      { t: 'Guess the chords from the melody alone', why: 'The melody helps, but the bass gives the roots directly.' },
      { t: 'Choose a different song', why: 'Slowing and looping makes most bass lines clear.' }
    ] },
  { id: 'q7', topic: 4, type: 'mcq', short: 'I–vi–IV–V in D',
    stem: 'What is I – vi – IV – V in D major?',
    opts: [
      { t: 'D – Bm – G – A', ok: true },
      { t: 'D – B – G – A', why: 'vi is minor: B D F♯.' },
      { t: 'D – Bm – Gm – A', why: 'IV is major: G B D.' },
      { t: 'D – F♯m – G – A', why: 'F♯m is iii. vi is Bm.' }
    ] },
  { id: 'q8', topic: 4, type: 'mcq', short: 'A minor-first loop',
    stem: 'A loop sounds minor, major, major, major and its bass starts on degree 6. Most likely?',
    opts: [
      { t: 'vi – IV – I – V', ok: true },
      { t: 'I – V – vi – IV', why: 'That starts on a major chord with the bass on 1.' },
      { t: 'ii – V – I', why: 'Three chords, starting on degree 2.' },
      { t: 'vi – ii – V – I', why: 'The second chord would be minor.' }
    ] },
  { id: 'q9', topic: 4, type: 'mcq', short: 'Review: vii° in F',
    stem: 'Review: what is vii° in F major?',
    opts: [
      { t: 'E°', ok: true },
      { t: 'F°', why: 'F is degree 1.' },
      { t: 'E♭°', why: 'The 7th degree of F major is E natural.' },
      { t: 'Em', why: 'The chord on the 7th degree is diminished: E G B♭.' }
    ] },
  { id: 'q10', topic: 4, type: 'mcq', short: 'Review: IV in A',
    stem: 'Review: what is IV in A major?',
    opts: [
      { t: 'D', ok: true },
      { t: 'Dm', why: 'IV is major in a major key.' },
      { t: 'E', why: 'E is V.' },
      { t: 'C♯m', why: 'C♯m is iii.' }
    ] }
];
