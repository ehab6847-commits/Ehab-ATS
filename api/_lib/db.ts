// ============================================================================
// Database Adapter (SQLite / Serverless DB / Cloudflare D1 / Memory Layer)
// ============================================================================

class ServerlessMemoryDB {
  private users: any[] = [
    {
      id: 1,
      name: 'إيهاب شحيطير (Super Admin & المالك الرئيسي)',
      email: 'ehab@ehabats.com',
      phone: '0501234567',
      role: 'super_admin',
      password_hash: '3a5e87ffe04238ddf1107ea04df9d4a3a83960c5308595072cb935c656755e7b',
      salt: 'b1219d94355ab366eec827462ad99747',
      status: 'active',
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString()
    },
    {
      id: 2,
      name: 'مختص السير الذاتية المعتمد',
      email: 'specialist@ehabats.com',
      phone: '0509876543',
      role: 'specialist',
      password_hash: '36ec095fa1a20959ebdb9ae9d477b51dd73ef6e6050103dcb9f91fb6b83997c5',
      salt: '4e128a9763dfc88f4be30ccdede5ee77',
      status: 'active',
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString()
    }
  ]
  private clients: any[] = []
  private resumes: any[] = []
  private versions: any[] = []
  private settings: Record<string, string> = { ai_provider: 'smart' }
  private activity: any[] = []
  private aiHistory: any[] = []
  private coverLetters: any[] = []
  private revokedTokens: Set<string> = new Set()
  private idCounter = 100

  prepare(sql: string) {
    const s = sql.trim().toUpperCase()
    const self = this

    function createStmt(params: any[] = []) {
      return {
        bind(...newParams: any[]) {
          return createStmt(newParams)
        },
        async all<T = any>(): Promise<{ results: T[] }> {
          if (s.includes('FROM USERS') || s.includes('FROM SPECIALISTS')) {
            let res = [...self.users]
            if (params[0] && s.includes('WHERE ID=?')) {
              res = res.filter(x => x.id == params[0])
            } else if (params[0] && s.includes('WHERE EMAIL=?')) {
              res = res.filter(x => x.email === params[0])
            } else if (s.includes('WHERE ROLE="SUPER_ADMIN"') || s.includes("WHERE ROLE='SUPER_ADMIN'")) {
              res = res.filter(x => x.role === 'super_admin' && x.status === 'active')
            } else if (s.includes('WHERE ROLE="SPECIALIST"') || s.includes("WHERE ROLE='SPECIALIST'")) {
              res = res.filter(x => x.role === 'specialist' && x.status === 'active')
            }
            return { results: res as any }
          }
          if (s.includes('FROM CLIENTS')) {
            let res = [...self.clients]
            if (params[0] && s.includes('LIKE')) {
              const term = String(params[0]).replace(/%/g, '').toLowerCase()
              res = res.filter(c =>
                (c.name && c.name.toLowerCase().includes(term)) ||
                (c.email && c.email.toLowerCase().includes(term)) ||
                (c.phone && c.phone.toLowerCase().includes(term))
              )
            } else if (params[0] && s.includes('WHERE ID = ?')) {
              res = res.filter(c => c.id == params[0])
            }
            return { results: res as any }
          }
          if (s.includes('FROM RESUMES')) {
            let res = [...self.resumes]
            if (params[0] && s.includes('WHERE SHARE_SLUG = ?')) {
              res = res.filter(r => r.share_slug === params[0])
            } else if (params[0] && s.includes('WHERE ID = ?')) {
              res = res.filter(r => r.id == params[0])
            }
            return { results: res as any }
          }
          if (s.includes('FROM SETTINGS')) {
            const arr = Object.entries(self.settings).map(([k, v]) => ({ key: k, value: v }))
            return { results: arr as any }
          }
          if (s.includes('FROM ACTIVITY_LOG')) {
            return { results: [...self.activity].reverse() as any }
          }
          if (s.includes('FROM COVER_LETTERS')) {
            let res = [...self.coverLetters]
            if (params[0] && s.includes('WHERE ID=?')) {
              res = res.filter(x => x.id == params[0])
            }
            return { results: res as any }
          }
          if (s.includes('FROM REVOKED_SESSIONS')) {
            if (params[0] && s.includes('WHERE TOKEN_ID=?')) {
              return { results: self.revokedTokens.has(params[0]) ? [{ token_id: params[0] }] : [] as any }
            }
          }
          return { results: [] }
        },
        async first<T = any>(): Promise<T | null> {
          const allRes = await this.all()
          return (allRes.results[0] as T) || null
        },
        async run(): Promise<{ meta: { last_row_id: number } }> {
          const id = self.idCounter++
          const now = new Date().toISOString()

          if (s.startsWith('INSERT INTO USERS') || s.startsWith('INSERT INTO SPECIALISTS')) {
            self.users.push({
              id,
              name: params[0],
              email: params[1],
              phone: params[2],
              role: params[3] || 'specialist',
              password_hash: params[4],
              salt: params[5],
              status: params[6] || 'active',
              created_at: now,
              last_active: now
            })
            return { meta: { last_row_id: id } }
          }

          if (s.startsWith('UPDATE USERS')) {
            const idx = self.users.findIndex(u => u.id == params[params.length - 1])
            if (idx !== -1) {
              if (s.includes('STATUS=')) self.users[idx].status = params[0]
              if (s.includes('LAST_ACTIVE')) self.users[idx].last_active = now
            }
            return { meta: { last_row_id: id } }
          }

          if (s.startsWith('INSERT INTO CLIENTS')) {
            self.clients.push({
              id,
              name: params[0],
              email: params[1],
              phone: params[2],
              city: params[3],
              target_job: params[4],
              notes: params[5],
              created_by: params[6],
              created_at: now,
              updated_at: now
            })
            return { meta: { last_row_id: id } }
          }

          if (s.startsWith('UPDATE CLIENTS')) {
            const idx = self.clients.findIndex(c => c.id == params[params.length - 1])
            if (idx !== -1) {
              self.clients[idx] = {
                ...self.clients[idx],
                name: params[0],
                email: params[1],
                phone: params[2],
                city: params[3],
                target_job: params[4],
                notes: params[5],
                updated_at: now
              }
            }
            return { meta: { last_row_id: id } }
          }

          if (s.startsWith('DELETE FROM CLIENTS')) {
            self.clients = self.clients.filter(c => c.id != params[0])
            return { meta: { last_row_id: id } }
          }

          if (s.startsWith('INSERT INTO RESUMES')) {
            self.resumes.push({
              id,
              client_id: params[0],
              title: params[1],
              target_job: params[2],
              template_id: params[3],
              color_theme: params[4],
              language: params[5],
              data_json: params[6],
              share_slug: params[7],
              created_by: params[8],
              is_published: true,
              views_count: 0,
              downloads_count: 0,
              created_at: now,
              updated_at: now
            })
            return { meta: { last_row_id: id } }
          }

          if (s.startsWith('UPDATE RESUMES')) {
            const idx = self.resumes.findIndex(r => r.id == params[params.length - 1])
            if (idx !== -1) {
              if (s.includes('VIEWS_COUNT')) {
                self.resumes[idx].views_count = (self.resumes[idx].views_count || 0) + 1
              } else {
                self.resumes[idx] = {
                  ...self.resumes[idx],
                  title: params[0],
                  target_job: params[1],
                  template_id: params[2],
                  color_theme: params[3],
                  language: params[4],
                  data_json: params[5],
                  updated_at: now
                }
              }
            }
            return { meta: { last_row_id: id } }
          }

          if (s.startsWith('DELETE FROM RESUMES')) {
            self.resumes = self.resumes.filter(r => r.id != params[0])
            return { meta: { last_row_id: id } }
          }

          if (s.startsWith('INSERT OR REPLACE INTO SETTINGS') || s.startsWith('INSERT INTO SETTINGS')) {
            self.settings[params[0]] = params[1]
            return { meta: { last_row_id: id } }
          }

          if (s.startsWith('INSERT INTO ACTIVITY_LOG')) {
            self.activity.push({
              id,
              action: params[0],
              entity: params[1],
              entity_id: params[2],
              details: params[3],
              user_name: params[4],
              user_role: params[5],
              user_id: params[6],
              created_at: now
            })
            return { meta: { last_row_id: id } }
          }

          if (s.startsWith('INSERT INTO COVER_LETTERS')) {
            self.coverLetters.push({
              id,
              client_id: params[0],
              resume_id: params[1],
              title: params[2],
              language: params[3],
              content: params[4],
              created_at: now,
              updated_at: now
            })
            return { meta: { last_row_id: id } }
          }

          if (s.startsWith('DELETE FROM COVER_LETTERS')) {
            self.coverLetters = self.coverLetters.filter(x => x.id != params[0])
            return { meta: { last_row_id: id } }
          }

          if (s.startsWith('INSERT INTO REVOKED_SESSIONS')) {
            self.revokedTokens.add(params[0])
            return { meta: { last_row_id: id } }
          }

          return { meta: { last_row_id: id } }
        }
      }
    }

    return createStmt()
  }
}

let globalMemoryDB: ServerlessMemoryDB | null = null

export function getDatabase(): ServerlessMemoryDB {
  if (!globalMemoryDB) {
    globalMemoryDB = new ServerlessMemoryDB()
  }
  return globalMemoryDB
}
