// Print-ready posters and cards, drawn as SVG from the same theory code the
// lessons use, so a printed answer can never disagree with the course.
// Units: 1 inch = 72 SVG units; every sheet is sized for its paper.

import { STARTER_CARDS } from "@/content/weeks";
import { WEEKS } from "@/content/weeks";
import { DAY_NAMES } from "@/components/bits";
import { fretsOf, majorScale, noteAt, pcOf } from "./theory";

const IN = 72;
const INK = "#1f1f1d";
const MUTED = "#6b6a64";
const RULE = "#c9c7bd";
const FAINT = "#ecebe6";
const SANS = `-apple-system, "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif`;

/** The marker colours from Setup. One code everywhere. */
export const COLOUR_CODE: [string, string][] = [
  ["Root", "#e03131"],
  ["3rd", "#1c7ed6"],
  ["5th", "#2f9e44"],
  ["7th", "#f08c00"],
  ["Tensions", "#9c36b5"],
];

export interface Poster {
  id: string;
  title: string;
  paper: string; // shown to the user
  page: string; // CSS @page size
  where: string;
  body: () => string;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const t = (x: number, y: number, s: string, o: { size?: number; fill?: string; anchor?: string; weight?: number; ls?: number; family?: string } = {}) =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family='${o.family ?? SANS}' font-size="${o.size ?? 10}" fill="${o.fill ?? INK}" text-anchor="${o.anchor ?? "start"}" font-weight="${o.weight ?? 400}"${o.ls ? ` letter-spacing="${o.ls}"` : ""}>${esc(s)}</text>`;
const ln = (x1: number, y1: number, x2: number, y2: number, c = RULE, w = 1, dash?: string) =>
  `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const svg = (w: number, h: number, body: string, label: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w / IN}in" height="${h / IN}in" role="img" aria-label="${esc(label)}">${body}</svg>`;

/* ---------- the fretboard ---------------------------------------- */

/**
 * A fretboard with real fret spacing: fret n sits at 1 − 2^(−n/12) of the
 * scale length, so the boxes narrow up the neck exactly as on the guitar.
 * String 1 (high E) on top, as in tab and in the lessons.
 */
function fretboard(o: {
  x: number; y: number; w: number; h: number; frets: number;
  label?: (string: number, fret: number) => { text: string; fill: string; ink: string } | null;
  big?: boolean;
}) {
  const { x, y, w, h, frets } = o;
  const nutW = o.big ? 7 : 4;
  const openW = o.big ? 46 : 26; // room left of the nut for open-string notes
  const x0 = x + openW;
  const span = 1 - Math.pow(2, -frets / 12);
  const fx = (n: number) => x0 + ((1 - Math.pow(2, -n / 12)) / span) * (w - openW);
  const mid = (n: number) => (n === 0 ? x0 - openW / 2 : (fx(n - 1) + fx(n)) / 2);
  const sy = (s: number) => y + ((s - 1) / 5) * h;
  const b: string[] = [];

  // inlays, between the right strings, at the true fret centres
  const inlayR = o.big ? 9 : 4;
  for (const n of [3, 5, 7, 9, 15]) if (n <= frets) b.push(`<circle cx="${mid(n)}" cy="${(sy(3) + sy(4)) / 2}" r="${inlayR}" fill="${FAINT}"/>`);
  if (frets >= 12) {
    b.push(`<circle cx="${mid(12)}" cy="${(sy(2) + sy(3)) / 2}" r="${inlayR}" fill="${FAINT}"/>`);
    b.push(`<circle cx="${mid(12)}" cy="${(sy(4) + sy(5)) / 2}" r="${inlayR}" fill="${FAINT}"/>`);
  }
  for (let n = 1; n <= frets; n++) b.push(ln(fx(n), sy(1), fx(n), sy(6), "#9d9b92", o.big ? 2.2 : 1.1));
  b.push(`<rect x="${x0 - nutW}" y="${sy(1) - 1}" width="${nutW}" height="${sy(6) - sy(1) + 2}" fill="${INK}"/>`);
  const names = ["E", "B", "G", "D", "A", "E"];
  for (let s = 1; s <= 6; s++) {
    b.push(ln(x0, sy(s), fx(frets), sy(s), "#55534d", (o.big ? 1.2 : 0.6) + (s - 1) * (o.big ? 0.45 : 0.22)));
    b.push(t(x - (o.big ? 8 : 4), sy(s) + (o.big ? 6 : 3.5), `${s}`, { size: o.big ? 15 : 8, fill: MUTED, anchor: "end" }));
    b.push(t(x - (o.big ? 30 : 15), sy(s) + (o.big ? 6 : 3.5), names[s - 1], { size: o.big ? 15 : 8, fill: MUTED, anchor: "end", weight: 600 }));
  }
  for (let n = 1; n <= frets; n++) b.push(t(mid(n), sy(6) + (o.big ? 34 : 15), String(n), { size: o.big ? 15 : 8, fill: [3, 5, 7, 9, 12, 15].includes(n) ? INK : MUTED, anchor: "middle", weight: [3, 5, 7, 9, 12, 15].includes(n) ? 700 : 400 }));
  if (o.label) {
    const r = o.big ? 14 : 7;
    for (let s = 1; s <= 6; s++) for (let n = 0; n <= frets; n++) {
      const l = o.label(s, n);
      if (!l) continue;
      b.push(`<circle cx="${mid(n)}" cy="${sy(s)}" r="${r}" fill="${l.fill}"/>`);
      b.push(t(mid(n), sy(s) + (o.big ? 5.5 : 2.8), l.text, { size: o.big ? 14 : 7.5, fill: l.ink, anchor: "middle", weight: 600 }));
    }
  }
  return b.join("");
}

function colourKey(x: number, y: number, size: number) {
  return COLOUR_CODE.map(([name, c], i) => {
    const cx = x + i * size * 9;
    return `<circle cx="${cx + size / 2}" cy="${y - size / 3}" r="${size / 2}" fill="${c}"/>` + t(cx + size * 1.3, y, name, { size, fill: INK });
  }).join("");
}

/* ---------- the sheets ------------------------------------------- */

const blankFretboard = () => {
  const W = 17 * IN, H = 11 * IN;
  const body =
    t(54, 64, "FRETBOARD", { size: 13, fill: MUTED, ls: 3, weight: 600 }) +
    t(54, 96, "Fill it in from memory. Then check. Then wipe.", { size: 26, weight: 600 }) +
    fretboard({ x: 120, y: 170, w: W - 190, h: 440, frets: 15, big: true }) +
    colourKey(120, 720, 15) +
    t(W - 70, 720, "Real fret spacing: each fret is 2^(−1/12) of the one before", { size: 11, fill: MUTED, anchor: "end" });
  return svg(W, H, body, "Blank dry-erase fretboard, strings 1 to 6, frets 0 to 15, with the course colour code");
};

const answerKey = () => {
  const W = 11 * IN, H = 8.5 * IN;
  const body =
    t(36, 44, "ANSWER KEY", { size: 9, fill: MUTED, ls: 2, weight: 600 }) +
    t(36, 66, "Every natural note, frets 0–15", { size: 18, weight: 600 }) +
    t(36, 84, "Use it to check, never to learn from. F and C, after the two half steps, are marked.", { size: 10, fill: MUTED }) +
    fretboard({
      x: 70, y: 130, w: W - 110, h: 290, frets: 15, big: false,
      label: (s, f) => {
        const n = noteAt(s, f);
        if (!n.natural) return null;
        const hot = n.name === "F" || n.name === "C";
        return { text: n.name, fill: hot ? "#e03131" : "#e9e5da", ink: hot ? "#fff" : INK };
      },
    }) +
    t(36, H - 40, "The octave shape: from string 6 or 5, two strings over and two frets up. From string 4 or 3, two strings over and three frets up.", { size: 10, fill: MUTED });
  return svg(W, H, body, "Answer key: every natural note on the fretboard, frets 0 to 15");
};

const SESSION: [string, number, string][] = [
  ["Prime", 1, "Goal on this card. Phone away. Drone ready."],
  ["Recall", 5, "From memory first: yesterday's question, the blank fretboard."],
  ["Lesson", 7, "One chunk. Answer the checkpoint before scrolling on."],
  ["Ear lab", 10, "Cadence → sing the note → sing to 1 → answer."],
  ["Hands", 12, "Three topics, rotated. Slow enough to be right. Rest between."],
  ["Song", 4, "Use it on real music."],
  ["Close", 2, "Explain it aloud. Write: learned · fixed · tomorrow's question."],
];

const sessionCard = () => {
  const W = 8.5 * IN, H = 11 * IN, x = 48, w = W - 96;
  const total = SESSION.reduce((n, s) => n + s[1], 0);
  let cx = x;
  const strip = SESSION.map(([name, m], i) => {
    const bw = (m / total) * w;
    const r = `<rect x="${cx + 1}" y="150" width="${bw - 2}" height="44" rx="5" fill="${i % 2 ? "#e9e5da" : "#d8d3c4"}"/>` +
      (bw > 34 ? t(cx + bw / 2, 170, name, { size: 9.5, anchor: "middle", weight: 600 }) : "") +
      t(cx + bw / 2, 186, `${m}′`, { size: 9, anchor: "middle", fill: MUTED });
    cx += bw;
    return r;
  }).join("");
  const rows = SESSION.map(([name, m, what], i) => {
    const y = 250 + i * 62;
    return ln(x, y - 22, x + w, y - 22, FAINT) +
      t(x, y, String(i + 1), { size: 22, weight: 700, fill: "#bdb9ab" }) +
      t(x + 36, y - 4, name, { size: 16, weight: 700 }) +
      t(x + w, y - 4, `${m} min`, { size: 12, fill: MUTED, anchor: "end" }) +
      t(x + 36, y + 16, what, { size: 11.5, fill: "#3d3c38" });
  }).join("");
  const body =
    t(x, 64, "THE SESSION", { size: 10, fill: MUTED, ls: 3, weight: 600 }) +
    t(x, 100, "Same order, every time.", { size: 28, weight: 700 }) +
    t(x, 126, `${total} minutes. Short on time? 2 recall + 5 ear + 5 hands still counts.`, { size: 11.5, fill: MUTED }) +
    strip + rows +
    ln(x, 700, x + w, 700, RULE) +
    t(x, 726, "Today's goal:", { size: 13, weight: 600 }) + ln(x + 96, 728, x + w, 728, INK, 0.8) +
    t(x, 756, "After: run within 20 minutes on run days.", { size: 11, fill: MUTED });
  return svg(W, H, body, "Session card: the seven blocks of a practice session and their minutes");
};

/* A fold-in-half card: question below the fold, answer above it printed
 * upside down, so it stands as a tent with the answer on the back. */
function tent(x: number, y: number, w: number, h: number, place: string, title: string, front: string, back: string) {
  const half = h / 2;
  return `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${RULE}" stroke-width="0.8" stroke-dasharray="2 3"/>
    ${ln(x, y + half, x + w, y + half, "#9d9b92", 0.8, "6 4")}
    ${t(x + w - 6, y + half - 4, "fold", { size: 7, fill: MUTED, anchor: "end" })}
    <g transform="rotate(180 ${x + w / 2} ${y + half / 2})">${t(x + 18, y + 26, "ANSWER", { size: 8, fill: MUTED, ls: 2, weight: 600 })}${back}</g>
    <g>${t(x + 18, y + half + 26, place.toUpperCase(), { size: 8, fill: MUTED, ls: 2, weight: 600 })}${t(x + 18, y + half + 56, title, { size: 20, weight: 700 })}${front}</g>
  </g>`;
}

function miniFrets(x: number, y: number, w: number, pc: number, strings: number[], frets = 12) {
  // a two-string strip: evenly spaced, the answer marked
  const b: string[] = [];
  const fx = (n: number) => x + 16 + (n / frets) * (w - 16);
  strings.forEach((s, i) => {
    const sy = y + i * 22;
    b.push(t(x, sy + 3.5, String(s), { size: 9, fill: MUTED }));
    b.push(ln(x + 16, sy, x + w, sy, "#55534d", 1));
    fretsOf(s, pc, frets).forEach((f) => {
      b.push(`<circle cx="${fx(f) - (f ? (w - 16) / frets / 2 : -2)}" cy="${sy}" r="8" fill="#e03131"/>`);
      b.push(t(fx(f) - (f ? (w - 16) / frets / 2 : -2), sy + 3.5, String(f), { size: 8.5, fill: "#fff", anchor: "middle", weight: 700 }));
    });
  });
  for (let n = 0; n <= frets; n++) b.push(ln(fx(n), y - 8, fx(n), y + (strings.length - 1) * 22 + 8, n === 0 ? INK : RULE, n === 0 ? 2.5 : 0.7));
  return b.join("");
}

function week1Cards() {
  const W = 8.5 * IN, H = 11 * IN, cw = W - 72, ch = 4.4 * IN, x = 36;
  const g = pcOf("G");
  const cards = [
    tent(x, 0, cw, ch, "Kettle · find them all", "Every G on strings 6 and 5",
      t(x + 18, ch / 2 + 82, "Picture the neck. Find each one before the water boils.", { size: 11, fill: "#3d3c38" }),
      t(x + 18, 50, "Frets 0–12: string 6 fret 3 · string 5 fret 10", { size: 12, weight: 600 }) + miniFrets(x + 18, 74, cw - 60, g, [5, 6])),
    tent(x, 0, cw, ch, "Mirror · sing it", "1 – 3 – 5 – 3 – 1",
      t(x + 18, ch / 2 + 82, "Hum it before brushing. Start on any comfortable note.", { size: 11, fill: "#3d3c38" }),
      t(x + 18, 50, "do – mi – sol – mi – do. In C: C E G E C.", { size: 12, weight: 600 }) +
      t(x + 18, 72, "Check the 3 with a tuner sometimes — it is the one most people sing flat.", { size: 10.5, fill: "#3d3c38" })),
    tent(x, 0, cw, ch, "Door · song of the week", "Where is home on string 6?",
      t(x + 18, ch / 2 + 82, "Hum the song's home note on the way out. Find the fret by tonight.", { size: 11, fill: "#3d3c38" }),
      t(x + 18, 50, "Song: ______________________________", { size: 12 }) +
      t(x + 18, 78, "Home note: _______   string 6 fret ____   string 5 fret ____", { size: 12 })),
    tent(x, 0, cw, ch, "Desk · spell it", "G major · D major · F major",
      t(x + 18, ch / 2 + 82, "One letter per degree. Spell all three before opening the laptop.", { size: 11, fill: "#3d3c38" }),
      ["G", "D", "F"].map((r, i) => t(x + 18, 52 + i * 22, `${r} major:  ${majorScale(r).join("  ")}`, { size: 12.5, weight: i === 2 ? 600 : 500 })).join("")),
    tent(x, 0, cw, ch, "Bedside · evening recall", "Three things I learned today",
      t(x + 18, ch / 2 + 82, "No peeking. Then one sound you can still hear in your head.", { size: 11, fill: "#3d3c38" }),
      t(x + 18, 50, "Lights out at ______.", { size: 12, weight: 600 }) +
      t(x + 18, 72, "Replay today's hardest bit once, slowly, in your head.", { size: 10.5, fill: "#3d3c38" })),
  ];
  // two cards per letter page
  const pages: string[] = [];
  for (let i = 0; i < cards.length; i += 2) {
    const pair = cards.slice(i, i + 2).map((c, k) => `<g transform="translate(0 ${36 + k * (ch + 30)})">${c}</g>`).join("");
    pages.push(svg(W, H, pair + t(W / 2, H - 24, "Cut on the dotted lines, fold on the dashed line, print side out.", { size: 8.5, fill: MUTED, anchor: "middle" }), "Week 1 prompt cards"));
  }
  return pages.join('<div class="pb"></div>');
}

const progressGrid = () => {
  const W = 11 * IN, H = 8.5 * IN, x = 40, top = 104, rowH = 36, cell = 30;
  const metrics = ["Fret s/note", "Degrees %", "Chords %", "Sing ¢", "Bars/10′"];
  const b: string[] = [
    t(x, 46, "TWELVE WEEKS", { size: 9, fill: MUTED, ls: 2, weight: 600 }),
    t(x, 72, "One box per day. Fill it when every block is ticked.", { size: 18, weight: 700 }),
  ];
  const gx = x + 250;
  DAY_NAMES.forEach((d, i) => b.push(t(gx + i * (cell + 4) + cell / 2, top - 8, d, { size: 8.5, fill: MUTED, anchor: "middle", weight: 600 })));
  const mx = gx + 7 * (cell + 4) + 18;
  metrics.forEach((m, i) => b.push(t(mx + i * 52 + 24, top - 8, m, { size: 7.5, fill: MUTED, anchor: "middle", weight: 600 })));
  WEEKS.forEach((w, r) => {
    const y = top + r * rowH;
    b.push(t(x, y + 19, String(w.week), { size: 13, weight: 700 }));
    b.push(t(x + 22, y + 19, w.title.length > 40 ? w.title.slice(0, 39) + "…" : w.title, { size: 9, fill: "#3d3c38" }));
    for (let d = 0; d < 7; d++) b.push(`<rect x="${gx + d * (cell + 4)}" y="${y + 2}" width="${cell}" height="${cell}" rx="5" fill="none" stroke="${d >= 5 ? "#bdb9ab" : "#8a887f"}" stroke-width="1.1"${d >= 5 ? ' stroke-dasharray="3 2"' : ""}/>`);
    metrics.forEach((_, i) => b.push(ln(mx + i * 52 + 4, y + 26, mx + i * 52 + 46, y + 26, RULE, 0.8)));
    if ([4, 8, 12].includes(w.week)) b.push(t(gx - 10, y + 21, "exam", { size: 7.5, fill: "#e03131", anchor: "end", weight: 700 }));
  });
  b.push(t(x, H - 24, "Dashed boxes: Day 6 integration and Day 7 rest + review. Write benchmark numbers on the right every Sunday; Week 0 baseline goes here: ________", { size: 8.5, fill: MUTED }));
  return svg(W, H, b.join(""), "12-week progress grid with a box per day and benchmark columns");
};

const starterCards = () => {
  const W = 8.5 * IN, H = 11 * IN, x = 40, w = W - 80;
  const b = [t(x, 46, "ANKI STARTER CARDS · WEEK 1", { size: 9, fill: MUTED, ls: 2, weight: 600 }), t(x, 70, "30 cards, 10 new a day", { size: 18, weight: 700 })];
  STARTER_CARDS.forEach(([q, a], i) => {
    const y = 104 + i * 21;
    b.push(ln(x, y + 6, x + w, y + 6, FAINT));
    b.push(t(x, y, `${i + 1}.`, { size: 9.5, fill: MUTED }));
    b.push(t(x + 24, y, q, { size: 10.5 }));
    b.push(t(x + w, y, a, { size: 10.5, weight: 600, anchor: "end" }));
  });
  return svg(W, H, b.join(""), "List of the 30 Week 1 Anki starter cards");
};

export const POSTERS: Poster[] = [
  { id: "fretboard-blank", title: "Blank fretboard (dry-erase)", paper: "11 × 17 in (A3), landscape — laminate it", page: "17in 11in", where: "Practice corner, eye level", body: blankFretboard },
  { id: "session-card", title: "Session card", paper: "Letter, portrait — laminate it", page: "8.5in 11in", where: "On the music stand", body: sessionCard },
  { id: "week-01-cards", title: "Week 1 prompt cards (5)", paper: "Letter, 3 sheets — cut and fold", page: "8.5in 11in", where: "Kettle · mirror · door · desk · bedside", body: week1Cards },
  { id: "progress-grid", title: "12-week progress wall", paper: "Letter, landscape", page: "11in 8.5in", where: "Practice corner or hallway", body: progressGrid },
  { id: "answer-key", title: "Fretboard answer key", paper: "Letter, landscape", page: "11in 8.5in", where: "In a drawer — for checking only", body: answerKey },
  { id: "anki-starter", title: "Anki starter cards list", paper: "Letter, portrait", page: "8.5in 11in", where: "Beside you while adding cards", body: starterCards },
];
