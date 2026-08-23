import React from 'react'
import { Plus, Search, Crown, UserCheck } from 'lucide-react'
import type { UserRole } from '../../../shared/types'

interface NavbarProps {
  userRole: UserRole
  userName: string
  onNewResume: () => void
  onSearch?: (query: string) => void
}

export const Navbar: React.FC<NavbarProps> = ({
  userRole,
  userName,
  onNewResume
}) => {
  const isAdmin = userRole === 'super_admin'

  return (
    <header className="h-16 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
            isAdmin
              ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
              : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
          }`}
        >
          {isAdmin ? <Crown className="w-3.5 h-3.5 text-amber-400" /> : <UserCheck className="w-3.5 h-3.5 text-emerald-400" />}
          <span>{isAdmin ? 'المدير العام (Super Admin)' : userName}</span>
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onNewResume}
          className="px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-md shadow-sky-500/20 transition-all flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>سيرة ذاتية جديدة</span>
        </button>
      </div>
    </header>
  )
}
