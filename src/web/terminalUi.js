import {
  CANONICAL_ORIGIN,
  JUP_FALLBACK_UTM_QS,
  tagJupiterFallbackUrl
} from '../server/attribution.js'
import {
  FAQ_ITEMS,
  META_DESCRIPTION,
  PAGE_TITLE,
  REPO_URL,
  buildJsonLdGraph
} from '../server/aeo.js'

function escapeHtml (str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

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
 * Supports Phantom / Solflare / Wallet-Standard connection, Jupiter Swap API v1 (Swap V2) quotes,
 * integrated Jupiter Plugin Quick-Swap with live on-chain verified referral fees,
 * Rule #16 privacy-safe telemetry, and SSR AEO content matching JSON-LD.
 */
export function renderTerminalHtml () {
  const jsonLdScript = JSON.stringify(buildJsonLdGraph()).replace(/</g, '\\u003c')
  const jupPortfolioHref = tagJupiterFallbackUrl('https://jup.ag/portfolio')
  const faqHtml = FAQ_ITEMS.map((item) => `
        <article class="faq-item">
          <h3>${escapeHtml(item.question)}</h3>
          <p>${escapeHtml(item.answer)}</p>
        </article>`).join('')

  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(PAGE_TITLE)}</title>
  <meta name="description" content="${escapeHtml(META_DESCRIPTION)}" />
  <link rel="canonical" href="${CANONICAL_ORIGIN}/" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="LongTail Terminal" />
  <meta property="og:title" content="${escapeHtml(PAGE_TITLE)}" />
  <meta property="og:description" content="${escapeHtml(META_DESCRIPTION)}" />
  <meta property="og:url" content="${CANONICAL_ORIGIN}/" />
  <script type="application/ld+json">${jsonLdScript}</script>
  <script src="https://plugin.jup.ag/plugin-v1.js" data-preload defer></script>
  <style>
    :root { --bg: #070b14; --card: #111827; --surface: #070b14; --border: #1f2937; --text: #f9fafb; --label: #d1d5db; --muted: #9ca3af; --accent: #10b981; --accent-ink: #052e16; --sol: #9945ff; --link: #34d399; --badge-bg: #0f172a; --badge-ok: #14f195; }
    :root[data-theme="light"] { --bg: #f8fafc; --card: #ffffff; --surface: #f1f5f9; --border: #cbd5e1; --text: #0f172a; --label: #334155; --muted: #475569; --accent: #059669; --accent-ink: #ffffff; --sol: #7c3aed; --link: #047857; --badge-bg: #e2e8f0; --badge-ok: #047857; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); margin: 0; padding: 24px; transition: background 0.15s ease, color 0.15s ease; }
    .container { max-width: 1120px; margin: 0 auto; }
    .topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; flex-wrap: wrap; gap: 12px; }
    .top-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .aeo-tldr { background: var(--card); border: 1px solid var(--border); border-left: 3px solid var(--accent); border-radius: 10px; padding: 11px 14px; margin: 0 0 18px; font-size: 0.86rem; line-height: 1.48; color: var(--label); }
    .aeo-tldr strong { color: var(--text); }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 18px; }
    h1 { margin: 0; font-size: 1.45rem; }
    h2 { margin: 0 0 12px; font-size: 1.08rem; }
    h3 { margin: 0 0 6px; font-size: 0.94rem; color: var(--text); }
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
    .cg-attribution a, .aeo-docs a, .app-footer a, .topbar a { color: var(--link); text-decoration: none; }
    .cg-attribution a:hover, .aeo-docs a:hover, .app-footer a:hover, .topbar a:hover { text-decoration: underline; }
    .aeo-docs { margin-top: 20px; display: grid; gap: 16px; }
    .aeo-docs p { margin: 0; font-size: 0.86rem; line-height: 1.55; color: var(--label); }
    .table-wrap { overflow-x: auto; }
    table.spec-table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
    table.spec-table th, table.spec-table td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
    table.spec-table th { color: var(--text); font-weight: 700; background: var(--surface); }
    table.spec-table td { color: var(--label); }
    .faq-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; margin-top: 8px; }
    .faq-item { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 12px; }
    .app-footer { margin-top: 20px; padding-top: 12px; border-top: 1px solid var(--border); font-size: 0.78rem; color: var(--muted); display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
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
        <span id="walletTrackWrap" class="muted" style="display:none;font-size:0.78rem;">· <a href="/go/coinstats?src=longtail-wallet" target="_blank" rel="noopener noreferrer sponsored">Track watch-only on CoinStats</a> (affiliate link)</span>
      </div>
    </div>

    <p class="aeo-tldr" id="aeo-tldr">
      <strong>Quick Summary:</strong> LongTail Terminal is a free, non-custodial Solana DeFi terminal built by XYZyrAI. It proxies CoinGecko Pro and GeckoTerminal onchain feeds server-side to compute Raydium, Orca, Meteora, and PumpSwap depth, DEX-vs-CEX basis spreads, LP impermanent loss, and dual-SMA OHLCV backtests alongside Phantom/Solflare Jupiter Swap V2 and Plugin execution.
    </p>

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

    <section class="aeo-docs" aria-label="Architecture, Fee Comparison, and FAQ">
      <div class="card">
        <h2>How Do Liquidity Depth, Basis Spread, and On-Chain Swap Fees Compare?</h2>
        <p style="margin-bottom:10px;">Every data panel runs through a server-side CoinGecko proxy so API keys never reach browser clients. Execution fees only activate when Solana Mainnet RPC confirms initialized fee accounts via <code>/api/referral-config</code>.</p>
        <div class="table-wrap">
          <table class="spec-table">
            <thead>
              <tr>
                <th>Component / Route</th>
                <th>Provider</th>
                <th>Fee / Custody</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Market &amp; Pool Scanner</td>
                <td>CoinGecko Pro / GeckoTerminal</td>
                <td>0% / Read-only</td>
                <td>Raydium, Orca, Meteora &amp; PumpSwap reserve depth, 24h turnover, fee APR, and spot basis (bps).</td>
              </tr>
              <tr>
                <td>OHLCV Backtester &amp; LP Risk</td>
                <td>CoinGecko Onchain OHLCV</td>
                <td>0% / Read-only</td>
                <td>Deterministic dual-SMA crossover (25 bps fee + 25 bps slippage) and constant-product IL break-even days.</td>
              </tr>
              <tr>
                <td>Jupiter Swap API v1 / V2 Router</td>
                <td>api.jup.ag/swap/v1</td>
                <td>15 bps (0% Jup cut) / Non-custodial</td>
                <td>Unsigned VersionedTransaction signed in Phantom or Solflare; fails safe to 0 bps if ATAs are missing.</td>
              </tr>
              <tr>
                <td>Jupiter Plugin Quick-Swap</td>
                <td>plugin.jup.ag/plugin-v1.js</td>
                <td>50 bps gross (40 bps net) / Non-custodial</td>
                <td>Loaded directly without cloaking; 20% Jupiter fee share applies only when referral PDA is initialized.</td>
              </tr>
              <tr>
                <td>Direct jup.ag Fallback</td>
                <td>jup.ag/swap/ &amp; /portfolio</td>
                <td>0 bps integrator fee / Attribution only</td>
                <td>UTM-tagged fallback links; on-chain integrator fees require Plugin or Swap API rather than URL params.</td>
              </tr>
              <tr>
                <td>Portfolio Tracking (Optional)</td>
                <td>CoinStats (affiliate) / Jupiter Portfolio</td>
                <td>Free tier / Watch-only</td>
                <td>Watch-only public addresses only; never import seed phrases. Free alternative: <a href="${jupPortfolioHref}" target="_blank" rel="noopener noreferrer">Jupiter Portfolio</a>.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2>How Are Backtests, Impermanent Loss, and Non-Custodial Swaps Calculated?</h2>
        <p>The microstructure engine sorts CoinGecko Onchain pool snapshots by USD reserve depth, estimates annual fee yield from 24-hour volume multiplied by venue fee tier (20 to 30 bps defaults), and measures DEX-vs-CEX basis in basis points relative to CoinGecko global spot prices. Constant-product impermanent loss follows 2*sqrt(r)/(1+r) - 1 for any price move ratio r, yielding break-even days against current daily fee yield. Strategy backtests evaluate fast and slow simple moving averages with explicit fee and slippage legs across minute, hour, or day candles. All Solana mints and wallet keys pass 32-byte Base58 validation before hitting Jupiter Swap API v1. Open-source MIT code and endpoints: <a href="${REPO_URL}" target="_blank" rel="noopener noreferrer">XYZyrAI/longtail-microstructure-terminal</a> · <a href="/llms.txt">llms.txt</a> · <a href="/llms-full.txt">llms-full.txt</a>.</p>
      </div>

      <div class="card">
        <h2>Frequently Asked Questions</h2>
        <div class="faq-grid">${faqHtml}
        </div>
      </div>
    </section>

    <footer class="app-footer" data-partner="coinstats">
      <span>Optional multi-chain tracking (watch-only public addresses only — never share seed phrases): <a href="/go/coinstats?src=longtail-footer" target="_blank" rel="noopener noreferrer sponsored">CoinStats</a> (affiliate link — free tier available) · Free Solana-only: <a href="${jupPortfolioHref}" target="_blank" rel="noopener noreferrer">Jupiter Portfolio</a></span>
      <span><a href="${REPO_URL}" target="_blank" rel="noopener noreferrer">GitHub</a> · <a href="/llms.txt">llms.txt</a> · <a href="/api/referral-config">Fee Readiness</a></span>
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

    const ATTR_TOKEN_RE = /^[a-z0-9._-]{1,64}$/i;
    const BASE58_ADDR_RE = /^[1-9A-HJ-NP-Za-km-z]{32,88}$/;
    const JUP_FALLBACK_QS = '${JUP_FALLBACK_UTM_QS}';

    function cleanAttrToken (val) {
      if (typeof val !== 'string') return '';
      const t = val.trim();
      if (!t || !ATTR_TOKEN_RE.test(t) || BASE58_ADDR_RE.test(t)) return '';
      return t;
    }

    const inboundParams = new URLSearchParams(window.location.search);
    const attrCtx = {
      utm_source: cleanAttrToken(inboundParams.get('utm_source')),
      utm_medium: cleanAttrToken(inboundParams.get('utm_medium')),
      utm_campaign: cleanAttrToken(inboundParams.get('utm_campaign')),
      src: cleanAttrToken(inboundParams.get('src'))
    };
    const inboundChannel = attrCtx.utm_source || attrCtx.src;

    (function decorateAffiliateLinks () {
      if (!inboundChannel && !attrCtx.utm_campaign) return;
      const links = document.querySelectorAll('a[href^="/go/coinstats"]');
      links.forEach((a) => {
        try {
          const url = new URL(a.getAttribute('href'), window.location.origin);
          if (inboundChannel) url.searchParams.set('ch', inboundChannel);
          if (attrCtx.utm_campaign) url.searchParams.set('utm_campaign', attrCtx.utm_campaign);
          a.setAttribute('href', url.pathname + url.search);
        } catch {}
      });
    })();

    function sendTelemetry (eventName, extra) {
      try {
        const body = {
          event: eventName,
          path: window.location.pathname || '/',
          slot: extra && extra.slot ? String(extra.slot) : null,
          symbol: extra && extra.symbol ? String(extra.symbol) : null,
          utm_source: attrCtx.utm_source || attrCtx.src || null,
          utm_medium: attrCtx.utm_medium || null,
          utm_campaign: attrCtx.utm_campaign || null
        };
        const raw = JSON.stringify(body);
        if (navigator && typeof navigator.sendBeacon === 'function') {
          const blob = new Blob([raw], { type: 'application/json' });
          if (navigator.sendBeacon('/api/telemetry/event', blob)) return;
        }
        if (typeof fetch === 'function') {
          fetch('/api/telemetry/event', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: raw,
            keepalive: true
          }).catch(() => {});
        }
      } catch {}
    }

    document.addEventListener('click', (ev) => {
      try {
        const link = ev.target && ev.target.closest ? ev.target.closest('a[href^="https://jup.ag/"]') : null;
        if (!link) return;
        const href = link.getAttribute('href') || '';
        const slot = href.includes('/portfolio') ? 'footer-portfolio' : 'jup-swap-fallback';
        sendTelemetry('jup_fallback_click', { slot });
      } catch {}
    });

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
      sendTelemetry('swap_widget_open', { slot: 'swap-card' });
      if (!window.Jupiter || typeof window.Jupiter.init !== 'function') {
        // Note: Jupiter on-chain integrator fees require Plugin or Swap API; jup.ag/swap/ URL params carry UTMs only.
        const fallbackHref = 'https://jup.ag/swap/' + encodeURIComponent(inputMint) + '-' + encodeURIComponent(outputMint) + '?' + JUP_FALLBACK_QS;
        host.innerHTML = '<div style="padding:14px;font-size:13px;">Jupiter Plugin is still loading. Retry in a second or <a style="color:var(--link)" target="_blank" rel="noopener noreferrer" href="' + fallbackHref + '">open on jup.ag</a>.</div>';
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
        formProps,
        onSuccess: () => {
          sendTelemetry('swap_tx_built', { slot: 'quick-swap-plugin' });
        }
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
      const headers = { 'Content-Type': 'application/json' };
      if (inboundChannel) headers['x-attribution-source'] = inboundChannel;
      const res = await fetch('/api/swap/quote', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          inputMint: document.getElementById('offerMint').value.trim(),
          outputMint: document.getElementById('askMint').value.trim(),
          amount: document.getElementById('swapAmount').value.trim(),
          slippageBps: 50
        })
      });
      const data = await res.json();
      document.getElementById('swapOut').textContent = JSON.stringify(data, null, 2);
      if (res.ok) sendTelemetry('swap_quote', { slot: 'swap-card' });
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
