import { NextResponse } from "next/server";
import { postersFor } from "@/lib/posters";
import { getLang } from "@/i18n/lang";
import { UI } from "@/i18n/ui";

/**
 * One poster as a standalone printable page: exact paper size, no margins,
 * no app chrome. Safari's Share → Print (or Save as PDF) gives a file that
 * works offline.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const t = UI[lang].posters;
  const p = postersFor(lang).find((x) => x.id === id);
  if (!p) return new NextResponse("Not found", { status: 404 });
  const html = `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${p.title} · Course</title>
<style>
@page { size: ${p.page}; margin: 0; }
html, body { margin: 0; background: #fff; }
svg { display: block; }
.pb { break-after: page; height: 0; }
@media screen {
  body { background: #e9e8e3; padding: 24px; }
  svg { background: #fff; margin: 0 auto 24px; box-shadow: 0 2px 12px rgba(0,0,0,.12); max-width: 100%; height: auto; }
  .bar { max-width: 900px; margin: 0 auto 16px; font: 14px -apple-system, system-ui, sans-serif; display: flex; gap: 12px; align-items: center; }
  .bar a, .bar button { font: 600 14px -apple-system, system-ui, sans-serif; padding: 10px 16px; border-radius: 999px; border: 1px solid #c9c7bd; background: #fff; color: #1f1f1d; text-decoration: none; cursor: pointer; }
}
@media print { .bar { display: none; } }
</style></head>
<body>
<div class="bar"><a href="/course/posters">${t.back}</a><button onclick="print()">${t.print}</button><span>${p.paper}</span></div>
${p.body()}
</body></html>`;
  return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
