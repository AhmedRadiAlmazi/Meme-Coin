import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ledgerPath = path.join(__dirname, "ledger.json");

const EXPENSE_TYPES = new Set([
  "creation_cost",
  "network_fee",
  "operating_cost",
  "marketing_cost",
]);
const REVENUE_TYPES = new Set(["creator_reward", "realized_revenue"]);

export function summarizeLedger(ledger) {
  let totalExpenses = 0;
  let totalRealizedRevenue = 0;
  const byCategory = {};

  for (const entry of ledger.entries ?? []) {
    const amount = Number(entry.amountUsd ?? 0);
    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error(`Invalid amountUsd in entry: ${JSON.stringify(entry)}`);
    }
    byCategory[entry.type] = (byCategory[entry.type] ?? 0) + amount;
    if (EXPENSE_TYPES.has(entry.type)) {
      totalExpenses += amount;
    } else if (REVENUE_TYPES.has(entry.type)) {
      totalRealizedRevenue += amount;
    } else {
      throw new Error(`Unknown ledger entry type: ${entry.type}`);
    }
  }

  let unrealizedCostBasis = 0;
  let unrealizedMarketValue = 0;
  for (const pos of ledger.unrealizedHoldings ?? []) {
    unrealizedCostBasis += Number(pos.costBasisUsd ?? 0);
    unrealizedMarketValue += Number(pos.currentMarketValueUsd ?? 0);
  }

  const realizedNetPnl = totalRealizedRevenue - totalExpenses;
  const unrealizedPnl = unrealizedMarketValue - unrealizedCostBasis;
  const remainingBudget = Number(ledger.budgetCapUsd ?? 50) - totalExpenses;

  return {
    budgetCapUsd: Number(ledger.budgetCapUsd ?? 50),
    totalExpenses: Number(totalExpenses.toFixed(4)),
    remainingBudget: Number(remainingBudget.toFixed(4)),
    totalRealizedRevenue: Number(totalRealizedRevenue.toFixed(4)),
    realizedNetPnl: Number(realizedNetPnl.toFixed(4)),
    unrealizedPnl: Number(unrealizedPnl.toFixed(4)),
    byCategory,
    note: "Market Cap / FDV is NOT included in realized revenue or PnL.",
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const raw = JSON.parse(fs.readFileSync(ledgerPath, "utf8"));
  console.log(JSON.stringify(summarizeLedger(raw), null, 2));
}
