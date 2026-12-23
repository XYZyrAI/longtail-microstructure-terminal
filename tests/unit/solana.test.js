import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { BONK_MINT, JUP_MINT, SOL_MINT, USDC_MINT, isValidSolanaAddress } from '../../src/solana/address.js'
import { JupiterClient } from '../../src/solana/jupiterClient.js'
import { createReferralReadinessChecker, loadReferralSettings } from '../../src/solana/referralConfig.js'

describe('Solana Base58 Validation & Jupiter Swap v1 Client', () => {
  it('validates canonical Solana SPL mints and rejects malformed keys', () => {
    assert.equal(isValidSolanaAddress(SOL_MINT), true)
    assert.equal(isValidSolanaAddress(USDC_MINT), true)
    assert.equal(isValidSolanaAddress(JUP_MINT), true)
    assert.equal(isValidSolanaAddress(BONK_MINT), true)
    assert.equal(isValidSolanaAddress('0x1234'), false)
    assert.equal(isValidSolanaAddress('O0IlInvalidChars11111111111111111111'), false)
  })

  it('fetches Jupiter quote and builds unsigned swapTransaction with slippage bounds', async () => {
    const client = new JupiterClient({
      maxSlippageBps: 300,
      fetchImpl: async (url, init) => {
        if (String(url).includes('/swap/v1/quote')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ inputMint: SOL_MINT, outputMint: USDC_MINT, inAmount: '100000000', outAmount: '18500000', priceImpactPct: '0.001' })
          }
        }
        const body = JSON.parse(init.body)
        assert.equal(body.userPublicKey, JUP_MINT)
        return {
          ok: true,
          status: 200,
          json: async () => ({ swapTransaction: 'AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAA==', lastValidBlockHeight: 310000000 })
        }
      }
    })

    await assert.rejects(
      () => client.getQuote({ inputMint: SOL_MINT, outputMint: SOL_MINT, amount: '100' }),
      /must be different/
    )
    await assert.rejects(
      () => client.getQuote({ inputMint: SOL_MINT, outputMint: USDC_MINT, amount: '100', slippageBps: 500 }),
      /slippageBps/
    )

    const quote = await client.getQuote({ inputMint: SOL_MINT, outputMint: USDC_MINT, amount: '100000000', slippageBps: 50 })
    assert.equal(quote.outAmount, '18500000')

    const swap = await client.buildSwapTransaction({ quoteResponse: quote, userPublicKey: JUP_MINT })
    assert.ok(swap.swapTransaction.startsWith('AQAA'))
  })

  it('attaches platformFeeBps only when matching ATA is initialized on-chain', async () => {
    const usdcAta = 'H4saasGQfij6QAinRkgzqfob4Y5xXsnLnHeYFho68E9y'
    const settings = loadReferralSettings({
      JUPITER_FEE_WALLET: '86eGFadh1MvmiGLSnGCHarEE7MxANL3ezcEHJgGPE5HW',
      JUPITER_FEE_BPS: '15',
      JUPITER_FEE_ATA_USDC: usdcAta
    })

    const uninitChecker = createReferralReadinessChecker({
      settings,
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ result: { value: [null] } })
      })
    })
    let seenUrl = ''
    const c1 = new JupiterClient({
      referralChecker: uninitChecker,
      fetchImpl: async (url) => {
        seenUrl = String(url)
        return { ok: true, json: async () => ({ inputMint: SOL_MINT, outputMint: USDC_MINT, outAmount: '100' }) }
      }
    })
    const r1 = await c1.getQuoteWithReferral({ inputMint: SOL_MINT, outputMint: USDC_MINT, amount: '100000' })
    assert.equal(seenUrl.includes('platformFeeBps'), false)
    assert.equal(r1.referral.status, 'pending_ata_init')

    const activeChecker = createReferralReadinessChecker({
      settings,
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ result: { value: [{ owner: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' }] } })
      })
    })
    const c2 = new JupiterClient({
      referralChecker: activeChecker,
      fetchImpl: async (url) => {
        seenUrl = String(url)
        return { ok: true, json: async () => ({ inputMint: SOL_MINT, outputMint: USDC_MINT, outAmount: '100', platformFee: { feeBps: 15, amount: '1' } }) }
      }
    })
    const r2 = await c2.getQuoteWithReferral({ inputMint: SOL_MINT, outputMint: USDC_MINT, amount: '100000', platformFeeBps: 0 })
    assert.equal(seenUrl.includes('platformFeeBps=15'), true)
    assert.equal(r2.referral.status, 'active')
    assert.equal(r2.referral.feeAccount, usdcAta)
    assert.equal(r2.referral.feeBpsApplied, 15)
  })
})
