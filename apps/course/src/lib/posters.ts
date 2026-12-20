// Print-ready posters and cards, drawn as SVG from the same theory code the
// lessons use, so a printed answer can never disagree with the course.
// Units: 1 inch = 72 SVG units; every sheet is sized for its paper.

import { contentFor, type CourseContent } from "@/content";
import type { Lang } from "@/i18n/lang";
import { UI } from "@/i18n/ui";
import { fretsOf, noteAt, pcOf } from "./theory";

const IN = 72;
const INK = "#1f1f1d";
const MUTED = "#6b6a64";
const RULE = "#c9c7bd";
const FAINT = "#ecebe6";
const SANS = `-apple-system, "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif`;

const COLOURS = ["#e03131", "#1c7ed6", "#2f9e44", "#f08c00", "#9c36b5"];

const ruMin = (n: number) => (n % 10 === 1 && n % 100 !== 11 ? "минута" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "минуты" : "минут");

/** Every word printed on a sheet, per language. */
const STR = {
  en: {
    colours: ["Root", "3rd", "5th", "7th", "Tensions"],
    fbEyebrow: "FRETBOARD", fbTitle: "Fill it in from memory. Then check. Then wipe.",
    fbNote: "Real fret spacing: each fret is 2^(−1/12) of the one before",
    fbLabel: "Blank dry-erase fretboard, strings 1 to 6, frets 0 to 15, with the course colour code",
    akEyebrow: "ANSWER KEY", akTitle: "Every natural note, frets 0–15",
    akSub: "Use it to check, never to learn from. F and C, after the two half steps, are marked.",
    akFoot: "The octave shape: from string 6 or 5, two strings over and two frets up. From string 4 or 3, two strings over and three frets up.",
    akLabel: "Answer key: every natural note on the fretboard, frets 0 to 15",
    session: [
      ["Prime", 1, "Goal on this card. Phone away. Drone ready."],
      ["Recall", 5, "From memory first: yesterday's question, the blank fretboard."],
      ["Lesson", 7, "One chunk. Answer the checkpoint before scrolling on."],
      ["Ear lab", 10, "Cadence → sing the note → sing to 1 → answer."],
      ["Hands", 12, "Three topics, rotated. Slow enough to be right. Rest between."],
      ["Song", 4, "Use it on real music."],
      ["Close", 2, "Explain it aloud. Write: learned · fixed · tomorrow's question."],
    ] as [string, number, string][],
    scEyebrow: "THE SESSION", scTitle: "Same order, every time.",
    scSub: (n: number) => `${n} minutes. Short on time? 2 recall + 5 ear + 5 hands still counts.`,
    min: (m: number) => `${m} min`, scGoal: "Today's goal:", goalGap: 96, scAfter: "After: run within 20 minutes on run days.",
    scLabel: "Session card: the seven blocks of a practice session and their minutes",
    fold: "fold", answer: "ANSWER",
    cardsEyebrow: (n: number) => `WEEK ${n} PROMPT CARDS`, cardsFoot: "Cut on the dotted lines, fold on the dashed line, print side out.",
    cardsLabel: (n: number) => `Week ${n} prompt cards`,
    pgEyebrow: "TWELVE WEEKS", pgTitle: "One box per day. Fill it when every block is ticked.",
    pgMetrics: ["Fret s/note", "Degrees %", "Chords %", "Sing ¢", "Bars/10′"], pgExam: "exam", titleMax: 40,
    pgFoot: "Dashed boxes: Day 6 integration and Day 7 rest + review. Write benchmark numbers on the right every Sunday; Week 0 baseline goes here: ________",
    pgLabel: "12-week progress grid with a box per day and benchmark columns",
    stEyebrow: "ANKI STARTER CARDS · WEEK 1", stTitle: "30 cards, 10 new a day", stLabel: "List of the 30 Week 1 Anki starter cards",
    sheets: {
      blank: ["Blank fretboard (dry-erase)", "11 × 17 in (A3), landscape — laminate it", "Practice corner, eye level"],
      session: ["Session card", "Letter, portrait — laminate it", "On the music stand"],
      cardsTitle: (n: number) => `Week ${n} prompt cards (5)`,
      cards: ["Letter, 3 sheets — cut and fold", "Kettle · mirror · door · desk · bedside"],
      grid: ["12-week progress wall", "Letter, landscape", "Practice corner or hallway"],
      key: ["Fretboard answer key", "Letter, landscape", "In a drawer — for checking only"],
      anki: ["Anki starter cards list", "Letter, portrait", "Beside you while adding cards"],
    },
  },
  ru: {
    colours: ["Осн. тон", "Терция", "Квинта", "Септима", "Тенсии"],
    fbEyebrow: "ГРИФ", fbTitle: "Заполните по памяти. Проверьте. Сотрите.",
    fbNote: "Настоящая разметка ладов: каждый лад — 2^(−1/12) предыдущего",
    fbLabel: "Пустой маркерный гриф, струны 1–6, лады 0–15, с цветовым кодом курса",
    akEyebrow: "КЛЮЧ ОТВЕТОВ", akTitle: "Все натуральные ноты, лады 0–15",
    akSub: "Только для проверки, не для заучивания. F и C — сразу после двух полутонов — отмечены.",
    akFoot: "Октавная фигура: от 6-й или 5-й струны — через струну и на два лада выше. От 4-й или 3-й — через струну и на три лада выше.",
    akLabel: "Ключ ответов: все натуральные ноты на грифе, лады 0–15",
    session: [
      ["Настрой", 1, "Цель — на эту карточку. Телефон убран. Бурдон готов."],
      ["Вспомнить", 5, "Сначала по памяти: вчерашний вопрос, пустой гриф."],
      ["Урок", 7, "Одна часть. Ответьте на контроль, прежде чем листать."],
      ["Слух", 10, "Каденция → спеть ноту → пропеть до 1 → ответить."],
      ["Руки", 12, "Три темы по кругу. Медленно, но без ошибок. Отдых между."],
      ["Песня", 4, "Примените на настоящей музыке."],
      ["Итог", 2, "Объясните вслух. Запишите: понял · исправил · вопрос на завтра."],
    ] as [string, number, string][],
    scEyebrow: "ЗАНЯТИЕ", scTitle: "Каждый раз в том же порядке.",
    scSub: (n: number) => `${n} ${ruMin(n)}. Мало времени? 2 вспомнить + 5 слух + 5 руки — тоже считается.`,
    min: (m: number) => `${m} мин`, scGoal: "Цель на сегодня:", goalGap: 124, scAfter: "Потом: в дни пробежек — бег в течение 20 минут.",
    scLabel: "Карточка занятия: семь блоков и их минуты",
    fold: "сгиб", answer: "ОТВЕТ",
    cardsEyebrow: (n: number) => `НЕДЕЛЯ ${n} · КАРТОЧКИ-ПОДСКАЗКИ`, cardsFoot: "Режьте по пунктиру, сгибайте по штриховой линии, печатью наружу.",
    cardsLabel: (n: number) => `Карточки-подсказки недели ${n}`,
    pgEyebrow: "ДВЕНАДЦАТЬ НЕДЕЛЬ", pgTitle: "Клетка на день. Закрасьте, когда отмечены все блоки.",
    pgMetrics: ["Гриф с/нота", "Ступени %", "Аккорды %", "Пение ¢", "Такты"], pgExam: "экзамен", titleMax: 33,
    pgFoot: "Штриховые клетки: день 6 — интеграция, день 7 — отдых и итоги. Замеры (такты — за 10 минут) — справа, каждое воскресенье; исходные (неделя 0): ________",
    pgLabel: "Сетка прогресса на 12 недель: клетка на день и колонки замеров",
    stEyebrow: "СТАРТОВЫЕ КАРТОЧКИ ANKI · НЕДЕЛЯ 1", stTitle: "30 карточек, по 10 новых в день", stLabel: "Список 30 стартовых карточек Anki для недели 1",
    sheets: {
      blank: ["Пустой гриф (маркерный)", "A3 (11 × 17 дюймов), альбомная — заламинировать", "Угол для занятий, на уровне глаз"],
      session: ["Карточка занятия", "Letter/A4, книжная — заламинировать", "На пюпитре"],
      cardsTitle: (n: number) => `Карточки недели ${n} (5)`,
      cards: ["Letter/A4, 3 листа — вырезать и сложить", "Чайник · зеркало · дверь · стол · у кровати"],
      grid: ["Стена прогресса на 12 недель", "Letter/A4, альбомная", "Угол для занятий или коридор"],
      key: ["Ключ ответов к грифу", "Letter/A4, альбомная", "В ящике — только для проверки"],
      anki: ["Список стартовых карточек Anki", "Letter/A4, книжная", "Рядом, пока добавляете карточки"],
    },
  },
};
type Str = (typeof STR)["en"];

/** The marker colours from Setup. One code everywhere. */
export const colourCode = (lang: Lang): [string, string][] => STR[lang].colours.map((n, i) => [n, COLOURS[i]]);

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

function colourKey(L: Str, x: number, y: number, size: number) {
  return L.colours.map((n, i): [string, string] => [n, COLOURS[i]]).map(([name, c], i) => {
    const cx = x + i * size * 9;
    return `<circle cx="${cx + size / 2}" cy="${y - size / 3}" r="${size / 2}" fill="${c}"/>` + t(cx + size * 1.3, y, name, { size, fill: INK });
  }).join("");
}

/* ---------- the sheets ------------------------------------------- */

const blankFretboard = (L: Str) => {
  const W = 17 * IN, H = 11 * IN;
  const body =
    t(54, 64, L.fbEyebrow, { size: 13, fill: MUTED, ls: 3, weight: 600 }) +
    t(54, 96, L.fbTitle, { size: 26, weight: 600 }) +
    fretboard({ x: 120, y: 170, w: W - 190, h: 440, frets: 15, big: true }) +
    colourKey(L, 120, 720, 15) +
    t(W - 70, 720, L.fbNote, { size: 11, fill: MUTED, anchor: "end" });
  return svg(W, H, body, L.fbLabel);
};

const answerKey = (L: Str) => {
  const W = 11 * IN, H = 8.5 * IN;
  const body =
    t(36, 44, L.akEyebrow, { size: 9, fill: MUTED, ls: 2, weight: 600 }) +
    t(36, 66, L.akTitle, { size: 18, weight: 600 }) +
    t(36, 84, L.akSub, { size: 10, fill: MUTED }) +
    fretboard({
      x: 70, y: 130, w: W - 110, h: 290, frets: 15, big: false,
      label: (s, f) => {
        const n = noteAt(s, f);
        if (!n.natural) return null;
        const hot = n.name === "F" || n.name === "C";
        return { text: n.name, fill: hot ? "#e03131" : "#e9e5da", ink: hot ? "#fff" : INK };
      },
    }) +
    t(36, H - 40, L.akFoot, { size: 10, fill: MUTED });
  return svg(W, H, body, L.akLabel);
};


const sessionCard = (L: Str) => {
  const SESSION = L.session;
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
      t(x + w, y - 4, L.min(m), { size: 12, fill: MUTED, anchor: "end" }) +
      t(x + 36, y + 16, what, { size: 11.5, fill: "#3d3c38" });
  }).join("");
  const body =
    t(x, 64, L.scEyebrow, { size: 10, fill: MUTED, ls: 3, weight: 600 }) +
    t(x, 100, L.scTitle, { size: 28, weight: 700 }) +
    t(x, 126, L.scSub(total), { size: 11.5, fill: MUTED }) +
    strip + rows +
    ln(x, 700, x + w, 700, RULE) +
    t(x, 726, L.scGoal, { size: 13, weight: 600 }) + ln(x + L.goalGap, 728, x + w, 728, INK, 0.8) +
    t(x, 756, L.scAfter, { size: 11, fill: MUTED });
  return svg(W, H, body, L.scLabel);
};

/* A fold-in-half card: question below the fold, answer above it printed
 * upside down, so it stands as a tent with the answer on the back. */
function tent(L: Str, x: number, y: number, w: number, h: number, place: string, title: string, front: string, back: string) {
  const half = h / 2;
  return `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${RULE}" stroke-width="0.8" stroke-dasharray="2 3"/>
    ${ln(x, y + half, x + w, y + half, "#9d9b92", 0.8, "6 4")}
    ${t(x + w - 6, y + half - 4, L.fold, { size: 7, fill: MUTED, anchor: "end" })}
    <g transform="rotate(180 ${x + w / 2} ${y + half / 2})">${t(x + 18, y + 26, L.answer, { size: 8, fill: MUTED, ls: 2, weight: 600 })}${back}</g>
    <g>${t(x + 18, y + half + 26, place.toUpperCase(), { size: 8, fill: MUTED, ls: 2, weight: 600 })}${t(x + 18, y + half + 56, title, { size: 20, weight: 700 })}${front}</g>
  </g>`;
}

function miniFrets(x: number, y: number, w: number, pc: number, strings: number[], frets = 12) {
  // a two-string strip: evenly spaced, the answer marked
  const b: string[] = [];
  const fx = (n: number) => x + 16 + (n / frets) * (w - 16);
  [...strings].sort((a, b) => a - b).forEach((s, i) => {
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

/** A week's five fold-over cards, two per letter page. */
function weekCards(L: Str, c0: CourseContent, n: number) {
  const week = c0.weeks.find((w) => w.week === n)!;
  const W = 8.5 * IN, H = 11 * IN, cw = W - 72, ch = 4.4 * IN, x = 36;
  const cards = week.cards.map((c) => {
    const lines = c.answer.map((l, i) => t(x + 18, 50 + i * 21, l, { size: c.answer.length > 2 ? 11 : 12, weight: i === 0 ? 600 : 500 })).join("");
    const fb = c.fretboard ? miniFrets(x + 18, 50 + c.answer.length * 21 + 14, cw - 60, pcOf(c.fretboard.note), c.fretboard.strings) : "";
    return tent(L, x, 0, cw, ch, `${c.place} · ${c.kind}`, c.title,
      t(x + 18, ch / 2 + 82, c.hint, { size: 11, fill: "#3d3c38" }),
      lines + fb);
  });
  const pages: string[] = [];
  for (let i = 0; i < cards.length; i += 2) {
    const pair = cards.slice(i, i + 2).map((cd, k) => `<g transform="translate(0 ${36 + k * (ch + 30)})">${cd}</g>`).join("");
    pages.push(svg(W, H, pair +
      t(36, 22, L.cardsEyebrow(n), { size: 8, fill: MUTED, ls: 2, weight: 600 }) +
      t(W / 2, H - 24, L.cardsFoot, { size: 8.5, fill: MUTED, anchor: "middle" }), L.cardsLabel(n)));
  }
  return pages.join('<div class="pb"></div>');
}

const progressGrid = (L: Str, c0: CourseContent, days: string[]) => {
  const W = 11 * IN, H = 8.5 * IN, x = 40, top = 104, rowH = 36, cell = 30;
  const metrics = L.pgMetrics;
  const b: string[] = [
    t(x, 46, L.pgEyebrow, { size: 9, fill: MUTED, ls: 2, weight: 600 }),
    t(x, 72, L.pgTitle, { size: 18, weight: 700 }),
  ];
  const gx = x + 250;
  days.forEach((d, i) => b.push(t(gx + i * (cell + 4) + cell / 2, top - 8, d, { size: 8.5, fill: MUTED, anchor: "middle", weight: 600 })));
  const mx = gx + 7 * (cell + 4) + 10;
  metrics.forEach((m, i) => b.push(t(mx + i * 52 + 24, top - 8, m, { size: 7.5, fill: MUTED, anchor: "middle", weight: 600 })));
  c0.weeks.forEach((w, r) => {
    const y = top + r * rowH;
    b.push(t(x, y + 19, String(w.week), { size: 13, weight: 700 }));
    b.push(t(x + 22, y + 19, w.title.length > L.titleMax ? w.title.slice(0, L.titleMax - 1) + "…" : w.title, { size: 9, fill: "#3d3c38" }));
    for (let d = 0; d < 7; d++) b.push(`<rect x="${gx + d * (cell + 4)}" y="${y + 2}" width="${cell}" height="${cell}" rx="5" fill="none" stroke="${d >= 5 ? "#bdb9ab" : "#8a887f"}" stroke-width="1.1"${d >= 5 ? ' stroke-dasharray="3 2"' : ""}/>`);
    metrics.forEach((_, i) => b.push(ln(mx + i * 52 + 4, y + 26, mx + i * 52 + 46, y + 26, RULE, 0.8)));
    if ([4, 8, 12].includes(w.week)) b.push(t(gx - 10, y + 21, L.pgExam, { size: 7.5, fill: "#e03131", anchor: "end", weight: 700 }));
  });
  b.push(t(x, H - 24, L.pgFoot, { size: 8.5, fill: MUTED }));
  return svg(W, H, b.join(""), L.pgLabel);
};

const starterCards = (L: Str, c0: CourseContent) => {
  const W = 8.5 * IN, H = 11 * IN, x = 40, w = W - 80;
  const b = [t(x, 46, L.stEyebrow, { size: 9, fill: MUTED, ls: 2, weight: 600 }), t(x, 70, L.stTitle, { size: 18, weight: 700 })];
  c0.starterCards.forEach(([q, a], i) => {
    const y = 104 + i * 21;
    b.push(ln(x, y + 6, x + w, y + 6, FAINT));
    b.push(t(x, y, `${i + 1}.`, { size: 9.5, fill: MUTED }));
    b.push(t(x + 24, y, q, { size: 10.5 }));
    b.push(t(x + w, y, a, { size: 10.5, weight: 600, anchor: "end" }));
  });
  return svg(W, H, b.join(""), L.stLabel);
};

/** Every printable sheet, in one language. Ids are the same in both. */
export function postersFor(lang: Lang): Poster[] {
  const L = STR[lang], c = contentFor(lang), sh = L.sheets;
  return [
    { id: "fretboard-blank", title: sh.blank[0], paper: sh.blank[1], page: "17in 11in", where: sh.blank[2], body: () => blankFretboard(L) },
    { id: "session-card", title: sh.session[0], paper: sh.session[1], page: "8.5in 11in", where: sh.session[2], body: () => sessionCard(L) },
    ...c.weeks.filter((w) => w.ready && w.cards.length).map((w): Poster => ({
      id: `week-${String(w.week).padStart(2, "0")}-cards`,
      title: sh.cardsTitle(w.week),
      paper: sh.cards[0],
      page: "8.5in 11in",
      where: sh.cards[1],
      body: () => weekCards(L, c, w.week),
    })),
    { id: "progress-grid", title: sh.grid[0], paper: sh.grid[1], page: "11in 8.5in", where: sh.grid[2], body: () => progressGrid(L, c, UI[lang].days) },
    { id: "answer-key", title: sh.key[0], paper: sh.key[1], page: "11in 8.5in", where: sh.key[2], body: () => answerKey(L) },
    { id: "anki-starter", title: sh.anki[0], paper: sh.anki[1], page: "8.5in 11in", where: sh.anki[2], body: () => starterCards(L, c) },
  ];
}
