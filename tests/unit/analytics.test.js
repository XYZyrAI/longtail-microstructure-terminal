import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { CoinGeckoProxyClient } from '../../src/proxy/coingeckoClient.js'
import {
  computeLpRiskProfile,
  computePoolMicrostructure,
  runOhlcvMomentumBacktest
} from '../../src/analytics/microstructure.js'

describe('CoinGecko Proxy & Microstructure Analytics', () => {
  it('routes Pro/Demo/Public tiers with TTL caching', async () => {
    let fetchCount = 0
    const proClient = new CoinGeckoProxyClient({
      proApiKey: 'CG-PRO-SECRET',
      cacheTtlMs: 60_000,
      fetchImpl: async (url, init) => {
        fetchCount++
        assert.ok(String(url).startsWith('https://pro-api.coingecko.com/api/v3'))
        assert.equal(init.headers['x-cg-pro-api-key'], 'CG-PRO-SECRET')
        return { ok: true, status: 200, json: async () => ({ data: [{ id: 'pool1' }] }) }
      }
    })

    const first = await proClient.getTrendingSolanaPools()
    const second = await proClient.getTrendingSolanaPools()
    assert.equal(first.cached, false)
    assert.equal(second.cached, true)
    assert.equal(fetchCount, 1)

    const demoClient = new CoinGeckoProxyClient({ demoApiKey: 'CG-DEMO-KEY' })
    assert.equal(demoClient.getTier(), 'demo')
    assert.equal(demoClient.getBaseUrl(), 'https://api.coingecko.com/api/v3')
  })

  it('computes pool microstructure, fee APR, DEX-vs-CEX basis bps, and LP impermanent loss', () => {
    const pools = [
      {
        attributes: { address: 'PoolOrca', name: 'SOL / USDC', reserve_in_usd: '2000000', volume_usd: { h24: '4000000' }, base_token_price_usd: '185.37' },
        relationships: { dex: { data: { id: 'orca' } } }
      },
      {
        attributes: { address: 'PoolRay', name: 'SOL / USDC', reserve_in_usd: '5000000', volume_usd: { h24: '5000000' }, base_token_price_usd: '185.00' },
        relationships: { dex: { data: { id: 'raydium' } } }
      }
    ]

    const micro = computePoolMicrostructure(pools, 185.00)
    assert.equal(micro.poolCount, 2)
    assert.equal(micro.pools[0].address, 'PoolRay')
    assert.equal(micro.pools[0].basisVsSpotBps, 0)
    assert.equal(micro.pools[1].basisVsSpotBps, 20)
    assert.ok(micro.pools[1].estimatedFeeAprPct > 200)

    const lp = computeLpRiskProfile({ reserveUsd: 2_000_000, volume24hUsd: 4_000_000, feeBps: 30, priceMoveRatio: 2.0 })
    // At 2x price ratio, IL = 2*sqrt(2)/3 - 1 ≈ -5.7191%
    assert.ok(lp.impermanentLossPct > 5.7 && lp.impermanentLossPct < 5.75)
    assert.ok(lp.breakEvenDays > 0 && lp.breakEvenDays < 20)
  })

  it('runs deterministic OHLCV momentum backtest accounting for fees & slippage', () => {
    // Construct synthetic uptrend -> pullback -> uptrend candles
    const prices = [
      100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100,
      102, 105, 109, 114, 120, 126, 130, 128, 122, 115, 110, 108, 112, 118, 125, 132
    ]
    const candles = prices.map((p, idx) => [1765000000 + idx * 3600, p, p * 1.01, p * 0.99, p, 100000])
    const res = runOhlcvMomentumBacktest({ candles, fastWindow: 3, slowWindow: 8, feeBps: 25, slippageBps: 25 })
    assert.equal(res.candlesAnalyzed, prices.length)
    assert.ok(res.trades >= 1)
    assert.ok(res.totalReturnPct > 0)
    assert.ok(res.maxDrawdownPct >= 0)
  })
})
