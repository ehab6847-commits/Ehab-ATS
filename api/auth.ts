import { applySecurityHeaders, checkRateLimit, getClientIP, parseJsonBody, logActivity } from './_lib/security.ts'
import { constantTimeEqual, verifyPassword, hashPassword } from './_lib/crypto.ts'
import { createSessionToken, buildSessionCookie, buildExpiredCookie, parseCookies, verifySessionToken } from './_lib/session.ts'
import { getDatabase } from './_lib/db.ts'
import { LoginSchema } from '../shared/validation.ts'

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  res.setHeader('Content-Type', 'application/json')
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  const action = url.searchParams.get('action') || (req.method === 'POST' ? 'login' : 'me')

  const db = getDatabase()

  // 1. LOGIN
  if (req.method === 'POST' && (action === 'login' || url.pathname.endsWith('/login'))) {
    const ip = getClientIP(req)
    if (!checkRateLimit(`login_${ip}`, 5, 5 * 60 * 1000)) {
      res.statusCode = 429
      return res.end(JSON.stringify({ error: 'rate_limited', message: 'تجاوزت الحد المسموح من محاولات الدخول. يرجى الانتظار 5 دقائق.' }))
    }

    const body = await parseJsonBody(req)
    const parseResult = LoginSchema.safeParse(body)
    if (!parseResult.success) {
      res.statusCode = 401
      return res.end(JSON.stringify({ error: 'invalid_credentials', message: parseResult.error.errors[0]?.message || 'مفتاح الدخول غير صحيح' }))
    }

    const { key } = parseResult.data
    const envAdminKey = process.env.ADMIN_KEY

    let user: { id: number; role: 'super_admin' | 'specialist'; name: string } | null = null

    // Check Super Admin via Env Var or Database
    if (envAdminKey && constantTimeEqual(key, envAdminKey)) {
      user = { id: 1, role: 'super_admin', name: 'إيهاب شحيطير (Super Admin)' }
    } else {
      const adminUser = await db.prepare('SELECT * FROM users WHERE role="super_admin" AND status="active"').first()
      if (adminUser) {
        const match = await verifyPassword(key, adminUser.password_hash, adminUser.salt)
        if (match) {
          user = { id: adminUser.id, role: 'super_admin', name: adminUser.name }
        }
      }
    }

    // Check Specialists
    if (!user) {
      const specialists = await db.prepare('SELECT * FROM users WHERE role="specialist" AND status="active"').all()
      for (const sp of specialists.results || []) {
        const match = await verifyPassword(key, sp.password_hash, sp.salt)
        if (match) {
          user = { id: sp.id, role: 'specialist', name: sp.name }
          break
        }
      }
    }

    if (!user) {
      res.statusCode = 401
      return res.end(JSON.stringify({ error: 'invalid_credentials', message: 'مفتاح الدخول غير صحيح أو الحساب مجمد' }))
    }

    const token = await createSessionToken(user)
    const isProd = req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production'
    res.setHeader('Set-Cookie', buildSessionCookie(token, isProd))

    await logActivity('login', user.role, user.id, `تسجيل دخول: ${user.name}`, user.name, user.role, user.id)

    res.statusCode = 200
    return res.end(JSON.stringify({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        role: user.role
      }
    }))
  }

  // 2. LOGOUT
  if (req.method === 'POST' && (action === 'logout' || url.pathname.endsWith('/logout'))) {
    const cookies = parseCookies(req.headers?.cookie)
    const token = cookies['ehab_session'] || (req.headers?.authorization ? String(req.headers.authorization).replace('Bearer ', '') : '')
    if (token) {
      const session = await verifySessionToken(token)
      if (session) {
        try {
          await db.prepare('INSERT INTO revoked_sessions (token_id, user_id, expires_at) VALUES (?,?,?)')
            .bind(session.tokenId, session.id, new Date(session.exp).toISOString()).run()
          await logActivity('logout', session.role, session.id, `تسجيل خروج: ${session.name}`, session.name, session.role, session.id)
        } catch {}
      }
    }

    const isProd = req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production'
    res.setHeader('Set-Cookie', buildExpiredCookie(isProd))
    res.statusCode = 200
    return res.end(JSON.stringify({ success: true, message: 'تم تسجيل الخروج بنجاح' }))
  }

  // 3. ME (SESSION CHECK)
  if (req.method === 'GET') {
    const cookies = parseCookies(req.headers?.cookie)
    const token = cookies['ehab_session'] || (req.headers?.authorization ? String(req.headers.authorization).replace('Bearer ', '') : '')
    if (!token) {
      res.statusCode = 401
      return res.end(JSON.stringify({ authenticated: false }))
    }

    const session = await verifySessionToken(token)
    if (!session) {
      res.statusCode = 401
      return res.end(JSON.stringify({ authenticated: false }))
    }

    const isRevoked = await db.prepare('SELECT id FROM revoked_sessions WHERE token_id=?').bind(session.tokenId).first()
    if (isRevoked) {
      res.statusCode = 401
      return res.end(JSON.stringify({ authenticated: false }))
    }

    res.statusCode = 200
    return res.end(JSON.stringify({
      authenticated: true,
      user: {
        id: session.id,
        name: session.name,
        role: session.role
      }
    }))
  }

  res.statusCode = 405
  return res.end(JSON.stringify({ error: 'method_not_allowed' }))
}
