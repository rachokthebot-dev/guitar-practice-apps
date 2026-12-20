import { cookies } from "next/headers";

export type Lang = "en" | "ru";
import { LANG_COOKIE } from "./langCookie";
export { LANG_COOKIE };

/** The reader's language, from the switch in the sidebar. English by default. */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return v === "ru" ? "ru" : "en";
}
