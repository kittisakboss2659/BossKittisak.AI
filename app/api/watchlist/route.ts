import { NextResponse } from "next/server";
import { z } from "zod";
import { databaseError, getApiUser, unauthorized } from "@/lib/auth/api";
import { createClient } from "@/lib/supabase/server";

const watchlistItemSchema = z.object({
  symbol: z.string().trim().min(1).max(32).transform((value) => value.toUpperCase()),
  name: z.string().trim().min(1).max(120),
  assetType: z.string().trim().min(1).max(40).default("unknown"),
  lastPriceText: z.string().trim().max(40).optional(),
});

async function getDefaultWatchlist(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("watchlists")
    .select("id, name")
    .eq("user_id", userId)
    .eq("is_default", true)
    .single();
  return { supabase, watchlist: data, error };
}

export async function GET() {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const { supabase, watchlist, error } = await getDefaultWatchlist(user.id);
  if (error || !watchlist) return databaseError();

  const { data: items, error: itemsError } = await supabase
    .from("watchlist_items")
    .select("id, symbol, name, asset_type, last_price_text, created_at")
    .eq("watchlist_id", watchlist.id)
    .order("created_at", { ascending: false });

  if (itemsError) return databaseError();
  return NextResponse.json({ watchlist, items: items ?? [] });
}

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const body = watchlistItemSchema.safeParse(await request.json());
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "Invalid asset." }, { status: 400 });

  const { supabase, watchlist, error } = await getDefaultWatchlist(user.id);
  if (error || !watchlist) return databaseError();

  const { error: saveError } = await supabase.from("watchlist_items").upsert(
    {
      watchlist_id: watchlist.id,
      user_id: user.id,
      symbol: body.data.symbol,
      name: body.data.name,
      asset_type: body.data.assetType,
      last_price_text: body.data.lastPriceText ?? null,
    },
    { onConflict: "watchlist_id,symbol" },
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
    .from("watchlist_items")
    .delete()
    .eq("user_id", user.id)
    .eq("symbol", symbol);

  if (error) return databaseError();
  return NextResponse.json({ ok: true });
}
