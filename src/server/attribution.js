/**
 * Privacy-safe attribution & telemetry helper for LongTail Terminal (Rule #16).
 *
 * Verified FirstPromoter T&C: CoinStats FirstPromoter (id: 17547) has no custom
 * affiliate agreement restriction against first-party redirects when the exact
 * verbatim destination URL is preserved without cloaking.
 *
 * Note on Jupiter fees: on-chain integrator fees require Jupiter Plugin or
 * Swap API v1/V2 (`feeAccount` / `referralAccount`); `jup.ag/swap/` URL params
 * carry attribution UTMs only and do not trigger on-chain fee collection.
 *
 * Strictly zero IP addresses, cookies, wallet pubkeys, tx signatures, or PII.
 */

export const APP_SLUG = 'longtail-microstructure-terminal'
export const CANONICAL_ORIGIN = 'https://longtail-microstructure-terminal.vercel.app'
export const COINSTATS_AFFILIATE_URL =
  'https://coinstats.app/r/partner/?utm_source=CoinStatsAffiliate&utm_medium=aff&utm_campaign=inf&utm_id=CoinStatsAffiliate&fpr=xyzyrai-35ccf9'

export const ALLOWED_COINSTATS_SRCS = Object.freeze([
  'longtail-footer',
  'longtail-wallet',
  'longtail-readme'
])

export const ALLOWED_TELEMETRY_EVENTS = Object.freeze([
  'swap_widget_open',
  'swap_quote',
  'swap_tx_built',
  'jup_fallback_click'
])

export const TELEMETRY_MAX_BODY_BYTES = 4096

export const JUP_FALLBACK_UTM_QS =
  `utm_source=${APP_SLUG}&utm_medium=referral&utm_campaign=fallback`

export const BOT_UA_RE =
  /(?:Discordbot|TelegramBot|Twitterbot|Slackbot|WhatsApp|facebookexternalhit|LinkedInBot|bot|crawler|spider|crawl|slurp|curl|wget|python-requests|node-fetch|undici|HeadlessChrome|Lighthouse|AEOAuditor|preview|fetch)/i

const TOKEN_RE = /^[a-z0-9._-]{1,64}$/i
const SYMBOL_RE = /^[a-z0-9._-]{1,16}$/i
const SAFE_PATH_RE = /^\/[a-z0-9/_-]{0,47}$/i
const BASE58_ADDR_RE = /^[1-9A-HJ-NP-Za-km-z]{32,88}$/
const HEX_ADDR_RE = /^0x[a-f0-9]{40,130}$/i

const ALLOWED_SRC_SET = new Set(ALLOWED_COINSTATS_SRCS)
const ALLOWED_EVENT_SET = new Set(ALLOWED_TELEMETRY_EVENTS)

export function isBotUserAgent (userAgent) {
  if (typeof userAgent !== 'string') return true
  const trimmed = userAgent.trim()
  if (!trimmed) return true
  return BOT_UA_RE.test(trimmed)
}

export function sanitizeToken (value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed || !TOKEN_RE.test(trimmed)) return null
  if (BASE58_ADDR_RE.test(trimmed) || HEX_ADDR_RE.test(trimmed)) return null
  return trimmed
}

export function sanitizeSymbol (value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed || !SYMBOL_RE.test(trimmed)) return null
  return trimmed
}

export function sanitizePath (value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed || !SAFE_PATH_RE.test(trimmed)) return null
  const segments = trimmed.split('/').filter(Boolean)
  if (segments.some((seg) => BASE58_ADDR_RE.test(seg) || HEX_ADDR_RE.test(seg))) {
    return null
  }
  return trimmed
}

export function tagJupiterFallbackUrl (rawUrl) {
  const str = String(rawUrl || '').trim()
  if (!str) return ''
  const sep = str.includes('?') ? '&' : '?'
  return `${str}${sep}${JUP_FALLBACK_UTM_QS}`
}

function bumpBounded (obj, key, maxKeys, field) {
  const targetKey = key || 'direct'
  if (Object.prototype.hasOwnProperty.call(obj, targetKey)) {
    obj[targetKey][field] += 1
    return
  }
  if (Object.keys(obj).length >= maxKeys) {
    if (!Object.prototype.hasOwnProperty.call(obj, '_other')) {
      obj._other = { human: 0, botFiltered: 0 }
    }
    obj._other[field] += 1
    return
  }
  obj[targetKey] = { human: 0, botFiltered: 0 }
  obj[targetKey][field] += 1
}

function initBucketMap (keys) {
  const out = {}
  for (const k of keys) {
    out[k] = { human: 0, botFiltered: 0 }
  }
  return out
}

export function createAttributionTracker ({
  logger = (line) => console.info(line),
  maxKeys = 128,
  now = () => new Date().toISOString()
} = {}) {
  const startedAt = now()
  const state = {
    affiliate: {
      human: 0,
      botFiltered: 0,
      headIgnored: 0,
      bySrc: initBucketMap(ALLOWED_COINSTATS_SRCS),
      byChannel: {}
    },
    telemetry: {
      human: 0,
      botFiltered: 0,
      byEvent: initBucketMap(ALLOWED_TELEMETRY_EVENTS),
      bySource: {}
    },
    serverEvents: {
      human: 0,
      botFiltered: 0,
      byEvent: initBucketMap(['swap_quote', 'swap_tx_built'])
    }
  }

  function emitLog (entry) {
    try {
      logger(JSON.stringify(entry))
    } catch {
      // Never let telemetry logging break request handling.
    }
  }

  function recordAffiliateClick ({ method = 'GET', src = '', ch = null, utmSource = null, utmCampaign = null, userAgent = '' }) {
    const cleanSrc = typeof src === 'string' ? src.trim() : ''
    if (!ALLOWED_SRC_SET.has(cleanSrc)) {
      return { ok: false, status: 400, error: 'invalid_src' }
    }
    const reqMethod = String(method || 'GET').toUpperCase()
    const channel = sanitizeToken(ch) || sanitizeToken(utmSource)
    const campaign = sanitizeToken(utmCampaign)
    const isBot = isBotUserAgent(userAgent)
    const counted = !isBot && reqMethod === 'GET'
    const ts = now()

    if (isBot) {
      state.affiliate.botFiltered += 1
      bumpBounded(state.affiliate.bySrc, cleanSrc, ALLOWED_COINSTATS_SRCS.length + 1, 'botFiltered')
      if (channel) bumpBounded(state.affiliate.byChannel, channel, maxKeys, 'botFiltered')
    } else if (reqMethod === 'GET') {
      state.affiliate.human += 1
      bumpBounded(state.affiliate.bySrc, cleanSrc, ALLOWED_COINSTATS_SRCS.length + 1, 'human')
      if (channel) bumpBounded(state.affiliate.byChannel, channel, maxKeys, 'human')
    } else {
      state.affiliate.headIgnored += 1
    }

    emitLog({
      event: 'affiliate_click',
      provider: 'coinstats',
      app: APP_SLUG,
      src: cleanSrc,
      channel,
      campaign,
      isBot,
      counted,
      ts
    })

    return {
      ok: true,
      status: 302,
      location: COINSTATS_AFFILIATE_URL,
      src: cleanSrc,
      channel,
      campaign,
      isBot,
      counted,
      ts
    }
  }

  function recordTelemetryEvent ({ event = '', payload = {}, userAgent = '', source = 'client' }) {
    const cleanEvent = typeof event === 'string' ? event.trim() : ''
    if (!ALLOWED_EVENT_SET.has(cleanEvent)) {
      return { ok: false, status: 400, error: 'invalid_event' }
    }

    const body = payload && typeof payload === 'object' ? payload : {}
    const slot = sanitizeToken(body.slot)
    const utmSource = sanitizeToken(body.utm_source)
    const utmMedium = sanitizeToken(body.utm_medium)
    const utmCampaign = sanitizeToken(body.utm_campaign)
    const path = sanitizePath(body.path)
    const symbol = sanitizeSymbol(body.symbol)
    const isBot = isBotUserAgent(userAgent)
    const counted = !isBot
    const field = isBot ? 'botFiltered' : 'human'
    const ts = now()

    if (source === 'server') {
      state.serverEvents[field] += 1
      bumpBounded(state.serverEvents.byEvent, cleanEvent, 8, field)
    } else {
      state.telemetry[field] += 1
      bumpBounded(state.telemetry.byEvent, cleanEvent, ALLOWED_TELEMETRY_EVENTS.length + 1, field)
      if (utmSource) bumpBounded(state.telemetry.bySource, utmSource, maxKeys, field)
    }

    emitLog({
      event: cleanEvent,
      kind: source === 'server' ? 'server_telemetry' : 'telemetry_event',
      app: APP_SLUG,
      slot,
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
      path,
      symbol,
      isBot,
      counted,
      ts
    })

    return { ok: true, status: 202, event: cleanEvent, isBot, counted, ts }
  }

  function getSummary () {
    return {
      app: APP_SLUG,
      storage: 'vercel-runtime-logs+ephemeral-instance-counters',
      startedAt,
      affiliate: {
        coinstats: {
          human: state.affiliate.human,
          botFiltered: state.affiliate.botFiltered,
          headIgnored: state.affiliate.headIgnored,
          bySrc: state.affiliate.bySrc,
          byChannel: state.affiliate.byChannel
        }
      },
      telemetry: {
        human: state.telemetry.human,
        botFiltered: state.telemetry.botFiltered,
        byEvent: state.telemetry.byEvent,
        bySource: state.telemetry.bySource
      },
      serverEvents: {
        human: state.serverEvents.human,
        botFiltered: state.serverEvents.botFiltered,
        byEvent: state.serverEvents.byEvent
      },
      privacy: {
        storesIp: false,
        storesCookies: false,
        storesWalletPubkeys: false,
        storesPii: false
      }
    }
  }

  return {
    recordAffiliateClick,
    recordTelemetryEvent,
    getSummary
  }
}
