import { applySecurityHeaders } from '../_lib/security.js'

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  res.statusCode = 200
  res.setHeader('Content-Type', 'application/json')
  return res.end(JSON.stringify({
    status: 'healthy',
    service: 'CV-ATS Serverless Backend',
    timestamp: new Date().toISOString(),
    version: '2.0.0-security-hardened'
  }))
}
