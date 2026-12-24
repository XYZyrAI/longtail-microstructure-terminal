# LongTail Terminal — Solana DeFi Trading & Market Microstructure Terminal

Built for **Superteam Earn × CoinGecko Long Tail Hackathon — Trading & Financial Markets with CoinGecko Data** (`$6,250 USDC`, closes Dec 15, 2026).

**Live Demo:** https://longtail-microstructure-terminal.vercel.app

---

## Screenshots

![Pool Microstructure & Basis Scanner](./assets/terminal-preview.png)

![OHLCV Strategy Backtester & LP Risk](./assets/terminal-analytics.png)

![JUP Meteora Pool Microstructure & 1d Backtest](./assets/terminal-jup-basis.png)

![BONK Orca Pool Microstructure & 1h Backtest](./assets/terminal-bonk-backtest.png)

---

## How CoinGecko API Is Used

- **Server-Side CoinGecko Pro Proxy (`src/proxy/coingeckoClient.js`):** Supports `COINGECKO_PRO_API_KEY` (`x-cg-pro-api-key` -> `pro-api.coingecko.com`), `COINGECKO_DEMO_API_KEY` (`x-cg-demo-api-key`), and key-free public fallback with configurable TTL caching (`COINGECKO_CACHE_TTL_MS`). API keys remain strictly server-side.
- **Endpoints Consumed:**
  - `/onchain/networks/solana/trending_pools` — Real-time Solana pool reserve depth, 24h volume, fee APR, and turnover rankings.
  - `/onchain/networks/solana/tokens/{mint}/pools` — Per-token Raydium, Orca, Meteora, and PumpSwap venue breakdown and DEX-vs-CEX basis spread (`bps`).
  - `/onchain/networks/solana/pools/{pool}/ohlcv/{timeframe}` — Multi-timeframe candles (`minute`, `hour`, `day`) feeding the deterministic dual-SMA strategy backtester (`maxDrawdownPct`, `winRatePct`, `annualizedSharpe`).
  - `/simple/price` — Global spot reference rates (`USD`, `EUR`, `JPY`) for DEX-vs-CEX basis calculation.

## How Solana Is Used

- **Solana Mainnet RPC & Address Safety (`src/solana/address.js`):** Strictly validates 32-byte Base58 SPL mint and wallet public keys and inspects mint/freeze authority flags via Solana Mainnet JSON-RPC (`SOLANA_RPC_URL`).
- **Non-Custodial DEX Execution (`src/solana/jupiterClient.js`, `src/web/terminalUi.js`):** Queries Jupiter Swap API v1 quotes (`/swap/v1/quote`), enforces configurable `MAX_SLIPPAGE_BPS` limits, builds unsigned `VersionedTransaction` swap payloads (`/swap/v1/swap`) for Phantom / Solflare browser signing, embeds the integrated Jupiter Plugin Quick-Swap widget, and evaluates Raydium, Orca, Meteora, and PumpSwap pool depth + LP impermanent loss (`2*sqrt(r)/(1+r) - 1`).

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
  - Jupiter Swap API v1 quote (`/swap/v1/quote`) & unsigned `VersionedTransaction` builder (`/swap/v1/swap`) with slippage bounds (`MAX_SLIPPAGE_BPS`) plus integrated Jupiter Plugin Quick-Swap.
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

---

## Optional: Multi-Chain Portfolio Tracking

*Disclosure: The CoinStats link below is an affiliate link. Upgrading to a paid CoinStats plan through it may earn XYZyrAI a commission at no extra cost to you. This app works identically without it.*

For tracking holdings across Solana, EVM chains, and centralized exchanges, only ever use **watch-only public wallet addresses or read-only exchange API keys** — never import seed phrases or private keys into any tracker.

- **CoinStats** (multi-chain + read-only CEX API tracking, free tier available): [Open CoinStats](https://coinstats.app/r/partner/?utm_source=CoinStatsAffiliate&utm_medium=aff&utm_campaign=inf&utm_id=CoinStatsAffiliate&fpr=xyzyrai-35ccf9) *(affiliate link)*
- **Free Solana-only alternative:** [Jupiter Portfolio](https://jup.ag/portfolio)
- **Free unlimited watch-only SOL + EVM alternative:** [Zerion](https://app.zerion.io/)
