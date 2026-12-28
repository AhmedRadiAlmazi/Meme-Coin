# Devnet Smoke Test Checklist (Completed 2026-12-27)

Every transaction below was executed and verified on-chain on **Solana Devnet** (`$0` real cost):

- [x] `npm run generate-wallet` — Devnet Public Key: `3j94Kt5JKYkMzT6bY5wNZsmSqbhtPkwp9MCmoxyxYSK2` (saved in gitignored `token/.state/devnet-wallet.json`)
- [x] Devnet SOL Faucet — Funded manually via `https://faucet.solana.com`
- [x] `npm run create-token` — Mint Address: `C1J3wsPCREG1DMMSkKS4dk1HxW7JJg85uVvTKZbRQXMQ`
  - Explorer: https://solscan.io/token/C1J3wsPCREG1DMMSkKS4dk1HxW7JJg85uVvTKZbRQXMQ?cluster=devnet
- [x] `npm run mint-supply` — `1,000,000,000 FALQ` verified
  - Tx: https://solscan.io/tx/4hmhqaFZgWQK9YNjXKDdwb7JcuLo5D4mvN5Koq5fLeK9WZPdYvnMrvwTzyBjDpZo36on8FjWHWjTmbou9wbF5tew?cluster=devnet
- [x] `npm run create-metadata -- --allow-placeholder` — PDA: `7CWLXAKa9VRqeJ8urboX6BeR9qThWm6Zp9b5YsMJnMov`
  - Tx: https://solscan.io/tx/4LWSu6TpNEFSdPgisEFE796FuePBhr8aHZvfxYDfTq9VrbY6BNnfg41TXu4u6aJ4KdCWEtmcA19rbiXdTJ4RhjFD?cluster=devnet
- [x] `npm run distribute` — Verified balances on-chain:
  - Community (10%): https://solscan.io/tx/5aN8TvbRSozmKVjLH5cGAdudc4cnucwFF4X2Cyk8WDxKFVMaY7JUQG3G9iVfyPB6Moak63zyT7bEJiAS6AoikyBb?cluster=devnet
  - Founder (5%): https://solscan.io/tx/4jYWBGEYxfSQ9FHBpg78pStf4cPpsYrGowWmwfuf21SDtEzyL3yvp4HVKby4BYsyubCAc29pXiCcctjbsjvsYwSu?cluster=devnet
  - Dev & Marketing (5%): https://solscan.io/tx/2Nbcd4t5zBcpzYBrb1FiLEeYB93nrMw9yWSK3vS2KNH5bBqHnaz86iJimVLNvDwrz45G8t1tys43QYiHYb73c2CE?cluster=devnet
- [x] `npm run burn-tokens` — Burned `1,000 FALQ` (`1,000,000,000` → `999,999,000`)
  - Tx: https://solscan.io/tx/5tug6sgRbMCZvCnkrESnMX2BLZdEyk7nGAch8yYXogN7T16HgLnDtPD3ExYnGDPKWYkLcaXZL27oNtbSc1ndFRt9?cluster=devnet
- [x] `npm run revoke-authority` — Both authorities permanently revoked & verified `null`:
  - Revoke Mint: https://solscan.io/tx/3vsrsAQx4o9L8s1NRWNygQ4Z8FSER9SKBMvGFMujTqmuVtpqz4JbS5jauAv5KkXUwai4RYtCkeT8PeSQZfvkCdqP?cluster=devnet
  - Revoke Freeze: https://solscan.io/tx/4JdsoTpJa5hThgcWEbhgjdETY7zj3w8FC29CW6HD2eRHZoBbULtheXymjydvPuNBKRVjBUQN947JuHay24nBmnSj?cluster=devnet
- [x] `npm run verify-token -- --strict` — PASSED (`Mint Authority: REVOKED`, `Freeze Authority: REVOKED`, `Current Supply: 999,999,000`)
