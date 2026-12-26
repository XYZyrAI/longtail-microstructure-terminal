import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  COINSTATS_AFFILIATE_URL,
  JUP_FALLBACK_UTM_QS,
  createAttributionTracker,
  isBotUserAgent,
  sanitizePath,
  sanitizeSymbol,
  sanitizeToken,
  tagJupiterFallbackUrl
} from '../../src/server/attribution.js'

const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

describe('Attribution & Bot-Filter Helper', () => {
  it('filters preview bots, CLI clients, crawlers, and empty UAs while allowing normal browsers', () => {
    const botUas = [
      '',
      '   ',
      null,
      'Discordbot/2.0 (+https://discordapp.com)',
      'TelegramBot (like TwitterBot)',
      'Twitterbot/1.0',
      'Slackbot-LinkExpanding 1.0',
      'WhatsApp/2.23',
      'facebookexternalhit/1.1',
      'LinkedInBot/1.0',
      'Googlebot/2.1',
      'Mozilla/5.0 (compatible; AEOAuditor/1.0)',
      'Mozilla/5.0 HeadlessChrome/130.0',
      'Chrome-Lighthouse',
      'curl/8.4.0',
      'Wget/1.21',
      'python-requests/2.31.0',
      'node-fetch/3.3',
      'undici',
      'SomeCrawler/1.0',
      'MiniSpider/1.0',
      'Yahoo! Slurp',
      'LinkPreview/1.0',
      'CustomFetchClient/1.0'
    ]
    for (const ua of botUas) {
      assert.equal(isBotUserAgent(ua), true, `Expected bot UA match for: ${String(ua)}`)
    }
    assert.equal(isBotUserAgent(BROWSER_UA), false)
  })

  it('sanitizes attribution tokens and rejects Solana/EVM addresses', () => {
    assert.equal(sanitizeToken('x_thread-01.a'), 'x_thread-01.a')
    assert.equal(sanitizeToken('bad space!'), null)
    assert.equal(sanitizeToken('So11111111111111111111111111111111111111112'), null)
    assert.equal(sanitizeToken('0x7dA66ca0D44B08f11C03dA324915A3a4316c949b'), null)
    assert.equal(sanitizeSymbol('SOL-USDC'), 'SOL-USDC')
    assert.equal(sanitizeSymbol('x'.repeat(17)), null)
    assert.equal(sanitizePath('/'), '/')
    assert.equal(sanitizePath('/swap/SOL'), '/swap/SOL')
    assert.equal(sanitizePath('/So11111111111111111111111111111111111111112'), null)
  })

  it('tags jup.ag fallback URLs without clobbering existing paths or queries', () => {
    assert.equal(
      tagJupiterFallbackUrl('https://jup.ag/portfolio'),
      `https://jup.ag/portfolio?${JUP_FALLBACK_UTM_QS}`
    )
    assert.equal(
      tagJupiterFallbackUrl('https://jup.ag/swap/SOL-USDC?foo=1'),
      `https://jup.ag/swap/SOL-USDC?foo=1&${JUP_FALLBACK_UTM_QS}`
    )
  })

  it('tracks bounded affiliate & telemetry counters separately for humans vs bots', () => {
    const logs = []
    const tracker = createAttributionTracker({
      logger: (line) => logs.push(JSON.parse(line)),
      maxKeys: 2,
      now: () => '2026-12-26T12:00:00.000Z'
    })

    const bad = tracker.recordAffiliateClick({ method: 'GET', src: 'evil', userAgent: BROWSER_UA })
    assert.equal(bad.ok, false)
    assert.equal(bad.status, 400)

    const h1 = tracker.recordAffiliateClick({ method: 'GET', src: 'longtail-footer', ch: 'x', userAgent: BROWSER_UA })
    assert.equal(h1.location, COINSTATS_AFFILIATE_URL)
    assert.equal(h1.counted, true)

    const head1 = tracker.recordAffiliateClick({ method: 'HEAD', src: 'longtail-footer', userAgent: BROWSER_UA })
    assert.equal(head1.location, COINSTATS_AFFILIATE_URL)
    assert.equal(head1.counted, false)

    const b1 = tracker.recordAffiliateClick({ method: 'GET', src: 'longtail-wallet', ch: 'reddit', userAgent: 'Discordbot/2.0' })
    assert.equal(b1.location, COINSTATS_AFFILIATE_URL)
    assert.equal(b1.isBot, true)
    assert.equal(b1.counted, false)

    // Overflow bounded channel map
    tracker.recordAffiliateClick({ method: 'GET', src: 'longtail-footer', ch: 'ch3', userAgent: BROWSER_UA })
    tracker.recordAffiliateClick({ method: 'GET', src: 'longtail-footer', ch: 'ch4', userAgent: BROWSER_UA })

    const sum = tracker.getSummary()
    assert.equal(sum.storage, 'vercel-runtime-logs+ephemeral-instance-counters')
    assert.equal(sum.affiliate.coinstats.human, 3)
    assert.equal(sum.affiliate.coinstats.botFiltered, 1)
    assert.equal(sum.affiliate.coinstats.headIgnored, 1)
    assert.equal(sum.affiliate.coinstats.byChannel._other.human, 2)
    assert.equal(sum.privacy.storesIp, false)
    assert.equal(sum.privacy.storesWalletPubkeys, false)
    assert.equal(logs[0].event, 'affiliate_click')
    assert.equal(logs[0].provider, 'coinstats')
    assert.equal(logs[0].ip, undefined)
  })
})
