import { NextResponse } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

// Readiness probe: checks the dependencies the app actually needs to serve
// real traffic (env config present, Supabase reachable). Orchestrators
// should stop routing traffic here on failure without necessarily restarting
// the process — /api/health covers the "is the process alive" question.
export async function GET() {
  const checks: Record<string, "ok" | "fail"> = {};
  let ready = true;

  try {
    const { url } = getSupabaseConfig();
    checks.envConfig = "ok";

    const response = await fetch(`${url}/auth/v1/health`, {
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);
    // GoTrue's health endpoint responds even without an apikey header (401 on
    // missing key still proves the service is reachable); only a network
    // failure or timeout means Supabase itself is unreachable.
    checks.supabase = response ? "ok" : "fail";
    if (!response) ready = false;
  } catch {
    checks.envConfig = "fail";
    checks.supabase = "fail";
    ready = false;
  }

  return NextResponse.json(
    { status: ready ? "ready" : "not_ready", checks, timestamp: new Date().toISOString() },
    { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
