import test from 'node:test'
import assert from 'node:assert/strict'

process.env.ADMIN_KEY = 'Secr3t_Adm1n_Test_Key_2026!'
process.env.JWT_SECRET = 'secure-jwt-test-secret-key-32chars!'
process.env.CORS_ORIGIN = 'https://ehab-ats.vercel.app'

import app, { hashPassword, verifyPassword } from '../src/index.ts'
import { LoginSchema, ClientSchema, sanitizeString } from '../shared/validation.ts'

// Helper to make test requests to Hono app with distinct IP to prevent test rate collision
let ipCounter = 10
async function req(path, options = {}) {
  const url = `http://localhost${path}`
  const headers = new Headers(options.headers || {})
  if (!headers.has('x-forwarded-for')) {
    headers.set('x-forwarded-for', `192.168.1.${ipCounter++}`)
  }
  if (options.body && typeof options.body === 'object') {
    headers.set('Content-Type', 'application/json')
    options.body = JSON.stringify(options.body)
  }
  return app.fetch(new Request(url, { ...options, headers }))
}

test('🔒 Security & DevSecOps Test Suite for CV-ATS', async (t) => {

  await t.test('1. PBKDF2 Password Hashing & Verification', async () => {
    const secret = 'MySecureP@ssw0rd!2026'
    const { hash, salt } = await hashPassword(secret)

    assert.ok(hash && hash.length === 64, 'Hash must be 64 hex characters (256-bit)')
    assert.ok(salt && salt.length === 32, 'Salt must be 32 hex characters (128-bit)')

    const isValid = await verifyPassword(secret, hash, salt)
    assert.equal(isValid, true, 'Valid password must verify successfully')

    const isInvalid = await verifyPassword('WrongPassword', hash, salt)
    assert.equal(isInvalid, false, 'Wrong password must be rejected')
  })

  await t.test('2. Rejection of Invalid or Short Keys', async () => {
    // Arbitrary short key
    const resShort = await req('/api/auth/login', {
      method: 'POST',
      body: { key: '123' }
    })
    assert.equal(resShort.status, 401, 'Short key must be rejected with 401')

    // Wrong password
    const resWrong = await req('/api/auth/login', {
      method: 'POST',
      body: { key: 'completely_wrong_key_12345' }
    })
    assert.equal(resWrong.status, 401, 'Wrong key must be rejected with 401')

    // Empty body
    const resEmpty = await req('/api/auth/login', {
      method: 'POST',
      body: {}
    })
    assert.equal(resEmpty.status, 401, 'Empty credentials must be rejected with 401')
  })

  await t.test('3. Security Headers Presence in Responses', async () => {
    const res = await req('/api/auth/me')
    const headers = res.headers

    assert.equal(headers.get('x-content-type-options'), 'nosniff', 'X-Content-Type-Options must be nosniff')
    assert.equal(headers.get('x-frame-options'), 'DENY', 'X-Frame-Options must be DENY')
    assert.equal(headers.get('referrer-policy'), 'strict-origin-when-cross-origin', 'Referrer-Policy must be strict')
    assert.ok(headers.get('content-security-policy'), 'Content-Security-Policy must be present')
    assert.ok(headers.get('permissions-policy'), 'Permissions-Policy must be present')
  })

  await t.test('4. CORS Restricted Allowlist Check', async () => {
    // Malicious Origin
    const resEvil = await req('/api/public/cv/test-slug', {
      headers: { Origin: 'https://evil-hacker-site.com' }
    })
    const evilCORS = resEvil.headers.get('Access-Control-Allow-Origin')
    assert.equal(evilCORS, null, 'Evil origin must not receive Access-Control-Allow-Origin')

    // Legitimate Origin
    const resGood = await req('/api/public/cv/test-slug', {
      headers: { Origin: 'https://ehab-ats.vercel.app' }
    })
    const goodCORS = resGood.headers.get('Access-Control-Allow-Origin')
    assert.equal(goodCORS, 'https://ehab-ats.vercel.app', 'Legitimate origin must be accepted in CORS')
  })

  await t.test('5. Unauthenticated Request Blocking on Protected Routes', async () => {
    const res = await req('/api/clients')
    assert.equal(res.status, 401, 'Unauthenticated access to /api/clients must return 401')

    const res2 = await req('/api/resumes')
    assert.equal(res2.status, 401, 'Unauthenticated access to /api/resumes must return 401')

    const res3 = await req('/api/settings')
    assert.equal(res3.status, 401, 'Unauthenticated access to /api/settings must return 401')
  })

  await t.test('6. Super Admin Login & RBAC Enforcement', async () => {
    const loginRes = await req('/api/auth/login', {
      method: 'POST',
      body: { key: process.env.ADMIN_KEY }
    })
    
    assert.equal(loginRes.status, 200, 'Admin login with valid key must return 200')
    const cookie = loginRes.headers.get('set-cookie')
    assert.ok(cookie, 'Set-Cookie header must be present')
    assert.ok(cookie.includes('HttpOnly'), 'Cookie must be HttpOnly')
    assert.ok(cookie.includes('SameSite=Lax'), 'Cookie must be SameSite=Lax')

    const sessionCookie = cookie.split(';')[0]

    // Verify /api/auth/me
    const meRes = await req('/api/auth/me', {
      headers: { Cookie: sessionCookie }
    })
    assert.equal(meRes.status, 200)
    const meData = await meRes.json()
    assert.equal(meData.authenticated, true)
    assert.equal(meData.user.role, 'super_admin')

    // Create a new specialist
    const createSpRes = await req('/api/specialists', {
      method: 'POST',
      headers: { Cookie: sessionCookie },
      body: { name: 'مختص اختبار', role: 'specialist', email: 'sp_test@example.com' }
    })
    assert.equal(createSpRes.status, 200)
    const newSpData = await createSpRes.json()
    assert.ok(newSpData.temporary_access_key, 'One-time access key must be generated')

    // Now login as the new Specialist
    const spLoginRes = await req('/api/auth/login', {
      method: 'POST',
      body: { key: newSpData.temporary_access_key }
    })
    assert.equal(spLoginRes.status, 200, 'Specialist login must succeed with generated key')
    const spCookie = spLoginRes.headers.get('set-cookie').split(';')[0]

    // Specialist attempting to access Super Admin endpoint (/api/specialists) -> MUST BE 403 Forbidden!
    const forbiddenRes = await req('/api/specialists', {
      headers: { Cookie: spCookie }
    })
    assert.equal(forbiddenRes.status, 403, 'Specialist must be blocked from /api/specialists with 403 Forbidden')

    // Specialist attempting to access Settings -> MUST BE 403 Forbidden!
    const forbiddenSettings = await req('/api/settings', {
      headers: { Cookie: spCookie }
    })
    assert.equal(forbiddenSettings.status, 403, 'Specialist must be blocked from /api/settings with 403 Forbidden')
  })

  await t.test('7. Logout & Session Invalidation', async () => {
    // Login
    const loginRes = await req('/api/auth/login', {
      method: 'POST',
      body: { key: process.env.ADMIN_KEY }
    })
    assert.equal(loginRes.status, 200)
    const sessionCookie = loginRes.headers.get('set-cookie').split(';')[0]

    // Verify session active
    const meActive = await req('/api/auth/me', { headers: { Cookie: sessionCookie } })
    assert.equal(meActive.status, 200)

    // Logout
    const logoutRes = await req('/api/auth/logout', {
      method: 'POST',
      headers: { Cookie: sessionCookie }
    })
    assert.equal(logoutRes.status, 200)
    const logoutCookie = logoutRes.headers.get('set-cookie')
    assert.ok(logoutCookie.includes('Max-Age=0'), 'Logout must expire cookie immediately')

    // Reusing the same revoked session token must now be rejected with 401
    const meRevoked = await req('/api/auth/me', { headers: { Cookie: sessionCookie } })
    assert.equal(meRevoked.status, 401, 'Revoked session must be rejected with 401')
  })

  await t.test('8. Secret Masking & Protection in Settings', async () => {
    const loginRes = await req('/api/auth/login', {
      method: 'POST',
      body: { key: process.env.ADMIN_KEY }
    })
    assert.equal(loginRes.status, 200)
    const sessionCookie = loginRes.headers.get('set-cookie').split(';')[0]

    const settingsRes = await req('/api/settings', { headers: { Cookie: sessionCookie } })
    assert.equal(settingsRes.status, 200)
    const settings = await settingsRes.json()

    // Ensure no raw API keys are exposed
    assert.equal(settings.deepseek_api_key, undefined, 'API keys must never be exposed via settings API')
    assert.equal(settings.gemini_api_key, undefined, 'API keys must never be exposed via settings API')
    assert.equal(settings.jwt_secret, undefined, 'JWT Secret must never be exposed via settings API')
  })

  await t.test('9. Zod Input Validation & XSS Sanitization', async () => {
    // Test Zod validation rejection on invalid input
    const invalidLogin = LoginSchema.safeParse({ key: '123' })
    assert.equal(invalidLogin.success, false, 'Zod must reject short passwords')

    const validLogin = LoginSchema.safeParse({ key: 'SecureP@ssw0rd2026' })
    assert.equal(validLogin.success, true, 'Zod must accept valid keys')

    // Test XSS stripping
    const maliciousInput = '<script>alert("xss")</script>Ahmed'
    const sanitized = sanitizeString(maliciousInput)
    assert.equal(sanitized.includes('<script>'), false, 'Sanitizer must strip tags')
  })
})
