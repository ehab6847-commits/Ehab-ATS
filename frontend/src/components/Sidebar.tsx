import React from 'react'
import {
  LayoutDashboard,
  FileText,
  Users,
  Wand2,
  Gauge,
  Mail,
  UserCheck,
  History,
  Settings,
  LogOut,
  ShieldAlert,
  Smartphone
} from 'lucide-react'
import type { UserRole } from '../../../shared/types'

interface SidebarProps {
  currentView: string
  onSelectView: (view: string) => void
  userRole: UserRole
  userName: string
  onLogout: () => void
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onSelectView,
  userRole,
  userName,
  onLogout
}) => {
  const isAdmin = userRole === 'super_admin'

  const navItems = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
    { id: 'resumes', label: 'السير الذاتية', icon: FileText },
    { id: 'clients', label: 'العملاء', icon: Users },
    { id: 'ats', label: 'فاحص ATS', icon: Gauge },
    { id: 'ai', label: 'مولّد الذكاء الاصطناعي', icon: Wand2 },
    { id: 'covers', label: 'خطابات التقديم', icon: Mail },
    ...(isAdmin
      ? [
          { id: 'team', label: 'إدارة المستخدمين', icon: UserCheck },
          { id: 'activity', label: 'سجل النشاط والأمان', icon: History },
          { id: 'settings', label: 'إعدادات النظام', icon: Settings }
        ]
      : [])
  ]

  return (
    <aside className="w-64 bg-slate-900/95 border-l border-slate-800 flex flex-col p-4 shrink-0 fixed md:static inset-y-0 right-0 z-40">
      {/* Header */}
      <div className="flex items-center gap-3 px-2 py-3 mb-3 border-b border-slate-800 pb-4">
        <div className="w-10 h-10 rounded-xl bg-slate-950 border border-sky-500/30 p-1 flex items-center justify-center shrink-0">
          <img src="/static/logo.png" className="w-full h-full object-contain rounded-lg" alt="Logo" onError={(e) => { e.currentTarget.style.display = 'none' }} />
        </div>
        <div className="min-w-0">
          <h1 className="font-black text-sm bg-gradient-to-r from-sky-400 to-indigo-300 bg-clip-text text-transparent truncate">
            CV-ATS Studio
          </h1>
          <p className="text-[11px] text-slate-400 font-bold truncate max-w-[150px]">{userName}</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="space-y-1 flex-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = currentView === item.id
          return (
            <button
              key={item.id}
              onClick={() => onSelectView(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-right ${
                isActive
                  ? 'bg-gradient-to-r from-sky-500/20 to-indigo-500/20 text-sky-400 border border-sky-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-sky-400' : 'text-slate-500'}`} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      {/* Footer / Logout */}
      <div className="pt-3 border-t border-slate-800 space-y-1.5 mt-auto">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 transition-colors text-right"
        >
          <LogOut className="w-4 h-4 shrink-0 text-rose-400" />
          <span>تسجيل الخروج</span>
        </button>
      </div>
    </aside>
  )
}
