# Roadmap Implementasi — SIPROKS

Setiap tahap **harus selesai dan diuji** sebelum tahap berikutnya. Kriteria keluar (exit criteria) bersifat konkret.

## Tahap 1 — Fondasi ✅ (target pengiriman pertama)

- Setup Vite + React + TS + Tailwind + komponen UI lokal.
- Migrasi database awal: 52 tabel, RLS, trigger audit, seed profil sekolah.
- Supabase Auth + trigger `handle_new_user`, tabel peran & izin.
- Halaman profil sekolah (visi/misi/tujuan/struktur organisasi editable).
- Master data guru & staf, pengguna & peran.
- Tahun pelajaran (buat/aktifkan/tutup/arsip).
- Kategori program bertingkat.
- Dashboard awal dengan data nyata.
- **Exit:** login berhasil, peran terbaca, profil dapat diubah, tahun baru dibuat tanpa menghapus tahun lama, dashboard menampilkan angka dari DB.

## Tahap 2 — Program Kerja

- CRUD program 30+ field, status lengkap, riwayat perubahan.
- Klasifikasi bidang/subbidang/kategori.
- Persetujuan (ajukan → setujui/revisi) + approval history.
- Duplikasi 6 opsi.
- **Exit:** program diajukan, disetujui kepsek, diduplikasi ke tahun berikutnya dengan pilot personel tetap tersimpan.

## Tahap 3 — Kegiatan & Kalender

- CRUD kegiatan + 13 tab detail.
- Jadwal multi-sesi, peserta, penanggung jawab.
- Kalender 5 tampilan (bulan, minggu, hari, agenda, tahun) + deteksi bentrok ✅ — `src/pages/Calendar.tsx`.
- **Exit:** kegiatan terbentuk dari program, jadwal bentrok terdeteksi, tab detail terisi dari DB.

## Tahap 4 — Kepanitiaan

- Template jabatan fleksibel, uraian tugas editable.
- Anggota dari master data + manual, periode penugasan.
- SK panitia & surat tugas dari struktur.
- **Exit:** panitia terbentuk, SK tercetak dengan susunan panitia sesuai data.

## Tahap 5 — Template Dokumen ⬅ (vertical slice saat ini)

- Template editor: bagian, field dinamis, kop, logo, kertas, margin, font, tanda tangan, footer.
- Template bawaan SK, proposal, daftar hadir, berita acara, notulen, undangan, RAB, laporan, LPJ, evaluasi + dokumen tambahan.
- Generator: preview editable, revisi, simpan sebagai template baru.
- Cetak/PDF (browser), DOCX, XLSX.
- Penomoran otomatis/manual anti-duplikat.
- **Exit:** SK dan daftar hadir dihasilkan dari data DB, nomor unik, DOCX berisi teks dapat diedit.

## Tahap 6 — Keuangan & Dokumentasi ✅ (selesai & teruji)

- RAB, realisasi, selisih, bukti transaksi (Storage).
- Dokumentasi foto, lampiran, arsip dokumen.
- Ringkasan anggaran lintas kegiatan pada menu Anggaran.
- **Exit:** RAB subtotal/total benar, realisasi & selisih tampil, bukti tersimpan privat.

## Tahap 7 — Regulasi ✅ (selesai & teruji)

- CRUD regulasi, verifikasi, status, riwayat, pengganti/cabut.
- Rekomendasi regulasi relevan saat menyusun dokumen (tidak otomatis dipakai).
- Riwayat perubahan status otomatis lewat trigger; hak tulis diperluas ke sekretaris/kepala sekolah.
- **Exit:** regulasi belum diverifikasi berlabel jelas; dokumen menyimpan sumber referensi.

## Tahap 8 — Monitoring, Evaluasi & Laporan ✅ (selesai & teruji)

- Indikator target/realisasi/capaian, evaluasi multi-aspek (peserta, panitia, anggaran).
- 12 jenis laporan; laporan tahunan dan perbandingan antar-tahun memakai data riil dan dapat dicetak.
- Fungsi ringkasan tahun `siproks_stage8_summary` dipakai Monitoring dan perbandingan.
- **Exit:** laporan tahunan dan perbandingan 2025/2026 vs 2026/2027 dapat dicetak.

## Tahap 9 — Penyempurnaan ✅ (selesai & teruji)

- Uji coba lintas peran sudah dilakukan untuk administrator, kepala sekolah, sekretaris, guru, bendahara, dan akun tanpa peran.
- Penguatan audit: trigger audit ditambahkan ke seluruh tabel data yang belum tercakup (11 → 51 tabel; `audit_logs` dikecualikan).
- Verifikasi backup lewat fungsi `siproks_stage9_backup_manifest()` dan prosedur `pg_dump`.
- Dokumentasi pengguna: `docs/12-panduan-pengguna.md` (Administrator & Guru, ringkasan Inggris).
- Checklist deployment produksi: `docs/13-deployment.md` (hosting, RLS/Storage, backup/restore, rollback).
- Optimasi build: *route-level code splitting*, bundle awal ~380 kB tanpa peringatan Vite.
- **Exit:** akun diuji lintas peran, semua aksi tulis tercatat, backup terverifikasi.

## Status pengiriman pertama

Dokumen perencanaan (10 berkas) selesai. Kode aplikasi dibangun sebagai **vertical slice**: Fondasi + Program → Kegiatan → Kepanitiaan → Dokumen resmi dengan cetak/DOCX/XLSX. Tahap 6 (RAB, realisasi, bukti transaksi, foto/lampiran, arsip) sudah dibangun, migrasi `0002_stage6_finance_storage.sql` sudah dijalankan, dan uji trigger/Storage berhasil. Tahap 7 (regulasi: riwayat status otomatis + hak tulis sekretaris/kepsek) sudah dibangun, migrasi `0003_stage7_regulations.sql` sudah dijalankan, dan uji trigger/RLS berhasil. Tahap 8 (monitoring, evaluasi multi-aspek, 12 laporan, perbandingan antar-tahun) sudah dibangun, migrasi `0004_stage8_monitoring_reports.sql` sudah dijalankan, dan uji RPC/RLS berhasil termasuk penolakan akses anon. Tahap 9 (audit menyeluruh, manifest backup, panduan pengguna, uji lintas peran) sudah dibangun, migrasi `0005_stage9_audit_backup.sql` sudah dijalankan, dan uji audit/manifest berhasil. Modul Kalender (5 tampilan + deteksi bentrok) sudah dibangun dan teruji. Checklist deployment produksi sudah disiapkan di `docs/13-deployment.md`, dengan panduan khusus Cloudflare Pages + subdomain custom di `docs/14-cloudflare-pages.md`; pelaksanaannya menunggu keputusan dan kredensial dari pemilik sekolah.
