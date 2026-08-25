import puppeteer from 'puppeteer-core'

export interface PDFExportRequest {
  html: string
  title?: string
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

    // Set full HTML content with domcontentloaded
    await page.setContent(html, {
      waitUntil: 'domcontentloaded',
      timeout: 15000
    })

    // Emulate screen media to ensure exact preview matching without print degradation
    await page.emulateMediaType('screen')

    // Ensure all Arabic fonts (Cairo, Tajawal, etc.) are completely loaded
    try {
      await page.evaluate(async () => {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready
        }
      })
    } catch {}

    // Generate Vector ATS-Compliant PDF with exact A4 dimensions
    const pdfBuffer = await page.pdf({
      format: 'A4',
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
