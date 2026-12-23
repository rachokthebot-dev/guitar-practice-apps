import { NextRequest } from "next/server";
import { forBridge } from "@/lib/bridge-cors";
import { presetFile } from "@/lib/tone-match";

/** One song's preset in HX Edit's .hlx format. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ songId: string }> }) {
  const file = await presetFile((await params).songId);
  return file ? forBridge(req, file) : forBridge(req, { error: "No matched preset for this song" }, 404);
}
