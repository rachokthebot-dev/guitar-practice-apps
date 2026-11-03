'use strict';
/* =================================================================
 * THE ITEM BANK — Week 10
 * Distractors: confusing Lydian's ♯4 with Mixolydian's ♭7, Phrygian
 * with natural minor, and naming borrowed chords from the wrong key.
 * ================================================================= */
var TOPICS = ['Lydian', 'Phrygian', 'Borrowed chords', 'Hearing'];

var BANK = [
  { id: 'l1', home: 1, topic: 1, type: 'mcq', short: 'Lydian vs major',
    stem: 'How does Lydian differ from major on the same tonic?',
    opts: [
      { t: 'Its 4th is raised', ok: true },
      { t: 'Its 7th is lowered', why: 'That is Mixolydian.' },
      { t: 'Its 3rd is lowered', why: 'Lydian is a major mode.' },
      { t: 'Its 2nd is raised', why: 'Lydian’s 2nd is the same as major’s.' }
    ] },
  { id: 'l2', home: 1, topic: 1, type: 'mcq', short: 'G Lydian notes',
    stem: 'Which is G Lydian?',
    opts: [
      { t: 'G A B C♯ D E F♯', ok: true },
      { t: 'G A B C D E F♯', why: 'That is G major — the 4th, C, is not raised.' },
      { t: 'G A B C D E F', why: 'That is G Mixolydian.' },
      { t: 'G A B C♯ D E F', why: 'Raised 4th and lowered 7th together is a different scale (Lydian dominant).' }
    ] },
  { id: 'l3', home: 1, topic: 1, type: 'mcq', short: 'Lydian vamp',
    stem: 'What is the classic Lydian vamp on F?',
    opts: [
      { t: 'F – G (I – II)', ok: true },
      { t: 'F – E♭ (I – ♭VII)', why: 'That is the Mixolydian vamp.' },
      { t: 'Fm – B♭ (i – IV)', why: 'That is the Dorian vamp.' },
      { t: 'F – C (I – V)', why: 'That is plain major.' }
    ] },

  { id: 'p1', home: 2, topic: 2, type: 'mcq', short: 'Phrygian vs natural minor',
    stem: 'How does Phrygian differ from natural minor on the same tonic?',
    opts: [
      { t: 'Its 2nd is lowered', ok: true },
      { t: 'Its 6th is raised', why: 'That is Dorian.' },
      { t: 'Its 3rd is raised', why: 'Phrygian keeps the minor 3rd.' },
      { t: 'Its 5th is lowered', why: 'A lowered 5th (with ♭2) is Locrian.' }
    ] },
  { id: 'p2', home: 2, topic: 2, type: 'mcq', short: 'E Phrygian',
    stem: 'Which notes make E Phrygian?',
    opts: [
      { t: 'E F G A B C D', ok: true },
      { t: 'E F♯ G A B C D', why: 'That is E natural minor (Aeolian).' },
      { t: 'E F G♯ A B C D', why: 'G♯ makes a major 3rd — that is a different scale (Phrygian dominant).' },
      { t: 'E F♯ G A B C♯ D', why: 'That is E Dorian.' }
    ] },
  { id: 'p3', home: 2, topic: 2, type: 'mcq', short: 'The Phrygian pull',
    stem: 'Which interval above home gives Phrygian its tight, dark pull?',
    opts: [
      { t: 'A half step (♭2)', ok: true },
      { t: 'A whole step (2)', why: 'Every other common mode has a whole step there.' },
      { t: 'A minor 3rd', why: 'All the minor modes share the ♭3.' },
      { t: 'A tritone', why: 'The tritone above home is Lydian’s ♯4 or Locrian’s ♭5.' }
    ] },

  { id: 'b1', home: 3, topic: 3, type: 'mcq', short: '♭VII in G',
    stem: 'What is ♭VII in G major?',
    opts: [
      { t: 'F major', ok: true },
      { t: 'F♯ diminished', why: 'F♯° is the diatonic vii°. ♭VII is borrowed from G minor: F A C.' },
      { t: 'F minor', why: 'The chord on ♭7 in G minor is major.' },
      { t: 'E♭ major', why: 'E♭ is ♭VI in G.' }
    ] },
  { id: 'b2', home: 3, topic: 3, type: 'mcq', short: 'iv in C',
    stem: 'Which note makes F minor (iv) sound borrowed in C major?',
    opts: [
      { t: 'A♭', ok: true },
      { t: 'F', why: 'F is in C major.' },
      { t: 'C', why: 'C is in C major.' },
      { t: 'B♭', why: 'B♭ is not in F minor.' }
    ] },
  { id: 'b3', home: 3, topic: 3, type: 'mcq', short: 'Where borrowed chords come from',
    stem: 'A borrowed chord in a major key comes from…',
    opts: [
      { t: 'The minor key on the same home note', ok: true },
      { t: 'The relative minor', why: 'The relative minor has the same notes as the major key, so nothing would be borrowed.' },
      { t: 'The key a 5th above', why: 'That is where secondary dominants come from (Week 11).' },
      { t: 'Any random key', why: 'Borrowing is specifically from the parallel minor.' }
    ] },

  { id: 'h1', home: 4, topic: 4, type: 'mcq', short: 'Major, with a floating 4',
    stem: 'A major-sounding vamp has a 4th that floats upward instead of falling to 3. Which mode?',
    opts: [
      { t: 'Lydian', ok: true },
      { t: 'Mixolydian', why: 'Mixolydian’s colour is the ♭7; its 4th is normal.' },
      { t: 'Ionian', why: 'In major the 4th leans down to 3.' },
      { t: 'Dorian', why: 'Dorian sounds minor.' }
    ] },
  { id: 'h2', home: 4, topic: 4, type: 'mcq', short: 'A darker chord in a major song',
    stem: 'A clearly major song has one chord that suddenly sounds shaded. What is the best first guess?',
    opts: [
      { t: 'A chord borrowed from the parallel minor', ok: true },
      { t: 'A wrong note in the recording', why: 'It is usually deliberate — borrowing is very common.' },
      { t: 'A key change', why: 'A single chord that returns home is borrowing, not a modulation.' },
      { t: 'The vi chord', why: 'vi is diatonic and does not sound “outside”.' }
    ] },
  { id: 'h3', home: 4, topic: 1, type: 'mcq', short: 'Review: Mixolydian vamp',
    stem: 'Review from Week 9: the Mixolydian vamp is…',
    opts: [
      { t: 'I – ♭VII', ok: true },
      { t: 'i – IV', why: 'That is Dorian.' },
      { t: 'I – II', why: 'That is Lydian.' },
      { t: 'i – ♭II', why: 'That is Phrygian.' }
    ] }
];

var QUIZ = [
  { id: 'q1', topic: 1, type: 'mcq', short: 'Lydian degrees',
    stem: 'Which degree list is Lydian?',
    opts: [
      { t: '1 2 3 ♯4 5 6 7', ok: true },
      { t: '1 2 3 4 5 6 ♭7', why: 'That is Mixolydian.' },
      { t: '1 2 3 4 5 6 7', why: 'That is major.' },
      { t: '1 ♭2 ♭3 4 5 ♭6 ♭7', why: 'That is Phrygian.' }
    ] },
  { id: 'q2', topic: 1, type: 'mcq', short: 'Parent of F Lydian',
    stem: 'F Lydian uses the notes of which major scale?',
    opts: [
      { t: 'C major', ok: true },
      { t: 'F major', why: 'F major has B♭; F Lydian has B natural.' },
      { t: 'B♭ major', why: 'B♭ major from F is F Mixolydian.' },
      { t: 'G major', why: 'G major has F♯.' }
    ] },
  { id: 'q3', topic: 2, type: 'mcq', short: 'Phrygian degrees',
    stem: 'Which degree list is Phrygian?',
    opts: [
      { t: '1 ♭2 ♭3 4 5 ♭6 ♭7', ok: true },
      { t: '1 2 ♭3 4 5 ♭6 ♭7', why: 'That is natural minor.' },
      { t: '1 2 ♭3 4 5 6 ♭7', why: 'That is Dorian.' },
      { t: '1 ♭2 ♭3 4 ♭5 ♭6 ♭7', why: 'That is Locrian.' }
    ] },
  { id: 'q4', topic: 2, type: 'mcq', short: 'Parent of E Phrygian',
    stem: 'E Phrygian uses the notes of which major scale?',
    opts: [
      { t: 'C major', ok: true },
      { t: 'E major', why: 'E major has four sharps; E Phrygian has none.' },
      { t: 'G major', why: 'G major from E is E Aeolian.' },
      { t: 'D major', why: 'D major from E is E Dorian.' }
    ] },
  { id: 'q5', topic: 3, type: 'classify', short: 'Borrowed or diatonic in C',
    stem: 'In C major, is each chord diatonic or borrowed from C minor?',
    cats: ['Diatonic', 'Borrowed'],
    rows: [ { t: 'B♭', cat: 'Borrowed' }, { t: 'F', cat: 'Diatonic' }, { t: 'Fm', cat: 'Borrowed' }, { t: 'A♭', cat: 'Borrowed' }, { t: 'Am', cat: 'Diatonic' } ],
    why: 'B♭, Fm and A♭ each use a note outside C major (B♭, A♭, or A♭ and E♭). F and Am are built from C major’s own notes.' },
  { id: 'q6', topic: 3, type: 'mcq', short: '♭VI in D',
    stem: 'What is ♭VI in D major?',
    opts: [
      { t: 'B♭ major', ok: true },
      { t: 'B minor', why: 'Bm is the diatonic vi. ♭VI is borrowed from D minor: B♭ D F.' },
      { t: 'B major', why: 'The root is lowered: B♭.' },
      { t: 'A♭ major', why: 'A♭ is not in D minor at all.' }
    ] },
  { id: 'q7', topic: 3, type: 'mcq', short: 'I–♭VII–IV–I in F',
    stem: 'What is I – ♭VII – IV – I in F major?',
    opts: [
      { t: 'F – E♭ – B♭ – F', ok: true },
      { t: 'F – E – B♭ – F', why: '♭VII is lowered: E♭, borrowed from F minor.' },
      { t: 'F – E♭ – Bm – F', why: 'IV in F is B♭.' },
      { t: 'F – D♭ – B♭ – F', why: 'D♭ is ♭VI, not ♭VII.' }
    ] },
  { id: 'q8', topic: 4, type: 'mcq', short: 'Minor, half step above home',
    stem: 'A minor-sounding vamp keeps touching a note a half step above home. Which mode?',
    opts: [
      { t: 'Phrygian', ok: true },
      { t: 'Dorian', why: 'Dorian has a whole step above home.' },
      { t: 'Aeolian', why: 'Aeolian has a whole step above home too.' },
      { t: 'Lydian', why: 'Lydian is a major mode.' }
    ] },
  { id: 'q9', topic: 4, type: 'mcq', short: 'IV then iv',
    stem: 'You hear F → Fm → C in C major. What happened on the second chord?',
    opts: [
      { t: 'IV turned into iv, borrowed from C minor', ok: true },
      { t: 'The key changed to F minor', why: 'It resolves straight back to C — that is borrowing, not a new key.' },
      { t: 'A secondary dominant', why: 'Secondary dominants are dominant 7ths; Fm is minor.' },
      { t: 'Nothing — Fm is in C major', why: 'Fm contains A♭, which is not in C major.' }
    ] },
  { id: 'q10', topic: 2, type: 'mcq', short: 'Review: Dorian colour',
    stem: 'Review from Week 9: Dorian’s colour degree is…',
    opts: [
      { t: 'The 6 (raised compared with natural minor)', ok: true },
      { t: 'The ♭2', why: 'That is Phrygian.' },
      { t: 'The ♭7', why: 'Natural minor has a ♭7 too; Dorian’s difference is the 6.' },
      { t: 'The ♯4', why: 'That is Lydian.' }
    ] }
];
