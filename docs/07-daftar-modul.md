# Daftar Modul — SIPROKS

| # | Modul | Fungsi inti | Fase | Prioritas |
|---|---|---|---|---|
| 1 | Dashboard | Statistik real-time, filter tahun/semester/bidang/status, aktivitas terdekat | 1 | Tinggi |
| 2 | Profil Sekolah | Identitas, visi, misi, tujuan, struktur organisasi + riwayat periode | 1 | Tinggi |
| 3 | Tahun Pelajaran | Buat/aktifkan/tutup/arsipkan, duplikasi program, perbandingan | 1 | Tinggi |
| 4 | Kategori Program | Kategori bertingkat + subkategori, CRUD administrator | 1 | Tinggi |
| 5 | Master Data | Guru, staf, pengguna, peran, jabatan | 1 | Tinggi |
| 6 | Program Kerja | CRUD, 11 status, lampiran, riwayat perubahan, duplikasi (6 opsi), persetujuan | 2 | Tinggi |
| 7 | Kegiatan | CRUD, 13 tab detail, penanggung jawab, sasaran, jadwal, status | 3 | Tinggi |
| 8 | Kalender | Tahunan/semester/bulanan/mingguan/harian, deteksi bentrok, warna status | 3 | Sedang |
| 9 | Kepanitiaan | Template jabatan, anggota dari master data, tugas, periode, SK | 4 | Tinggi |
| 10 | Akademik | Intrakurikuler, pengembangan akademik, asesmen, pengembangan guru | 4 | Sedang |
| 11 | Kokurikuler | Program sesuai kurikulum berlaku, istilah dapat diubah | 4 | Sedang |
| 12 | Ekstrakurikuler | Jenis, pembina, anggota, presensi, materi, prestasi, laporan | 4 | Sedang |
| 13 | Kesiswaan | MPLS, OSIS, LDKS, disiplin, PHBI/PHBN, sosial, wisuda | 4 | Sedang |
| 14 | Template Dokumen | Editor bagian, field dinamis, layout, versi, kop, tanda tangan | 5 | Tinggi |
| 15 | Generator Dokumen | Preview editable, cetak/PDF, DOCX, XLSX, revisi, simpan sebagai template | 5 | Tinggi |
| 16 | Penomoran | Format pattern, reset tahunan, manual/otomatis, anti-duplikat | 5 | Tinggi |
| 17 | Anggaran | RAB, realisasi, selisih, bukti transaksi, laporan keuangan | 6 | Tinggi |
| 18 | Dokumentasi | Foto, lampiran, formulir dokumentasi per kegiatan | 6 | Sedang |
| 19 | Regulasi | Database, status verifikasi, sumber, riwayat, referensi dokumen | 7 | Tinggi |
| 20 | Monitoring | Indikator target/realisasi, progres, pemberitahuan | 8 | Tinggi |
| 21 | Evaluasi | Penilaian kegiatan, peserta, panitia, anggaran, rekomendasi | 8 | Tinggi |
| 22 | Laporan | 12 jenis laporan termasuk perbandingan antar-tahun | 8 | Tinggi |
| 23 | Arsip | Arsip per tahun pelajaran, pencarian arsip, restore metadata | 8 | Sedang |
| 24 | Pengaturan & RBAC | Pengguna, peran, izin, bahasa, backup, audit log | 1 | Tinggi |

## Template dokumen yang harus tersedia

- **Program kerja (15 jenis)**: tahunan, semester, bidang, kurikulum, kesiswaan, sarana prasarana, tata usaha, ekstrakurikuler, pembina, wali kelas, perpustakaan, laboratorium, OSIS, keagamaan, mutu sekolah.
- **Proposal kegiatan** (16 bagian sesuai Bab VII.B).
- **SK (10+ jenis)** dengan format Menimbang/Mengingat/Memperhatikan/MEMUTUSKAN/KESATU–KELIMA dan lampiran tabel panitia.
- **Surat tugas (8 jenis)**, **daftar hadir (10 format + 5 opsi tanda tangan)**, **berita acara (8 jenis)**, **notulen**, **undangan (6 jenis)**, **RAB**, **laporan kegiatan**, **LPJ**, **evaluasi**, dan 18 dokumen tambahan.

Semua template disimpan sebagai data (bukan file statis), dapat digandakan, diubah susunan bagiannya, dan disimpan sebagai versi baru.

## Ketergantungan antar modul

```
Tahun Pelajaran → Program Kerja → Kegiatan → Kepanitiaan → Dokumen → Evaluasi → Laporan → Arsip
        ↑                ↑             ↑            ↑           ↑
   Profil Sekolah   Kategori      Kalender     Master Data   Template + Penomoran + Regulasi
```
