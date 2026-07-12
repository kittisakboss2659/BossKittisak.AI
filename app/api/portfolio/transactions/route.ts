import { NextResponse } from "next/server";
import { z } from "zod";
import { databaseError, getApiUser, unauthorized } from "@/lib/auth/api";
import { createClient } from "@/lib/supabase/server";
import { computeCashDelta, type TransactionType } from "@/lib/portfolio-ledger";

const TRANSACTION_TYPES = ["buy", "sell", "deposit", "withdrawal", "fee", "dividend", "split"] as const;

const transactionSchema = z.object({
  symbol: z.string().trim().min(1).max(32).transform((value) => value.toUpperCase()),
  name: z.string().trim().min(1).max(120),
  assetType: z.string().trim().min(1).max(40).default("unknown"),
  transactionType: z.enum(TRANSACTION_TYPES),
  quantity: z.coerce.number().min(0).finite().default(0),
  price: z.coerce.number().min(0).finite().default(0),
  fee: z.coerce.number().min(0).finite().default(0),
  amount: z.coerce.number().min(0).finite().default(0),
  currency: z.string().trim().length(3).transform((value) => value.toUpperCase()).default("USD"),
  occurredAt: z.string().datetime().optional(),
  notes: z.string().trim().max(500).optional(),
});

function validateByType(data: z.infer<typeof transactionSchema>): string | null {
  switch (data.transactionType) {
    case "buy":
    case "sell":
      if (data.quantity <= 0) return "Quantity must be greater than zero.";
      if (data.price <= 0) return "Price must be greater than zero.";
      return null;
    case "split":
      if (data.quantity <= 0) return "Quantity must be greater than zero.";
      return null;
    case "deposit":
    case "withdrawal":
    case "fee":
    case "dividend":
      if (data.amount <= 0) return "Amount must be greater than zero.";
      return null;
    default:
      return null;
  }
}

async function getDefaultPortfolio(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("portfolios")
    .select("id, base_currency")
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

  const { data: transactions, error: txError } = await supabase
    .from("portfolio_transactions")
    .select("id, symbol, name, asset_type, transaction_type, quantity_delta, price, fee, cash_delta, currency, occurred_at, notes, created_at")
    .eq("portfolio_id", portfolio.id)
    .order("occurred_at", { ascending: false });

  if (txError) return databaseError();
  return NextResponse.json({ transactions: transactions ?? [] });
}

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const body = transactionSchema.safeParse(await request.json());
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "Invalid transaction." }, { status: 400 });

  const typeError = validateByType(body.data);
  if (typeError) return NextResponse.json({ error: typeError }, { status: 400 });

  const symbol = ["deposit", "withdrawal"].includes(body.data.transactionType) ? "CASH" : body.data.symbol;
  const name = symbol === "CASH" ? "Cash" : body.data.name;

  const cashDelta = computeCashDelta({
    transactionType: body.data.transactionType as TransactionType,
    quantity: body.data.quantity,
    price: body.data.price,
    fee: body.data.fee,
    amount: body.data.amount,
  });

  const { supabase, portfolio, error } = await getDefaultPortfolio(user.id);
  if (error || !portfolio) return databaseError();

  const { data: inserted, error: insertError } = await supabase
    .from("portfolio_transactions")
    .insert({
      portfolio_id: portfolio.id,
      user_id: user.id,
      symbol,
      name,
      asset_type: body.data.assetType,
      transaction_type: body.data.transactionType,
      quantity_delta: body.data.quantity,
      price: body.data.price,
      fee: body.data.fee,
      cash_delta: cashDelta,
      currency: body.data.currency,
      occurred_at: body.data.occurredAt ?? new Date().toISOString(),
      notes: body.data.notes ?? null,
    })
    .select("id")
    .single();

  if (insertError || !inserted) return databaseError();
  return NextResponse.json({ ok: true, id: inserted.id }, { status: 201 });
}
