import React, { useState, useEffect } from 'react'
import { api } from './lib/apiClient'
import { Sidebar } from './components/Sidebar'
import { Navbar } from './components/Navbar'
import { LoginModal } from './components/LoginModal'
import { Dashboard } from './components/Dashboard'
import { ResumeBuilder } from './components/ResumeBuilder'
import { ATSAnalyzer } from './components/ATSAnalyzer'
import { ClientsManager } from './components/ClientsManager'
import { TeamManager } from './components/TeamManager'
import { SettingsModal } from './components/SettingsModal'
import { CoverLetters } from './components/CoverLetters'
import { ActivityLogs } from './components/ActivityLogs'
import { AIGenerator } from './components/AIGenerator'
import { Loader2, FileText, Plus, Trash2, Edit2, Star, CheckCircle2 } from 'lucide-react'
import type { User, Resume } from '../../shared/types'

export const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [currentView, setCurrentView] = useState('dashboard')
  const [activeResumeId, setActiveResumeId] = useState<number | null>(null)
  const [resumesList, setResumesList] = useState<Resume[]>([])
  const [resumesLoading, setResumesLoading] = useState(false)

  useEffect(() => {
    checkAuth()

    const handleUnauthorized = () => {
      setCurrentUser(null)
    }
    window.addEventListener('unauthorized_session', handleUnauthorized)
    return () => window.removeEventListener('unauthorized_session', handleUnauthorized)
  }, [])

  const checkAuth = async () => {
    setCheckingAuth(true)
    try {
      const { data } = await api.get('/auth/me')
      if (data && data.user) {
        setCurrentUser(data.user)
      } else {
        setCurrentUser(null)
      }
    } catch {
      setCurrentUser(null)
    } finally {
      setCheckingAuth(false)
    }
  }

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout')
    } catch {}
    setCurrentUser(null)
  }

  const handleOpenBuilder = (id: number | null) => {
    setActiveResumeId(id)
    setCurrentView('builder')
  }

  const loadResumes = async () => {
    setResumesLoading(true)
    try {
      const { data } = await api.get('/resumes')
      setResumesList(data || [])
    } catch (e) {
      console.error(e)
    } finally {
      setResumesLoading(false)
    }
  }

  useEffect(() => {
    if (currentView === 'resumes') {
      loadResumes()
    }
  }, [currentView])

  const handleDeleteResume = async (id: number) => {
    if (!confirm('هل أنت متأكد من حذف هذه السيرة الذاتية؟')) return
    try {
      await api.delete(`/resumes?id=${id}`)
      loadResumes()
    } catch (err: any) {
      alert(err.response?.data?.message || 'حدث خطأ أثناء الحذف')
    }
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
        <span className="text-xs font-bold">جاري التحقق من الجلسة الآمنة...</span>
      </div>
    )
  }

  if (!currentUser) {
    return <LoginModal onLoginSuccess={(user) => setCurrentUser(user)} />
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row" dir="rtl">
      {/* Sidebar */}
      <Sidebar
        currentView={currentView}
        onSelectView={(v) => {
          if (v === 'builder' && currentView !== 'builder') {
            setActiveResumeId(null)
          }
          setCurrentView(v)
        }}
        userRole={currentUser.role}
        userName={currentUser.name}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          userRole={currentUser.role}
          userName={currentUser.name}
          onNewResume={() => handleOpenBuilder(null)}
        />

        <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {currentView === 'dashboard' && (
            <Dashboard
              onNavigate={(v) => setCurrentView(v)}
              onOpenBuilder={(id) => handleOpenBuilder(id)}
            />
          )}

          {currentView === 'builder' && (
            <ResumeBuilder
              resumeId={activeResumeId}
              onBack={() => setCurrentView('resumes')}
            />
          )}

          {currentView === 'resumes' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-sky-400" />
                    السير الذاتية
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">إدارة وتحرير السير الذاتية ومتابعة تقييم ATS</p>
                </div>
                <button
                  onClick={() => handleOpenBuilder(null)}
                  className="px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  <span>سيرة جديدة</span>
                </button>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
                {resumesLoading ? (
                  <div className="p-10 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 text-sky-400 animate-spin" />
                  </div>
                ) : resumesList.length === 0 ? (
                  <div className="p-10 text-center text-slate-500 text-xs">لا توجد سير ذاتية حتى الآن.</div>
                ) : (
                  <div className="divide-y divide-slate-800">
                    {resumesList.map((r) => (
                      <div key={r.id} className="p-4 flex items-center justify-between gap-4 hover:bg-slate-800/40 transition-colors">
                        <div className="space-y-1">
                          <div className="font-bold text-sm text-slate-200 flex items-center gap-2">
                            <span>{r.title}</span>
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
                          <div className="text-xs text-slate-400">
                            {r.client_name ? `العميل: ${r.client_name}` : 'سيرة مستقلة'} • القالب: {r.template} • اللغة: {r.language === 'ar' ? 'عربي' : 'إنجليزي'}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleOpenBuilder(r.id)}
                            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteResume(r.id)}
                            className="p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {currentView === 'clients' && <ClientsManager />}
          {currentView === 'ats' && <ATSAnalyzer />}
          {currentView === 'ai' && <AIGenerator />}
          {currentView === 'covers' && <CoverLetters />}
          {currentView === 'team' && currentUser.role === 'super_admin' && <TeamManager />}
          {currentView === 'activity' && currentUser.role === 'super_admin' && <ActivityLogs />}
          {currentView === 'settings' && currentUser.role === 'super_admin' && <SettingsModal />}
        </main>
      </div>
    </div>
  )
}
