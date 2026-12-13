import { isValidSolanaAddress } from './address.js'

/**
 * Client for Jupiter v6 Solana Aggregator API (`/v6/quote` & `/v6/swap`).
 * Strictly non-custodial: builds unsigned serialized VersionedTransactions for Phantom/Solflare signing.
 */
export class JupiterClient {
  constructor ({
    baseUrl = 'https://quote-api.jup.ag/v6',
    fetchImpl = globalThis.fetch,
    maxSlippageBps = 300,
    timeoutMs = 12_000
  } = {}) {
    this.baseUrl = baseUrl.replace(/\/+$/, '')
    this.fetchImpl = fetchImpl
    this.maxSlippageBps = maxSlippageBps
    this.timeoutMs = timeoutMs
  }

  validateQuoteParams ({ inputMint, outputMint, amount, slippageBps = 50 }) {
    if (!isValidSolanaAddress(inputMint)) {
      throw new Error(`Invalid inputMint Solana address: ${inputMint}`)
    }
    if (!isValidSolanaAddress(outputMint)) {
      throw new Error(`Invalid outputMint Solana address: ${outputMint}`)
    }
    if (inputMint.trim() === outputMint.trim()) {
      throw new Error('inputMint and outputMint must be different')
    }
    const amtStr = String(amount ?? '').trim()
    if (!/^\d+$/.test(amtStr) || BigInt(amtStr) <= 0n) {
      throw new Error('amount must be a positive integer in base units (lamports / raw token units)')
    }
    const bps = Number(slippageBps)
    if (!Number.isFinite(bps) || bps < 1 || bps > this.maxSlippageBps) {
      throw new Error(`slippageBps must be between 1 and ${this.maxSlippageBps}`)
    }
    return {
      inputMint: inputMint.trim(),
      outputMint: outputMint.trim(),
      amount: amtStr,
      slippageBps: Math.round(bps)
    }
  }

  async getQuote (rawParams) {
    const params = this.validateQuoteParams(rawParams)
    const qs = new URLSearchParams({
      inputMint: params.inputMint,
      outputMint: params.outputMint,
      amount: params.amount,
      slippageBps: String(params.slippageBps)
    })
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.timeoutMs)
    try {
      const res = await this.fetchImpl(`${this.baseUrl}/quote?${qs.toString()}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal
      })
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(`Jupiter /quote HTTP ${res.status}: ${text.slice(0, 180)}`)
      }
      return await res.json()
    } finally {
      clearTimeout(timer)
    }
  }

  async buildSwapTransaction ({ quoteResponse, userPublicKey, wrapAndUnwrapSol = true, prioritizationFeeLamports = 'auto' }) {
    if (!quoteResponse || !quoteResponse.outAmount) {
      throw new Error('Valid Jupiter quoteResponse is required')
    }
    if (!isValidSolanaAddress(userPublicKey)) {
      throw new Error(`Invalid userPublicKey Solana address: ${userPublicKey}`)
    }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.timeoutMs)
    try {
      const res = await this.fetchImpl(`${this.baseUrl}/swap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          quoteResponse,
          userPublicKey: userPublicKey.trim(),
          wrapAndUnwrapSol: Boolean(wrapAndUnwrapSol),
          prioritizationFeeLamports
        }),
        signal: controller.signal
      })
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(`Jupiter /swap HTTP ${res.status}: ${text.slice(0, 180)}`)
      }
      return await res.json()
    } finally {
      clearTimeout(timer)
    }
  }
}
