import { applySecurityHeaders } from './_lib/security.js'
import healthHandler from './_handlers/health.js'
import authHandler from './_handlers/auth.js'
import clientsHandler from './_handlers/clients.js'
import resumesHandler from './_handlers/resumes.js'
import aiHandler from './_handlers/ai.js'
import specialistsHandler from './_handlers/specialists.js'
import settingsHandler from './_handlers/settings.js'
import coverLettersHandler from './_handlers/cover-letters.js'
import activityHandler from './_handlers/activity.js'

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  // Robust URL parsing for Vercel (host header may be undefined in some cases)
  const host = req.headers?.host || req.headers?.['x-forwarded-host'] || 'localhost'
  const rawUrl = req.url || '/'
  let url: URL
  try {
    url = new URL(rawUrl, `https://${host}`)
  } catch {
    url = new URL(rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`, 'https://localhost')
  }

  // Normalize path: strip /api prefix
  const path = url.pathname.replace(/^\/api\/?/, '').toLowerCase().replace(/^\/+/, '')

  if (path.startsWith('health') || path === '') {
    return healthHandler(req, res)
  }
  if (path.startsWith('auth')) {
    return authHandler(req, res)
  }
  if (path.startsWith('clients')) {
    return clientsHandler(req, res)
  }
  if (path.startsWith('resumes') || path.startsWith('public/cv')) {
    return resumesHandler(req, res)
  }
  if (path.startsWith('ai')) {
    return aiHandler(req, res)
  }
  if (path.startsWith('specialists')) {
    return specialistsHandler(req, res)
  }
  if (path.startsWith('settings')) {
    return settingsHandler(req, res)
  }
  if (path.startsWith('cover-letters')) {
    return coverLettersHandler(req, res)
  }
  if (path.startsWith('activity') || path.startsWith('stats') || path.startsWith('ai-history')) {
    return activityHandler(req, res)
  }

  res.statusCode = 404
  res.setHeader('Content-Type', 'application/json')
  return res.end(JSON.stringify({ error: 'not_found', message: `Route /api/${path} not found` }))
}
