# Panduan Deployment Produksi SIPROKS

Dokumen ini berisi checklist dan prosedur untuk memindahkan SIPROKS dari lingkungan pengembangan ke hosting produksi. **Tidak ada kredensial, connection string, atau kunci rahasia yang disimpan di repository.** Semua nilai sensitif diisi oleh pemilik sekolah/admin di panel hosting dan Supabase.

## 1. Keputusan yang perlu disiapkan pemilik sekolah

| Item | Keterangan |
|---|---|
| Domain | Nama domain final (mis. `siproks.sekolah.sch.id`) dan akses DNS |
| Hosting static | Vercel, Netlify, Cloudflare Pages, atau web server sendiri yang mendukung SPA fallback |
| Supabase project | Project produksi (disarankan terpisah dari project uji). Ref saat ini: `nuacpefzaswvpbmgusnn` |
| Email | Provider email untuk konfirmasi akun & reset password, atau keputusan untuk mematikan konfirmasi email |
| Backup | Target penyimpanan backup (objek storage terpisah / komputer admin) dan retensi (disarankan 30 hari) |
| Penanggung jawab | Akun administrator produksi + kontak pemulihan |

> Project `murcpzbqsoptjnbkuzky` adalah aplikasi absensi lain dan **tidak boleh** disentuh.

## 2. Supabase — langkah sekali saat setup produksi

1. Jalankan kelima migrasi **berurutan** di SQL Editor project produksi (tersedia juga sebagai tombol salin di `/migrate.html`):
   - `0001_initial.sql` — 52 tabel, RLS, trigger, seed contoh
   - `0002_stage6_finance_storage.sql` — bucket privat + sinkronisasi RAB
   - `0003_stage7_regulations.sql` — riwayat status regulasi
   - `0004_stage8_monitoring_reports.sql` — fungsi ringkasan tahun
   - `0005_stage9_audit_backup.sql` — audit seluruh tabel + manifest backup
2. **Authentication → URL Configuration**
   - *Site URL* = `https://<domain-final>`
   - *Redirect URLs* tambahkan `https://<domain-final>/**` dan `http://localhost:5173/**` (untuk pengembangan)
3. **Authentication → Providers → Email**
   - Aktifkan konfirmasi email jika provider email sudah dikonfigurasi. Jika belum, matikan sementara, lalu buat akun administrator lewat Authentication → Users → Add user.
4. Buat akun administrator pertama, lalu berikan peran (ganti email sesuai akun):
   ```sql
   insert into public.user_roles (user_id, role_id)
   select u.id, r.id
   from public.users u
   join public.roles r on r.name = 'administrator'
   where u.email = 'admin@sekolah.example';
   ```
5. Pastikan ketiga bucket Storage tetap **private**: `activity-photos`, `activity-documents`, `transaction-proofs` (batas 10 MB per file). Verifikasi:
   ```sql
   select id, public from storage.buckets where id in ('activity-photos','activity-documents','transaction-proofs');
   ```
   `public` harus `false`.
6. Verifikasi izin fungsi ringkasan tidak terbuka untuk anon:
   ```sql
   select proname, proacl from pg_proc
   where proname in ('siproks_stage8_summary','siproks_stage9_backup_manifest');
   ```
7. Verifikasi RLS:
   - Kunci `sb_publishable_...` tanpa login mengembalikan `0` baris pada tabel data.
   - RPC `siproks_stage8_summary` dan `siproks_stage9_backup_manifest` ditolak (`401`) untuk anon, `200` untuk pengguna login.

## 3. Variabel lingkungan frontend

Hanya dua variabel yang boleh masuk ke build frontend:

```bash
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Aturan wajib:

- `sb_secret_...` **hanya** dipakai di server/CI untuk migrasi, backup, dan uji; **jangan** diberi awalan `VITE_`, jangan dimasukkan ke variabel hosting frontend, dan jangan pernah dicetak ke log.
- Gunakan format kunci baru (`sb_publishable_...`, `sb_secret_...`). Kunci `anon` lama tidak dipakai.
- Putuskan koneksi/dev server sebelum mengganti `.env.local`, lalu jalankan `npm run build` ulang.

## 4. Build & hosting static

```bash
npm install
npm run lint        # tsc --noEmit
npm run build       # hasil: dist/
npm run preview     # uji build lokal
```

Pengaturan hosting umum:

| Pengaturan | Nilai |
|---|---|
| Build command | `npm run build` |
| Output directory | `dist` |
| Node version | 20 LTS atau lebih baru |
| SPA fallback | Rewrite semua rute ke `/index.html` (wajib agar `/kegiatan/:id`, `/laporan`, dll. tidak 404 saat refresh) |

Contoh `_redirects` (Netlify / Cloudflare Pages):

```
/*  /index.html  200
```

Untuk Vercel, tambahkan `vercel.json`:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

Aktifkan HTTPS dan HSTS di level hosting. `public/migrate.html` boleh tetap diakses, tetapi sebaiknya dibatasi/dihapus setelah semua migrasi produksi dijalankan.

## 5. Checklist sebelum dibuka ke sekolah

- [ ] Login produksi berhasil; akun baru mendapat peran melalui **Pengaturan → Pengguna & Peran**.
- [ ] Matriks hak akses sesuai `docs/12-panduan-pengguna.md` (guru tidak bisa mengubah anggaran; bendahara hanya anggaran).
- [ ] Buat tahun pelajaran baru; duplikasi program tanpa mengubah tahun sebelumnya.
- [ ] Isi profil sekolah, visi, misi, struktur organisasi, kategori, template, dan penomoran.
- [ ] Regulasi contoh tetap berlabel `Referensi belum diverifikasi — perlu pemeriksaan administrator.` sampai diverifikasi.
- [ ] Buat satu kegiatan lengkap: jadwal multi-sesi, panitia, peserta, RAB, transaksi + bukti, dokumen, evaluasi, laporan.
- [ ] **Kalender**: lima tampilan berfungsi; dua agenda di tempat sama dengan waktu tumpang tindih memunculkan panel bentrok.
- [ ] Cetak/PDF, ekspor DOCX, dan ekspor XLSX terbuka dengan benar (teks masih bisa diedit, bukan gambar).
- [ ] Laporan tahunan dan perbandingan 2025/2026 vs 2026/2027 menampilkan data dari database.
- [ ] Toggle Bahasa Indonesia/Inggris berfungsi di semua halaman yang dipakai.
- [ ] Uji di ponsel: menu navigasi bisa digulir, tabel lebar bisa digeser.
- [ ] `audit_logs` mencatat CREATE/UPDATE/DELETE pada tabel yang diuji.
- [ ] Tautan bukti/file hanya bisa dibuka pengguna login dan kedaluwarsa.

## 6. Backup & pemulihan

**Jadwalkan backup harian** dari komputer/server yang menyimpan kredensial produksi (jalankan di luar repository):

```bash
pg_dump "$DATABASE_URL" -Fc -f "siproks-$(date +%F).dump"
sha256sum "siproks-$(date +%F).dump" > "siproks-$(date +%F).sha256"
```

Simpan selama minimal 30 hari di lokasi terpisah dari database. Uji checksum sebelum restore:

```bash
sha256sum -c "siproks-YYYY-MM-DD.sha256"
```

**Verifikasi isi backup** (jalankan di SQL Editor sebelum backup dan setelah restore uji):

```sql
select public.siproks_stage9_backup_manifest();
```

Bandingkan 16 kunci ringkasan (jumlah baris tabel inti). Fungsi ini menolak anon dan hanya bisa dipanggil pengguna login.

**Langkah restore ke lingkungan uji:**

1. Buat project Supabase kosong baru — jangan menimpa project produksi.
2. Jalankan kelima migrasi, lalu `pg_restore` file backup.
3. Jalankan manifest lagi; pastikan jumlah baris sama.
4. Uji login + satu alur kegiatan sebelum memutuskan restore produksi.

## 7. Rollback

- Simpan `dist/` dari build terakhir yang terverifikasi (beri label versi/tanggal). Jika rilis baru bermasalah, deploy kembali `dist/` lama — database tidak berubah karena perubahan skema hanya lewat migrasi eksplisit.
- Migrasi SQL **tidak** di-rollback otomatis. Jika perlu membatalkan, siapkan skrip `down` manual dan uji lebih dulu di project uji. Data tahun lama tidak boleh dihapus saat rollback.

## 8. Monitoring & perawatan

- Tinjau `audit_logs` secara berkala untuk aktivitas tulis yang tidak lazim.
- Pastikan regulasi baru diverifikasi oleh administrator/sekretaris/kepala sekolah.
- Arsipkan tahun pelajaran yang sudah selesai; jangan menghapus tahun lama.
- Perbarui dependensi (`npm audit`) dan jalankan `npm run lint` + `npm run build` sebelum setiap rilis.
- Build saat ini sudah memakai *route-level code splitting*: bundle awal ~380 kB (120 kB gzip) tanpa peringatan Vite; `docx`/`xlsx` (±94 kB gzip) hanya dimuat saat halaman Dokumen dibuka.

## 9. Ringkasan bahasa Inggris

- Deploy the `dist/` output to any static host with an **SPA rewrite to `/index.html`**; build command `npm run build`, Node 20+.
- Set only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Never put `sb_secret_...` in the frontend or in `VITE_*` variables.
- Run migrations `0001`–`0005` in order in the production Supabase project; keep all three Storage buckets private.
- Set the Supabase Site URL and redirect URLs to the final HTTPS domain.
- Verify RLS: anonymous requests return no rows and RPC summary/manifest calls are rejected; authenticated users work.
- Schedule daily `pg_dump` with SHA-256 checksums, 30-day retention, and verify restores with `siproks_stage9_backup_manifest()`.
- Before go-live, walk through one complete activity, the five calendar views with conflict detection, exports, reports, bilingual toggle, mobile layout, and audit logging.
