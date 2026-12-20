'use strict';
/* =================================================================
 * THE ITEM BANK — Week 9
 * Distractors: confusing the parent key with the mode, thinking a mode
 * exists without its own home, mixing up which degree is altered.
 * ================================================================= */
var TOPICS = ['What a mode is', 'Dorian', 'Mixolydian & vamps', 'Hearing modes'];

var BANK = [
  { id: 'w1', home: 1, topic: 1, type: 'mcq', short: 'C major from G to G',
    stem: 'The notes of C major, played from G to G with G as home, form which mode?',
    opts: [
      { t: 'G Mixolydian', ok: true },
      { t: 'G major', why: 'G major needs F♯. C major’s notes give G with an F natural — a lowered 7th.' },
      { t: 'C Mixolydian', why: 'The mode is named after its home note, G.' },
      { t: 'G Dorian', why: 'Dorian starts on the 2nd degree of its parent. G is the 5th degree of C.' }
    ] },
  { id: 'w2', home: 1, topic: 1, type: 'mcq', short: 'What makes it a mode',
    stem: 'What has to be true for D Dorian to actually sound like D Dorian?',
    opts: [
      { t: 'D has to sound like home — usually a drone or vamp on D', ok: true },
      { t: 'You use the notes of C major', why: 'The notes alone are just C major unless D is home.' },
      { t: 'You start the scale on D once', why: 'Starting a run on D does not move home. What the music resolves to does.' },
      { t: 'You play it fast', why: 'Speed has nothing to do with it.' }
    ] },
  { id: 'w3', home: 1, topic: 1, type: 'mcq', short: 'Parent of A Dorian',
    stem: 'A Dorian uses the notes of which major scale?',
    opts: [
      { t: 'G major', ok: true },
      { t: 'A major', why: 'A major has C♯; A Dorian has C natural.' },
      { t: 'C major', why: 'C major from A is A Aeolian (natural minor).' },
      { t: 'D major', why: 'D major from A is A Mixolydian.' }
    ] },

  { id: 'd1', home: 2, topic: 2, type: 'mcq', short: 'Dorian vs natural minor',
    stem: 'How does Dorian differ from natural minor on the same tonic?',
    opts: [
      { t: 'Its 6th is raised', ok: true },
      { t: 'Its 3rd is raised', why: 'A raised 3rd would make it major. Dorian keeps the minor 3rd.' },
      { t: 'Its 7th is raised', why: 'That would be harmonic or melodic minor territory.' },
      { t: 'Its 2nd is lowered', why: 'A lowered 2nd is Phrygian’s colour.' }
    ] },
  { id: 'd2', home: 2, topic: 2, type: 'mcq', short: 'E Dorian notes',
    stem: 'Which is E Dorian?',
    opts: [
      { t: 'E F♯ G A B C♯ D', ok: true },
      { t: 'E F♯ G A B C D', why: 'That is E natural minor — C natural is the ♭6. Dorian raises it to C♯.' },
      { t: 'E F♯ G♯ A B C♯ D', why: 'G♯ is a major 3rd: that is E Mixolydian.' },
      { t: 'E F G A B C D', why: 'That is E Phrygian.' }
    ] },
  { id: 'd3', home: 2, topic: 2, type: 'mcq', short: 'D Dorian colour note',
    stem: 'Over a D drone, which note gives D Dorian its colour?',
    opts: [
      { t: 'B', ok: true },
      { t: 'B♭', why: 'B♭ is the ♭6 of natural minor — the note Dorian replaces.' },
      { t: 'F', why: 'F is the minor 3rd, shared with every minor mode.' },
      { t: 'C', why: 'C is the ♭7, shared with natural minor.' }
    ] },

  { id: 'x1', home: 3, topic: 3, type: 'mcq', short: 'Mixolydian vs major',
    stem: 'How does Mixolydian differ from major on the same tonic?',
    opts: [
      { t: 'Its 7th is lowered', ok: true },
      { t: 'Its 3rd is lowered', why: 'That would make it minor.' },
      { t: 'Its 4th is raised', why: 'A raised 4th is Lydian.' },
      { t: 'Its 6th is lowered', why: 'Mixolydian’s 6th is the same as major’s.' }
    ] },
  { id: 'x2', home: 3, topic: 3, type: 'mcq', short: 'A Mixolydian vamp',
    stem: 'What is the I – ♭VII vamp in A Mixolydian?',
    opts: [
      { t: 'A – G', ok: true },
      { t: 'A – G♯°', why: 'G♯° is vii° of A major. Mixolydian lowers the 7th to G, and builds a major chord on it.' },
      { t: 'Am – G', why: 'Mixolydian is a major mode: the home chord is A major.' },
      { t: 'A – D', why: 'A – D is I – IV, which exists in plain major too.' }
    ] },
  { id: 'x3', home: 3, topic: 3, type: 'mcq', short: 'D Dorian vamp',
    stem: 'What is the i – IV vamp in D Dorian?',
    opts: [
      { t: 'Dm – G', ok: true },
      { t: 'Dm – Gm', why: 'Gm would be iv in natural minor. Dorian’s raised 6 (B) makes the chord on G major.' },
      { t: 'D – G', why: 'Dorian is a minor mode: the home chord is Dm.' },
      { t: 'Dm – C', why: 'Dm – C is i – ♭VII, which also exists in natural minor.' }
    ] },

  { id: 'h1', home: 4, topic: 4, type: 'mcq', short: 'Minor 3rd heard',
    stem: 'Over a drone, the vamp’s 3rd is minor. Between Dorian and Mixolydian, which is it?',
    opts: [
      { t: 'Dorian', ok: true },
      { t: 'Mixolydian', why: 'Mixolydian has a major 3rd.' },
      { t: 'You cannot tell from the 3rd', why: 'Between these two, the 3rd alone decides it.' }
    ] },
  { id: 'h2', home: 4, topic: 4, type: 'mcq', short: 'Whole step below home',
    stem: 'A major-sounding vamp has a note a whole step below home that keeps recurring. Which mode?',
    opts: [
      { t: 'Mixolydian', ok: true },
      { t: 'Ionian (major)', why: 'Major has its 7th a half step below home.' },
      { t: 'Lydian', why: 'Lydian has a major 7th; its colour is the ♯4.' },
      { t: 'Dorian', why: 'Dorian would sound minor.' }
    ] },
  { id: 'h3', home: 4, topic: 1, type: 'mcq', short: 'Review: guide tones',
    stem: 'Review from Week 7: which two chord tones are the guide tones?',
    opts: [
      { t: 'The 3rd and the 7th', ok: true },
      { t: 'The root and the 5th', why: 'They do not distinguish chord types.' },
      { t: 'The root and the 3rd', why: 'The 7th matters as much as the 3rd.' },
      { t: 'The 5th and the 9th', why: 'Neither defines the quality.' }
    ] }
];

var QUIZ = [
  { id: 'q1', topic: 1, type: 'mcq', short: 'Parent of D Mixolydian',
    stem: 'D Mixolydian uses the notes of which major scale?',
    opts: [
      { t: 'G major', ok: true },
      { t: 'D major', why: 'D major has C♯; D Mixolydian has C natural.' },
      { t: 'C major', why: 'C major from D is D Dorian.' },
      { t: 'A major', why: 'A major from D is D Lydian.' }
    ] },
  { id: 'q2', topic: 1, type: 'classify', short: 'Major-ish or minor-ish',
    stem: 'Sort each mode by its 3rd.',
    cats: ['Major 3rd', 'Minor 3rd'],
    rows: [ { t: 'Dorian', cat: 'Minor 3rd' }, { t: 'Mixolydian', cat: 'Major 3rd' }, { t: 'Lydian', cat: 'Major 3rd' }, { t: 'Phrygian', cat: 'Minor 3rd' }, { t: 'Aeolian', cat: 'Minor 3rd' } ],
    why: 'Ionian, Lydian and Mixolydian have major 3rds; Dorian, Phrygian, Aeolian and Locrian have minor 3rds.' },
  { id: 'q3', topic: 2, type: 'mcq', short: 'A Dorian notes',
    stem: 'Which is A Dorian?',
    opts: [
      { t: 'A B C D E F♯ G', ok: true },
      { t: 'A B C D E F G', why: 'That is A natural minor (Aeolian). Dorian raises the 6th to F♯.' },
      { t: 'A B C♯ D E F♯ G', why: 'C♯ makes it major: A Mixolydian.' },
      { t: 'A B♭ C D E F G', why: 'That is A Phrygian.' }
    ] },
  { id: 'q4', topic: 2, type: 'mcq', short: 'Dorian degrees',
    stem: 'Which degree list is Dorian?',
    opts: [
      { t: '1 2 ♭3 4 5 6 ♭7', ok: true },
      { t: '1 2 ♭3 4 5 ♭6 ♭7', why: 'That is natural minor.' },
      { t: '1 2 3 4 5 6 ♭7', why: 'That is Mixolydian.' },
      { t: '1 ♭2 ♭3 4 5 ♭6 ♭7', why: 'That is Phrygian.' }
    ] },
  { id: 'q5', topic: 3, type: 'mcq', short: 'Mixolydian degrees',
    stem: 'Which degree list is Mixolydian?',
    opts: [
      { t: '1 2 3 4 5 6 ♭7', ok: true },
      { t: '1 2 3 ♯4 5 6 7', why: 'That is Lydian.' },
      { t: '1 2 3 4 5 6 7', why: 'That is major (Ionian).' },
      { t: '1 2 ♭3 4 5 6 ♭7', why: 'That is Dorian.' }
    ] },
  { id: 'q6', topic: 3, type: 'mcq', short: 'G Mixolydian vamp',
    stem: 'What is the I – ♭VII vamp in G Mixolydian?',
    opts: [
      { t: 'G – F', ok: true },
      { t: 'G – F♯°', why: 'That is G major’s vii°. Mixolydian’s 7th is F natural.' },
      { t: 'Gm – F', why: 'Mixolydian is major.' },
      { t: 'G – C', why: 'That is I – IV.' }
    ] },
  { id: 'q7', topic: 4, type: 'mcq', short: 'First question by ear',
    stem: 'Telling Dorian from Mixolydian by ear, what do you listen for first?',
    opts: [
      { t: 'Whether the 3rd is minor or major', ok: true },
      { t: 'The tempo', why: 'Tempo does not change the mode.' },
      { t: 'The highest note', why: 'The colour can be anywhere; the 3rd decides first.' },
      { t: 'The key signature', why: 'You cannot hear a key signature — and both can share one.' }
    ] },
  { id: 'q8', topic: 4, type: 'mcq', short: 'Dorian over a drone',
    stem: 'Over a minor-sounding vamp, the 6th sounds bright rather than dark. Which mode?',
    opts: [
      { t: 'Dorian', ok: true },
      { t: 'Aeolian', why: 'Aeolian’s 6th is lowered — that is the darker sound.' },
      { t: 'Phrygian', why: 'Phrygian also has a ♭6; its colour is the ♭2.' },
      { t: 'Mixolydian', why: 'Mixolydian sounds major.' }
    ] },
  { id: 'q9', topic: 2, type: 'mcq', short: 'Review: sevenths of a key',
    stem: 'Review: what is ii7 in G?',
    opts: [
      { t: 'Am7', ok: true },
      { t: 'A7', why: 'ii is minor.' },
      { t: 'Amaj7', why: 'ii is a minor 7th chord.' },
      { t: 'Bm7', why: 'Bm7 is iii7.' }
    ] },
  { id: 'q10', topic: 3, type: 'mcq', short: 'Review: melody in degrees',
    stem: 'Review from Week 8: degrees 3 2 1 in A major are…',
    opts: [
      { t: 'C♯ B A', ok: true },
      { t: 'C B A', why: 'The 3rd degree of A major is C♯.' },
      { t: 'E D C♯', why: 'Those are degrees 5 4 3.' },
      { t: 'B A G♯', why: 'Those are degrees 2 1 7.' }
    ] }
];
