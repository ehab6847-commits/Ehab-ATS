// ============================================================================
// CV-ATS Shared Types Definition (Universal Flexible Schema)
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
  email?: string
  tokenId: string
  exp: number
  iat?: number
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
  target_job?: string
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
  summaryAr?: string
  summaryEn?: string
  email?: string
  phone?: string
  cityAr?: string
  cityEn?: string
  linkedin?: string
  website?: string
  nationality?: string
  nationalityEn?: string
  birthdate?: string
  photo?: string
  logo?: string
  signature?: string
  [key: string]: any
}

export interface ResumeSectionItem {
  id?: string
  titleAr?: string
  titleEn?: string
  subtitleAr?: string
  subtitleEn?: string
  locationAr?: string
  locationEn?: string
  date?: string
  dateAr?: string
  dateEn?: string
  bulletsAr?: string[]
  bulletsEn?: string[]
  nameAr?: string
  nameEn?: string
  levelAr?: string
  levelEn?: string
  detailsAr?: string
  detailsEn?: string
  [key: string]: any
}

export interface ResumeSection {
  id: string
  type: string
  titleAr: string
  titleEn?: string
  visible: boolean
  textAr?: string
  textEn?: string
  items?: ResumeSectionItem[]
  [key: string]: any
}

export interface ResumeData {
  personal: PersonalInfo
  sections: ResumeSection[]
  [key: string]: any
}

export interface CustomizationSettings {
  primaryColor?: string
  secondaryColor?: string
  fontFamily?: string
  fontSize?: 'small' | 'medium' | 'large'
  lineHeight?: 'tight' | 'normal' | 'relaxed'
  marginSize?: 'compact' | 'normal' | 'spacious'
  headerStyle?: string
  showPhoto?: boolean
  showIcons?: boolean
  watermark?: boolean
  activeVariant?: string
  direction?: 'rtl' | 'ltr'
  [key: string]: any
}

export interface Resume {
  id: number
  client_id?: number
  client_name?: string
  title: string
  target_job?: string
  template?: string
  template_id?: string
  color_theme?: string
  language: ResumeLanguage
  data_json: string | ResumeData
  customization_json?: string | CustomizationSettings
  status: ResumeStatus
  share_slug: string
  is_published: boolean
  views_count: number
  downloads_count: number
  ats_score?: number
  is_favorite?: boolean | number
  created_by?: number
  created_at: string
  updated_at: string
  [key: string]: any
}

export interface ResumeVersion {
  id: number
  resume_id: number
  version_number: number
  data_json: string
  note?: string
  created_at: string
}

export interface CoverLetter {
  id: number
  client_id?: number
  resume_id?: number
  title: string
  language: 'ar' | 'en'
  content: string
  recipient_name?: string
  recipient_title?: string
  company_name?: string
  created_at: string
  updated_at: string
}

export interface SystemStats {
  clients: number
  resumes: number
  drafts: number
  finals: number
  favorites: number
  ai_calls: number
  recent: any[]
  [key: string]: any
}

export interface ActivityLog {
  id: number
  action: string
  entity: string
  entity_id?: number
  details: string
  user_name: string
  user_role: string
  user_id?: number
  created_at: string
}
