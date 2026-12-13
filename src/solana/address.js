export const SOL_MINT = 'So11111111111111111111111111111111111111112'
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
export const JUP_MINT = 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'
export const BONK_MINT = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'

const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const BASE58_MAP = new Map([...BASE58_ALPHABET].map((ch, idx) => [ch, idx]))

/**
 * Decodes a Base58 string to a Buffer; returns null on invalid characters.
 */
export function decodeBase58 (input) {
  if (typeof input !== 'string' || input.length === 0) return null
  let num = 0n
  for (const ch of input) {
    const val = BASE58_MAP.get(ch)
    if (val === undefined) return null
    num = num * 58n + BigInt(val)
  }
  const bytes = []
  while (num > 0n) {
    bytes.push(Number(num % 256n))
    num /= 256n
  }
  bytes.reverse()
  let leadingZeros = 0
  for (const ch of input) {
    if (ch === '1') leadingZeros++
    else break
  }
  return Buffer.concat([Buffer.alloc(leadingZeros, 0), Buffer.from(bytes)])
}

/**
 * Validates that a string is a canonical 32-byte Solana Base58 public key or mint address.
 */
export function isValidSolanaAddress (address) {
  if (typeof address !== 'string') return false
  const trimmed = address.trim()
  if (trimmed.length < 32 || trimmed.length > 44) return false
  const decoded = decodeBase58(trimmed)
  return decoded !== null && decoded.length === 32
}
