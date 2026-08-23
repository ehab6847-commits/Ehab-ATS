import React, { useState, useEffect } from 'react'
import { api } from '../lib/apiClient'
import { History, Shield, Clock, Loader2 } from 'lucide-react'
import type { ActivityLog } from '../../../shared/types'

export const ActivityLogs: React.FC = () => {
  const [logs, setLogs] = useState<ActivityLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadLogs()
  }, [])

  const loadLogs = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/activity')
      setLogs(data || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <History className="w-5 h-5 text-sky-400" />
          سجل النشاط والأمان (Audit Log)
        </h2>
        <p className="text-xs text-slate-400 mt-1">تتبع عمليات تسجيل الدخول والتعديلات والحذف الصادرة من المستخدمين</p>
      </div>

      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-sky-400 animate-spin" />
          </div>
        ) : logs.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-xs">لا توجد سجلات نشاط مسجلة حتى الآن.</div>
        ) : (
          <div className="divide-y divide-slate-800">
            {logs.map((log) => (
              <div key={log.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-xs text-slate-200">{log.details || log.action}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    بواسطة: <span className="text-sky-400 font-semibold">{log.user_name || 'مستخدم'}</span> ({log.user_role === 'super_admin' ? 'المدير' : 'مختص'})
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 shrink-0 font-mono">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{new Date(log.created_at).toLocaleTimeString('ar-SA')}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
