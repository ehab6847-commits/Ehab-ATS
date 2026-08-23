import { applySecurityHeaders, authenticateRequest, parseJsonBody, logActivity } from './_lib/security.ts'
import { getDatabase } from './_lib/db.ts'
import { ClientSchema, sanitizeString } from '../shared/validation.ts'

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  res.setHeader('Content-Type', 'application/json')
  const session = await authenticateRequest(req, res)
  if (!session) return

  const db = getDatabase()
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  const idParam = url.searchParams.get('id')
  const query = sanitizeString(url.searchParams.get('q') || '', 100)

  // 1. GET ALL or GET ONE
  if (req.method === 'GET') {
    if (idParam) {
      const client = await db.prepare('SELECT * FROM clients WHERE id=?').bind(idParam).first()
      if (!client) {
        res.statusCode = 404
        return res.end(JSON.stringify({ error: 'not_found', message: 'العميل غير موجود' }))
      }
      const resumes = await db.prepare('SELECT id,title,language,template,status,is_favorite,ats_score,public_slug,updated_at FROM resumes WHERE client_id=? ORDER BY updated_at DESC').bind(idParam).all()
      res.statusCode = 200
      return res.end(JSON.stringify({ ...client, resumes: resumes.results || [] }))
    }

    let rs
    if (query) {
      const like = `%${query}%`
      rs = await db.prepare('SELECT * FROM clients WHERE name LIKE ? OR phone LIKE ? OR email LIKE ? OR job_target LIKE ? ORDER BY updated_at DESC').bind(like, like, like, like).all()
    } else {
      rs = await db.prepare('SELECT * FROM clients ORDER BY updated_at DESC').all()
    }
    res.statusCode = 200
    return res.end(JSON.stringify(rs.results || []))
  }

  // 2. CREATE CLIENT
  if (req.method === 'POST') {
    const rawBody = await parseJsonBody(req)
    const parseResult = ClientSchema.safeParse(rawBody)
    if (!parseResult.success) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'validation_error', message: parseResult.error.errors[0]?.message }))
    }

    const b = parseResult.data
    const tagsStr = typeof b.tags === 'string' ? b.tags : JSON.stringify(b.tags || [])

    const r = await db.prepare('INSERT INTO clients (name,phone,email,city,university,major,job_target,notes,tags,logo_url) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .bind(b.name, b.phone, b.email, b.city, b.university, b.major, b.job_target, b.notes, tagsStr, b.logo_url).run()

    await logActivity('create', 'client', r.meta.last_row_id, `إضافة عميل: ${b.name}`, session.name, session.role, session.id)

    res.statusCode = 201
    return res.end(JSON.stringify({ id: r.meta.last_row_id, name: b.name }))
  }

  // 3. UPDATE CLIENT
  if (req.method === 'PUT') {
    if (!idParam) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'id_required' }))
    }

    const rawBody = await parseJsonBody(req)
    const parseResult = ClientSchema.safeParse(rawBody)
    if (!parseResult.success) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'validation_error', message: parseResult.error.errors[0]?.message }))
    }

    const b = parseResult.data
    const tagsStr = typeof b.tags === 'string' ? b.tags : JSON.stringify(b.tags || [])

    await db.prepare('UPDATE clients SET name=?,phone=?,email=?,city=?,university=?,major=?,job_target=?,notes=?,tags=?,logo_url=?,updated_at=CURRENT_TIMESTAMP WHERE id=?')
      .bind(b.name, b.phone, b.email, b.city, b.university, b.major, b.job_target, b.notes, tagsStr, b.logo_url, idParam).run()

    await logActivity('update', 'client', Number(idParam), `تعديل عميل: ${b.name}`, session.name, session.role, session.id)

    res.statusCode = 200
    return res.end(JSON.stringify({ ok: true }))
  }

  // 4. DELETE CLIENT
  if (req.method === 'DELETE') {
    if (!idParam) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'id_required' }))
    }

    await db.prepare('DELETE FROM clients WHERE id=?').bind(idParam).run()
    await logActivity('delete', 'client', Number(idParam), 'حذف عميل', session.name, session.role, session.id)

    res.statusCode = 200
    return res.end(JSON.stringify({ ok: true }))
  }

  res.statusCode = 405
  return res.end(JSON.stringify({ error: 'method_not_allowed' }))
}
