# Role-Based Access Control — SIPROKS

## 1. Peran

`administrator`, `kepala_sekolah`, `wakil_kepala`, `guru`, `ketua_panitia`, `sekretaris`, `bendahara`, `pembina_ekskul`, `anggota`.

Satu pengguna dapat memiliki lebih dari satu peran (`user_roles`). Peran-effectif adalah gabungan izin; administrator selalu menang.

## 2. Matriks hak (C = create, R = read, U = update, A = approve, D = delete)

| Modul | Admin | Kepsek | Wakil | Guru | Ketua Panitia | Sekretaris | Bendahara | Pembina | Anggota |
|---|---|---|---|---|---|---|---|---|---|
| Profil sekolah | CRUD | R | R | R | R | R | R | R | R |
| Tahun pelajaran | CRUD | R,A | R | R | R | R | R | R | R |
| Program kerja | CRUD | R,A | C,R,U | C,R,U (own) | R | R | R | C,R,U (ekskul) | R |
| Kegiatan | CRUD | R,A | C,R,U | C,R,U (assigned) | C,R,U | R | R | C,R,U | R |
| Kepanitiaan | CRUD | R | R | R | CRUD | R | R | R | R (tugas sendiri) |
| Proposal | CRUD | R,A | R,A | C,R,U | C,R,U | R | R | C,R | R |
| Anggaran/RAB | CRUD | R,A | R | R | R | R | CRUD | R | — |
| Transaksi | CRUD | R | R | — | — | R | CRUD | — | — |
| Dokumen & presensi | CRUD | R,A | R | R | C,R,U | CRUD | R | C,R,U | R (own) |
| Template | CRUD | R | R | — | R | R | — | R | — |
| Regulasi | CRUD | R | R | R | R | R | R | R | R |
| Penomoran | CRUD | R | — | — | — | C,R | — | — | — |
| Evaluasi | CRUD | R,U | C,R,U | C,R,U | C,R,U | R | R | C,R,U | R |
| Laporan | CRUD | R,A | R | C,R | C,R | C,R | C,R | C,R | R |
| Pengguna & peran | CRUD | R | — | — | — | — | — | — | — |
| Audit log | R | R | — | — | — | — | — | — | — |

## 3. Implementasi database

```sql
create function public.has_role(p_role text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid() and r.name = p_role
  );
$$;
```

- Fungsi `is_admin()` = `has_role('administrator')`.
- Kebijakan tulis pada `work_programs`: `created_by = auth.uid() OR is_admin() OR has_role('kepala_sekolah')`.
- Kebijakan tulis pada `transactions`: `has_role('bendahara') OR is_admin()`.
- Tabel `audit_logs`, `approval_histories`, `document_numbering`: hanya `insert` untuk peran tertentu; `update`/`delete` tidak tersedia untuk anon/user.

## 4. Audit log

Setiap perubahan pada entitas penting mencatat:

```
actor_id, action (INSERT/UPDATE/DELETE/APPROVE/PRINT/EXPORT),
entity_type, entity_id, before jsonb, after jsonb,
ip_address, user_agent, created_at
```

Trigger database `audit_trigger()` dipasang pada: `school_profiles`, `organizational_structures`, `academic_years`, `work_programs`, `activities`, `committees`, `generated_documents`, `document_templates`, `regulations`, `budgets`, `transactions`, `approvals`.

## 5. Pengamanan tambahan

- Baris `users` dibuat otomatis dari `auth.users` via trigger `handle_new_user()`.
- Authorisasi UI bukan pengganti RLS: guard frontend hanya pengalaman pengguna.
- File Storage private; akses via signed URL yang expired.
- Secret key Supabase tidak pernah dikirim ke browser; hanya `sb_publishable_` yang dipakai klien.
- Rate limit dan validasi input dilakukan di Supabase/edge; frontend memakai validasi zod pada form kritis.
