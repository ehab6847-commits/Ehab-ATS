import { applySecurityHeaders, authenticateRequest, checkRateLimit, getClientIP, parseJsonBody, logActivity } from './_lib/security.ts'
import { getDatabase } from './_lib/db.ts'
import { AISchema } from '../shared/validation.ts'
import {
  generateResumeFromSmartEngine,
  handleSmartAssist,
  generateCoverLetterFromSmartEngine
} from '../src/aiEngine.ts'

async function callDeepSeek(apiKey: string, system: string, prompt: string): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)
  try {
    const res = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 4000
      }),
      signal: controller.signal
    })
    if (!res.ok) throw new Error(`DeepSeek ${res.status}`)
    const j: any = await res.json()
    return j.choices?.[0]?.message?.content || ''
  } finally {
    clearTimeout(timer)
  }
}

async function callGemini(apiKey: string, system: string, prompt: string): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 4000 }
      }),
      signal: controller.signal
    })
    if (!res.ok) throw new Error(`Gemini ${res.status}`)
    const j: any = await res.json()
    return j.candidates?.[0]?.content?.parts?.[0]?.text || ''
  } finally {
    clearTimeout(timer)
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
  if (!checkRateLimit(`ai_${ip}`, 15, 60 * 1000)) {
    res.statusCode = 429
    return res.end(JSON.stringify({ error: 'rate_limited', message: 'تجاوزت الحد المسموح من طلبات الذكاء الاصطناعي. يرجى الانتظار دقيقة.' }))
  }

  const rawBody = await parseJsonBody(req)
  const parseResult = AISchema.safeParse(rawBody)
  if (!parseResult.success) {
    res.statusCode = 400
    return res.end(JSON.stringify({ error: 'validation_error', message: parseResult.error.errors[0]?.message }))
  }

  const { prompt, task, language, provider, system, resume_id } = parseResult.data
  const systemPrompt = system || 'أنت خبير صياغة وكتابة سير ذاتية احترافية لأنظمة ATS في السوق السعودي والخليجي.'

  const dsKey = process.env.AI_PROVIDER_API_KEY || process.env.DEEPSEEK_API_KEY
  const gmKey = process.env.GEMINI_API_KEY

  let text = ''
  let used = ''

  if (provider === 'deepseek' && dsKey) {
    try {
      text = await callDeepSeek(dsKey, systemPrompt, prompt)
      used = 'DeepSeek Cloud AI'
    } catch {}
  } else if (provider === 'gemini' && gmKey) {
    try {
      text = await callGemini(gmKey, systemPrompt, prompt)
      used = 'Gemini Cloud AI'
    } catch {}
  }

  // Internal Smart Engine Fallback (100% Autonomous & Reliable)
  if (!text) {
    const lang = language || (prompt.toLowerCase().includes('english') ? 'en' : 'ar')

    if (task === 'full_resume') {
      const jobMatch = prompt.match(/لوظيفة:\s*"([^"]+)"/) || prompt.match(/position:\s*"([^"]+)"/) || prompt.match(/لوظيفة:\s*([^\n\.]+)/)
      const job = jobMatch ? jobMatch[1].trim() : 'أخصائي'
      text = generateResumeFromSmartEngine(job, prompt, lang)
      used = 'المحرك الذكي الداخلي ⚡'
    } else if (task?.startsWith('assist_')) {
      const action = task.replace('assist_', '')
      text = handleSmartAssist(action, prompt, resume_id)
      used = 'المحرك الذكي الداخلي ⚡'
    } else if (task === 'cover_letter') {
      const nameMatch = prompt.match(/للمتقدم "([^"]+)"/) || prompt.match(/for "([^"]+)"/)
      const jobMatch = prompt.match(/لوظيفة "([^"]+)"/) || prompt.match(/applying for "([^"]+)"/)
      const name = nameMatch ? nameMatch[1] : 'المتقدم'
      const job = jobMatch ? jobMatch[1] : 'الوظيفة'
      text = generateCoverLetterFromSmartEngine(name, job, '', '', lang)
      used = 'المحرك الذكي الداخلي ⚡'
    } else {
      text = generateResumeFromSmartEngine('أخصائي', prompt, lang)
      used = 'المحرك الذكي الداخلي ⚡'
    }
  }

  const db = getDatabase()
  try {
    await db.prepare('INSERT INTO ai_history (provider,task,prompt,response,resume_id) VALUES (?,?,?,?,?)')
      .bind(used, task, prompt.slice(0, 1000), text.slice(0, 10000), resume_id || null).run()
    await logActivity('ai_generate', 'ai', resume_id || null, `توليد ذكاء اصطناعي (${task})`, session.name, session.role, session.id)
  } catch {}

  res.statusCode = 200
  return res.end(JSON.stringify({ text, provider: used }))
}
