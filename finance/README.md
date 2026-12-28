# FALQO Local Finance Ledger

Local, private-free accounting tool to track **actual** costs, **realized** revenue/creator rewards, wallet balances, and **separate unrealized PnL** (never mixing Market Cap with actual revenue).

## Schema (`entries.json`)
- `creation_cost`: Token / platform creation fees
- `network_fee`: Solana gas & account rent
- `operating_cost`: Domains, RPC, hosting
- `marketing_cost`: Verified marketing expenses
- `creator_reward`: Claimed creator fees (realized only)
- `realized_revenue`: Actual realized revenue / sales in USD

## Run Summary Report
```powershell
node report.mjs
```
