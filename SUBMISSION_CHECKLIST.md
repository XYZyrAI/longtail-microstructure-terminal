# Superteam Earn Submission Checklist — Trading & Financial Markets Track

- [x] **Track Target:** CoinGecko Long Tail Hackathon — Trading & Financial Markets with CoinGecko Data (`https://superteam.fun/earn/listing/long-tail-trading-and-financial-markets-with-coingecko-data/`, closes Dec 15, 2026)
- [x] **Solana Integration:** Jupiter v6 `/quote` & `/swap` non-custodial transaction builder, 32-byte Base58 address validation, Phantom/Solflare wallet connect
- [x] **Meaningful CoinGecko Usage:** Onchain Solana trending pools, token pools, OHLCV candles (`/onchain/networks/solana/...`), and `/simple/price` spot basis via server-side proxy
- [x] **CoinGecko & GeckoTerminal Attribution:** Rendered on all 3 UI data panels (`data-attribution="coingecko-geckoterminal"`) and returned in JSON API payloads with links to `https://www.coingecko.com/en/api` and `https://www.geckoterminal.com`
- [x] **Secrets Hygiene:** `.env.example` contains empty placeholders only; no real API keys committed; keys never returned to browser
- [x] **Automated Tests:** Run `node --test tests/unit/*.test.js tests/integration/*.test.js`
- [ ] **User Actions Before Dec 15, 2026:**
  1. Push `work\superteam-longtail-trading\` to a public GitHub repository.
  2. Deploy the Node.js server (Render/Fly.io/Railway) with `COINGECKO_DEMO_API_KEY` or `COINGECKO_PRO_API_KEY`.
  3. Record a <=3-minute demo following `DEMO_SCRIPT.md` and submit on Superteam Earn.
