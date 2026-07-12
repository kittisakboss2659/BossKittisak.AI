import { NextResponse } from "next/server";
import { z } from "zod";
import { databaseError, getApiUser, unauthorized } from "@/lib/auth/api";
import { createClient } from "@/lib/supabase/server";
import { computeCashDelta, type TransactionType } from "@/lib/portfolio-ledger";

const TRANSACTION_TYPES = ["buy", "sell", "deposit", "withdrawal", "fee", "dividend", "split"] as const;
const EXPECTED_HEADERS = ["symbol", "name", "assetType", "transactionType", "quantity", "price", "fee", "amount", "currency", "occurredAt", "notes"];

const rowSchema = z.object({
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

function validateByType(data: z.infer<typeof rowSchema>): string | null {
  if ((data.transactionType === "buy" || data.transactionType === "sell") && (data.quantity <= 0 || data.price <= 0)) {
    return "buy/sell rows require quantity and price greater than zero.";
  }
  if (data.transactionType === "split" && data.quantity <= 0) {
    return "split rows require quantity greater than zero.";
  }
  if (["deposit", "withdrawal", "fee", "dividend"].includes(data.transactionType) && data.amount <= 0) {
    return "deposit/withdrawal/fee/dividend rows require amount greater than zero.";
  }
  return null;
}

/** Minimal RFC-4180-style CSV line parser: handles quoted fields containing
 * commas, and escaped double-quotes ("") inside quoted fields. */
function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      fields.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  fields.push(current);
  return fields;
}

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const body = z.object({ csv: z.string().min(1).max(200_000) }).safeParse(await request.json());
  if (!body.success) return NextResponse.json({ error: "A CSV payload is required." }, { status: 400 });

  const lines = body.data.csv.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) return NextResponse.json({ error: "CSV must include a header row and at least one data row." }, { status: 400 });

  const headers = parseCsvLine(lines[0]).map((header) => header.trim());
  const missingHeaders = EXPECTED_HEADERS.filter((expected) => expected !== "notes" && expected !== "occurredAt" && !headers.includes(expected));
  if (missingHeaders.length > 0) {
    return NextResponse.json({ error: `CSV is missing required columns: ${missingHeaders.join(", ")}` }, { status: 400 });
  }

  const parsedRows: z.infer<typeof rowSchema>[] = [];
  const rowErrors: string[] = [];

  lines.slice(1).forEach((line, index) => {
    const values = parseCsvLine(line);
    const raw: Record<string, string> = {};
    headers.forEach((header, columnIndex) => {
      raw[header] = values[columnIndex] ?? "";
    });

    const result = rowSchema.safeParse(raw);
    if (!result.success) {
      rowErrors.push(`Row ${index + 2}: ${result.error.issues[0]?.message ?? "invalid data"}`);
      return;
    }
    const typeError = validateByType(result.data);
    if (typeError) {
      rowErrors.push(`Row ${index + 2}: ${typeError}`);
      return;
    }
    parsedRows.push(result.data);
  });

  // All-or-nothing: any invalid row rejects the whole batch before any write
  // happens, so an import failure can never partially corrupt the ledger.
  if (rowErrors.length > 0) {
    return NextResponse.json({ error: "CSV validation failed.", details: rowErrors }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: portfolio, error: portfolioError } = await supabase
    .from("portfolios")
    .select("id")
    .eq("user_id", user.id)
    .eq("is_default", true)
    .single();
  if (portfolioError || !portfolio) return databaseError();

  const { data: existing, error: existingError } = await supabase
    .from("portfolio_transactions")
    .select("symbol, transaction_type, quantity_delta, price, occurred_at")
    .eq("portfolio_id", portfolio.id);
  if (existingError) return databaseError();

  const existingKeys = new Set(
    (existing ?? []).map((row) => `${row.symbol}|${row.transaction_type}|${row.quantity_delta}|${row.price}|${row.occurred_at}`),
  );

  const rowsToInsert = parsedRows
    .map((data) => {
      const symbol = ["deposit", "withdrawal"].includes(data.transactionType) ? "CASH" : data.symbol;
      const occurredAt = data.occurredAt ?? new Date().toISOString();
      const key = `${symbol}|${data.transactionType}|${data.quantity}|${data.price}|${occurredAt}`;
      return { data, symbol, occurredAt, key };
    })
    .filter((row) => !existingKeys.has(row.key));

  const duplicateCount = parsedRows.length - rowsToInsert.length;

  if (rowsToInsert.length === 0) {
    return NextResponse.json({ ok: true, imported: 0, duplicatesSkipped: duplicateCount });
  }

  const { error: insertError } = await supabase.from("portfolio_transactions").insert(
    rowsToInsert.map(({ data, symbol, occurredAt }) => ({
      portfolio_id: portfolio.id,
      user_id: user.id,
      symbol,
      name: symbol === "CASH" ? "Cash" : data.name,
      asset_type: data.assetType,
      transaction_type: data.transactionType,
      quantity_delta: data.quantity,
      price: data.price,
      fee: data.fee,
      cash_delta: computeCashDelta({ transactionType: data.transactionType as TransactionType, quantity: data.quantity, price: data.price, fee: data.fee, amount: data.amount }),
      currency: data.currency,
      occurred_at: occurredAt,
      notes: data.notes ?? null,
    })),
  );

  // Single batch insert: either every row lands, or (on any DB-level failure)
  // none do — Postgres rejects the whole statement, so partial corruption
  // from this import can't happen.
  if (insertError) return databaseError();

  return NextResponse.json({ ok: true, imported: rowsToInsert.length, duplicatesSkipped: duplicateCount }, { status: 201 });
}
