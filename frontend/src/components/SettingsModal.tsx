import React, { useState, useEffect } from 'react'
import { api } from '../lib/apiClient'
import { Settings, Shield, Server, CheckCircle2, Loader2 } from 'lucide-react'

export const SettingsModal: React.FC = () => {
  const [provider, setProvider] = useState<'smart' | 'deepseek' | 'gemini'>('smart')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/settings')
      if (data?.ai_provider) {
        setProvider(data.ai_provider)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await api.post('/settings', { ai_provider: provider })
      alert('تم حفظ الإعدادات بنجاح ✅')
    } catch (e: any) {
      alert(e.response?.data?.message || 'فشل حفظ الإعدادات')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <Settings className="w-5 h-5 text-sky-400" />
          إعدادات النظام والأمان
        </h2>
        <p className="text-xs text-slate-400 mt-1">تكوين محركات الذكاء الاصطناعي وإرشادات متغيرات البيئة الخادمة</p>
      </div>

      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div>
          <h3 className="font-bold text-sm text-slate-200 mb-3 flex items-center gap-2">
            <Server className="w-4 h-4 text-sky-400" />
            مزود الذكاء الاصطناعي الأساسي (AI Provider)
          </h3>
          <div className="grid sm:grid-cols-3 gap-3">
            {[
              { id: 'smart', title: 'المحرك الذكي الداخلي ⚡', desc: 'توليد فوري ذكي بدون استهلاك API خارجي 100% موثوق' },
              { id: 'deepseek', title: 'DeepSeek Cloud AI', desc: 'يتطلب تعيين DEEPSEEK_API_KEY في Vercel' },
              { id: 'gemini', title: 'Google Gemini AI', desc: 'يتطلب تعيين GEMINI_API_KEY في Vercel' }
            ].map((opt) => (
              <label
                key={opt.id}
                className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                  provider === opt.id
                    ? 'bg-sky-500/10 border-sky-500/40 text-sky-400'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-xs text-white">{opt.title}</span>
                  <input
                    type="radio"
                    name="ai_provider"
                    value={opt.id}
                    checked={provider === opt.id}
                    onChange={() => setProvider(opt.id as any)}
                    className="text-sky-500"
                  />
                </div>
                <p className="text-[11px] text-slate-400">{opt.desc}</p>
              </label>
            ))}
          </div>
        </div>

        {/* Security Notice */}
        <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
            <Shield className="w-4 h-4" />
            <span>حماية الأسرار ومفاتيح الـ API</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            وفقاً لمعايير الأمان المطبقة، لا يتم تخزين أي مفاتيح API في المتصفح. تُدار كافة المفاتيح عبر لوحة تحكم
            <strong> Vercel Environment Variables</strong> بالأسماء الآمنة:
            <code className="text-sky-400 mx-1 font-mono text-[10px]">ADMIN_KEY</code>،
            <code className="text-sky-400 mx-1 font-mono text-[10px]">JWT_SECRET</code>،
            <code className="text-sky-400 mx-1 font-mono text-[10px]">DEEPSEEK_API_KEY</code>،
            <code className="text-sky-400 mx-1 font-mono text-[10px]">GEMINI_API_KEY</code>.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="py-2.5 px-6 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-md disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
          <span>حفظ التفضيلات</span>
        </button>
      </div>
    </div>
  )
}
