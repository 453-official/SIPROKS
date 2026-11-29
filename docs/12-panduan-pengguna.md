# Panduan Pengguna SIPROKS

Panduan singkat untuk **Administrator** dan **Guru/Staf** SMP EMPAT LIMA 3 KEDUNGPRING.
Versi bahasa Inggris ada di bagian akhir.

## 1. Masuk ke sistem

1. Buka `http://127.0.0.1:5173/login`.
2. Pilih **Masuk** untuk akun yang sudah ada, atau **Daftar akun** untuk membuat akun baru.
3. Akun baru belum memiliki peran. Administrator harus membuka **Pengaturan → Pengguna & Peran** untuk memberikan peran (`administrator`, `kepala_sekolah`, `sekretaris`, `guru`, `bendahara`, dll.).
4. Tombol **Mode pratinjau** membuka contoh tampilan tanpa login. Mode ini **read-only** dan tidak menyimpan perubahan.

### Hak akses ringkas

| Peran | Program & kegiatan | Regulasi | Evaluasi & laporan | Anggaran |
|---|---|---|---|---|
| Administrator | Ya | Ya | Ya | Ya |
| Kepala sekolah | Ya | Ya | Ya | Tidak |
| Sekretaris | Tidak | Ya | Ya | Tidak |
| Guru | Ya | Tidak | Ya | Tidak |
| Bendahara | Tidak | Tidak | Tidak | Ya |

Semua pengguna terautentikasi dapat **membaca** data. Data tahun lama tidak diubah oleh tahun baru.

## 2. Alur kerja utama

```
Tahun pelajaran → Program kerja → Kegiatan → Panitia → Dokumen → Evaluasi → Laporan → Arsip
```

### Administrator

1. **Profil Sekolah** — isi identitas, visi, misi, tujuan, dan struktur organisasi. Semua dapat diubah; data awal hanya contoh.
2. **Tahun Pelajaran** — buat tahun baru, aktifkan, tutup, atau arsipkan. Gunakan **Duplikasi program** untuk membawa program ke tahun berikutnya tanpa menghapus tahun lama.
3. **Template** — ubah bagian, field dinamis, kop, margin, dan tanda tangan. Simpan revisi sebagai versi baru.
4. **Pengaturan → Penomoran** — atur format nomor surat/SK. Nomor otomatis anti-duplikat dan dapat direset tiap tahun.
5. **Regulasi** — tambahkan dasar hukum beserta sumber resminya. Regulasi baru otomatis berlabel **"Referensi belum diverifikasi — perlu pemeriksaan administrator."** Status perlu diverifikasi secara manual oleh administrator/sekretaris/kepala sekolah. Riwayat perubahan status tercatat otomatis.
6. **Pengaturan → Pengguna & Peran** — berikan peran kepada akun baru.

### Guru / Staf

1. **Program Kerja** — buat program, lengkapi latar belakang, tujuan, target, dan perkiraan anggaran. Ajukan untuk persetujuan kepala sekolah.
2. **Kegiatan** — buat kegiatan dari program. Lengkapi 13 tab: ringkasan, perencanaan, panitia, jadwal, peserta, presensi, anggaran, dokumen, foto, berita acara, evaluasi, laporan, riwayat.
3. **Kalender** — lihat jadwal dalam lima tampilan: **Bulan**, **Minggu**, **Hari**, **Agenda**, dan **Tahun**. Gunakan filter tahun pelajaran dan semester. Jika dua agenda berada di tempat yang sama pada waktu yang tumpang tindih (atau dua sesi dalam kegiatan yang sama bertabrakan), sistem menampilkan panel **Bentrok jadwal**; klik untuk membuka tab jadwal kegiatan dan memperbaikinya.
4. **Kepanitiaan** — buat panitia; struktur jabatan default otomatis diisi. Buat SK panitia dari menu **Dokumen**.
5. **Dokumen** — pilih template, isi data akan terisi otomatis, teks masih bisa diedit di pratinjau sebelum dicetak. Ekspor tersedia: cetak/PDF, DOCX, XLSX.
6. **Anggaran** — pada tab **Anggaran** kegiatan, isi RAB (uraian, volume, satuan, harga satuan). Tambahkan transaksi pemasukan/pengeluaran dan unggah bukti. Realisasi dan selisih dihitung otomatis.
7. **Evaluasi** — isi indikator, target, realisasi, capaian, kendala, solusi, masukan peserta/panitia/anggaran, dan rekomendasi.
8. **Laporan** — pilih salah satu dari 12 jenis laporan. Laporan tahunan dan perbandingan antar-tahun memakai data riil dan dapat dicetak.
9. **Arsip** — unggah dokumen akhir per tahun pelajaran.

## 3. Aturan penting

- **Jangan pakai regulasi belum diverifikasi sebagai dasar hukum dokumen final.** Sistem mengingatkan hal ini di generator dokumen.
- **Bukti transaksi, foto, dan lampiran bersifat privat.** Hanya pengguna login yang bisa membuka tautan sementara; tautan kedaluwarsa.
- **Setiap aksi tulis tercatat** di audit log (pembuatan, perubahan, penghapusan).
- **Tidak ada dokumen berupa gambar saja.** Semua teks yang dihasilkan dapat diedit dan diekspor sebagai teks.
- Bila regulasi belum diverifikasi, label harus tepat: `Referensi belum diverifikasi — perlu pemeriksaan administrator.`

## 4. Pencetakan & tampilan

- Gunakan tombol **Cetak / Simpan PDF** pada halaman Laporan. Area laporan disiapkan dengan format A4.
- Di ponsel, menu navigasi dapat digulir; tabel lebar dapat digeser horizontal.
- Untuk ekspor teks yang dapat diedit, gunakan **DOCX**; untuk tabel anggaran gunakan **XLSX**.

## 5. Backup & verifikasi

Backup disarankan sebelum perubahan besar atau sebelum mengganti tahun pelajaran.

```bash
# Jalankan di komputer administrator; ganti dengan connection string Supabase Anda.
pg_dump "$DATABASE_URL" -Fc -f siproks-backup.dump
sha256sum siproks-backup.dump > siproks-backup.sha256
```

Verifikasi isi backup dengan manifest yang disediakan aplikasi:

1. Buka Supabase SQL Editor untuk project SIPROKS.
2. Jalankan: `select public.siproks_stage9_backup_manifest();`
3. Simpan hasilnya bersama file backup.
4. Setelah restore di lingkungan uji, jalankan perintah yang sama. Jumlah baris pada tabel inti harus sama.

> Jangan pernah menyimpan `sb_secret_...` atau password database di file yang ikut ter-commit atau dibagikan.

---

## English quick reference

- **Sign in** at `/login`; new accounts need a role assigned under **Settings → Users & Roles**.
- **Preview mode** is a read-only demo without login.
- Main flow: **Academic year → Work program → Activity → Calendar → Committee → Documents → Evaluation → Reports → Archive**.
- **Calendar** has five views (month, week, day, agenda, year) and flags venue/time collisions as **Schedule conflicts**; click a conflict to open the activity's schedule tab.
- **Administrator** manages school profile, years, categories, templates, numbering, regulations, and users.
- **Teachers** can write programs, activities, committees, evaluations, and reports. **Treasurer** is the only non-admin role allowed to write budgets and transactions.
- Unverified regulations carry the label **"Referensi belum diverifikasi — perlu pemeriksaan administrator."** and must not be used as legal basis in final documents.
- Transaction proofs, photos, and attachments are private and opened through short-lived signed links.
- Reports include an annual report and a year-on-year comparison; both are print-ready.
- Every write is recorded in the audit log. Backups are verified with `public.siproks_stage9_backup_manifest()`.
