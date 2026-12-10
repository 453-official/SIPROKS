# E-PRESENSI (Next.js)

Aplikasi E-PRESENSI versi **Next.js App Router** yang dibangun mengikuti pola
proyek website sekolah `smpempatlima3kedungpring` (Next.js 16, Tailwind CSS 4,
Supabase SSR, token desain navy/royal/cyan-soft/gold, font Inter +
Plus Jakarta Sans).

Aplikasi Vite yang sudah berjalan **tidak diubah** — proyek ini adalah
pendampingnya: gerbang masuk (landing + login) dan dashboard ringkas yang
terhubung ke **Supabase project yang sama** (`przyzadovuauxyzotrpn`).
Fitur penuh (pemindaian QR offline, starter kit, editor kartu, sertifikat,
Design Studio, impor, sinkronisasi antrean) tetap berada di aplikasi Vite dan
dibuka dari menu aplikasi ini.

## Struktur (mengikuti website sekolah)

```
src/
  app/
    layout.tsx          # font Inter + Plus Jakarta Sans (next/font), metadata
    globals.css         # token CSS sekolah (--navy, --royal, --cyan-soft, --gold, ...)
    page.tsx            # landing publik
    login/page.tsx      # login Supabase (email + kata sandi)
    dashboard/
      layout.tsx        # shell hybrid: sidebar tablet/desktop, drawer + bottom nav mobile
      page.tsx          # statistik live + catatan presensi terakhir
  components/layout/
    site-header.tsx     # header situs publik
    site-footer.tsx     # footer navy
    bottom-nav.tsx      # navigasi bawah mobile halaman publik
  lib/
    env.ts              # URL Supabase E-PRESENSI + URL aplikasi lama
    site.ts             # identitas situs
    supabase/client.ts  # browser client (@supabase/ssr)
    supabase/server.ts  # server client (RSC/route handlers)
```

## Menjalankan

```bash
npm install
cp .env.example .env.local   # sesuaikan bila perlu
npm run dev                  # http://localhost:3000
npm run build                # verifikasi produksi
```

Variabel lingkungan:

| Variabel | Keterangan |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase E-PRESENSI |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable/anon key (aman di browser, dibatasi RLS) |
| `NEXT_PUBLIC_EXISTING_APP_URL` | URL aplikasi E-PRESENSI lama untuk fitur penuh |

Login memakai akun yang sama dengan aplikasi lama (tabel `profiles`,
peran `administrator`/`teacher`). Dashboard hanya membaca data
(siswa aktif, guru, kartu aktif, presensi hari ini, 5 catatan terakhir).

## Deploy

Mengikuti cara website sekolah (Cloudflare via OpenNext) bila diperlukan:
tambahkan `@opennextjs/cloudflare` + `wrangler.jsonc` seperti pada proyek
`smpempatlima3kedungpring`, lalu `npm run build:cf && npm run deploy:cf`.
Domain disarankan subdomain terpisah, misalnya
`presensi.smp45-3kdp.web.id`, dengan DNS yang diarahkan ke Cloudflare.
