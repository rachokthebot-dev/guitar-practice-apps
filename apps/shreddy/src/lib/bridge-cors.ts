import { NextRequest, NextResponse } from "next/server";

/** JSON the HelixBridge editor may read: its page comes from the bridge, on this network, not from this app. */
export function forBridge(req: NextRequest, body: unknown, status = 200) {
  const origin = req.headers.get("origin") ?? "", ok = /^http:\/\/(helixbridge\.local|localhost|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d+)?$/.test(origin);
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", Vary: "Origin", ...(ok ? { "Access-Control-Allow-Origin": origin } : {}) } });
}
