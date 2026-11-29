# Analisis Kebutuhan Sistem — SIPROKS

Versi: 1.0 · 2026-11-29 · Instansi: SMP EMPAT LIMA 3 KEDUNGPRING

## 1. Konteks dan masalah

Administrasi program dan kegiatan sekolah saat ini tersebar di buku, spreadsheet, dan file pribadi. Dampaknya:

- Program tahun sebelumnya sulit diakses dan sering ditimpa saat tahun pelajaran berganti.
- Dokumen resmi (SK, proposal, daftar hadir, LPJ) dibuat ulang setiap kegiatan, format tidak seragam, dan penomoran tidak terkontrol.
- Tidak ada tautan yang jelas antara program → kegiatan → panitia → anggaran → dokumen → evaluasi → laporan.
- Monitoring dan evaluasi baru dilakukan menjelang akhir tahun, sehingga perbaikan terlambat.
- Regulasi yang dijadikan dasar hukum sering tidak diverifikasi, berisiko mencantumkan dasar hukum yang sudah dicabut.

## 2. Pemangku kepentingan

| Peran | Kebutuhan utama |
|---|---|
| Kepala Sekolah | Persetujuan, monitoring seluruh program, laporan, pengesahan dokumen |
| Wakil Kepala Sekolah | Koordinasi per bidang, evaluasi |
| Guru / Koordinator | Mengajukan program, mengelola kegiatan yang ditugaskan |
| Ketua Panitia | Menyusun panitia, pembagian tugas, progres, dokumen kegiatan |
| Sekretaris | Surat, notulen, berita acara, presensi, laporan |
| Bendahara | RAB, realisasi, bukti transaksi, laporan keuangan |
| Pembina Ekstrakurikuler | Anggota, presensi, materi, prestasi, evaluasi |
| Administrator | Pengaturan profil, master data, template, regulasi, tahun pelajaran, RBAC |
| Siswa / orang tua (akses terbatas) | Informasi jadwal, tugas, dokumentasi yang diizinkan |

## 3. Tujuan sistem

1. Satu sumber kebenaran untuk seluruh program dan kegiatan sekolah.
2. Perencanaan berkelanjutan antar-tahun pelajaran tanpa kehilangan arsip.
3. Dokumen resmi yang profesional, dapat diedit, dapat dicetak, dan dapat diekspor.
4. Penomoran surat/SK yang terkontrol dan tidak duplikat.
5. Monitoring dan evaluasi berbasis data real-time.
6. Dasar hukum yang terverifikasi dan memiliki riwayat.
7. Akses sesuai peran (RBAC) dengan audit log.

## 4. Ruang lingkup fungsional

### Harus ada (fce — first delivery vertical slice)

- Autentikasi dan Rolle-Based Access Control dengan Supabase Auth.
- Profil sekolah, visi, misi, dan struktur organisasi bersifat editable.
- Master data guru, tenaga kependidikan, dan pengguna.
- Tahun pelajaran: buat, aktifkan, tutup, arsipkan, duplikasi program.
- Kategori dan subkategori program yang dapat ditambah administrator.
- Program kerja: CRUD, status, persetujuan, duplikasi dengan opsi.
- Kegiatan: CRUD, kaitan ke program, jadwal, peserta, status, tab detail.
- Kepanitiaan: struktur, anggota dari master data, uraian tugas, SK panitia.
- Template dokumen: editor berbasis bagian + field dinamis, preview, cetak, unduh DOCX/XLSX.
- Pusat regulasi: status verifikasi, riwayat, referensi dalam dokumen.
- Dashboard real-time dan pencarian global.
- Audit log untuk perubahan penting.

### Menyusul (roadmap fase 6–9)

RAB transaksi dan bukti, presensi lengkap, kalender lima tampilan, laporan lintas tahun, arsip, notifikasi, penguatan keamanan dan backup.

## 5. Kebutuhan nonfungsional

| Aspek | Target |
|---|---|
| Responsif | Mobile-first; dapat dipakai di smartphone dan laptop |
| Kinerja | Halaman utama < 2 s pada koneksi sekolah; daftar 1.000 baris tetap responsif |
| Keamanan | RLS di semua tabel data; secret key tidak pernah dikirim ke browser |
| Ketersediaan | Data tahun sebelumnya tidak pernah ditimpa saat pergantian tahun |
| Portabilitas | Ekspor DOCX (teks dapat diedit), XLSX, dan cetak/PDF via browser |
| Bahasa | Antarmuka Indonesia + English, dapat diubah pengguna |
| Audit | Seluruh aksi tulis penting tercatat dengan aktor, waktu, dan entitas |
| Pemeliharaan | Migrasi SQL versi, tanpa mengubah kode untuk perubahan kategori |

## 6. Aturan data penting

1. **Data awal bukan data final.** Profil sekolah, struktur organisasi, dan misi di-seed sebagai contoh, seluruhnya dapat diedit administrator.
2. **Riwayat jabatan.** Perubahan personel pada suatu jabatan menutup periode lama (`valid_to`) dan membuka baris baru; data lama tidak diubah.
3. **Nomor dokumen.** Nomor yang sudah terbit tetap ada di `document_numbering` walaupun dokumen dibatalkan. Duplikasi dicegah oleh constraint unik.
4. **Regulasi.** Jika belum diverifikasi, dokumen menampilkan label: “Referensi belum diverifikasi — perlu pemeriksaan administrator.” Sistem tidak boleh mengarangnomor/judul.
5. **Arsip.** Tahun pelajaran baru tidak menghapus program, SK, nomor, laporan, dokumentasi, panitia, atau evaluasi tahun lama.

## 7. Kriteria keberhasilan

- Administrator dapat mengganti profil sekolah tanpa commit kode.
- Guru dapat mengajukan program, kepala sekolah menyetujui, panitia terbentuk, dan SK dicetak dalam satu alur.
- Semua dokumen yang dihasilkan berupa teks yang dapat diedit, bukan gambar.
- Saat tahun 2026/2027 diaktifkan, data 2025/2026 masih terbaca dan dapat dibandingkan.
- Setiap regulasi yang dipakai dalam dokumen memiliki status verifikasi dan sumber.

## 8. Batasan

- Sistem tidak melakukan verifikasi hukum otomatis; verifikasi final tetap oleh administrator.
- Tidak ada pengarsipan otomatis dokumen fisik; sistem hanya mengelola metadata dan file.
- Tidak menggantikan SISDAK/Dapodik untuk data akademik resmi nasional; sistem berfokus pada program dan kegiatan.
