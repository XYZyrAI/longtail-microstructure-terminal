/**
 * Renders the CoinGecko & GeckoTerminal attribution banner required on all data views.
 */
export function renderCoinGeckoAttribution (contextLabel = 'Market & On-chain Data') {
  return `<div class="cg-attribution" data-attribution="coingecko-geckoterminal">
    <span>${contextLabel}: Powered by <a href="https://www.coingecko.com/en/api" target="_blank" rel="noopener noreferrer">CoinGecko API</a> &amp; On-chain data provided by <a href="https://www.geckoterminal.com" target="_blank" rel="noopener noreferrer">GeckoTerminal</a>.</span>
  </div>`
}

/**
 * Renders the Solana DeFi Trading & Market Microstructure Terminal HTML UI.
 * Supports Phantom / Solflare / Wallet-Standard wallet connection and Jupiter v6 non-custodial signing.
 */
export function renderTerminalHtml () {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>LongTail Terminal — Solana DeFi Microstructure &amp; Jupiter Router</title>
  <style>
    :root { --bg: #070b14; --card: #111827; --border: #1f2937; --text: #f9fafb; --muted: #9ca3af; --accent: #10b981; --sol: #9945ff; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); margin: 0; padding: 24px; }
    .container { max-width: 1080px; margin: 0 auto; }
    .topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 12px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 18px; }
    h1 { margin: 0; font-size: 1.45rem; }
    h2 { margin: 0 0 12px; font-size: 1.08rem; }
    .muted { color: var(--muted); font-size: 0.88rem; }
    label { display: block; font-size: 0.82rem; font-weight: 600; margin: 10px 0 4px; color: #d1d5db; }
    input, select { width: 100%; box-sizing: border-box; padding: 9px 10px; border-radius: 8px; border: 1px solid var(--border); background: #070b14; color: var(--text); }
    button { background: var(--accent); color: #052e16; border: 0; border-radius: 8px; padding: 9px 14px; font-weight: 700; cursor: pointer; margin-top: 12px; margin-right: 8px; }
    button.wallet { background: var(--sol); color: #fff; margin-top: 0; }
    pre { background: #070b14; border: 1px solid var(--border); border-radius: 8px; padding: 10px; overflow-x: auto; font-size: 0.78rem; max-height: 260px; }
    .cg-attribution { margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--border); font-size: 0.78rem; color: var(--muted); }
    .cg-attribution a { color: #34d399; text-decoration: none; }
    .cg-attribution a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="container">
    <div class="topbar">
      <div>
        <h1>LongTail Solana Microstructure Terminal</h1>
        <p class="muted">DEX Pool Spreads, LP Impermanent Loss vs Fee APR, OHLCV Strategy Backtester &amp; Jupiter v6 Execution</p>
      </div>
      <div>
        <button class="wallet" id="connectWalletBtn" type="button">Connect Phantom / Solflare</button>
        <span id="walletAddr" class="muted"></span>
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <h2>1. Pool Microstructure &amp; Basis Scanner</h2>
        <label for="mintInput">Solana Token Mint</label>
        <input id="mintInput" value="So11111111111111111111111111111111111111112" />
        <label for="cgIdInput">CoinGecko Spot Coin ID (for DEX-vs-CEX Basis)</label>
        <input id="cgIdInput" value="solana" />
        <button id="scanPoolsBtn" type="button">Analyze Pools &amp; Basis</button>
        <pre id="poolsOut">Click "Analyze Pools &amp; Basis" to inspect Raydium/Orca/Meteora depth and spread.</pre>
        ${renderCoinGeckoAttribution('DEX Pool &amp; Spot Basis Data')}
      </div>

      <div class="card">
        <h2>2. OHLCV Strategy Backtester &amp; LP Risk</h2>
        <label for="poolAddrInput">Solana Pool Address</label>
        <input id="poolAddrInput" placeholder="Enter pool address from scanner" />
        <label for="tfSelect">Candle Timeframe</label>
        <select id="tfSelect">
          <option value="hour">1h Candles</option>
          <option value="day">1d Candles</option>
          <option value="minute">1m Candles</option>
        </select>
        <button id="backtestBtn" type="button">Run Momentum Backtest</button>
        <pre id="backtestOut">Runs deterministic dual-SMA backtest with 25 bps fee + 25 bps slippage.</pre>
        ${renderCoinGeckoAttribution('Historical Onchain OHLCV Data')}
      </div>

      <div class="card">
        <h2>3. Jupiter v6 Execution Router (Non-Custodial)</h2>
        <label for="offerMint">Input Mint</label>
        <input id="offerMint" value="So11111111111111111111111111111111111111112" />
        <label for="askMint">Output Mint</label>
        <input id="askMint" value="EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" />
        <label for="swapAmount">Amount (Base Units / Lamports)</label>
        <input id="swapAmount" value="100000000" />
        <button id="jupQuoteBtn" type="button">Get Jupiter Quote</button>
        <pre id="swapOut">Connect wallet to build unsigned Jupiter VersionedTransaction.</pre>
        ${renderCoinGeckoAttribution('Reference Price &amp; Liquidity Feed')}
      </div>
    </div>
  </div>
  <script>
    let connectedPubkey = null;
    document.getElementById('connectWalletBtn').addEventListener('click', async () => {
      const provider = (window.phantom && window.phantom.solana) || window.solflare || window.solana;
      if (!provider) {
        document.getElementById('walletAddr').textContent = 'Install Phantom or Solflare wallet extension';
        return;
      }
      const resp = await provider.connect();
      connectedPubkey = resp.publicKey.toString();
      document.getElementById('walletAddr').textContent = connectedPubkey.slice(0, 6) + '...' + connectedPubkey.slice(-4);
    });
    document.getElementById('scanPoolsBtn').addEventListener('click', async () => {
      const mint = document.getElementById('mintInput').value.trim();
      const coinId = document.getElementById('cgIdInput').value.trim();
      const res = await fetch('/api/analytics/pools?mint=' + encodeURIComponent(mint) + '&coinId=' + encodeURIComponent(coinId));
      document.getElementById('poolsOut').textContent = JSON.stringify(await res.json(), null, 2);
    });
    document.getElementById('backtestBtn').addEventListener('click', async () => {
      const pool = document.getElementById('poolAddrInput').value.trim();
      const timeframe = document.getElementById('tfSelect').value;
      const res = await fetch('/api/analytics/backtest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ poolAddress: pool, timeframe })
      });
      document.getElementById('backtestOut').textContent = JSON.stringify(await res.json(), null, 2);
    });
    document.getElementById('jupQuoteBtn').addEventListener('click', async () => {
      const res = await fetch('/api/swap/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inputMint: document.getElementById('offerMint').value.trim(),
          outputMint: document.getElementById('askMint').value.trim(),
          amount: document.getElementById('swapAmount').value.trim(),
          slippageBps: 50
        })
      });
      document.getElementById('swapOut').textContent = JSON.stringify(await res.json(), null, 2);
    });
  </script>
</body>
</html>`
}
