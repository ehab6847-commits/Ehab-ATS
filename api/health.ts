import { applySecurityHeaders } from './_lib/security.ts'

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  res.setHeader('Content-Type', 'application/json')
  res.statusCode = 200
  return res.end(JSON.stringify({
    status: 'healthy',
    service: 'CV-ATS Serverless Backend',
    timestamp: new Date().toISOString(),
    version: '2.0.0-security-hardened'
  }))
}
