import { applySecurityHeaders, authenticateRequest, parseJsonBody, logActivity } from './_lib/security.ts'
import { getDatabase } from './_lib/db.ts'
import { ResumeSchema, sanitizeString } from '../shared/validation.ts'
import { bytesToHex } from './_lib/crypto.ts'

function generateSlug(): string {
  return 'cv_' + bytesToHex(crypto.getRandomValues(new Uint8Array(5)))
}

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  res.setHeader('Content-Type', 'application/json')
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  const idParam = url.searchParams.get('id')
  const action = url.searchParams.get('action')
  const slugParam = url.searchParams.get('slug')

  const db = getDatabase()

  // Public resume view endpoint
  if (req.method === 'GET' && (slugParam || action === 'public')) {
    const slug = slugParam || idParam
    const r = await db.prepare('SELECT title,language,template,data,customization FROM resumes WHERE public_slug=?').bind(slug).first()
    if (!r) {
      res.statusCode = 404
      return res.end(JSON.stringify({ error: 'not_found' }))
    }
    res.statusCode = 200
    return res.end(JSON.stringify(r))
  }

  // All other operations require authenticated session
  const session = await authenticateRequest(req, res)
  if (!session) return

  // 1. GET ALL or GET ONE
  if (req.method === 'GET') {
    if (idParam) {
      if (action === 'versions') {
        const rs = await db.prepare('SELECT id,note,template,language,created_at FROM resume_versions WHERE resume_id=? ORDER BY id DESC').bind(idParam).all()
        res.statusCode = 200
        return res.end(JSON.stringify(rs.results || []))
      }
      const r = await db.prepare('SELECT r.*, c.name as client_name FROM resumes r LEFT JOIN clients c ON c.id=r.client_id WHERE r.id=?').bind(idParam).first()
      if (!r) {
        res.statusCode = 404
        return res.end(JSON.stringify({ error: 'not_found' }))
      }
      res.statusCode = 200
      return res.end(JSON.stringify(r))
    }

    const q = sanitizeString(url.searchParams.get('q') || '', 100)
    const status = url.searchParams.get('status')
    const fav = url.searchParams.get('favorite')

    let sql = 'SELECT r.id,r.client_id,r.title,r.language,r.template,r.status,r.is_favorite,r.ats_score,r.public_slug,r.created_by,r.created_by_role,r.created_at,r.updated_at,c.name as client_name FROM resumes r LEFT JOIN clients c ON c.id=r.client_id WHERE 1=1'
    const params: any[] = []

    if (q) {
      sql += ' AND (r.title LIKE ? OR c.name LIKE ?)'
      params.push(`%${q}%`, `%${q}%`)
    }
    if (status) {
      sql += ' AND r.status=?'
      params.push(status)
    }
    if (fav === '1') {
      sql += ' AND r.is_favorite=1'
    }
    sql += ' ORDER BY r.updated_at DESC'

    const rs = await db.prepare(sql).bind(...params).all()
    res.statusCode = 200
    return res.end(JSON.stringify(rs.results || []))
  }

  // 2. CREATE RESUME
  if (req.method === 'POST') {
    const rawBody = await parseJsonBody(req)

    // Handle Duplicate
    if (action === 'duplicate' && idParam) {
      const cur = await db.prepare('SELECT * FROM resumes WHERE id=?').bind(idParam).first()
      if (!cur) {
        res.statusCode = 404
        return res.end(JSON.stringify({ error: 'not_found' }))
      }
      const s = generateSlug()
      const r = await db.prepare('INSERT INTO resumes (client_id,title,language,template,data,customization,status,public_slug,created_by,created_by_role) VALUES (?,?,?,?,?,?,?,?,?,?)')
        .bind(cur.client_id, cur.title + ' (نسخة)', cur.language, cur.template, cur.data, cur.customization, 'draft', s, session.name, session.role).run()
      await logActivity('duplicate', 'resume', r.meta.last_row_id, `نسخ سيرة ذاتية: ${cur.title}`, session.name, session.role, session.id)
      res.statusCode = 201
      return res.end(JSON.stringify({ id: r.meta.last_row_id, public_slug: s }))
    }

    // Standard Create
    const parseResult = ResumeSchema.safeParse(rawBody)
    if (!parseResult.success) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'validation_error', message: parseResult.error.errors[0]?.message }))
    }

    const b = parseResult.data
    const s = generateSlug()
    const dataStr = typeof b.data === 'string' ? b.data : JSON.stringify(b.data || {})
    const custStr = typeof b.customization === 'string' ? b.customization : JSON.stringify(b.customization || {})

    const r = await db.prepare('INSERT INTO resumes (client_id,title,language,template,data,customization,status,public_slug,created_by,created_by_role) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .bind(b.client_id || null, b.title, b.language, b.template, dataStr, custStr, b.status, s, session.name, session.role).run()

    await logActivity('create', 'resume', r.meta.last_row_id, `إنشاء سيرة ذاتية: ${b.title}`, session.name, session.role, session.id)

    res.statusCode = 201
    return res.end(JSON.stringify({ id: r.meta.last_row_id, public_slug: s }))
  }

  // 3. UPDATE RESUME
  if (req.method === 'PUT') {
    if (!idParam) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'id_required' }))
    }

    const rawBody = await parseJsonBody(req)

    // Save version snapshot if requested
    if (rawBody.save_version) {
      const cur = await db.prepare('SELECT data,customization,template,language FROM resumes WHERE id=?').bind(idParam).first()
      if (cur) {
        await db.prepare('INSERT INTO resume_versions (resume_id,data,customization,template,language,note) VALUES (?,?,?,?,?,?)')
          .bind(idParam, cur.data, cur.customization, cur.template, cur.language, sanitizeString(rawBody.version_note || 'نسخة محفوظة', 100)).run()
      }
    }

    const fields: string[] = []
    const params: any[] = []

    for (const f of ['title', 'language', 'template', 'status', 'client_id', 'is_favorite', 'ats_score']) {
      if (rawBody[f] !== undefined) {
        fields.push(`${f}=?`)
        params.push(rawBody[f])
      }
    }
    if (rawBody.data !== undefined) {
      fields.push('data=?')
      params.push(typeof rawBody.data === 'string' ? rawBody.data : JSON.stringify(rawBody.data))
    }
    if (rawBody.customization !== undefined) {
      fields.push('customization=?')
      params.push(typeof rawBody.customization === 'string' ? rawBody.customization : JSON.stringify(rawBody.customization))
    }

    if (fields.length) {
      fields.push('updated_at=CURRENT_TIMESTAMP')
      params.push(idParam)
      await db.prepare(`UPDATE resumes SET ${fields.join(',')} WHERE id=?`).bind(...params).run()
    }

    await logActivity('update', 'resume', Number(idParam), `تعديل سيرة: ${rawBody.title || ''}`, session.name, session.role, session.id)

    res.statusCode = 200
    return res.end(JSON.stringify({ ok: true }))
  }

  // 4. DELETE RESUME
  if (req.method === 'DELETE') {
    if (!idParam) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'id_required' }))
    }

    await db.prepare('DELETE FROM resume_versions WHERE resume_id=?').bind(idParam).run()
    await db.prepare('DELETE FROM resumes WHERE id=?').bind(idParam).run()
    await logActivity('delete', 'resume', Number(idParam), 'حذف سيرة ذاتية', session.name, session.role, session.id)

    res.statusCode = 200
    return res.end(JSON.stringify({ ok: true }))
  }

  res.statusCode = 405
  return res.end(JSON.stringify({ error: 'method_not_allowed' }))
}
