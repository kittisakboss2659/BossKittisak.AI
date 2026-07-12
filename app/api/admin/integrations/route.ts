import { NextResponse } from "next/server";
import { requireSuperAdminApi } from "@/lib/auth/rbac";
import { getIntegrationStatuses } from "@/lib/integrations/registry";

export async function GET() {
  const guard = await requireSuperAdminApi();
  if ("error" in guard) return guard.error;

  return NextResponse.json({ integrations: getIntegrationStatuses() }, { headers: { "Cache-Control": "private, no-store" } });
}
