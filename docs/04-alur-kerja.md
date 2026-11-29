# Flowchart Alur Kerja — SIPROKS

## 1. Alur utama program → arsip

```mermaid
flowchart TD
  A[Tahun pelajaran aktif] --> B[Administrator/Guru buat program]
  B --> C{Status}
  C -->|Draft| D[Perbaiki latar belakang, tujuan, target, anggaran]
  D --> E[Diajukan]
  E --> F{Kepala Sekolah setujui?}
  F -->|Revisi| D
  F -->|Tidak| G[Dibatalkan — dicatat di riwayat]
  F -->|Ya| H[Disetujui → Aktif]
  H --> I[Program diturunkan menjadi kegiatan]
  I --> J[Kegiatan: panitia, jadwal, peserta, RAB]
  J --> K[Terbitkan SK / surat tugas / proposal]
  K --> L[Pelaksanaan + presensi + dokumentasi]
  L --> M[Berita acara + notulen + evaluasi]
  M --> N[Laporan kegiatan + LPJ]
  N --> O{Selesai?}
  O -->|Tidak| L
  O -->|Ya| P[Arsipkan tahun pelajaran]
  P --> Q[Tahun baru: duplikasi program, perbarui personel & jadwal]
  Q --> A
```

## 2. Pergantian tahun pelajaran (tanpa kehilangan data)

```mermaid
flowchart LR
  A[Tutup tahun 2025/2026] --> B[Verifikasi kelengkapan dokumen & LPJ]
  B --> C[Buat tahun 2026/2027 + aktifkan]
  C --> D[Duplikasi program: semua / tanpa anggaran / tanpa personel / template saja / + kegiatan / + jadwal]
  D --> E[Perbarui struktur organisasi & penanggung jawab]
  E --> F[Data lama tetap: program, SK, nomor, laporan, foto, panitia, evaluasi]
  F --> G[Perbandingan antar-tahun tersedia]
```

## 3. Pembuatan dokumen resmi

```mermaid
flowchart TD
  A[Pilih template] --> B[Ambil data dari DB via field dinamis]
  B --> C[Rekomendasi regulasi relevan — belum otomatis dipakai]
  C --> D[Administrator pilih/copot regulasi]
  D --> E[Preview dokumen — teks dapat diedit]
  E --> F{Minta penomoran?}
  F -->|Ya| G[next_document_number: cek duplikat, simpan riwayat]
  F -->|Tidak| H[Simpan sebagai draft]
  G --> I[Edit sebelum cetak → simpan revisi]
  H --> I
  I --> J[Cetak / PDF · DOCX · XLSX untuk tabel]
  J --> K[Arsipkan + tanda tangan/pengesahan]
```

## 4. Alur persetujuan

```mermaid
sequenceDiagram
  participant G as Guru/Koordinator
  participant W as Wakil Kepala
  participant K as Kepala Sekolah
  participant S as Sistem
  G->>S: Ajukan program (status Diajukan)
  S->>W: Notifikasi persetujuan bidang
  W->>S: Setujui / revisi
  S->>K: Notifikasi persetujuan akhir
  K->>S: Setujui → status Aktif
  S->>S: Catat approval_history + audit_log
```

## 5. Alur kepanitiaan

```mermaid
flowchart LR
  A[Pilih template jabatan] --> B[Tambah anggota dari master guru/staf atau manual]
  B --> C[Atur tugas & periode penugasan]
  C --> D[Uraian tugas dapat diedit]
  D --> E[Buat SK panitia dari struktur]
  E --> F[Riwayat kepanitiaan tersimpan per orang]
```

## 6. Alur verifikasi regulasi

```mermaid
flowchart TD
  A[Tambah regulasi] --> B{Sumber resmi terverifikasi?}
  B -->|Belum| C[Status: belum diverifikasi — perlu pemeriksaan administrator]
  B -->|Ya| D[Status: berlaku / dicabut / diganti]
  C --> E[Administrator cek JDIH / situs resmi]
  E --> D
  D --> F[Regulasi tersedia sebagai referensi dokumen]
  F --> G[Riwayat pembaruan tersimpan]
```

## 7. Status program

`Draft → Diajukan → Revisi → Menunggu persetujuan → Disetujui → Aktif → Sedang dilaksanakan → Selesai → Diarsipkan`; cabang: `Ditunda`, `Dibatalkan`.

## 8. Status kegiatan

`Rencana → Disetujui → Dipersiapkan → Berlangsung → Selesai → Dilaporkan → Diarsipkan`; cabang: `Ditunda`, `Dibatalkan`.

## 9. Pengecekan bentrok jadwal

Sebelum menyimpan `activity_schedules`, sistem membandingkan rentang waktu dengan jadwal lain pada tahun pelajaran yang sama dan lokasi/penanggung jawab yang sama. Jika bentrok, tampilkan peringatan; pengguna dapat memaksa menyimpan dengan alasan yang tercatat di `audit_logs`.
