import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import app from './src/index.ts'
import fs from 'node:fs'
import path from 'node:path'

const PORT = parseInt(process.env.PORT || '3000', 10)
const HOST = '0.0.0.0'

// Static files routing from dist folder
app.use('/static/*', serveStatic({ root: './dist' }))
app.use('/assets/*', serveStatic({ root: './dist' }))
app.use('/manifest.json', serveStatic({ root: './dist' }))
app.use('/sw.js', serveStatic({ root: './dist' }))
app.use('/favicon.png', serveStatic({ root: './dist' }))

// SPA fallback for non-API web requests
app.get('*', (c) => {
  const url = new URL(c.req.url)
  if (url.pathname.startsWith('/api/')) {
    return c.notFound()
  }
  const indexPath = path.resolve('./dist/index.html')
  if (fs.existsSync(indexPath)) {
    return c.html(fs.readFileSync(indexPath, 'utf8'))
  }
  const publicIndex = path.resolve('./public/index.html')
  if (fs.existsSync(publicIndex)) {
    return c.html(fs.readFileSync(publicIndex, 'utf8'))
  }
  return c.text('CV-ATS Production Server Running', 200)
})

console.log(`🚀 CV-ATS Production Server listening on http://${HOST}:${PORT}`)
serve({
  fetch: app.fetch,
  port: PORT,
  hostname: HOST
})
