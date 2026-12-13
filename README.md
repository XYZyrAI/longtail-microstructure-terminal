# LongTail Terminal — Solana DeFi Trading & Market Microstructure Terminal

Built for **Superteam Earn × CoinGecko Long Tail Hackathon — Trading & Financial Markets with CoinGecko Data** (`$6,250 USDC`, closes Dec 15, 2026).

**Live Demo:** https://longtail-microstructure-terminal.vercel.app

---

## Preview

![LongTail Microstructure Terminal](./assets/terminal-preview.png)

---

## Key Features

- **Server-Side CoinGecko Proxy (`src/proxy/coingeckoClient.js`):**
  - Supports CoinGecko Pro (`x-cg-pro-api-key`), Demo (`x-cg-demo-api-key`), and public fallback tiers with configurable TTL caching (`COINGECKO_CACHE_TTL_MS`).
  - Fetches Solana DEX trending pools, token pools, Onchain OHLCV candles (`/onchain/networks/solana/...`), and global spot prices (`/simple/price`) while keeping API keys strictly server-side.
- **Market Microstructure & Quantitative Engine (`src/analytics/microstructure.js`):**
  - **DEX Pool Microstructure & DEX-vs-CEX Basis:** Computes pool liquidity depth, 24h turnover ratio, fee APR, and basis spread (in bps) relative to CoinGecko global spot prices across Raydium, Orca, Meteora, and PumpSwap.
  - **LP Impermanent Loss vs Fee APR Planner:** Computes constant-product IL (`2*sqrt(r)/(1+r) - 1`) and fee break-even days.
  - **OHLCV Momentum Backtester:** Deterministic dual-SMA strategy evaluation over CoinGecko Onchain OHLCV candles with explicit DEX fee & slippage assumptions (total return %, win rate, max drawdown %, annualized Sharpe).
- **Non-Custodial Solana Execution (`src/solana/jupiterClient.js`, `src/solana/address.js`):**
  - Base58 32-byte Solana mint & wallet address validation.
  - Jupiter v6 quote (`/v6/quote`) & unsigned `VersionedTransaction` builder (`/v6/swap`) with slippage bounds (`MAX_SLIPPAGE_BPS`).
  - Phantom / Solflare browser wallet connect (`src/web/terminalUi.js`).
- **Mandatory Attribution:**
  - Displays CoinGecko API & GeckoTerminal attribution with active links (`https://www.coingecko.com/en/api` and `https://www.geckoterminal.com`) across every data panel and API payload.

---

## Quick Start & Tests

```bash
# Run full unit & integration test suite (Node.js >= 20, zero external deps)
node --test tests/unit/*.test.js tests/integration/*.test.js

# Start local terminal & CoinGecko proxy
cp .env.example .env
node src/index.js
```

Open `http://127.0.0.1:3040/` in a browser with Phantom or Solflare installed.

---

## Attribution

Data powered by [CoinGecko API](https://www.coingecko.com/en/api) and on-chain DEX data provided by [GeckoTerminal](https://www.geckoterminal.com).
