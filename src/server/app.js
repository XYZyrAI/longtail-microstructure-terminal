import http from 'node:http'
import { URL } from 'node:url'
import { isValidSolanaAddress } from '../solana/address.js'
import {
  computeLpRiskProfile,
  computePoolMicrostructure,
  runOhlcvMomentumBacktest
} from '../analytics/microstructure.js'
import { renderTerminalHtml } from '../web/terminalUi.js'

const MAX_BODY_BYTES = 1024 * 1024

function readJsonBody (req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    req.on('data', (chunk) => {
      total += chunk.length
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Request body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8')
      try {
        resolve(text ? JSON.parse(text) : {})
      } catch {
        reject(new Error('Invalid JSON payload'))
      }
    })
    req.on('error', reject)
  })
}

function sendJson (res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  })
  res.end(JSON.stringify(payload))
}

const ATTRIBUTION = Object.freeze({
  text: 'Powered by CoinGecko API & On-chain data provided by GeckoTerminal',
  coingeckoUrl: 'https://www.coingecko.com/en/api',
  geckoterminalUrl: 'https://www.geckoterminal.com'
})

/**
 * Creates the LongTail Solana Microstructure & Trading Terminal HTTP server.
 * Proxies CoinGecko API requests server-side (never exposing keys) and serves Jupiter v6 swap routes.
 */
export function createTradingServer ({ coingeckoClient, jupiterClient, referralChecker = null }) {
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
      return sendJson(res, 400, { error: err?.message || 'Request failed' })
    }
  })
}
