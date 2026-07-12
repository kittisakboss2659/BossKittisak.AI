"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useTranslation } from "@/components/i18n/translation-provider";

type Transaction = {
  id: string;
  symbol: string;
  name: string;
  asset_type: string;
  transaction_type: string;
  quantity_delta: number | string;
  price: number | string;
  fee: number | string;
  cash_delta: number | string;
  currency: string;
  occurred_at: string;
  notes: string | null;
};

type PricedHolding = {
  symbol: string;
  name: string;
  currency: string;
  quantity: number;
  averageCost: number;
  realizedPnL: number;
  currentPrice: number | null;
  unrealizedPnL: number | null;
};

type Advisor = {
  statements: string[];
  disclosure: string;
  aiNarrative: {
    summary: string;
    diversification: string;
    concentrationWarning: string | null;
    rebalancingSuggestions: string[];
  } | null;
  aiAvailable: boolean;
};

type HoldingsSummary = {
  baseCurrency: string;
  holdings: PricedHolding[];
  cashBalances: Array<{ currency: string; balance: number }>;
  allocation: Array<{ symbol: string; percent: number }>;
  concentration: { symbol: string; percent: number } | null;
  totalMarketValueUsd: number;
  unpricedSymbols: string[];
  advisor: Advisor;
};

const TRANSACTION_TYPES = ["buy", "sell", "deposit", "withdrawal", "fee", "dividend", "split"] as const;

function money(value: number) {
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function LedgerSection() {
  const { t } = useTranslation();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<HoldingsSummary | null>(null);
  const [advisor, setAdvisor] = useState<Advisor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [transactionType, setTransactionType] = useState<(typeof TRANSACTION_TYPES)[number]>("buy");
  const [csvText, setCsvText] = useState("");
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      // A single /holdings call already includes advisor statements, computed
      // once alongside live pricing — no separate /advisor call needed.
      const [txResponse, holdingsResponse] = await Promise.all([
        fetch("/api/portfolio/transactions", { cache: "no-store" }),
        fetch("/api/portfolio/holdings", { cache: "no-store" }),
      ]);
      const txPayload = (await txResponse.json()) as { transactions?: Transaction[]; error?: string };
      const holdingsPayload = (await holdingsResponse.json()) as HoldingsSummary & { error?: string };

      if (!txResponse.ok || !holdingsResponse.ok) {
        throw new Error(txPayload.error ?? holdingsPayload.error ?? t("portfolio.loadError"));
      }

      setTransactions(txPayload.transactions ?? []);
      setSummary(holdingsPayload);
      setAdvisor(holdingsPayload.advisor);
      setError(null);
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : t("portfolio.loadError"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  async function addTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const form = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/portfolio/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: form.get("symbol") || "CASH",
          name: form.get("name") || "Cash",
          assetType: form.get("assetType") || "unknown",
          transactionType,
          quantity: form.get("quantity") || 0,
          price: form.get("price") || 0,
          fee: form.get("fee") || 0,
          amount: form.get("amount") || 0,
          currency: form.get("currency") || "USD",
          notes: form.get("notes") || undefined,
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? t("portfolio.saveError"));
      event.currentTarget.reset();
      setShowForm(false);
      await load();
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : t("portfolio.saveError"));
    } finally {
      setSubmitting(false);
    }
  }

  async function importCsv() {
    setImportStatus(null);
    setError(null);
    try {
      const response = await fetch("/api/portfolio/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: csvText }),
      });
      const payload = (await response.json()) as { error?: string; details?: string[]; imported?: number; duplicatesSkipped?: number };
      if (!response.ok) throw new Error(payload.details?.join(" ") ?? payload.error ?? t("portfolioLedger.importError"));
      setImportStatus(t("portfolioLedger.importResult", { imported: payload.imported ?? 0, skipped: payload.duplicatesSkipped ?? 0 }));
      setCsvText("");
      await load();
    } catch (importError: unknown) {
      setError(importError instanceof Error ? importError.message : t("portfolioLedger.importError"));
    }
  }

  const isCashOnly = transactionType === "deposit" || transactionType === "withdrawal";
  const needsAmount = ["deposit", "withdrawal", "fee", "dividend"].includes(transactionType);
  const needsQuantityPrice = transactionType === "buy" || transactionType === "sell" || transactionType === "split";

  return (
    <>
      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{t("portfolioLedger.title")}</h2>
            <p className="mt-1 text-sm text-slate-500">{t("portfolioLedger.subtitle")}</p>
          </div>
        </div>

        {error ? <p role="alert" className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600">{error}</p> : null}

        {loading ? (
          <div className="h-40 animate-pulse rounded-3xl bg-slate-900/[0.03]" />
        ) : summary ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-3xl border border-slate-900/[0.08] bg-white/70 p-5">
              <p className="text-sm text-slate-500">{t("portfolioLedger.totalValue")}</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">${money(summary.totalMarketValueUsd)}</p>
            </div>
            <div className="rounded-3xl border border-slate-900/[0.08] bg-white/70 p-5">
              <p className="text-sm text-slate-500">{t("portfolioLedger.largestPosition")}</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{summary.concentration ? `${summary.concentration.symbol} ${summary.concentration.percent}%` : "—"}</p>
            </div>
            <div className="rounded-3xl border border-slate-900/[0.08] bg-white/70 p-5">
              <p className="text-sm text-slate-500">{t("portfolioLedger.holdings")}</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{summary.holdings.length}</p>
            </div>
            <div className="rounded-3xl border border-slate-900/[0.08] bg-white/70 p-5">
              <p className="text-sm text-slate-500">{t("portfolioLedger.cash")} ({summary.baseCurrency})</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{money(summary.cashBalances.find((c) => c.currency === summary.baseCurrency)?.balance ?? 0)}</p>
            </div>
          </div>
        ) : null}

        {summary && summary.holdings.length > 0 ? (
          <div className="mt-4 overflow-hidden rounded-3xl border border-slate-900/[0.08] bg-white/70">
            {summary.holdings.map((holding) => (
              <div key={holding.symbol} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/[0.08] px-5 py-4 last:border-0">
                <div>
                  <p className="font-semibold text-slate-900">{holding.name}</p>
                  <p className="text-sm text-slate-500">{holding.quantity} {holding.symbol} · avg cost {holding.currency} {money(holding.averageCost)}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="text-slate-700">{holding.currentPrice !== null ? `${holding.currency} ${money(holding.currentPrice)}` : t("portfolioLedger.priceUnavailable")}</p>
                  <p className={holding.unrealizedPnL !== null && holding.unrealizedPnL >= 0 ? "text-emerald-600" : "text-red-600"}>
                    {holding.unrealizedPnL !== null ? `${holding.unrealizedPnL >= 0 ? "+" : ""}${money(holding.unrealizedPnL)} ${t("portfolioLedger.unrealized")}` : "—"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {summary && summary.unpricedSymbols.length > 0 ? (
          <p className="mt-3 text-xs text-amber-300">{t("portfolioLedger.livePricingUnavailable")}: {summary.unpricedSymbols.join(", ")}.</p>
        ) : null}

        {advisor ? (
          <div className="mt-4 rounded-3xl border border-slate-900/[0.08] bg-white/70 p-5">
            <p className="text-sm font-semibold text-slate-900">{t("portfolioLedger.advisor")}</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {advisor.statements.map((statement, index) => (
                <li key={index}>{statement}</li>
              ))}
            </ul>

            {advisor.aiNarrative ? (
              <div className="mt-4 border-t border-slate-900/[0.08] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{t("portfolioLedger.aiAdvisor")}</p>
                  {!advisor.aiAvailable && (
                    <span className="rounded-full border border-slate-900/[0.08] bg-slate-900/[0.03] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                      {t("asset.aiUnavailableBadge")}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-slate-700">{advisor.aiNarrative.summary}</p>
                <p className="mt-2 text-sm text-slate-500">{advisor.aiNarrative.diversification}</p>
                {advisor.aiNarrative.concentrationWarning && (
                  <p className="mt-2 text-sm text-amber-300">{advisor.aiNarrative.concentrationWarning}</p>
                )}
                {advisor.aiNarrative.rebalancingSuggestions.length > 0 && (
                  <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-500">
                    {advisor.aiNarrative.rebalancingSuggestions.map((suggestion, index) => (
                      <li key={index}>{suggestion}</li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}

            <p className="mt-4 text-xs text-slate-500">{advisor.disclosure}</p>
          </div>
        ) : null}
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{t("portfolioLedger.ledgerTitle")}</h2>
            <p className="mt-1 text-sm text-slate-500">{t("portfolioLedger.ledgerSubtitle")}</p>
          </div>
          <button onClick={() => setShowForm((value) => !value)} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-pink to-neon-blue px-4 py-3 text-sm font-semibold text-white">
            {t("portfolioLedger.recordTransaction")}
          </button>
        </div>

        {showForm ? (
          <form onSubmit={addTransaction} className="grid gap-4 rounded-3xl border border-slate-900/[0.08] bg-white/80 p-5 sm:grid-cols-2 lg:grid-cols-3">
            <label className="sr-only" htmlFor="transaction-type">{t("portfolioLedger.recordTransaction")}</label>
            <select id="transaction-type" value={transactionType} onChange={(event) => setTransactionType(event.target.value as typeof transactionType)} className="rounded-xl border border-slate-900/[0.08] bg-[#f1f5f9] px-3 py-3 text-slate-900">
              {TRANSACTION_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            {!isCashOnly ? (
              <>
                <input required name="symbol" maxLength={32} placeholder={t("portfolioLedger.symbol")} aria-label={t("portfolioLedger.symbol")} className="rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue" />
                <input required name="name" maxLength={120} placeholder={t("portfolioLedger.assetName")} aria-label={t("portfolioLedger.assetName")} className="rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue" />
              </>
            ) : null}
            {needsQuantityPrice ? (
              <>
                <input name="quantity" type="number" min="0" step="any" placeholder={t("portfolioLedger.quantity")} aria-label={t("portfolioLedger.quantity")} className="rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue" />
                {transactionType !== "split" ? (
                  <input name="price" type="number" min="0" step="any" placeholder={t("portfolioLedger.pricePerUnit")} aria-label={t("portfolioLedger.pricePerUnit")} className="rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue" />
                ) : null}
              </>
            ) : null}
            {needsAmount ? (
              <input name="amount" type="number" min="0" step="any" placeholder={t("portfolioLedger.amount")} aria-label={t("portfolioLedger.amount")} className="rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue" />
            ) : null}
            <input name="fee" type="number" min="0" step="any" placeholder={t("portfolioLedger.feeOptional")} aria-label={t("portfolioLedger.feeOptional")} className="rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue" />
            <input name="currency" defaultValue="USD" pattern="[A-Za-z]{3}" maxLength={3} placeholder="USD" aria-label="Currency" className="rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 uppercase text-slate-900 outline-none focus:border-neon-blue" />
            <input name="notes" maxLength={500} placeholder={t("portfolioLedger.notesOptional")} aria-label={t("portfolioLedger.notesOptional")} className="rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue sm:col-span-2 lg:col-span-3" />
            <button disabled={submitting} className="rounded-xl bg-neon-blue px-4 py-3 text-sm font-semibold text-black disabled:opacity-60">{submitting ? t("portfolioLedger.saving") : t("portfolioLedger.saveTransaction")}</button>
          </form>
        ) : null}

        {loading ? (
          <div className="mt-4 h-40 animate-pulse rounded-3xl bg-slate-900/[0.03]" />
        ) : transactions.length ? (
          <div className="mt-4 overflow-hidden rounded-3xl border border-slate-900/[0.08] bg-white/70">
            {transactions.slice(0, 20).map((tx) => (
              <div key={tx.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/[0.08] px-5 py-4 last:border-0">
                <div>
                  <p className="font-semibold text-slate-900">{tx.transaction_type} · {tx.symbol}</p>
                  <p className="text-sm text-slate-500">{new Date(tx.occurred_at).toLocaleString("en-US")}{tx.notes ? ` · ${tx.notes}` : ""}</p>
                </div>
                <p className={Number(tx.cash_delta) >= 0 ? "text-emerald-600" : "text-red-600"}>
                  {Number(tx.cash_delta) >= 0 ? "+" : ""}{money(Number(tx.cash_delta))} {tx.currency}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-3xl border border-dashed border-slate-900/[0.1] bg-white/[0.02] px-6 py-10 text-center text-sm text-slate-500">{t("portfolioLedger.noTransactions")}</div>
        )}
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-slate-900">{t("portfolioLedger.csvImportTitle")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("portfolioLedger.csvImportSubtitle")}</p>
        </div>
        <label className="sr-only" htmlFor="csv-import-textarea">{t("portfolioLedger.csvImportTitle")}</label>
        <textarea
          id="csv-import-textarea"
          value={csvText}
          onChange={(event) => setCsvText(event.target.value)}
          rows={6}
          placeholder="symbol,name,assetType,transactionType,quantity,price,fee,amount,currency,occurredAt,notes"
          className="w-full rounded-2xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 font-mono text-sm text-slate-900 outline-none focus:border-neon-blue"
        />
        <button onClick={importCsv} disabled={!csvText.trim()} className="mt-3 rounded-xl bg-gradient-to-r from-neon-pink to-neon-blue px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
          {t("portfolioLedger.importButton")}
        </button>
        {importStatus ? <p className="mt-3 text-sm text-emerald-600">{importStatus}</p> : null}
      </section>
    </>
  );
}
