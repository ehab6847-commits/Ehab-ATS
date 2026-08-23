import { applySecurityHeaders, authenticateRequest } from './_lib/security.js'
import { getDatabase } from './_lib/db.js'

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  res.setHeader('Content-Type', 'application/json')
  // Super Admin RBAC enforcement
  const session = await authenticateRequest(req, res, 'super_admin')
  if (!session) return

  const db = getDatabase()

  if (req.method === 'GET') {
    const list = await db.prepare('SELECT id, action, entity, entity_id, details, user_name, user_role, created_at FROM activity_log ORDER BY id DESC').all()
    res.statusCode = 200
    return res.end(JSON.stringify(list.results || []))
  }

  res.statusCode = 405
  return res.end(JSON.stringify({ error: 'method_not_allowed' }))
}
