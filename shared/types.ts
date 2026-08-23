// ============================================================================
// CV-ATS Shared Types Definition
// ============================================================================

export type UserRole = 'super_admin' | 'specialist'
export type UserStatus = 'active' | 'suspended'

export interface User {
  id: number
  name: string
  email: string
  phone?: string
  role: UserRole
  status: UserStatus
  created_at: string
  last_active?: string
}

export interface AuthSession {
  id: number
  role: UserRole
  name: string
  tokenId: string
  exp: number
}

export interface Client {
  id: number
  name: string
  phone?: string
  email?: string
  city?: string
  university?: string
  major?: string
  job_target?: string
  notes?: string
  tags?: string[] | string
  logo_url?: string
  created_at: string
  updated_at: string
}

export type ResumeStatus = 'draft' | 'final' | 'archived'
export type ResumeLanguage = 'ar' | 'en' | 'bilingual'

export interface PersonalInfo {
  nameAr?: string
  nameEn?: string
  titleAr?: string
  titleEn?: string
  email?: string
  phone?: string
  cityAr?: string
  cityEn?: string
  linkedin?: string
  github?: string
  website?: string
  summaryAr?: string
  summaryEn?: string
  photo?: string
}

export interface ResumeSectionItem {
  id: string
  titleAr?: string
  titleEn?: string
  subtitleAr?: string
  subtitleEn?: string
  date?: string
  locationAr?: string
  locationEn?: string
  descriptionAr?: string
  descriptionEn?: string
  bulletsAr?: string[]
  bulletsEn?: string[]
  level?: number
}

export interface ResumeSection {
  id: string
  type: string
  titleAr: string
  titleEn?: string
  visible: boolean
  items?: ResumeSectionItem[]
  textAr?: string
  textEn?: string
}

export interface ResumeData {
  personal: PersonalInfo
  sections: ResumeSection[]
}

export interface ResumeCustomization {
  primaryColor?: string
  secondaryColor?: string
  fontSize?: number
  fontFamily?: string
  lineSpacing?: number
  margins?: number
  sectionSpacing?: number
}

export interface Resume {
  id: number
  client_id?: number | null
  client_name?: string | null
  title: string
  language: ResumeLanguage
  template: string
  data: ResumeData | string
  customization?: ResumeCustomization | string
  status: ResumeStatus
  is_favorite: number | boolean
  ats_score: number
  public_slug: string
  created_by: string
  created_by_role: UserRole
  created_at: string
  updated_at: string
}

export interface ResumeVersion {
  id: number
  resume_id: number
  data: string
  customization?: string
  template?: string
  language?: string
  note?: string
  created_at: string
}

export interface CoverLetter {
  id: number
  client_id?: number | null
  resume_id?: number | null
  client_name?: string | null
  title: string
  language: ResumeLanguage
  content: string
  created_at: string
  updated_at: string
}

export interface ActivityLog {
  id: number
  user_id?: number
  user_name?: string
  user_role?: string
  action: string
  entity: string
  entity_id?: number | null
  details?: string
  created_at: string
}

export interface AIHistoryRecord {
  id: number
  provider: string
  task: string
  prompt: string
  response: string
  resume_id?: number | null
  created_at: string
}

export interface SystemStats {
  clients: number
  resumes: number
  drafts: number
  finals: number
  favorites: number
  ai_calls: number
  recent: Array<{
    id: number
    title: string
    status: string
    ats_score: number
    updated_at: string
    client_name?: string
  }>
}

export interface ApiResponse<T = any> {
  success?: boolean
  error?: string
  message?: string
  data?: T
}
