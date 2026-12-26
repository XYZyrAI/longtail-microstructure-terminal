import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { JUP_MINT, SOL_MINT, USDC_MINT } from '../../src/solana/address.js'
import { CoinGeckoProxyClient } from '../../src/proxy/coingeckoClient.js'
import { JupiterClient } from '../../src/solana/jupiterClient.js'
import { createTradingServer } from '../../src/server/app.js'
import {
  COINSTATS_AFFILIATE_URL,
  JUP_FALLBACK_UTM_QS,
  createAttributionTracker
} from '../../src/server/attribution.js'
import { AI_BOTS, FAQ_ITEMS } from '../../src/server/aeo.js'

const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'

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
      resolve({
        status: res.statusCode,
        headers: res._headers,
        text: async () => text,
        json: async () => JSON.parse(text)
      })
    }
    server.once('error', onErr)
    server.emit('request', req, res)
    if (body !== null) req.write(typeof body === 'string' ? body : JSON.stringify(body))
    req.end()
  })
}

function stripHtml (html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

describe('AEO Endpoints, Rule #16 Attribution & Inline Script Validation', () => {
  const logs = []
  const secretKey = 'CG-PRO-TOP-SECRET-KEY'
  const coingeckoClient = new CoinGeckoProxyClient({ proApiKey: secretKey })
  const jupiterClient = new JupiterClient({
    fetchImpl: async (url) => {
      if (String(url).includes('/swap/v1/quote')) {
        return { ok: true, status: 200, json: async () => ({ inputMint: SOL_MINT, outputMint: USDC_MINT, outAmount: '18500000' }) }
      }
      return { ok: true, status: 200, json: async () => ({ swapTransaction: 'AQABTESTTX', lastValidBlockHeight: 320000000 }) }
    }
  })
  const attributionTracker = createAttributionTracker({ logger: (line) => logs.push(JSON.parse(line)) })
  const server = createTradingServer({ coingeckoClient, jupiterClient, attributionTracker })

  it('serves /robots.txt, /llms.txt, /llms-full.txt, and /sitemap.xml with exact Content-Types and rules', async () => {
    const robots = await dispatch(server, 'GET', '/robots.txt')
    assert.equal(robots.status, 200)
    assert.match(robots.headers['content-type'], /text\/plain/i)
    const robotsText = await robots.text()
    for (const bot of AI_BOTS) {
      assert.ok(robotsText.includes(`User-agent: ${bot}`), `Missing bot: ${bot}`)
    }
    assert.ok(robotsText.includes('Disallow: /go/'))
    assert.ok(robotsText.includes('Disallow: /api/telemetry/'))
    assert.ok(robotsText.includes('Sitemap: https://longtail-microstructure-terminal.vercel.app/sitemap.xml'))
    assert.ok(robotsText.includes('# llms.txt: https://longtail-microstructure-terminal.vercel.app/llms.txt'))
    assert.ok(robotsText.includes('# llms-full.txt: https://longtail-microstructure-terminal.vercel.app/llms-full.txt'))

    const llms = await dispatch(server, 'GET', '/llms.txt')
    assert.equal(llms.status, 200)
    assert.match(llms.headers['content-type'], /text\/markdown/i)
    const llmsText = await llms.text()
    assert.ok(llmsText.length >= 400)
    assert.ok(llmsText.includes('0.15%'))
    assert.ok(llmsText.includes('0.50%'))
    assert.ok(llmsText.includes('0.40%'))
    assert.equal(/jupiter v6/i.test(llmsText), false)
    assert.equal(/@proton\.me/i.test(llmsText), false)

    const llmsFull = await dispatch(server, 'GET', '/llms-full.txt')
    assert.equal(llmsFull.status, 200)
    assert.match(llmsFull.headers['content-type'], /text\/markdown/i)
    const llmsFullText = await llmsFull.text()
    assert.ok(llmsFullText.length >= 900)
    assert.ok(llmsFullText.includes('/api/referral-config'))
    assert.ok(llmsFullText.includes('jup.ag/swap/'))
    assert.equal(/jupiter v6/i.test(llmsFullText), false)
    assert.equal(/@proton\.me/i.test(llmsFullText), false)
    assert.equal(/\+1\d{10}|\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/.test(llmsFullText), false)

    const sitemap = await dispatch(server, 'GET', '/sitemap.xml')
    assert.equal(sitemap.status, 200)
    assert.match(sitemap.headers['content-type'], /application\/xml/i)
    const sitemapText = await sitemap.text()
    assert.ok(sitemapText.includes('<loc>https://longtail-microstructure-terminal.vercel.app/</loc>'))
    assert.equal(sitemapText.includes('/go/'), false)
    assert.equal(sitemapText.includes('noindex'), false)
  })

  it('handles /go/coinstats redirects strictly without cloaking and filters bots', async () => {
    for (const src of ['longtail-footer', 'longtail-wallet', 'longtail-readme']) {
      const r = await dispatch(server, 'GET', `/go/coinstats?src=${src}&ch=twitter`, { 'user-agent': BROWSER_UA })
      assert.equal(r.status, 302)
      assert.equal(r.headers.location, COINSTATS_AFFILIATE_URL)
      assert.equal(r.headers['cache-control'], 'no-store, private')
      assert.equal(r.headers['x-robots-tag'], 'noindex, nofollow')
      assert.equal(r.headers['referrer-policy'], 'no-referrer-when-downgrade')
    }

    const head = await dispatch(server, 'HEAD', '/go/coinstats?src=longtail-footer', { 'user-agent': BROWSER_UA })
    assert.equal(head.status, 302)
    assert.equal(head.headers.location, COINSTATS_AFFILIATE_URL)
    assert.equal(await head.text(), '')

    const bot = await dispatch(server, 'GET', '/go/coinstats?src=longtail-footer', { 'user-agent': 'Discordbot/2.0' })
    assert.equal(bot.status, 302)
    assert.equal(bot.headers.location, COINSTATS_AFFILIATE_URL)

    const bad = await dispatch(server, 'GET', '/go/coinstats?src=evil', { 'user-agent': BROWSER_UA })
    assert.equal(bad.status, 400)
    const badJson = await bad.json()
    assert.equal(badJson.error, 'invalid_src')

    const summary = await (await dispatch(server, 'GET', '/api/telemetry/summary')).json()
    assert.equal(summary.affiliate.coinstats.human, 3)
    assert.equal(summary.affiliate.coinstats.botFiltered, 1)
    assert.equal(summary.affiliate.coinstats.headIgnored, 1)
  })

  it('validates /api/telemetry/event allowlist, body cap, bot filter, and server-side swap telemetry', async () => {
    const okHuman = await dispatch(
      server,
      'POST',
      '/api/telemetry/event',
      { 'content-type': 'application/json', 'user-agent': BROWSER_UA },
      { event: 'swap_widget_open', slot: 'swap-card', utm_source: 'x', path: '/', symbol: 'SOL-USDC' }
    )
    assert.equal(okHuman.status, 202)
    assert.equal(okHuman.headers['x-robots-tag'], 'noindex, nofollow')
    assert.deepEqual(await okHuman.json(), { ok: true, event: 'swap_widget_open', isBot: false, counted: true })

    const okBot = await dispatch(
      server,
      'POST',
      '/api/telemetry/event',
      { 'content-type': 'application/json', 'user-agent': 'Discordbot/2.0' },
      { event: 'jup_fallback_click', slot: 'footer-portfolio' }
    )
    assert.equal(okBot.status, 202)
    assert.deepEqual(await okBot.json(), { ok: true, event: 'jup_fallback_click', isBot: true, counted: false })

    const badEvent = await dispatch(
      server,
      'POST',
      '/api/telemetry/event',
      { 'content-type': 'application/json', 'user-agent': BROWSER_UA },
      { event: 'wallet_drain' }
    )
    assert.equal(badEvent.status, 400)
    assert.equal((await badEvent.json()).error, 'invalid_event')

    const badJson = await dispatch(
      server,
      'POST',
      '/api/telemetry/event',
      { 'content-type': 'application/json', 'user-agent': BROWSER_UA },
      '{broken'
    )
    assert.equal(badJson.status, 400)

    const tooLarge = await dispatch(
      server,
      'POST',
      '/api/telemetry/event',
      { 'content-type': 'application/json', 'user-agent': BROWSER_UA },
      JSON.stringify({ event: 'swap_widget_open', pad: 'a'.repeat(4200) })
    )
    assert.equal(tooLarge.status, 413)
    assert.equal((await tooLarge.json()).error, 'payload_too_large')

    // Ensure server-side swap_quote & swap_tx_built log cleanly without altering responses
    const quoteRes = await dispatch(
      server,
      'POST',
      '/api/swap/quote',
      { 'content-type': 'application/json', 'user-agent': BROWSER_UA, 'x-attribution-source': 'x-launch' },
      { inputMint: SOL_MINT, outputMint: USDC_MINT, amount: '100000000', slippageBps: 50 }
    )
    assert.equal(quoteRes.status, 200)
    assert.equal((await quoteRes.json()).quote.outAmount, '18500000')

    const buildRes = await dispatch(
      server,
      'POST',
      '/api/swap/build',
      { 'content-type': 'application/json', 'user-agent': 'curl/8.4.0' },
      { inputMint: SOL_MINT, outputMint: USDC_MINT, amount: '100000000', slippageBps: 50, userPublicKey: JUP_MINT }
    )
    assert.equal(buildRes.status, 200)
    assert.equal((await buildRes.json()).swapTransaction, 'AQABTESTTX')

    const sumRes = await dispatch(server, 'GET', '/api/telemetry/summary')
    assert.equal(sumRes.status, 200)
    assert.equal(sumRes.headers['x-robots-tag'], 'noindex, nofollow')
    const sum = await sumRes.json()
    assert.equal(sum.telemetry.human, 1)
    assert.equal(sum.telemetry.botFiltered, 1)
    assert.equal(sum.serverEvents.human, 1)
    assert.equal(sum.serverEvents.botFiltered, 1)
    assert.equal(logs.some((l) => JSON.stringify(l).includes(JUP_MINT)), false)
  })

  it('ships valid JSON-LD, syntax-clean inline JS, 420+ SSR words, dark theme default, and FTC disclosures', async () => {
    const html = await (await dispatch(server, 'GET', '/')).text()

    const descMatch = html.match(/<meta[^>]*name="description"[^>]*content="([^"]+)"/i)
    assert.ok(descMatch, 'Missing meta description')
    assert.ok(descMatch[1].length >= 120 && descMatch[1].length <= 160, `Meta description length ${descMatch[1].length} out of 120-160 range`)
    assert.ok(html.includes('<link rel="canonical" href="https://longtail-microstructure-terminal.vercel.app/" />'))
    assert.ok(html.includes('property="og:title"'))

    // Validate every JSON-LD block
    const ldBlocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    assert.equal(ldBlocks.length, 1)
    const graph = JSON.parse(ldBlocks[0][1])
    const types = new Set(graph['@graph'].map((n) => n['@type']))
    for (const t of ['Organization', 'WebSite', 'SoftwareApplication', 'FAQPage']) {
      assert.ok(types.has(t), `Missing JSON-LD @type: ${t}`)
    }
    const org = graph['@graph'].find((n) => n['@type'] === 'Organization')
    assert.ok(org.sameAs.length >= 5)
    assert.ok(org.sameAs.includes('https://x.com/XYZyrA0'))
    assert.ok(org.sameAs.includes('https://specforge.dev'))
    const faq = graph['@graph'].find((n) => n['@type'] === 'FAQPage')
    assert.equal(faq.mainEntity.length, FAQ_ITEMS.length)
    for (const item of FAQ_ITEMS) {
      assert.ok(html.includes(item.question), `Visible HTML missing FAQ question: ${item.question}`)
    }

    // Rule #15: syntax-check every inline <script>
    const jsRe = /<script(?![^>]*type="application\/ld\+json")(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi
    const inlineScripts = [...html.matchAll(jsRe)]
    assert.ok(inlineScripts.length >= 1)
    for (const m of inlineScripts) {
      assert.doesNotThrow(() => new Function(m[1]), 'Inline script syntax error')
    }

    // Heading, TL;DR, table, and word count
    assert.equal((html.match(/<h1\b/gi) || []).length, 1)
    assert.ok(html.includes('id="aeo-tldr"'))
    assert.ok(/<table\b/i.test(html))
    const words = stripHtml(html).split(/\s+/).filter(Boolean).length
    assert.ok(words >= 420, `Expected >= 420 visible SSR words, got ${words}`)

    // Theme rules (Rule #11)
    assert.ok(html.includes('data-theme="dark"'))
    assert.equal(/prefers-color-scheme/i.test(html), false)
    assert.ok(html.includes('themeToggleBtn'))
    assert.ok(html.includes('try { saved = localStorage.getItem'))

    // Attribution, CoinStats FTC & privacy rules
    assert.ok(html.includes('href="/go/coinstats?src=longtail-wallet" target="_blank" rel="noopener noreferrer sponsored"'))
    assert.ok(html.includes('href="/go/coinstats?src=longtail-footer" target="_blank" rel="noopener noreferrer sponsored"'))
    assert.equal(html.includes('coinstats.app/r/partner/'), false)
    assert.ok(html.includes('affiliate link'))
    assert.ok(html.includes('never share seed phrases'))
    assert.ok(html.includes(`https://jup.ag/portfolio?${JUP_FALLBACK_UTM_QS}`))
    assert.ok(html.includes(`const JUP_FALLBACK_QS = '${JUP_FALLBACK_UTM_QS}'`))
    assert.ok(html.includes('https://plugin.jup.ag/plugin-v1.js'))
    assert.equal(html.includes(secretKey), false)
    assert.equal(/@proton\.me/i.test(html), false)
    assert.equal(/\+1\d{10}|\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/.test(html), false)
    assert.equal(/jupiter v6/i.test(html), false)
  })
})
