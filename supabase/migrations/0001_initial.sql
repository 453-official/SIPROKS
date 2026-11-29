-- ============================================================================
-- SIPROKS — migrasi awal
-- Sistem Informasi Program Kerja, Kegiatan, dan Administrasi Sekolah
-- SMP EMPAT LIMA 3 KEDUNGPRING
-- ============================================================================
-- Jalankan file ini di Supabase SQL Editor (service role diperlukan).
-- Seluruh pernyataan bersifat idempoten bila memungkinkan.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. MASTER & PROFIL
-- ---------------------------------------------------------------------------

create table if not exists public.school_profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_en text,
  npsn text,
  yayasan text,
  address text,
  city text,
  province text,
  headmaster text,
  level text default 'SMP',
  curriculum text default 'Kurikulum Merdeka',
  effective_days int default 6,
  phone text,
  email text,
  logo_url text,
  stamp_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.school_visions (
  id uuid primary key default gen_random_uuid(),
  school_profile_id uuid not null references public.school_profiles(id) on delete restrict,
  statement text not null,
  effective_year int,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.school_missions (
  id uuid primary key default gen_random_uuid(),
  school_profile_id uuid not null references public.school_profiles(id) on delete restrict,
  statement text not null,
  sequence int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.school_goals (
  id uuid primary key default gen_random_uuid(),
  school_profile_id uuid not null references public.school_profiles(id) on delete restrict,
  statement text not null,
  sequence int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.staff (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  nip text,
  gender text,
  position text,
  category text default 'tendik', -- guru | tendik | yayasan | komite | eksternal
  phone text,
  email text,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid unique references public.staff(id) on delete restrict,
  nip text,
  subject text,
  is_homeroom boolean default false,
  created_at timestamptz not null default now()
);

create table if not exists public.organizational_structures (
  id uuid primary key default gen_random_uuid(),
  school_profile_id uuid not null references public.school_profiles(id) on delete restrict,
  staff_id uuid references public.staff(id) on delete restrict,
  position_code text not null,
  position_name text not null,
  person_name text,
  valid_from date not null default current_date,
  valid_to date,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint org_period_check check (valid_to is null or valid_to >= valid_from)
);

-- ---------------------------------------------------------------------------
-- 2. AUTH & RBAC
-- ---------------------------------------------------------------------------

create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  name_id text not null,
  name_en text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  staff_id uuid references public.staff(id) on delete set null,
  phone text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete restrict,
  academic_year_id uuid,
  created_at timestamptz not null default now(),
  unique (user_id, role_id, academic_year_id)
);

-- ---------------------------------------------------------------------------
-- 3. TAHUN PELAJARAN & KLASIFIKASI
-- ---------------------------------------------------------------------------

create table if not exists public.academic_years (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,
  start_year int not null,
  end_year int not null,
  status text not null default 'planned'
    check (status in ('planned','active','closed','archived')),
  start_date date,
  end_date date,
  is_current boolean not null default false,
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.semesters (
  id uuid primary key default gen_random_uuid(),
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  name text not null check (name in ('Ganjil','Genap','1','2')),
  label text,
  start_date date,
  end_date date,
  is_active boolean not null default false,
  unique (academic_year_id, name)
);

create table if not exists public.program_categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.program_categories(id) on delete restrict,
  code text unique,
  name text not null,
  name_en text,
  domain text default 'umum', -- akademik|kokurikuler|ekstrakurikuler|kesiswaan|manajemen
  sequence int default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.program_subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.program_categories(id) on delete restrict,
  code text,
  name text not null,
  name_en text,
  sequence int default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 4. PROGRAM & KEGIATAN
-- ---------------------------------------------------------------------------

create table if not exists public.work_programs (
  id uuid primary key default gen_random_uuid(),
  code text,
  name text not null,
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  semester_id uuid references public.semesters(id) on delete restrict,
  category_id uuid references public.program_categories(id) on delete restrict,
  subcategory_id uuid references public.program_subcategories(id) on delete restrict,
  field_name text,
  subfield_name text,
  background text,
  legal_basis text,
  policy_basis text,
  goals text,
  targets text,
  success_indicators text,
  target_audience text,
  form_of_activity text,
  responsible_person text,
  implementers text,
  schedule text,
  location text,
  estimated_budget numeric(14,2) not null default 0,
  funding_source text,
  priority text default 'normal' check (priority in ('rendah','normal','tinggi','kritis')),
  status text not null default 'Draft' check (status in (
    'Draft','Diajukan','Revisi','Menunggu persetujuan','Disetujui','Aktif',
    'Sedang dilaksanakan','Selesai','Ditunda','Dibatalkan','Diarsipkan')),
  notes text,
  attachments jsonb not null default '[]'::jsonb,
  change_history jsonb not null default '[]'::jsonb,
  duplicated_from uuid references public.work_programs(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  number text,
  code text,
  name text not null,
  program_id uuid references public.work_programs(id) on delete restrict,
  category_id uuid references public.program_categories(id) on delete restrict,
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  semester_id uuid references public.semesters(id) on delete restrict,
  day_date date,
  scheduled_at timestamptz,
  time text,
  place text,
  organizer text,
  responsible_person text,
  chairman text,
  target_audience text,
  target_count int,
  background text,
  purpose text,
  legal_basis text,
  run_of_show jsonb not null default '[]'::jsonb,
  equipment jsonb not null default '[]'::jsonb,
  estimated_budget numeric(14,2) not null default 0,
  funding_source text,
  status text not null default 'Rencana' check (status in (
    'Rencana','Disetujui','Dipersiapkan','Berlangsung','Selesai','Dilaporkan',
    'Diarsipkan','Ditunda','Dibatalkan')),
  documentation text,
  evaluation text,
  notes text,
  is_recurring boolean not null default false,
  recurrence_rule text,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_schedules (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  title text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text,
  notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 5. KEPANITIAAN
-- ---------------------------------------------------------------------------

create table if not exists public.committees (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete restrict,
  name text not null,
  sk_number text,
  established_at date,
  status text not null default 'Dibentuk' check (status in ('Dibentuk','Aktif','Selesai','Dibubarkan')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.committee_positions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  name_en text,
  duties text,
  sequence int default 0,
  is_template boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.committee_members (
  id uuid primary key default gen_random_uuid(),
  committee_id uuid not null references public.committees(id) on delete restrict,
  position_id uuid references public.committee_positions(id) on delete restrict,
  position_name text,
  staff_id uuid references public.staff(id) on delete restrict,
  teacher_id uuid references public.teachers(id) on delete restrict,
  custom_name text,
  duties text,
  period_start date default current_date,
  period_end date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint committee_member_source check (
    staff_id is not null or teacher_id is not null or custom_name is not null)
);

create table if not exists public.task_assignments (
  id uuid primary key default gen_random_uuid(),
  committee_member_id uuid not null references public.committee_members(id) on delete cascade,
  title text not null,
  description text,
  due_date date,
  status text not null default 'Belum mulai' check (status in ('Belum mulai','Berjalan','Selesai','Terhambat')),
  progress int not null default 0 check (progress between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 6. DOKUMEN & PERSETUJUAN
-- ---------------------------------------------------------------------------

create table if not exists public.document_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_en text,
  type text not null,
  description text,
  sections jsonb not null default '[]'::jsonb,
  fields jsonb not null default '[]'::jsonb,
  paper_size text not null default 'A4',
  orientation text not null default 'portrait' check (orientation in ('portrait','landscape')),
  margins jsonb not null default '{"top":20,"right":18,"bottom":20,"left":18}'::jsonb,
  font_family text not null default 'Times New Roman',
  font_size int not null default 11,
  line_spacing numeric not null default 1.15,
  header text,
  footer text,
  page_number boolean not null default false,
  show_letterhead boolean not null default true,
  signature_settings jsonb not null default '[]'::jsonb,
  version int not null default 1,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.document_template_versions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.document_templates(id) on delete restrict,
  version int not null,
  snapshot jsonb not null,
  note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (template_id, version)
);

create table if not exists public.document_numbering_settings (
  id uuid primary key default gen_random_uuid(),
  doc_type text not null unique,
  format text not null default '{seq}/SMP.45.3/{code}/{month_roman}/{year}',
  code text not null,
  prefix text,
  suffix text,
  sequence_start int not null default 1,
  reset_yearly boolean not null default true,
  reset_by_academic_year boolean not null default false,
  use_manual boolean not null default false,
  notes text,
  updated_at timestamptz not null default now()
);

create table if not exists public.document_numbering (
  id uuid primary key default gen_random_uuid(),
  doc_type text not null,
  number text not null,
  sequence int not null,
  doc_code text,
  year int not null,
  academic_year_id uuid references public.academic_years(id) on delete restrict,
  month_roman text,
  issued_at date not null default current_date,
  status text not null default 'issued' check (status in ('issued','cancelled','draft')),
  entity_type text,
  entity_id uuid,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (number, year),
  unique (doc_type, year, sequence)
);

create table if not exists public.generated_documents (
  id uuid primary key default gen_random_uuid(),
  template_id uuid references public.document_templates(id) on delete restrict,
  template_version int,
  activity_id uuid references public.activities(id) on delete restrict,
  program_id uuid references public.work_programs(id) on delete restrict,
  title text not null,
  doc_type text not null,
  document_number text,
  numbering_id uuid references public.document_numbering(id) on delete restrict,
  content jsonb not null default '[]'::jsonb,
  data_snapshot jsonb not null default '{}'::jsonb,
  status text not null default 'Draft' check (status in ('Draft','Menunggu tanda tangan','Disetujui','Diterbitkan','Dibatalkan','Diarsipkan')),
  signed_by text,
  signed_at timestamptz,
  revised_from uuid references public.generated_documents(id) on delete set null,
  file_path text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_documents (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete restrict,
  generated_document_id uuid references public.generated_documents(id) on delete restrict,
  title text not null,
  doc_type text,
  file_path text,
  file_size bigint,
  mime_type text,
  is_required boolean not null default false,
  notes text,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  program_id uuid references public.work_programs(id) on delete restrict,
  activity_id uuid references public.activities(id) on delete restrict,
  title text not null,
  theme text,
  background text,
  legal_basis text,
  purpose text,
  target_audience text,
  schedule text,
  location text,
  committee jsonb not null default '[]'::jsonb,
  run_of_show jsonb not null default '[]'::jsonb,
  budget_total numeric(14,2) not null default 0,
  funding_source text,
  status text not null default 'Draft' check (status in ('Draft','Diajukan','Revisi','Disetujui','Ditolak')),
  generated_document_id uuid references public.generated_documents(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  approver_id uuid not null references auth.users(id) on delete restrict,
  decision text not null check (decision in ('disetujui','ditolak','revisi')),
  notes text,
  decided_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.approval_histories (
  id uuid primary key default gen_random_uuid(),
  approval_id uuid references public.approvals(id) on delete restrict,
  entity_type text not null,
  entity_id uuid not null,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  before_status text,
  after_status text,
  notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 7. ANGGARAN & TRANSAKSI
-- ---------------------------------------------------------------------------

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  program_id uuid references public.work_programs(id) on delete restrict,
  activity_id uuid references public.activities(id) on delete restrict,
  title text not null,
  academic_year_id uuid references public.academic_years(id) on delete restrict,
  funding_source text,
  planned_total numeric(14,2) not null default 0,
  realized_total numeric(14,2) not null default 0,
  status text not null default 'Rencana' check (status in ('Rencana','Disetujui','Berjalan','Selesai','Dibatalkan')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.budget_items (
  id uuid primary key default gen_random_uuid(),
  budget_id uuid not null references public.budgets(id) on delete cascade,
  description text not null,
  volume numeric(12,2) not null default 1,
  unit text default 'unit',
  unit_price numeric(14,2) not null default 0,
  amount numeric(14,2) not null default 0,
  realized numeric(14,2) not null default 0,
  sequence int default 0,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  budget_id uuid not null references public.budgets(id) on delete restrict,
  budget_item_id uuid references public.budget_items(id) on delete restrict,
  transaction_date date not null default current_date,
  description text not null,
  amount numeric(14,2) not null,
  type text not null default 'pengeluaran' check (type in ('pemasukan','pengeluaran')),
  proof_path text,
  reference text,
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 8. PESERTA, PRESENSI, RAPAT
-- ---------------------------------------------------------------------------

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete restrict,
  name text not null,
  role text,
  class_name text,
  institution text,
  staff_id uuid references public.staff(id) on delete set null,
  teacher_id uuid references public.teachers(id) on delete set null,
  phone text,
  email text,
  created_at timestamptz not null default now()
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  schedule_id uuid references public.activity_schedules(id) on delete cascade,
  status text not null default 'Hadir' check (status in ('Hadir','Sakit','Izin','Alpa','Tidak hadir')),
  checked_at timestamptz,
  notes text,
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (participant_id, schedule_id)
);

create table if not exists public.meeting_minutes (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid references public.activities(id) on delete restrict,
  title text not null,
  document_type text not null default 'notulen' check (document_type in ('notulen','berita_acara')),
  day_date date not null default current_date,
  starts_at time,
  ends_at time,
  location text,
  leader text,
  notetaker text,
  agenda jsonb not null default '[]'::jsonb,
  discussion text,
  decisions jsonb not null default '[]'::jsonb,
  follow_up text,
  follow_up_owner text,
  follow_up_deadline date,
  generated_document_id uuid references public.generated_documents(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.meeting_attendees (
  id uuid primary key default gen_random_uuid(),
  meeting_minute_id uuid not null references public.meeting_minutes(id) on delete cascade,
  name text not null,
  role text,
  institution text,
  signature text,
  notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 9. REGULASI
-- ---------------------------------------------------------------------------

create table if not exists public.regulations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null,
  number text,
  year int,
  title text not null,
  issuer text,
  issued_at date,
  effective_at date,
  status text not null default 'belum_diverifikasi' check (status in (
    'belum_diverifikasi','berlaku','tidak_berlaku','dicabut','diganti')),
  summary text,
  key_points text,
  source_url text,
  file_path text,
  verified_at timestamptz,
  verified_by uuid references auth.users(id) on delete set null,
  notes text,
  replacement_id uuid references public.regulations(id) on delete restrict,
  revokes_id uuid references public.regulations(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.regulation_references (
  id uuid primary key default gen_random_uuid(),
  regulation_id uuid not null references public.regulations(id) on delete cascade,
  generated_document_id uuid references public.generated_documents(id) on delete cascade,
  program_id uuid references public.work_programs(id) on delete cascade,
  activity_id uuid references public.activities(id) on delete cascade,
  context text,
  created_at timestamptz not null default now()
);

create table if not exists public.regulation_updates (
  id uuid primary key default gen_random_uuid(),
  regulation_id uuid not null references public.regulations(id) on delete restrict,
  old_status text,
  new_status text,
  note text,
  source_url text,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 10. EVALUASI, LAPORAN, PRESTASI, EKSKUL, DOKUMENTASI
-- ---------------------------------------------------------------------------

create table if not exists public.evaluations (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid references public.activities(id) on delete restrict,
  program_id uuid references public.work_programs(id) on delete restrict,
  name text not null,
  target text,
  realization text,
  indicator text,
  achievement numeric(5,2),
  constraints text,
  solution text,
  participant_feedback text,
  committee_feedback text,
  budget_feedback text,
  recommendation text,
  evaluated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_reports (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete restrict,
  report_type text not null check (report_type in ('laporan_kegiatan','lpj','tahunan','semester','bulanan','bidang')),
  title text not null,
  content jsonb not null default '[]'::jsonb,
  budget_realization numeric(14,2) not null default 0,
  constraints text,
  recommendations text,
  status text not null default 'Draft' check (status in ('Draft','Diajukan','Disetujui','Diterbitkan','Diarsipkan')),
  generated_document_id uuid references public.generated_documents(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid references public.activities(id) on delete restrict,
  participant_id uuid references public.participants(id) on delete set null,
  extracurricular_id uuid,
  name text not null,
  category text,
  level text,
  rank text,
  awarded_at date,
  organizer text,
  proof_path text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.extracurriculars (
  id uuid primary key default gen_random_uuid(),
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  name text not null,
  category text,
  coach text,
  trainer text,
  schedule text,
  location text,
  competence_target text,
  annual_program text,
  semester_program text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.extracurricular_members (
  id uuid primary key default gen_random_uuid(),
  extracurricular_id uuid not null references public.extracurriculars(id) on delete restrict,
  name text not null,
  class_name text,
  role text,
  joined_at date default current_date,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.extracurricular_attendance (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.extracurricular_members(id) on delete cascade,
  meeting_date date not null default current_date,
  material text,
  status text not null default 'Hadir' check (status in ('Hadir','Sakit','Izin','Alpa')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_photos (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete restrict,
  file_path text not null,
  caption text,
  taken_at timestamptz,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  body text,
  link text,
  category text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  before_data jsonb,
  after_data jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create table if not exists public.archives (
  id uuid primary key default gen_random_uuid(),
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  archive_type text not null,
  title text not null,
  reference_id uuid,
  file_path text,
  metadata jsonb not null default '{}'::jsonb,
  archived_by uuid references auth.users(id) on delete set null,
  archived_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- FK yang bergantung pada tabel yang dibuat setelahnya
alter table public.user_roles
  add constraint user_roles_year_fk
  foreign key (academic_year_id) references public.academic_years(id) on delete restrict;

alter table public.achievements
  add constraint achievements_ekskul_fk
  foreign key (extracurricular_id) references public.extracurriculars(id) on delete restrict;

-- ---------------------------------------------------------------------------
-- 11. INDEKS
-- ---------------------------------------------------------------------------

create index if not exists idx_programs_year on public.work_programs(academic_year_id, status);
create index if not exists idx_programs_semester on public.work_programs(semester_id);
create index if not exists idx_programs_category on public.work_programs(category_id);
create index if not exists idx_programs_creator on public.work_programs(created_by);
create index if not exists idx_activities_program on public.activities(program_id);
create index if not exists idx_activities_year on public.activities(academic_year_id, status);
create index if not exists idx_activities_date on public.activities(scheduled_at);
create index if not exists idx_committees_activity on public.committees(activity_id);
create index if not exists idx_committee_members_committee on public.committee_members(committee_id);
create index if not exists idx_docs_activity on public.activity_documents(activity_id);
create index if not exists idx_generated_number on public.generated_documents(document_number);
create index if not exists idx_numbering_number on public.document_numbering(number);
create index if not exists idx_audit_actor_time on public.audit_logs(actor_id, created_at desc);
create index if not exists idx_participants_activity on public.participants(activity_id);
create index if not exists idx_attendance_participant on public.attendance(participant_id);
create index if not exists idx_budget_items_budget on public.budget_items(budget_id);
create index if not exists idx_transactions_budget on public.transactions(budget_id);
create index if not exists idx_regulations_status on public.regulations(status);
create index if not exists idx_notifications_user on public.notifications(user_id, is_read);

-- ---------------------------------------------------------------------------
-- 12. FUNGSI & TRIGGER
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.has_role(p_role text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid() and r.name = p_role
  );
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role('administrator');
$$;

create or replace function public.can_write_program()
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin()
    or public.has_role('kepala_sekolah')
    or public.has_role('wakil_kepala')
    or public.has_role('guru')
    or public.has_role('pembina_ekskul');
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)), new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.audit_trigger_fn()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_action text;
  v_before jsonb;
  v_after jsonb;
begin
  v_action := tg_op;
  if tg_op = 'DELETE' then
    v_before := to_jsonb(old);
    v_after := null;
  elsif tg_op = 'UPDATE' then
    v_before := to_jsonb(old);
    v_after := to_jsonb(new);
  else
    v_before := null;
    v_after := to_jsonb(new);
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, before_data, after_data)
  values (
    auth.uid(),
    case tg_op when 'INSERT' then 'CREATE' when 'UPDATE' then 'UPDATE' else 'DELETE' end
      || case when tg_op = 'UPDATE' and (to_jsonb(new) - 'updated_at') = (to_jsonb(old) - 'updated_at') then '_NOOP' else '' end,
    tg_table_name,
    coalesce((to_jsonb(new)->>'id'), (to_jsonb(old)->>'id')),
    v_before,
    v_after
  );
  return coalesce(new, old);
end;
$$;

drop trigger if exists audit_school_profiles on public.school_profiles;
create trigger audit_school_profiles after insert or update or delete on public.school_profiles
  for each row execute function public.audit_trigger_fn();
drop trigger if exists audit_org on public.organizational_structures;
create trigger audit_org after insert or update or delete on public.organizational_structures
  for each row execute function public.audit_trigger_fn();
drop trigger if exists audit_years on public.academic_years;
create trigger audit_years after insert or update or delete on public.academic_years
  for each row execute function public.audit_trigger_fn();
drop trigger if exists audit_programs on public.work_programs;
create trigger audit_programs after insert or update or delete on public.work_programs
  for each row execute function public.audit_trigger_fn();
drop trigger if exists audit_activities on public.activities;
create trigger audit_activities after insert or update or delete on public.activities
  for each row execute function public.audit_trigger_fn();
drop trigger if exists audit_committees on public.committees;
create trigger audit_committees after insert or update or delete on public.committees
  for each row execute function public.audit_trigger_fn();
drop trigger if exists audit_templates on public.document_templates;
create trigger audit_templates after insert or update or delete on public.document_templates
  for each row execute function public.audit_trigger_fn();
drop trigger if exists audit_generated on public.generated_documents;
create trigger audit_generated after insert or update or delete on public.generated_documents
  for each row execute function public.audit_trigger_fn();
drop trigger if exists audit_budgets on public.budgets;
create trigger audit_budgets after insert or update or delete on public.budgets
  for each row execute function public.audit_trigger_fn();
drop trigger if exists audit_transactions on public.transactions;
create trigger audit_transactions after insert or update or delete on public.transactions
  for each row execute function public.audit_trigger_fn();
drop trigger if exists audit_regulations on public.regulations;
create trigger audit_regulations after insert or update or delete on public.regulations
  for each row execute function public.audit_trigger_fn();

create or replace function public.next_document_number(p_type text, p_year int)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_setting public.document_numbering_settings%rowtype;
  v_seq int;
  v_number text;
  v_month text;
  v_roman text[] := array['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
begin
  select * into v_setting from public.document_numbering_settings where doc_type = p_type;
  if not found then
    raise exception 'Pengaturan penomoran untuk % belum ada', p_type;
  end if;

  select coalesce(max(sequence), v_setting.sequence_start - 1) + 1 into v_seq
  from public.document_numbering
  where doc_type = p_type
    and (not v_setting.reset_yearly or year = p_year);

  v_month := v_roman[extract(month from current_date)::int];
  v_number := replace(v_setting.format,
    '{seq}', lpad(v_seq::text, 3, '0'));
  v_number := replace(v_number, '{code}', coalesce(v_setting.code, p_type));
  v_number := replace(v_number, '{month_roman}', v_month);
  v_number := replace(v_number, '{month}', lpad(extract(month from current_date)::text, 2, '0'));
  v_number := replace(v_number, '{year}', p_year::text);
  v_number := replace(v_number, '{prefix}', coalesce(v_setting.prefix, ''));
  v_number := replace(v_number, '{suffix}', coalesce(v_setting.suffix, ''));

  insert into public.document_numbering (doc_type, number, sequence, doc_code, year, month_roman)
  values (p_type, v_number, v_seq, v_setting.code, p_year, v_month);

  return v_number;
end;
$$;

-- ---------------------------------------------------------------------------
-- 13. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------------

-- Tabel referensi: semua pengguna terautentikasi boleh membaca; administrator menulis.
do $$
declare t text;
begin
  for t in select unnest(array[
    'school_profiles','school_visions','school_missions','school_goals','staff','teachers',
    'organizational_structures','roles','permissions','role_permissions','academic_years',
    'semesters','program_categories','program_subcategories','committee_positions',
    'document_templates','document_template_versions','document_numbering_settings',
    'regulations','regulation_updates','evaluations','activity_reports','achievements',
    'extracurriculars','extracurricular_members','extracurricular_attendance',
    'activity_photos','notifications','archives','activity_documents','activity_schedules',
    'meeting_minutes','meeting_attendees','participants','attendance','task_assignments',
    'budget_items','transactions','proposals','committees','committee_members','budgets',
    'work_programs','activities','document_numbering','generated_documents','approvals',
    'approval_histories','regulation_references','audit_logs','users','user_roles'
  ]) loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Kebijakan umum SELECT untuk authenticated
do $$
declare t text;
begin
  for t in select unnest(array[
    'school_profiles','school_visions','school_missions','school_goals','staff','teachers',
    'organizational_structures','roles','permissions','role_permissions','academic_years',
    'semesters','program_categories','program_subcategories','committee_positions',
    'document_templates','document_template_versions','document_numbering_settings',
    'regulations','regulation_updates','evaluations','activity_reports','achievements',
    'extracurriculars','extracurricular_members','extracurricular_attendance',
    'activity_photos','archives','activity_documents','activity_schedules',
    'meeting_minutes','meeting_attendees','participants','attendance','task_assignments',
    'budget_items','transactions','proposals','committees','committee_members','budgets',
    'work_programs','activities','document_numbering','generated_documents',
    'regulation_references'
  ]) loop
    execute format('drop policy if exists read_all_%I on public.%I', t, t);
    execute format('create policy read_all_%I on public.%I for select to authenticated using (true)', t, t);
  end loop;
end $$;

-- Tabel profil pengguna & peran: hanya diri sendiri + administrator
drop policy if exists users_read on public.users;
create policy users_read on public.users for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists users_update on public.users;
create policy users_update on public.users for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());
drop policy if exists user_roles_read on public.user_roles;
create policy user_roles_read on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists user_roles_admin on public.user_roles;
create policy user_roles_admin on public.user_roles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Audit: baca hanya admin & kepsek; tulis hanya lewat trigger (security definer)
drop policy if exists audit_read on public.audit_logs;
create policy audit_read on public.audit_logs for select to authenticated
  using (public.is_admin() or public.has_role('kepala_sekolah'));

-- Approvals
drop policy if exists approvals_read on public.approvals;
create policy approvals_read on public.approvals for select to authenticated using (true);
drop policy if exists approvals_write on public.approvals;
create policy approvals_write on public.approvals for insert to authenticated
  with check (public.is_admin() or public.has_role('kepala_sekolah') or public.has_role('wakil_kepala'));
drop policy if exists approval_histories_read on public.approval_histories;
create policy approval_histories_read on public.approval_histories for select to authenticated using (true);
drop policy if exists approval_histories_insert on public.approval_histories;
create policy approval_histories_insert on public.approval_histories for insert to authenticated
  with check (public.is_admin() or public.has_role('kepala_sekolah') or public.has_role('wakil_kepala'));

-- Penulisan umum: administrator atau peran terkait
do $$
declare t text;
begin
  for t in select unnest(array[
    'school_visions','school_missions','school_goals','staff','teachers','organizational_structures',
    'program_categories','program_subcategories','committee_positions','document_templates',
    'document_template_versions','document_numbering_settings','regulations','regulation_updates',
    'archives','activity_photos','notifications','semesters','academic_years','users'
  ]) loop
    execute format('drop policy if exists admin_write_%I on public.%I', t, t);
    execute format('create policy admin_write_%I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;

-- Program: admin, kepsek, wakil, guru, pembina
drop policy if exists program_write on public.work_programs;
create policy program_write on public.work_programs for all to authenticated
  using (public.can_write_program() or created_by = auth.uid())
  with check (public.can_write_program() or created_by = auth.uid());

-- Kegiatan
drop policy if exists activity_write on public.activities;
create policy activity_write on public.activities for all to authenticated
  using (public.can_write_program() or created_by = auth.uid())
  with check (public.can_write_program() or created_by = auth.uid());

-- Kepanitiaan & tugas: ketua panitia, admin, wakil
do $$
declare t text;
begin
  for t in select unnest(array['committees','committee_members','task_assignments','activity_schedules','participants','meeting_minutes','meeting_attendees','attendance','activity_documents','evaluations','activity_reports','proposals','generated_documents','extracurriculars','extracurricular_members','extracurricular_attendance','achievements']) loop
    execute format('drop policy if exists ops_write_%I on public.%I', t, t);
    execute format('create policy ops_write_%I on public.%I for all to authenticated using (public.is_admin() or public.has_role(''ketua_panitia'') or public.has_role(''wakil_kepala'') or public.has_role(''pembina_ekskul'') or public.has_role(''sekretaris'')) with check (public.is_admin() or public.has_role(''ketua_panitia'') or public.has_role(''wakil_kepala'') or public.has_role(''pembina_ekskul'') or public.has_role(''sekretaris''))', t, t);
  end loop;
end $$;

-- Anggaran & transaksi: bendahara & admin
drop policy if exists budget_write on public.budgets;
create policy budget_write on public.budgets for all to authenticated
  using (public.is_admin() or public.has_role('bendahara'))
  with check (public.is_admin() or public.has_role('bendahara'));
drop policy if exists budget_items_write on public.budget_items;
create policy budget_items_write on public.budget_items for all to authenticated
  using (public.is_admin() or public.has_role('bendahara'))
  with check (public.is_admin() or public.has_role('bendahara'));
drop policy if exists transactions_write on public.transactions;
create policy transactions_write on public.transactions for all to authenticated
  using (public.is_admin() or public.has_role('bendahara'))
  with check (public.is_admin() or public.has_role('bendahara'));

-- Nomor dokumen: insert-only untuk sekretaris/admin/kepsek, tanpa update/delete dari klien
drop policy if exists numbering_insert on public.document_numbering;
create policy numbering_insert on public.document_numbering for insert to authenticated
  with check (public.is_admin() or public.has_role('sekretaris') or public.has_role('kepala_sekolah'));

-- Regulasi referensi
drop policy if exists regref_write on public.regulation_references;
create policy regref_write on public.regulation_references for all to authenticated
  using (public.is_admin() or public.has_role('sekretaris') or public.has_role('kepala_sekolah'))
  with check (public.is_admin() or public.has_role('sekretaris') or public.has_role('kepala_sekolah'));

-- ---------------------------------------------------------------------------
-- 14. DATA AWAL (contoh yang dapat diedit administrator)
-- ---------------------------------------------------------------------------

insert into public.school_profiles (id, name, name_en, yayasan, address, city, province, headmaster, level, curriculum, effective_days)
select '00000000-0000-4000-8000-000000000001'::uuid,
       'SMP EMPAT LIMA 3 KEDUNGPRING', 'SMP 45 3 Kedungpring',
       'Yayasan Pendidikan dan Sosial Al-Ma''arif Nurul Huda Majenang',
       'Majenang – Kedungpring – Lamongan', 'Lamongan', 'Jawa Timur',
       'Drs. H. SAFIUDDIN', 'SMP', 'Kurikulum Merdeka', 6
where not exists (select 1 from public.school_profiles);

insert into public.school_visions (school_profile_id, statement, effective_year, is_active)
select '00000000-0000-4000-8000-000000000001'::uuid,
       'Menjadi sekolah berlandaskan nilai religius, berprestasi dalam akademik dan non-akademik, serta membudayakan hidup sehat dan kompetitif.',
       2026, true
where not exists (select 1 from public.school_visions);

insert into public.school_missions (school_profile_id, statement, sequence)
select '00000000-0000-4000-8000-000000000001'::uuid, s, n
from (values
  (1, 'Membentuk peserta didik yang beriman, bertakwa, berakhlak mulia, dan berlandaskan nilai religius.'),
  (2, 'Mengembangkan prestasi akademik dan nonakademik melalui pembelajaran berkualitas, pembinaan, dan kegiatan ekstrakurikuler.'),
  (3, 'Membudayakan pola hidup sehat, disiplin, tanggung jawab, dan semangat kompetitif.')
) as v(n, s)
where not exists (select 1 from public.school_missions);

insert into public.school_goals (school_profile_id, statement, sequence)
select '00000000-0000-4000-8000-000000000001'::uuid, s, n
from (values
  (1, 'Membentuk peserta didik berkarakter dan menjalankan nilai-nilai keagamaan.'),
  (2, 'Meningkatkan kualitas pembelajaran dan pencapaian akademik.'),
  (3, 'Meningkatkan prestasi olahraga, seni, keterampilan, dan bidang lainnya.'),
  (4, 'Membiasakan perilaku hidup bersih dan sehat.'),
  (5, 'Mengembangkan kepemimpinan dan kemandirian peserta didik.'),
  (6, 'Meningkatkan budaya disiplin, tanggung jawab, dan kerja sama.'),
  (7, 'Mengembangkan kegiatan sekolah yang terencana, terukur, dan berkelanjutan.')
) as v(n, s)
where not exists (select 1 from public.school_goals);

insert into public.staff (id, name, position, category)
select ('00000000-0000-4000-8000-' || lpad(x::text, 12, '0'))::uuid, name, pos, 'guru'
from (values
  (1, 'Drs. H. SAFIUDDIN', 'Kepala Sekolah'),
  (2, 'NUR SYAMSIYAH, S.Pd', 'Wakil Kepala Sekolah'),
  (3, 'SUBANDI, S.Pd', 'Urusan Kurikulum'),
  (4, 'ACHMAD ALWI MASYHURI, S.Pd', 'Urusan Kesiswaan'),
  (5, 'Dra. Hj. NIHAYAH AMANATI', 'Bendahara Sekolah'),
  (6, 'UMI MAHMUDATUN NISA, S.Pd', 'Bendahara BOS'),
  (7, 'NUR KHOLIFATUN NISA, S.Pd', 'Bendahara BSM'),
  (8, 'M. KHASAN BISRI, S.Kom', 'Kepala Tata Usaha'),
  (9, 'LIAH NUR AZIZAH, S.Sn', 'Kepala Perpustakaan'),
  (10, 'AHMAD ROFIQ WIJAYA', 'Komite Sekolah')
) as v(x, name, pos)
where not exists (select 1 from public.staff);

insert into public.organizational_structures (school_profile_id, staff_id, position_code, position_name, person_name, valid_from)
select '00000000-0000-4000-8000-000000000001'::uuid,
       ('00000000-0000-4000-8000-' || lpad(sid::text, 12, '0'))::uuid,
       code, pos, name, date '2025-07-01'
from (values
  (1, 1, 'kepala_sekolah', 'Kepala Sekolah', 'Drs. H. SAFIUDDIN'),
  (2, 2, 'wakil_kepala', 'Wakil Kepala Sekolah', 'NUR SYAMSIYAH, S.Pd'),
  (3, 3, 'kurikulum', 'Urusan Kurikulum', 'SUBANDI, S.Pd'),
  (4, 4, 'kesiswaan', 'Urusan Kesiswaan', 'ACHMAD ALWI MASYHURI, S.Pd'),
  (5, 5, 'bendahara_sekolah', 'Bendahara Sekolah', 'Dra. Hj. NIHAYAH AMANATI'),
  (6, 6, 'bendahara_bos', 'Bendahara BOS', 'UMI MAHMUDATUN NISA, S.Pd'),
  (7, 7, 'bendahara_bsm', 'Bendahara BSM', 'NUR KHOLIFATUN NISA, S.Pd'),
  (8, 8, 'tata_usaha', 'Kepala Tata Usaha', 'M. KHASAN BISRI, S.Kom'),
  (9, 6, 'operator_dapodik', 'Operator/Dapodik', 'UMI MAHMUDATUN NISA, S.Pd'),
  (10, 8, 'lab_komputer', 'Kepala Laboratorium Komputer', 'M. KHASAN BISRI, S.Kom'),
  (11, 9, 'perpustakaan', 'Kepala Perpustakaan', 'LIAH NUR AZIZAH, S.Sn'),
  (12, 10, 'komite', 'Komite Sekolah', 'AHMAD ROFIQ WIJAYA')
) as v(x, sid, code, pos, name)
where not exists (select 1 from public.organizational_structures);

insert into public.roles (id, name, name_id, name_en, description)
select * from (values
  ('11111111-1111-4111-8111-111111111111'::uuid, 'administrator','Administrator','Administrator','Pengelola seluruh sistem'),
  ('11111111-1111-4111-8111-111111111112'::uuid, 'kepala_sekolah','Kepala Sekolah','Headmaster','Persetujuan & monitoring'),
  ('11111111-1111-4111-8111-111111111113'::uuid, 'wakil_kepala','Wakil Kepala Sekolah','Vice Headmaster','Koordinasi bidang'),
  ('11111111-1111-4111-8111-111111111114'::uuid, 'guru','Guru / Koordinator','Teacher / Coordinator','Pengajuan program & kegiatan'),
  ('11111111-1111-4111-8111-111111111115'::uuid, 'ketua_panitia','Ketua Panitia','Committee Chair','Pengelolaan kegiatan'),
  ('11111111-1111-4111-8111-111111111116'::uuid, 'sekretaris','Sekretaris','Secretary','Surat, notulen, presensi'),
  ('11111111-1111-4111-8111-111111111117'::uuid, 'bendahara','Bendahara','Treasurer','RAB & transaksi'),
  ('11111111-1111-4111-8111-111111111118'::uuid, 'pembina_ekskul','Pembina Ekstrakurikuler','Extracurricular Coach','Ekskul'),
  ('11111111-1111-4111-8111-111111111119'::uuid, 'anggota','Anggota','Member','Tugas & jadwal')
) as v(id, name, name_id, name_en, description)
where not exists (select 1 from public.roles);

insert into public.academic_years (id, label, start_year, end_year, status, is_current, start_date, end_date)
select ('22222222-2222-4222-8222-' || lpad(x::text, 12, '0'))::uuid, label, sy, ey, st, cur, sd, ed
from (values
  (1, '2025/2026', 2025, 2026, 'closed', false, date '2025-07-01', date '2026-06-30'),
  (2, '2026/2027', 2026, 2027, 'active', true, date '2026-07-01', date '2027-06-30'),
  (3, '2027/2028', 2027, 2028, 'planned', false, date '2027-07-01', date '2028-06-30')
) as v(x, label, sy, ey, st, cur, sd, ed)
where not exists (select 1 from public.academic_years);

insert into public.semesters (academic_year_id, name, label, is_active)
select ('22222222-2222-4222-8222-' || lpad(y::text, 12, '0'))::uuid, n, l, (y = 2 and n = 'Ganjil')
from (values
  (1, 'Ganjil', 'Semester Ganjil'), (1, 'Genap', 'Semester Genap'),
  (2, 'Ganjil', 'Semester Ganjil'), (2, 'Genap', 'Semester Genap'),
  (3, 'Ganjil', 'Semester Ganjil'), (3, 'Genap', 'Semester Genap')
) as v(y, n, l)
where not exists (select 1 from public.semesters);

insert into public.program_categories (id, code, name, name_en, domain, sequence)
select * from (values
  ('33333333-3333-4333-8333-333333333331'::uuid,'AKAD','Akademik','Academic','akademik',1),
  ('33333333-3333-4333-8333-333333333332'::uuid,'KOKUR','Kokurikuler','Co-curricular','kokurikuler',2),
  ('33333333-3333-4333-8333-333333333333'::uuid,'EKSTRA','Ekstrakurikuler','Extracurricular','ekstrakurikuler',3),
  ('33333333-3333-4333-8333-333333333334'::uuid,'KESIS','Kesiswaan & Nonakademik','Student Affairs','kesiswaan',4),
  ('33333333-3333-4333-8333-333333333335'::uuid,'MANAJ','Manajemen Sekolah','School Management','manajemen',5)
) as v(id, code, name, name_en, domain, sequence)
where not exists (select 1 from public.program_categories);

insert into public.program_subcategories (category_id, code, name, sequence)
select ('33333333-3333-4333-8333-33333333333' || cat::text)::uuid, code_id::text, name, seq
from (values
  (1, 1, 'Pembelajaran Intrakurikuler', 1),
  (1, 2, 'Pengembangan Akademik', 2),
  (2, 1, 'Pembiasaan Religius', 1),
  (2, 2, 'Proyek Kolaborasi & Karakter', 2),
  (3, 1, 'Kepramukaan', 1),
  (3, 2, 'Olahraga', 2),
  (3, 3, 'Seni dan Budaya', 3),
  (3, 4, 'Keagamaan', 4),
  (3, 5, 'Keterampilan', 5),
  (3, 6, 'Teknologi dan Informatika', 6),
  (4, 1, 'MPLS & Orientasi', 1),
  (4, 2, 'OSIS & Kepemimpinan', 2),
  (4, 3, 'PHBI & PHBN', 3),
  (4, 4, 'Kegiatan Sosial', 4),
  (5, 1, 'Rapat & Perencanaan', 1),
  (5, 2, 'Sarana Prasarana', 2),
  (5, 3, 'Administrasi & Tata Usaha', 3)
) as v(cat, code_id, name, seq)
where not exists (select 1 from public.program_subcategories);

insert into public.committee_positions (name, name_en, duties, sequence)
select name, name_en, duties, seq
from (values
  ('Pelindung','Protector','Memberi dukungan moral dan arahan umum.',1),
  ('Penanggung Jawab','Person in Charge','Bertanggung jawab penuh atas kegiatan.',2),
  ('Pembina','Supervisor','Membina dan mengarahkan pelaksanaan.',3),
  ('Ketua','Chair','Memimpin seluruh kegiatan dan mengkoordinasikan seksi.',4),
  ('Wakil Ketua','Vice Chair','Membantu ketua dan menggantikan ketua saat berhalangan.',5),
  ('Sekretaris','Secretary','Menyiapkan administrasi, surat, daftar hadir, notulen, dan laporan.',6),
  ('Wakil Sekretaris','Vice Secretary','Membantu sekretaris.',7),
  ('Bendahara','Treasurer','Menyusun RAB, mencatat pemasukan/pengeluaran, menyimpan bukti, dan laporan keuangan.',8),
  ('Wakil Bendahara','Vice Treasurer','Membantu bendahara.',9),
  ('Seksi Acara','Event Section','Menyiapkan dan melaksanakan rangkaian acara.',10),
  ('Seksi Perlengkapan','Equipment Section','Menyiapkan perlengkapan dan sarana kegiatan.',11),
  ('Seksi Konsumsi','Catering Section','Menyiapkan konsumsi peserta dan panitia.',12),
  ('Seksi Dokumentasi','Documentation Section','Mendokumentasikan kegiatan.',13),
  ('Seksi Humas','Public Relations','Menghandle komunikasi dan undangan.',14),
  ('Seksi Keamanan','Security Section','Menjaga ketertiban dan keamanan.',15),
  ('Seksi Kebersihan','Cleanliness Section','Menjaga kebersihan lokasi.',16),
  ('Seksi Kesehatan','Health Section','Menangani kondisi kesehatan peserta.',17),
  ('Seksi Transportasi','Transportation Section','Mengatur transportasi peserta.',18)
) as v(name, name_en, duties, seq)
where not exists (select 1 from public.committee_positions);

insert into public.document_numbering_settings (doc_type, format, code, prefix, suffix, sequence_start, reset_yearly)
select * from (values
  ('SK', '{seq}/SMP.45.3/SK/{month_roman}/{year}', 'SK', null, null, 1, true),
  ('SURAT_TUGAS', '{seq}/SMP.45.3/ST/{month_roman}/{year}', 'ST', null, null, 1, true),
  ('PROPOSAL', '{seq}/SMP.45.3/PROP/{month_roman}/{year}', 'PROP', null, null, 1, true),
  ('SURAT', '{seq}/SMP.45.3/S/{month_roman}/{year}', 'S', null, null, 1, true),
  ('DOKUMEN', '{seq}/SMP.45.3/DOC/{month_roman}/{year}', 'DOC', null, null, 1, true)
) as v(doc_type, format, code, prefix, suffix, sequence_start, reset_yearly)
where not exists (select 1 from public.document_numbering_settings);

-- Template bawaan: bagian dapat diubah administrator lewat editor
insert into public.document_templates (id, name, name_en, type, description, sections, fields, version, is_active)
select * from (values
  ('44444444-4444-4444-8444-444444444401'::uuid,'SK Pembentukan Panitia','Committee Establishment Decree','SK','Surat keputusan pembentukan panitia kegiatan',
    '[{"key":"title","type":"text","content":"SURAT KEPUTUSAN KEPALA {{nama_sekolah}}"},{"key":"number","type":"text","content":"Nomor: {{nomor_sk}}"},{"key":"about","type":"heading","content":"TENTANG {{judul_keputusan}}"},{"key":"considering","type":"list","title":"Menimbang","items":["a. {{dasar_kegiatan}}","b. Demi kelancaran pelaksanaan kegiatan","c. Pertimbangan organisasi sekolah"]},{"key":"remembering","type":"list","title":"Mengingat","items":["1. {{regulasi_terpilih}}","2. Kebijakan {{nama_sekolah}}","3. Program kerja tahun pelajaran {{tahun_pelajaran}}"]},{"key":"decide","type":"paragraph","content":"MEMUTUSKAN"},{"key":"first","type":"paragraph","content":"KESATU: Menetapkan susunan panitia {{nama_kegiatan}} sebagaimana lampiran."},{"key":"second","type":"paragraph","content":"KEDUA: Panitia bertugas melaksanakan kegiatan sesuai tugas masing-masing."},{"key":"third","type":"paragraph","content":"KETIGA: Ketentuan pelaksanaan mengikuti jadwal dan petunjuk penanggung jawab."},{"key":"fourth","type":"paragraph","content":"KEEMPAT: Pembiayaan dibebankan pada {{sumber_dana}}."},{"key":"fifth","type":"paragraph","content":"KELIMA: Keputusan ini berlaku sejak tanggal ditetapkan."},{"key":"date","type":"text","content":"Ditetapkan di Kedungpring, {{tanggal_dokumen}}"},{"key":"signature","type":"signature","content":"Kepala {{nama_sekolah}}\\n{{kepala_sekolah}}"}]'::jsonb,
    '[{"key":"nama_sekolah","source":"school_profiles.name"},{"key":"nomor_sk","source":"document_numbering.number"},{"key":"judul_keputusan","source":"generated_documents.title"},{"key":"nama_kegiatan","source":"activities.name"},{"key":"tahun_pelajaran","source":"academic_years.label"},{"key":"kepala_sekolah","source":"school_profiles.headmaster"},{"key":"sumber_dana","source":"activities.funding_source"},{"key":"regulasi_terpilih","source":"regulations.selected"}]'::jsonb, 1, true),
  ('44444444-4444-4444-8444-444444444402'::uuid,'Proposal Kegiatan','Activity Proposal','PROPOSAL','Format proposal kegiatan sekolah',
    '[{"key":"cover","type":"cover","content":" {{nama_kegiatan}}"},{"key":"background","type":"paragraph","title":"Latar Belakang","content":"{{latar_belakang}}"},{"key":"basis","type":"paragraph","title":"Dasar Kegiatan","content":"{{dasar_kegiatan}}"},{"key":"purpose","type":"paragraph","title":"Tujuan","content":"{{tujuan}}"},{"key":"theme","type":"text","content":"Tema: {{tema}}"},{"key":"target","type":"text","content":"Sasaran: {{sasaran}}"},{"key":"schedule","type":"text","content":"Waktu: {{tanggal_kegiatan}} | Tempat: {{tempat_kegiatan}}"},{"key":"committee","type":"table","title":"Susunan Panitia","columns":["No","Jabatan","Nama","Tugas"],"source":"daftar_panitia"},{"key":"budget","type":"table","title":"Rencana Anggaran","columns":["No","Uraian","Volume","Satuan","Harga Satuan","Jumlah"],"source":"rencana_anggaran"},{"key":"closing","type":"paragraph","content":"Demikian proposal ini dibuat untuk menjadi bahan pertimbangan."},{"key":"signature","type":"signature","content":"Mengetahui,\\nKepala {{nama_sekolah}}\\n{{kepala_sekolah}}"}]'::jsonb,
    '[{"key":"nama_kegiatan","source":"activities.name"},{"key":"latar_belakang","source":"activities.background"},{"key":"tujuan","source":"activities.purpose"},{"key":"tanggal_kegiatan","source":"activities.day_date"},{"key":"tempat_kegiatan","source":"activities.place"}]'::jsonb, 1, true),
  ('44444444-4444-4444-8444-444444444403'::uuid,'Daftar Hadir','Attendance Sheet','DAFTAR_HADIR','Daftar hadir kegiatan dengan kolom tanda tangan',
    '[{"key":"title","type":"heading","content":"DAFTAR HADIR {{nama_kegiatan}}"},{"key":"meta","type":"text","content":"Hari/Tanggal: {{tanggal_kegiatan}} | Waktu: {{waktu}} | Tempat: {{tempat_kegiatan}}"},{"key":"table","type":"table","columns":["No","Nama","Jabatan/Kelas","Instansi","Tanda Tangan","Keterangan"],"source":"daftar_hadir"},{"key":"signature","type":"signature","content":"Mengetahui,\\n{{nama_penanggung_jawab}}"}]'::jsonb,
    '[{"key":"nama_kegiatan","source":"activities.name"},{"key":"tanggal_kegiatan","source":"activities.day_date"},{"key":"tempat_kegiatan","source":"activities.place"}]'::jsonb, 1, true),
  ('44444444-4444-4444-8444-444444444404'::uuid,'Berita Acara','Minutes of Meeting','BERITA_ACARA','Berita acara pelaksanaan kegiatan',
    '[{"key":"title","type":"heading","content":"BERITA ACARA {{nama_kegiatan}}"},{"key":"body","type":"paragraph","content":"Pada hari {{hari}} tanggal {{tanggal_kegiatan}} pukul {{waktu}} bertempat di {{tempat_kegiatan}} telah dilaksanakan {{nama_kegiatan}}."},{"key":"agenda","type":"list","title":"Pokok Pembahasan","items":["1. {{pokok_pembahasan}}"]},{"key":"result","type":"paragraph","title":"Hasil","content":"{{hasil_evaluasi}}"},{"key":"follow","type":"paragraph","title":"Tindak Lanjut","content":"{{tindak_lanjut}}"},{"key":"signature","type":"signature","content":"Penanggung Jawab\\n{{nama_penanggung_jawab}}                        Sekretaris\\n{{sekretaris}}"}]'::jsonb,
    '[]'::jsonb, 1, true),
  ('44444444-4444-4444-8444-444444444405'::uuid,'Notulen Rapat','Meeting Minutes','NOTULEN','Format notulen rapat',
    '[{"key":"identity","type":"table","title":"Identitas Rapat","columns":["Field","Nilai"],"source":"identitas_rapat"},{"key":"agenda","type":"list","title":"Agenda","items":["1. {{agenda}}"]},{"key":"discussion","type":"paragraph","title":"Pembahasan","content":"{{pembahasan}}"},{"key":"decision","type":"paragraph","title":"Keputusan","content":"{{keputusan}}"},{"key":"follow","type":"table","title":"Tindak Lanjut","columns":["Tindakan","Penanggung Jawab","Deadline"],"source":"tindak_lanjut"}]'::jsonb,
    '[]'::jsonb, 1, true),
  ('44444444-4444-4444-8444-444444444406'::uuid,'RAB','Budget Plan','RAB','Rencana anggaran biaya dengan perhitungan otomatis',
    '[{"key":"title","type":"heading","content":"RENCANA ANGGARAN BIAYA {{nama_kegiatan}}"},{"key":"table","type":"budget_table","columns":["No","Uraian","Volume","Satuan","Harga Satuan","Jumlah"],"source":"rencana_anggaran"},{"key":"total","type":"text","content":"Total: {{total_anggaran}} | Sumber Dana: {{sumber_dana}}"},{"key":"realization","type":"budget_table","title":"Realisasi","columns":["No","Uraian","Volume","Satuan","Harga Satuan","Jumlah"],"source":"realisasi_anggaran"},{"key":"signature","type":"signature","content":"Bendahara\\n{{bendahara}}\\n\\nMengetahui,\\nKepala {{nama_sekolah}}\\n{{kepala_sekolah}}"}]'::jsonb,
    '[]'::jsonb, 1, true),
  ('44444444-4444-4444-8444-444444444407'::uuid,'Surat Tugas','Assignment Letter','SURAT_TUGAS','Surat tugas guru dan panitia',
    '[{"key":"meta","type":"text","content":"Nomor: {{nomor_surat}} | Lampiran: {{lampiran}} | Perihal: {{perihal}}"},{"key":"title","type":"heading","content":"SURAT TUGAS"},{"key":"basis","type":"paragraph","title":"Dasar Penugasan","content":"{{dasar_penugasan}}"},{"key":"person","type":"paragraph","content":"Ditugaskan kepada: {{nama_personel}} ({{jabatan}})"},{"key":"detail","type":"paragraph","content":"Kegiatan: {{nama_kegiatan}} | Waktu: {{tanggal_kegiatan}} | Tempat: {{tempat_kegiatan}}"},{"key":"duties","type":"paragraph","title":"Tugas","content":"{{tugas}}"},{"key":"signature","type":"signature","content":"Kepala {{nama_sekolah}}\\n{{kepala_sekolah}}"}]'::jsonb,
    '[]'::jsonb, 1, true),
  ('44444444-4444-4444-8444-444444444408'::uuid,'Program Kerja Tahunan','Annual Work Program','PROGRAM_KERJA','Format program kerja tahunan sekolah',
    '[{"key":"cover","type":"cover","content":"PROGRAM KERJA TAHUNAN {{nama_sekolah}}\\n{{tahun_pelajaran}}"},{"key":"identity","type":"paragraph","title":"Identitas Program","content":"{{nama_program}} | {{bidang}} | {{penanggung_jawab}}"},{"key":"intro","type":"paragraph","title":"Pendahuluan","content":"{{latar_belakang}}"},{"key":"basis","type":"paragraph","title":"Dasar Hukum dan Kebijakan","content":"{{dasar_hukum}} {{dasar_kebijakan}}"},{"key":"goals","type":"paragraph","title":"Tujuan dan Sasaran","content":"{{tujuan}} {{sasaran}}"},{"key":"plan","type":"table","title":"Rencana Kegiatan","columns":["No","Kegiatan","Waktu","Penanggung Jawab","Indikator"],"source":"daftar_kegiatan"},{"key":"budget","type":"budget_table","title":"Rencana Anggaran","source":"rencana_anggaran"},{"key":"closing","type":"paragraph","title":"Penutup","content":"{{penutup}}"},{"key":"signature","type":"signature","content":"Disesuaikan,\\nKepala {{nama_sekolah}}\\n{{kepala_sekolah}}"}]'::jsonb,
    '[]'::jsonb, 1, true),
  ('44444444-4444-4444-8444-444444444409'::uuid,'Undangan Rapat','Meeting Invitation','UNDANGAN','Undangan rapat dan kegiatan',
    '[{"key":"meta","type":"text","content":"Nomor: {{nomor_surat}} | Lampiran: {{lampiran}} | Perihal: {{perihal}}"},{"key":"recipient","type":"paragraph","content":"Kepada: {{penerima}}"},{"key":"body","type":"paragraph","content":"Dengan hormat, kami mengundang Bapak/Ibu untuk hadir pada {{nama_kegiatan}}."},{"key":"detail","type":"text","content":"Hari/Tanggal: {{tanggal_kegiatan}} | Waktu: {{waktu}} | Tempat: {{tempat_kegiatan}}"},{"key":"signature","type":"signature","content":"Hormat kami,\\n{{nama_penanggung_jawab}}"}]'::jsonb,
    '[]'::jsonb, 1, true),
  ('44444444-4444-4444-8444-444444444410'::uuid,'Laporan Kegiatan','Activity Report','LAPORAN','Format laporan pelaksanaan kegiatan',
    '[{"key":"cover","type":"cover","content":"LAPORAN KEGIATAN {{nama_kegiatan}}"},{"key":"identity","type":"text","content":"{{tahun_pelajaran}} | {{semester}} | {{tempat_kegiatan}}"},{"key":"implementation","type":"paragraph","title":"Pelaksanaan","content":"{{pelaksanaan}}"},{"key":"result","type":"paragraph","title":"Hasil","content":"{{hasil_evaluasi}}"},{"key":"budget","type":"budget_table","title":"Realisasi Anggaran","source":"realisasi_anggaran"},{"key":"constraint","type":"paragraph","title":"Kendala","content":"{{kendala}}"},{"key":"recommendation","type":"paragraph","title":"Rekomendasi","content":"{{rekomendasi}}"},{"key":"signature","type":"signature","content":"Mengetahui,\\nKepala {{nama_sekolah}}\\n{{kepala_sekolah}}"}]'::jsonb,
    '[]'::jsonb, 1, true),
  ('44444444-4444-4444-8444-444444444411'::uuid,'LPJ','Accountability Report','LPJ','Laporan pertanggungjawaban kegiatan',
    '[{"key":"title","type":"heading","content":"LAPORAN PERTANGGUNGJAWABAN {{nama_kegiatan}}"},{"key":"implementation","type":"paragraph","title":"Pelaksanaan","content":"{{pelaksanaan}}"},{"key":"committee","type":"table","title":"Kepanitiaan","columns":["No","Jabatan","Nama","Tugas"],"source":"daftar_panitia"},{"key":"budget","type":"budget_table","title":"Realisasi Anggaran","source":"realisasi_anggaran"},{"key":"evaluation","type":"paragraph","title":"Evaluasi","content":"{{hasil_evaluasi}}"},{"key":"closing","type":"paragraph","content":"Demikian LPJ ini dibuat dengan sebenar-benarnya."},{"key":"signature","type":"signature","content":"Kepala {{nama_sekolah}}\\n{{kepala_sekolah}}"}]'::jsonb,
    '[]'::jsonb, 1, true)
) as v(id, name, name_en, type, description, sections, fields, version, is_active)
where not exists (select 1 from public.document_templates);

-- Regulasi awal: sengaja belum diverifikasi agar administrator memeriksa sumber resminya.
insert into public.regulations (name, type, number, year, title, issuer, status, summary, notes)
select name, type, number, year, title, issuer, 'belum_diverifikasi',
       'Referensi awal. Perlu diverifikasi administrator melalui sumber resmi (JDIH/lembaga penerbit).',
       'Referensi belum diverifikasi — perlu pemeriksaan administrator.'
from (values
  ('Undang-Undang Sistem Pendidikan Nasional','Undang-Undang','20',2003,'Sistem Pendidikan Nasional','Pemerintah Republik Indonesia'),
  ('Undang-Undang Guru dan Dosen','Undang-Undang','14',2005,'Guru dan Dosen','Pemerintah Republik Indonesia'),
  ('Peraturan Pemerintah Standar Nasional Pendidikan','Peraturan Pemerintah',null,null,'Standar Nasional Pendidikan','Pemerintah Republik Indonesia'),
  ('Peraturan Menteri Kurikulum','Peraturan Menteri',null,null,'Kurikulum Satuan Pendidikan','Kementerian Pendidikan'),
  ('Peraturan Menteri Pengelolaan Satuan Pendidikan','Peraturan Menteri',null,null,'Pengelolaan Satuan Pendidikan','Kementerian Pendidikan'),
  ('Peraturan Menteri Asesmen Pendidikan','Peraturan Menteri',null,null,'Asesmen pada Pendidikan Dasar dan Menengah','Kementerian Pendidikan'),
  ('Peraturan tentang Pencegahan dan Penanganan Kekerasan di Satuan Pendidikan','Peraturan Menteri',null,null,'Pencegahan dan Penanganan Kekerasan di Satuan Pendidikan','Kementerian Pendidikan'),
  ('Peraturan tentang Pengelolaan Dana Pendidikan','Peraturan Menteri',null,null,'Pengelolaan Keuangan Satuan Pendidikan','Kementerian Pendidikan')
) as v(name, type, number, year, title, issuer)
where not exists (select 1 from public.regulations);

grant usage on schema public to authenticated, anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.roles, public.permissions to anon;
grant usage, select on all sequences in schema public to authenticated;

select 'SIPROKS migrasi awal selesai' as status;
