# Log Perubahan SIPROKS

Catatan perubahan signifikan. Semua perubahan masih berada di direktori kerja `/root/workspace` dan belum dibuatkan commit Git.

## 2026-11-29

### Fondasi & vertical slice awal

- Menyusun 10 dokumen perencanaan di `docs/01-analisis-kebutuhan.md` sampai `docs/10-roadmap.md`.
- Membuat skema `supabase/migrations/0001_initial.sql`: 52 tabel, indeks, fungsi, RLS, trigger audit, penomoran dokumen, dan data awal contoh.
- Membangun aplikasi React + TypeScript + Tailwind: autentikasi, profil sekolah, tahun pelajaran, program kerja, kegiatan dengan 13 tab, kepanitiaan, template editor, generator dokumen, pratinjau editable, ekspor DOCX/XLSX, regulasi, dan pengaturan.
- Menambahkan mode pratinjau read-only tanpa login.
- Menambahkan halaman `public/migrate.html` untuk menyalin SQL migrasi, SQL administrator, reload schema, dan diagnostik.
- Memperbaiki seed migration (cast UUID, `code_id::text`, referensi `organizational_structures.staff_id`).
- Menambahkan formulir **Daftar akun** di `/login`, `signUp()` di `AuthContext`, dan catatan konfirmasi email di README.
- Menghubungkan aplikasi ke project Supabase SIPROKS `nuacpefzaswvpbmgusnn` (project aplikasi absensi `murcpzbqsoptjnbkuzky` tidak diubah).
- Memverifikasi 52 tabel terbuka di REST, data awal lengkap, RLS anon menolak data, dan kunci `sb_publishable_...` / `sb_secret_...` sesuai format baru.
- Menetapkan peran administrator untuk akun `lordboymobile@gmail.com` dan memverifikasi `user_roles`.
- `npm run lint` dan `npm run build` lolos.

### Tahap 6 — Keuangan & Dokumentasi

- Menambahkan `supabase/migrations/0002_stage6_finance_storage.sql`:
  - bucket Storage privat `activity-photos`, `activity-documents`, `transaction-proofs`;
  - kebijakan Storage hanya untuk peran `authenticated` (anon tidak memiliki akses);
  - trigger `siproks_budget_items_sync` dan `siproks_transactions_sync`;
  - sinkronisasi otomatis `budget_items.realized`, `budgets.planned_total`, dan `budgets.realized_total`.
- Menambahkan helper `src/lib/storage.ts` untuk unggah, path aman, signed URL, dan hapus berkas.
- Menambahkan `src/components/StorageFile.tsx` untuk tautan dan gambar dari Storage dengan signed URL sementara.
- Mengembangkan tab Anggaran pada detail kegiatan:
  - RAB dengan volume, satuan, harga satuan, planned/realized/selisih per pos;
  - transaksi pemasukan/pengeluaran dengan unggah bukti privat;
  - hapus transaksi beserta berkas buktinya;
  - ringkasan rencana, realisasi, dan selisih.
- Mengembangkan tab Dokumentasi: unggah foto dengan pratinjau dan lampiran dokumen dengan tautan privat.
- Mengembangkan tab Dokumen: lampiran tambahan kini dapat diunggah dan dibuka melalui signed URL.
- Menambahkan halaman `src/pages/Budgets.tsx` untuk ringkasan RAB lintas kegiatan dengan filter tahun pelajaran.
- Menambahkan halaman `src/pages/Archive.tsx` untuk arsip dokumen per tahun pelajaran dengan berkas privat.
- Menghubungkan rute `/anggaran` dan `/arsip` di `src/App.tsx`.
- Menambahkan dukungan tab melalui query string `?tab=budget` pada detail kegiatan.
- Memperbarui `src/lib/types.ts`, `src/lib/i18n.ts`, README, roadmap, dan halaman migrate.
- `npm run lint` dan `npm run build` lolos setelah perubahan tahap 6.
- Memperbaiki halaman migrate: penyalinan SQL tahap 6 sebelumnya mengubah `$$` menjadi `$` sehingga SQL Editor menampilkan error `42601`. Tombol **Salin SQL tahap 6** sekarang menyalin dollar-quoting dengan benar.

### Verifikasi tahap 6

- Migrasi `0002_stage6_finance_storage.sql` sudah dijalankan di project SIPROKS.
- Uji trigger dengan data sementara: pos RAB `100000` menghasilkan `planned_total = 100000`; transaksi pengeluaran `40000` menghasilkan `realized_total = 40000` dan `budget_items.realized = 40000`; transaksi pemasukan `5000` tidak menambah realisasi. Data uji dihapus.
- Uji Storage dengan akun terautentikasi sementara: unggah `200`, signed URL `200`, isi berkas dapat diunduh, dan signed URL dengan kunci anon ditolak. Berkas dan akun uji dihapus.
- Bucket privat terverifikasi: `activity-photos`, `activity-documents`, `transaction-proofs`.
- `npm run build` masih menampilkan peringatan ukuran chunk `index` sedikit di atas 500 kB; tidak menggagalkan build dan dapat diatasi dengan lazy loading rute.

### Tahap 7 — Regulasi (dibangun, menunggu migrasi 0003)

- Menambahkan `supabase/migrations/0003_stage7_regulations.sql`:
  - hak tulis regulasi dan riwayatnya untuk administrator, sekretaris, dan kepala sekolah;
  - trigger `siproks_regulations_status_history` mencatat `old_status → new_status`, catatan, sumber, dan `updated_by` otomatis;
  - trigger `siproks_regulations_before_update` menjaga konsistensi `verified_at` dan label "Referensi belum diverifikasi — perlu pemeriksaan administrator.";
  - aman dijalankan ulang.
- Menambahkan tombol **Salin SQL tahap 7** di `public/migrate.html` (dollar-quoting `$$` utuh).
- Menyesuaikan `src/pages/Regulations.tsx`: penghapusan insert riwayat manual agar tidak duplikat dengan trigger; `verified_by` ikut dikosongkan saat status kembali ke `belum_diverifikasi`.
- `npm run lint` dan `npm run build` lolos.

### Verifikasi tahap 7

- Migrasi `0003_stage7_regulations.sql` sudah dijalankan di project SIPROKS.
- Uji trigger dengan data sementara: regulasi baru tidak membuat riwayat; perubahan `belum_diverifikasi → berlaku` menghasilkan tepat satu baris `regulation_updates` dengan `old_status`, `new_status`, dan `source_url` benar; perubahan kembali ke `belum_diverifikasi` mengosongkan `verified_at`, mempertahankan label "Referensi belum diverifikasi — perlu pemeriksaan administrator.", dan menambah baris riwayat kedua. Data uji dihapus.
- Uji RLS dengan akun sekretaris sementara: insert regulasi `201`, update status `200`, dan `updated_by` pada riwayat sama dengan id akun tersebut. Akun, peran, regulasi, dan riwayat uji dihapus.
- Satu-satunya akun auth yang tersisa adalah `lordboymobile@gmail.com`; tidak ada data uji yang tertinggal.

### Tahap 8 — Monitoring, Evaluasi & Laporan (dibangun, menunggu migrasi 0004)

- Menambahkan `supabase/migrations/0004_stage8_monitoring_reports.sql`:
  - hak tulis evaluasi, laporan kegiatan, dan prestasi untuk guru, sekretaris, wakil kepala, dan kepala sekolah;
  - fungsi `siproks_stage8_summary(p_academic_year uuid)` berisi jumlah program/kegiatan, realisasi anggaran, rata-rata capaian, jumlah evaluasi, dan laporan.
- Menambahkan tombol **Salin SQL tahap 8** di `public/migrate.html` (salinan identik dengan file, `$$` utuh).
- Mengganti rute placeholder dengan halaman nyata:
  - `src/pages/Monitoring.tsx`: progres kegiatan, ringkasan anggaran, dan rata-rata capaian per tahun;
  - `src/pages/Evaluation.tsx`: evaluasi multi-aspek (indikator, target, realisasi, capaian, kendala, solusi, masukan peserta/panitia/anggaran, rekomendasi);
  - `src/pages/Reports.tsx`: 12 jenis laporan, termasuk laporan tahunan dan perbandingan antar-tahun dalam area `.document-paper` yang dapat dicetak.
- Memperluas tipe `Evaluation` dengan tiga field masukan dan menambah kunci i18n tahap 8.
- `npm run lint` dan `npm run build` lolos.

### Verifikasi tahap 8 & perbaikan akses

- Migrasi `0004_stage8_monitoring_reports.sql` sudah dijalankan di project SIPROKS; fungsi `siproks_stage8_summary` terbuka di REST.
- Uji RPC untuk 2025/2026 dan 2026/2027 mengembalikan struktur ringkasan lengkap.
- Uji RLS dengan akun guru sementara: insert evaluasi, laporan kegiatan, dan prestasi berhasil (`201`); ringkasan tahun berubah dari `evaluations = 0, reports = 0` menjadi `1` dan `1`, dengan `avg_achievement = 80`. Data uji dihapus; hanya akun `lordboymobile@gmail.com` yang tersisa.
- Ditemukan fungsi ringkasan dapat dipanggil tanpa login karena izin eksekusi `PUBLIC` bawaan PostgreSQL tidak dicabut (`anon` mendapat `200` dan melihat total anggaran). Migration `0004` diperbarui dengan `revoke all on function public.siproks_stage8_summary(uuid) from public, anon;` sebelum grant ke `authenticated`. Salinan di `public/migrate.html` sudah diperbarui.
- SQL tahap 8 sudah dijalankan ulang. Panggilan RPC dengan kunci anon kini ditolak (`401`, `permission denied for function siproks_stage8_summary`), sementara pengguna terautentikasi tanpa peran khusus tetap mendapat `200`. Tahap 8 dinyatakan selesai.

### Tahap 9 — Penyempurnaan (dibangun, menunggu migrasi 0005)

- Uji lintas peran dengan akun sementara: administrator (baca+tulis semua), kepala sekolah (program/kegiatan/regulasi/evaluasi, bukan anggaran), sekretaris (regulasi/evaluasi, bukan program/anggaran), guru (program/kegiatan/evaluasi, bukan regulasi/anggaran), bendahara (khusus anggaran), dan akun tanpa peran (hanya baca). Semua akun dan data uji dihapus.
- Menambahkan `supabase/migrations/0005_stage9_audit_backup.sql`: trigger audit pada 40 tabel yang belum tercakup (total 51 dari 52 tabel; `audit_logs` dikecualikan agar tidak rekursif) dan fungsi `siproks_stage9_backup_manifest()` untuk verifikasi backup, dengan pencabutan izin `PUBLIC`/`anon` sejak awal.
- Menambahkan tombol **Salin SQL tahap 9** di `public/migrate.html`.
- Menulis `docs/12-panduan-pengguna.md`: alur administrator & guru, matriks hak akses, aturan regulasi/privasi/audit, pencetakan, prosedur backup, dan ringkasan bahasa Inggris.
- Memperbarui README dan roadmap.

### Verifikasi tahap 9

- Migrasi `0005_stage9_audit_backup.sql` sudah dijalankan di project SIPROKS.
- Uji audit pada tabel yang sebelumnya belum tercakup: insert `evaluations` menghasilkan log `CREATE`, update menghasilkan log `UPDATE`; insert `activity_reports` menghasilkan log `CREATE`. Log uji dihapus.
- Uji manifest backup: kunci anon ditolak (`401`), pengguna terautentikasi tanpa peran khusus mendapat `200` dengan 16 kunci ringkasan.
- Seluruh program, kegiatan, evaluasi, laporan, dan akun uji dihapus; hanya akun `lordboymobile@gmail.com` yang tersisa.
- `npm run lint` dan `npm run build` lolos. Semua tahap 1–9 dinyatakan selesai dan teruji.

### Modul Kalender (melengkapi tahap 3)

- Mengganti rute placeholder `/kalender` dengan `src/pages/Calendar.tsx`.
- Lima tampilan: **Bulan** (grid 6 minggu), **Minggu** (7 kolom), **Hari** (linimasa detail), **Agenda** (daftar kronologis bulanan), dan **Tahun** (ringkasan 12 bulan). Navigasi sebelumnya/berikutnya/hari ini mengikuti tampilan aktif.
- Sumber data: `activities` (`day_date`/`scheduled_at` + rentang `time` seperti `08.00 - 12.00`) dan `activity_schedules` (sesi dengan `starts_at`/`ends_at`), difilter menurut tahun pelajaran dan semester aktif.
- Deteksi bentrok otomatis: dua kegiatan di tempat yang sama dengan waktu tumpang tindih, atau dua sesi dalam kegiatan yang sama yang bertabrakan. Ringkasan kegiatan vs sesinya sendiri tidak dihitung sebagai bentrok. Panel bentrok menautkan langsung ke tab jadwal kegiatan.
- Menambahkan 18 kunci i18n `cal.*` (Bahasa Indonesia/Inggris) di `src/lib/i18n.ts`.
- Uji REST: query aktivitas dan query bersarang `activity_schedules` + `activities!inner` dengan filter tahun/semester keduanya mengembalikan `200`. Uji dengan dua kegiatan sementara berjalan sama di tempat sama; semua data uji dan 8 baris `audit_logs` terkait dihapus.
- `npm run lint` dan `npm run build` lolos. Tidak ada migrasi SQL baru yang diperlukan (tabel sudah ada di `0001_initial.sql`).

### Optimasi build & persiapan deployment

- `src/App.tsx`: seluruh halaman diubah ke `React.lazy` dengan `Suspense`. Bundle `index` turun dari ~550 kB menjadi ~380 kB (120 kB gzip) dan peringatan Vite >500 kB hilang. `docx`/`xlsx` (±94 kB gzip) kini hanya dimuat saat halaman Dokumen dibuka.
- `src/components/layout/AppShell.tsx`: `Suspense` tambahan di sekitar `<Outlet />` agar perpindahan halaman hanya menampilkan spinner di area konten, tidak mengganti seluruh shell.
- Menulis `docs/13-deployment.md`: urutan migrasi produksi, konfigurasi Supabase (redirect URL, email, bucket privat, izin RPC/RLS), dua variabel lingkungan frontend yang diizinkan, pengaturan hosting + SPA fallback, checklist pra-rilis, prosedur `pg_dump`/SHA-256/restore dengan manifest, rollback, monitoring, dan ringkasan Inggris. Tidak ada kredensial yang disimpan.
- Verifikasi terkini: ketiga bucket Storage `public = false` (batas 10 MB); pembacaan anon pada `activities`/`users` mengembalikan 0 baris.
- `npm run lint` dan `npm run build` lolos tanpa peringatan ukuran chunk.

### Konfigurasi Cloudflare Pages + subdomain

- Menambahkan `public/_redirects` untuk SPA fallback (`/* /index.html 200`), termasuk baris komentar untuk memblokir `/migrate.html` setelah migrasi produksi selesai.
- Menambahkan `wrangler.toml` (project `siproks`, output `dist`) dan `.github/workflows/deploy-cloudflare.yml` (deploy otomatis via Wrangler; hanya memakai secret `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`).
- Menulis `docs/14-cloudflare-pages.md`: metode Direct Upload (zip `dist/`), Dashboard Git, dan GitHub Actions; env vars Pages, subdomain gratis `siproks.pages.dev` + custom domain/CNAME proxied, redirect URL Supabase, checklist pasca-deploy, dan rollback. Tidak ada token atau kunci yang disimpan di repository.
- Inisialisasi repository git lokal dengan satu commit awal (`3937091`, 67 berkas). `.env.local`, `dist/`, dan `tsconfig.tsbuildinfo` tidak ikut ter-commit; tidak ada kunci `sb_secret_` nyata yang masuk ke git.
- Menyiapkan zip Direct Upload untuk Cloudflare Pages: `/root/workspace/siproks-cloudflare.zip` (426 KB, isi `dist/` di root: `index.html`, `_redirects`, `migrate.html`, `assets/`) beserta `siproks-cloudflare.zip.sha256` dan salinan di `/tmp/opencode/`. SHA-256: `5e780046caddcee38000654775825c15d9e30a197077773278ffba913d620db0` (diverifikasi `sha256sum -c` dan unduhan HTTP `200` dari dev server).
- Ditemukan zip sempat membengkak menjadi 851 KB karena salinan `public/siproks-cloudflare.zip` ikut tersalin ke `dist/` saat build lalu meng-zip dirinya sendiri. Diperbaiki dengan menghapus `dist/siproks-cloudflare.zip` sebelum peng-zipan; daftar entry final terbukti tidak mengandung file zip.
- `docs/14-cloudflare-pages.md` diperbaiki: prasyarat domain tidak wajib untuk subdomain gratis, metode C tidak perlu env var/retry karena URL dan publishable key sudah tertanam, serta checksum dan nama file zip final dicantumkan. Panduan tetap memakai `https://siproks.pages.dev` sampai custom domain aktif.
