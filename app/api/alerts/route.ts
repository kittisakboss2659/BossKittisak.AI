import { NextResponse } from "next/server";
import { z } from "zod";
import { databaseError, getApiUser, unauthorized } from "@/lib/auth/api";
import { createClient } from "@/lib/supabase/server";

const CONDITION_TYPES = ["price_above", "price_below", "change_percent_above", "change_percent_below", "boss_score_above", "boss_score_below", "risk_above"] as const;

const alertRuleSchema = z.object({
  symbol: z.string().trim().min(1).max(32).transform((value) => value.toUpperCase()),
  conditionType: z.enum(CONDITION_TYPES),
  threshold: z.coerce.number().finite(),
});

export async function GET() {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("alert_rules")
    .select("id, symbol, condition_type, threshold, is_active, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) return databaseError();
  return NextResponse.json({ rules: data ?? [] });
}

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const body = alertRuleSchema.safeParse(await request.json());
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "Invalid alert rule." }, { status: 400 });

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("alert_rules")
    .insert({
      user_id: user.id,
      symbol: body.data.symbol,
      condition_type: body.data.conditionType,
      threshold: body.data.threshold,
    })
    .select("id")
    .single();

  if (error || !data) return databaseError();
  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}

export async function DELETE(request: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Alert rule id is required." }, { status: 400 });

  const supabase = await createClient();
  const { error } = await supabase.from("alert_rules").delete().eq("id", id).eq("user_id", user.id);

  if (error) return databaseError();
  return NextResponse.json({ ok: true });
}
