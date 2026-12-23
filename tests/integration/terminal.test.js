import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { JUP_MINT, SOL_MINT, USDC_MINT } from '../../src/solana/address.js'
import { CoinGeckoProxyClient } from '../../src/proxy/coingeckoClient.js'
import { JupiterClient } from '../../src/solana/jupiterClient.js'
import { createTradingServer } from '../../src/server/app.js'

function dispatch (server, method, pathWithQuery, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const req = new PassThrough()
    req.method = method
    req.url = pathWithQuery
    req.headers = { host: '127.0.0.1', ...headers }

    const res = new EventEmitter()
    res.statusCode = 200
    res._headers = {}
    res.setHeader = (k, v) => { res._headers[k.toLowerCase()] = v }
    res.writeHead = (code, hdrs = {}) => {
      res.statusCode = code
      for (const [k, v] of Object.entries(hdrs)) res._headers[k.toLowerCase()] = v
    }
    const chunks = []
    res.write = (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c)))
    const onErr = (e) => reject(e)
    res.end = (c) => {
      server.removeListener('error', onErr)
      if (c) chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c)))
      const text = Buffer.concat(chunks).toString('utf8')
      resolve({ status: res.statusCode, text: async () => text, json: async () => JSON.parse(text) })
    }
    server.once('error', onErr)
    server.emit('request', req, res)
    if (body) req.write(typeof body === 'string' ? body : JSON.stringify(body))
    req.end()
  })
}

describe('LongTail Solana Trading Terminal Integration', () => {
  const secretKey = 'CG-PRO-TOP-SECRET-KEY'
  const coingeckoClient = new CoinGeckoProxyClient({
    proApiKey: secretKey,
    fetchImpl: async (url) => {
      const target = String(url)
      if (target.includes('/trending_pools') || target.includes('/pools?')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: [
              {
                attributes: { address: JUP_MINT, name: 'SOL / USDC', reserve_in_usd: '4500000', volume_usd: { h24: '9000000' }, base_token_price_usd: '185.20' },
                relationships: { dex: { data: { id: 'raydium' } } }
              }
            ]
          })
        }
      }
      if (target.includes('/simple/price')) {
        return { ok: true, status: 200, json: async () => ({ solana: { usd: 185.00 } }) }
      }
      if (target.includes('/ohlcv/')) {
        const list = Array.from({ length: 25 }, (_, i) => [1765000000 + i * 3600, 180 + i, 182 + i, 179 + i, 181 + i, 50000])
        return { ok: true, status: 200, json: async () => ({ data: { attributes: { ohlcv_list: list } } }) }
      }
      throw new Error(`Unhandled CG URL: ${target}`)
    }
  })

  const jupiterClient = new JupiterClient({
    fetchImpl: async (url) => {
      if (String(url).includes('/swap/v1/quote')) {
        return { ok: true, status: 200, json: async () => ({ inputMint: SOL_MINT, outputMint: USDC_MINT, outAmount: '18500000' }) }
      }
      return { ok: true, status: 200, json: async () => ({ swapTransaction: 'AQABTESTTX', lastValidBlockHeight: 320000000 }) }
    }
  })

  const server = createTradingServer({ coingeckoClient, jupiterClient })

  it('serves attributed HTML UI, proxies CoinGecko without key leak, runs analytics, and builds Jupiter tx', async () => {
    const health = await (await dispatch(server, 'GET', '/health')).json()
    assert.equal(health.ok, true)
    assert.equal(health.coingeckoTier, 'pro')
    assert.equal(health.jupiterApiBase, 'https://api.jup.ag/swap/v1')

    const refCfg = await (await dispatch(server, 'GET', '/api/referral-config')).json()
    assert.equal(refCfg.router.ready, false)
    assert.equal(refCfg.plugin.ready, false)
    assert.ok(!JSON.stringify(refCfg).includes(secretKey))

    const html = await (await dispatch(server, 'GET', '/')).text()
    assert.ok(!html.includes(secretKey))
    assert.ok(html.includes('https://www.coingecko.com/en/api'))
    assert.ok(html.includes('https://www.geckoterminal.com'))
    assert.ok(html.includes('https://plugin.jup.ag/plugin-v1.js'))
    assert.ok(html.includes('data-theme="dark"'))
    assert.ok(html.includes('themeToggleBtn'))
    assert.equal(html.includes('prefers-color-scheme'), false)
    assert.equal((html.match(/data-attribution="coingecko-geckoterminal"/g) || []).length, 3)

    const poolsJson = await (await dispatch(server, 'GET', `/api/analytics/pools?mint=${SOL_MINT}&coinId=solana`)).json()
    assert.equal(poolsJson.microstructure.poolCount, 1)
    assert.ok(poolsJson.microstructure.pools[0].basisVsSpotBps > 0)
    assert.ok(poolsJson.attribution.coingeckoUrl.includes('coingecko.com'))
    assert.ok(!JSON.stringify(poolsJson).includes(secretKey))

    const lpJson = await (await dispatch(server, 'POST', '/api/analytics/lp-risk', { 'content-type': 'application/json' }, {
      reserveUsd: 1000000,
      volume24hUsd: 2000000,
      feeBps: 25,
      priceMoveRatio: 1.5
    })).json()
    assert.ok(lpJson.profile.feeAprPct > 0)

    const btJson = await (await dispatch(server, 'POST', '/api/analytics/backtest', { 'content-type': 'application/json' }, {
      poolAddress: JUP_MINT,
      timeframe: 'hour'
    })).json()
    assert.equal(btJson.backtest.candlesAnalyzed, 25)
    assert.ok(btJson.backtest.totalReturnPct > 0)

    const swapJson = await (await dispatch(server, 'POST', '/api/swap/build', { 'content-type': 'application/json' }, {
      inputMint: SOL_MINT,
      outputMint: USDC_MINT,
      amount: '100000000',
      slippageBps: 50,
      userPublicKey: JUP_MINT
    })).json()
    assert.equal(swapJson.swapTransaction, 'AQABTESTTX')
  })
})
