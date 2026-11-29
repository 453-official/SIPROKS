# Struktur Database — SIPROKS

Sumber kebenaran: `supabase/migrations/0001_initial.sql`. Dokumen ini ringkasan; jika ada perbedaan, ikuti file migrasi.

## Konvensi

- `id uuid primary key default gen_random_uuid()`
- `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()`
- `created_by uuid references auth.users(id)` pada tabel transaksional
- Semua tabel bertanda **RLS** memiliki kebijakan di Bab XV
- Soft delete pada dokumen/admin: `is_deleted boolean default false`; data lama tidak dihapus fisik

## Daftar 49 tabel

| # | Tabel | Fungsi utama | Relasi kunci |
|---|---|---|---|
| 1 | `school_profiles` | Identitas sekolah, yayasan, alamat, kepsek, kurikulum, hari efektif | — |
| 2 | `school_visions` | Visi (bisa multi-versi per tahun) | `school_profile_id` |
| 3 | `school_missions` | Misi dapat diedit | `school_profile_id` |
| 4 | `school_goals` | Tujuan sekolah | `school_profile_id` |
| 5 | `organizational_structures` | Riwayat jabatan & periode | `profile_id`, `staff_id` |
| 6 | `staff` | Tenaga kependidikan & personel | — |
| 7 | `teachers` | Data guru (boleh overlap dengan staff) | `staff_id` |
| 8 | `users` | Profil pengguna Supabase Auth | `auth.users` |
| 9 | `roles` | Master peran | — |
| 10 | `permissions` | Master izin | — |
| 11 | `role_permissions` | Relasi peran–izin | `role_id`, `permission_id` |
| 12 | `user_roles` | Penugasan peran ke pengguna | `user_id`, `role_id` |
| 13 | `academic_years` | Tahun pelajaran + status | — |
| 14 | `semesters` | Semester per tahun pelajaran | `academic_year_id` |
| 15 | `program_categories` | Kategori bertingkat | `parent_id` self-reference |
| 16 | `program_subcategories` | Subkategori | `category_id` |
| 17 | `work_programs` | Program kerja + seluruh field Bab IV | `academic_year_id`, `semester_id`, `category_id`, `created_by` |
| 18 | `activities` | Kegiatan + seluruh field Bab V | `program_id`, `academic_year_id` |
| 19 | `activity_schedules` | Jadwal/sesi kegiatan | `activity_id` |
| 20 | `committees` | Panitia per kegiatan | `activity_id` |
| 21 | `committee_positions` | Template jabatan fleksibel | — |
| 22 | `committee_members` | Anggota panitia + periode | `committee_id`, `position_id`, `staff_id`/`teacher_id` |
| 23 | `task_assignments` | Uraian & pembagian tugas | `committee_member_id` |
| 24 | `proposals` | Proposal kegiatan | `program_id`, `activity_id` |
| 25 | `budgets` | RAB per program/kegiatan | `program_id`, `activity_id` |
| 26 | `budget_items` | Baris RAB | `budget_id` |
| 27 | `transactions` | Realisasi anggaran & bukti | `budget_id`, `budget_item_id` |
| 28 | `participants` | Peserta kegiatan | `activity_id` |
| 29 | `attendance` | Presensi per peserta per sesi | `participant_id`, `schedule_id` |
| 30 | `meeting_minutes` | Notulen & berita acara | `activity_id` |
| 31 | `meeting_attendees` | Peserta rapat | `meeting_minute_id` |
| 32 | `activity_documents` | Dokumen hasil generate & lampiran | `activity_id`, `template_id` |
| 33 | `document_templates` | Template resmi + layout | — |
| 34 | `document_template_versions` | Riwayat versi template | `template_id` |
| 35 | `generated_documents` | Dokumen yang sudah diisi | `template_id`, `numbering_id` |
| 36 | `document_numbering` | Riwayat semua nomor terbit | unik `(number, year)` |
| 37 | `document_numbering_settings` | Format penomoran per jenis | — |
| 38 | `regulations` | Pusat regulasi + status verifikasi | `replacement_id`, `revokes_id` |
| 39 | `regulation_references` | Regulasi yang dipakai dokumen | `regulation_id`, `generated_document_id` |
| 40 | `regulation_updates` | Riwayat pembaruan regulasi | `regulation_id` |
| 41 | `evaluations` | Indikator, capaian, kendala, rekomendasi | `activity_id`, `program_id` |
| 42 | `activity_reports` | Laporan kegiatan & LPJ | `activity_id` |
| 43 | `achievements` | Prestasi peserta didik | `activity_id`, `participant_id` |
| 44 | `extracurriculars` | Program ekstrakurikuler | `academic_year_id` |
| 45 | `extracurricular_members` | Anggota ekskul | `extracurricular_id` |
| 46 | `extracurricular_attendance` | Presensi ekskul | `member_id` |
| 47 | `activity_photos` | Dokumentasi foto | `activity_id` |
| 48 | `notifications` | Notifikasi pengguna | `user_id` |
| 49 | `approvals` + `approval_histories` + `audit_logs` + `archives` | Persetujuan, riwayat persetujuan, jejak audit, arsip tahun | `entity_id`, `academic_year_id` |

> Tabel 49 mencakup empat entitas pendukung yang disebutkan terpisah di Bab XVII (`approvals`, `approval_histories`, `audit_logs`, `archives`), sehingga total tabel aktual 52. Semua dibuat di migrasi yang sama.

## Kolom penting yang tidak boleh hilang

- `work_programs`: `code`, `background`, `legal_basis`, `policy_basis`, `goals`, `targets`, `success_indicators`, `target_audience`, `form_of_activity`, `responsible_person`, `implementers`, `schedule`, `location`, `estimated_budget`, `funding_source`, `priority`, `status`, `notes`, `attachments`, `change_history`.
- `activities`: `number`, `code`, `program_id`, `day_date`, `time`, `place`, `organizer`, `responsible_person`, `chairman`, `target_participants`, `target_count`, `background`, `purpose`, `legal_basis`, `run_of_show`, `equipment`, `status`, `evaluation`.
- `document_templates`: `name`, `type`, `sections jsonb`, `fields jsonb`, `paper_size`, `orientation`, `margins jsonb`, `font_family`, `font_size`, `line_spacing`, `header`, `footer`, `page_number`, `signature_settings jsonb`, `is_active`, `version`.
- `regulations`: `name`, `type`, `number`, `year`, `title`, `issuer`, `issued_at`, `effective_at`, `status`, `summary`, `key_points`, `source_url`, `file_path`, `verified_at`, `notes`, `replacement_id`, `revokes_id`.

## Indeks

```sql
create index idx_programs_year on work_programs(academic_year_id, status);
create index idx_programs_semester on work_programs(semester_id);
create index idx_activities_program on activities(program_id);
create index idx_activities_date on activities(scheduled_at);
create index idx_docs_number on generated_documents(document_number);
create index idx_audit_actor_time on audit_logs(actor_id, created_at desc);
create index idx_participants_activity on participants(activity_id);
```

## Kebijakan penghapusan

- `academic_years`, `work_programs`, `activities`, `committees`, `generated_documents`, `document_numbering`, `regulations`: **restrict**, ditandai `archived_at` / `is_deleted`.
- `budget_items`, `attendance`, `meeting_attendees`, `extracurricular_attendance`, `regulation_references`, `task_assignments`: **cascade** mengikuti induk.
- File storage tidak dihapus otomatis; penghapusan file memerlukan konfirmasi administrator dan dicatat di audit log.
