export type Lang = 'id' | 'en'

export interface Role {
  id: string
  name: string
  name_id: string
  name_en: string
}

export interface UserProfile {
  id: string
  full_name: string | null
  email: string | null
  staff_id: string | null
}

export interface SchoolProfile {
  id: string
  name: string
  name_en: string | null
  yayasan: string | null
  address: string | null
  city: string | null
  province: string | null
  headmaster: string | null
  level: string | null
  curriculum: string | null
  effective_days: number | null
  phone: string | null
  email: string | null
  logo_url: string | null
}

export interface Mission {
  id: string
  statement: string
  sequence: number
  is_active: boolean
}

export interface Goal {
  id: string
  statement: string
  sequence: number
  is_active: boolean
}

export interface OrganizationMember {
  id: string
  position_code: string
  position_name: string
  person_name: string | null
  staff_id: string | null
  valid_from: string
  valid_to: string | null
  is_active: boolean
}

export interface StaffMember {
  id: string
  name: string
  nip: string | null
  position: string | null
  category: string | null
  is_active: boolean
}

export interface AcademicYear {
  id: string
  label: string
  start_year: number
  end_year: number
  status: 'planned' | 'active' | 'closed' | 'archived'
  is_current: boolean
  start_date: string | null
  end_date: string | null
  notes: string | null
}

export interface Semester {
  id: string
  academic_year_id: string
  name: string
  label: string | null
  is_active: boolean
}

export interface ProgramCategory {
  id: string
  parent_id: string | null
  code: string | null
  name: string
  name_en: string | null
  domain: string | null
}

export interface ProgramSubcategory {
  id: string
  category_id: string
  code: string | null
  name: string
  name_en: string | null
  sequence: number
}

export interface WorkProgram {
  id: string
  code: string | null
  name: string
  academic_year_id: string
  semester_id: string | null
  category_id: string | null
  subcategory_id: string | null
  field_name: string | null
  background: string | null
  legal_basis: string | null
  policy_basis: string | null
  goals: string | null
  targets: string | null
  success_indicators: string | null
  target_audience: string | null
  form_of_activity: string | null
  responsible_person: string | null
  implementers: string | null
  schedule: string | null
  location: string | null
  estimated_budget: number
  funding_source: string | null
  priority: string
  status: string
  notes: string | null
  attachments: unknown
  change_history: unknown
  duplicated_from: string | null
  created_by: string | null
  created_at: string
}

export interface Activity {
  id: string
  number: string | null
  code: string | null
  name: string
  program_id: string | null
  category_id: string | null
  academic_year_id: string
  semester_id: string | null
  day_date: string | null
  scheduled_at: string | null
  time: string | null
  place: string | null
  organizer: string | null
  responsible_person: string | null
  chairman: string | null
  target_audience: string | null
  target_count: number | null
  background: string | null
  purpose: string | null
  legal_basis: string | null
  estimated_budget: number
  funding_source: string | null
  status: string
  notes: string | null
  evaluation: string | null
  run_of_show: unknown
  equipment: unknown
  is_recurring: boolean | null
  recurrence_rule: string | null
  created_at: string
}

export interface ActivitySchedule {
  id: string
  activity_id: string
  title: string | null
  starts_at: string
  ends_at: string | null
  location: string | null
}

export interface Participant {
  id: string
  activity_id: string
  name: string
  role: string | null
  class_name: string | null
  institution: string | null
}

export interface Attendance {
  id: string
  participant_id: string
  schedule_id: string | null
  status: string
  checked_at: string | null
}

export interface ActivityPhoto {
  id: string
  activity_id: string
  file_path: string
  caption: string | null
}

export interface ActivityDocument {
  id: string
  activity_id: string
  generated_document_id: string | null
  title: string
  doc_type: string | null
  file_path: string | null
  file_size: number | null
  mime_type: string | null
  notes: string | null
  created_at: string
}

export interface Committee {
  id: string
  activity_id: string
  name: string
  sk_number: string | null
  established_at: string | null
  status: string
  notes: string | null
}

export interface CommitteeMember {
  id: string
  committee_id: string
  position_id: string | null
  position_name: string | null
  staff_id: string | null
  teacher_id: string | null
  custom_name: string | null
  duties: string | null
  period_start: string | null
  period_end: string | null
  is_active: boolean
}

export interface CommitteePosition {
  id: string
  name: string
  name_en: string | null
  duties: string | null
  sequence: number
}

export interface DocumentTemplate {
  id: string
  name: string
  name_en: string | null
  type: string
  description: string | null
  sections: TemplateSection[]
  fields: TemplateField[]
  paper_size: string
  orientation: 'portrait' | 'landscape'
  margins: { top: number; right: number; bottom: number; left: number }
  font_family: string
  font_size: number
  line_spacing: number
  header: string | null
  footer: string | null
  page_number: boolean
  show_letterhead: boolean
  signature_settings: unknown
  version: number
  is_active: boolean
}

export interface TemplateSection {
  key: string
  type: 'cover' | 'heading' | 'paragraph' | 'text' | 'list' | 'table' | 'budget_table' | 'signature'
  title?: string
  content?: string
  items?: string[]
  columns?: string[]
  source?: string
}

export interface TemplateField {
  key: string
  source: string
  default?: string
}

export interface GeneratedDocument {
  id: string
  title: string
  doc_type: string
  document_number: string | null
  content: TemplateSection[]
  data_snapshot: Record<string, unknown>
  status: string
  signed_by: string | null
  created_at: string
  template_id: string | null
  activity_id: string | null
}

export interface Regulation {
  id: string
  name: string
  type: string
  number: string | null
  year: number | null
  title: string
  issuer: string | null
  status: string
  summary: string | null
  source_url: string | null
  verified_at: string | null
  notes: string | null
  created_at: string
}

export interface Budget {
  id: string
  title: string
  program_id: string | null
  activity_id: string | null
  academic_year_id: string | null
  planned_total: number
  realized_total: number
  funding_source: string | null
  status: string
  notes: string | null
  created_at: string
}

export interface Transaction {
  id: string
  budget_id: string
  budget_item_id: string | null
  transaction_date: string
  description: string
  amount: number
  type: 'pemasukan' | 'pengeluaran'
  proof_path: string | null
  reference: string | null
  recorded_by: string | null
  created_at: string
}

export interface BudgetItem {
  id: string
  budget_id: string
  description: string
  volume: number
  unit: string
  unit_price: number
  amount: number
  realized: number
}

export interface Evaluation {
  id: string
  activity_id: string | null
  program_id: string | null
  name: string
  target: string | null
  realization: string | null
  indicator: string | null
  achievement: number | null
  constraints: string | null
  solution: string | null
  participant_feedback: string | null
  committee_feedback: string | null
  budget_feedback: string | null
  recommendation: string | null
}

export interface ActivityReport {
  id: string
  activity_id: string
  title: string
  report_type: string
  status: string
  created_at: string
}

export interface MeetingMinute {
  id: string
  activity_id: string | null
  title: string
  document_type: string
  day_date: string
  location: string | null
  agenda: unknown
  decisions: unknown
  created_at: string
}

export interface AuditEntry {
  id: number
  actor_id: string | null
  action: string
  entity_type: string
  entity_id: string | null
  created_at: string
}
