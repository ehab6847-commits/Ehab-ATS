import { applySecurityHeaders, authenticateRequest, parseJsonBody, logActivity } from '../_lib/security.js'
import { getDatabase } from '../_lib/db.js'
import { CoverLetterSchema } from '../../shared/validation.js'

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  res.setHeader('Content-Type', 'application/json')
  const session = await authenticateRequest(req, res)
  if (!session) return

  const db = getDatabase()
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  const pathMatch = url.pathname.match(/\/(\d+)(\/|$)/)
  const idParam = url.searchParams.get('id') || (pathMatch ? pathMatch[1] : null)

  // 1. GET ALL OR ONE
  if (req.method === 'GET') {
    if (idParam) {
      const row = await db.prepare('SELECT * FROM cover_letters WHERE id=?').bind(idParam).first()
      if (!row) {
        res.statusCode = 404
        return res.end(JSON.stringify({ error: 'not_found' }))
      }
      res.statusCode = 200
      return res.end(JSON.stringify(row))
    }

    const list = await db.prepare('SELECT * FROM cover_letters ORDER BY updated_at DESC').all()
    res.statusCode = 200
    return res.end(JSON.stringify(list.results || []))
  }

  // 2. CREATE COVER LETTER
  if (req.method === 'POST') {
    const rawBody = await parseJsonBody(req)
    const parseResult = CoverLetterSchema.safeParse(rawBody)
    if (!parseResult.success) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'validation_error', message: parseResult.error.errors[0]?.message }))
    }

    const b = parseResult.data
    const r = await db.prepare('INSERT INTO cover_letters (client_id, resume_id, title, language, content) VALUES (?,?,?,?,?)')
      .bind(b.client_id || null, b.resume_id || null, b.title, b.language, b.content).run()

    await logActivity('create', 'cover_letter', r.meta.last_row_id, `إنشاء خطاب تقديم: ${b.title}`, session.name, session.role, session.id)

    res.statusCode = 201
    return res.end(JSON.stringify({ id: r.meta.last_row_id, title: b.title }))
  }

  // 3. DELETE COVER LETTER
  if (req.method === 'DELETE') {
    if (!idParam) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'id_required' }))
    }

    await db.prepare('DELETE FROM cover_letters WHERE id=?').bind(idParam).run()
    await logActivity('delete', 'cover_letter', Number(idParam), 'حذف خطاب تقديم', session.name, session.role, session.id)

    res.statusCode = 200
    return res.end(JSON.stringify({ ok: true }))
  }

  res.statusCode = 405
  return res.end(JSON.stringify({ error: 'method_not_allowed' }))
}
