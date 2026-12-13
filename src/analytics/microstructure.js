/**
 * Quantitative Market Microstructure, LP Risk, Basis Spread, and OHLCV Strategy Backtesting Engine.
 * Consumes CoinGecko Onchain API pool/OHLCV payloads & spot prices.
 */

const DEFAULT_DEX_FEE_BPS = {
  raydium: 25,
  'raydium-clmm': 25,
  orca: 30,
  meteora: 20,
  pumpswap: 25
}

/**
 * Computes pool-level microstructure metrics (liquidity depth, 24h turnover, estimated fee APR,
 * and DEX-vs-CEX basis in bps) from CoinGecko Onchain `/pools` records.
 */
export function computePoolMicrostructure (pools = [], spotPriceUsd = null) {
  const analyzed = pools.map((pool) => {
    const attrs = pool?.attributes || pool || {}
    const rels = pool?.relationships || {}
    const dexId = String(rels?.dex?.data?.id || attrs.dex_id || 'unknown').toLowerCase()
    const reserveUsd = Number(attrs.reserve_in_usd || 0)
    const volume24h = Number(attrs.volume_usd?.h24 ?? attrs.volume_24h_usd ?? 0)
    const poolPriceUsd = Number(attrs.base_token_price_usd || attrs.price_usd || 0)
    const feeBps = Number(attrs.fee_bps ?? DEFAULT_DEX_FEE_BPS[dexId] ?? 30)

    const feeRate = feeBps / 10_000
    const dailyFeesUsd = volume24h * feeRate
    const estimatedFeeApr = reserveUsd > 0 ? ((dailyFeesUsd * 365) / reserveUsd) * 100 : 0
    const turnoverRatio24h = reserveUsd > 0 ? volume24h / reserveUsd : 0

    let basisBps = null
    if (spotPriceUsd && spotPriceUsd > 0 && poolPriceUsd > 0) {
      basisBps = Number((((poolPriceUsd - spotPriceUsd) / spotPriceUsd) * 10_000).toFixed(2))
    }

    return {
      address: attrs.address || pool?.id || '',
      name: attrs.name || 'Unknown Pool',
      dex: dexId,
      reserveUsd: Number(reserveUsd.toFixed(2)),
      volume24hUsd: Number(volume24h.toFixed(2)),
      poolPriceUsd,
      feeBps,
      dailyFeesUsd: Number(dailyFeesUsd.toFixed(2)),
      estimatedFeeAprPct: Number(estimatedFeeApr.toFixed(2)),
      turnoverRatio24h: Number(turnoverRatio24h.toFixed(3)),
      basisVsSpotBps: basisBps
    }
  })

  analyzed.sort((a, b) => b.reserveUsd - a.reserveUsd)
  const totalReserveUsd = analyzed.reduce((acc, p) => acc + p.reserveUsd, 0)
  const totalVolume24hUsd = analyzed.reduce((acc, p) => acc + p.volume24hUsd, 0)

  return {
    poolCount: analyzed.length,
    totalReserveUsd: Number(totalReserveUsd.toFixed(2)),
    totalVolume24hUsd: Number(totalVolume24hUsd.toFixed(2)),
    spotPriceUsd,
    pools: analyzed
  }
}

/**
 * Computes constant-product LP Impermanent Loss (`2*sqrt(r)/(1+r) - 1`) vs 24h Fee APR
 * and break-even horizon in days.
 */
export function computeLpRiskProfile ({ reserveUsd, volume24hUsd, feeBps = 25, priceMoveRatio = 1.5 }) {
  const res = Number(reserveUsd)
  const vol = Number(volume24hUsd)
  const r = Number(priceMoveRatio)
  if (!Number.isFinite(res) || res <= 0 || !Number.isFinite(r) || r <= 0) {
    throw new Error('reserveUsd and priceMoveRatio must be positive numbers')
  }
  const dailyFeeYield = (vol * (feeBps / 10_000)) / res
  const feeAprPct = dailyFeeYield * 365 * 100
  const ilRatio = (2 * Math.sqrt(r)) / (1 + r) - 1 // <= 0
  const ilPct = Math.abs(ilRatio) * 100
  const breakEvenDays = dailyFeeYield > 0 ? Math.abs(ilRatio) / dailyFeeYield : Infinity

  return {
    feeBps,
    priceMoveRatio: r,
    dailyFeeYieldPct: Number((dailyFeeYield * 100).toFixed(4)),
    feeAprPct: Number(feeAprPct.toFixed(2)),
    impermanentLossPct: Number(ilPct.toFixed(4)),
    breakEvenDays: Number.isFinite(breakEvenDays) ? Number(breakEvenDays.toFixed(1)) : null
  }
}

function sma (values, endIdx, window) {
  let sum = 0
  for (let i = endIdx - window + 1; i <= endIdx; i++) sum += values[i]
  return sum / window
}

/**
 * Runs a deterministic dual-SMA momentum backtest on CoinGecko Onchain OHLCV candles
 * (`[timestamp, open, high, low, close, volume]`) accounting for DEX fees & slippage.
 */
export function runOhlcvMomentumBacktest ({
  candles = [],
  fastWindow = 5,
  slowWindow = 14,
  feeBps = 25,
  slippageBps = 25
}) {
  if (!Array.isArray(candles) || candles.length <= slowWindow + 2) {
    throw new Error(`Need at least ${slowWindow + 3} OHLCV candles to run backtest`)
  }
  const sorted = [...candles].sort((a, b) => Number(a[0]) - Number(b[0]))
  const closes = sorted.map((c) => Number(c[4]))
  const roundTripCost = ((feeBps + slippageBps) / 10_000)

  let equity = 1.0
  let peak = 1.0
  let maxDrawdown = 0
  let inPosition = false
  let entryPrice = 0
  let trades = 0
  let wins = 0
  const barReturns = []

  for (let i = slowWindow; i < closes.length; i++) {
    const fast = sma(closes, i, fastWindow)
    const slow = sma(closes, i, slowWindow)
    const prevEquity = equity

    if (!inPosition && fast > slow) {
      inPosition = true
      entryPrice = closes[i] * (1 + roundTripCost)
    } else if (inPosition && fast < slow) {
      const exitPrice = closes[i] * (1 - roundTripCost)
      const tradeRet = (exitPrice - entryPrice) / entryPrice
      equity *= (1 + tradeRet)
      trades++
      if (tradeRet > 0) wins++
      inPosition = false
    } else if (inPosition) {
      // mark-to-market return for Sharpe calculation
      const stepRet = (closes[i] - closes[i - 1]) / closes[i - 1]
      barReturns.push(stepRet)
      const mtm = equity * (closes[i] / entryPrice)
      if (mtm > peak) peak = mtm
      const dd = (peak - mtm) / peak
      if (dd > maxDrawdown) maxDrawdown = dd
      continue
    }

    if (equity > peak) peak = equity
    const dd = (peak - equity) / peak
    if (dd > maxDrawdown) maxDrawdown = dd
    barReturns.push((equity - prevEquity) / prevEquity)
  }

  // Close open position at final bar for realized PnL accounting
  if (inPosition) {
    const exitPrice = closes[closes.length - 1] * (1 - roundTripCost)
    const tradeRet = (exitPrice - entryPrice) / entryPrice
    equity *= (1 + tradeRet)
    trades++
    if (tradeRet > 0) wins++
  }

  const meanRet = barReturns.length ? barReturns.reduce((a, b) => a + b, 0) / barReturns.length : 0
  const variance = barReturns.length > 1
    ? barReturns.reduce((acc, r) => acc + (r - meanRet) ** 2, 0) / (barReturns.length - 1)
    : 0
  const std = Math.sqrt(variance)
  const sharpeHourly = std > 0 ? (meanRet / std) * Math.sqrt(24 * 365) : 0

  return {
    candlesAnalyzed: sorted.length,
    fastWindow,
    slowWindow,
    costPerLegBps: feeBps + slippageBps,
    trades,
    winRatePct: trades > 0 ? Number(((wins / trades) * 100).toFixed(2)) : 0,
    totalReturnPct: Number(((equity - 1) * 100).toFixed(2)),
    maxDrawdownPct: Number((maxDrawdown * 100).toFixed(2)),
    annualizedSharpe: Number(sharpeHourly.toFixed(2))
  }
}
