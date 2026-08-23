import React, { useState } from 'react'
import { api } from '../lib/apiClient'
import { KeyRound, Lock, ShieldCheck, ArrowLeft, Loader2, Eye, EyeOff } from 'lucide-react'
import type { User } from '../../../shared/types'

interface LoginModalProps {
  onLoginSuccess: (user: User) => void
}

export const LoginModal: React.FC<LoginModalProps> = ({ onLoginSuccess }) => {
  const [key, setKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!key.trim()) return

    setLoading(true)
    setError('')

    try {
      const { data } = await api.post('/auth/login', { key: key.trim() })
      if (data && data.user) {
        onLoginSuccess(data.user)
      } else {
        setError('تعذر تسجيل الدخول، يرجى المحاولة مرة أخرى')
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'مفتاح الدخول غير صحيح أو الحساب مجمد')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900" dir="rtl">
      <div className="bg-slate-900/90 border border-slate-800 backdrop-blur-xl rounded-3xl p-8 w-full max-w-md text-center shadow-2xl relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-sky-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="w-20 h-20 mx-auto rounded-2xl p-1 bg-slate-950 border border-sky-500/30 mb-4 shadow-xl overflow-hidden flex items-center justify-center">
          <img src="/static/logo.png" className="w-full h-full object-cover rounded-xl" alt="CV-ATS Logo" onError={(e) => { e.currentTarget.style.display = 'none' }} />
        </div>

        <h2 className="text-2xl font-black bg-gradient-to-r from-sky-400 via-teal-300 to-indigo-300 bg-clip-text text-transparent mb-1">
          CV-ATS Platform
        </h2>
        <p className="text-xs text-slate-400 mb-6 font-semibold">منصة بناء وتطوير السير الذاتية الاحترافية المعتمدة</p>

        <form onSubmit={handleSubmit} className="space-y-4 text-right">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-sky-400" />
              <span>أدخل مفتاح الدخول المعتمد:</span>
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="أدخل مفتاح الدخول أو كلمة المرور..."
                dir="ltr"
                required
                className="w-full pl-10 pr-4 py-3 bg-slate-950/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400 text-sm font-mono tracking-wider"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors p-1"
                title={showKey ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs py-2 px-3 rounded-xl flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-gradient-to-r from-sky-500 via-indigo-600 to-blue-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-sky-500/20 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري التحقق الآمن...</span>
              </>
            ) : (
              <>
                <span>دخول للمنصة</span>
                <ArrowLeft className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-800/80 text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>جلسات مشفرة خادمياً • HttpOnly Cookies Protected</span>
        </div>
      </div>
    </div>
  )
}
