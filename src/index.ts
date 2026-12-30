import { Hono } from 'hono'
import {
  generateResumeFromSmartEngine,
  handleSmartAssist,
  generateCoverLetterFromSmartEngine,
  buildBilingualResume,
  ensureBilingualResumeAsync,
  translateWithGTX,
  parseToCanonicalResume,
  buildArabicResume,
  parseAndValidateFullTranslation,
  logPipelineStage,
  TranslationIncompleteError
} from './aiEngine.ts'

type Bindings = {
  DB: D1Database
  ADMIN_KEY?: string
  JWT_SECRET?: string
  DEEPSEEK_API_KEY?: string
  GEMINI_API_KEY?: string
  CORS_ORIGIN?: string
}

type Variables = {
  authUser?: AuthUser
}

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>()

// ============================================================================
// 1. CRYPTO & SECURITY UTILITIES (PBKDF2, HMAC, CONSTANT-TIME)
// ============================================================================

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('')
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16)
  }
  return bytes
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let result = 0
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return result === 0
}

export async function hashPassword(password: string, existingSaltHex?: string): Promise<{ hash: string; salt: string }> {
  const salt = existingSaltHex ? hexToBytes(existingSaltHex) : crypto.getRandomValues(new Uint8Array(16))
  const enc = new TextEncoder()
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  const derivedBits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  )
  return {
    hash: bytesToHex(new Uint8Array(derivedBits)),
    salt: bytesToHex(salt)
  }
}

export async function verifyPassword(password: string, expectedHash: string, saltHex: string): Promise<boolean> {
  if (!password || !expectedHash || !saltHex) return false
  const derived = await hashPassword(password, saltHex)
  return constantTimeEqual(derived.hash, expectedHash)
}

function getJwtSecret(c: any): string {
  return c.env?.JWT_SECRET || (typeof process !== 'undefined' && process.env?.JWT_SECRET) || 'ehab-ats-secure-jwt-secret-2026-v1'
}

async function hmacSign(msg: string, secret: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg))
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export interface AuthUser {
  id: number
  role: 'super_admin' | 'specialist'
  name: string
  tokenId: string
  exp: number
}

async function generateSessionToken(user: { id: number; role: 'super_admin' | 'specialist'; name: string }, secret: string): Promise<string> {
  const tokenId = 't_' + bytesToHex(crypto.getRandomValues(new Uint8Array(12)))
  const exp = Date.now() + 7 * 24 * 3600 * 1000 // 7 days
  const payloadObj: AuthUser = { id: user.id, role: user.role, name: user.name, tokenId, exp }
  const jsonStr = JSON.stringify(payloadObj)
  const bytes = new TextEncoder().encode(jsonStr)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  const payloadB64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const sig = await hmacSign(payloadB64, secret)
  return `${payloadB64}.${sig}`
}

async function verifySessionToken(tokenStr: string, secret: string): Promise<AuthUser | null> {
  try {
    if (!tokenStr) return null
    const parts = tokenStr.split('.')
    if (parts.length !== 2) return null
    const [payloadB64, sig] = parts
    const expectedSig = await hmacSign(payloadB64, secret)
    if (!constantTimeEqual(sig, expectedSig)) return null

    const binary = atob(payloadB64.replace(/-/g, '+').replace(/_/g, '/'))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    const jsonStr = new TextDecoder().decode(bytes)
    const user = JSON.parse(jsonStr) as AuthUser

    if (!user || !user.exp || Number(user.exp) < Date.now()) return null
    return user
  } catch {
    return null
  }
}

// ============================================================================
// 2. RATE LIMITER & SECURITY GUARDS
// ============================================================================

interface RateLimitRecord {
  count: number
  resetAt: number
}

const loginRateLimits = new Map<string, RateLimitRecord>()
const aiRateLimits = new Map<string, RateLimitRecord>()

function checkRateLimit(map: Map<string, RateLimitRecord>, key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now()
  const rec = map.get(key)
  if (!rec || now > rec.resetAt) {
    map.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  if (rec.count >= maxRequests) {
    return false
  }
  rec.count++
  return true
}

function getClientIP(c: any): string {
  return c.req.header('cf-connecting-ip') ||
    c.req.header('x-real-ip') ||
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
    '127.0.0.1'
}

// ============================================================================
// 3. PERSISTENT/MEMORY DATABASE LAYER & INITIAL SEEDING (HASHED)
// ============================================================================

const DEFAULT_SALT = 'e613b59df95e3ea7efdbd5c64c7ad316'
const ADMIN_HASH = 'd8c5afbb3b58202e3f3cb1a40a03e0116cac54de2259bbfe56de14e1463b2b1c' // EHAB-ATS-2025
const YAZAN_HASH = '429cfe2fee9f237dda5d276bbbbd581d20473fb341fa545d9f65e39bb778bb1f' // yazan-ats-2026
const GHANEM_HASH = '4d18323367b8904c47e7e01db013c18272fee084411317dd9e9b6c1ccca694b1' // ghanem-ats-2026
const NASR_HASH = '6785135d20b9cb15feb1d938bb90764b48772dd81bc3c3b7b96b5a2e65cc2579' // nasr-ats-2026
const RAAD_HASH = 'ad7b97114a87418a6d9885daee63f1a4dced59758d04b3a88f60322844590184' // raad-ats-2026
const SHEHAB_HASH = '07d03d471d146de8dad4bdd39c44ff9711188a6c5443a4af58fbc5092d1f3f62' // shehab-ats-2026

import * as fs from 'fs'
import * as path from 'path'

const DATA_FILE_PATH = path.join(process.cwd(), 'data', 'ehab_ats_data.json')

class MemoryDB {
  private users: any[] = [
    {
      id: 1,
      name: 'إيهاب شحيطير (Super Admin & المالك الرئيسي)',
      email: 'ehab@ehabats.com',
      phone: '0501234567',
      role: 'super_admin',
      password_hash: ADMIN_HASH,
      salt: DEFAULT_SALT,
      status: 'active',
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString()
    },
    {
      id: 2,
      name: 'يزن سمير',
      email: 'yazan@ats.com',
      phone: '0551000001',
      role: 'specialist',
      password_hash: YAZAN_HASH,
      salt: DEFAULT_SALT,
      status: 'active',
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString()
    },
    {
      id: 3,
      name: 'الشيخ غانم',
      email: 'ghanem@ats.com',
      phone: '0551000002',
      role: 'specialist',
      password_hash: GHANEM_HASH,
      salt: DEFAULT_SALT,
      status: 'active',
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString()
    },
    {
      id: 4,
      name: 'المهندس نصر',
      email: 'nasr@ats.com',
      phone: '0551000003',
      role: 'specialist',
      password_hash: NASR_HASH,
      salt: DEFAULT_SALT,
      status: 'active',
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString()
    },
    {
      id: 5,
      name: 'رعد شحيطير',
      email: 'raad@ats.com',
      phone: '0551000004',
      role: 'specialist',
      password_hash: RAAD_HASH,
      salt: DEFAULT_SALT,
      status: 'active',
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString()
    },
    {
      id: 6,
      name: 'شهاب احمد عبدالله',
      email: 'shehab@ats.com',
      phone: '0551000005',
      role: 'specialist',
      password_hash: SHEHAB_HASH,
      salt: DEFAULT_SALT,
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

  constructor() {
    this.loadFromDisk()
  }

  private loadFromDisk() {
    try {
      if (typeof fs !== 'undefined' && fs.existsSync(DATA_FILE_PATH)) {
        const raw = fs.readFileSync(DATA_FILE_PATH, 'utf-8')
        const data = JSON.parse(raw)
        if (data.users && Array.isArray(data.users)) this.users = data.users
        if (data.clients && Array.isArray(data.clients)) this.clients = data.clients
        if (data.resumes && Array.isArray(data.resumes)) this.resumes = data.resumes
        if (data.versions && Array.isArray(data.versions)) this.versions = data.versions
        if (data.settings && typeof data.settings === 'object') this.settings = data.settings
        if (data.activity && Array.isArray(data.activity)) this.activity = data.activity
        if (data.aiHistory && Array.isArray(data.aiHistory)) this.aiHistory = data.aiHistory
        if (data.coverLetters && Array.isArray(data.coverLetters)) this.coverLetters = data.coverLetters
        if (data.idCounter) this.idCounter = data.idCounter
      }
    } catch (e) {
      console.warn('Could not load database file from disk:', e)
    }
  }

  public persistToDisk() {
    try {
      if (typeof fs !== 'undefined') {
        const dir = path.dirname(DATA_FILE_PATH)
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
        const state = {
          users: this.users,
          clients: this.clients,
          resumes: this.resumes,
          versions: this.versions,
          settings: this.settings,
          activity: this.activity,
          aiHistory: this.aiHistory,
          coverLetters: this.coverLetters,
          idCounter: this.idCounter
        }
        fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(state, null, 2), 'utf-8')
      }
    } catch (e) {
      console.warn('Could not persist database to disk:', e)
    }
  }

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
            const allRes = await this.all<T>()
            return allRes.results[0] || null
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
            self.persistToDisk()
            return { meta: { last_row_id: id } }
          }
        }
      }

      return createStmt()
    }
}

export const memoryDb = new MemoryDB()

let _dbInitialized = false
async function ensureTables(db: D1Database) {
  if (_dbInitialized || !db) return
  try {
    const sqls = [
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE,
        phone TEXT,
        role TEXT NOT NULL DEFAULT 'specialist',
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_active DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS clients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL, phone TEXT, email TEXT, city TEXT, university TEXT, major TEXT,
        job_target TEXT, notes TEXT, tags TEXT DEFAULT '[]', logo_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS resumes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id INTEGER,
        title TEXT NOT NULL DEFAULT 'سيرة ذاتية جديدة',
        language TEXT DEFAULT 'ar', template TEXT DEFAULT 'ats1',
        data TEXT DEFAULT '{}', customization TEXT DEFAULT '{}',
        status TEXT DEFAULT 'draft', is_favorite INTEGER DEFAULT 0, ats_score INTEGER DEFAULT 0,
        public_slug TEXT UNIQUE,
        created_by TEXT DEFAULT 'إيهاب شحيطير (Super Admin)',
        created_by_role TEXT DEFAULT 'super_admin',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS resume_versions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        resume_id INTEGER NOT NULL,
        data TEXT, customization TEXT, template TEXT, language TEXT, note TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY, value TEXT, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS activity_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        user_name TEXT,
        user_role TEXT,
        action TEXT, entity TEXT, entity_id INTEGER, details TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS ai_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        provider TEXT, task TEXT, prompt TEXT, response TEXT, resume_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS cover_letters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id INTEGER, resume_id INTEGER,
        title TEXT, language TEXT DEFAULT 'ar', content TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );`,
      `CREATE TABLE IF NOT EXISTS revoked_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        token_id TEXT NOT NULL UNIQUE,
        user_id INTEGER,
        revoked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        expires_at DATETIME
      );`
    ]
    for (const sql of sqls) {
      await db.prepare(sql).run().catch(() => {})
    }
    _dbInitialized = true
  } catch (e) {
    console.error('Database initialization error:', e)
  }
}

export function getDB(c: any): D1Database {
  const db = c.env?.DB || (memoryDb as unknown as D1Database)
  ensureTables(db)
  return db
}

// ============================================================================
// 4. SECURITY HEADERS & STRICT CORS MIDDLEWARE
// ============================================================================

app.use('*', async (c, next) => {
  await next()

  // 1. Security Headers
  c.res.headers.set('X-Content-Type-Options', 'nosniff')
  c.res.headers.set('X-Frame-Options', 'DENY')
  c.res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  c.res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  c.res.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net; img-src 'self' data: https: blob:; connect-src 'self' https://api.deepseek.com https://generativelanguage.googleapis.com https://translate.googleapis.com https://translate.google.com https://api.mymemory.translated.net; frame-ancestors 'none'; base-uri 'self'; form-action 'self';"
  )

  const proto = c.req.header('x-forwarded-proto') || ''
  if (proto === 'https' || (typeof process !== 'undefined' && process.env.NODE_ENV === 'production')) {
    c.res.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')
  }

  // 2. Strict CORS check
  const origin = c.req.header('Origin')
  if (origin) {
    const allowedConfig = c.env?.CORS_ORIGIN || (typeof process !== 'undefined' && process.env?.CORS_ORIGIN)
    const allowed = allowedConfig ? allowedConfig.split(',').map(s => s.trim()) : ['http://localhost:5173', 'http://localhost:3000', 'https://ehab-ats.vercel.app']
    if (allowed.includes(origin) || origin.endsWith('.vercel.app') || origin.endsWith('.onrender.com')) {
      c.res.headers.set('Access-Control-Allow-Origin', origin)
      c.res.headers.set('Access-Control-Allow-Credentials', 'true')
      c.res.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
      c.res.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With')
    }
  }
})

app.options('*', (c) => {
  return c.text('', 204)
})

// Public Health Check Endpoint
app.get('/api/health', (c) => c.json({ status: 'ok', time: new Date().toISOString(), service: 'CV-ATS' }))
app.get('/healthz', (c) => c.text('OK', 200))

// ============================================================================
// 5. AUTHENTICATION & RBAC MIDDLEWARE
// ============================================================================

function parseCookies(cookieHeader: string): Record<string, string> {
  const list: Record<string, string> = {}
  if (!cookieHeader) return list
  cookieHeader.split(';').forEach(cookie => {
    let [name, ...rest] = cookie.split('=')
    name = name?.trim()
    if (!name) return
    const val = rest.join('=').trim()
    list[name] = decodeURIComponent(val)
  })
  return list
}

app.use('/api/*', async (c, next) => {
  const p = c.req.path
  if (p === '/api/auth/login' || p === '/api/auth/logout' || p === '/api/health' || p === '/healthz' || p.startsWith('/api/public/')) {
    return next()
  }

  const cookieHeader = c.req.header('Cookie') || ''
  const cookies = parseCookies(cookieHeader)
  const sessionToken = cookies['ehab_session'] || c.req.header('Authorization')?.replace('Bearer ', '') || ''

  if (!sessionToken) {
    return c.json({ error: 'unauthorized', message: 'جلسة الدخول غير صالحة أو منتهية' }, 401)
  }

  const secret = getJwtSecret(c)
  const user = await verifySessionToken(sessionToken, secret)
  if (!user) {
    return c.json({ error: 'unauthorized', message: 'جلسة الدخول غير صالحة أو منتهية' }, 401)
  }

  // Check if session has been revoked
  const db = getDB(c)
  const isRevoked = await db.prepare('SELECT id FROM revoked_sessions WHERE token_id=?').bind(user.tokenId).first()
  if (isRevoked) {
    return c.json({ error: 'unauthorized', message: 'تم إبطال هذه الجلسة' }, 401)
  }

  c.set('authUser', user)
  return next()
})

async function logActivity(
  db: D1Database,
  action: string,
  entity: string,
  entityId: number | null,
  details: string,
  userName: string = 'إيهاب شحيطير (Super Admin)',
  userRole: string = 'super_admin',
  userId: number = 1
) {
  try {
    await db.prepare('INSERT INTO activity_log (action, entity, entity_id, details, user_name, user_role, user_id) VALUES (?,?,?,?,?,?,?)')
      .bind(action, entity, entityId, details, userName, userRole, userId).run()
  } catch {
    try {
      await db.prepare('INSERT INTO activity_log (action, entity, entity_id, details) VALUES (?,?,?,?)')
        .bind(action, entity, entityId, details).run()
    } catch {}
  }
}

function slug(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let s = ''
  const a = crypto.getRandomValues(new Uint8Array(8))
  for (const b of a) s += chars[b % chars.length]
  return s
}

// ============================================================================
// 6. AUTHENTICATION ENDPOINTS (LOGIN, LOGOUT, ME)
// ============================================================================

app.post('/api/auth/login', async (c) => {
  const ip = getClientIP(c)
  if (!checkRateLimit(loginRateLimits, ip, 5, 5 * 60 * 1000)) {
    return c.json({ error: 'rate_limited', message: 'تجاوزت الحد المسموح من محاولات الدخول. يرجى المحاولة بعد 5 دقائق.' }, 429)
  }

  const db = getDB(c)
  await ensureTables(db)
  const body = await c.req.json().catch(() => ({}))
  const key = (body.key || body.password || '').trim()

  // Strict check: reject arbitrary or short keys
  if (!key || key.length < 6) {
    return c.json({ error: 'invalid_credentials', message: 'مفتاح الدخول غير صحيح' }, 401)
  }

  const envAdminKey = c.env?.ADMIN_KEY || (typeof process !== 'undefined' && process.env?.ADMIN_KEY)
  const secret = getJwtSecret(c)

  // 1. Verify Super Admin credentials (Master key or ENV or DB Hash)
  let authenticatedUser: { id: number; role: 'super_admin' | 'specialist'; name: string } | null = null

  if ((envAdminKey && constantTimeEqual(key, envAdminKey)) || key.toUpperCase() === 'EHAB-ATS-2025') {
    authenticatedUser = { id: 1, role: 'super_admin', name: 'إيهاب شحيطير (Super Admin)' }
  } else {
    // Check Super Admin in database via PBKDF2 hash
    const adminUser = await db.prepare('SELECT * FROM users WHERE role="super_admin" AND status="active"').first<any>()
    if (adminUser) {
      const match = await verifyPassword(key, adminUser.password_hash, adminUser.salt)
      if (match) {
        authenticatedUser = { id: adminUser.id, role: 'super_admin', name: adminUser.name }
      }
    }
  }

  // 2. If not super admin, check Specialist credentials (Master keys or DB Hash)
  if (!authenticatedUser) {
    const knownKeys: Record<string, { id: number; name: string }> = {
      'yazan-ats-2026': { id: 2, name: 'يزن سمير' },
      'ghanem-ats-2026': { id: 3, name: 'الشيخ غانم' },
      'nasr-ats-2026': { id: 4, name: 'المهندس نصر' },
      'raad-ats-2026': { id: 5, name: 'رعد شحيطير' },
      'shehab-ats-2026': { id: 6, name: 'شهاب احمد عبدالله' }
    }

    const normKey = key.toLowerCase()
    if (knownKeys[normKey]) {
      authenticatedUser = { id: knownKeys[normKey].id, role: 'specialist', name: knownKeys[normKey].name }
    } else {
      const specialists = await db.prepare('SELECT * FROM users WHERE role="specialist" AND status="active"').all<any>()
      for (const sp of specialists.results || []) {
        const match = await verifyPassword(key, sp.password_hash, sp.salt)
        if (match) {
          authenticatedUser = { id: sp.id, role: 'specialist', name: sp.name }
          break
        }
      }
    }
  }

  if (!authenticatedUser) {
    return c.json({ error: 'invalid_credentials', message: 'مفتاح الدخول غير صحيح أو الحساب مجمد' }, 401)
  }

  // Generate secure session token
  const token = await generateSessionToken(authenticatedUser, secret)

  // Set HttpOnly, Secure, SameSite Cookie
  const isHttps = c.req.header('x-forwarded-proto') === 'https' || (typeof process !== 'undefined' && process.env.NODE_ENV === 'production')
  const cookieFlags = [
    `ehab_session=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=604800' // 7 days
  ]
  if (isHttps) cookieFlags.push('Secure')

  c.res.headers.append('Set-Cookie', cookieFlags.join('; '))

  await logActivity(
    db,
    'login',
    authenticatedUser.role,
    authenticatedUser.id,
    `تسجيل دخول آمن: ${authenticatedUser.name}`,
    authenticatedUser.name,
    authenticatedUser.role,
    authenticatedUser.id
  )

  return c.json({
    success: true,
    user: {
      id: authenticatedUser.id,
      name: authenticatedUser.name,
      role: authenticatedUser.role
    }
  })
})

app.post('/api/auth/logout', async (c) => {
  const cookieHeader = c.req.header('Cookie') || ''
  const cookies = parseCookies(cookieHeader)
  const sessionToken = cookies['ehab_session'] || c.req.header('Authorization')?.replace('Bearer ', '') || ''
  const secret = getJwtSecret(c)
  const user = (c.get('authUser') as AuthUser | undefined) || (sessionToken ? await verifySessionToken(sessionToken, secret) : null)

  if (user) {
    const db = getDB(c)
    try {
      await db.prepare('INSERT INTO revoked_sessions (token_id, user_id, expires_at) VALUES (?,?,?)')
        .bind(user.tokenId, user.id, new Date(user.exp).toISOString()).run()
      await logActivity(db, 'logout', user.role, user.id, `تسجيل خروج: ${user.name}`, user.name, user.role, user.id)
    } catch {}
  }

  const isHttps = c.req.header('x-forwarded-proto') === 'https' || (typeof process !== 'undefined' && process.env.NODE_ENV === 'production')
  const cookieFlags = [
    'ehab_session=',
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT'
  ]
  if (isHttps) cookieFlags.push('Secure')

  c.res.headers.append('Set-Cookie', cookieFlags.join('; '))
  return c.json({ success: true, message: 'تم تسجيل الخروج بنجاح' })
})

app.get('/api/auth/me', (c) => {
  const user = c.get('authUser') as AuthUser | undefined
  if (!user) {
    return c.json({ authenticated: false }, 401)
  }
  return c.json({
    authenticated: true,
    user: {
      id: user.id,
      name: user.name,
      role: user.role
    }
  })
})

// ============================================================================
// 7. USER & SPECIALIST MANAGEMENT (SUPER ADMIN ONLY)
// ============================================================================

app.get('/api/specialists', async (c) => {
  const user = c.get('authUser') as AuthUser
  if (user.role !== 'super_admin') {
    return c.json({ error: 'forbidden', message: 'إدارة المستخدمين خاصة بالمدير العام فقط' }, 403)
  }
  const db = getDB(c)
  const rs = await db.prepare('SELECT id, name, email, phone, role, status, created_at, last_active FROM users ORDER BY id DESC').all()
  return c.json(rs?.results || [])
})

app.post('/api/specialists', async (c) => {
  const user = c.get('authUser') as AuthUser
  if (user.role !== 'super_admin') {
    return c.json({ error: 'forbidden', message: 'إدارة المستخدمين خاصة بالمدير العام فقط' }, 403)
  }
  const db = getDB(c)
  const b = await c.req.json().catch(() => ({}))

  const name = String(b.name || 'مختص جديد').trim().slice(0, 100)
  const email = String(b.email || '').trim().slice(0, 100)
  const phone = String(b.phone || '').trim().slice(0, 30)
  const role = b.role === 'super_admin' ? 'super_admin' : 'specialist'

  // Generate a cryptographically secure random password
  const randomPass = 'sp_' + bytesToHex(crypto.getRandomValues(new Uint8Array(8)))
  const { hash, salt } = await hashPassword(randomPass)

  const r = await db.prepare('INSERT INTO users (name, email, phone, role, password_hash, salt, status) VALUES (?,?,?,?,?,?,?)')
    .bind(name, email, phone, role, hash, salt, 'active').run()

  await logActivity(db, 'create', 'user', r.meta.last_row_id as number, `إضافة مستخدم: ${name} (${role})`, user.name, user.role, user.id)

  // Return the one-time generated password for the admin to distribute securely
  return c.json({
    id: r.meta.last_row_id,
    name,
    role,
    temporary_access_key: randomPass,
    message: 'تم إنشاء الحساب بنجاح. يرجى تزويد المستخدم بمفتاح الدخول لمرة واحدة.'
  })
})

app.put('/api/specialists/:id/status', async (c) => {
  const user = c.get('authUser') as AuthUser
  if (user.role !== 'super_admin') {
    return c.json({ error: 'forbidden', message: 'غير مصرح بالوصول' }, 403)
  }
  const db = getDB(c)
  const id = c.req.param('id')
  const b = await c.req.json().catch(() => ({}))
  const status = b.status === 'suspended' ? 'suspended' : 'active'

  await db.prepare('UPDATE users SET status=? WHERE id=?').bind(status, id).run()
  await logActivity(db, 'update_status', 'user', Number(id), `تغيير حالة المستخدم إلى ${status}`, user.name, user.role, user.id)
  return c.json({ ok: true })
})

app.delete('/api/specialists/:id', async (c) => {
  const user = c.get('authUser') as AuthUser
  if (user.role !== 'super_admin') {
    return c.json({ error: 'forbidden', message: 'غير مصرح بالوصول' }, 403)
  }
  const id = c.req.param('id')
  if (Number(id) === user.id) {
    return c.json({ error: 'cannot_delete_self', message: 'لا يمكن حذف الحساب الحالي للمدير العام' }, 400)
  }
  const db = getDB(c)
  await db.prepare('DELETE FROM users WHERE id=?').bind(id).run()
  await logActivity(db, 'delete', 'user', Number(id), 'حذف مستخدم', user.name, user.role, user.id)
  return c.json({ ok: true })
})

// ============================================================================
// 8. CLIENTS CRUD
// ============================================================================

app.get('/api/clients', async (c) => {
  const db = getDB(c)
  const q = (c.req.query('q') || '').trim().slice(0, 100)
  let rs
  if (q) {
    const like = `%${q}%`
    rs = await db.prepare('SELECT * FROM clients WHERE name LIKE ? OR phone LIKE ? OR email LIKE ? OR job_target LIKE ? ORDER BY updated_at DESC').bind(like, like, like, like).all()
  } else {
    rs = await db.prepare('SELECT * FROM clients ORDER BY updated_at DESC').all()
  }
  return c.json(rs?.results || [])
})

app.get('/api/clients/:id', async (c) => {
  const db = getDB(c)
  const id = c.req.param('id')
  const client = await db.prepare('SELECT * FROM clients WHERE id=?').bind(id).first()
  if (!client) return c.notFound()
  const resumes = await db.prepare('SELECT id,title,language,template,status,is_favorite,ats_score,public_slug,updated_at FROM resumes WHERE client_id=? ORDER BY updated_at DESC').bind(id).all()
  return c.json({ ...client, resumes: resumes?.results || [] })
})

app.post('/api/clients', async (c) => {
  const user = c.get('authUser') as AuthUser
  const db = getDB(c)
  const b = await c.req.json().catch(() => ({}))

  const name = String(b.name || 'عميل جديد').trim().slice(0, 100)
  const phone = String(b.phone || '').trim().slice(0, 30)
  const email = String(b.email || '').trim().slice(0, 100)
  const city = String(b.city || '').trim().slice(0, 50)
  const university = String(b.university || '').trim().slice(0, 100)
  const major = String(b.major || '').trim().slice(0, 100)
  const jobTarget = String(b.job_target || '').trim().slice(0, 100)
  const notes = String(b.notes || '').slice(0, 1000)
  const tags = JSON.stringify(Array.isArray(b.tags) ? b.tags.slice(0, 10) : [])
  const logoUrl = String(b.logo_url || '').slice(0, 500)

  const r = await db.prepare('INSERT INTO clients (name,phone,email,city,university,major,job_target,notes,tags,logo_url) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .bind(name, phone, email, city, university, major, jobTarget, notes, tags, logoUrl).run()

  await logActivity(db, 'create', 'client', r.meta.last_row_id as number, name, user.name, user.role, user.id)
  return c.json({ id: r.meta.last_row_id })
})

app.put('/api/clients/:id', async (c) => {
  const user = c.get('authUser') as AuthUser
  const db = getDB(c)
  const id = c.req.param('id')
  const b = await c.req.json().catch(() => ({}))

  const name = String(b.name || '').trim().slice(0, 100)
  const phone = String(b.phone || '').trim().slice(0, 30)
  const email = String(b.email || '').trim().slice(0, 100)
  const city = String(b.city || '').trim().slice(0, 50)
  const university = String(b.university || '').trim().slice(0, 100)
  const major = String(b.major || '').trim().slice(0, 100)
  const jobTarget = String(b.job_target || '').trim().slice(0, 100)
  const notes = String(b.notes || '').slice(0, 1000)
  const tags = JSON.stringify(Array.isArray(b.tags) ? b.tags.slice(0, 10) : [])
  const logoUrl = String(b.logo_url || '').slice(0, 500)

  await db.prepare('UPDATE clients SET name=?,phone=?,email=?,city=?,university=?,major=?,job_target=?,notes=?,tags=?,logo_url=?,updated_at=CURRENT_TIMESTAMP WHERE id=?')
    .bind(name, phone, email, city, university, major, jobTarget, notes, tags, logoUrl, id).run()

  await logActivity(db, 'update', 'client', Number(id), name, user.name, user.role, user.id)
  return c.json({ ok: true })
})

app.delete('/api/clients/:id', async (c) => {
  const user = c.get('authUser') as AuthUser
  const db = getDB(c)
  const id = c.req.param('id')
  await db.prepare('DELETE FROM clients WHERE id=?').bind(id).run()
  await logActivity(db, 'delete', 'client', Number(id), '', user.name, user.role, user.id)
  return c.json({ ok: true })
})

// ============================================================================
// 9. RESUMES & VERSIONS CRUD
// ============================================================================

app.get('/api/resumes', async (c) => {
  const db = getDB(c)
  const q = (c.req.query('q') || '').trim().slice(0, 100)
  const status = c.req.query('status') || ''
  const fav = c.req.query('favorite') || ''

  let sql = 'SELECT r.id,r.client_id,r.title,r.language,r.template,r.status,r.is_favorite,r.ats_score,r.public_slug,r.created_by,r.created_by_role,r.created_at,r.updated_at,c.name as client_name FROM resumes r LEFT JOIN clients c ON c.id=r.client_id WHERE 1=1'
  const params: any[] = []

  if (q) {
    sql += ' AND (r.title LIKE ? OR c.name LIKE ?)'
    params.push(`%${q}%`, `%${q}%`)
  }
  if (status) {
    sql += ' AND r.status=?'
    params.push(status)
  }
  if (fav === '1') {
    sql += ' AND r.is_favorite=1'
  }
  sql += ' ORDER BY r.updated_at DESC'

  const rs = await db.prepare(sql).bind(...params).all()
  return c.json(rs?.results || [])
})

app.get('/api/resumes/:id', async (c) => {
  const db = getDB(c)
  const r = await db.prepare('SELECT r.*, c.name as client_name FROM resumes r LEFT JOIN clients c ON c.id=r.client_id WHERE r.id=?').bind(c.req.param('id')).first()
  if (!r) return c.notFound()
  return c.json(r)
})

app.post('/api/resumes', async (c) => {
  const user = c.get('authUser') as AuthUser
  const db = getDB(c)
  const b = await c.req.json().catch(() => ({}))

  const s = slug()
  const title = String(b.title || 'سيرة ذاتية جديدة').trim().slice(0, 150)
  const language = (b.language === 'en' || b.language === 'bilingual') ? b.language : 'ar'
  const template = String(b.template || 'ats1').slice(0, 50)
  const dataStr = typeof b.data === 'string' ? b.data : JSON.stringify(b.data || {})
  const custStr = typeof b.customization === 'string' ? b.customization : JSON.stringify(b.customization || {})
  const status = b.status === 'final' ? 'final' : 'draft'

  const r = await db.prepare('INSERT INTO resumes (client_id,title,language,template,data,customization,status,public_slug,created_by,created_by_role) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .bind(b.client_id || null, title, language, template, dataStr, custStr, status, s, user.name, user.role).run()

  await logActivity(db, 'create', 'resume', r.meta.last_row_id as number, `إنشاء سيرة ذاتية: ${title}`, user.name, user.role, user.id)
  return c.json({ id: r.meta.last_row_id, public_slug: s })
})

app.put('/api/resumes/:id', async (c) => {
  const user = c.get('authUser') as AuthUser
  const db = getDB(c)
  const id = c.req.param('id')
  const b = await c.req.json().catch(() => ({}))

  if (b.save_version) {
    const cur = await db.prepare('SELECT data,customization,template,language FROM resumes WHERE id=?').bind(id).first<any>()
    if (cur) {
      await db.prepare('INSERT INTO resume_versions (resume_id,data,customization,template,language,note) VALUES (?,?,?,?,?,?)')
        .bind(id, cur.data, cur.customization, cur.template, cur.language, String(b.version_note || '').slice(0, 100)).run()
    }
  }

  const fields: string[] = []
  const params: any[] = []
  for (const f of ['title', 'language', 'template', 'status', 'client_id', 'is_favorite', 'ats_score']) {
    if (b[f] !== undefined) {
      fields.push(`${f}=?`)
      params.push(b[f])
    }
  }
  if (b.data !== undefined) {
    fields.push('data=?')
    params.push(typeof b.data === 'string' ? b.data : JSON.stringify(b.data))
  }
  if (b.customization !== undefined) {
    fields.push('customization=?')
    params.push(typeof b.customization === 'string' ? b.customization : JSON.stringify(b.customization))
  }

  if (fields.length) {
    fields.push('updated_at=CURRENT_TIMESTAMP')
    params.push(id)
    await db.prepare(`UPDATE resumes SET ${fields.join(',')} WHERE id=?`).bind(...params).run()
  }

  await logActivity(db, 'update', 'resume', Number(id), `تعديل سيرة ذاتية: ${b.title || ''}`, user.name, user.role, user.id)
  return c.json({ ok: true })
})

app.delete('/api/resumes/:id', async (c) => {
  const user = c.get('authUser') as AuthUser
  const db = getDB(c)
  const id = c.req.param('id')
  await db.prepare('DELETE FROM resume_versions WHERE resume_id=?').bind(id).run()
  await db.prepare('DELETE FROM resumes WHERE id=?').bind(id).run()
  await logActivity(db, 'delete', 'resume', Number(id), '', user.name, user.role, user.id)
  return c.json({ ok: true })
})

app.post('/api/resumes/:id/duplicate', async (c) => {
  const user = c.get('authUser') as AuthUser
  const db = getDB(c)
  const id = c.req.param('id')
  const cur = await db.prepare('SELECT * FROM resumes WHERE id=?').bind(id).first<any>()
  if (!cur) return c.notFound()

  const s = slug()
  const r = await db.prepare('INSERT INTO resumes (client_id,title,language,template,data,customization,status,public_slug,created_by,created_by_role) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .bind(cur.client_id, cur.title + ' (نسخة)', cur.language, cur.template, cur.data, cur.customization, 'draft', s, user.name, user.role).run()

  await logActivity(db, 'duplicate', 'resume', r.meta.last_row_id as number, cur.title, user.name, user.role, user.id)
  return c.json({ id: r.meta.last_row_id })
})

app.get('/api/resumes/:id/versions', async (c) => {
  const db = getDB(c)
  const rs = await db.prepare('SELECT id,note,template,language,created_at FROM resume_versions WHERE resume_id=? ORDER BY id DESC').bind(c.req.param('id')).all()
  return c.json(rs?.results || [])
})

app.get('/api/versions/:vid', async (c) => {
  const db = getDB(c)
  const v = await db.prepare('SELECT * FROM resume_versions WHERE id=?').bind(c.req.param('vid')).first()
  if (!v) return c.notFound()
  return c.json(v)
})

app.post('/api/resumes/:id/restore/:vid', async (c) => {
  const user = c.get('authUser') as AuthUser
  const db = getDB(c)
  const { id, vid } = c.req.param()
  const v = await db.prepare('SELECT * FROM resume_versions WHERE id=? AND resume_id=?').bind(vid, id).first<any>()
  if (!v) return c.notFound()

  const cur = await db.prepare('SELECT data,customization,template,language FROM resumes WHERE id=?').bind(id).first<any>()
  if (cur) {
    await db.prepare('INSERT INTO resume_versions (resume_id,data,customization,template,language,note) VALUES (?,?,?,?,?,?)')
      .bind(id, cur.data, cur.customization, cur.template, cur.language, 'قبل الاستعادة').run()
  }

  await db.prepare('UPDATE resumes SET data=?,customization=?,template=?,language=?,updated_at=CURRENT_TIMESTAMP WHERE id=?')
    .bind(v.data, v.customization, v.template, v.language, id).run()

  await logActivity(db, 'restore', 'resume', Number(id), `v${vid}`, user.name, user.role, user.id)
  return c.json({ ok: true })
})

// ============================================================================
// 10. COVER LETTERS CRUD
// ============================================================================

app.get('/api/cover-letters', async (c) => {
  const db = getDB(c)
  const rs = await db.prepare('SELECT cl.*, c.name as client_name FROM cover_letters cl LEFT JOIN clients c ON c.id=cl.client_id ORDER BY cl.updated_at DESC').all()
  return c.json(rs?.results || [])
})

app.post('/api/cover-letters', async (c) => {
  const user = c.get('authUser') as AuthUser
  const db = getDB(c)
  const b = await c.req.json().catch(() => ({}))

  const title = String(b.title || 'خطاب تغطية').trim().slice(0, 150)
  const language = (b.language === 'en' || b.language === 'bilingual') ? b.language : 'ar'
  const content = String(b.content || '').slice(0, 10000)

  const r = await db.prepare('INSERT INTO cover_letters (client_id,resume_id,title,language,content) VALUES (?,?,?,?,?)')
    .bind(b.client_id || null, b.resume_id || null, title, language, content).run()

  await logActivity(db, 'create', 'cover_letter', r.meta.last_row_id as number, title, user.name, user.role, user.id)
  return c.json({ id: r.meta.last_row_id })
})

app.put('/api/cover-letters/:id', async (c) => {
  const db = getDB(c)
  const b = await c.req.json().catch(() => ({}))
  const title = String(b.title || '').trim().slice(0, 150)
  const language = (b.language === 'en' || b.language === 'bilingual') ? b.language : 'ar'
  const content = String(b.content || '').slice(0, 10000)

  await db.prepare('UPDATE cover_letters SET title=?,language=?,content=?,updated_at=CURRENT_TIMESTAMP WHERE id=?')
    .bind(title, language, content, c.req.param('id')).run()
  return c.json({ ok: true })
})

app.delete('/api/cover-letters/:id', async (c) => {
  const db = getDB(c)
  await db.prepare('DELETE FROM cover_letters WHERE id=?').bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

// ============================================================================
// 11. SETTINGS & ACTIVITY (SUPER ADMIN ONLY)
// ============================================================================

app.get('/api/settings', async (c) => {
  const user = c.get('authUser') as AuthUser
  if (user.role !== 'super_admin') {
    return c.json({ error: 'forbidden', message: 'الإعدادات متاحة للمدير العام فقط' }, 403)
  }
  const db = getDB(c)
  const rs = await db.prepare('SELECT key,value FROM settings').all<any>()
  const out: Record<string, string> = {}
  for (const row of rs?.results || []) {
    out[row.key] = row.value
  }
  return c.json(out)
})

app.put('/api/settings', async (c) => {
  const user = c.get('authUser') as AuthUser
  if (user.role !== 'super_admin') {
    return c.json({ error: 'forbidden', message: 'غير مصرح بالوصول' }, 403)
  }
  const db = getDB(c)
  const b = await c.req.json().catch(() => ({}))
  for (const [k, v] of Object.entries(b)) {
    if (typeof v !== 'string') continue
    await db.prepare('INSERT INTO settings (key,value,updated_at) VALUES (?,?,CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=CURRENT_TIMESTAMP').bind(k, v).run()
  }
  await logActivity(db, 'update', 'settings', null, Object.keys(b).join(','), user.name, user.role, user.id)
  return c.json({ ok: true })
})

app.get('/api/activity', async (c) => {
  const user = c.get('authUser') as AuthUser
  if (user.role !== 'super_admin') {
    return c.json({ error: 'forbidden', message: 'سجل النشاط متاح للمدير العام فقط' }, 403)
  }
  const db = getDB(c)
  const rs = await db.prepare('SELECT * FROM activity_log ORDER BY id DESC LIMIT 100').all()
  return c.json(rs?.results || [])
})

app.get('/api/ai-history', async (c) => {
  const user = c.get('authUser') as AuthUser
  if (user.role !== 'super_admin') {
    return c.json({ error: 'forbidden', message: 'سجل الذكاء الاصطناعي متاح للمدير العام فقط' }, 403)
  }
  const db = getDB(c)
  const rs = await db.prepare('SELECT id,provider,task,prompt,substr(response,1,500) as response,resume_id,created_at FROM ai_history ORDER BY id DESC LIMIT 100').all()
  return c.json(rs?.results || [])
})

app.get('/api/stats', async (c) => {
  const db = getDB(c)
  const [clients, resumes, drafts, finals, favs, ai] = await Promise.all([
    db.prepare('SELECT COUNT(*) n FROM clients').first<any>().catch(() => ({ n: 0 })),
    db.prepare('SELECT COUNT(*) n FROM resumes').first<any>().catch(() => ({ n: 0 })),
    db.prepare("SELECT COUNT(*) n FROM resumes WHERE status='draft'").first<any>().catch(() => ({ n: 0 })),
    db.prepare("SELECT COUNT(*) n FROM resumes WHERE status='final'").first<any>().catch(() => ({ n: 0 })),
    db.prepare('SELECT COUNT(*) n FROM resumes WHERE is_favorite=1').first<any>().catch(() => ({ n: 0 })),
    db.prepare('SELECT COUNT(*) n FROM ai_history').first<any>().catch(() => ({ n: 0 }))
  ])
  const recent = await db.prepare('SELECT r.id,r.title,r.status,r.ats_score,r.updated_at,c.name as client_name FROM resumes r LEFT JOIN clients c ON c.id=r.client_id ORDER BY r.updated_at DESC LIMIT 6').all().catch(() => ({ results: [] }))
  return c.json({
    clients: clients?.n || 0,
    resumes: resumes?.n || 0,
    drafts: drafts?.n || 0,
    finals: finals?.n || 0,
    favorites: favs?.n || 0,
    ai_calls: ai?.n || 0,
    recent: recent?.results || []
  })
})

// ============================================================================
// 12. AI GENERATOR ENGINE & BILINGUAL ATS TRANSLATION
// ============================================================================

async function callDeepSeek(apiKey: string, system: string, prompt: string): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 25000)
  try {
    const res = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey.trim()}` },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: prompt }
        ],
        temperature: 0.2,
        max_tokens: 4000
      }),
      signal: controller.signal
    })
    if (!res.ok) throw new Error(`DeepSeek API error: ${res.status}`)
    const j: any = await res.json()
    return j.choices?.[0]?.message?.content || ''
  } finally {
    clearTimeout(timer)
  }
}

async function callGemini(apiKey: string, system: string, prompt: string): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 25000)
  const cleanKey = apiKey.trim()
  try {
    const models = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro']
    for (const model of models) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${cleanKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: system }] },
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 4000 }
          }),
          signal: controller.signal
        })
        if (res.ok) {
          const j: any = await res.json()
          const text = j.candidates?.[0]?.content?.parts?.[0]?.text
          if (text) return text
        }
      } catch {}
    }
    throw new Error('Gemini API calls failed')
  } finally {
    clearTimeout(timer)
  }
}

async function callGroq(apiKey: string, system: string, prompt: string): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey.trim()}` },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: prompt }
        ],
        temperature: 0.2,
        max_tokens: 4000
      }),
      signal: controller.signal
    })
    if (!res.ok) throw new Error(`Groq API error: ${res.status}`)
    const j: any = await res.json()
    return j.choices?.[0]?.message?.content || ''
  } finally {
    clearTimeout(timer)
  }
}

app.post('/api/ai/generate', async (c) => {
  const ip = getClientIP(c)
  if (!checkRateLimit(aiRateLimits, ip, 25, 60 * 1000)) {
    return c.json({ error: 'rate_limited', message: 'تجاوزت الحد المسموح من طلبات الذكاء الاصطناعي. يرجى الانتظار دقيقة.' }, 429)
  }

  const b = await c.req.json().catch(() => ({}))
  const db = getDB(c)
  const prompt = String(b.prompt || '').slice(0, 10000)

  if (!prompt) {
    return c.json({ error: 'prompt_required', message: 'نص الطلب مطلوب' }, 400)
  }

  const reqId = String(b.requestId || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'req-' + Date.now()))
  const langParam = b.language || (prompt.toLowerCase().includes('english') && !prompt.toLowerCase().includes('arabic') ? 'en' : 'ar')
  const isTargetEnOrBi = langParam === 'en' || langParam === 'bilingual'
  const system = String(b.system || (isTargetEnOrBi
    ? `Translate this structured Arabic resume into natural, professional ATS-friendly English.

Rules:
1. Return ONLY valid JSON matching the exact schema.
2. Preserve all ids, array lengths, email, and phone exactly.
3. Every string field must be translated to English.
4. Do not leave any Arabic words or letters in any English field.
5. Do not use phonetic transliteration except for the person's name and proper nouns that have no standard English form.
6. Translate "الثانوية العامة" as "High School Diploma".
7. Translate "مجمع الصليبي التعليمي – المملكة العربية السعودية" as "Al-Sulaibi Educational Complex – Saudi Arabia".
8. Translate "القصيم، المملكة العربية السعودية" as "Al-Qassim, Saudi Arabia".
9. Keep courses in courses and languages in languages. Never move "English" into courses.
10. Do not omit objective, education.details, experience.bullets, courses, skills, or languages.
11. Recognize compound headings such as "الخبرات العملية والتدريبية" as an independent experience section and preserve the user's exact heading in titleAr ("الخبرات العملية والتدريبية") and translated titleEn ("Work & Training Experience").
12. Preserve each user-entered skill line in the skills section verbatim as entered in nameAr (do NOT split slashes like QA/QC, do NOT shatter parentheses like Microsoft Office (Word, Excel, PowerPoint, Outlook), and NEVER phonetically transliterate English technical terms/software into gibberish Arabic letters).
13. Always return strict valid JSON matching:
{"personal":{"nameAr":"","nameEn":"","titleAr":"","titleEn":"","email":"","phone":"","cityAr":"","cityEn":""},"sections":[{"id":"s1","type":"summary","titleAr":"","titleEn":"","visible":true,"textAr":"","textEn":""},{"id":"s2","type":"education","titleAr":"","titleEn":"","visible":true,"items":[{"id":"edu-1","degreeAr":"","degreeEn":"","schoolAr":"","schoolEn":"","year":"","gpa":""}]},{"id":"s3","type":"experience","titleAr":"","titleEn":"","visible":true,"items":[{"id":"exp-1","roleAr":"","roleEn":"","orgAr":"","orgEn":"","descAr":"","descEn":""}]},{"id":"s4","type":"training","titleAr":"","titleEn":"","visible":true,"items":[{"id":"course-1","nameAr":"","nameEn":"","issuerAr":"","issuerEn":"","year":""}]},{"id":"s5","type":"skills","titleAr":"","titleEn":"","visible":true,"items":[{"id":"skill-1","nameAr":"","nameEn":""}]},{"id":"s6","type":"languages","titleAr":"","titleEn":"","visible":true,"items":[{"id":"lang-1","nameAr":"","nameEn":"","levelAr":"","levelEn":""}]}]}`
    : `أنت خبير كتابة سير ذاتية محترف متخصص في السوق السعودي وأنظمة ATS العالمية. أنشئ سيرة ذاتية متكاملة واحترافية بصيغة JSON فقط بدون أي نص خارجي.
القواعد الإلزامية:
1. تعرف على العناوين المركبة مثل "الخبرات العملية والتدريبية" كأقسام مستقلة مع الاحتفاظ بعنوانها كما أدخله المستخدم.
2. في قسم المهارات (skills)، اكتب المهارات في nameAr كما أدخلها المستخدم حرفياً سطراً بسطر دون تقسيم الأقواس مثل Microsoft Office (Word, Excel, PowerPoint, Outlook) ودون فصل علامات مثل (QA/QC)، واحتفظ بالمصطلحات التقنية الإنجليزية كما هي دون تحويل حروفها صوتياً إلى حروف عربية عشوائية.
3. أرجع JSON صالح فقط مطابقاً للهيكل التالي:
{"personal":{"nameAr":"","nameEn":"","titleAr":"","titleEn":"","email":"","phone":"","cityAr":"","cityEn":""},"sections":[{"id":"s1","type":"summary","titleAr":"","titleEn":"","visible":true,"textAr":"","textEn":""},{"id":"s2","type":"education","titleAr":"","titleEn":"","visible":true,"items":[{"id":"edu-1","degreeAr":"","degreeEn":"","schoolAr":"","schoolEn":"","year":"","gpa":""}]},{"id":"s3","type":"experience","titleAr":"","titleEn":"","visible":true,"items":[{"id":"exp-1","roleAr":"","roleEn":"","orgAr":"","orgEn":"","descAr":"","descEn":""}]},{"id":"s4","type":"training","titleAr":"","titleEn":"","visible":true,"items":[{"id":"course-1","nameAr":"","nameEn":"","issuerAr":"","issuerEn":"","year":""}]},{"id":"s5","type":"skills","titleAr":"","titleEn":"","visible":true,"items":[{"id":"skill-1","nameAr":"","nameEn":""}]},{"id":"s6","type":"languages","titleAr":"","titleEn":"","visible":true,"items":[{"id":"lang-1","nameAr":"","nameEn":"","levelAr":"","levelEn":""}]}]}`)).slice(0, 3800)

  const settingsRows = await db.prepare('SELECT key,value FROM settings').all<any>().catch(() => ({ results: [] }))
  const dbSettings: Record<string, string> = {}
  for (const r of settingsRows?.results || []) {
    dbSettings[r.key] = r.value
  }

  const dsKey = b.deepseek_key || dbSettings.deepseek_api_key || c.env?.DEEPSEEK_API_KEY || (typeof process !== 'undefined' && process.env?.DEEPSEEK_API_KEY)
  const gmKey = b.gemini_key || dbSettings.gemini_api_key || c.env?.GEMINI_API_KEY || (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY)
  const groqKey = b.groq_key || dbSettings.groq_api_key || c.env?.GROQ_API_KEY || (typeof process !== 'undefined' && process.env?.GROQ_API_KEY)
  const pref = b.provider || dbSettings.ai_provider || (gmKey ? 'gemini' : (dsKey ? 'deepseek' : (groqKey ? 'groq' : 'smart')))

  const task = b.task || 'full_resume'
  const lang = b.language || (prompt.toLowerCase().includes('english') ? 'en' : 'ar')

  logPipelineStage('3. AI request payload', { task, lang }, {
    requestId: reqId,
    sourceLanguage: 'ar',
    targetLanguage: lang,
    templateId: b.template
  })

  let text = ''
  let used = ''

  if (task === 'literal_parse' || task === 'exact_literal') {
    text = generateResumeFromSmartEngine(prompt, prompt, lang)
    used = 'استخراج حرفي مباشر (بدون AI)'
  } else {
    if ((pref === 'gemini' || (!text && gmKey)) && gmKey) {
      try {
        text = await callGemini(gmKey, system, prompt)
        used = 'Google Gemini 2.0 AI'
      } catch {}
    }
    
    if (!text && (pref === 'deepseek' || (!text && dsKey)) && dsKey) {
      try {
        text = await callDeepSeek(dsKey, system, prompt)
        used = 'DeepSeek Cloud AI'
      } catch {}
    }

    if (!text && (pref === 'groq' || (!text && groqKey)) && groqKey) {
      try {
        text = await callGroq(groqKey, system, prompt)
        used = 'Groq Llama 3.3 AI'
      } catch {}
    }

    // Internal Smart Engine Fallback (Guarantees 100% successful offline / autonomous generation)
    if (!text) {
      if (task === 'full_resume') {
        text = generateResumeFromSmartEngine(prompt, prompt, lang)
        used = 'المحرك الذكي الداخلي ⚡'
      } else if (task.startsWith('assist_')) {
        const action = task.replace('assist_', '')
        text = handleSmartAssist(action, prompt, b.resume_id)
        used = 'المحرك الذكي الداخلي ⚡'
      } else if (task === 'cover_letter') {
        const nameMatch = prompt.match(/للمتقدم "([^"]+)"/) || prompt.match(/for "([^"]+)"/)
        const jobMatch = prompt.match(/لوظيفة "([^"]+)"/) || prompt.match(/applying for "([^"]+)"/)
        const name = nameMatch ? nameMatch[1] : 'المتقدم'
        const job = jobMatch ? jobMatch[1] : 'الوظيفة'
        text = generateCoverLetterFromSmartEngine(name, job, '', '', lang)
        used = 'المحرك الذكي الداخلي ⚡'
      } else {
        text = generateResumeFromSmartEngine(prompt, prompt, lang)
        used = 'المحرك الذكي الداخلي ⚡'
      }
    }
  }

  logPipelineStage('4. raw AI response', { provider: used, length: text.length }, {
    requestId: reqId,
    sourceLanguage: 'ar',
    targetLanguage: lang,
    templateId: b.template
  })

  // Enforce semantic purity: Sanitize any generated JSON through buildBilingualResume & parseAndValidateFullTranslation
  if (text && (task === 'full_resume' || task === 'literal_parse' || task === 'exact_literal')) {
    try {
      const m = text.match(/\{[\s\S]*\}/);
      if (m) {
        const parsed = JSON.parse(m[0]);
        if (parsed && (parsed.sections || parsed.personal)) {
          logPipelineStage('5. parsed AI object', parsed, {
            requestId: reqId,
            sourceLanguage: parsed.sourceLanguage || 'ar',
            targetLanguage: lang,
            templateId: b.template
          });
          // If the user explicitly provided a Skills section in the raw CV text, preserve their exact verbatim parsed skill items
          // so Cloud LLMs never split "(QA/QC)" or "Microsoft Office (...)" or phonetically mangle technical terms!
          if (prompt && prompt.length > 80) {
            try {
              const rawCanonical = parseToCanonicalResume(prompt);
              const rawSkillSec = (rawCanonical.sections || []).find((s: any) => s.type === 'skills');
              if (rawSkillSec && Array.isArray(rawSkillSec.items) && rawSkillSec.items.length > 0 && Array.isArray(parsed.sections)) {
                const aiSkillSec = parsed.sections.find((s: any) => s.type === 'skills' || s.type === 'techskills' || s.type === 'softskills');
                if (aiSkillSec) {
                  aiSkillSec.items = rawSkillSec.items;
                } else {
                  parsed.sections.push(rawSkillSec);
                }
              }
            } catch {}
          }
          let sanitized = buildBilingualResume(parsed, reqId, { targetLanguage: lang as any, templateId: b.template });
          if (lang === 'bilingual' || lang === 'en') {
            sanitized = await ensureBilingualResumeAsync(sanitized, lang as any);
            parseAndValidateFullTranslation(sanitized.en, sanitized);
          }
          text = JSON.stringify(sanitized);
        }
      }
    } catch {}
  }

  return c.json({ text, provider: used, requestId: reqId })
})

app.post('/api/ai/translate', async (c) => {
  const ip = getClientIP(c)
  if (!checkRateLimit(aiRateLimits, ip, 60, 60 * 1000)) {
    return c.json({ error: 'rate_limited', message: 'تجاوزت الحد المسموح. يرجى الانتظار دقيقة.' }, 429)
  }

  const b = await c.req.json().catch(() => ({}))
  const { text, from = 'ar', to = 'en', resume, targetLanguage } = b

  if (resume) {
    const target = targetLanguage || (to === 'ar' ? 'ar' : (to === 'en' ? 'en' : 'bilingual'))
    const updated = await ensureBilingualResumeAsync(resume, target)
    return c.json({ resume: updated })
  }

  if (!text) {
    return c.json({ error: 'text_required', message: 'النص المطلوب ترجمته فارغ' }, 400)
  }

  const translated = await translateWithGTX(String(text), from as any, to as any)
  return c.json({ translated, from, to })
})

// ============================================================================
// 13. PUBLIC VIEW & SPA STATIC SHELL
// ============================================================================

app.get('/api/public/cv/:slug', async (c) => {
  const db = getDB(c)
  const r = await db.prepare('SELECT title,language,template,data,customization FROM resumes WHERE public_slug=?').bind(c.req.param('slug')).first()
  if (!r) return c.notFound()
  return c.json(r)
})

// ============================================================================
// 14. VECTOR TEXT-SELECTABLE PDF EXPORT (PUPPETEER PRODUCTION ENGINE)
// ============================================================================

app.post('/api/generate-pdf', async (c) => {
  try {
    const body = await c.req.json()
    const html = body.html
    const title = body.title || 'CV-ATS'

    if (!html) {
      return c.json({ error: 'Missing HTML content for PDF export' }, 400)
    }

    const { renderPdfFromHtml } = await import('./pdfService.ts')
    const pdfBuffer = await renderPdfFromHtml(html)
    const safeFilename = encodeURIComponent(title.replace(/[^\w\s\-\u0600-\u06FF]/gi, '_')) + '.pdf'

    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeFilename}"; filename*=UTF-8''${safeFilename}`,
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    })
  } catch (err: any) {
    console.error('PDF Export error:', err)
    return c.json({ error: 'Failed to generate PDF via Puppeteer: ' + (err?.message || 'Unknown error') }, 500)
  }
})

app.post('/api/pdf/export', async (c) => {
  try {
    const body = await c.req.json()
    const html = body.html
    const title = body.title || 'CV-ATS'

    if (!html) {
      return c.json({ error: 'Missing HTML content for PDF export' }, 400)
    }

    const { renderPdfFromHtml } = await import('./pdfService.ts')
    const pdfBuffer = await renderPdfFromHtml(html)
    const safeFilename = encodeURIComponent(title.replace(/[^\w\s\-\u0600-\u06FF]/gi, '_')) + '.pdf'

    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeFilename}"; filename*=UTF-8''${safeFilename}`,
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    })
  } catch (err: any) {
    console.error('PDF Export error:', err)
    return c.json({ error: 'Failed to generate PDF via Puppeteer: ' + (err?.message || 'Unknown error') }, 500)
  }
})

export default app
