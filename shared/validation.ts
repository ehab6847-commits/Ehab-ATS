import { z } from 'zod'

// ============================================================================
// Input Sanitization Utilities (XSS, Path Traversal, Injection Defense)
// ============================================================================

export function sanitizeString(val: unknown, maxLength = 1000): string {
  if (val == null) return ''
  const str = String(val).trim()
  return str
    .replace(/[<>]/g, '') // Strip angle brackets to prevent HTML/script injection
    .replace(/\0/g, '') // Strip null bytes
    .slice(0, maxLength)
}

export function sanitizePath(input: string): string {
  return input.replace(/\.\./g, '').replace(/[\/\\\0]/g, '')
}

// ============================================================================
// Zod Validation Schemas
// ============================================================================

export const LoginSchema = z.object({
  key: z
    .string({ required_error: 'مفتاح الدخول مطلوب' })
    .trim()
    .min(6, 'مفتاح الدخول يجب ألا يقل عن 6 أحرف')
    .max(128, 'مفتاح الدخول طويل جداً')
})

export const SpecialistCreateSchema = z.object({
  name: z.string().trim().min(2, 'الاسم مطلوب').max(100),
  email: z.string().trim().email('صيغة البريد غير صحيحة').or(z.literal('')).optional(),
  phone: z.string().trim().max(30).optional(),
  role: z.enum(['super_admin', 'specialist']).default('specialist')
})

export const SpecialistStatusSchema = z.object({
  status: z.enum(['active', 'suspended'])
})

export const ClientSchema = z.object({
  name: z.string().trim().min(1, 'اسم العميل مطلوب').max(100),
  phone: z.string().trim().max(30).optional().default(''),
  email: z.string().trim().max(100).optional().default(''),
  city: z.string().trim().max(50).optional().default(''),
  university: z.string().trim().max(100).optional().default(''),
  major: z.string().trim().max(100).optional().default(''),
  job_target: z.string().trim().max(100).optional().default(''),
  target_job: z.string().trim().max(100).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
  tags: z.union([z.array(z.string().max(30)), z.string().max(500)]).optional().default([]),
  logo_url: z.string().trim().max(500).optional().default('')
})

export const ResumeSchema = z.object({
  client_id: z.number().nullable().optional(),
  title: z.string().trim().min(1, 'عنوان السيرة مطلوب').max(150).default('سيرة ذاتية جديدة'),
  target_job: z.string().trim().max(100).optional().default(''),
  template: z.string().trim().max(50).optional().default('ats1'),
  template_id: z.string().trim().max(50).optional().default('ats-classic'),
  color_theme: z.string().trim().max(50).optional().default('#1e3a8a'),
  language: z.enum(['ar', 'en', 'bilingual']).default('ar'),
  data: z.union([z.record(z.any()), z.string()]).default({}),
  customization: z.union([z.record(z.any()), z.string()]).default({}),
  status: z.enum(['draft', 'final', 'archived']).default('draft'),
  is_favorite: z.union([z.number(), z.boolean()]).optional().default(0),
  ats_score: z.number().min(0).max(100).optional().default(0),
  save_version: z.boolean().optional().default(false),
  version_note: z.string().max(200).optional().default('')
})

export const AISchema = z.object({
  task: z.string().min(1).max(50),
  prompt: z.string().min(1, 'نص الطلب مطلوب').max(15000),
  language: z.enum(['ar', 'en', 'bilingual']).optional().default('ar'),
  resume_id: z.number().nullable().optional()
})

export const SettingsSchema = z.object({
  ai_provider: z.enum(['smart', 'deepseek', 'gemini']).default('smart')
})

export const CoverLetterSchema = z.object({
  client_id: z.number().nullable().optional(),
  resume_id: z.number().nullable().optional(),
  title: z.string().trim().min(1, 'عنوان الخطاب مطلوب').max(150),
  language: z.enum(['ar', 'en']).default('ar'),
  content: z.string().min(10, 'محتوى الخطاب مطلوب').max(10000)
})
