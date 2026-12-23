import { isValidSolanaAddress } from './address.js'
import { DEFAULT_SWAP_V1_BASE } from './referralConfig.js'

/**
 * Client for Jupiter Swap API v1 (`https://api.jup.ag/swap/v1/quote` & `/swap`).
 * Strictly non-custodial: builds unsigned serialized VersionedTransactions for Phantom/Solflare signing.
 * Supports live on-chain verified referral fees via `referralChecker` (fail-safe 0 bps when ATAs aren't initialized).
 */
export class JupiterClient {
  constructor ({
    baseUrl = DEFAULT_SWAP_V1_BASE,
    apiKey = '',
    referralChecker = null,
    fetchImpl = globalThis.fetch,
    maxSlippageBps = 300,
    timeoutMs = 12_000
  } = {}) {
    this.baseUrl = baseUrl.replace(/\/+$/, '')
    this.apiKey = String(apiKey || '').trim()
    this.referralChecker = referralChecker
    this.fetchImpl = fetchImpl
    this.maxSlippageBps = maxSlippageBps
    this.timeoutMs = timeoutMs
  }

  _headers (extra = {}) {
    const headers = { Accept: 'application/json', ...extra }
    if (this.apiKey) headers['x-api-key'] = this.apiKey
    return headers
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

  async resolveFee ({ inputMint, outputMint }) {
    if (!this.referralChecker) {
      return {
        platformFeeBps: 0,
        feeAccount: null,
        feeMint: null,
        configuredBps: 0,
        status: 'unconfigured'
      }
    }
    return await this.referralChecker.resolveRouterFeeForPair({ inputMint, outputMint })
  }

  async getQuoteWithReferral (rawParams) {
    const params = this.validateQuoteParams(rawParams)
    const fee = await this.resolveFee(params)
    const qs = new URLSearchParams({
      inputMint: params.inputMint,
      outputMint: params.outputMint,
      amount: params.amount,
      slippageBps: String(params.slippageBps)
    })
    if (fee.platformFeeBps > 0 && fee.feeAccount) {
      qs.set('platformFeeBps', String(fee.platformFeeBps))
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.timeoutMs)
    try {
      const res = await this.fetchImpl(`${this.baseUrl}/quote?${qs.toString()}`, {
        method: 'GET',
        headers: this._headers(),
        signal: controller.signal
      })
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(`Jupiter /quote HTTP ${res.status}: ${text.slice(0, 180)}`)
      }
      const quote = await res.json()
      const appliedBps = Number(quote?.platformFee?.feeBps || 0)
      return {
        quote,
        referral: {
          status: fee.status,
          configuredBps: fee.configuredBps,
          feeBpsRequested: fee.platformFeeBps,
          feeBpsApplied: appliedBps,
          feeAccount: fee.feeAccount,
          feeMint: fee.feeMint
        }
      }
    } finally {
      clearTimeout(timer)
    }
  }

  async getQuote (rawParams) {
    const { quote } = await this.getQuoteWithReferral(rawParams)
    return quote
  }

  async buildSwapTransaction ({
    quoteResponse,
    userPublicKey,
    wrapAndUnwrapSol = true,
    prioritizationFeeLamports = 'auto',
    feeAccount = null
  }) {
    if (!quoteResponse || !quoteResponse.outAmount) {
      throw new Error('Valid Jupiter quoteResponse is required')
    }
    if (!isValidSolanaAddress(userPublicKey)) {
      throw new Error(`Invalid userPublicKey Solana address: ${userPublicKey}`)
    }
    const body = {
      quoteResponse,
      userPublicKey: userPublicKey.trim(),
      wrapAndUnwrapSol: Boolean(wrapAndUnwrapSol),
      dynamicComputeUnitLimit: true,
      prioritizationFeeLamports
    }
    if (feeAccount && isValidSolanaAddress(feeAccount)) {
      body.feeAccount = feeAccount.trim()
    }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.timeoutMs)
    try {
      const res = await this.fetchImpl(`${this.baseUrl}/swap`, {
        method: 'POST',
        headers: this._headers({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(body),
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
