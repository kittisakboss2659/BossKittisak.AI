import { NextResponse } from "next/server";
import { databaseError, getApiUser, unauthorized } from "@/lib/auth/api";
import { getPortfolioSummary } from "@/lib/portfolio-summary";

export async function GET() {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const summary = await getPortfolioSummary(user.id);
  if (!summary) return databaseError();

  return NextResponse.json(summary);
}
