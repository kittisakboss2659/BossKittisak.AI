import { NextResponse } from "next/server";
import { databaseError, getApiUser, unauthorized } from "@/lib/auth/api";
import { getPortfolioSummary } from "@/lib/portfolio-summary";

// Kept as a standalone endpoint for API consumers that only need the advisor
// statements. The web UI itself reads `advisor` off /api/portfolio/holdings
// instead of calling this separately, to avoid computing the summary twice.
export async function GET() {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const summary = await getPortfolioSummary(user.id);
  if (!summary) return databaseError();

  return NextResponse.json({ ...summary.advisor, asOf: summary.asOf });
}
