import { describe, expect, it } from "vitest";
import { computeCashBalances, computeCashDelta, computeHoldings, type LedgerTransaction } from "@/lib/portfolio-ledger";

function tx(overrides: Partial<LedgerTransaction>): LedgerTransaction {
  return {
    id: "test",
    symbol: "TEST",
    name: "Test Asset",
    assetType: "crypto",
    transactionType: "buy",
    quantityDelta: 0,
    price: 0,
    fee: 0,
    cashDelta: 0,
    currency: "USD",
    occurredAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("computeHoldings", () => {
  it("averages cost across two buys", () => {
    const holdings = computeHoldings([
      tx({ transactionType: "buy", quantityDelta: 10, price: 100, occurredAt: "2026-01-01" }),
      tx({ transactionType: "buy", quantityDelta: 10, price: 200, occurredAt: "2026-01-02" }),
    ]);
    expect(holdings).toHaveLength(1);
    expect(holdings[0].quantity).toBe(20);
    expect(holdings[0].averageCost).toBe(150);
  });

  it("realizes gain on a partial sell without changing remaining average cost", () => {
    const holdings = computeHoldings([
      tx({ transactionType: "buy", quantityDelta: 10, price: 100, occurredAt: "2026-01-01" }),
      tx({ transactionType: "sell", quantityDelta: 5, price: 150, occurredAt: "2026-01-02" }),
    ]);
    expect(holdings[0].quantity).toBe(5);
    expect(holdings[0].averageCost).toBe(100);
    expect(holdings[0].realizedPnL).toBe(250);
  });

  it("realizes gain net of fee on a full exit and resets average cost to zero", () => {
    const holdings = computeHoldings([
      tx({ transactionType: "buy", quantityDelta: 10, price: 100, occurredAt: "2026-01-01" }),
      tx({ transactionType: "sell", quantityDelta: 10, price: 120, fee: 5, occurredAt: "2026-01-02" }),
    ]);
    // Position fully closed but realized PnL is still reported.
    expect(holdings[0].quantity).toBe(0);
    expect(holdings[0].averageCost).toBe(0);
    expect(holdings[0].realizedPnL).toBe(195); // (120-100)*10 - 5 fee
  });

  it("treats a split as additional zero-cost shares, diluting average cost", () => {
    const holdings = computeHoldings([
      tx({ transactionType: "buy", quantityDelta: 10, price: 100, occurredAt: "2026-01-01" }),
      tx({ transactionType: "split", quantityDelta: 10, price: 0, occurredAt: "2026-01-02" }),
    ]);
    expect(holdings[0].quantity).toBe(20);
    expect(holdings[0].averageCost).toBe(50);
  });

  it("excludes CASH-symbol rows from holdings", () => {
    const holdings = computeHoldings([tx({ symbol: "CASH", transactionType: "deposit", quantityDelta: 0 })]);
    expect(holdings).toHaveLength(0);
  });

  it("is deterministic: identical input always produces identical output", () => {
    const transactions = [tx({ transactionType: "buy", quantityDelta: 3, price: 50, fee: 1, occurredAt: "2026-01-01" })];
    expect(computeHoldings(transactions)).toEqual(computeHoldings(transactions));
  });

  it("processes out-of-order input chronologically by occurredAt", () => {
    const holdings = computeHoldings([
      tx({ transactionType: "sell", quantityDelta: 5, price: 150, occurredAt: "2026-01-02" }),
      tx({ transactionType: "buy", quantityDelta: 10, price: 100, occurredAt: "2026-01-01" }),
    ]);
    expect(holdings[0].quantity).toBe(5);
    expect(holdings[0].realizedPnL).toBe(250);
  });
});

describe("computeCashBalances", () => {
  it("sums cash deltas per currency", () => {
    const balances = computeCashBalances([
      tx({ symbol: "CASH", currency: "USD", cashDelta: 1000 }),
      tx({ symbol: "BTC", currency: "USD", cashDelta: -500 }),
      tx({ symbol: "CASH", currency: "THB", cashDelta: 2000 }),
    ]);
    expect(balances).toEqual(
      expect.arrayContaining([
        { currency: "USD", balance: 500 },
        { currency: "THB", balance: 2000 },
      ]),
    );
  });
});

describe("computeCashDelta", () => {
  it("computes buy as negative cash outflow including fee", () => {
    expect(computeCashDelta({ transactionType: "buy", quantity: 2, price: 100, fee: 5, amount: 0 })).toBe(-205);
  });

  it("computes sell as positive cash inflow net of fee", () => {
    expect(computeCashDelta({ transactionType: "sell", quantity: 2, price: 100, fee: 5, amount: 0 })).toBe(195);
  });

  it("computes deposit/dividend as positive amount", () => {
    expect(computeCashDelta({ transactionType: "deposit", quantity: 0, price: 0, fee: 0, amount: 100 })).toBe(100);
    expect(computeCashDelta({ transactionType: "dividend", quantity: 0, price: 0, fee: 0, amount: 50 })).toBe(50);
  });

  it("computes withdrawal/fee as negative amount", () => {
    expect(computeCashDelta({ transactionType: "withdrawal", quantity: 0, price: 0, fee: 0, amount: 100 })).toBe(-100);
    expect(computeCashDelta({ transactionType: "fee", quantity: 0, price: 0, fee: 0, amount: 10 })).toBe(-10);
  });

  it("computes split as cash-neutral", () => {
    expect(computeCashDelta({ transactionType: "split", quantity: 10, price: 0, fee: 0, amount: 0 })).toBe(0);
  });
});
