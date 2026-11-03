"use client";

import { createContext, useContext } from "react";
import type { Lang } from "./lang";
import { UI, type Dict } from "./ui";

const Ctx = createContext<{ lang: Lang; t: Dict; weekTitles: string[] }>({ lang: "en", t: UI.en, weekTitles: [] });

/** The language, its interface strings, and the week titles for the sidebar. */
export function LangProvider({ lang, weekTitles, children }: { lang: Lang; weekTitles: string[]; children: React.ReactNode }) {
  return <Ctx.Provider value={{ lang, t: UI[lang], weekTitles }}>{children}</Ctx.Provider>;
}

/** Interface strings for client components. */
export const useT = () => useContext(Ctx);
