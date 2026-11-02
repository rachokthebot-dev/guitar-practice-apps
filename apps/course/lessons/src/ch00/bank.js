'use strict';
/* =================================================================
 * THE ITEM BANK — Chapter 0
 * Distractors are the folk beliefs about practice that the research
 * contradicts: rereading feels like learning, blocked practice feels
 * better, more hours beat better hours, background listening trains
 * the ear.
 * ================================================================= */
var TOPICS = ['Retrieval', 'Spacing & mixing', 'Sleep & exercise', 'The daily system'];

var BANK = [
  { id: 'r1', home: 1, topic: 1, type: 'mcq', short: 'What makes a memory stronger',
    stem: 'After learning the notes on string 6, which does most to make them stick a week from now?',
    opts: [
      { t: 'Trying to name them from memory, then checking', ok: true },
      { t: 'Reading the note chart three more times', why: 'Rereading feels productive because the chart looks familiar, but familiarity is not recall. Testing beat restudying in study after study.' },
      { t: 'Playing up the string while reading the chart', why: 'That is rereading with your hands. Fluent, but you never had to retrieve anything.' },
      { t: 'Highlighting the hard ones on the chart', why: 'Highlighting was rated low-utility in the 2013 review of study techniques. It marks the problem without practising the answer.' }
    ] },
  { id: 'r2', home: 1, topic: 1, type: 'mcq', short: 'When a wrong guess helps',
    stem: 'A module asks you to guess the fret of C on string 6 before the lesson teaches it. When does a wrong guess still help?',
    opts: [
      { t: 'When you check the right answer afterwards', ok: true },
      { t: 'Never — a wrong guess plants a wrong memory', why: 'Pretesting research finds the opposite: an attempt followed by feedback improves later learning, even when the attempt was wrong.' },
      { t: 'Only if the guess was close', why: 'Closeness is not the condition. The feedback is.' },
      { t: 'Only if you write the guess down neatly', why: 'Writing it down helps you compare, but the benefit comes from checking against the answer.' }
    ] },
  { id: 'r3', home: 1, topic: 1, type: 'classify', short: 'Retrieval or rereading',
    stem: 'Sort each activity.',
    cats: ['Retrieval', 'Rereading'],
    rows: [
      { t: 'Filling in the blank fretboard from memory', cat: 'Retrieval' },
      { t: 'Looking at the answer-key fretboard', cat: 'Rereading' },
      { t: 'Spelling D major on paper, then checking', cat: 'Retrieval' },
      { t: 'Watching a lesson video a second time', cat: 'Rereading' }
    ],
    why: 'The test is whether you had to produce the answer before seeing it. The answer key and the second viewing only show it to you.' },

  { id: 's1', home: 2, topic: 2, type: 'mcq', short: 'Best gap for one week',
    stem: 'You want to remember the diatonic chords of G for a test one week away. Roughly how far apart should your two study sessions be?',
    opts: [
      { t: 'About 1–3 days', ok: true },
      { t: 'Same day, back to back', why: 'That is massing. Spreading the same time out beats it.' },
      { t: 'About 6 days', why: 'Too long for a one-week horizon: at one week the best gap was about 20–40% of the interval.' },
      { t: 'It makes no difference', why: 'It made a large difference in Cepeda et al. — performance rose with the gap up to a point, then fell.' }
    ] },
  { id: 's2', home: 2, topic: 2, type: 'mcq', short: 'Where mixing helps most',
    stem: 'Interleaving (mixing topics) helped most in the 2019 meta-analysis when the items were…',
    opts: [
      { t: 'Similar and easy to confuse, like major vs minor 3rds', ok: true },
      { t: 'Unrelated, like a scale, a song and a chord chart', why: 'The benefit comes from comparing confusable things. Unrelated items have nothing to discriminate.' },
      { t: 'Plain word lists', why: 'For word lists, blocking actually beat interleaving in that meta-analysis.' },
      { t: 'Anything at all — mixing always wins by a lot', why: 'The effect was moderate overall and depended on similarity. For motor skills in real-world settings it was close to zero.' }
    ] },
  { id: 's3', home: 2, topic: 2, type: 'mcq', short: 'Judging a mixed session',
    stem: 'A mixed practice session felt clumsy and slower than a blocked one. What should you conclude?',
    opts: [
      { t: 'Nothing yet — judge by the delayed benchmark, not the feeling', ok: true },
      { t: 'Blocked practice suits you better', why: 'Most people believe blocked practice worked better even when their delayed test scores show the opposite. The feeling is not evidence.' },
      { t: 'You should mix less and repeat more', why: 'Repetition looks better within the session and often worse a week later.' },
      { t: 'Mixing only works for experts', why: 'The studies used learners, not experts. The awkwardness is the point — the difficulty is what does the work.' }
    ] },

  { id: 'b1', home: 3, topic: 3, type: 'mcq', short: 'When to run',
    stem: 'On a run day, when should the run start relative to guitar practice?',
    opts: [
      { t: 'Within about 20 minutes after finishing', ok: true },
      { t: 'Right before practising, to warm up the brain', why: 'Exercise after practice helped motor retention more than exercise before it (Roig 2012).' },
      { t: 'Two hours after, so you are rested', why: 'The benefit shrank as the bout moved from 20 minutes to 2 hours after practice (Thomas 2016).' },
      { t: 'Timing does not matter', why: 'In the motor studies it did: closer to practice was better.' }
    ] },
  { id: 'b2', home: 3, topic: 3, type: 'mcq', short: 'Background listening',
    stem: 'Does playing music in the background all day train your ear by itself?',
    opts: [
      { t: 'No — plasticity followed what was attended to, and listening helped only alongside active drills', ok: true },
      { t: 'Yes — exposure is enough if it is long enough', why: 'In the animal work the same sounds heard passively did not drive the change. In the interval study, listening alone did not produce learning.' },
      { t: 'Yes, but only classical music', why: 'The "Mozart effect" is small to negligible. The genre is not the issue; attention is.' },
      { t: 'No — listening never helps', why: 'Too strong. Listening to the same material mixed with short active drills did help; neither alone did.' }
    ] },
  { id: 'b3', home: 3, topic: 3, type: 'classify', short: 'Helps or hurts consolidation',
    stem: 'After a hard practice session, sort each choice.',
    cats: ['Helps', 'Hurts or no help'],
    rows: [
      { t: 'A good night’s sleep', cat: 'Helps' },
      { t: 'A hard run 15 minutes later', cat: 'Helps' },
      { t: 'Straight into an hour of a different finger-heavy task', cat: 'Hurts or no help' },
      { t: 'Cutting sleep to fit in more practice', cat: 'Hurts or no help' }
    ],
    why: 'Sleep and a run soon after practice support consolidation. A competing motor task soon after can interfere, and trading sleep for hours gives up the consolidation those hours needed.' },

  { id: 'd1', home: 4, topic: 4, type: 'mcq', short: 'Short on time',
    stem: 'You only have 12 minutes today. What does the course ask for?',
    opts: [
      { t: 'The minimum session: 2 minutes recall, 5 ear, 5 hands', ok: true },
      { t: 'Skip today and do double tomorrow', why: 'Massing is worse than spacing, and the habit matters more than the dose early on.' },
      { t: 'Just read the lesson', why: 'Reading alone is the weakest option. Keep the three blocks that move the skill.' },
      { t: 'Twelve minutes of hands only', why: 'Ear and recall would go untrained. The minimum session keeps all three.' }
    ] },
  { id: 'd2', home: 4, topic: 4, type: 'mcq', short: 'The ear rule',
    stem: 'In every ear drill, what do you do before choosing an answer?',
    opts: [
      { t: 'Sing the note', ok: true },
      { t: 'Replay it until you are sure', why: 'Replaying is allowed, but singing is the rule: it trains producing pitch as well as hearing it.' },
      { t: 'Find it on the guitar', why: 'That comes later in the week. Singing first is faster and needs no instrument.' },
      { t: 'Look at the key name', why: 'The key name does not matter; the feeling of home does.' }
    ] },
  { id: 'd3', home: 4, topic: 4, type: 'numeric', short: 'Days to automatic',
    stem: 'In Lally et al. (2010), what was the median number of days for a new habit to become automatic?',
    answer: 66, tol: 0,
    why: '<strong>66 days</strong>, with a range of 18 to 254. The popular “21 days” has no support in that study.' }
];

var QUIZ = [
  { id: 'q1', topic: 1, type: 'mcq', short: 'Two high-utility techniques',
    stem: 'Which two techniques did the 2013 review rate as high-utility?',
    opts: [
      { t: 'Practice testing and spaced practice', ok: true },
      { t: 'Rereading and highlighting', why: 'Both were rated low-utility.' },
      { t: 'Summarising and mnemonics', why: 'Both were rated low-utility in that review.' },
      { t: 'Learning styles and brain games', why: 'Neither was among the techniques rated high. Matching teaching to learning styles has little support.' }
    ] },
  { id: 'q2', topic: 2, type: 'mcq', short: 'Gap for a year',
    stem: 'To remember something for a year, the best gap between reviews was about what share of the year?',
    opts: [
      { t: '5–10%', ok: true },
      { t: '20–40%', why: 'That was the best share at a one-week horizon. The share falls as the horizon grows.' },
      { t: '50%', why: 'Far past the optimum; performance fell with gaps that long.' },
      { t: '1%', why: 'Too short — closer to massing for a year-long horizon.' }
    ] },
  { id: 'q3', topic: 3, type: 'mcq', short: 'What a nap did',
    stem: 'In the 2019 nap study, how did a one-hour nap compare with an hour of cramming a week later?',
    opts: [
      { t: 'The nap’s benefit held; the cramming benefit faded', ok: true },
      { t: 'Cramming won, because more time was spent studying', why: 'Cramming helped at first, but its advantage did not last the week.' },
      { t: 'They were identical', why: 'They diverged by the one-week test.' },
      { t: 'The nap made memory worse', why: 'The opposite: the nap group kept its advantage.' }
    ] },
  { id: 'q4', topic: 4, type: 'mcq', short: 'Day 7',
    stem: 'What happens on Day 7 of each week?',
    opts: [
      { t: 'Anki reviews only, then the weekly review: benchmarks, posters, next song', ok: true },
      { t: 'A double practice session to catch up', why: 'Day 7 is rest. Spacing beats catching up.' },
      { t: 'Songs only, no drills', why: 'That is Day 6, the integration day.' },
      { t: 'The chapter quiz', why: 'The quiz is on Day 5.' }
    ] },
  { id: 'q5', topic: 2, type: 'mcq', short: 'Mixing for the hands',
    stem: 'What did a 2024 review find about random-order (mixed) practice for motor skills in real-world settings?',
    opts: [
      { t: 'The benefit was close to negligible', ok: true },
      { t: 'It doubled retention', why: 'Lab studies showed a benefit; applied settings showed almost none.' },
      { t: 'It made skills worse', why: 'Not worse — the benefit was close to zero in applied settings.' },
      { t: 'It only helps beginners under 10', why: 'Age effects were reported, but not this one. The headline finding was the lab vs applied gap.' }
    ] },
  { id: 'q6', topic: 3, type: 'mcq', short: 'Sleep and motor skill',
    stem: 'What is the most accurate summary of sleep and motor skill learning?',
    opts: [
      { t: 'Sleep reliably protects new skills; the size of “free” overnight gains is debated', ok: true },
      { t: 'Sleep gives a guaranteed 20% overnight boost', why: 'That figure came from one 2002 study; later work argues it was inflated.' },
      { t: 'Sleep does not matter for skills, only for facts', why: 'Sleep after practice matters for skills too, even if the exact gains are debated.' },
      { t: 'You can learn new material while asleep', why: 'Sleep can only consolidate or reactivate what you learned while awake.' }
    ] },
  { id: 'q7', topic: 1, type: 'classify', short: 'Which posters work',
    stem: 'Which posters are retrieval practice?',
    cats: ['Retrieval', 'Rereading'],
    rows: [
      { t: '“Find every G on strings 6 and 5” with the answer under a fold', cat: 'Retrieval' },
      { t: 'A chart of every note on the neck', cat: 'Rereading' },
      { t: '“Spell G, D and F major”', cat: 'Retrieval' }
    ],
    why: 'A poster you answer is retrieval; a poster you read is rereading. That is why the course’s cards ask questions.' },
  { id: 'q8', topic: 4, type: 'numeric', short: 'Minimum session length',
    stem: 'How many minutes is the minimum session?',
    answer: 12, tol: 0,
    why: '2 recall + 5 ear + 5 hands = <strong>12 minutes</strong>.' }
];
