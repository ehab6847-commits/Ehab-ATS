import { applySecurityHeaders, authenticateRequest, checkRateLimit, getClientIP, parseJsonBody, logActivity } from '../_lib/security.js'
import { getDatabase } from '../_lib/db.js'
import { AISchema } from '../../shared/validation.js'
import {
  generateResumeFromSmartEngine,
  handleSmartAssist,
  generateCoverLetterFromSmartEngine
} from '../../src/aiEngine.js'

async function callDeepSeek(apiKey: string, system: string, prompt: string): Promise<string> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 20000)

  try {
    const res = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: prompt }
        ],
        temperature: 0.2
      }),
      signal: controller.signal
    })

    if (!res.ok) throw new Error(`DeepSeek API error: ${res.status}`)
    const data: any = await res.json()
    return data.choices?.[0]?.message?.content || ''
  } finally {
    clearTimeout(timeoutId)
  }
}

async function callGemini(apiKey: string, system: string, prompt: string): Promise<string> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 20000)

  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          { role: 'user', parts: [{ text: `${system}\n\n${prompt}` }] }
        ]
      }),
      signal: controller.signal
    })

    if (!res.ok) throw new Error(`Gemini API error: ${res.status}`)
    const data: any = await res.json()
    return data.candidates?.[0]?.content?.parts?.[0]?.text || ''
  } finally {
    clearTimeout(timeoutId)
  }
}

export default async function handler(req: any, res: any) {
  if (applySecurityHeaders(req, res)) return

  res.setHeader('Content-Type', 'application/json')
  const session = await authenticateRequest(req, res)
  if (!session) return

  if (req.method !== 'POST') {
    res.statusCode = 405
    return res.end(JSON.stringify({ error: 'method_not_allowed' }))
  }

  const ip = getClientIP(req)
  const rateLimit = checkRateLimit(`ai_${session.id}_${ip}`, 20, 60000)
  if (!rateLimit.allowed) {
    res.statusCode = 429
    return res.end(JSON.stringify({
      error: 'rate_limit_exceeded',
      message: `تم تجاوز حد طلبات الذكاء الاصطناعي. يرجى الانتظار ${rateLimit.resetIn} ثانية.`
    }))
  }

  const rawBody = await parseJsonBody(req)
  const parseResult = AISchema.safeParse(rawBody)

  if (!parseResult.success) {
    res.statusCode = 400
    return res.end(JSON.stringify({
      error: 'validation_error',
      message: parseResult.error.errors[0]?.message || 'بيانات الطلب غير صالحة'
    }))
  }

  const { task, prompt, language, resume_id } = parseResult.data
  const systemPrompt = 'أنت خبير محترف في إعداد وفحص وتطوير السير الذاتية باللغتين العربية والإنجليزية وفق أعلى معايير أنظمة تتبع المتقدمين ATS.'

  let text = ''
  let used = 'المحرك الذكي الداخلي'

  const dsKey = process.env.DEEPSEEK_API_KEY
  const gmKey = process.env.GEMINI_API_KEY

  if (dsKey && dsKey.startsWith('sk-')) {
    try {
      text = await callDeepSeek(dsKey, systemPrompt, prompt)
      used = 'DeepSeek Cloud AI'
    } catch {}
  }

  if (!text && gmKey && gmKey.length > 20) {
    try {
      text = await callGemini(gmKey, systemPrompt, prompt)
      used = 'Gemini Cloud AI'
    } catch {}
  }

  // Internal Smart Engine Fallback (100% Autonomous & Reliable)
  if (!text) {
    const lang = language || (prompt.toLowerCase().includes('english') ? 'en' : 'ar')

    if (task === 'full_resume' || task === 'literal_parse') {
      text = generateResumeFromSmartEngine(prompt, prompt, lang)
      used = 'المحرك الذكي الداخلي ⚡'
    } else if (task?.startsWith('assist_')) {
      const action = task.replace('assist_', '')
      text = handleSmartAssist(action, prompt)
      used = 'المحرك الذكي الداخلي ⚡'
    } else if (task === 'cover_letter') {
      const nameMatch = prompt.match(/للمتقدم "([^"]+)"/) || prompt.match(/for "([^"]+)"/)
      const jobMatch = prompt.match(/لوظيفة "([^"]+)"/) || prompt.match(/applying for "([^"]+)"/)
      const name = nameMatch ? nameMatch[1] : 'المتقدم'
      const job = jobMatch ? jobMatch[1] : 'الوظيفة'
      text = generateCoverLetterFromSmartEngine(name, job, '', '', lang)
      used = 'المحرك الذكي الداخلي ⚡'
    } else {
      text = generateResumeFromSmartEngine(prompt, prompt, lang)
      used = 'المحرك الذكي الداخلي ⚡'
    }
  }

  const db = getDatabase()
  try {
    await db.prepare('INSERT INTO ai_history (provider,task,prompt,response,resume_id) VALUES (?,?,?,?,?)')
      .bind(used, task, prompt.slice(0, 1000), text.slice(0, 10000), resume_id || null).run()
    await logActivity('ai_generate', 'ai', resume_id || null, `توليد ذكاء اصطناعي (${task}) عبر: ${used}`, session.name, session.role, session.id)
  } catch {}

  res.statusCode = 200
  return res.end(JSON.stringify({
    provider: used,
    text,
    task
  }))
}
