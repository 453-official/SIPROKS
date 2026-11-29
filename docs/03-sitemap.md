# Sitemap — SIPROKS

Route menggunakan React Router. Label ditampilkan dwibahasa (ID / EN).

```
/                                  Dashboard                    Dashboard
/login                             Masuk                        Sign in
/profil-sekolah                    Profil Sekolah               School Profile
  /profil-sekolah#visi-misi         Visi, Misi, Tujuan           Vision, Mission, Goals
  /profil-sekolah#organisasi        Struktur Organisasi          Organization
/tahun-pelajaran                   Tahun Pelajaran              Academic Years
  /tahun-pelajaran/:id              Detail & pergantian         Detail & rollover
/program-kerja                     Program Kerja                Work Programs
  /program-kerja/:id                Detail Program              Program Detail
  /program-kerja/:id/duplikat       Duplikasi Program           Duplicate Program
/kegiatan                          Kegiatan                     Activities
  /kegiatan/:id                     Detail Kegiatan (13 tab)     Activity Detail
  /kegiatan/:id/panitia             Kepanitiaan Kegiatan         Committee
  /kegiatan/:id/dokumen             Dokumen Kegiatan             Documents
/kalender                          Kalender                     Calendar
/kepanitiaan                       Kepanitiaan                  Committees
  /kepanitiaan/:id                  Detail Panitia               Committee Detail
/akademik                          Akademik                     Academic
/kokurikuler                       Kokurikuler                  Co-curricular
/ekstrakurikuler                   Ekstrakurikuler              Extracurricular
  /ekstrakurikuler/:id              Detail Ekskul               Extracurricular Detail
/kesiswaan                         Kesiswaan                    Student Affairs
/dokumen                           Dokumen                      Documents
  /dokumen/:id                      Preview & edit              Preview & edit
/template                          Template Dokumen            Document Templates
  /template/:id/edit               Template Editor             Template Editor
/regulasi                          Pusat Regulasi               Regulation Center
  /regulasi/:id                     Detail Regulasi             Regulation Detail
/anggaran                          Anggaran                     Budget
/monitoring                        Monitoring                   Monitoring
/evaluasi                          Evaluasi                     Evaluation
/laporan                           Laporan                     Reports
/arsip                             Arsip                        Archive
/pengaturan                        Pengaturan                  Settings
  /pengaturan/pengguna              Pengguna & Peran            Users & Roles
  /pengaturan/nomor                 Penomoran Surat             Numbering
  /pengaturan/bahasa                Bahasa                      Language
```

## Navigasi sidebar (20 menu)

1. Dashboard
2. Profil Sekolah
3. Tahun Pelajaran
4. Program Kerja
5. Kegiatan
6. Kalender
7. Kepanitiaan
8. Akademik
9. Kokurikuler
10. Ekstrakurikuler
11. Kesiswaan
12. Dokumen
13. Template
14. Regulasi
15. Anggaran
16. Monitoring
17. Evaluasi
18. Laporan
19. Arsip
20. Pengaturan

Menu dikelompokkan menjadi: **Utama**, **Perencanaan & Pelaksanaan**, **Dokumentasi & Administrasi**, **Pengawasan**, **Sistem**.

## Pencarian global

Satu input di header mencari secara bersamaan: program, kegiatan, dokumen, nomor SK/surat, nama panitia, dan tahun pelajaran. Hasil dikelompokkan per entitas, dengan tautan langsung ke halaman detail. Batas hasil: 8 per entitas.
