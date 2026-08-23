import { hmacSign, constantTimeEqual, bytesToHex } from './crypto.ts'
import type { AuthSession, UserRole } from '../../shared/types.ts'

export function getSessionSecret(): string {
  return process.env.SESSION_SECRET || process.env.JWT_SECRET || 'ehab-ats-default-secure-session-secret-32ch!'
}

export function parseCookies(cookieHeader: string | null | undefined): Record<string, string> {
  const list: Record<string, string> = {}
  if (!cookieHeader) return list
  cookieHeader.split(';').forEach(cookie => {
    let [name, ...rest] = cookie.split('=')
    name = name?.trim()
    if (!name) return
    const val = rest.join('=').trim()
    list[name] = decodeURIComponent(val)
  })
  return list
}

export async function createSessionToken(user: { id: number; role: UserRole; name: string }): Promise<string> {
  const tokenId = 't_' + bytesToHex(crypto.getRandomValues(new Uint8Array(12)))
  const exp = Date.now() + 7 * 24 * 3600 * 1000 // 7 days
  const payloadObj: AuthSession = { id: user.id, role: user.role, name: user.name, tokenId, exp }
  const jsonStr = JSON.stringify(payloadObj)
  const bytes = new TextEncoder().encode(jsonStr)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  const payloadB64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const sig = await hmacSign(payloadB64, getSessionSecret())
  return `${payloadB64}.${sig}`
}

export async function verifySessionToken(tokenStr: string): Promise<AuthSession | null> {
  try {
    if (!tokenStr) return null
    const parts = tokenStr.split('.')
    if (parts.length !== 2) return null
    const [payloadB64, sig] = parts
    const expectedSig = await hmacSign(payloadB64, getSessionSecret())
    if (!constantTimeEqual(sig, expectedSig)) return null

    const binary = atob(payloadB64.replace(/-/g, '+').replace(/_/g, '/'))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    const jsonStr = new TextDecoder().decode(bytes)
    const session = JSON.parse(jsonStr) as AuthSession

    if (!session || !session.exp || Number(session.exp) < Date.now()) return null
    return session
  } catch {
    return null
  }
}

export function buildSessionCookie(token: string, isProduction = false): string {
  const flags = [
    `ehab_session=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=604800'
  ]
  if (isProduction || process.env.NODE_ENV === 'production') {
    flags.push('Secure')
  }
  return flags.join('; ')
}

export function buildExpiredCookie(isProduction = false): string {
  const flags = [
    'ehab_session=',
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT'
  ]
  if (isProduction || process.env.NODE_ENV === 'production') {
    flags.push('Secure')
  }
  return flags.join('; ')
}
