import { NextRequest } from "next/server";
import { forBridge } from "@/lib/bridge-cors";
import { listPresets } from "@/lib/tone-match";

export const dynamic = "force-dynamic";

/** Songs with a matched Helix preset. */
export async function GET(req: NextRequest) {
  return forBridge(req, await listPresets());
}
