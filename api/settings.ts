import { applySecurityHeaders, authenticateRequest, parseJsonBody, logActivity } from './_lib/security.ts'
import { getDatabase } from './_lib/db.ts'
import { SettingsSchema } from '../shared/validation.ts'

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  res.setHeader('Content-Type', 'application/json')
  // Super Admin RBAC enforcement
  const session = await authenticateRequest(req, res, 'super_admin')
  if (!session) return

  const db = getDatabase()

  // 1. GET SETTINGS (Never expose secrets or API keys)
  if (req.method === 'GET') {
    const list = await db.prepare('SELECT key, value FROM settings').all()
    const map: Record<string, string> = {}
    for (const item of list.results || []) {
      // Exclude any sensitive key names
      if (!item.key.includes('secret') && !item.key.includes('key') && !item.key.includes('password')) {
        map[item.key] = item.value
      }
    }
    if (!map.ai_provider) map.ai_provider = 'smart'

    res.statusCode = 200
    return res.end(JSON.stringify(map))
  }

  // 2. UPDATE SETTINGS
  if (req.method === 'POST' || req.method === 'PUT') {
    const rawBody = await parseJsonBody(req)
    const parseResult = SettingsSchema.safeParse(rawBody)
    if (!parseResult.success) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'validation_error', message: parseResult.error.errors[0]?.message }))
    }

    const { ai_provider } = parseResult.data
    await db.prepare('INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)')
      .bind('ai_provider', ai_provider).run()

    await logActivity('update_settings', 'settings', null, `تحديث إعدادات الذكاء الاصطناعي: ${ai_provider}`, session.name, session.role, session.id)

    res.statusCode = 200
    return res.end(JSON.stringify({ ok: true, ai_provider }))
  }

  res.statusCode = 405
  return res.end(JSON.stringify({ error: 'method_not_allowed' }))
}
