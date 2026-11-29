# ERD — SIPROKS (inti)

Diagram berikut menampilkan entitas utama dan relasinya. Seluruh tabel memiliki `id uuid primary key default gen_random_uuid()` kecuali dinyatakan lain.

```mermaid
erDiagram
  SCHOOL_PROFILES ||--o{ SCHOOL_VISIONS : memiliki
  SCHOOL_PROFILES ||--o{ SCHOOL_MISSIONS : memiliki
  SCHOOL_PROFILES ||--o{ ORGANIZATIONAL_STRUCTURES : memiliki
  STAFF ||--o{ ORGANIZATIONAL_STRUCTURES : menjabat
  ORGANIZATIONAL_STRUCTURES ||--o{ ORGANIZATIONAL_STRUCTURES : riwayat_periode

  ACADEMIC_YEARS ||--o{ SEMESTERS : memiliki
  ACADEMIC_YEARS ||--o{ WORK_PROGRAMS : memuat
  ACADEMIC_YEARS ||--o{ ACTIVITIES : memuat
  SEMESTERS ||--o{ WORK_PROGRAMS : memuat
  PROGRAM_CATEGORIES ||--o{ PROGRAM_SUBCATEGORIES : memiliki
  PROGRAM_CATEGORIES ||--o{ WORK_PROGRAMS : mengklasifikasi
  PROGRAM_SUBCATEGORIES ||--o{ WORK_PROGRAMS : mengklasifikasi
  WORK_PROGRAMS ||--o{ ACTIVITIES : diturunkan_menjadi
  WORK_PROGRAMS ||--o{ PROPOSALS : memiliki
  WORK_PROGRAMS ||--o{ BUDGETS : memiliki

  ACTIVITIES ||--o{ ACTIVITY_SCHEDULES : memiliki
  ACTIVITIES ||--o{ COMMITTEES : memiliki
  ACTIVITIES ||--o{ PARTICIPANTS : memiliki
  ACTIVITIES ||--o{ ACTIVITY_DOCUMENTS : memiliki
  ACTIVITIES ||--o{ ACTIVITY_PHOTOS : memiliki
  ACTIVITIES ||--o{ EVALUATIONS : memiliki
  ACTIVITIES ||--o{ ACTIVITY_REPORTS : memiliki
  ACTIVITIES ||--o{ ACHIEVEMENTS : menghasilkan
  ACTIVITIES ||--o{ MEETING_MINUTES : memiliki

  COMMITTEES ||--o{ COMMITTEE_MEMBERS : memiliki
  COMMITTEE_POSITIONS ||--o{ COMMITTEE_MEMBERS : mengisi
  COMMITTEE_MEMBERS ||--o{ TASK_ASSIGNMENTS : menerima
  STAFF ||--o{ COMMITTEE_MEMBERS : menjadi
  TEACHERS ||--o{ COMMITTEE_MEMBERS : menjadi

  BUDGETS ||--o{ BUDGET_ITEMS : memiliki
  BUDGETS ||--o{ TRANSACTIONS : memiliki
  BUDGET_ITEMS ||--o{ TRANSACTIONS : merealisasi

  PARTICIPANTS ||--o{ ATTENDANCE : memiliki
  ACTIVITY_SCHEDULES ||--o{ ATTENDANCE : memiliki
  MEETING_MINUTES ||--o{ MEETING_ATTENDEES : memiliki

  DOCUMENT_TEMPLATES ||--o{ DOCUMENT_TEMPLATE_VERSIONS : memiliki
  DOCUMENT_TEMPLATES ||--o{ GENERATED_DOCUMENTS : menghasilkan
  DOCUMENT_NUMBERING ||--o{ GENERATED_DOCUMENTS : menomori
  REGULATIONS ||--o{ REGULATION_REFERENCES : direferensikan_oleh
  REGULATIONS ||--o{ REGULATION_UPDATES : memiliki
  GENERATED_DOCUMENTS ||--o{ REGULATION_REFERENCES : memuat

  ROLES ||--o{ USER_ROLES : diberikan
  USERS ||--o{ USER_ROLES : memiliki
  USERS ||--o{ APPROVALS : melakukan
  APPROVALS ||--o{ APPROVAL_HISTORIES : memiliki
  USERS ||--o{ AUDIT_LOGS : melakukan
  USERS ||--o{ NOTIFICATIONS : menerima

  EXTRACURRICULARS ||--o{ EXTRACURRICULAR_MEMBERS : memiliki
  EXTRACURRICULAR_MEMBERS ||--o{ EXTRACURRICULAR_ATTENDANCE : memiliki
  ARCHIVES }o--|| ACADEMIC_YEARS : mengarsipkan
```

## Hubungan penting (kardinalitas)

| Hubungan | Kardinalitas | Keterangan |
|---|---|---|
| Program → Kegiatan | 1 : N | Satu program memiliki banyak kegiatan |
| Kegiatan → Panitia | 1 : N | Panitia dapat dibentuk beberapa kali (revisi) |
| Kegiatan → Jadwal | 1 : N | Satu kegiatan dapat beberapa sesi |
| Panitia → Anggota | 1 : N |Anggota dengan jabatan dan periode |
| RAB → Item | 1 : N | Item dengan volume, satuan, harga satuan |
| Template → Versi | 1 : N | Versi lama tidak dihapus |
| Nomor → Dokumen | 1 : 1 | Nomor unik, tetap ada walau dokumen batal |
| Regulasi → Referensi | 1 : N | Dipakai dokumen tertentu, tidak otomatis semua |
| Tahun → Arsip | 1 : 1 | Arsip tidak menimpa data aktif |

## Kunci dan constraint

- Semua FK memakai `on delete restrict` untuk data administratif (program, kegiatan, dokumen, nomor, tahun), `on delete cascade` hanya untuk data turunan murni (`budget_items`, `attendance`, `meeting_attendees`, `extracurricular_attendance`, `regulation_references`).
- `document_numbering(number, year)` unik — mencegah duplikat nomor.
- `organizational_structures(position_code, valid_from)` unik — mencegah duplikasi periode aktif.
- `committee_members(committee_id, staff_id, position_id, period_start)` unik.
- Check constraint: `status` pada program dan kegiatan dibatasi nilai yang tercantum di Bab IV/V prompt.
- Indeks pada kolom filter umum: `academic_year_id`, `semester_id`, `program_category_id`, `status`, `created_by`, `scheduled_at`, `document_number`.
