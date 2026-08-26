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

export async function renderPdfFromHtml(html: string): Promise<Uint8Array> {
  const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH ||
    (process.platform === 'win32'
      ? (process.env['PROGRAMFILES'] ? `${process.env['PROGRAMFILES']}\\Google\\Chrome\\Application\\chrome.exe` : 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
      : '/usr/bin/chromium')

  const browser = await puppeteer.launch({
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

  try {
    const page = await browser.newPage()
    await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 2 })

    // 1. Inject complete CSS and Google Fonts stylesheets directly inside HTML
    const templatesCss = getTemplatesCss()
    const stylesCss = getStylesCss()

    const inlineOverrides = `
      <style>
        ${stylesCss}
        ${templatesCss}
        
        * {
          box-sizing: border-box !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact !important;
        }

        @page {
          size: A4 portrait;
          margin: 0 !important;
        }

        html, body {
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          color: #0f172a !important;
          font-family: 'Cairo', 'Inter', 'Tajawal', sans-serif;
          width: 210mm !important;
          min-height: 297mm !important;
          overflow: visible !important;
        }

        .cv-page, .cv-merged-bilingual-page, [class*="cv-"] {
          width: 210mm !important;
          min-height: 297mm !important;
          box-sizing: border-box !important;
          overflow: visible !important;
          margin: 0 auto !important;
          box-shadow: none !important;
          border: none !important;
          transform: none !important;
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

    // 2. Set content fast with domcontentloaded
    try {
      await page.setContent(fullHtml, { waitUntil: 'domcontentloaded', timeout: 10000 })
    } catch {
      await page.setContent(fullHtml, { timeout: 10000 })
    }

    // 3. Emulate screen media type
    await page.emulateMediaType('screen')

    // 4. Ensure fonts are fully loaded
    try {
      await page.evaluateHandle('document.fonts.ready')
    } catch {}

    // 5. Smart 1-Page Auto-fit
    try {
      await page.evaluate(() => {
        const pageEl = document.querySelector('.cv-page, .cv-merged-bilingual-page, [class*="cv-"]') as HTMLElement | null;
        if (pageEl) {
          const scrollH = pageEl.scrollHeight;
          if (scrollH > 1122) {
            const scale = Math.max(0.80, 1118 / scrollH);
            pageEl.style.transform = `scale(${scale})`;
            pageEl.style.transformOrigin = 'top center';
          }
        }
      });
    } catch {}

    // 6. Generate EXACT 1-Page Vector PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      pageRanges: '1',
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' }
    })

    return new Uint8Array(pdfBuffer)
  } finally {
    await browser.close()
  }
}
