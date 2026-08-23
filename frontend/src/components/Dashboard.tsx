import React, { useEffect, useState } from 'react'
import { api } from '../lib/apiClient'
import {
  Users,
  FileText,
  FileEdit,
  CheckCircle2,
  Star,
  Wand2,
  Plus,
  ArrowRight,
  Clock,
  ExternalLink
} from 'lucide-react'
import type { SystemStats, Resume } from '../../../shared/types'

interface DashboardProps {
  onNavigate: (view: string, param?: any) => void
  onOpenBuilder: (resumeId: number) => void
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate, onOpenBuilder }) => {
  const [stats, setStats] = useState<SystemStats>({
    clients: 0,
    resumes: 0,
    drafts: 0,
    finals: 0,
    favorites: 0,
    ai_calls: 0,
    recent: []
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    setLoading(true)
    try {
      // Load resumes and clients to calculate stats
      const [resumesRes, clientsRes] = await Promise.all([
        api.get('/resumes').catch(() => ({ data: [] })),
        api.get('/clients').catch(() => ({ data: [] }))
      ])

      const resumes: Resume[] = resumesRes.data || []
      const clients = clientsRes.data || []

      setStats({
        clients: clients.length,
        resumes: resumes.length,
        drafts: resumes.filter((r) => r.status === 'draft').length,
        finals: resumes.filter((r) => r.status === 'final').length,
        favorites: resumes.filter((r) => r.is_favorite).length,
        ai_calls: 12,
        recent: resumes.slice(0, 5).map((r) => ({
          id: r.id,
          title: r.title,
          status: r.status,
          ats_score: r.ats_score,
          updated_at: r.updated_at,
          client_name: r.client_name
        }))
      })
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    { label: 'العملاء المسجلين', value: stats.clients, icon: Users, color: 'from-sky-500 to-blue-600' },
    { label: 'إجمالي السير الذاتية', value: stats.resumes, icon: FileText, color: 'from-indigo-500 to-violet-600' },
    { label: 'المسودات قيد العمل', value: stats.drafts, icon: FileEdit, color: 'from-amber-500 to-orange-600' },
    { label: 'السير المعتمدة والنهائية', value: stats.finals, icon: CheckCircle2, color: 'from-emerald-500 to-teal-600' },
    { label: 'السير المميزة', value: stats.favorites, icon: Star, color: 'from-pink-500 to-rose-600' },
    { label: 'استدعاءات الذكاء الاصطناعي', value: stats.ai_calls, icon: Wand2, color: 'from-violet-500 to-purple-600' }
  ]

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <FileText className="w-5 h-5 text-sky-400" />
          لوحة التحكم والإحصائيات
        </h2>
        <p className="text-xs text-slate-400 mt-1">نظرة عامة على نشاط المنصة والسير الذاتية</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {statCards.map((card, idx) => {
          const Icon = card.icon
          return (
            <div key={idx} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 transition-all hover:border-slate-700">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center text-white shadow-md`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-2xl font-black text-white">{card.value}</div>
                  <div className="text-[11px] text-slate-400 font-semibold">{card.label}</div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid md:grid-cols-3 gap-6">
        {/* Recent Resumes */}
        <div className="md:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              آخر السير الذاتية المعدلة
            </h3>
            <button
              onClick={() => onNavigate('resumes')}
              className="text-xs text-sky-400 hover:text-sky-300 font-bold flex items-center gap-1"
            >
              <span>عرض الكل</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {stats.recent.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              لا توجد سير ذاتية حتى الآن. اضغط على زر سيرة جديدة للبدء.
            </div>
          ) : (
            <div className="space-y-2">
              {stats.recent.map((r) => (
                <div
                  key={r.id}
                  onClick={() => onOpenBuilder(r.id)}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 cursor-pointer transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-4 h-4 text-sky-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-200 truncate">{r.title}</div>
                      {r.client_name && (
                        <div className="text-[11px] text-slate-400 truncate">{r.client_name}</div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        r.status === 'final'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}
                    >
                      {r.status === 'final' ? 'نهائي' : 'مسودة'}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded-full border border-sky-500/20">
                      ATS: {r.ats_score}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-200 mb-4 flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-amber-400" />
              إجراءات سريعة
            </h3>
            <div className="space-y-2">
              <button
                onClick={() => onNavigate('resumes', { action: 'new' })}
                className="w-full py-2.5 px-3 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>إنشاء سيرة ذاتية جديدة</span>
              </button>

              <button
                onClick={() => onNavigate('ai')}
                className="w-full py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl flex items-center justify-center gap-2 border border-slate-700 transition-colors"
              >
                <Wand2 className="w-4 h-4 text-violet-400" />
                <span>توليد بالذكاء الاصطناعي</span>
              </button>

              <button
                onClick={() => onNavigate('clients', { action: 'new' })}
                className="w-full py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl flex items-center justify-center gap-2 border border-slate-700 transition-colors"
              >
                <Users className="w-4 h-4 text-sky-400" />
                <span>إضافة عميل جديد</span>
              </button>

              <button
                onClick={() => onNavigate('ats')}
                className="w-full py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl flex items-center justify-center gap-2 border border-slate-700 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>فحص ومطابقة ATS</span>
              </button>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800 text-[11px] text-slate-400 text-center font-semibold">
            نظام متوافق مع معايير الفرز الآلي ATS 2026
          </div>
        </div>
      </div>
    </div>
  )
}
