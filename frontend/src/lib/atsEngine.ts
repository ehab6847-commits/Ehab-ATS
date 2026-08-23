// ============================================================================
// ATS Scoring and Keyword Analysis Engine
// ============================================================================

export interface ATSCheckResult {
  score: number
  checks: Array<{ label: string; ok: boolean; weight: number; got: number }>
  suggestions: string[]
}

export function analyzeATS(data: any, language: 'ar' | 'en' | 'bilingual' = 'ar', jobDescription = ''): ATSCheckResult {
  if (typeof window !== 'undefined' && (window as any).analyzeATS) {
    return (window as any).analyzeATS(data, language, jobDescription)
  }

  const p = data?.personal || {}
  const sections = data?.sections || []
  const checks: Array<{ label: string; ok: boolean; weight: number; got: number }> = []
  const suggestions: string[] = []

  let contactScore = 0
  if (p.nameAr || p.nameEn || p.fullName) contactScore += 10
  else suggestions.push('أضف الاسم الكامل')

  if (p.email) contactScore += 5
  else suggestions.push('أضف البريد الإلكتروني')

  if (p.phone) contactScore += 5
  else suggestions.push('أضف رقم الجوال')

  checks.push({ label: 'بيانات التواصل', ok: contactScore >= 15, weight: 20, got: contactScore })

  const hasExp = sections.some((s: any) => s.type === 'experience' && s.visible !== false)
  checks.push({ label: 'الخبرات المهنية', ok: hasExp, weight: 30, got: hasExp ? 30 : 0 })
  if (!hasExp) suggestions.push('أضف قسم الخبرات العملية مع صياغة إنجازات كمية')

  const hasEdu = sections.some((s: any) => s.type === 'education' && s.visible !== false)
  checks.push({ label: 'المؤهل التعليمي', ok: hasEdu, weight: 25, got: hasEdu ? 25 : 0 })
  if (!hasEdu) suggestions.push('أضف قسم التعليم والجامعة والتخصص')

  const hasSkills = sections.some((s: any) => s.type === 'skills' && s.visible !== false)
  checks.push({ label: 'المهارات التقنية والشخصية', ok: hasSkills, weight: 25, got: hasSkills ? 25 : 0 })
  if (!hasSkills) suggestions.push('أضف المهارات والكلمات المفتاحية للوظيفة')

  const totalScore = checks.reduce((sum, c) => sum + c.got, 0)
  return {
    score: totalScore,
    checks,
    suggestions
  }
}
