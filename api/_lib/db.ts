// ============================================================================
// Database Adapter (SQLite / Serverless DB / Cloudflare D1 / Memory Layer)
// ============================================================================

const INITIAL_ADMIN_HASH = '977051152d1cb2e260907eb6bfcf1a23e5a593309a6566cb5d54ec32c748c1e4'
const INITIAL_ADMIN_SALT = 'e613b59df95e3ea7efdbd5c64c7ad316'

class ServerlessMemoryDB {
  private users: any[] = [
    {
      id: 1,
      name: 'إيهاب شحيطير (Super Admin & المالك الرئيسي)',
      email: 'ehab@ehabats.com',
      phone: '0501234567',
      role: 'super_admin',
      password_hash: INITIAL_ADMIN_HASH,
      salt: INITIAL_ADMIN_SALT,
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
                (c.name || '').toLowerCase().includes(term) ||
                (c.phone || '').toLowerCase().includes(term) ||
                (c.email || '').toLowerCase().includes(term) ||
                (c.job_target || '').toLowerCase().includes(term)
              )
            } else if (params[0] && s.includes('WHERE ID=?')) {
              res = res.filter(c => c.id == params[0])
            }
            return { results: res as any }
          }
          if (s.includes('FROM RESUMES')) {
            let res = self.resumes.map(r => {
              const client = self.clients.find(c => c.id === r.client_id)
              return { ...r, client_name: client ? client.name : null }
            })
            if (s.includes('WHERE CLIENT_ID=?')) {
              res = res.filter(r => r.client_id == params[0])
            } else if (s.includes('WHERE R.ID=?') || s.includes('WHERE PUBLIC_SLUG=?') || s.includes('WHERE ID=?')) {
              res = res.filter(r => r.id == params[0] || r.public_slug == params[0])
            }
            return { results: res as any }
          }
          if (s.includes('FROM SETTINGS')) {
            if (s.includes('WHERE KEY=?')) {
              const k = params[0]
              const val = self.settings[k]
              return { results: val ? [{ key: k, value: val }] : [] as any }
            }
            const res = Object.entries(self.settings).map(([key, value]) => ({ key, value }))
            return { results: res as any }
          }
          if (s.includes('FROM ACTIVITY_LOG')) {
            return { results: [...self.activity].reverse() as any }
          }
          if (s.includes('FROM AI_HISTORY')) {
            return { results: [...self.aiHistory].reverse() as any }
          }
          if (s.includes('FROM COVER_LETTERS')) {
            return { results: [...self.coverLetters].reverse() as any }
          }
          if (s.includes('FROM RESUME_VERSIONS')) {
            let res = [...self.versions]
            if (params[0]) res = res.filter(v => v.resume_id == params[0])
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
          } else if (s.startsWith('INSERT INTO CLIENTS')) {
            self.clients.push({
              id,
              name: params[0],
              phone: params[1],
              email: params[2],
              city: params[3],
              university: params[4],
              major: params[5],
              job_target: params[6],
              notes: params[7],
              tags: params[8],
              logo_url: params[9],
              created_at: now,
              updated_at: now
            })
          } else if (s.startsWith('INSERT INTO RESUMES')) {
            self.resumes.push({
              id,
              client_id: params[0],
              title: params[1],
              language: params[2],
              template: params[3],
              data: params[4],
              customization: params[5],
              status: params[6],
              public_slug: params[7],
              created_by: params[8] || 'إيهاب شحيطير (Super Admin)',
              created_by_role: params[9] || 'super_admin',
              is_favorite: 0,
              ats_score: 0,
              created_at: now,
              updated_at: now
            })
          } else if (s.startsWith('INSERT INTO SETTINGS')) {
            self.settings[params[0]] = params[1]
          } else if (s.startsWith('INSERT INTO ACTIVITY_LOG')) {
            self.activity.push({
              id,
              action: params[0],
              entity: params[1],
              entity_id: params[2],
              details: params[3],
              user_name: params[4],
              user_role: params[5],
              created_at: now
            })
          } else if (s.startsWith('INSERT INTO AI_HISTORY')) {
            self.aiHistory.push({
              id,
              provider: params[0],
              task: params[1],
              prompt: params[2],
              response: params[3],
              resume_id: params[4],
              created_at: now
            })
          } else if (s.startsWith('INSERT INTO COVER_LETTERS')) {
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
          } else if (s.startsWith('INSERT INTO REVOKED_SESSIONS')) {
            self.revokedTokens.add(params[0])
          } else if (s.startsWith('UPDATE USERS') || s.startsWith('UPDATE SPECIALISTS')) {
            const u = self.users.find(x => x.id == params[params.length - 1])
            if (u) {
              if (s.includes('STATUS=?')) u.status = params[0]
              if (s.includes('PASSWORD_HASH=?')) {
                u.password_hash = params[0]
                u.salt = params[1]
              }
              if (s.includes('LAST_ACTIVE=')) u.last_active = now
            }
          } else if (s.startsWith('UPDATE CLIENTS')) {
            const idx = self.clients.findIndex(c => c.id == params[params.length - 1])
            if (idx !== -1) {
              self.clients[idx] = {
                ...self.clients[idx],
                name: params[0],
                phone: params[1],
                email: params[2],
                city: params[3],
                university: params[4],
                major: params[5],
                job_target: params[6],
                notes: params[7],
                tags: params[8],
                logo_url: params[9],
                updated_at: now
              }
            }
          } else if (s.startsWith('UPDATE RESUMES')) {
            const rId = params[params.length - 1]
            const r = self.resumes.find(x => x.id == rId)
            if (r) {
              let pIdx = 0
              for (const f of ['title', 'language', 'template', 'status', 'client_id', 'is_favorite', 'ats_score', 'created_by', 'created_by_role']) {
                if (s.includes(`${f.toUpperCase()}=?`)) {
                  r[f] = params[pIdx++]
                }
              }
              if (s.includes('DATA=?')) r.data = params[pIdx++]
              if (s.includes('CUSTOMIZATION=?')) r.customization = params[pIdx++]
              r.updated_at = now
            }
          } else if (s.startsWith('DELETE FROM USERS') || s.startsWith('DELETE FROM SPECIALISTS')) {
            self.users = self.users.filter(c => c.id != params[0])
          } else if (s.startsWith('DELETE FROM CLIENTS')) {
            self.clients = self.clients.filter(c => c.id != params[0])
          } else if (s.startsWith('DELETE FROM RESUMES')) {
            self.resumes = self.resumes.filter(r => r.id != params[0])
          }
          return { meta: { last_row_id: id } }
        }
      }
    }

    return createStmt()
  }
}

export const globalDB = new ServerlessMemoryDB()

export function getDatabase(): any {
  return globalDB
}
