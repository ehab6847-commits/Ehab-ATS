import fs from 'node:fs'
import { JSDOM } from 'jsdom'

// Test if JSDOM is available
console.log('Testing browser simulation...')
try {
  const html = fs.readFileSync('public/index.html', 'utf8')
  console.log('HTML read successfully, size:', html.length)
} catch (e) {
  console.error(e)
}
