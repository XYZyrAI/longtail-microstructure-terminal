import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { BONK_MINT, JUP_MINT, SOL_MINT, USDC_MINT, isValidSolanaAddress } from '../../src/solana/address.js'
import { JupiterClient } from '../../src/solana/jupiterClient.js'

describe('Solana Base58 Validation & Jupiter v6 Client', () => {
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
        if (String(url).includes('/v6/quote')) {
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
})
