# Rancangan UI/UX — SIPROKS

## 1. Tema visual

| Token | Nilai | Penggunaan |
|---|---|---|
| Primary | `#123B6B` (biru tua) | Sidebar, tombol utama, header tabel |
| Primary hover | `#0D2C50` | State interaktif |
| Accent | `#F59E0B` (oranye lembut) | Badge status aktif, highlight tanggal |
| Background | `#F5F7FA` | Kanvas aplikasi |
| Surface | `#FFFFFF` | Kartu, panel, modal |
| Text | `#1E293B` / muted `#64748B` | Teks utama / sekunder |
| Success / warning / error | `#16A34A` / `#D97706` / `#DC2626` | Status kegiatan, validasi |
| Radius | 10–14 px | Kartu & input |
| Font | Inter (UI), serif untuk kop dokumen | Konsisten di desktop & mobile |

## 2. Tata letak

- Sidebar kiri lebar 260 px (desktop), drawer overlay di mobile.
- Header atas: pencarian global, pemilih tahun pelajaran & semester, toggle bahasa, notifikasi, menu pengguna.
- Konten: max-width 1440 px, grid responsif 1/2/3/4 kolom.
- Halaman detail kegiatan: 13 tab, pada mobile berubah menjadi accordion horizontal yang dapat digeser.
- Tabel besar: wrapper `overflow-x-auto`, sticky header, pagination.
- Form: label di atas input, pesan error inline, tombol simpan sticky di bawah (mobile).

## 3. Komponen inti (gaya shadcn/ui)

`Button`, `Input`, `Textarea`, `Select`, `Badge`, `Card`, `Dialog`, `Tabs`, `Table`, `DropdownMenu`, `Toast`, `Skeleton`, `Checkbox`, `Switch`, `Popover`, `Calendar`, `Avatar`.

Semua komponen disimpan lokal di `src/components/ui/` memakai Radix + CVA, sehingga dapat dimodifikasi sekolah tanpa eject.

## 4. Prinsip penggunaan

1. **Mobile-first.** Guru di kelas membuka presensi lewatTelepon; tombol minimum 44 px.
2. **Bahasa.** Setiap label memakai pasangan ID/EN; pengguna beralih tanpa refresh.
3. **Warna status.** Draft = abu, Diajukan = biru, Disetujui/Aktif = hijau, Revisi/Tertunda = oranye, Dibatalkan = merah, Diarsipkan = ungu.
4. **Tidak ramai.** Gunakan kartu ringkas, ruang putih cukup, ikon hanya jika membantu.
5. **Dokumen.** Preview menyerupai kertas A4 dengan kop sekolah; tombol Cetak, DOCX, XLSX jelas di header preview.
6. **Kosong & error.** Empty state menjelaskan langkah berikutnya; error menyertakan alasan dan tindakan perbaikan.

## 5. Aksesibilitas

- Kontras minimal 4.5:1 untuk teks.
- Navigasi keyboard pada sidebar, tab, dan dialog.
- `aria-label` pada ikon, `aria-current` pada menu aktif.
- Fokus terlihat (`ring-2 ring-primary`) pada semua kontrol interaktif.
- Dukungan reduced-motion.

## 6. Contoh struktur halaman detail kegiatan

```
[Header] Kegiatan · LDKS 2026/2027        [Status: Berlangsung] [Cetak dokumen]
[Info ringkas] Tanggal | Tempat | Penanggung jawab | Peserta
[Tab] Ringkasan | Perencanaan | Kepanitiaan | Jadwal | Peserta | Presensi |
      Anggaran | Dokumen | Dokumentasi | Berita acara | Evaluasi | Laporan | Riwayat
[Konten tab]
```

## 7. Pencarian global

Hasil dikelompokkan: Program, Kegiatan, Dokumen, Nomor SK, Panitia, Tahun Pelajaran. Menampilkan maksimal 8 per grup dengan opsi “Lihat semua”.
