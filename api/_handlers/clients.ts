import { applySecurityHeaders, authenticateRequest, parseJsonBody, logActivity } from '../_lib/security.js'
import { getDatabase } from '../_lib/db.js'
import { ClientSchema, sanitizeString } from '../../shared/validation.js'

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  res.setHeader('Content-Type', 'application/json')
  const session = await authenticateRequest(req, res)
  if (!session) return

  const db = getDatabase()
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  const pathMatch = url.pathname.match(/\/(\d+)(\/|$)/)
  const idParam = url.searchParams.get('id') || (pathMatch ? pathMatch[1] : null)
  const searchParam = url.searchParams.get('q')

  // 1. GET ALL OR ONE CLIENT
  if (req.method === 'GET') {
    if (idParam) {
      const client = await db.prepare('SELECT * FROM clients WHERE id = ?').bind(idParam).first()
      if (!client) {
        res.statusCode = 404
        return res.end(JSON.stringify({ error: 'not_found', message: 'العميل غير موجود' }))
      }
      res.statusCode = 200
      return res.end(JSON.stringify(client))
    }

    if (searchParam) {
      const query = `%${searchParam}%`
      const clients = await db.prepare('SELECT * FROM clients WHERE name LIKE ? OR email LIKE ? OR phone LIKE ? ORDER BY updated_at DESC')
        .bind(query, query, query).all()
      res.statusCode = 200
      return res.end(JSON.stringify(clients.results || []))
    }

    const clients = await db.prepare('SELECT * FROM clients ORDER BY updated_at DESC').all()
    res.statusCode = 200
    return res.end(JSON.stringify(clients.results || []))
  }

  // 2. CREATE CLIENT
  if (req.method === 'POST') {
    const rawBody = await parseJsonBody(req)
    const parseResult = ClientSchema.safeParse(rawBody)

    if (!parseResult.success) {
      res.statusCode = 400
      return res.end(JSON.stringify({
        error: 'validation_error',
        message: parseResult.error.errors[0]?.message || 'بيانات العميل غير صالحة'
      }))
    }

    const c = parseResult.data
    const r = await db.prepare(
      'INSERT INTO clients (name, email, phone, city, target_job, notes, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      sanitizeString(c.name),
      sanitizeString(c.email || ''),
      sanitizeString(c.phone || ''),
      sanitizeString(c.city || ''),
      sanitizeString(c.target_job || c.job_target || ''),
      sanitizeString(c.notes || ''),
      session.id
    ).run()

    await logActivity('create', 'client', r.meta.last_row_id, `إضافة عميل جديد: ${c.name}`, session.name, session.role, session.id)

    res.statusCode = 201
    return res.end(JSON.stringify({
      id: r.meta.last_row_id,
      ...c
    }))
  }

  // 3. UPDATE CLIENT
  if (req.method === 'PUT') {
    if (!idParam) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'id_required', message: 'معرف العميل مطلوب' }))
    }

    const rawBody = await parseJsonBody(req)
    const parseResult = ClientSchema.safeParse(rawBody)

    if (!parseResult.success) {
      res.statusCode = 400
      return res.end(JSON.stringify({
        error: 'validation_error',
        message: parseResult.error.errors[0]?.message || 'بيانات العميل غير صالحة'
      }))
    }

    const c = parseResult.data
    await db.prepare(
      'UPDATE clients SET name=?, email=?, phone=?, city=?, target_job=?, notes=?, updated_at=CURRENT_TIMESTAMP WHERE id=?'
    ).bind(
      sanitizeString(c.name),
      sanitizeString(c.email || ''),
      sanitizeString(c.phone || ''),
      sanitizeString(c.city || ''),
      sanitizeString(c.target_job || c.job_target || ''),
      sanitizeString(c.notes || ''),
      idParam
    ).run()

    await logActivity('update', 'client', Number(idParam), `تعديل بيانات العميل: ${c.name}`, session.name, session.role, session.id)

    res.statusCode = 200
    return res.end(JSON.stringify({ id: Number(idParam), ...c }))
  }

  // 4. DELETE CLIENT
  if (req.method === 'DELETE') {
    if (!idParam) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'id_required', message: 'معرف العميل مطلوب' }))
    }

    await db.prepare('DELETE FROM clients WHERE id = ?').bind(idParam).run()
    await logActivity('delete', 'client', Number(idParam), `حذف العميل رقم: ${idParam}`, session.name, session.role, session.id)

    res.statusCode = 200
    return res.end(JSON.stringify({ ok: true, message: 'تم حذف العميل بنجاح' }))
  }

  res.statusCode = 405
  return res.end(JSON.stringify({ error: 'method_not_allowed' }))
}
