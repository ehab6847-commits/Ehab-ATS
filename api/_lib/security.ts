import type { IncomingMessage, ServerResponse } from 'http'
import { parseCookies, verifySessionToken } from './session.ts'
import { getDatabase } from './db.ts'
import type { AuthSession } from '../../shared/types.ts'

// ============================================================================
// Rate Limiter
// ============================================================================

interface RateLimitRecord {
  count: number
  resetAt: number
}

const rateLimitBuckets = new Map<string, RateLimitRecord>()

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now()
  const rec = rateLimitBuckets.get(key)
  if (!rec || now > rec.resetAt) {
    rateLimitBuckets.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  if (rec.count >= maxRequests) {
    return false
  }
  rec.count++
  return true
}

export function getClientIP(req: any): string {
  const headers = req.headers || {}
  return (
    headers['cf-connecting-ip'] ||
    headers['x-real-ip'] ||
    (headers['x-forwarded-for'] ? String(headers['x-forwarded-for']).split(',')[0].trim() : '') ||
    '127.0.0.1'
  )
}

// ============================================================================
// Security Headers & CORS Applicator
// ============================================================================

export function applySecurityHeaders(req: any, res: any): boolean {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net; img-src 'self' data: https: blob:; connect-src 'self' https://api.deepseek.com https://generativelanguage.googleapis.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self';"
  )

  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')
  }

  // Strict CORS Handling
  const origin = req.headers?.origin
  if (origin) {
    const allowedConfig = process.env.ALLOWED_ORIGINS || process.env.CORS_ORIGIN
    const allowed = allowedConfig
      ? allowedConfig.split(',').map(s => s.trim())
      : ['http://localhost:5173', 'http://localhost:3000', 'https://ehab-ats.vercel.app']

    if (allowed.includes(origin) || origin.endsWith('.vercel.app')) {
      res.setHeader('Access-Control-Allow-Origin', origin)
      res.setHeader('Access-Control-Allow-Credentials', 'true')
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-CSRF-Token')
    }
  }

  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return true
  }

  return false
}

// ============================================================================
// Auth & RBAC Middleware for Serverless Functions
// ============================================================================

export async function authenticateRequest(req: any, res: any, requiredRole?: 'super_admin'): Promise<AuthSession | null> {
  const cookieHeader = req.headers?.cookie || ''
  const cookies = parseCookies(cookieHeader)
  const token = cookies['ehab_session'] || (req.headers?.authorization ? String(req.headers.authorization).replace('Bearer ', '') : '')

  if (!token) {
    res.statusCode = 401
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'unauthorized', message: 'جلسة الدخول غير صالحة أو منتهية' }))
    return null
  }

  const session = await verifySessionToken(token)
  if (!session) {
    res.statusCode = 401
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'unauthorized', message: 'جلسة الدخول غير صالحة أو منتهية' }))
    return null
  }

  // Check if session token was revoked
  const db = getDatabase()
  const revoked = await db.prepare('SELECT id FROM revoked_sessions WHERE token_id=?').bind(session.tokenId).first()
  if (revoked) {
    res.statusCode = 401
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'unauthorized', message: 'تم إبطال هذه الجلسة' }))
    return null
  }

  // Role check
  if (requiredRole && session.role !== requiredRole) {
    res.statusCode = 403
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'forbidden', message: 'غير مصرح بالوصول: خاص بمدير النظام فقط' }))
    return null
  }

  return session
}

export async function parseJsonBody(req: any): Promise<any> {
  if (req.body && typeof req.body === 'object') return req.body
  return new Promise((resolve) => {
    let data = ''
    req.on('data', (chunk: any) => { data += chunk })
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {})
      } catch {
        resolve({})
      }
    })
    req.on('error', () => resolve({}))
  })
}

export async function logActivity(
  action: string,
  entity: string,
  entityId: number | null,
  details: string,
  userName = 'إيهاب شحيطير (Super Admin)',
  userRole = 'super_admin',
  userId = 1
) {
  const db = getDatabase()
  try {
    await db.prepare('INSERT INTO activity_log (action, entity, entity_id, details, user_name, user_role, user_id) VALUES (?,?,?,?,?,?,?)')
      .bind(action, entity, entityId, details, userName, userRole, userId).run()
  } catch {}
}
