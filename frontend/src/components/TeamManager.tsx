import React, { useState, useEffect } from 'react'
import { api } from '../lib/apiClient'
import { UserCheck, UserPlus, Key, Shield, ShieldOff, Loader2 } from 'lucide-react'
import type { User } from '../../../shared/types'

export const TeamManager: React.FC = () => {
  const [specialists, setSpecialists] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [generatedKey, setGeneratedKey] = useState('')

  useEffect(() => {
    loadTeam()
  }, [])

  const loadTeam = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/specialists')
      setSpecialists(data || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    try {
      const { data } = await api.post('/specialists', {
        name: newName.trim(),
        email: newEmail.trim(),
        role: 'specialist'
      })
      if (data?.temporary_access_key) {
        setGeneratedKey(data.temporary_access_key)
      }
      setNewName('')
      setNewEmail('')
      loadTeam()
    } catch (err: any) {
      alert(err.response?.data?.message || 'فشل إنشاء حساب المختص')
    }
  }

  const handleToggleStatus = async (id: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active'
    try {
      await api.put(`/specialists?id=${id}`, { status: nextStatus })
      loadTeam()
    } catch (err: any) {
      alert(err.response?.data?.message || 'فشل تعديل حالة الحساب')
    }
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-sky-400" />
            إدارة فريق العمل والمختصين
          </h2>
          <p className="text-xs text-slate-400 mt-1">توليد مفاتيح الدخول المشفرة والتحكم في صلاحيات المختصين</p>
        </div>

        <button
          onClick={() => {
            setGeneratedKey('')
            setShowAddModal(true)
          }}
          className="px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-sky-500/20"
        >
          <UserPlus className="w-4 h-4" />
          <span>إضافة مختص جديد</span>
        </button>
      </div>

      {/* Team List */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-sky-400 animate-spin" />
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {specialists.map((u) => (
              <div key={u.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-sm text-slate-200 flex items-center gap-2">
                    <span>{u.name}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        u.status === 'active'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {u.status === 'active' ? 'نشط' : 'مجمد'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{u.email || 'بدون بريد'} • {u.role === 'super_admin' ? 'المدير العام' : 'مختص سير ذاتية'}</div>
                </div>

                {u.role !== 'super_admin' && (
                  <button
                    onClick={() => handleToggleStatus(u.id, u.status)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                      u.status === 'active'
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                    }`}
                  >
                    {u.status === 'active' ? <ShieldOff className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5" />}
                    <span>{u.status === 'active' ? 'تجميد الحساب' : 'تفعيل الحساب'}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Specialist Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4">
            <h3 className="font-bold text-sm text-slate-100">إضافة مختص وتوليد مفتاح دخول مشفر</h3>

            {generatedKey ? (
              <div className="space-y-3 bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl text-center">
                <div className="text-xs font-bold text-emerald-400">تم إنشاء الحساب وتوليد المفتاح السري بنجاح:</div>
                <div className="p-2.5 bg-slate-950 rounded-lg text-emerald-300 font-mono text-sm tracking-wider select-all">
                  {generatedKey}
                </div>
                <div className="text-[11px] text-slate-400">
                  انسخ هذا المفتاح وأرسله للمختص الآن. لن يظهر هذا المفتاح مرة أخرى لأسباب أمنية مشددة.
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="w-full py-2 bg-emerald-500 text-slate-950 font-bold rounded-lg text-xs"
                >
                  تم النسخ والإغلاق
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreate} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">اسم المختص:</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="يزن الغانم"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">البريد الإلكتروني:</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="specialist@ehabats.com"
                    dir="ltr"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white rounded-xl text-xs font-bold"
                  >
                    توليد الحساب والمفتاح
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
