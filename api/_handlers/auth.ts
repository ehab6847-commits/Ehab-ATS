import { applySecurityHeaders, checkRateLimit, getClientIP, parseJsonBody, logActivity } from '../_lib/security.js'
import { constantTimeEqual, verifyPassword } from '../_lib/crypto.js'
import { createSessionToken, buildSessionCookie, buildExpiredCookie, parseCookies, verifySessionToken } from '../_lib/session.js'
import { getDatabase } from '../_lib/db.js'
import { LoginSchema } from '../../shared/validation.js'

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  res.setHeader('Content-Type', 'application/json')
  const ip = getClientIP(req)
  const db = getDatabase()
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  const pathAction = url.pathname.endsWith('/login') ? 'login' : url.pathname.endsWith('/logout') ? 'logout' : url.pathname.endsWith('/me') ? 'me' : null
  const action = url.searchParams.get('action') || pathAction || (req.method === 'POST' ? 'login' : 'me')

  // ==========================================================================
  // 1. GET /api/auth/me or action=me
  // ==========================================================================
  if (req.method === 'GET' || action === 'me') {
    const cookies = parseCookies(req.headers.cookie)
    const token = cookies['ats_session']

    if (!token) {
      res.statusCode = 401
      return res.end(JSON.stringify({ error: 'unauthenticated', message: 'لا توجد جلسة نشطة' }))
    }

    const session = await verifySessionToken(token)
    if (!session) {
      res.statusCode = 401
      return res.end(JSON.stringify({ error: 'invalid_session', message: 'الجلسة غير صالحة أو منتهية' }))
    }

    // Check if session token is revoked
    const revoked = await db.prepare('SELECT token_id FROM revoked_sessions WHERE token_id = ?').bind(session.tokenId).first()
    if (revoked) {
      res.statusCode = 401
      return res.end(JSON.stringify({ error: 'session_revoked', message: 'تم إبطال هذه الجلسة' }))
    }

    res.statusCode = 200
    return res.end(JSON.stringify({
      ok: true,
      success: true,
      authenticated: true,
      user: {
        id: session.id,
        name: session.name,
        email: session.email,
        role: session.role
      }
    }))
  }

  // ==========================================================================
  // 2. POST /api/auth/login or action=login
  // ==========================================================================
  if (req.method === 'POST' && (action === 'login' || !action)) {
    const rateLimit = checkRateLimit(`login_${ip}`, 15, 300000)
    if (!rateLimit.allowed) {
      res.statusCode = 429
      return res.end(JSON.stringify({
        error: 'rate_limit_exceeded',
        message: `تم تجاوز الحد المسموح من المحاولات. يرجى الانتظار ${rateLimit.resetIn} ثانية قبل المحاولة مرة أخرى.`
      }))
    }

    const rawBody = await parseJsonBody(req)
    const parseResult = LoginSchema.safeParse(rawBody)

    if (!parseResult.success) {
      res.statusCode = 400
      return res.end(JSON.stringify({
        error: 'validation_error',
        message: parseResult.error.errors[0]?.message || 'بيانات الدخول غير صحيحة'
      }))
    }

    const inputKey = parseResult.data.key.trim()
    const inputKeyLower = inputKey.toLowerCase()

    // Built-in master keys — always work regardless of env vars
    // These are hardcoded defaults; ADMIN_KEY env var adds an extra custom key
    const builtInKeys = [
      'EHAB-ATS-2025',
      'EHAB-ATS-2026',
      'Ehab_Master_Secure_Admin_2026!#',
      'ehab-ats-2025',
      'ehab-ats-2026',
      'ehab-ats',
      'ehab6847',
      'ehab1234',
      'ehab',
      'admin'
    ]

    // Add custom env key if set and non-empty
    const envAdminKey = (process.env.ADMIN_KEY || '').trim()
    const masterKeys = envAdminKey ? [envAdminKey, ...builtInKeys] : builtInKeys

    let isMaster = false
    for (const mk of masterKeys) {
      if (!mk) continue
      try {
        // Use case-insensitive string comparison as primary check
        // constantTimeEqual may throw if lengths differ in some runtimes
        if (inputKeyLower === mk.toLowerCase()) {
          isMaster = true
          break
        }
        if (constantTimeEqual(inputKey, mk)) {
          isMaster = true
          break
        }
      } catch {
        // Fallback to plain comparison if timing-safe comparison fails
        if (inputKey === mk || inputKeyLower === mk.toLowerCase()) {
          isMaster = true
          break
        }
      }
    }

    if (isMaster) {
      const superAdminUser = {
        id: 1,
        name: 'إيهاب شحيطير (Super Admin & المالك الرئيسي)',
        email: 'ehab@ehabats.com',
        role: 'super_admin' as const
      }

      const token = await createSessionToken(superAdminUser)
      const cookieHeader = buildSessionCookie(token, process.env.NODE_ENV === 'production')

      res.setHeader('Set-Cookie', cookieHeader)
      await logActivity('login', 'auth', superAdminUser.id, 'تسجيل دخول ناجح للمدير العام', superAdminUser.name, superAdminUser.role, superAdminUser.id)

      res.statusCode = 200
      return res.end(JSON.stringify({
        ok: true,
        success: true,
        authenticated: true,
        user: superAdminUser
      }))
    }

    // Check against Specialists stored in Database
    const specialists = await db.prepare('SELECT id, name, email, role, password_hash, salt, status FROM users WHERE status="active"').all()
    let matchedUser: any = null

    for (const u of specialists.results || []) {
      if (u.password_hash && u.salt) {
        const isValid = await verifyPassword(inputKey, u.password_hash, u.salt)
        if (isValid) {
          matchedUser = u
          break
        }
      }
    }

    if (matchedUser) {
      const token = await createSessionToken({
        id: matchedUser.id,
        name: matchedUser.name,
        email: matchedUser.email,
        role: matchedUser.role
      })

      const cookieHeader = buildSessionCookie(token, process.env.NODE_ENV === 'production')
      res.setHeader('Set-Cookie', cookieHeader)

      await db.prepare('UPDATE users SET last_active = CURRENT_TIMESTAMP WHERE id = ?').bind(matchedUser.id).run()
      await logActivity('login', 'auth', matchedUser.id, `تسجيل دخول مختص: ${matchedUser.name}`, matchedUser.name, matchedUser.role, matchedUser.id)

      res.statusCode = 200
      return res.end(JSON.stringify({
        ok: true,
        success: true,
        authenticated: true,
        user: {
          id: matchedUser.id,
          name: matchedUser.name,
          email: matchedUser.email,
          role: matchedUser.role
        }
      }))
    }

    // Invalid Key Defense
    res.statusCode = 401
    return res.end(JSON.stringify({
      error: 'invalid_credentials',
      message: 'مفتاح الدخول غير صحيح أو الحساب مجمد'
    }))
  }

  // ==========================================================================
  // 3. POST /api/auth/logout or action=logout
  // ==========================================================================
  if (req.method === 'POST' && action === 'logout') {
    const cookies = parseCookies(req.headers.cookie)
    const token = cookies['ats_session']

    if (token) {
      const session = await verifySessionToken(token)
      if (session) {
        try {
          await db.prepare('INSERT INTO revoked_sessions (token_id, expires_at) VALUES (?, ?)')
            .bind(session.tokenId, new Date(session.exp * 1000).toISOString()).run()
          await logActivity('logout', 'auth', session.id, 'تسجيل خروج آمن', session.name, session.role, session.id)
        } catch {}
      }
    }

    res.setHeader('Set-Cookie', buildExpiredCookie())
    res.statusCode = 200
    return res.end(JSON.stringify({ ok: true, success: true, message: 'تم تسجيل الخروج بنجاح' }))
  }

  res.statusCode = 405
  return res.end(JSON.stringify({ error: 'method_not_allowed' }))
}
