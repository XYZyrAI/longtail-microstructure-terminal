/**
 * Answer Engine Optimization (AEO / GEO) static endpoints & structured data
 * for LongTail Terminal (https://longtail-microstructure-terminal.vercel.app/).
 */

import { CANONICAL_ORIGIN } from './attribution.js'

export const REPO_URL = 'https://github.com/XYZyrAI/longtail-microstructure-terminal'
export const PAGE_TITLE = 'LongTail Terminal — Solana DeFi Microstructure & Jupiter Swap'
export const META_DESCRIPTION =
  'Analyze Solana DEX pool depth, fee APR, DEX-vs-CEX basis, LP impermanent loss, and OHLCV backtests with non-custodial Jupiter Swap V2 and Plugin execution.'

export const AI_BOTS = Object.freeze([
  'OAI-SearchBot',
  'GPTBot',
  'ChatGPT-User',
  'PerplexityBot',
  'Perplexity-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'Google-Extended',
  'Googlebot',
  'Bingbot',
  'Applebot-Extended'
])

export const ORG_SAME_AS = Object.freeze([
  'https://github.com/XYZyrAI',
  REPO_URL,
  'https://x.com/XYZyrA0',
  'https://bsky.app/profile/xyzyrai.bsky.social',
  'https://www.youtube.com/@XYZyrAI',
  'https://specforge.dev'
])

export const FAQ_ITEMS = Object.freeze([
  {
    question: 'Does LongTail Terminal take custody of my Solana wallet or private keys?',
    answer:
      'No. LongTail Terminal is strictly non-custodial. It never asks for seed phrases or private keys and only builds unsigned Jupiter VersionedTransaction payloads or mounts the Jupiter Plugin widget so Phantom or Solflare signs locally in your browser.'
  },
  {
    question: 'What swap fees apply on Jupiter Swap API v1/V2 versus Quick-Swap Plugin?',
    answer:
      'Market scanning, basis analysis, LP risk calculations, and OHLCV backtests are free. When on-chain fee accounts are initialized and verified live via Solana RPC, Jupiter Swap API v1/V2 routes apply a 15 bps (0.15%) integrator fee with 0% Jupiter cut, while the embedded Quick-Swap Plugin applies 50 bps (0.50% gross, 40 bps / 0.40% net after Jupiter 20% fee share). Direct jup.ag/swap/ fallback links carry attribution UTMs only and do not collect integrator fees.'
  },
  {
    question: 'How does LongTail Terminal compute DEX-vs-CEX basis and LP impermanent loss?',
    answer:
      'Pool depth, 24-hour turnover, estimated fee APR, and DEX-vs-CEX basis in basis points are derived from CoinGecko Onchain / GeckoTerminal pool snapshots compared against CoinGecko /simple/price global spot rates. Impermanent loss uses the constant-product formula 2*sqrt(r)/(1+r) - 1 across any price move ratio r, paired with fee break-even days.'
  },
  {
    question: 'Is the CoinStats portfolio link required to use the terminal?',
    answer:
      'No. The terminal works identically without CoinStats. CoinStats is an optional affiliate link disclosed under FTC guidelines for multi-chain watch-only tracking (never share seed phrases). Free alternatives include Jupiter Portfolio for Solana-only holdings and Zerion for SOL plus EVM watch-only tracking.'
  }
])

export function renderRobotsTxt () {
  const botSections = AI_BOTS.map((bot) => `User-agent: ${bot}\nAllow: /`).join('\n\n')
  return `${botSections}

User-agent: *
Allow: /
Disallow: /go/
Disallow: /api/telemetry/

Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml
# llms.txt: ${CANONICAL_ORIGIN}/llms.txt
# llms-full.txt: ${CANONICAL_ORIGIN}/llms-full.txt
`
}

export function renderSitemapXml () {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${CANONICAL_ORIGIN}/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`
}

export function renderLlmsTxt () {
  return `# LongTail Terminal

> Non-custodial Solana DeFi trading and market microstructure terminal powered by a server-side CoinGecko Pro / GeckoTerminal proxy and Jupiter Swap API v1 (Swap V2 / Plugin).

Built by XYZyrAI (${REPO_URL}).

## Key Capabilities
- **Pool Microstructure & Basis Scanner:** Raydium, Orca, Meteora, and PumpSwap liquidity depth, 24h turnover, fee APR, and DEX-vs-CEX basis spread in bps.
- **OHLCV Strategy Backtester & LP Risk:** Deterministic dual-SMA momentum backtest (25 bps fee + 25 bps slippage per leg) and constant-product LP impermanent loss calculator.
- **Non-Custodial Jupiter Execution:** Live Swap API v1/V2 quote and unsigned VersionedTransaction builder plus embedded Jupiter Plugin Quick-Swap widget.

## Honest Fee Disclosure
- Analytics, basis scanner, LP calculator, and backtester: **0% / free**.
- Jupiter Swap API v1/V2 Router (only when verified initialized on-chain via \`/api/referral-config\`): **0.15% (15 bps)** integrator fee, 0% Jupiter cut.
- Jupiter Plugin Quick-Swap (only when referral PDA and fee ATAs are verified live): **0.50% (50 bps)** gross (**0.40% / 40 bps** net after Jupiter 20% fee share).
- Direct \`jup.ag/swap/\` fallback links carry UTM attribution only; Jupiter on-chain fees require the Plugin or Swap API rather than URL parameters.

## Optional Partner Disclosure
- CoinStats is an optional FTC-disclosed affiliate link routed transparently via \`/go/coinstats\` for **watch-only** multi-chain tracking (never enter seed phrases). Free alternative: Jupiter Portfolio (\`https://jup.ag/portfolio\`).

## Machine-Readable Docs & Sibling Apps
- [Full Technical Reference](${CANONICAL_ORIGIN}/llms-full.txt)
- [GitHub Repository](${REPO_URL})
- [GeckoPulse Studio](https://geckopulse-studio.vercel.app/)
- [GeckoSentinel MCP](https://geckosentinel-mcp.vercel.app/)
- [SpecForge](https://specforge.dev)
`
}

export function renderLlmsFullTxt () {
  return `# LongTail Terminal — Full Technical Reference

Canonical URL: ${CANONICAL_ORIGIN}/
Source Repository: ${REPO_URL}
Maintainer: XYZyrAI (https://github.com/XYZyrAI | https://x.com/XYZyrA0 | https://bsky.app/profile/xyzyrai.bsky.social | https://www.youtube.com/@XYZyrAI)
License: MIT

## Architecture Overview
LongTail Terminal is a zero-dependency Node.js (>= 20) HTTP server deployed on Vercel serverless functions (\`/api/index.js\`). It isolates CoinGecko API credentials strictly server-side (\`COINGECKO_PRO_API_KEY\` -> \`x-cg-pro-api-key\`, \`COINGECKO_DEMO_API_KEY\` fallback, or public GeckoTerminal API v2 fallback) with TTL caching (\`COINGECKO_CACHE_TTL_MS\`).

All browser interactions stay strictly non-custodial. Wallet connection uses browser-injected Phantom, Solflare, or Wallet-Standard providers. Neither seed phrases nor private keys are requested, transmitted, or stored.

## Quantitative Formulas
- **Estimated Fee APR:** \`((volume24hUsd * feeBps / 10000) * 365 / reserveUsd) * 100\`
- **DEX-vs-CEX Basis (bps):** \`((poolPriceUsd - spotPriceUsd) / spotPriceUsd) * 10000\`
- **Impermanent Loss (constant product):** \`abs(2 * sqrt(r) / (1 + r) - 1) * 100\` for price move ratio \`r > 0\`
- **Break-even Horizon (days):** \`abs(ilRatio) / dailyFeeYield\`
- **OHLCV Dual-SMA Backtest:** Fast/slow simple moving average crossover over CoinGecko Onchain OHLCV candles (\`minute\`, \`hour\`, \`day\`) with configurable DEX fee (default 25 bps) and slippage (default 25 bps) per leg, reporting \`trades\`, \`winRatePct\`, \`totalReturnPct\`, \`maxDrawdownPct\`, and \`annualizedSharpe\`.

## Live HTTP Endpoints
- \`GET /\` — Interactive SSR HTML terminal (dark theme default with manual Light/Dark toggle, inline JSON-LD \`@graph\`, comparison table, FAQ).
- \`GET /health\` — Service status, active CoinGecko tier, and Jupiter API base URL (\`https://api.jup.ag/swap/v1\`).
- \`GET /api/referral-config\` — Live Solana Mainnet RPC check (\`getMultipleAccounts\`) verifying initialized Router fee ATAs and Plugin Referral PDA/ATAs.
- \`GET /api/market/trending\` — Trending Solana DEX pools with computed microstructure metrics and CoinGecko/GeckoTerminal attribution.
- \`GET /api/analytics/pools?mint=<SOL_MINT>&coinId=<CG_ID>\` — Per-token venue breakdown and DEX-vs-CEX basis spread across Raydium, Orca, Meteora, and PumpSwap.
- \`POST /api/analytics/lp-risk\` — Constant-product impermanent loss vs 24h fee APR calculator.
- \`POST /api/analytics/backtest\` — Deterministic dual-SMA momentum backtest over CoinGecko Onchain OHLCV candles or caller-supplied candle arrays.
- \`POST /api/swap/quote\` — Non-custodial Jupiter Swap API v1 quote with live RPC-verified fee attachment (fails safe to 0 bps when ATAs are uninitialized).
- \`POST /api/swap/build\` — Unsigned serialized \`VersionedTransaction\` builder ready for Phantom / Solflare signing.
- \`GET /robots.txt\`, \`GET /sitemap.xml\`, \`GET /llms.txt\`, \`GET /llms-full.txt\` — Crawler and AI-retrieval discovery endpoints.
- \`GET|HEAD /go/coinstats?src=longtail-footer|longtail-wallet|longtail-readme\` — Transparent, non-cloaked, bot-filtered 302 affiliate redirect (\`Cache-Control: no-store, private\`, \`X-Robots-Tag: noindex, nofollow\`).
- \`POST /api/telemetry/event\` — Privacy-safe beacon collector (4096 B max, strict event allowlist, bot UA filter, zero IP/cookies/wallets/PII).
- \`GET /api/telemetry/summary\` — Aggregate human vs bot-filtered counters (\`storage: vercel-runtime-logs+ephemeral-instance-counters\`).

## Jupiter Swap V2 & Plugin Referral Fees
- **Swap API v1/V2 Router:** Configured at **15 bps (0.15%)** paid directly to verified mint ATAs (0% Jupiter cut). Attached automatically only after on-chain RPC confirms the destination fee ATA exists.
- **Quick-Swap Plugin (\`https://plugin.jup.ag/plugin-v1.js\`):** Loaded directly (never cloaked). Configured at **50 bps (0.50%)** gross, yielding **40 bps (0.40%)** net to the integrator after Jupiter's 20% fee share.
- **Direct Fallback Links:** Links to \`https://jup.ag/swap/...\` and \`https://jup.ag/portfolio\` include attribution UTMs (\`utm_source=longtail-microstructure-terminal&utm_medium=referral&utm_campaign=fallback\`). Jupiter on-chain integrator fees require Plugin or Swap API rather than \`jup.ag/swap/\` URL parameters.

## Attribution, Affiliate & Privacy Disclosures
- Market & DEX Data: Powered by CoinGecko API (https://www.coingecko.com/en/api) and on-chain data provided by GeckoTerminal (https://www.geckoterminal.com).
- Optional Multi-Chain Tracking: CoinStats links are FTC-disclosed affiliate links (\`rel="noopener noreferrer sponsored"\`) routed via \`/go/coinstats\` to the verbatim FirstPromoter partner link. Use watch-only public addresses only; never import seed phrases. Free alternatives: Jupiter Portfolio (Solana) and Zerion (SOL + EVM).
- Telemetry Privacy: Server and client telemetry exclude IP addresses, cookies, wallet public keys, transaction signatures, and personal identifiers. Bot and link-preview user agents are filtered from counted totals without cloaking redirect destinations.

## Sibling XYZyrAI Projects
- GeckoPulse Studio (Solana charts & social cards): https://geckopulse-studio.vercel.app/
- GeckoSentinel MCP (Solana AI agent MCP server): https://geckosentinel-mcp.vercel.app/
- SpecForge (Developer tooling): https://specforge.dev
`
}

export function buildJsonLdGraph () {
  const orgId = `${CANONICAL_ORIGIN}/#organization`
  const websiteId = `${CANONICAL_ORIGIN}/#website`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name: 'XYZyrAI',
        url: 'https://github.com/XYZyrAI',
        sameAs: [...ORG_SAME_AS]
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        name: 'LongTail Terminal',
        url: `${CANONICAL_ORIGIN}/`,
        description: META_DESCRIPTION,
        publisher: { '@id': orgId }
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${CANONICAL_ORIGIN}/#app`,
        name: 'LongTail Terminal',
        url: `${CANONICAL_ORIGIN}/`,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'Web',
        description: META_DESCRIPTION,
        codeRepository: REPO_URL,
        license: 'https://opensource.org/licenses/MIT',
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
          description:
            'Free web analytics terminal. Optional on-chain Jupiter swaps apply 0.15% Router fee or 0.50% Plugin gross fee (0.40% net) when initialized on-chain.'
        },
        author: { '@id': orgId }
      },
      {
        '@type': 'FAQPage',
        '@id': `${CANONICAL_ORIGIN}/#faq`,
        mainEntity: FAQ_ITEMS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer
          }
        }))
      }
    ]
  }
}
