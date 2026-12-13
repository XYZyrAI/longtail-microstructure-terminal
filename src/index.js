import { CoinGeckoProxyClient } from './proxy/coingeckoClient.js'
import { JupiterClient } from './solana/jupiterClient.js'
import { createTradingServer } from './server/app.js'

const port = Number.parseInt(process.env.PORT || '3040', 10)
const host = process.env.HOST || '127.0.0.1'

const coingeckoClient = new CoinGeckoProxyClient({
  proApiKey: process.env.COINGECKO_PRO_API_KEY || '',
  demoApiKey: process.env.COINGECKO_DEMO_API_KEY || '',
  cacheTtlMs: Number.parseInt(process.env.COINGECKO_CACHE_TTL_MS || '15000', 10)
})

const jupiterClient = new JupiterClient({
  baseUrl: process.env.JUPITER_API_BASE || 'https://quote-api.jup.ag/v6',
  maxSlippageBps: Number.parseInt(process.env.MAX_SLIPPAGE_BPS || '300', 10)
})

const server = createTradingServer({ coingeckoClient, jupiterClient })
server.listen(port, host, () => {
  console.log(`LongTail Microstructure Terminal listening on http://${host}:${port} (CoinGecko tier: ${coingeckoClient.getTier()})`)
})
