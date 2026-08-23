// ============================================================================
// CV-ATS Template Engine Interface
// ============================================================================

export interface TemplateInfo {
  id: string
  nameAr: string
  nameEn: string
  category: 'ats' | 'modern' | 'executive' | 'creative' | 'canva'
  badge?: string
}

export const TEMPLATES: TemplateInfo[] = [
  { id: 'ats1', nameAr: 'ATS كلاسيكي قياسي', nameEn: 'ATS Classic Clean', category: 'ats', badge: 'ATS 100%' },
  { id: 'ats2', nameAr: 'ATS بخطوط أفقية ناعمة', nameEn: 'ATS Modern Minimal', category: 'ats', badge: 'ATS 99%' },
  { id: 'ats3', nameAr: 'ATS عمودين جانبي', nameEn: 'ATS Split Sidebar', category: 'ats', badge: 'ATS 98%' },
  { id: 'corporate', nameAr: 'الشركات القيادية', nameEn: 'Corporate Executive', category: 'executive', badge: 'تنفيذي' },
  { id: 'executive', nameAr: 'المدراء والتنفيذيين', nameEn: 'Executive Board', category: 'executive', badge: 'VIP' },
  { id: 'modern', nameAr: 'عصري ملون أنيق', nameEn: 'Modern Indigo Accent', category: 'modern', badge: 'شائع' },
  { id: 'creative', nameAr: 'إبداعي للمصممين والتقنيين', nameEn: 'Creative Emerald Portfolio', category: 'creative', badge: 'إبداعي' },
  { id: 'elegant', nameAr: 'أنيق بلمسات داكنة', nameEn: 'Elegant Slate Minimal', category: 'modern' },
  { id: 'blue', nameAr: 'أزرق احترافي رسمي', nameEn: 'Professional Sapphire', category: 'modern' },
  { id: 'green', nameAr: 'أخضر زمردي راقي', nameEn: 'Emerald Horizon', category: 'modern' },
  { id: 'navy', nameAr: 'كحلي مالي وإداري', nameEn: 'Navy Classic Financial', category: 'executive' },
  { id: 'academic', nameAr: 'أكاديمي للجامعات والباحثين', nameEn: 'Academic & Research CV', category: 'executive' },
  { id: 'healthcare', nameAr: 'صحي وطبي للكوادر الصحية', nameEn: 'Healthcare & Medical', category: 'modern' },
  { id: 'engineering', nameAr: 'هندسي وتقني معتمد', nameEn: 'Technical & Engineering', category: 'ats', badge: 'هندسي' },
  { id: 'canva_minimal_gold', nameAr: 'كانفا الفاخر بلمسات ذهبية', nameEn: 'Canva Luxury Gold Split', category: 'canva', badge: 'كانفا VIP' },
  { id: 'canva_framed_beige', nameAr: 'كانفا الشبكي بيج مع إطار', nameEn: 'Canva Framed Beige Grid', category: 'canva', badge: 'جديد' },
  { id: 'canva_sage_green', nameAr: 'كانفا الأخضر الهادئ مع بنر', nameEn: 'Canva Sage Green Banner', category: 'canva', badge: 'جديد' }
]

export function renderTemplate(templateId: string, data: any, cust: any = {}, lang: 'ar' | 'en' | 'bilingual' = 'ar'): string {
  if (typeof window !== 'undefined' && (window as any).renderTemplate) {
    return (window as any).renderTemplate(templateId, data, cust, lang)
  }
  return `<div class="cv-page p-8 font-sans">
    <h1 class="text-2xl font-bold">${data?.personal?.nameAr || data?.personal?.nameEn || 'السيرة الذاتية'}</h1>
    <p class="text-gray-600">${data?.personal?.titleAr || data?.personal?.titleEn || ''}</p>
  </div>`
}
