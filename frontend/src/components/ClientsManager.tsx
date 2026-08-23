import React, { useState, useEffect } from 'react'
import { api } from '../lib/apiClient'
import { Users, Plus, Search, Trash2, Edit2, Phone, Mail, MapPin, Loader2 } from 'lucide-react'
import type { Client } from '../../../shared/types'

export const ClientsManager: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingClient, setEditingClient] = useState<Client | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    city: '',
    job_target: '',
    notes: ''
  })

  useEffect(() => {
    loadClients()
  }, [search])

  const loadClients = async () => {
    setLoading(true)
    try {
      const { data } = await api.get(`/clients?q=${encodeURIComponent(search)}`)
      setClients(data || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingClient) {
        await api.put(`/clients?id=${editingClient.id}`, formData)
      } else {
        await api.post('/clients', formData)
      }
      setShowModal(false)
      setEditingClient(null)
      setFormData({ name: '', phone: '', email: '', city: '', job_target: '', notes: '' })
      loadClients()
    } catch (err: any) {
      alert(err.response?.data?.message || 'حدث خطأ أثناء حفظ العميل')
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('هل أنت متأكد من حذف هذا العميل؟')) return
    try {
      await api.delete(`/clients?id=${id}`)
      loadClients()
    } catch (err: any) {
      alert(err.response?.data?.message || 'حدث خطأ أثناء الحذف')
    }
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-400" />
            إدارة العملاء
          </h2>
          <p className="text-xs text-slate-400 mt-1">سجل العملاء وبيانات التواصل والوظائف المستهدفة</p>
        </div>

        <button
          onClick={() => {
            setEditingClient(null)
            setFormData({ name: '', phone: '', email: '', city: '', job_target: '', notes: '' })
            setShowModal(true)
          }}
          className="px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-sky-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة عميل جديد</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث بالاسم أو رقم الجوال أو البريد الإلكتروني أو المسمى المستهدف..."
          className="w-full pl-4 pr-10 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
        />
      </div>

      {/* Clients Table / List */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-sky-400 animate-spin" />
          </div>
        ) : clients.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-xs">لا يوجد عملاء مطابقين للبحث.</div>
        ) : (
          <div className="divide-y divide-slate-800">
            {clients.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between gap-4 hover:bg-slate-800/40 transition-colors">
                <div className="space-y-1">
                  <div className="font-bold text-sm text-slate-200">{c.name}</div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    {c.job_target && <span className="text-sky-400 font-semibold">{c.job_target}</span>}
                    {c.phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-500" />
                        <span dir="ltr">{c.phone}</span>
                      </span>
                    )}
                    {c.email && (
                      <span className="flex items-center gap-1">
                        <Mail className="w-3 h-3 text-slate-500" />
                        <span dir="ltr">{c.email}</span>
                      </span>
                    )}
                    {c.city && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-500" />
                        <span>{c.city}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingClient(c)
                      setFormData({
                        name: c.name,
                        phone: c.phone || '',
                        email: c.email || '',
                        city: c.city || '',
                        job_target: c.job_target || '',
                        notes: c.notes || ''
                      })
                      setShowModal(true)
                    }}
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(c.id)}
                    className="p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4">
            <h3 className="font-bold text-sm text-slate-100">
              {editingClient ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'}
            </h3>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">اسم العميل:</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">رقم الجوال:</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    dir="ltr"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">المدينة:</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">البريد الإلكتروني:</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  dir="ltr"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">الوظيفة المستهدفة:</label>
                <input
                  type="text"
                  value={formData.job_target}
                  onChange={(e) => setFormData({ ...formData, job_target: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white rounded-xl text-xs font-bold"
                >
                  حفظ البيانات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
