// Prompts for the headless Claude runs. Pass 1 reads the screenshots and
// writes the lesson; pass 2 gets the computed facts and the validator's report
// and corrects anything the notes don't support.

import type { Report, StepFact } from "./lesson";

export interface SoloContext {
  songTitle: string;
  artist: string;
  sectionName: string;
  inputs: string[];
}

export const FORMAT = `
lesson.json format (TypeScript notation; omit optional fields you don't need):

{
  version: 2,
  song: string, artist: string,
  part: string,              // which tab part you used, e.g. "Lead guitar 1"
  tempo: number,             // quarter-note bpm printed on the tab (or your best reading)
  timeSig: number,           // beats per bar, e.g. 4
  key: string,               // home key: "E", "Bm", "F#m"
  bigIdea: string,           // ONE sentence that frames the whole solo
  rules: string[],           // exactly 5 short "things to remember"
  practice: string[],        // 3–6 steps from slow to full speed for the whole part
  notes: string[],           // doubtful readings and caveats, honest and specific
  licks: [{
    short: string,           // chip label, 1–3 words
    title: string,
    where: string,           // e.g. "Screenshot 2 · bars 9–12"
    bars: [first, last],     // bar numbers as printed in the screenshots
    beat?: number,           // beats into bar 'first' where the lick starts (0 = downbeat; 2.5 = the "and" of 3 in 4/4)
    key: string,             // key for degrees (may differ from home key)
    tempo?: number,          // this lick's bpm if the tab changes tempo (e.g. "♩ = 108" at the solo)
    scale: "pent" | "diatonic" | "harmonic" | "blues" | "off",   // follows key quality (minor key → minor pentatonic)
    prog: [stepIndex, chord, roman][],   // chord in force from that step; chord like "Bm", "F#", "A7", "Em"
    progSrc: string,         // "Chords spelled in the tab" or "Implied by the notes" etc.
    steps: [{
      n: [string, fret][],   // notes struck together; string 1 = high e … 6 = low E
      d?: number,            // length in EIGHTH notes (default 1): 0.5 = 16th, 2 = quarter, 4 = half, 2/3 = triplet 8th, 3 = dotted quarter
      rest?: number,         // silence BEFORE this step, in eighth notes
      b?: number,            // bend in semitones (1 = half, 2 = whole)
      r?: 1,                 // bend released
      t?: "h" | "p" | "s" | "v",   // hammer-on, pull-off, slide into, vibrato
      k?: string,            // key change from this step on
      c?: string             // short caption for this step, only when useful
    }],
    hook: string,            // ONE memorable rule, not a summary
    body: [{ text: string, step?: number }],   // 3–4 short paragraphs; 'step' = the step the neck shows while this paragraph is read
    tip: string              // one theory takeaway (not a practice tip); may contain <b>…</b>
    play: [{ text: string, step?: number }],   // 2–4 short paragraphs: how to play it (see the playing rules)
    fingers: number[][]      // one entry per step: a fretting finger (1–4, 0 = open string) for each note, in the order of n
  }]
}`;

export const RHYTHM = `
Reading rhythm (playback is generated from your transcription, so durations and rests must be exact):
- Note lengths come from the rhythm row under the staff: a plain stem = quarter (d 2), one beam or flag = 8th (d 1), two = 16th (d 0.5), a dot adds half (dotted quarter d 3, dotted 8th d 1.5). No stem under a fret usually means a half or whole note: count the bar.
- A "3" bracket is a triplet: three of them take the time of two (triplet 8ths d 2/3 each, triplet 16ths d 1/3).
- Rests are drawn in the staff (quarter rest, 8th rest with one flag, 16th with two). Put each rest's length in "rest" on the NEXT step; a rest at the start of the lick goes in the first step's rest (or in beat).
- A fret in parentheses, or joined by a tie arc, is the same note held: add its length to the earlier step, don't make a new attack. A curved arc between DIFFERENT frets is a slide (t "s" on the second) or hammer/pull (t "h"/"p").
- Bend numbers: "1" or "full" = whole step (b 2), "½" = half step (b 1). An arrow back down after a bend = release (r 1). Wavy line = vibrato (t "v").
- "let ring" doesn't change written lengths; use the written values.
- Every bar must add up to the time signature: in 4/4 the steps and rests in a bar total 8 eighths. The validator checks this per lick.
- Watch tempo markings (♩ = …) that change between sections and set tempo on the licks they apply to.`;

export const TEACHING = `
Theory rules, for bigIdea, rules, hook, body and tip — explain the MUSIC, not the playing:
- Technique goes in "play" only, never in these fields: no fingers, picking, strumming, hand positions, how to bend or slide, or practice routines. The words "finger", "pick", "strum", "stretch" etc. are flagged by the validator.
- Every paragraph says how the notes relate to the harmony: which notes are chord tones of the chord underneath (R, 3, 5, 7) and which are tensions or passing notes (9, 4/11, 6/13), and what that does (tension, resolution, colour).
- Name each note twice where useful: its degree in the KEY and its role against the CHORD (e.g. "E is the 1 of the key but the 4 over the B chord: a suspension that resolves to D#, the 3").
- Intervals: between voices of double-stops (3rds, 4ths, 6ths) and melodic moves (step, leap, which interval), and why that interval sounds the way it does.
- Voice leading: how each line moves into the next chord (common tones, half-step resolutions, leading tones).
- Function and form: I/IV/V/vi roles, cadences, modulation, borrowed chords, call-and-response, motif repetition and variation.
- Scale choice: why this scale or mode fits these chords, and which notes are outside it.
- CAGED is a map of chord tones: say which chord's shape the notes outline and which chord tones they are.
- The hook is ONE memorable theory rule (e.g. "Every bend lands on the next pentatonic note"), never a playing instruction.
- The tip is one TAKEAWAY: a listening or theory idea to carry to other songs (e.g. "Thirds a step apart move through I–IV–V without leaving the scale"). It may contain <b>…</b>.
- bigIdea and rules are about harmony and theory too.
- Short sentences, one idea per sentence, warm and clear. No filler.
- Tie each paragraph to the step it talks about with "step", so the neck follows the reader.
- Be honest: mark chords you inferred from the notes in progSrc, and list doubtful readings in notes.
- Never copy lyrics. Refer to places by bar number and section name.

Playing rules, for play, fingers and practice — coach a player who knows the basics:
- The tab doesn't print fingers, so fingers are your suggestion. Choose a fingering one hand can really play: no jumps while a note must ring, bends on finger 3 (or the strongest free one) with helpers behind it, the same finger along a slide.
- play says what the tab can't: which finger leads and why, where and when the hand shifts, how far and how fast each bend goes and which pitch to match, what to mute, where to dig in, lay back or let ring. Name the hardest spot and one way to isolate it.
- Tie each play paragraph to its step. No theory there; no generic advice ("practise slowly").
- practice is one plan for the whole part: which licks first, loop which bars, at which speed (the page plays 50%, 75% and 100%), and when to move on.`;

export function pass1Prompt(ctx: SoloContext): string {
  return `You are analysing lead-guitar parts from tab screenshots so a learner can understand and remember it.

Song: ${ctx.songTitle} — ${ctx.artist}
Section the user chose in their practice app: "${ctx.sectionName}".

The screenshots are the single source of truth: an exact tab (from Ultimate Guitar Pro or Songsterr) of the part the user wants to learn. Take every note, rhythm, rest, tempo marking, time signature and section label from them. Don't guess from memory of the record and don't "correct" the tab; if something looks like a tab error, keep the tab's reading and mention it in notes.

Screenshots, in order, in this folder: ${ctx.inputs.join(", ")}

Do this:
1. Read every screenshot with the Read tool. Work out which part is the lead guitar (if there are several, use the main lead and mention any harmony part in notes), the bar numbers, the tempo marking and the time signature. Find the home key from the chords and where phrases resolve.
2. Choose the licks a learner would want: usually 5–10, each 1–4 bars, together covering the solo in order. Start each at its true position (bars + beat). The app plays each lick back from your transcription, so rests and note lengths must be exact.
3. Transcribe every note of each lick into steps: string, fret, length, rests, bends, releases, slides, hammer-ons and pull-offs. A step is one attack; tied notes are one longer step.
4. Build prog for each lick. Use chords the tab spells out; otherwise infer them from the notes and say so in progSrc.
5. Write the teaching layer for every lick (theory, play and fingers), plus bigIdea, exactly 5 rules and practice.
6. Write the result to lesson.json in this folder (valid JSON, no comments).
${RHYTHM}
${TEACHING}
${FORMAT}

When lesson.json is written, reply with one line: how many licks, and the doubtful spots.`;
}

export function pass2Prompt(facts: { lick: string; steps: StepFact[] }[], report: Report): string {
  const sheet = sheetOf(facts);
  return `Here are the facts computed from what you wrote in lesson.json: where each step lands (bar, beat, length — computed from your rhythm), note names with octave (B4 = B string fret 12, B5 = high e fret 19), degrees in the key, each note's role against the chord in force (* = not a chord tone), interval, scale degrees, chord and the CAGED shape the code picks:

${sheet}

Validator: ${report.errors.length} error(s), ${report.warnings.length} warning(s).
${[...report.errors.map((e) => "ERROR " + e), ...report.warnings.map((w) => "WARN " + w)].join("\n") || "(clean)"}

Now check lesson.json against these facts and fix it in place:
- Re-open the screenshots and check every step's bar, beat and length against the tab. If a position is off, a length or rest before it is wrong: fix the rhythm.
- Every claim in hook, body and tip (note names, degrees, intervals, shapes, frets) must agree with the facts. If the text is wrong, fix the text. If you misread the tab, re-read the screenshot and fix the steps.
- Fix every ERROR. Fix each WARN or confirm it's a false alarm.
- Keep the teaching rules: harmony and theory in hook, body and tip; technique only in play, fingers and practice; one memorable theory hook per lick, short sentences, honest notes.
Reply with one line listing what you changed.`;
}

export function fixPrompt(report: Report): string {
  return `lesson.json still fails validation:\n${report.errors.map((e) => "ERROR " + e).join("\n")}\nFix these in place and reply with one line.`;
}


/** Rewrite only the teaching layer of an existing lesson; the notes stay as they are. */
export function reteachPrompt(facts: { lick: string; steps: StepFact[] }[]): string {
  return `lesson.json in this folder holds a checked transcription. Rewrite its teaching layer: the music theory, and separately how to play it.

DO NOT change "steps", "bars", "beat", "tempo", "timeSig", "key" or any note: they were verified against the tab. You may improve "prog" and "progSrc" only if the notes clearly support a better chord reading; keep the same step indices.
Rewrite: bigIdea, rules (exactly 5), and for every lick: short (if needed), title, hook, body (3–4 paragraphs with "step"), tip, play and fingers. Also write practice.
${TEACHING}

Facts computed from the notes (bar/beat/length, notes, interval, degrees in the key, role against the chord, * = not a chord tone, CAGED shape):

${sheetOf(facts)}

Edit lesson.json in place (valid JSON). Reply with one line.`;
}

export function sheetOf(facts: { lick: string; steps: StepFact[] }[]): string {
  return facts
    .map((f) => `## ${f.lick}\n` + f.steps.map((s) => `${s.i}: ${s.when} | ${s.notes} (${s.pitches}) | ${s.interval} | degrees ${s.degrees} in ${s.key} | over ${s.chord} as ${s.vsChord} | ${s.shape}`).join("\n"))
    .join("\n\n");
}
