# Security Policy — FALQO (`$FALQ`)

## Wallet Separation
1. **Devnet Wallet**: Dedicated strictly to testing (`$0` real funds).
2. **Mainnet Deployer Wallet**: Fresh wallet holding only the launch budget.
3. **Public Disclosure**: Only public addresses are ever shared.

## Repository Safeguards
- `.env`, keypairs, and `token/.state/` are ignored in `.gitignore`.
- Scripts block `mainnet-beta` unless `CONFIRM_MAINNET=YES` is explicitly set.

## On-Chain Security Checklist
- [ ] `Mint Authority` = `null` (Revoked)
- [ ] `Freeze Authority` = `null` (Revoked)
- [ ] `Metadata` = `isMutable: false` (Locked)
- [ ] Checked on `Solscan` and `RugCheck.xyz`
