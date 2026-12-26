import http from 'node:http'
import { URL } from 'node:url'
import { isValidSolanaAddress } from '../solana/address.js'
import {
  computeLpRiskProfile,
  computePoolMicrostructure,
  runOhlcvMomentumBacktest
} from '../analytics/microstructure.js'
import { renderTerminalHtml } from '../web/terminalUi.js'
import {
  TELEMETRY_MAX_BODY_BYTES,
  createAttributionTracker
} from './attribution.js'
import {
  renderLlmsFullTxt,
  renderLlmsTxt,
  renderRobotsTxt,
  renderSitemapXml
} from './aeo.js'

const MAX_BODY_BYTES = 1024 * 1024

function readJsonBody (req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    let tooLarge = false
    req.on('data', (chunk) => {
      if (tooLarge) return
      total += chunk.length
      if (total > maxBytes) {
        tooLarge = true
        const err = new Error('Request body too large')
        err.statusCode = 413
        err.code = 'payload_too_large'
        reject(err)
        req.resume()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (tooLarge) return
      const text = Buffer.concat(chunks).toString('utf8')
      try {
        resolve(text ? JSON.parse(text) : {})
      } catch {
        const err = new Error('Invalid JSON payload')
        err.statusCode = 400
        err.code = 'invalid_json'
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

function sendJson (res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  })
  res.end(JSON.stringify(payload))
}

function sendText (res, statusCode, contentType, body, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': contentType,
    ...extraHeaders
  })
  res.end(body)
}

const ATTRIBUTION = Object.freeze({
  text: 'Powered by CoinGecko API & On-chain data provided by GeckoTerminal',
  coingeckoUrl: 'https://www.coingecko.com/en/api',
  geckoterminalUrl: 'https://www.geckoterminal.com'
})

/**
 * Creates the LongTail Solana Microstructure & Trading Terminal HTTP server.
 * Proxies CoinGecko API requests server-side (never exposing keys) and serves Jupiter Swap API v1 (Swap V2 / Plugin) routes.
 */
export function createTradingServer ({
  coingeckoClient,
  jupiterClient,
  referralChecker = null,
  attributionTracker = createAttributionTracker()
}) {
  return http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`)
      const pathname = reqUrl.pathname

      if (req.method === 'GET' && pathname === '/health') {
        return sendJson(res, 200, {
          ok: true,
          service: 'longtail-microstructure-terminal',
          coingeckoTier: coingeckoClient.getTier(),
          jupiterApiBase: jupiterClient.baseUrl
        })
      }

      // AEO / GEO discovery endpoints
      if (req.method === 'GET' && pathname === '/robots.txt') {
        return sendText(res, 200, 'text/plain; charset=utf-8', renderRobotsTxt(), {
          'Cache-Control': 'public, max-age=3600'
        })
      }

      if (req.method === 'GET' && pathname === '/llms.txt') {
        return sendText(res, 200, 'text/markdown; charset=utf-8', renderLlmsTxt(), {
          'Cache-Control': 'public, max-age=3600'
        })
      }

      if (req.method === 'GET' && pathname === '/llms-full.txt') {
        return sendText(res, 200, 'text/markdown; charset=utf-8', renderLlmsFullTxt(), {
          'Cache-Control': 'public, max-age=3600'
        })
      }

      if (req.method === 'GET' && pathname === '/sitemap.xml') {
        return sendText(res, 200, 'application/xml; charset=utf-8', renderSitemapXml(), {
          'Cache-Control': 'public, max-age=3600'
        })
      }

      // Transparent first-party affiliate redirect (strict src allowlist, zero cloaking)
      if ((req.method === 'GET' || req.method === 'HEAD') && pathname === '/go/coinstats') {
        const result = attributionTracker.recordAffiliateClick({
          method: req.method,
          src: reqUrl.searchParams.get('src') || '',
          ch: reqUrl.searchParams.get('ch'),
          utmSource: reqUrl.searchParams.get('utm_source'),
          utmCampaign: reqUrl.searchParams.get('utm_campaign'),
          userAgent: req.headers['user-agent'] || ''
        })
        if (!result.ok) {
          return sendJson(res, 400, { error: result.error }, {
            'Cache-Control': 'no-store, private',
            'X-Robots-Tag': 'noindex, nofollow'
          })
        }
        res.writeHead(302, {
          Location: result.location,
          'Cache-Control': 'no-store, private',
          'X-Robots-Tag': 'noindex, nofollow',
          'Referrer-Policy': 'no-referrer-when-downgrade'
        })
        res.end()
        return
      }

      // Privacy-safe client telemetry collector (strict allowlist + 4096 B cap)
      if (req.method === 'POST' && pathname === '/api/telemetry/event') {
        let body
        try {
          body = await readJsonBody(req, TELEMETRY_MAX_BODY_BYTES)
        } catch (err) {
          const status = err?.statusCode === 413 ? 413 : 400
          const code = err?.code || 'invalid_json'
          return sendJson(res, status, { error: code }, {
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex, nofollow'
          })
        }
        const result = attributionTracker.recordTelemetryEvent({
          event: body?.event,
          payload: body,
          userAgent: req.headers['user-agent'] || '',
          source: 'client'
        })
        if (!result.ok) {
          return sendJson(res, 400, { error: result.error }, {
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex, nofollow'
          })
        }
        return sendJson(res, 202, {
          ok: true,
          event: result.event,
          isBot: result.isBot,
          counted: result.counted
        }, {
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow'
        })
      }

      if (req.method === 'GET' && pathname === '/api/telemetry/summary') {
        return sendJson(res, 200, attributionTracker.getSummary(), {
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow'
        })
      }

      if (req.method === 'GET' && pathname === '/api/referral-config') {
        if (!referralChecker) {
          return sendJson(res, 200, {
            checkedAt: new Date().toISOString(),
            wallet: null,
            router: { configuredBps: 0, activeMints: {}, missingMints: [], ready: false, accounts: {} },
            plugin: { configuredBps: 50, netIntegratorBps: 40, jupiterCutPct: 20, referralAccount: null, referralAccountInitialized: false, initializedFeeAtas: [], missingFeeAtas: [], ready: false, referralActive: false, scriptUrl: 'https://plugin.jup.ag/plugin-v1.js' }
          })
        }
        return sendJson(res, 200, await referralChecker.getStatus())
      }

      if (req.method === 'GET' && pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(renderTerminalHtml())
        return
      }

      // Trending Solana DEX pools (server-side CoinGecko proxy)
      if (req.method === 'GET' && pathname === '/api/market/trending') {
        const result = await coingeckoClient.getTrendingSolanaPools()
        const pools = result.data?.data || []
        return sendJson(res, 200, {
          cached: result.cached,
          microstructure: computePoolMicrostructure(pools),
          attribution: ATTRIBUTION
        })
      }

      // Token Pool Microstructure & DEX-vs-CEX Basis
      if (req.method === 'GET' && pathname === '/api/analytics/pools') {
        const mint = (reqUrl.searchParams.get('mint') || '').trim()
        const coinId = (reqUrl.searchParams.get('coinId') || '').trim()
        if (!isValidSolanaAddress(mint)) {
          return sendJson(res, 400, { error: 'Valid Solana token mint is required' })
        }
        const [poolsRes, spotRes] = await Promise.all([
          coingeckoClient.getTokenPools(mint),
          coinId ? coingeckoClient.getSimplePrice({ ids: [coinId], vsCurrencies: ['usd'] }) : Promise.resolve(null)
        ])
        const spotUsd = coinId && spotRes?.data?.[coinId]?.usd ? Number(spotRes.data[coinId].usd) : null
        const pools = poolsRes.data?.data || []
        return sendJson(res, 200, {
          mint,
          cached: poolsRes.cached,
          microstructure: computePoolMicrostructure(pools, spotUsd),
          attribution: ATTRIBUTION
        })
      }

      // LP Impermanent Loss vs Fee APR Calculator
      if (req.method === 'POST' && pathname === '/api/analytics/lp-risk') {
        const body = await readJsonBody(req)
        const profile = computeLpRiskProfile(body)
        return sendJson(res, 200, { profile, attribution: ATTRIBUTION })
      }

      // Historical OHLCV Momentum Backtester
      if (req.method === 'POST' && pathname === '/api/analytics/backtest') {
        const body = await readJsonBody(req)
        let candles = Array.isArray(body.candles) ? body.candles : null
        if (!candles) {
          if (!isValidSolanaAddress(body.poolAddress)) {
            return sendJson(res, 400, { error: 'Valid Solana poolAddress or candles array is required' })
          }
          const ohlcvRes = await coingeckoClient.getPoolOhlcv({
            poolAddress: body.poolAddress,
            timeframe: body.timeframe || 'hour',
            aggregate: body.aggregate || 1,
            limit: body.limit || 100
          })
          candles = ohlcvRes.data?.data?.attributes?.ohlcv_list || []
        }
        const backtest = runOhlcvMomentumBacktest({
          candles,
          fastWindow: Number(body.fastWindow || 5),
          slowWindow: Number(body.slowWindow || 14),
          feeBps: Number(body.feeBps || 25),
          slippageBps: Number(body.slippageBps || 25)
        })
        return sendJson(res, 200, { backtest, attribution: ATTRIBUTION })
      }

      // Jupiter Swap API v1 Quote (server-side verified referral fee)
      if (req.method === 'POST' && pathname === '/api/swap/quote') {
        const body = await readJsonBody(req)
        const result = typeof jupiterClient.getQuoteWithReferral === 'function'
          ? await jupiterClient.getQuoteWithReferral(body)
          : { quote: await jupiterClient.getQuote(body), referral: { status: 'unconfigured', feeBpsApplied: 0, feeAccount: null } }
        attributionTracker.recordTelemetryEvent({
          event: 'swap_quote',
          source: 'server',
          userAgent: req.headers['user-agent'] || '',
          payload: {
            slot: 'api-swap-quote',
            utm_source: req.headers['x-attribution-source'] || body?.utm_source || reqUrl.searchParams.get('utm_source'),
            path: pathname
          }
        })
        return sendJson(res, 200, { quote: result.quote, referral: result.referral, attribution: ATTRIBUTION })
      }

      // Jupiter Swap API v1 Non-Custodial Swap Transaction Builder
      if (req.method === 'POST' && pathname === '/api/swap/build') {
        const body = await readJsonBody(req)
        let quoteResponse = body.quoteResponse
        let referral = null
        if (!quoteResponse) {
          const result = typeof jupiterClient.getQuoteWithReferral === 'function'
            ? await jupiterClient.getQuoteWithReferral(body)
            : { quote: await jupiterClient.getQuote(body), referral: { status: 'unconfigured', feeBpsApplied: 0, feeAccount: null } }
          quoteResponse = result.quote
          referral = result.referral
        } else if (typeof jupiterClient.resolveFee === 'function' && Number(quoteResponse?.platformFee?.feeBps || 0) > 0) {
          const resolved = await jupiterClient.resolveFee({
            inputMint: quoteResponse.inputMint,
            outputMint: quoteResponse.outputMint
          })
          referral = {
            status: resolved.status,
            configuredBps: resolved.configuredBps,
            feeBpsRequested: resolved.platformFeeBps,
            feeBpsApplied: Number(quoteResponse?.platformFee?.feeBps || 0),
            feeAccount: resolved.feeAccount,
            feeMint: resolved.feeMint
          }
        }
        const activeFeeAccount = referral?.status === 'active' && Number(quoteResponse?.platformFee?.feeBps || 0) > 0
          ? referral.feeAccount
          : null
        const swapTx = await jupiterClient.buildSwapTransaction({
          quoteResponse,
          userPublicKey: body.userPublicKey,
          wrapAndUnwrapSol: body.wrapAndUnwrapSol ?? true,
          prioritizationFeeLamports: body.prioritizationFeeLamports ?? 'auto',
          feeAccount: activeFeeAccount
        })
        attributionTracker.recordTelemetryEvent({
          event: 'swap_tx_built',
          source: 'server',
          userAgent: req.headers['user-agent'] || '',
          payload: {
            slot: 'api-swap-build',
            utm_source: req.headers['x-attribution-source'] || body?.utm_source || reqUrl.searchParams.get('utm_source'),
            path: pathname
          }
        })
        return sendJson(res, 200, {
          quote: quoteResponse,
          referral: referral || { status: 'unconfigured', feeBpsApplied: 0, feeAccount: null },
          swapTransaction: swapTx.swapTransaction,
          lastValidBlockHeight: swapTx.lastValidBlockHeight || null,
          attribution: ATTRIBUTION
        })
      }

      return sendJson(res, 404, { error: 'Not found' })
    } catch (err) {
      return sendJson(res, err?.statusCode || 400, { error: err?.message || 'Request failed' })
    }
  })
}
