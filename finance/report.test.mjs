import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { summarizeLedger } from "./report.mjs";

describe("Finance ledger summary", () => {
  it("separates realized PnL from unrealized holdings and rejects invalid types", () => {
    const summary = summarizeLedger({
      budgetCapUsd: 50,
      entries: [
        { type: "creation_cost", amountUsd: 2.5 },
        { type: "network_fee", amountUsd: 0.5 },
        { type: "marketing_cost", amountUsd: 5 },
        { type: "creator_reward", amountUsd: 3 },
      ],
      unrealizedHoldings: [
        { token: "FALQ", costBasisUsd: 10, currentMarketValueUsd: 25 },
      ],
    });
    assert.equal(summary.totalExpenses, 8);
    assert.equal(summary.remainingBudget, 42);
    assert.equal(summary.totalRealizedRevenue, 3);
    assert.equal(summary.realizedNetPnl, -5);
    assert.equal(summary.unrealizedPnl, 15);
  });

  it("throws on negative amount or unknown category", () => {
    assert.throws(() =>
      summarizeLedger({ entries: [{ type: "creation_cost", amountUsd: -1 }] })
    );
    assert.throws(() =>
      summarizeLedger({ entries: [{ type: "market_cap_fake", amountUsd: 100 }] })
    );
  });
});
