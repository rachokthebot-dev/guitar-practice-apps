import type { Block, Day, Link } from "../types";
import { lessonPart, metro } from "../days";

// The links are the same in both languages; only their labels change.
export { chordQuality, degrees, lessonPart, melodyEar, metro, modesEar, playProgression, progressionEar } from "../days";
export const DRILL: Link = { label: "Случайные позиции", href: "/course/benchmarks#drill" };

/* ---------- blocks every practice day shares ----------------------- */

export const prime = (goal: string): Block => ({
  id: "prime",
  title: "Настрой",
  minutes: 1,
  steps: [
    `Запишите цель на сегодня на карточке занятия: **${goal}**`,
    "Телефон — в другой комнате или в режиме «Фокусирование». Тюнер и бурдон наготове.",
  ],
});

export const anki = (extra?: string): Block => ({
  id: "anki",
  title: "Повторение в Anki",
  minutes: 10,
  anytime: true,
  steps: [
    "В любое время дня — например, за утренним кофе. Пройдите все карточки на сегодня, потом новые.",
    "Отвечайте вслух, прежде чем перевернуть карточку. Оценивайте честно: **Снова**, если думали дольше пары секунд.",
    ...(extra ? [extra] : []),
  ],
});

export const close: Block = {
  id: "close",
  title: "Итог",
  minutes: 2,
  steps: [
    "Скажите вслух одной фразой, **почему** сегодняшняя идея работает, — как будто объясняете её ученику.",
    "Запишите три строки ниже. Завтра первый вопрос покажут вам снова.",
  ],
  journal: true,
};

export const run: Block = {
  id: "run",
  title: "Пробежка (в дни пробежек)",
  minutes: 0,
  optional: true,
  steps: [
    "В дни пробежек выходите **в пределах примерно 20 минут** после занятия. Интенсивная нагрузка сильнее всего помогала закрепить моторные навыки, когда шла сразу после практики.",
    "Лёгкая пробежка? Поставьте песню недели на повтор и вслушивайтесь в её тонику.",
  ],
};

/* ---------- a whole practice day from its parts -------------------- */

export interface LoopSpec {
  title: string;
  goal: string;
  recall: string[];
  lesson: { file: string; part: string; title: string; steps: string[] };
  ear: { title: string; steps: string[]; links?: Link[] };
  hands: { title: string; steps: string[]; links?: Link[] };
  music: { title?: string; steps: string[]; links?: Link[] };
  recallLinks?: Link[];
  ankiExtra?: string;
}

/** Days 1–5: prime → recall → lesson part → ear → hands → song → close (+ Anki, + run). */
export function loopDay(week: number, day: number, s: LoopSpec): Day {
  return {
    day,
    kind: "loop",
    title: s.title,
    goal: s.goal,
    blocks: [
      prime(s.goal),
      { id: "retrieve", title: "Вспомнить без подсказок", minutes: 5, showsYesterday: true, steps: ["Сначала — вчерашний вопрос (выше).", ...s.recall], links: s.recallLinks },
      { id: "lesson", title: s.lesson.title, minutes: 7, steps: s.lesson.steps, links: [{ label: s.lesson.title, href: lessonPart(s.lesson.file, week, day, s.lesson.part) }] },
      { id: "ear", title: s.ear.title, minutes: 10, steps: s.ear.steps, links: s.ear.links },
      {
        id: "hands",
        title: s.hands.title,
        minutes: 12,
        steps: ["Три темы, **по 2 минуты, два круга** (таймер метронома на 2:00). Между темами — 10–20 с отдыха, руки с грифа.", ...s.hands.steps, "Медленно настолько, чтобы играть без ошибок. Ошиблись — остановитесь и исправьте именно это место, прежде чем идти дальше."],
        links: s.hands.links ?? [{ label: "Метроном · таймер 2 мин", href: metro(60, 120) }],
      },
      { id: "music", title: s.music.title ?? "Песня недели", minutes: 4, steps: s.music.steps, links: s.music.links },
      close,
      anki(s.ankiExtra),
      run,
    ],
  };
}

/** Day 6: real music, no drills. */
export function integrationDay(goal: string, songSteps: string[], recordStep: string): Day {
  return {
    day: 6,
    kind: "integration",
    title: "День интеграции: музыка без упражнений",
    goal,
    blocks: [
      { id: "songs", title: "Три песни на слух", minutes: 25, steps: songSteps },
      { id: "record", title: "Запись на одну минуту", minutes: 5, steps: [recordStep] },
      close,
      anki(),
    ],
  };
}

/** Day 7: Anki only, then the weekly review. */
export function restDay(week: number, benchmarkSteps: string[], extra?: Block[]): Day {
  const last = week === 12;
  return {
    day: 7,
    kind: "rest",
    title: "День отдыха и итоги недели",
    goal: last ? "Повторение, итоговый экзамен и что дальше" : `Только повторение, потом план на неделю ${week + 1}`,
    blocks: [
      { ...anki(), steps: ["Только карточки на сегодня, меньше 10 минут. Новых карточек сегодня нет."] },
      ...(extra ?? []),
      {
        id: "benchmarks",
        title: "Еженедельные замеры",
        minutes: 8,
        steps: benchmarkSteps,
        links: [{ label: "Замеры", href: "/course/benchmarks" }],
      },
      ...(last
        ? []
        : [
            {
              id: "rotate",
              title: "Смена плакатов",
              minutes: 6,
              steps: [
                `Распечатайте карточки-подсказки недели ${week + 1} на странице «Плакаты» и замените все пять.`,
                "Переложите карточки Лейтнера и сотрите маркерный гриф.",
                `Выберите песню недели ${week + 1}.`,
              ],
              links: [{ label: "Плакаты", href: "/course/posters" }],
            },
          ]),
      {
        id: "reflect",
        title: "Итоги недели",
        minutes: 3,
        steps: [
          last
            ? "В дневнике ниже: что изменилось сильнее всего за двенадцать недель, три навыка, которые хотите развивать дальше, и что будете играть завтра первым делом."
            : `В дневнике ниже: что получилось на этой неделе, что не получилось и одно изменение на неделю ${week + 1}.`,
        ],
        journal: true,
      },
    ],
  };
}
