// The Russian content must mirror the English one: same ids, minutes, flags,
// links and cards, so progress is shared and nothing is missing a translation.
import { contentFor } from "../src/content";

const en = contentFor("en"), ru = contentFor("ru");
const errs: string[] = [];
const eq = (where: string, a: unknown, b: unknown) => { if (JSON.stringify(a) !== JSON.stringify(b)) errs.push(`${where}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); };
const latin = /\b(the|and|with|then|from|your|play|each|chord|string|week|day)\b/i;
const lat = (where: string, s: string) => { if (latin.test(s.replace(/\*\*[^*]*\*\*/g, (m) => (/[а-яё]/i.test(m) ? m : "")))) errs.push(`${where}: untranslated? "${s.slice(0, 80)}"`); };

eq("weeks", en.weeks.length, ru.weeks.length);
en.weeks.forEach((w, i) => {
  const r = ru.weeks[i];
  eq(`w${w.week}`, [w.week, w.lesson, w.ready, w.cards.length, w.doneWhen.length], [r.week, r.lesson, r.ready, r.cards.length, r.doneWhen.length]);
  [r.title, r.summary, r.song, r.phase, ...r.doneWhen].forEach((s) => lat(`w${w.week} meta`, s));
  w.cards.forEach((c, k) => {
    const rc = r.cards[k];
    eq(`w${w.week} card${k}`, [c.fretboard, c.answer.length], [rc.fretboard, rc.answer.length]);
    [rc.place, rc.kind, rc.title, rc.hint, ...rc.answer].forEach((s) => lat(`w${w.week} card${k}`, s));
  });
  w.days.forEach((d, j) => {
    const rd = r.days[j];
    eq(`w${w.week}d${d.day}`, [d.day, d.kind, d.blocks.length], [rd.day, rd.kind, rd.blocks.length]);
    [rd.title, rd.goal].forEach((s) => lat(`w${w.week}d${d.day}`, s));
    d.blocks.forEach((b, k) => {
      const rb = rd.blocks[k];
      const where = `w${w.week}d${d.day}:${b.id}`;
      eq(where, [b.id, b.minutes, !!b.optional, !!b.anytime, !!b.journal, !!b.showsYesterday, b.steps.length, (b.links ?? []).map((l) => l.href)],
        [rb.id, rb.minutes, !!rb.optional, !!rb.anytime, !!rb.journal, !!rb.showsYesterday, rb.steps.length, (rb.links ?? []).map((l) => l.href)]);
      [rb.title, ...rb.steps, ...(rb.links ?? []).map((l) => l.label)].forEach((s) => lat(where, s));
    });
  });
});
eq("setup", en.setup.map((s) => [s.id, s.tasks.map((t) => [t.id, !!t.optional, t.steps.length, (t.links ?? []).map((l) => l.href)])]),
  ru.setup.map((s) => [s.id, s.tasks.map((t) => [t.id, !!t.optional, t.steps.length, (t.links ?? []).map((l) => l.href)])]));
ru.setup.forEach((s) => s.tasks.forEach((t) => [t.title, t.why, ...t.steps].forEach((x) => lat(`setup:${t.id}`, x))));
eq("metrics", en.metrics.map((m) => [m.id, m.better, m.min, m.max, m.step]), ru.metrics.map((m) => [m.id, m.better, m.min, m.max, m.step]));
eq("starter", en.starterCards.length, ru.starterCards.length);
if (en.weeks === ru.weeks) errs.push("Russian weeks are the English ones");

console.log(errs.length ? errs.join("\n") : "Russian content mirrors English: OK");
process.exit(errs.length ? 1 : 0);
