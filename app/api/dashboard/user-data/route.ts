import { NextResponse } from "next/server";
import { databaseError, getApiUser, unauthorized } from "@/lib/auth/api";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const supabase = await createClient();
  const [profileResult, watchlistResult, positionsResult] = await Promise.all([
    supabase.from("profiles").select("display_name, locale").eq("id", user.id).single(),
    supabase.from("watchlist_items").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("portfolio_positions").select("quantity, average_cost").eq("user_id", user.id),
  ]);

  if (profileResult.error || watchlistResult.error || positionsResult.error) return databaseError();

  const positions = positionsResult.data ?? [];
  const investedValue = positions.reduce(
    (sum, position) => sum + Number(position.quantity) * Number(position.average_cost),
    0,
  );

  return NextResponse.json({
    profile: {
      displayName: profileResult.data.display_name ?? user.email?.split("@")[0] ?? "Investor",
      locale: profileResult.data.locale,
    },
    watchlistCount: watchlistResult.count ?? 0,
    positionCount: positions.length,
    investedValue,
  });
}
