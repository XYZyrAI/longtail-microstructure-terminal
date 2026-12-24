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
 * Supports Phantom / Solflare / Wallet-Standard connection, Jupiter Swap API v1 quotes,
 * and integrated Jupiter Plugin Quick-Swap with live on-chain verified referral fees.
 */
export function renderTerminalHtml () {
  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>LongTail Terminal — Solana DeFi Microstructure &amp; Jupiter Swap Router</title>
  <script src="https://plugin.jup.ag/plugin-v1.js" data-preload defer></script>
  <style>
    :root { --bg: #070b14; --card: #111827; --surface: #070b14; --border: #1f2937; --text: #f9fafb; --label: #d1d5db; --muted: #9ca3af; --accent: #10b981; --accent-ink: #052e16; --sol: #9945ff; --link: #34d399; --badge-bg: #0f172a; --badge-ok: #14f195; }
    :root[data-theme="light"] { --bg: #f8fafc; --card: #ffffff; --surface: #f1f5f9; --border: #cbd5e1; --text: #0f172a; --label: #334155; --muted: #475569; --accent: #059669; --accent-ink: #ffffff; --sol: #7c3aed; --link: #047857; --badge-bg: #e2e8f0; --badge-ok: #047857; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); margin: 0; padding: 24px; transition: background 0.15s ease, color 0.15s ease; }
    .container { max-width: 1120px; margin: 0 auto; }
    .topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 12px; }
    .top-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 18px; }
    h1 { margin: 0; font-size: 1.45rem; }
    h2 { margin: 0 0 12px; font-size: 1.08rem; }
    .muted { color: var(--muted); font-size: 0.88rem; }
    label { display: block; font-size: 0.82rem; font-weight: 600; margin: 10px 0 4px; color: var(--label); }
    input, select { width: 100%; box-sizing: border-box; padding: 9px 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); }
    button { background: var(--accent); color: var(--accent-ink); border: 0; border-radius: 8px; padding: 9px 14px; font-weight: 700; cursor: pointer; margin-top: 12px; margin-right: 6px; }
    button.secondary { background: var(--surface); color: var(--text); border: 1px solid var(--border); }
    button.wallet { background: var(--sol); color: #fff; margin-top: 0; }
    button.theme-btn { background: var(--card); color: var(--text); border: 1px solid var(--border); margin-top: 0; margin-right: 0; padding: 8px 12px; font-size: 0.82rem; }
    pre { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 10px; overflow-x: auto; font-size: 0.78rem; max-height: 220px; }
    .ref-badge { display: inline-block; margin-top: 8px; padding: 5px 9px; border-radius: 6px; background: var(--badge-bg); border: 1px solid var(--border); font-size: 0.76rem; color: var(--muted); }
    .ref-badge strong { color: var(--badge-ok); }
    .plugin-host { margin-top: 12px; border: 1px solid var(--border); border-radius: 10px; overflow: hidden; background: var(--surface); min-height: 0; }
    .cg-attribution { margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--border); font-size: 0.78rem; color: var(--muted); }
    .cg-attribution a { color: var(--link); text-decoration: none; }
    .cg-attribution a:hover { text-decoration: underline; }
    .app-footer { margin-top: 20px; padding-top: 12px; border-top: 1px solid var(--border); font-size: 0.78rem; color: var(--muted); display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
    .app-footer a { color: var(--link); text-decoration: none; }
    .app-footer a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="container">
    <div class="topbar">
      <div>
        <h1>LongTail Solana Microstructure Terminal</h1>
        <p class="muted">DEX Pool Spreads, LP Impermanent Loss vs Fee APR, OHLCV Strategy Backtester &amp; Jupiter Swap V2 / Quick-Swap</p>
      </div>
      <div class="top-actions">
        <button class="theme-btn" id="themeToggleBtn" type="button">☀️ Light</button>
        <button class="wallet" id="connectWalletBtn" type="button">Connect Phantom / Solflare</button>
        <span id="walletAddr" class="muted"></span>
        <span id="walletTrackWrap" class="muted" style="display:none;font-size:0.78rem;">· <a href="https://coinstats.app/r/partner/?utm_source=CoinStatsAffiliate&amp;utm_medium=aff&amp;utm_campaign=inf&amp;utm_id=CoinStatsAffiliate&amp;fpr=xyzyrai-35ccf9" target="_blank" rel="noopener noreferrer sponsored" style="color:var(--link);">Track watch-only on CoinStats</a> (affiliate link)</span>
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
        <button id="loadMintSwapBtn" class="secondary" type="button">Load Top Mint into Swap</button>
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

      <div class="card" id="swapCard">
        <h2>3. Jupiter Swap V2 / Quick-Swap Router (Non-Custodial)</h2>
        <label for="offerMint">Input Mint</label>
        <input id="offerMint" value="So11111111111111111111111111111111111111112" />
        <label for="askMint">Output Mint</label>
        <input id="askMint" value="EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" />
        <label for="swapAmount">Amount (Base Units / Lamports)</label>
        <input id="swapAmount" value="100000000" />
        <button id="jupQuoteBtn" type="button">Get Jupiter Quote</button>
        <button id="launchPluginBtn" class="secondary" type="button">Launch Quick-Swap</button>
        <div id="referralBadge" class="ref-badge">Checking on-chain fee readiness...</div>
        <div id="jupPluginHost" class="plugin-host" style="display:none;"></div>
        <pre id="swapOut">Fetch a Swap API v1 quote or launch the integrated Jupiter Quick-Swap widget.</pre>
        ${renderCoinGeckoAttribution('Reference Price &amp; Liquidity Feed')}
      </div>
    </div>

    <footer class="app-footer" data-partner="coinstats">
      <span>Optional multi-chain tracking (watch-only public addresses only — never share seed phrases): <a href="https://coinstats.app/r/partner/?utm_source=CoinStatsAffiliate&amp;utm_medium=aff&amp;utm_campaign=inf&amp;utm_id=CoinStatsAffiliate&amp;fpr=xyzyrai-35ccf9" target="_blank" rel="noopener noreferrer sponsored">CoinStats</a> (affiliate link — free tier available) · Free Solana-only: <a href="https://jup.ag/portfolio" target="_blank" rel="noopener noreferrer">Jupiter Portfolio</a></span>
    </footer>
  </div>
  <script>
    (function initTheme () {
      const btn = document.getElementById('themeToggleBtn');
      const apply = (t) => {
        const next = t === 'light' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        btn.textContent = next === 'dark' ? '☀️ Light' : '🌙 Dark';
      };
      let saved = 'dark';
      try { saved = localStorage.getItem('lt_theme') || 'dark'; } catch {}
      apply(saved);
      btn.addEventListener('click', () => {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        apply(next);
        try { localStorage.setItem('lt_theme', next); } catch {}
      });
    })();

    let connectedPubkey = null;
    let referralCfg = null;

    async function loadReferralConfig () {
      try {
        const res = await fetch('/api/referral-config');
        referralCfg = await res.json();
        const badge = document.getElementById('referralBadge');
        const r = referralCfg.router || {};
        const p = referralCfg.plugin || {};
        if (p.ready && r.ready) {
          badge.innerHTML = 'Fees live: <strong>' + r.configuredBps + ' bps</strong> API (0% Jup cut) · <strong>' + p.configuredBps + ' bps</strong> Quick-Swap (' + p.netIntegratorBps + ' bps net)';
        } else if (r.ready) {
          badge.innerHTML = 'API fee live: <strong>' + r.configuredBps + ' bps</strong> (0% Jup cut) · Quick-Swap 0 bps (pending referral PDA)';
        } else if (p.ready) {
          badge.innerHTML = 'Quick-Swap fee live: <strong>' + p.configuredBps + ' bps</strong> (' + p.netIntegratorBps + ' bps net)';
        } else {
          badge.textContent = '0 bps active today (swap works immediately; fee auto-activates once wallet ATAs/PDA are initialized on-chain).';
        }
      } catch {
        document.getElementById('referralBadge').textContent = '0 bps active (fee readiness check unavailable).';
      }
    }

    function launchQuickSwap () {
      const host = document.getElementById('jupPluginHost');
      const inputMint = document.getElementById('offerMint').value.trim();
      const outputMint = document.getElementById('askMint').value.trim();
      host.style.display = 'block';
      host.style.height = '480px';
      if (!window.Jupiter || typeof window.Jupiter.init !== 'function') {
        host.innerHTML = '<div style="padding:14px;font-size:13px;">Jupiter Plugin is still loading. Retry in a second or <a style="color:#34d399" target="_blank" rel="noopener noreferrer" href="https://jup.ag/swap/' + encodeURIComponent(inputMint) + '-' + encodeURIComponent(outputMint) + '">open on jup.ag</a>.</div>';
        return;
      }
      const formProps = {
        initialInputMint: inputMint,
        initialOutputMint: outputMint
      };
      if (referralCfg && referralCfg.plugin && referralCfg.plugin.ready && referralCfg.plugin.referralAccount) {
        formProps.referralAccount = referralCfg.plugin.referralAccount;
        formProps.referralFee = referralCfg.plugin.configuredBps;
      }
      window.Jupiter.init({
        displayMode: 'integrated',
        integratedTargetId: 'jupPluginHost',
        containerStyles: { height: '480px' },
        defaultExplorer: 'Solscan',
        formProps
      });
    }

    document.getElementById('connectWalletBtn').addEventListener('click', async () => {
      const provider = (window.phantom && window.phantom.solana) || window.solflare || window.solana;
      if (!provider) {
        document.getElementById('walletAddr').textContent = 'Install Phantom or Solflare wallet extension';
        return;
      }
      const resp = await provider.connect();
      connectedPubkey = resp.publicKey.toString();
      document.getElementById('walletAddr').textContent = connectedPubkey.slice(0, 6) + '...' + connectedPubkey.slice(-4);
      document.getElementById('walletTrackWrap').style.display = 'inline';
    });
    document.getElementById('scanPoolsBtn').addEventListener('click', async () => {
      const mint = document.getElementById('mintInput').value.trim();
      const coinId = document.getElementById('cgIdInput').value.trim();
      const res = await fetch('/api/analytics/pools?mint=' + encodeURIComponent(mint) + '&coinId=' + encodeURIComponent(coinId));
      document.getElementById('poolsOut').textContent = JSON.stringify(await res.json(), null, 2);
    });
    document.getElementById('loadMintSwapBtn').addEventListener('click', () => {
      const mint = document.getElementById('mintInput').value.trim();
      if (!mint) return;
      document.getElementById('askMint').value = mint;
      document.getElementById('swapCard').scrollIntoView({ behavior: 'smooth' });
      launchQuickSwap();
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
    document.getElementById('launchPluginBtn').addEventListener('click', launchQuickSwap);

    (async function boot () {
      await loadReferralConfig();
      const params = new URLSearchParams(window.location.search);
      const inParam = (params.get('inputMint') || '').trim();
      const outParam = (params.get('outputMint') || '').trim();
      if (inParam) document.getElementById('offerMint').value = inParam;
      if (outParam) document.getElementById('askMint').value = outParam;
      if (params.get('swap') === '1') {
        document.getElementById('swapCard').scrollIntoView({ behavior: 'smooth' });
        setTimeout(launchQuickSwap, 300);
      }
    })();
  </script>
</body>
</html>`
}
