# SIPROKS

**Sistem Informasi Program Kerja, Kegiatan, dan Administrasi Sekolah**
SMP EMPAT LIMA 3 KEDUNGPRING

Aplikasi web manajemen program kerja dan kegiatan sekolah: perencanaan, persetujuan, pelaksanaan, kepanitiaan, dokumen resmi, anggaran, evaluasi, laporan, dan arsip lintas tahun pelajaran.

## Dokumen perencanaan

- [`docs/01-analisis-kebutuhan.md`](docs/01-analisis-kebutuhan.md)
- [`docs/02-arsitektur.md`](docs/02-arsitektur.md)
- [`docs/03-sitemap.md`](docs/03-sitemap.md)
- [`docs/04-alur-kerja.md`](docs/04-alur-kerja.md)
- [`docs/05-erd.md`](docs/05-erd.md)
- [`docs/06-struktur-database.md`](docs/06-struktur-database.md)
- [`docs/07-daftar-modul.md`](docs/07-daftar-modul.md)
- [`docs/08-rbac.md`](docs/08-rbac.md)
- [`docs/09-ui-ux.md`](docs/09-ui-ux.md)
- [`docs/10-roadmap.md`](docs/10-roadmap.md)
- [`docs/11-log-perubahan.md`](docs/11-log-perubahan.md)
- [`docs/12-panduan-pengguna.md`](docs/12-panduan-pengguna.md) — panduan administrator & guru (ringkasan bahasa Inggris di bagian akhir)
- [`docs/13-deployment.md`](docs/13-deployment.md) — checklist hosting produksi, variabel lingkungan, backup/restore, dan rollback
- [`docs/14-cloudflare-pages.md`](docs/14-cloudflare-pages.md) — deploy Cloudflare Pages + subdomain custom (SPA fallback, DNS, redirect URL Supabase)

## Menjalankan secara lokal

```bash
npm install
cp .env.example .env.local
# isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY (sb_publishable_...)
npm run dev
```

Skema database wajib diterapkan lebih dulu: buka Supabase SQL Editor dan jalankan berurutan isi `supabase/migrations/0001_initial.sql`, `0002_stage6_finance_storage.sql` (bucket privat + sinkronisasi RAB), `0003_stage7_regulations.sql` (riwayat status regulasi), `0004_stage8_monitoring_reports.sql` (ringkasan tahun), dan `0005_stage9_audit_backup.sql` (audit seluruh tabel + manifest backup). Kelima skrip juga tersedia sebagai tombol salin di `http://127.0.0.1:5173/migrate.html`. Setelah itu, buka halaman `/login`, pilih tab **Daftar akun**, lalu buat akun pertama. Jika email konfirmasi belum dikonfigurasi, matikan *Confirm email* di Supabase → Authentication → Providers → Email, atau buat user langsung lewat Authentication → Users → Add user. Terakhir, jadikan administrator lewat SQL Editor (ganti email dengan email akun tersebut):

```sql
insert into public.user_roles (user_id, role_id)
select u.id, r.id
from public.users u
join public.roles r on r.name = 'administrator'
where u.email = 'admin@sekolah.example';
```

> Kunci `sb_secret_...` **tidak boleh** diberi awalan `VITE_` dan tidak boleh masuk ke kode frontend.

## Perintah

```bash
npm run dev      # server pengembangan
npm run build    # build produksi ke dist/
npm run preview  # pratinjau build
npm run lint     # pemeriksaan TypeScript
```

## Status implementasi

Tahap 1–9 selesai dan teruji: fondasi 52 tabel, program kerja, kegiatan (13 tab), **kalender 5 tampilan dengan deteksi bentrok**, kepanitiaan, template dokumen + generator (cetak/PDF, DOCX, XLSX), penomoran, regulasi terverifikasi, RAB dengan realisasi otomatis, bukti privat di Supabase Storage, monitoring/evaluasi multi-aspek, 12 laporan, arsip, audit menyeluruh, dan manifest backup. Semua halaman tersedia dalam Bahasa Indonesia dan Inggris. Build memakai *route-level code splitting* (bundle awal ~380 kB / 120 kB gzip, tanpa peringatan Vite). Checklist deployment produksi, backup, dan rollback ada di `docs/13-deployment.md`; pelaksanaannya tetap menunggu keputusan dan kredensial pemilik sekolah. Lihat `docs/10-roadmap.md` untuk detail dan `docs/12-panduan-pengguna.md` untuk panduan pengguna.

Semua data awal sekolah adalah contoh yang dapat diedit sepenuhnya melalui menu Administrator. Sistem tidak menganggapnya sebagai data resmi final.
