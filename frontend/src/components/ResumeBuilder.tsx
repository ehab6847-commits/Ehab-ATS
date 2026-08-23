import React, { useState, useEffect } from 'react'
import { api } from '../lib/apiClient'
import { TEMPLATES, renderTemplate } from '../lib/templates'
import { analyzeATS } from '../lib/atsEngine'
import {
  Save,
  Printer,
  Sparkles,
  ArrowRight,
  Plus,
  Trash2,
  FileText,
  Palette,
  CheckCircle2,
  Share2,
  Loader2
} from 'lucide-react'
import type { Resume, ResumeData } from '../../../shared/types'

interface ResumeBuilderProps {
  resumeId: number | null
  onBack: () => void
}

export const ResumeBuilder: React.FC<ResumeBuilderProps> = ({ resumeId, onBack }) => {
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [title, setTitle] = useState('سيرة ذاتية جديدة')
  const [language, setLanguage] = useState<'ar' | 'en' | 'bilingual'>('ar')
  const [template, setTemplate] = useState('ats1')
  const [status, setStatus] = useState<'draft' | 'final' | 'archived'>('draft')
  const [publicSlug, setPublicSlug] = useState('')

  const [data, setData] = useState<ResumeData>({
    personal: {
      nameAr: '',
      titleAr: '',
      email: '',
      phone: '',
      cityAr: '',
      summaryAr: ''
    },
    sections: [
      {
        id: 's_exp',
        type: 'experience',
        titleAr: 'الخبرات المهنية',
        visible: true,
        items: [
          {
            id: 'exp_1',
            titleAr: 'المسمى الوظيفي',
            subtitleAr: 'اسم الشركة',
            date: '2023 - الآن',
            descriptionAr: 'وصف الإنجازات والمسؤوليات الرئيسية'
          }
        ]
      },
      {
        id: 's_edu',
        type: 'education',
        titleAr: 'المؤهل الأكاديمي والتعليم',
        visible: true,
        items: [
          {
            id: 'edu_1',
            titleAr: 'بكالوريوس',
            subtitleAr: 'اسم الجامعة',
            date: '2019 - 2023'
          }
        ]
      },
      {
        id: 's_skills',
        type: 'skills',
        titleAr: 'المهارات والقدرات',
        visible: true,
        textAr: 'القيادة، إدارة المشاريع، حل المشكلات، العمل الجماعي'
      }
    ]
  })

  const [customization, setCustomization] = useState({
    primaryColor: '#0f172a',
    fontSize: 14
  })

  useEffect(() => {
    if (resumeId) {
      loadResume(resumeId)
    }
  }, [resumeId])

  const loadResume = async (id: number) => {
    setLoading(true)
    try {
      const { data: res } = await api.get(`/resumes?id=${id}`)
      if (res) {
        setTitle(res.title || 'سيرة ذاتية')
        setLanguage(res.language || 'ar')
        setTemplate(res.template || 'ats1')
        setStatus(res.status || 'draft')
        setPublicSlug(res.public_slug || '')
        if (res.data) {
          setData(typeof res.data === 'string' ? JSON.parse(res.data) : res.data)
        }
        if (res.customization) {
          setCustomization(typeof res.customization === 'string' ? JSON.parse(res.customization) : res.customization)
        }
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (isFinal = false) => {
    setSaving(true)
    try {
      const payload = {
        title,
        language,
        template,
        status: isFinal ? 'final' : status,
        data,
        customization,
        ats_score: atsResult.score,
        save_version: true
      }

      if (resumeId) {
        await api.put(`/resumes?id=${resumeId}`, payload)
      } else {
        const { data: created } = await api.post('/resumes', payload)
        if (created?.public_slug) setPublicSlug(created.public_slug)
      }
      alert('تم حفظ السيرة الذاتية بنجاح ✅')
    } catch (e: any) {
      alert(e.response?.data?.message || 'فشل حفظ السيرة')
    } finally {
      setSaving(false)
    }
  }

  const atsResult = analyzeATS(data, language)

  const previewHtml = renderTemplate(template, data, customization, language)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4" dir="rtl">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 p-4 rounded-2xl">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="font-bold text-sm bg-transparent border-b border-transparent hover:border-slate-700 focus:border-sky-400 text-white focus:outline-none px-1"
            />
            <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
              <span>درجة ATS: <strong className="text-emerald-400 font-mono">{atsResult.score}%</strong></span>
              <span>•</span>
              <span className="text-slate-500">{publicSlug ? `الرابط: /cv/${publicSlug}` : 'مسودة جديدة'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 rounded-xl px-3 py-2 focus:outline-none"
          >
            {TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nameAr}
              </option>
            ))}
          </select>

          <button
            onClick={() => window.print()}
            className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl border border-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">طباعة / PDF</span>
          </button>

          <button
            onClick={() => handleSave(false)}
            disabled={saving}
            className="py-2.5 px-4 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>حفظ</span>
          </button>
        </div>
      </div>

      {/* Editor & Preview Split */}
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {/* Editor Form */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-6">
          {/* Personal Info */}
          <div>
            <h3 className="font-bold text-sm text-slate-200 mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-400" />
              البيانات الشخصية والتواصل
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">الاسم الكامل:</label>
                <input
                  type="text"
                  value={data.personal.nameAr || ''}
                  onChange={(e) => setData({ ...data, personal: { ...data.personal, nameAr: e.target.value } })}
                  placeholder="محمد عبدالله"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">المسمى الوظيفي المستهدف:</label>
                <input
                  type="text"
                  value={data.personal.titleAr || ''}
                  onChange={(e) => setData({ ...data, personal: { ...data.personal, titleAr: e.target.value } })}
                  placeholder="مدير مشاريع PMP"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">البريد الإلكتروني:</label>
                <input
                  type="email"
                  value={data.personal.email || ''}
                  onChange={(e) => setData({ ...data, personal: { ...data.personal, email: e.target.value } })}
                  placeholder="example@mail.com"
                  dir="ltr"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">رقم الجوال:</label>
                <input
                  type="text"
                  value={data.personal.phone || ''}
                  onChange={(e) => setData({ ...data, personal: { ...data.personal, phone: e.target.value } })}
                  placeholder="+966501234567"
                  dir="ltr"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="block text-[11px] font-bold text-slate-400 mb-1">الملخص المهني (ATS Summary):</label>
              <textarea
                rows={3}
                value={data.personal.summaryAr || ''}
                onChange={(e) => setData({ ...data, personal: { ...data.personal, summaryAr: e.target.value } })}
                placeholder="نبذة مهنية مركزة توضح الخبرات والمهارات الأساسية..."
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
              />
            </div>
          </div>

          {/* Sections */}
          <div className="space-y-4 pt-4 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-200">أقسام السيرة الذاتية</h3>
            </div>

            {data.sections.map((sec, secIdx) => (
              <div key={sec.id} className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-300">{sec.titleAr}</span>
                </div>

                {sec.type === 'skills' ? (
                  <textarea
                    rows={2}
                    value={sec.textAr || ''}
                    onChange={(e) => {
                      const newSecs = [...data.sections]
                      newSecs[secIdx].textAr = e.target.value
                      setData({ ...data, sections: newSecs })
                    }}
                    placeholder="قائمة المهارات مفصولة بفواصل..."
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none"
                  />
                ) : (
                  <div className="space-y-2">
                    {(sec.items || []).map((item, itemIdx) => (
                      <div key={item.id} className="grid grid-cols-2 gap-2 bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                        <input
                          type="text"
                          value={item.titleAr || ''}
                          onChange={(e) => {
                            const newSecs = [...data.sections]
                            if (newSecs[secIdx].items) newSecs[secIdx].items![itemIdx].titleAr = e.target.value
                            setData({ ...data, sections: newSecs })
                          }}
                          placeholder="المسمى / الشهادة"
                          className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-white"
                        />
                        <input
                          type="text"
                          value={item.subtitleAr || ''}
                          onChange={(e) => {
                            const newSecs = [...data.sections]
                            if (newSecs[secIdx].items) newSecs[secIdx].items![itemIdx].subtitleAr = e.target.value
                            setData({ ...data, sections: newSecs })
                          }}
                          placeholder="الجهة / الشركة"
                          className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-white"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Live A4 Preview */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 flex flex-col items-center sticky top-20">
          <div className="text-xs font-bold text-slate-400 mb-3 flex items-center justify-between w-full px-2">
            <span>المعاينة الحية A4</span>
            <span className="text-[11px] text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>جاهز للطباعة والـ PDF</span>
            </span>
          </div>

          <div
            id="cv-preview-container"
            className="w-full bg-white text-slate-900 rounded-sm shadow-2xl overflow-hidden min-h-[700px]"
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        </div>
      </div>
    </div>
  )
}
