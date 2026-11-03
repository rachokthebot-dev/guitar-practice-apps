import type { Lang } from "@/i18n/lang";
import { STARTER_CARDS, WEEKS } from "./weeks";
import { SETUP } from "./setup";
import { METRICS } from "./benchmarks";

/**
 * The course content in one language. Both languages share every id (weeks,
 * days, blocks, setup tasks, metrics), so progress is the same whichever
 * language you read in.
 */
export interface CourseContent {
  weeks: typeof WEEKS;
  setup: typeof SETUP;
  metrics: typeof METRICS;
  starterCards: typeof STARTER_CARDS;
}

const EN: CourseContent = { weeks: WEEKS, setup: SETUP, metrics: METRICS, starterCards: STARTER_CARDS };
let RU: CourseContent = EN; // replaced once the Russian content is registered below

export function registerRussian(c: CourseContent) { RU = c; }
export const contentFor = (lang: Lang): CourseContent => (lang === "ru" ? RU : EN);
