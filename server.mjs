import { serve } from '@hono/node-server'
import app from './src/index.ts'
import fs from 'node:fs'
import path from 'node:path'

const PORT = parseInt(process.env.PORT || '3000', 10)
const HOST = '0.0.0.0'

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8'
}

function findStaticFile(urlPath) {
  const cleanPath = urlPath.split('?')[0].replace(/^\/+/, '')
  if (!cleanPath) return null

  const candidates = [
    path.resolve('./public', cleanPath),
    path.resolve('./public/static', cleanPath),
    path.resolve('./dist', cleanPath),
    path.resolve('./dist/static', cleanPath)
  ]

  if (cleanPath.startsWith('static/')) {
    const sub = cleanPath.slice(7)
    candidates.push(path.resolve('./public/static', sub))
    candidates.push(path.resolve('./public', sub))
    candidates.push(path.resolve('./dist/static', sub))
    candidates.push(path.resolve('./dist', sub))
  }

  for (const p of candidates) {
    if (fs.existsSync(p)) {
      try {
        if (fs.statSync(p).isFile()) return p
      } catch (e) {}
    }
  }
  return null
}

// Static files and SPA routing middleware
app.use('*', async (c, next) => {
  const url = new URL(c.req.url)
  const pathname = url.pathname

  if (pathname.startsWith('/api/') || pathname === '/healthz') {
    return next()
  }

  const filePath = findStaticFile(pathname)
  if (filePath) {
    const ext = path.extname(filePath).toLowerCase()
    const mime = MIME_TYPES[ext] || 'application/octet-stream'
    const data = fs.readFileSync(filePath)
    return new Response(data, {
      status: 200,
      headers: {
        'Content-Type': mime,
        'Cache-Control': (ext === '.html' || ext === '.js' || ext === '.css') ? 'no-cache, no-store, must-revalidate' : 'public, max-age=86400'
      }
    })
  }

  // SPA fallback for root and client routes
  if (pathname === '/' || !pathname.includes('.')) {
    const indexDist = path.resolve('./dist/index.html')
    if (fs.existsSync(indexDist)) {
      return new Response(fs.readFileSync(indexDist), {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      })
    }
    const indexPub = path.resolve('./public/index.html')
    if (fs.existsSync(indexPub)) {
      return new Response(fs.readFileSync(indexPub), {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      })
    }
  }

  return next()
})

console.log(`🚀 CV-ATS Production Server listening on http://${HOST}:${PORT}`)
serve({
  fetch: app.fetch,
  port: PORT,
  hostname: HOST
})
