import fs from 'fs'
import path from 'path'
import puppeteer from 'puppeteer-core'

export interface PDFExportRequest {
  html: string
  title?: string
}

let cachedTemplatesCss = ''
function getTemplatesCss(): string {
  if (cachedTemplatesCss) return cachedTemplatesCss
  try {
    const candidates = [
      path.resolve(process.cwd(), 'public', 'static', 'templates.css'),
      path.resolve(process.cwd(), 'dist', 'static', 'templates.css'),
      path.resolve(process.cwd(), 'frontend', 'public', 'static', 'templates.css')
    ]
    for (const p of candidates) {
      if (fs.existsSync(p)) {
        cachedTemplatesCss = fs.readFileSync(p, 'utf-8')
        break
      }
    }
  } catch (err) {
    console.error('Failed to read templates.css:', err)
  }
  return cachedTemplatesCss
}

let cachedStylesCss = ''
function getStylesCss(): string {
  if (cachedStylesCss) return cachedStylesCss
  try {
    const candidates = [
      path.resolve(process.cwd(), 'public', 'static', 'styles.css'),
      path.resolve(process.cwd(), 'dist', 'static', 'styles.css'),
      path.resolve(process.cwd(), 'frontend', 'public', 'static', 'styles.css')
    ]
    for (const p of candidates) {
      if (fs.existsSync(p)) {
        cachedStylesCss = fs.readFileSync(p, 'utf-8')
        break
      }
    }
  } catch (err) {
    console.error('Failed to read styles.css:', err)
  }
  return cachedStylesCss
}

let browserInstance: puppeteer.Browser | null = null

async function getBrowser(): Promise<puppeteer.Browser> {
  if (browserInstance && browserInstance.connected) {
    return browserInstance
  }

  const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH ||
    (process.platform === 'win32'
      ? (process.env['PROGRAMFILES'] ? `${process.env['PROGRAMFILES']}\\Google\\Chrome\\Application\\chrome.exe` : 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
      : '/usr/bin/chromium')

  browserInstance = await puppeteer.launch({
    headless: true,
    executablePath,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--font-render-hinting=none'
    ]
  })

  browserInstance.on('disconnected', () => {
    browserInstance = null
  })

  return browserInstance
}

export async function closeBrowser(): Promise<void> {
  if (browserInstance) {
    await browserInstance.close()
    browserInstance = null
  }
}

export async function renderPdfFromHtml(html: string): Promise<Uint8Array> {
  const browser = await getBrowser()
  const page = await browser.newPage()

  try {
    await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 2 })

    // 1. Inject complete CSS directly inside HTML
    const templatesCss = getTemplatesCss()
    const stylesCss = getStylesCss()

    const inlineOverrides = `
      <style>
        ${stylesCss}
        ${templatesCss}
        
        @page {
          size: A4 portrait;
          margin: 0;
        }

        html, body {
          width: 210mm;
          min-width: 210mm;
          margin: 0 !important;
          padding: 0 !important;
          overflow: visible !important;
          background: #ffffff !important;
          color: #0f172a !important;
          font-family: 'Cairo', 'Inter', 'Tajawal', sans-serif;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }

        [data-pdf-root="true"], .cv-page, .cv-merged-bilingual-page {
          width: 210mm !important;
          min-height: 297mm !important;
          height: auto !important;
          max-height: none !important;
          margin: 0 !important;
          overflow: visible !important;
          transform: none !important;
          box-shadow: none !important;
          border: none !important;
        }

        .cv-contact, .cv-merged-contact-box {
          display: flex !important;
          flex-direction: row !important;
          flex-wrap: nowrap !important;
          justify-content: space-around !important;
          align-items: center !important;
        }

        .cv-contact span, .cv-contact a, .cv-merged-contact-box span, .cv-merged-contact-box a {
          display: inline-flex !important;
          align-items: center !important;
          white-space: nowrap !important;
        }

        @media print {
          .no-print, .editor-toolbar, .preview-controls, button, textarea, input {
            display: none !important;
          }
          .cv-section, .cv-item, .cv-merged-section-block {
            break-inside: avoid;
          }
        }
      </style>
    `

    let fullHtml = html
    if (!fullHtml.includes('<!DOCTYPE html>')) {
      fullHtml = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"></head><body>${fullHtml}</body></html>`
    }

    // Insert stylesheets before </head>
    if (fullHtml.includes('</head>')) {
      fullHtml = fullHtml.replace('</head>', `${inlineOverrides}</head>`)
    } else {
      fullHtml = inlineOverrides + fullHtml
    }

    // 2. Set content with domcontentloaded & 30s timeout
    await page.setContent(fullHtml, {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    })

    // 3. Emulate screen media type to preserve exact preview styling
    await page.emulateMediaType('screen')

    // 4. Ensure fonts are fully loaded
    try {
      await page.evaluateHandle('document.fonts.ready')
    } catch {}

    // 5. Ensure all images are loaded and decoded, then force layout recalculation
    await page.evaluate(async () => {
      const images = Array.from(document.images)
      await Promise.all(images.map(async (img) => {
        if (!img.complete) {
          await new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true })
            img.addEventListener('error', () => resolve(), { once: true })
          })
        }
        if (img.decode) {
          try { await img.decode() } catch {}
        }
      }))
      void document.body.offsetHeight
    })

    // 6. Generate True Vector PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false,
      margin: {
        top: '0mm',
        right: '0mm',
        bottom: '0mm',
        left: '0mm'
      }
    })

    return new Uint8Array(pdfBuffer)
  } finally {
    await page.close()
  }
}
