import { applySecurityHeaders, authenticateRequest, parseJsonBody, logActivity } from '../_lib/security.js'
import { getDatabase } from '../_lib/db.js'
import { ResumeSchema, sanitizeString } from '../../shared/validation.js'
import { bytesToHex } from '../_lib/crypto.js'

function generateSlug(): string {
  const randomBytes = new Uint8Array(5)
  crypto.getRandomValues(randomBytes)
  return 'cv_' + bytesToHex(randomBytes)
}

function normalizeResume(r: any) {
  if (!r) return r
  const dataVal = r.data || r.data_json || '{}'
  const tplVal = r.template || r.template_id || 'ats1'
  return {
    ...r,
    data: dataVal,
    data_json: dataVal,
    template: tplVal,
    template_id: tplVal
  }
}

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  res.setHeader('Content-Type', 'application/json')
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  const pathMatch = url.pathname.match(/\/(\d+)(\/|$)/)
  const idParam = url.searchParams.get('id') || (pathMatch ? pathMatch[1] : null)
  const isDuplicate = url.pathname.endsWith('/duplicate') || url.searchParams.get('action') === 'duplicate'
  const actionParam = isDuplicate ? 'duplicate' : url.searchParams.get('action')
  const slugMatch = url.pathname.match(/\/public\/cv\/([^\/\?]+)/)
  const slugParam = url.searchParams.get('slug') || (slugMatch ? slugMatch[1] : null)
  const db = getDatabase()

  // ==========================================================================
  // Public Endpoint: View Published Resume by Slug
  // ==========================================================================
  if (req.method === 'GET' && slugParam) {
    const resume = await db.prepare('SELECT * FROM resumes WHERE share_slug = ? AND is_published = 1').bind(slugParam).first()
    if (!resume) {
      res.statusCode = 404
      return res.end(JSON.stringify({ error: 'not_found', message: 'السيرة الذاتية غير موجودة أو غير منشورة' }))
    }
    // Increment view count
    await db.prepare('UPDATE resumes SET views_count = views_count + 1 WHERE id = ?').bind(resume.id).run()
    res.statusCode = 200
    return res.end(JSON.stringify(normalizeResume(resume)))
  }

  // ==========================================================================
  // Protected Endpoints: Require Authentication
  // ==========================================================================
  const session = await authenticateRequest(req, res)
  if (!session) return

  // 1. GET ALL OR ONE RESUME
  if (req.method === 'GET') {
    if (idParam) {
      const resume = await db.prepare('SELECT * FROM resumes WHERE id = ?').bind(idParam).first()
      if (!resume) {
        res.statusCode = 404
        return res.end(JSON.stringify({ error: 'not_found', message: 'السيرة الذاتية غير موجودة' }))
      }
      res.statusCode = 200
      return res.end(JSON.stringify(normalizeResume(resume)))
    }

    const resumes = await db.prepare('SELECT * FROM resumes ORDER BY updated_at DESC').all()
    res.statusCode = 200
    return res.end(JSON.stringify((resumes.results || []).map(normalizeResume)))
  }

  // 2. CREATE RESUME
  if (req.method === 'POST' && (!actionParam || actionParam === 'create')) {
    const rawBody = await parseJsonBody(req)
    const parseResult = ResumeSchema.safeParse(rawBody)

    if (!parseResult.success) {
      res.statusCode = 400
      return res.end(JSON.stringify({
        error: 'validation_error',
        message: parseResult.error.errors[0]?.message || 'بيانات السيرة الذاتية غير صالحة'
      }))
    }

    const b = parseResult.data
    const slug = generateSlug()
    const rawDataStr = typeof b.data === 'string' ? b.data : JSON.stringify(b.data || {})
    const tpl = b.template_id || b.template || 'ats1'

    const r = await db.prepare(
      'INSERT INTO resumes (client_id, title, target_job, template_id, color_theme, language, data_json, share_slug, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      b.client_id || null,
      sanitizeString(b.title),
      sanitizeString(b.target_job || ''),
      tpl,
      b.color_theme || '#1e3a8a',
      b.language || 'ar',
      rawDataStr,
      slug,
      session.id
    ).run()

    await logActivity('create', 'resume', r.meta.last_row_id, `إنشاء سيرة ذاتية: ${b.title}`, session.name, session.role, session.id)

    res.statusCode = 201
    return res.end(JSON.stringify(normalizeResume({
      id: r.meta.last_row_id,
      share_slug: slug,
      ...b,
      data: rawDataStr,
      data_json: rawDataStr,
      template: tpl,
      template_id: tpl
    })))
  }

  // 3. DUPLICATE RESUME
  if (req.method === 'POST' && actionParam === 'duplicate') {
    if (!idParam) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'id_required', message: 'معرف السيرة الذاتية مطلوب' }))
    }

    const original = await db.prepare('SELECT * FROM resumes WHERE id = ?').bind(idParam).first()
    if (!original) {
      res.statusCode = 404
      return res.end(JSON.stringify({ error: 'not_found', message: 'السيرة الذاتية الأصلية غير موجودة' }))
    }

    const newSlug = generateSlug()
    const newTitle = `${original.title} (نسخة)`

    const r = await db.prepare(
      'INSERT INTO resumes (client_id, title, target_job, template_id, color_theme, language, data_json, share_slug, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      original.client_id,
      newTitle,
      original.target_job,
      original.template_id,
      original.color_theme,
      original.language,
      original.data_json,
      newSlug,
      session.id
    ).run()

    await logActivity('duplicate', 'resume', r.meta.last_row_id, `تكرار سيرة ذاتية: ${newTitle}`, session.name, session.role, session.id)

    res.statusCode = 201
    return res.end(JSON.stringify(normalizeResume({
      id: r.meta.last_row_id,
      title: newTitle,
      share_slug: newSlug,
      ...original,
      data: original.data_json,
      data_json: original.data_json
    })))
  }

  // 4. UPDATE RESUME
  if (req.method === 'PUT') {
    if (!idParam) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'id_required', message: 'معرف السيرة الذاتية مطلوب' }))
    }

    const rawBody = await parseJsonBody(req)
    const parseResult = ResumeSchema.safeParse(rawBody)

    if (!parseResult.success) {
      res.statusCode = 400
      return res.end(JSON.stringify({
        error: 'validation_error',
        message: parseResult.error.errors[0]?.message || 'بيانات السيرة الذاتية غير صالحة'
      }))
    }

    const b = parseResult.data
    const rawDataStr = typeof b.data === 'string' ? b.data : JSON.stringify(b.data || {})
    const tpl = b.template_id || b.template || 'ats1'

    await db.prepare(
      'UPDATE resumes SET title=?, target_job=?, template_id=?, color_theme=?, language=?, data_json=?, updated_at=CURRENT_TIMESTAMP WHERE id=?'
    ).bind(
      sanitizeString(b.title),
      sanitizeString(b.target_job || ''),
      tpl,
      b.color_theme || '#1e3a8a',
      b.language || 'ar',
      rawDataStr,
      idParam
    ).run()

    await logActivity('update', 'resume', Number(idParam), `تحديث سيرة ذاتية: ${b.title}`, session.name, session.role, session.id)

    res.statusCode = 200
    return res.end(JSON.stringify(normalizeResume({
      id: Number(idParam),
      ...b,
      data: rawDataStr,
      data_json: rawDataStr,
      template: tpl,
      template_id: tpl
    })))
  }

  // 5. DELETE RESUME
  if (req.method === 'DELETE') {
    if (!idParam) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'id_required', message: 'معرف السيرة الذاتية مطلوب' }))
    }

    await db.prepare('DELETE FROM resumes WHERE id = ?').bind(idParam).run()
    await logActivity('delete', 'resume', Number(idParam), `حذف سيرة ذاتية رقم: ${idParam}`, session.name, session.role, session.id)

    res.statusCode = 200
    return res.end(JSON.stringify({ ok: true, message: 'تم حذف السيرة الذاتية بنجاح' }))
  }

  res.statusCode = 405
  return res.end(JSON.stringify({ error: 'method_not_allowed' }))
}
