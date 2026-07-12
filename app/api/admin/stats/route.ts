import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/rbac";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const guard = await requireAdminApi();
  if ("error" in guard) return guard.error;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_dashboard_stats");
  if (error) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  return NextResponse.json({ stats: data }, { headers: { "Cache-Control": "private, no-store" } });
}
