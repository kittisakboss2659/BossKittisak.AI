import "server-only";

export type TransactionType = "buy" | "sell" | "deposit" | "withdrawal" | "fee" | "dividend" | "split";

export type LedgerTransaction = {
  id: string;
  symbol: string;
  name: string;
  assetType: string;
  transactionType: TransactionType;
  quantityDelta: number;
  price: number;
  fee: number;
  cashDelta: number;
  currency: string;
  occurredAt: string;
};

export type HoldingSummary = {
  symbol: string;
  name: string;
  assetType: string;
  currency: string;
  quantity: number;
  averageCost: number;
  costBasis: number;
  realizedPnL: number;
};

export type CashBalance = { currency: string; balance: number };

/** Computes the cash effect of a transaction server-side (never trusts a
 * client-supplied value) so the ledger can't be made internally inconsistent. */
export function computeCashDelta(input: {
  transactionType: TransactionType;
  quantity: number;
  price: number;
  fee: number;
  amount: number;
}): number {
  switch (input.transactionType) {
    case "buy":
      return -(input.quantity * input.price + input.fee);
    case "sell":
      return input.quantity * input.price - input.fee;
    case "deposit":
    case "dividend":
      return input.amount;
    case "withdrawal":
    case "fee":
      return -input.amount;
    case "split":
      return 0;
    default:
      return 0;
  }
}

/** Average-cost-basis method: every buy (or share-increasing split) updates a
 * running weighted average cost for the position; every sell realizes
 * gain/loss against that average without changing the remaining shares'
 * average cost. This is a documented, deterministic accounting method —
 * identical transaction history always produces identical output. */
export function computeHoldings(transactions: LedgerTransaction[]): HoldingSummary[] {
  const bySymbol = new Map<string, LedgerTransaction[]>();
  for (const tx of transactions) {
    if (tx.symbol === "CASH") continue;
    if (!bySymbol.has(tx.symbol)) bySymbol.set(tx.symbol, []);
    bySymbol.get(tx.symbol)!.push(tx);
  }

  const holdings: HoldingSummary[] = [];

  for (const [symbol, txs] of bySymbol) {
    const sorted = [...txs].sort((a, b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime());
    let quantity = 0;
    let averageCost = 0;
    let realizedPnL = 0;
    let name = sorted[0].name;
    let assetType = sorted[0].assetType;
    let currency = sorted[0].currency;

    for (const tx of sorted) {
      name = tx.name;
      assetType = tx.assetType;
      currency = tx.currency;

      if (tx.transactionType === "buy" || (tx.transactionType === "split" && tx.quantityDelta > 0)) {
        const newQuantity = quantity + tx.quantityDelta;
        const totalCost = averageCost * quantity + tx.price * tx.quantityDelta + tx.fee;
        averageCost = newQuantity > 0 ? totalCost / newQuantity : 0;
        quantity = newQuantity;
      } else if (tx.transactionType === "sell") {
        const sellQuantity = Math.min(tx.quantityDelta, quantity);
        realizedPnL += (tx.price - averageCost) * sellQuantity - tx.fee;
        quantity -= sellQuantity;
        if (quantity <= 0) {
          quantity = 0;
          averageCost = 0;
        }
      }
      // dividend/deposit/withdrawal/fee affect cash only, not share quantity.
    }

    if (quantity > 0 || Math.abs(realizedPnL) > 0.0001) {
      holdings.push({
        symbol,
        name,
        assetType,
        currency,
        quantity,
        averageCost,
        costBasis: averageCost * quantity,
        realizedPnL: Math.round(realizedPnL * 100) / 100,
      });
    }
  }

  return holdings;
}

export function computeCashBalances(transactions: LedgerTransaction[]): CashBalance[] {
  const byCurrency = new Map<string, number>();
  for (const tx of transactions) {
    byCurrency.set(tx.currency, (byCurrency.get(tx.currency) ?? 0) + tx.cashDelta);
  }
  return Array.from(byCurrency.entries()).map(([currency, balance]) => ({
    currency,
    balance: Math.round(balance * 100) / 100,
  }));
}
