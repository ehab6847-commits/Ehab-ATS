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

    const googleFontsLink = `
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Alexandria:wght@300;400;600;700;800;900&family=Almarai:wght@300;400;700;800&family=Amiri:wght@400;700&family=Aref+Ruqaa:wght@400;700&family=Cairo:wght@300;400;600;700;800;900&family=Changa:wght@400;600;700;800&family=El+Messiri:wght@400;600;700&family=Fira+Sans:wght@300;400;500;700&family=IBM+Plex+Sans+Arabic:wght@300;400;600;700&family=Inter:wght@300;400;600;700;800&family=Kufam:wght@400;600;700;800&family=Lateef:wght@400;700&family=Lato:wght@300;400;700;900&family=Lemonada:wght@400;600;700&family=Mada:wght@400;600;700;800&family=Marhey:wght@400;600;700&family=Merriweather:wght@300;400;700;900&family=Montserrat:wght@300;400;600;700;800;900&family=Noto+Kufi+Arabic:wght@400;600;700;800&family=Noto+Sans+Arabic:wght@300;400;600;700;800&family=Open+Sans:wght@300;400;600;700;800&family=Oswald:wght@400;600;700&family=Outfit:wght@300;400;600;700;800&family=Playfair+Display:wght@400;600;700;900&family=Plus+Jakarta+Sans:wght@300;400;600;700;800&family=Poppins:wght@300;400;500;600;700;800&family=Raleway:wght@300;400;600;700;800&family=Readex+Pro:wght@300;400;600;700&family=Reem+Kufi:wght@400;600;700&family=Roboto:wght@300;400;500;700;900&family=Rubik:wght@300;400;500;700;800&family=Scheherazade+New:wght@400;700&family=Space+Grotesk:wght@400;600;700&family=Tajawal:wght@300;400;500;700;800;900&family=Work+Sans:wght@300;400;600;700;800&display=swap" rel="stylesheet">
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    `

    const inlineOverrides = `
      ${googleFontsLink}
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
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }

        .cv-page, [data-pdf-root="true"] {
          font-family: var(--cv-font, var(--cv-font-ar, 'Cairo')), sans-serif !important;
        }
        .cv-page[dir="ltr"], [data-pdf-root="true"][dir="ltr"] {
          font-family: var(--cv-font, var(--cv-font-en, 'Inter')), 'Times New Roman', sans-serif !important;
        }
        .cv-page *, [data-pdf-root="true"] * {
          font-family: inherit;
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
