import { CoinGeckoProxyClient } from "../src/proxy/coingeckoClient.js";
import { JupiterClient } from "../src/solana/jupiterClient.js";
import { createTradingServer } from "../src/server/app.js";

const coingeckoClient = new CoinGeckoProxyClient({
  proApiKey: process.env.COINGECKO_PRO_API_KEY || "",
  demoApiKey: process.env.COINGECKO_DEMO_API_KEY || "",
  cacheTtlMs: Number.parseInt(process.env.COINGECKO_CACHE_TTL_MS || "15000", 10),
});

const jupiterClient = new JupiterClient({
  baseUrl: process.env.JUPITER_API_BASE || "https://quote-api.jup.ag/v6",
  maxSlippageBps: Number.parseInt(process.env.MAX_SLIPPAGE_BPS || "300", 10),
});

const server = createTradingServer({ coingeckoClient, jupiterClient });

export default function handler(req, res) {
  server.emit("request", req, res);
}
