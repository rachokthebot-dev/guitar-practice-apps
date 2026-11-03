import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { bridgeScript, lessonChrome, lessonContext } from "@/lib/lesson-bridge";
import { positionKeyFor, storageKeyFor } from "@/lib/progress";
import { getLang } from "@/i18n/lang";
import { UI } from "@/i18n/ui";

export const dynamic = "force-dynamic";

const LESSONS_DIR = path.join(process.cwd(), "lessons");

/** Serve a built lesson chapter with its saved progress injected. */
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;

  // The guide's own "all chapters" link points at index.html: send it home.
  // A relative Location, so the redirect stays on the proxy's origin.
  if (file === "index.html") return new NextResponse(null, { status: 307, headers: { location: "/course" } });

  const m = /^(ch\d{2})-[a-z0-9-]+\.html$/.exec(file);
  if (!m) return new NextResponse("Not found", { status: 404 });

  // Russian chapters live in lessons/ru/ under the same names; English until built.
  const lang = await getLang();
  let html: string;
  try {
    html = await readFile(path.join(LESSONS_DIR, lang === "ru" ? "ru" : "", file), "utf8");
  } catch {
    try {
      html = await readFile(path.join(LESSONS_DIR, file), "utf8");
    } catch {
      return new NextResponse("Lesson not built yet — run `npm run lessons`.", { status: 404 });
    }
  }

  const key = storageKeyFor(m[1]);
  const posKey = positionKeyFor(m[1]);
  const [row, pos] = await Promise.all([
    prisma.lessonState.findUnique({ where: { key } }),
    prisma.lessonState.findUnique({ where: { key: posKey } }),
  ]);
  let saved: string | null = null;
  try {
    const sec = pos ? (JSON.parse(pos.value) as { section?: unknown }).section : null;
    if (typeof sec === "string" && /^[a-z0-9]+$/.test(sec)) saved = sec;
  } catch {}
  const inject = bridgeScript(key, row?.value ?? null, "/course/api/lesson-state");

  // Before the first script, so the engine reads the seeded state.
  html = html.replace("<script>", inject + "\n<script>");
  const chrome = lessonChrome(lessonContext(new URL(req.url)), { key: posKey, saved, api: "/course/api/lesson-state" }, UI[lang].lesson);
  html = html.replace("</head>", chrome.head + "\n</head>");
  html = html.replace("</body>", chrome.tail + "\n</body>");
  return new NextResponse(html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}
