"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useT } from "@/i18n/LangProvider";
import { LANG_COOKIE } from "@/i18n/langCookie";

/** English / Русский. The choice is a cookie; progress is shared across both. */
export function LangSwitch() {
  const { lang, t } = useT();
  const router = useRouter();
  const [, start] = useTransition();
  const set = (l: "en" | "ru") => {
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    start(() => router.refresh());
  };
  const chip = (on: boolean) => `flex-1 h-11 sm:h-9 rounded-xl text-sm font-semibold transition-all ${on ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`;
  return (
    <div className="mb-2" aria-label={t.langLabel}>
      <div className="flex bg-muted rounded-2xl p-1" role="group">
        <button onClick={() => set("en")} className={chip(lang === "en")} aria-pressed={lang === "en"}>English</button>
        <button onClick={() => set("ru")} className={chip(lang === "ru")} aria-pressed={lang === "ru"}>Русский</button>
      </div>
    </div>
  );
}
