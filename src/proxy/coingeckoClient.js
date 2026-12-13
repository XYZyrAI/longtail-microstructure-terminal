/**
 * Server-side CoinGecko API proxy client supporting Pro (`x-cg-pro-api-key`),
 * Demo (`x-cg-demo-api-key`), and public fallback tiers with in-memory TTL caching.
 * API keys are strictly isolated on the server and never leaked to browser clients.
 */
export class CoinGeckoProxyClient {
  constructor ({
    proApiKey = '',
    demoApiKey = '',
    cacheTtlMs = 15_000,
    fetchImpl = globalThis.fetch,
    timeoutMs = 12_000,
    baseUrlOverride = null
  } = {}) {
    this.proApiKey = String(proApiKey || '').trim()
    this.demoApiKey = String(demoApiKey || '').trim()
    this.cacheTtlMs = cacheTtlMs
    this.fetchImpl = fetchImpl
    this.timeoutMs = timeoutMs
    this.baseUrlOverride = baseUrlOverride ? baseUrlOverride.replace(/\/+$/, '') : null
    this.cache = new Map()
  }

  getTier () {
    if (this.proApiKey) return 'pro'
    if (this.demoApiKey) return 'demo'
    return 'public'
  }

  getBaseUrl () {
    if (this.baseUrlOverride) return this.baseUrlOverride
    return this.proApiKey
      ? 'https://pro-api.coingecko.com/api/v3'
      : 'https://api.coingecko.com/api/v3'
  }

  async _fetchJson (pathWithQuery) {
    const now = Date.now()
    const cached = this.cache.get(pathWithQuery)
    if (cached && now - cached.ts < this.cacheTtlMs) {
      return { data: cached.data, cached: true, tier: this.getTier() }
    }

    const headers = { Accept: 'application/json' }
    if (this.proApiKey) {
      headers['x-cg-pro-api-key'] = this.proApiKey
    } else if (this.demoApiKey) {
      headers['x-cg-demo-api-key'] = this.demoApiKey
    }

    const isPublicOnchain = this.getTier() === 'public' && !this.baseUrlOverride && pathWithQuery.startsWith('/onchain/')
    const url = isPublicOnchain
      ? `https://api.geckoterminal.com/api/v2${pathWithQuery.slice('/onchain'.length)}`
      : `${this.getBaseUrl()}${pathWithQuery}`
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.timeoutMs)
    try {
      const res = await this.fetchImpl(url, { method: 'GET', headers, signal: controller.signal })
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(`CoinGecko API HTTP ${res.status}: ${text.slice(0, 180)}`)
      }
      const data = await res.json()
      this.cache.set(pathWithQuery, { data, ts: now })
      return { data, cached: false, tier: this.getTier() }
    } finally {
      clearTimeout(timer)
    }
  }

  async getTrendingSolanaPools () {
    return this._fetchJson('/onchain/networks/solana/trending_pools?include=base_token,quote_token,dex')
  }

  async getTokenPools (mintAddress) {
    return this._fetchJson(`/onchain/networks/solana/tokens/${encodeURIComponent(mintAddress)}/pools?include=base_token,quote_token,dex`)
  }

  async getSolanaTokenInfo (mintAddress) {
    return this._fetchJson(`/onchain/networks/solana/tokens/${encodeURIComponent(mintAddress)}`)
  }

  async getPoolOhlcv ({ poolAddress, timeframe = 'hour', aggregate = 1, limit = 100 }) {
    const allowedTf = new Set(['minute', 'hour', 'day'])
    const tf = allowedTf.has(timeframe) ? timeframe : 'hour'
    const agg = Math.max(1, Math.min(24, Number(aggregate) || 1))
    const lim = Math.max(10, Math.min(1000, Number(limit) || 100))
    return this._fetchJson(
      `/onchain/networks/solana/pools/${encodeURIComponent(poolAddress)}/ohlcv/${tf}?aggregate=${agg}&limit=${lim}`
    )
  }

  async getSimplePrice ({ ids = ['solana', 'usd-coin', 'jupiter-exchange-solana'], vsCurrencies = ['usd', 'eur', 'jpy'] } = {}) {
    const qs = new URLSearchParams({
      ids: Array.isArray(ids) ? ids.join(',') : String(ids),
      vs_currencies: Array.isArray(vsCurrencies) ? vsCurrencies.join(',') : String(vsCurrencies),
      include_24hr_change: 'true',
      include_24hr_vol: 'true'
    })
    return this._fetchJson(`/simple/price?${qs.toString()}`)
  }
}
