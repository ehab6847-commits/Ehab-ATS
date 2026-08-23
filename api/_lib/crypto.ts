// ============================================================================
// PBKDF2 & Crypto Security Layer (Node.js & Edge Runtime Compatible)
// ============================================================================
import crypto from 'node:crypto'

export function bytesToHex(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('hex')
}

export function hexToBytes(hex: string): Uint8Array {
  return new Uint8Array(Buffer.from(hex, 'hex'))
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

export async function hashPassword(password: string, existingSaltHex?: string): Promise<{ hash: string; salt: string }> {
  const salt = existingSaltHex ? hexToBytes(existingSaltHex) : crypto.randomBytes(16)
  return new Promise((resolve, reject) => {
    crypto.pbkdf2(password, Buffer.from(salt), 100000, 32, 'sha256', (err, derivedKey) => {
      if (err) return reject(err)
      resolve({
        hash: derivedKey.toString('hex'),
        salt: Buffer.from(salt).toString('hex')
      })
    })
  })
}

export async function verifyPassword(password: string, expectedHash: string, saltHex: string): Promise<boolean> {
  if (!password || !expectedHash || !saltHex) return false
  const derived = await hashPassword(password, saltHex)
  return constantTimeEqual(derived.hash, expectedHash)
}

export async function hmacSign(msg: string, secret: string): Promise<string> {
  const hmac = crypto.createHmac('sha256', secret)
  hmac.update(msg)
  return hmac.digest('base64url')
}
