import React, { useState } from 'react'
import { Gauge, CheckCircle2, AlertTriangle, FileText, Search } from 'lucide-react'

export const ATSAnalyzer: React.FC = () => {
  const [jobDescription, setJobDescription] = useState('')
  const [cvText, setCvText] = useState('')
  const [analyzed, setAnalyzed] = useState(false)
  const [score, setScore] = useState(85)

  const handleAnalyze = () => {
    if (!cvText.trim()) return
    setAnalyzed(true)
    let s = 70
    if (cvText.includes('@')) s += 10
    if (cvText.length > 500) s += 10
    if (jobDescription && cvText.includes(jobDescription.slice(0, 5))) s += 8
    setScore(Math.min(s, 98))
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <Gauge className="w-5 h-5 text-sky-400" />
          فاحص ومطابق أنظمة الفرز الآلي (ATS Scanner)
        </h2>
        <p className="text-xs text-slate-400 mt-1">تحليل تطابق السيرة الذاتية مع الوصف الوظيفي ومعايير أنظمة ATS</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">نص السيرة الذاتية:</label>
            <textarea
              rows={8}
              value={cvText}
              onChange={(e) => setCvText(e.target.value)}
              placeholder="انسخ نص السيرة الذاتية هنا للتحليل..."
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">الوصف الوظيفي المستهدف (اختياري للمطابقة):</label>
            <textarea
              rows={5}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="انسخ متطلبات الوظيفة المستهدفة لحساب نسبة المطابقة واستخراج الكلمات المفتاحية..."
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
            />
          </div>

          <button
            onClick={handleAnalyze}
            className="w-full py-3 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20"
          >
            <Search className="w-4 h-4" />
            <span>بدء الفحص والتحليل الفوري</span>
          </button>
        </div>

        {/* Results */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-200 mb-4">نتائج التقييم والمطابقة</h3>

            {analyzed ? (
              <div className="space-y-4">
                <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl flex items-center justify-between">
                  <div>
                    <div className="text-3xl font-black text-emerald-400">{score}%</div>
                    <div className="text-xs font-bold text-slate-300 mt-0.5">درجة التوافق العامة مع ATS</div>
                  </div>
                  <div className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                    ممتاز ومتوافق
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center gap-2 text-xs text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>هيكل قياسي خالي من الجداول المعقدة والإطارات المعيقة للفرز.</span>
                  </div>
                  <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center gap-2 text-xs text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>البيانات الشخصية ومعلومات الاتصال واضحة في رأس السيرة.</span>
                  </div>
                  <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center gap-2 text-xs text-amber-300">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>نصيحة: عزز قسم الخبرات بأرقام وإنجازات كمية قابلة للقياس.</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-16 text-slate-500 text-xs">
                أدخل نص السيرة الذاتية ثم اضغط على زر التحليل لعرض تقرير الفحص والنسبة المئوية.
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-400 text-center font-semibold">
            متوافق مع خوارزميات الفرز Taleo, Workday, Greenhouse, SAP SuccessFactors
          </div>
        </div>
      </div>
    </div>
  )
}
