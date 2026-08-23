import { applySecurityHeaders, authenticateRequest } from '../_lib/security.js'
import { getDatabase } from '../_lib/db.js'

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  res.setHeader('Content-Type', 'application/json')
  const session = await authenticateRequest(req, res)
  if (!session) return

  const db = getDatabase()
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)

  if (req.method === 'GET') {
    if (url.pathname.includes('stats') || url.searchParams.get('action') === 'stats') {
      const resumes = await db.prepare('SELECT id, status, is_favorite FROM resumes').all()
      const clients = await db.prepare('SELECT id FROM clients').all()
      const list = resumes.results || []
      const clist = clients.results || []
      res.statusCode = 200
      return res.end(JSON.stringify({
        clients: clist.length,
        resumes: list.length,
        drafts: list.filter((r: any) => r.status === 'draft').length,
        finals: list.filter((r: any) => r.status === 'final').length,
        favorites: list.filter((r: any) => r.is_favorite).length,
        ai_calls: 0,
        recent: []
      }))
    }

    const list = await db.prepare('SELECT id, action, entity, entity_id, details, user_name, user_role, created_at FROM activity_log ORDER BY id DESC').all()
    res.statusCode = 200
    return res.end(JSON.stringify(list.results || []))
  }

  res.statusCode = 405
  return res.end(JSON.stringify({ error: 'method_not_allowed' }))
}
