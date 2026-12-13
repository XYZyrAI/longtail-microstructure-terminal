# Demo Video Script (<= 3 Minutes) — LongTail Solana Microstructure Terminal

**Total Runtime:** ~2:30

1. **0:00 – 0:25 | Problem & Setup**
   - Show the LongTail Terminal UI (`http://127.0.0.1:3040/`) and explain the target problem: Solana long-tail traders and LPs need real pool microstructure, DEX-vs-CEX basis spreads, LP impermanent loss math, and OHLCV strategy backtesting before routing swaps via Jupiter.
   - Highlight the CoinGecko & GeckoTerminal attribution footers on all panels and `.env.example` keeping API keys server-side.
2. **0:25 – 1:05 | Pool Microstructure & Basis Scanner**
   - Enter `So11111111111111111111111111111111111111112` (SOL) or a long-tail Solana SPL mint + CoinGecko coin ID.
   - Click **Analyze Pools & Basis**, showing Raydium/Orca/Meteora pools sorted by liquidity, estimated fee APR, 24h turnover, and `basisVsSpotBps`.
3. **1:05 – 1:45 | OHLCV Momentum Backtester & LP Risk**
   - Paste a top pool address, select `1h Candles`, and click **Run Momentum Backtest** to display total return %, win rate %, max drawdown %, and annualized Sharpe net of 50 bps round-trip fees/slippage.
   - Show `POST /api/analytics/lp-risk` break-even days vs impermanent loss.
4. **1:45 – 2:30 | Phantom Connect & Jupiter v6 Execution**
   - Click **Connect Phantom / Solflare** in the top bar.
   - Fetch a live Jupiter v6 quote (`SOL -> USDC`, 50 bps slippage) and show the non-custodial `swapTransaction` payload ready for wallet signing, plus `node --test` passing 6/6 offline tests.
