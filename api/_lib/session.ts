import { hmacSign, constantTimeEqual, bytesToHex } from './crypto.js'
import type { AuthSession, UserRole } from '../../shared/types.js'

export function getSessionSecret(): string {
  return process.env.SESSION_SECRET || process.env.JWT_SECRET || 'ehab-ats-default-secure-session-secret-32ch!'
}

export function parseCookies(cookieHeader?: string): Record<string, string> {
  const list: Record<string, string> = {}
  if (!cookieHeader) return list

  cookieHeader.split(';').forEach(cookie => {
    const parts = cookie.split('=')
    if (parts.length >= 2) {
      const name = parts[0].trim()
      const val = parts.slice(1).join('=').trim()
      list[name] = decodeURIComponent(val)
    }
  })

  return list
}

export async function createSessionToken(user: { id: number; name: string; email?: string; role: UserRole }): Promise<string> {
  const secret = getSessionSecret()
  const randomBytes = new Uint8Array(16)
  crypto.getRandomValues(randomBytes)
  const tokenId = bytesToHex(randomBytes)

  const payload: AuthSession = {
    id: user.id,
    name: user.name,
    email: user.email || '',
    role: user.role,
    tokenId,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60 // 7 days
  }

  const payloadStr = JSON.stringify(payload)
  const b64Payload = Buffer.from(payloadStr, 'utf8').toString('base64url')
  const signature = await hmacSign(b64Payload, secret)

  return `${b64Payload}.${signature}`
}

export async function verifySessionToken(token: string): Promise<AuthSession | null> {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 2) return null

  const [b64Payload, signature] = parts
  const secret = getSessionSecret()

  const expectedSig = await hmacSign(b64Payload, secret)
  if (!constantTimeEqual(signature, expectedSig)) {
    return null
  }

  try {
    const payloadStr = Buffer.from(b64Payload, 'base64url').toString('utf8')
    const payload: AuthSession = JSON.parse(payloadStr)
    const now = Math.floor(Date.now() / 1000)

    if (payload.exp && payload.exp < now) {
      return null
    }

    return payload
  } catch {
    return null
  }
}

export function buildSessionCookie(token: string, isProduction = true): string {
  const maxAge = 7 * 24 * 60 * 60 // 7 days in seconds
  const secureFlag = isProduction ? '; Secure' : ''
  // SameSite=Lax works when frontend & API are on the same domain (same Vercel deployment)
  return `ats_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secureFlag}`
}

export function buildExpiredCookie(): string {
  return 'ats_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT'
}
