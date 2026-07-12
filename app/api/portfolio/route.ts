import { NextResponse } from "next/server";
import { z } from "zod";
import { databaseError, getApiUser, unauthorized } from "@/lib/auth/api";
import { createClient } from "@/lib/supabase/server";

const positionSchema = z.object({
  symbol: z.string().trim().min(1).max(32).transform((value) => value.toUpperCase()),
  name: z.string().trim().min(1).max(120),
  assetType: z.string().trim().min(1).max(40).default("unknown"),
  quantity: z.coerce.number().positive().finite(),
  averageCost: z.coerce.number().min(0).finite(),
  currency: z.string().trim().length(3).transform((value) => value.toUpperCase()).default("USD"),
});

async function getDefaultPortfolio(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("portfolios")
    .select("id, name, base_currency")
    .eq("user_id", userId)
    .eq("is_default", true)
    .single();
  return { supabase, portfolio: data, error };
}

export async function GET() {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const { supabase, portfolio, error } = await getDefaultPortfolio(user.id);
  if (error || !portfolio) return databaseError();

  const { data: positions, error: positionsError } = await supabase
    .from("portfolio_positions")
    .select("id, symbol, name, asset_type, quantity, average_cost, currency, created_at, updated_at")
    .eq("portfolio_id", portfolio.id)
    .order("created_at", { ascending: false });

  if (positionsError) return databaseError();
  return NextResponse.json({ portfolio, positions: positions ?? [] });
}

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const body = positionSchema.safeParse(await request.json());
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "Invalid position." }, { status: 400 });

  const { supabase, portfolio, error } = await getDefaultPortfolio(user.id);
  if (error || !portfolio) return databaseError();

  const { error: saveError } = await supabase.from("portfolio_positions").upsert(
    {
      portfolio_id: portfolio.id,
      user_id: user.id,
      symbol: body.data.symbol,
      name: body.data.name,
      asset_type: body.data.assetType,
      quantity: body.data.quantity,
      average_cost: body.data.averageCost,
      currency: body.data.currency,
    },
    { onConflict: "portfolio_id,symbol" },
  );

  if (saveError) return databaseError();
  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE(request: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const symbol = new URL(request.url).searchParams.get("symbol")?.trim().toUpperCase();
  if (!symbol) return NextResponse.json({ error: "Symbol is required." }, { status: 400 });

  const supabase = await createClient();
  const { error } = await supabase
    .from("portfolio_positions")
    .delete()
    .eq("user_id", user.id)
    .eq("symbol", symbol);

  if (error) return databaseError();
  return NextResponse.json({ ok: true });
}
