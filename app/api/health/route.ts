import { NextResponse } from "next/server";

// Liveness probe: process is up and able to handle requests. Deliberately
// checks nothing external (no DB, no third-party APIs) — a slow or down
// dependency should surface via /api/ready, not cause the orchestrator to
// kill and restart an otherwise-healthy process.
export async function GET() {
  return NextResponse.json(
    { status: "ok", timestamp: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
