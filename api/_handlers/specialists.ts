import { applySecurityHeaders, authenticateRequest, parseJsonBody, logActivity } from '../_lib/security.js'
import { getDatabase } from '../_lib/db.js'
import { hashPassword } from '../_lib/crypto.js'
import { SpecialistCreateSchema, SpecialistStatusSchema } from '../../shared/validation.js'

function generateAccessKey(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789'
  let res = 'sp_'
  for (let i = 0; i < 8; i++) {
    res += chars[Math.floor(Math.random() * chars.length)]
  }
  return res
}

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  res.setHeader('Content-Type', 'application/json')
  // Super Admin RBAC enforcement
  const session = await authenticateRequest(req, res, 'super_admin')
  if (!session) return

  const db = getDatabase()
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  const pathMatch = url.pathname.match(/\/(\d+)(\/|$)/)
  const idParam = url.searchParams.get('id') || (pathMatch ? pathMatch[1] : null)

  // 1. GET ALL SPECIALISTS
  if (req.method === 'GET') {
    const list = await db.prepare('SELECT id, name, email, phone, role, status, created_at, last_active FROM users ORDER BY id ASC').all()
    res.statusCode = 200
    return res.end(JSON.stringify(list.results || []))
  }

  // 2. CREATE SPECIALIST
  if (req.method === 'POST') {
    const rawBody = await parseJsonBody(req)
    const parseResult = SpecialistCreateSchema.safeParse(rawBody)
    if (!parseResult.success) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'validation_error', message: parseResult.error.errors[0]?.message }))
    }

    const { name, email, phone, role } = parseResult.data
    const tempKey = generateAccessKey()
    const { hash, salt } = await hashPassword(tempKey)

    const r = await db.prepare('INSERT INTO users (name, email, phone, role, password_hash, salt, status) VALUES (?,?,?,?,?,?,?)')
      .bind(name, email || null, phone || null, role || 'specialist', hash, salt, 'active').run()

    await logActivity('create', 'user', r.meta.last_row_id, `إنشاء حساب مختص: ${name}`, session.name, session.role, session.id)

    res.statusCode = 201
    return res.end(JSON.stringify({
      id: r.meta.last_row_id,
      name,
      temporary_access_key: tempKey
    }))
  }

  // 3. UPDATE STATUS (ACTIVE / SUSPENDED)
  if (req.method === 'PUT') {
    if (!idParam) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'id_required' }))
    }

    const rawBody = await parseJsonBody(req)
    const parseResult = SpecialistStatusSchema.safeParse(rawBody)
    if (!parseResult.success) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'validation_error', message: parseResult.error.errors[0]?.message }))
    }

    const { status } = parseResult.data
    await db.prepare('UPDATE users SET status=? WHERE id=?').bind(status, idParam).run()
    await logActivity('update_status', 'user', Number(idParam), `تغيير حالة الحساب إلى: ${status}`, session.name, session.role, session.id)

    res.statusCode = 200
    return res.end(JSON.stringify({ ok: true }))
  }

  res.statusCode = 405
  return res.end(JSON.stringify({ error: 'method_not_allowed' }))
}
