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
      path.join(process.cwd(), 'public', 'static', 'templates.css'),
      path.join(process.cwd(), 'dist', 'static', 'templates.css'),
      path.join(__dirname, '..', 'public', 'static', 'templates.css')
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

    // Inline templates.css and robust fonts directly into HTML
    const templatesCss = getTemplatesCss()
    let processedHtml = html
    if (templatesCss) {
      processedHtml = processedHtml.replace(
        /<link[^>]*href=["'][^"']*templates\.css[^"']*["'][^>]*>/gi,
        `<style>${templatesCss}</style>`
      )
      if (!processedHtml.includes(templatesCss.slice(0, 40))) {
        processedHtml = processedHtml.replace('</head>', `<style>${templatesCss}</style></head>`)
      }
    }

    // Set full HTML content with domcontentloaded
    await page.setContent(processedHtml, {
      waitUntil: 'domcontentloaded',
      timeout: 15000
    })

    // Emulate screen media to ensure exact preview matching without print degradation
    await page.emulateMediaType('screen')

    // Ensure all Arabic fonts are loaded and enforce strict single page dimensions
    try {
      await page.evaluate(async () => {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }

        // Smart single-page fit auto-scaler
        const pageEl = document.querySelector('.cv-page, .cv-merged-bilingual-page, body > div') as HTMLElement | null;
        if (pageEl) {
          pageEl.style.margin = '0 auto';
          pageEl.style.boxSizing = 'border-box';
          const scrollH = pageEl.scrollHeight || document.body.scrollHeight;
          if (scrollH > 1122) {
            const scaleFactor = Math.max(0.82, 1118 / scrollH);
            pageEl.style.transform = `scale(${scaleFactor})`;
            pageEl.style.transformOrigin = 'top center';
          }
        }
      });
    } catch {}

    // Generate Vector ATS-Compliant PDF with exact A4 dimensions strictly on 1 page
    const pdfBuffer = await page.pdf({
      format: 'A4',
      pageRanges: '1',
      printBackground: true,
      margin: {
        top: '0px',
        right: '0px',
        bottom: '0px',
        left: '0px'
      },
      preferCSSPageSize: true
    })

    return new Uint8Array(pdfBuffer)
  } finally {
    await browser.close()
  }
}
