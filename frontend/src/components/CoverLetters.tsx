import React, { useState, useEffect } from 'react'
import { api } from '../lib/apiClient'
import { Mail, Plus, Wand2, Trash2, Printer, Loader2 } from 'lucide-react'
import type { CoverLetter } from '../../../shared/types'

export const CoverLetters: React.FC = () => {
  const [covers, setCovers] = useState<CoverLetter[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [generating, setGenerating] = useState(false)

  const [applicantName, setApplicantName] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [generatedContent, setGeneratedContent] = useState('')

  useEffect(() => {
    loadCovers()
  }, [])

  const loadCovers = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/cover-letters')
      setCovers(data || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!applicantName.trim() || !jobTitle.trim()) return
    setGenerating(true)
    try {
      const { data } = await api.post('/ai', {
        task: 'cover_letter',
        prompt: `إنشاء خطاب تقديم رسمي للمتقدم "${applicantName}" لوظيفة "${jobTitle}"`,
        language: 'ar'
      })
      if (data?.text) {
        setGeneratedContent(data.text)
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'فشل توليد الخطاب')
    } finally {
      setGenerating(false)
    }
  }

  const handleSave = async () => {
    if (!generatedContent.trim()) return
    try {
      await api.post('/cover-letters', {
        title: `خطاب تقديم - ${jobTitle} (${applicantName})`,
        content: generatedContent,
        language: 'ar'
      })
      setShowModal(false)
      setApplicantName('')
      setJobTitle('')
      setGeneratedContent('')
      loadCovers()
    } catch (err: any) {
      alert(err.response?.data?.message || 'فشل حفظ الخطاب')
    }
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Mail className="w-5 h-5 text-sky-400" />
            خطابات التقديم الاحترافية (Cover Letters)
          </h2>
          <p className="text-xs text-slate-400 mt-1">توليد وصياغة خطابات تقديم مخصصة وموجهة لمدراء التوظيف</p>
        </div>

        <button
          onClick={() => {
            setGeneratedContent('')
            setShowModal(true)
          }}
          className="px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md"
        >
          <Wand2 className="w-4 h-4" />
          <span>توليد خطاب جديد بالذكاء الاصطناعي</span>
        </button>
      </div>

      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-sky-400 animate-spin" />
          </div>
        ) : covers.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-xs">لا توجد خطابات تقديم بعد. اضغط لتوليد خطاب.</div>
        ) : (
          <div className="divide-y divide-slate-800">
            {covers.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-sm text-slate-200">{c.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5 line-clamp-1">{c.content}</div>
                </div>
                <button onClick={() => window.print()} className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg">
                  <Printer className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-lg space-y-4">
            <h3 className="font-bold text-sm text-slate-100">توليد خطاب تقديم ذكي</h3>

            <form onSubmit={handleGenerate} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">اسم المتقدم:</label>
                  <input
                    type="text"
                    required
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="سارة خالد"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">المسمى الوظيفي المستهدف:</label>
                  <input
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="أخصائي موارد بشرية"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={generating}
                className="w-full py-2.5 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2"
              >
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                <span>صياغة وتوليد الخطاب</span>
              </button>
            </form>

            {generatedContent && (
              <div className="space-y-3 pt-2">
                <label className="block text-[11px] font-bold text-slate-400">الخطاب المُولد (قابل للتعديل):</label>
                <textarea
                  rows={8}
                  value={generatedContent}
                  onChange={(e) => setGeneratedContent(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setShowModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs">
                    إلغاء
                  </button>
                  <button onClick={handleSave} className="px-4 py-2 bg-sky-500 text-white rounded-xl text-xs font-bold">
                    حفظ الخطاب
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
