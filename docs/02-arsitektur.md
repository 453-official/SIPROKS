# Arsitektur Aplikasi — SIPROKS

## 1. Diagram arsitektur (logis)

```mermaid
flowchart TB
  U[Administrator, Kepsek, Guru, Panitia, Bendahara] --> B[Browser: React 19 + TypeScript]
  B --> R[Router + Auth Guard + RBAC Guard]
  R --> P[Halaman / Modul]
  P --> S[Supabase JS Client]
  S --> A[Supabase Auth]
  S --> DB[(PostgreSQL + RLS)]
  S --> ST[Supabase Storage: dokumen, lampiran, foto, bukti]
  S --> ED[Edge Functions: penomoran, PDB DOCX/XLSX — opsional]
  DB --> AU[audit_logs + trigger]
  AU --> MO[Monitoring & laporan]
```

## 2. Tumpukan teknologi

| Lapisan | Pilihan | Catatan |
|---|---|---|
| Frontend | React 19 + TypeScript + Vite | SPA, build statis |
| UI | Tailwind CSS 4 + komponen shadcn/ui lokal | Radix primitives, CVA, lucide-react |
| Backend | Supabase | Auth, Postgres, Storage, RLS |
| Database | PostgreSQL (Supabase) | 49 tabel inti + view + trigger |
| Klien data | `@supabase/supabase-js` v2 | Publishable key di browser |
| Ekspor | `docx`, `xlsx`, `window.print()` | Teks dapat diedit; PDF melalui dialog cetak browser |
| Deployment | Vercel / Netlify / Cloudflare Pages | Variabel `VITE_*` saja |

## 3. Prinsip desain arsitektur

1. **Client only, serverless.** Tidak ada server aplikasi yang dikelola sendiri; seluruh logika akses data berada di RLS.
2. **Data access terpusat.** Seluruh query melewati `src/lib/data.ts` agar pola filter tahun pelajaran, semester, dan audit konsisten.
3. **Schema sebagai kontrak.** Perubahan struktur hanya lewat file migrasi berurutan di `supabase/migrations/`.
4. **Konfigurasi lewat environment.** Tidak ada kredensial di kode. Frontend hanya menerima `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`.
5. **Template sebagai data.** Template disimpan di `document_templates` + `document_template_versions`, bukan kode yang di-hardcode.
6. **Audit by trigger.** Perubahan pada tabel penting dicatat oleh trigger database, bukan hanya oleh aplikasi.

## 4. Alur autentikasi

1. Pengguna masuk dengan email + password melalui Supabase Auth.
2. `auth.users` → baris `users` (dibuat via trigger/seed) → `user_roles` menentukan peran.
3. Klien mengambil `app_role` dari tabel `user_roles` (RLS: pengguna melihat perannya sendiri).
4. Guard frontend menyembunyikan menu; RLS database tetap membatasi data secara nyata.
5. Kepala Sekolah hanya dapat menyetujui; tidak dapat menimpa data transaksi bendahara (kecuali administrator).

## 5. Strategi RLS

- Tabel dengan data lintas pengguna (program, kegiatan, dokumen) memakai helper `public.has_role(role)` dan `public.is_active_year(year_id)`.
- Administrator: akses penuh.
- Kepala Sekolah: lihat semua, setujui, evaluasi.
- Guru/Koordinator: tulis program yang `created_by = auth.uid()` atau bidang yang ditugaskan.
- Bendahara: tulis `budgets`, `budget_items`, `transactions`.
- Sekretaris: tulis `meeting_minutes`, `activity_documents`, `attendance`.
- Tabel `audit_logs`, `document_numbering`, `approval_histories`: **insert-only** untuk pengguna biasa; tidak bisa di-update atau dihapus dari klien.

## 6. Penyimpanan file

Bucket Supabase Storage:

| Bucket | Isi | Akses |
|---|---|---|
| `documents` | Lampiran program, proposal, SK hasil generate | Private, diakses via signed URL |
| `photos` | Dokumentasi kegiatan | Private per tahun pelajaran |
| `receipts` | Bukti transaksi | Bendahara + Kepsek + Administrator |
| `template-assets` | Logo sekolah, kop, stempel | Administrator |

## 7. Penomoran dokumen

`document_numbering` menyimpan satu baris per nomor yang pernah diterbitkan dengan kolom `sequence`, `code`, `year`, `month_roman`, `issued_at`, `status`. Fungsi `public.next_document_number(p_type, p_year)`:

- Mengambil `document_numbering_settings` (format, prefix, suffix, reset tahunan).
- `SELECT ... FOR UPDATE` pada baris pengaturan untuk mencegah race condition.
- Mengembalikan string terformat sekaligus menyimpan nomor.
- Nomor dibatalkan tetap tersimpan dengan `status = 'cancelled'`, tidak pernah dihapus.

> Implementasi awal: penomoran dihitung di klien via tabel pengaturan dengan pengecekan unik; fungsi database disediakan di migrasi untuk produksi.

## 8. Kunci API Supabase (format baru)

- `sb_publishable_...` — aman di browser, hanya untuk `VITE_SUPABASE_PUBLISHABLE_KEY`.
- `sb_secret_...` — **hanya** untuk script migrasi/administrasi lokal; tidak boleh ada di variabel `VITE_*` atau masuk bundle.
- Format lama (`anon`, `service_role`) tidak dipakai.

## 9. Strategi migrasi & backup

- File migrasi berurutan: `0001_initial.sql`, `0002_seed_profile.sql`, dst.
- Setiap migrasi idempoten bila memungkinkan (`create table if not exists`, `on conflict do nothing`).
- Backup: ekspor skema + data melalui Supabase dashboard / `pg_dump` terjadwal; arsip tahun pelajaran disimpan di tabel `archives` dan tidak dihapus.

## 10. Deployment

- Build: `npm run build` → folder `dist/`.
- Variabel lingkungan di platform: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Redirect SPA ke `index.html` untuk routing client-side.
- Header keamanan: `X-Content-Type-Options`, `Referrer-Policy`, CSP dasar.
