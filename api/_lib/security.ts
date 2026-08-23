import type { IncomingMessage, ServerResponse } from 'http'
import { parseCookies, verifySessionToken } from './session.js'
import { getDatabase } from './db.js'
import type { AuthSession } from '../../shared/types.js'

// ============================================================================
// Rate Limiter
// ============================================================================

interface RateLimitRecord {
  count: number
  resetAt: number
}

const rateLimitStore = new Map<string, RateLimitRecord>()

export function checkRateLimit(ip: string, limit = 5, windowMs = 300000): { allowed: boolean; remaining: number; resetIn: number } {
  const now = Date.now()
  const record = rateLimitStore.get(ip)

  if (!record || now > record.resetAt) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + windowMs })
    return { allowed: true, remaining: limit - 1, resetIn: Math.ceil(windowMs / 1000) }
  }

  if (record.count >= limit) {
    return { allowed: false, remaining: 0, resetIn: Math.ceil((record.resetAt - now) / 1000) }
  }

  record.count++
  return { allowed: true, remaining: limit - record.count, resetIn: Math.ceil((record.resetAt - now) / 1000) }
}

export function getClientIP(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim()
  }
  if (Array.isArray(forwarded)) {
    return forwarded[0].trim()
  }
  return req.socket?.remoteAddress || '127.0.0.1'
}

// ============================================================================
// Security Headers & CORS
// ============================================================================

export function getCorsOrigin(originHeader?: string): string {
  const explicitAllowed = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean)

  // Always allow these base origins
  const alwaysAllowed = [
    'https://ehab-ats.vercel.app',
    'https://ehab-ats-frontend.vercel.app',
  ]

  if (originHeader) {
    // Allow any Vercel preview/deployment URL for this project
    const isVercelPreview = /^https:\/\/ehab-ats[a-zA-Z0-9\-]*\.vercel\.app$/.test(originHeader)
    // Allow localhost for local dev
    const isLocalhost = /^http:\/\/localhost(:\d+)?$/.test(originHeader) || /^http:\/\/127\.0\.0\.1(:\d+)?$/.test(originHeader)

    if (
      explicitAllowed.includes(originHeader) ||
      alwaysAllowed.includes(originHeader) ||
      isVercelPreview ||
      isLocalhost
    ) {
      return originHeader
    }
  }

  // Fallback to first allowed or default
  return explicitAllowed[0] || alwaysAllowed[0]
}

export function applySecurityHeaders(req: IncomingMessage, res: ServerResponse): boolean {
  const origin = getCorsOrigin(req.headers.origin as string)

  res.setHeader('Access-Control-Allow-Origin', origin)
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With')
  res.setHeader('Access-Control-Allow-Credentials', 'true')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')

  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return true
  }

  return false
}

// ============================================================================
// Authentication & RBAC Middleware
// ============================================================================

export async function authenticateRequest(
  req: IncomingMessage,
  res: ServerResponse,
  requiredRole?: 'super_admin' | 'specialist'
): Promise<AuthSession | null> {
  const cookies = parseCookies(req.headers.cookie)
  const token = cookies['ats_session']

  if (!token) {
    res.statusCode = 401
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'unauthorized', message: 'يرجى تسجيل الدخول أولاً للوصول إلى هذا المورد' }))
    return null
  }

  const session = await verifySessionToken(token)
  if (!session) {
    res.statusCode = 401
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'invalid_session', message: 'انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول' }))
    return null
  }

  if (requiredRole && session.role !== requiredRole && session.role !== 'super_admin') {
    res.statusCode = 403
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'forbidden', message: 'ليس لديك الصلاحية الكافية للقيام بهذا الإجراء' }))
    return null
  }

  return session
}

// ============================================================================
// Helper: JSON Body Parser
// ============================================================================

export async function parseJsonBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve) => {
    let body = ''
    req.on('data', chunk => {
      body += chunk
      if (body.length > 5 * 1024 * 1024) { // 5MB limit
        req.destroy()
        resolve({})
      }
    })
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {})
      } catch {
        resolve({})
      }
    })
    req.on('error', () => resolve({}))
  })
}

// ============================================================================
// Activity Logger
// ============================================================================

export async function logActivity(
  action: string,
  entity: string,
  entityId: number | null,
  details: string,
  userName = 'System',
  userRole = 'system',
  userId = 0
) {
  try {
    const db = getDatabase()
    await db.prepare('INSERT INTO activity_log (action, entity, entity_id, details, user_name, user_role, user_id) VALUES (?,?,?,?,?,?,?)')
      .bind(action, entity, entityId, details, userName, userRole, userId).run()
  } catch (e) {
    console.error('Failed to log activity:', e)
  }
}
