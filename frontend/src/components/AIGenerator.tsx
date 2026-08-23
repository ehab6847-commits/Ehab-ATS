import React, { useState } from 'react'
import { api } from '../lib/apiClient'
import {
  Wand2,
  FileText,
  Upload,
  Sparkles,
  Loader2,
  Copy,
  CheckCircle2,
  RefreshCw,
  Briefcase,
  GraduationCap,
  MessageSquare,
  Target,
  Zap
} from 'lucide-react'

type AITask = 'full_resume' | 'assist_improve' | 'assist_summary' | 'assist_skills' | 'assist_experience' | 'cover_letter'

interface AIAction {
  id: AITask
  label: string
  description: string
  icon: React.ElementType
  color: string
  placeholder: string
}

const AI_ACTIONS: AIAction[] = [
  {
    id: 'full_resume',
    label: 'توليد سيرة ذاتية كاملة',
    description: 'إنشاء سيرة ذاتية احترافية كاملة من الصفر بناءً على بياناتك',
    icon: FileText,
    color: 'from-sky-500 to-indigo-600',
    placeholder: 'أدخل اسمك ومسماك الوظيفي وخبراتك وتعليمك بشكل مختصر...\n\nمثال:\nمحمد عبدالله - مدير مشاريع PMP\nخبرة 8 سنوات في إدارة المشاريع التقنية\nبكالوريوس نظم معلومات - جامعة الملك سعود\nالمهارات: إدارة المشاريع، Agile، تحليل البيانات'
  },
  {
    id: 'assist_improve',
    label: 'تحسين نص قائم',
    description: 'تحسين وإعادة صياغة نص السيرة الذاتية لتعزيز توافق ATS',
    icon: Sparkles,
    color: 'from-violet-500 to-purple-600',
    placeholder: 'الصق النص الذي تريد تحسينه وإعادة صياغته هنا...'
  },
  {
    id: 'assist_summary',
    label: 'كتابة ملخص مهني',
    description: 'إنشاء ملخص مهني احترافي مركّز يتصدر السيرة الذاتية',
    icon: Target,
    color: 'from-emerald-500 to-teal-600',
    placeholder: 'اذكر مسماك الوظيفي وسنوات الخبرة وأبرز مهاراتك...\n\nمثال:\nمحاسب قانوني - 5 سنوات خبرة - متخصص في المراجعة والتدقيق المالي'
  },
  {
    id: 'assist_skills',
    label: 'استخراج المهارات',
    description: 'استخراج وتنظيم المهارات من وصف وظيفي أو سيرة ذاتية',
    icon: Zap,
    color: 'from-amber-500 to-orange-600',
    placeholder: 'الصق الوصف الوظيفي أو قائمة خبراتك لاستخراج المهارات المطلوبة...'
  },
  {
    id: 'assist_experience',
    label: 'صياغة الخبرات المهنية',
    description: 'إعادة صياغة قسم الخبرات بأسلوب إنجازات قابلة للقياس',
    icon: Briefcase,
    color: 'from-pink-500 to-rose-600',
    placeholder: 'اكتب خبراتك الوظيفية بشكل مختصر وسأعيد صياغتها بأسلوب ATS...\n\nمثال:\nعملت كمدير فرع في بنك الراجحي لمدة 3 سنوات\nأشرفت على فريق من 15 موظف'
  },
  {
    id: 'cover_letter',
    label: 'كتابة خطاب تقديم',
    description: 'إنشاء خطاب تقديم احترافي مخصص للوظيفة المستهدفة',
    icon: MessageSquare,
    color: 'from-cyan-500 to-blue-600',
    placeholder: 'اذكر اسمك والوظيفة المستهدفة والشركة...\n\nمثال:\nللمتقدم "أحمد محمد" لوظيفة "مهندس برمجيات" في شركة "أرامكو"'
  }
]

export const AIGenerator: React.FC = () => {
  const [selectedTask, setSelectedTask] = useState<AITask>('full_resume')
  const [prompt, setPrompt] = useState('')
  const [language, setLanguage] = useState<'ar' | 'en'>('ar')
  const [result, setResult] = useState('')
  const [provider, setProvider] = useState('')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  const currentAction = AI_ACTIONS.find(a => a.id === selectedTask)!

  const handleGenerate = async () => {
    if (!prompt.trim()) return
    setLoading(true)
    setResult('')
    setProvider('')

    try {
      const { data } = await api.post('/ai', {
        task: selectedTask,
        prompt: prompt.trim(),
        language
      })
      setResult(data.text || 'لم يتم توليد نتائج.')
      setProvider(data.provider || '')
    } catch (err: any) {
      setResult(`❌ حدث خطأ: ${err.response?.data?.message || 'فشل في الاتصال بمولد الذكاء الاصطناعي'}`)
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <Wand2 className="w-5 h-5 text-violet-400" />
          مولّد الذكاء الاصطناعي
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          توليد وتحسين السير الذاتية وخطابات التقديم بالذكاء الاصطناعي — متوافق 100% مع أنظمة ATS
        </p>
      </div>

      {/* Action Buttons Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {AI_ACTIONS.map((action) => {
          const Icon = action.icon
          const isActive = selectedTask === action.id
          return (
            <button
              key={action.id}
              onClick={() => { setSelectedTask(action.id); setResult(''); }}
              className={`p-3.5 rounded-2xl border text-right transition-all ${
                isActive
                  ? `bg-gradient-to-br ${action.color} border-transparent text-white shadow-lg`
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800/80 hover:border-slate-700'
              }`}
            >
              <Icon className={`w-5 h-5 mb-2 ${isActive ? 'text-white' : 'text-slate-500'}`} />
              <div className="font-bold text-xs">{action.label}</div>
              <div className={`text-[10px] mt-0.5 ${isActive ? 'text-white/70' : 'text-slate-500'}`}>
                {action.description}
              </div>
            </button>
          )
        })}
      </div>

      {/* Input & Output */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Input Section */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
              <Upload className="w-4 h-4 text-sky-400" />
              بيانات الإدخال
            </h3>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'ar' | 'en')}
              className="bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 rounded-xl px-3 py-1.5 focus:outline-none"
            >
              <option value="ar">عربي</option>
              <option value="en">English</option>
            </select>
          </div>

          <textarea
            rows={10}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={currentAction.placeholder}
            className="w-full px-3.5 py-3 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400 font-mono leading-relaxed resize-none"
          />

          <button
            onClick={handleGenerate}
            disabled={loading || !prompt.trim()}
            className={`w-full py-3.5 bg-gradient-to-r ${currentAction.color} hover:opacity-90 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all`}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري التوليد بالذكاء الاصطناعي...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>توليد الآن ⚡</span>
              </>
            )}
          </button>
        </div>

        {/* Output Section */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-400" />
              النتيجة المولّدة
            </h3>
            {result && (
              <div className="flex items-center gap-2">
                {provider && (
                  <span className="text-[10px] font-bold text-violet-400 bg-violet-500/10 px-2.5 py-1 rounded-full border border-violet-500/20">
                    {provider}
                  </span>
                )}
                <button
                  onClick={handleCopy}
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
                  title="نسخ النتيجة"
                >
                  {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={handleGenerate}
                  disabled={loading}
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
                  title="إعادة التوليد"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            )}
          </div>

          {result ? (
            <div className="flex-1 bg-slate-950/60 border border-slate-800 rounded-xl p-4 overflow-y-auto max-h-[500px]">
              <pre className="text-xs text-slate-200 whitespace-pre-wrap font-mono leading-relaxed" dir="auto">
                {result}
              </pre>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-16 text-slate-500">
              <Wand2 className="w-10 h-10 mb-3 opacity-20" />
              <p className="text-xs font-bold">أدخل بياناتك ثم اضغط على زر التوليد</p>
              <p className="text-[11px] mt-1 text-slate-600">سيتم إنشاء المحتوى بالذكاء الاصطناعي فوراً</p>
            </div>
          )}

          {/* Footer */}
          <div className="pt-4 mt-4 border-t border-slate-800 text-[11px] text-slate-500 text-center font-semibold flex items-center justify-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            <span>يدعم: DeepSeek AI • Google Gemini • المحرك الذكي الداخلي</span>
          </div>
        </div>
      </div>
    </div>
  )
}
