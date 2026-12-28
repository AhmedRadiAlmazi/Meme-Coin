/**
 * Verifiable on-chain Devnet evidence sourced strictly from:
 * - token/.state/deployment.json
 * - token/tests/smoke-test.md (Executed 2026-12-27)
 * - FALQO_TEST_REPORT.md (Executed 2026-12-26)
 *
 * NOTE: Devnet tokens carry ZERO real monetary value and are strictly for testing.
 * Mainnet has NOT launched yet.
 */

export const DEVNET_EVIDENCE = {
  cluster: "devnet" as const,
  verifiedDate: "2026-12-27",
  mintAddress: "C1J3wsPCREG1DMMSkKS4dk1HxW7JJg85uVvTKZbRQXMQ",
  metadataPda: "7CWLXAKa9VRqeJ8urboX6BeR9qThWm6Zp9b5YsMJnMov",
  decimals: 6,
  initialSupply: "1,000,000,000",
  postBurnSupply: "999,999,000",
  unitTests: {
    tokenPassed: 11,
    tokenTotal: 11,
    financePassed: 2,
    financeTotal: 2,
    reportDate: "2026-12-26",
  },
  links: {
    token: "https://solscan.io/token/C1J3wsPCREG1DMMSkKS4dk1HxW7JJg85uVvTKZbRQXMQ?cluster=devnet",
    mintSupply:
      "https://solscan.io/tx/4hmhqaFZgWQK9YNjXKDdwb7JcuLo5D4mvN5Koq5fLeK9WZPdYvnMrvwTzyBjDpZo36on8FjWHWjTmbou9wbF5tew?cluster=devnet",
    createMetadata:
      "https://solscan.io/tx/4LWSu6TpNEFSdPgisEFE796FuePBhr8aHZvfxYDfTq9VrbY6BNnfg41TXu4u6aJ4KdCWEtmcA19rbiXdTJ4RhjFD?cluster=devnet",
    distributeCommunity:
      "https://solscan.io/tx/5aN8TvbRSozmKVjLH5cGAdudc4cnucwFF4X2Cyk8WDxKFVMaY7JUQG3G9iVfyPB6Moak63zyT7bEJiAS6AoikyBb?cluster=devnet",
    distributeFounder:
      "https://solscan.io/tx/4jYWBGEYxfSQ9FHBpg78pStf4cPpsYrGowWmwfuf21SDtEzyL3yvp4HVKby4BYsyubCAc29pXiCcctjbsjvsYwSu?cluster=devnet",
    distributeDevMarketing:
      "https://solscan.io/tx/2Nbcd4t5zBcpzYBrb1FiLEeYB93nrMw9yWSK3vS2KNH5bBqHnaz86iJimVLNvDwrz45G8t1tys43QYiHYb73c2CE?cluster=devnet",
    burnTest:
      "https://solscan.io/tx/5tug6sgRbMCZvCnkrESnMX2BLZdEyk7nGAch8yYXogN7T16HgLnDtPD3ExYnGDPKWYkLcaXZL27oNtbSc1ndFRt9?cluster=devnet",
    revokeMint:
      "https://solscan.io/tx/3vsrsAQx4o9L8s1NRWNygQ4Z8FSER9SKBMvGFMujTqmuVtpqz4JbS5jauAv5KkXUwai4RYtCkeT8PeSQZfvkCdqP?cluster=devnet",
    revokeFreeze:
      "https://solscan.io/tx/4JdsoTpJa5hThgcWEbhgjdETY7zj3w8FC29CW6HD2eRHZoBbULtheXymjydvPuNBKRVjBUQN947JuHay24nBmnSj?cluster=devnet",
  },
} as const;
