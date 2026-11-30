# SIPROKS di Cloudflare Pages + Subdomain

Panduan praktis men-deploy SIPROKS ke **Cloudflare Pages** dengan subdomain. Ada dua tahap:

1. **Subdomain gratis** `https://siproks.pages.dev` — langsung aktif setelah project dibuat (cocok untuk mulai sinkron hari ini).
2. **Custom domain** — misalnya `https://siproks.example.sch.id`, bisa ditambahkan kapan saja setelah domain berada di akun Cloudflare Anda.

> Ganti semua contoh `siproks.example.sch.id` dengan subdomain Anda yang sebenarnya. Dokumen ini tidak menyimpan token, kunci, atau connection string.

## 0. File yang sudah disiapkan

| File | Fungsi |
|---|---|
| `public/_redirects` | SPA fallback — semua rute (`/kegiatan/:id`, `/laporan`, …) dialihkan ke `index.html`. Vite menyalinnya ke `dist/_redirects`. |
| `wrangler.toml` | Nama project Pages (`siproks`), direktori output `dist`, tanggal kompatibilitas. |
| `.github/workflows/deploy-cloudflare.yml` | Deploy otomatis dari GitHub via Wrangler (opsional — pilih salah satu dengan metode A di bawah). |
| `siproks-cloudflare.zip` | Bundle `dist/` siap unggah (root berisi `index.html`, `_redirects`, `migrate.html`, `assets/`). |
| `siproks-cloudflare.zip.sha256` | Checksum untuk memverifikasi file setelah diunduh. |

Verifikasi setelah build:

```bash
npm run build
ls dist/_redirects   # harus ada
```

## 1. Prasyarat

- Akun Cloudflare (domain **tidak wajib** untuk subdomain gratis `.pages.dev`; domain diperlukan hanya jika ingin custom domain).
- Project Supabase produksi dengan migrasi `0001`–`0005` sudah dijalankan (lihat `docs/13-deployment.md`).
- Repository GitHub berisi kode SIPROKS (wajib hanya untuk metode A atau B). Untuk metode C cukup file zip.

## 2. Pilih metode deploy

### Metode C — Direct Upload (paling cepat, tanpa GitHub/token)

1. Unduh `/root/workspace/siproks-cloudflare.zip` (426 KB) atau salinan di `/tmp/opencode/siproks-cloudflare.zip` ke komputer Anda.
2. Verifikasi checksum: `sha256sum -c siproks-cloudflare.zip.sha256` → harus `OK`.
3. Cloudflare Dashboard → **Workers & Pages → Create → Pages → Upload assets**.
4. Beri nama project `siproks`, unggah **zip tersebut apa adanya** (isi root sudah benar: `index.html`, `_redirects`, `migrate.html`, `assets/`), lalu klik **Deploy**.
5. Alamat aktif: `https://siproks.pages.dev`. Lanjut ke bagian Supabase dan (opsional) custom domain di bawah.

> Zip ini **sudah dibangun** dengan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` tertanam di bundle. **Jangan** menambahkan environment variable atau *Retry deployment* untuk metode ini — itu hanya diperlukan jika Cloudflare yang menjalankan build (metode A/B). Tidak ada `sb_secret_...` di dalam zip.
>
> Jika Anda ingin membangun ulang sendiri: jalankan `npm run build`, lalu zip **isi** folder `dist/` (bukan folder `dist/`-nya). Pastikan tidak ada file zip lama di dalam `dist/` sebelum meng-zip.

### Metode A — Cloudflare Dashboard + Git (direkomendasikan untuk jangka panjang)

1. Buka **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Pilih repository GitHub SIPROKS dan branch `master`.
3. Pengaturan build:
   - *Framework preset*: **Vite**
   - *Build command*: `npm run build`
   - *Build output directory*: `dist`
   - *Root directory*: `/`
4. **Environment variables** (klik *Add variable*, centang Production **dan** Preview):

   | Nama | Nilai |
   |---|---|
   | `VITE_SUPABASE_URL` | `https://<ref>.supabase.co` |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` |

   > Variabel `VITE_` tertanam dalam bundle saat build. Jangan pernah memasukkan `sb_secret_...` di sini.
5. Klik **Save and Deploy**. Setiap push ke `master` akan membuat deployment baru.
6. File `.github/workflows/deploy-cloudflare.yml` tidak dipakai pada metode ini — boleh dihapus agar tidak dobel deploy.

### Metode B — GitHub Actions + Wrangler

1. Di **Cloudflare Dashboard → Workers & Pages → Overview**, salin **Account ID**.
2. Buat API token: **My Profile → API Tokens → Create Token → Custom token** dengan izin:
   - `Account` · `Cloudflare Pages` · `Edit`
   - (opsional) `Zone` · `Zone Settings` · `Read` jika ingin membatasi akun tertentu
3. Di repository GitHub: **Settings → Secrets and variables → Actions → New repository secret**, tambahkan:

   | Secret | Nilai |
   |---|---|
   | `CLOUDFLARE_API_TOKEN` | token dari langkah 2 |
   | `CLOUDFLARE_ACCOUNT_ID` | Account ID dari langkah 1 |
   | `VITE_SUPABASE_URL` | `https://<ref>.supabase.co` |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` |

4. Pastikan nama project di `wrangler.toml` dan di perintah `pages deploy ... --project-name=siproks` sama.
5. Push ke `master` atau jalankan workflow manual dari tab **Actions**.

> Alternatif lokal tanpa GitHub Actions: `npx wrangler pages deploy dist --project-name=siproks` setelah `npm run build`, dengan `CLOUDFLARE_API_TOKEN` dan `CLOUDFLARE_ACCOUNT_ID` tersedia di environment shell.

## 3. Pasang subdomain custom

1. Di project Pages: **Custom domains → Set up a custom domain**.
2. Masukkan subdomain lengkap, contoh `siproks.example.sch.id`.
3. Jika domain berada di akun Cloudflare yang sama, Cloudflare akan membuat **CNAME otomatis**. Jika tidak, tambahkan manual di **DNS → Records**:

   | Type | Name | Target | Proxy |
   |---|---|---|---|
   | CNAME | `siproks` | `<nama-project>.pages.dev` | Proxied (awan oranye) |

4. Tunggu sertifikat SSL aktif (Universal SSL otomatis). Status **Custom domain** dan **SSL** harus *Active*.
5. Buka `https://siproks.example.sch.id` — harus menampilkan halaman login SIPROKS.

**Catatan DNS**
- Gunakan proxied (orange cloud) agar mendapat SSL/TLS, caching, dan WAF dari Cloudflare.
- Jangan membuat record A/AAAA untuk subdomain yang sama dengan CNAME.
- Propagasi bisa memakan waktu beberapa menit.

## 4. Konfigurasi Supabase untuk domain produksi

Di **Supabase Dashboard → Authentication → URL Configuration**:

| Pengaturan | Nilai |
|---|---|
| Site URL | `https://siproks.pages.dev` (atau `https://siproks.example.sch.id` jika custom domain sudah aktif) |
| Redirect URLs | `https://siproks.pages.dev/**` dan/atau `https://siproks.example.sch.id/**` |

Tambahkan juga `http://localhost:5173/**` jika tetap ingin login dari dev server. **Jangan** menambahkan `https://*.pages.dev/**` kecuali Anda sengaja mengizinkan preview deployment menerima link konfirmasi email — alihkan link konfirmasi ke domain produksi saja.

Kemudian verifikasi di SQL Editor bahwa RLS dan RPC masih benar:

```sql
select id, public from storage.buckets
where id in ('activity-photos','activity-documents','transaction-proofs');
-- public harus false untuk ketiganya
```

dan uji dari browser: pengguna tanpa login tidak melihat data; login dengan akun administrator berhasil.

## 5. Checklist setelah deploy

- [ ] `https://siproks.pages.dev/login` terbuka dan `https://siproks.pages.dev/kalender` tidak 404 saat di-refresh (bukti `_redirects` bekerja). Ulangi dengan custom domain jika sudah dipasang.
- [ ] Untuk metode A/B, dua variabel `VITE_` terisi di **Pages → Settings → Environment variables** untuk Production. Untuk metode C (zip), variabel sudah tertanam di bundle — **tidak perlu** ditambahkan. Tidak ada `sb_secret_...` di mana pun.
- [ ] Site URL dan Redirect URLs Supabase sudah memakai domain produksi.
- [ ] Login, daftar akun, dan pemberian peran administrator berhasil.
- [ ] Satu alur lengkap: program → kegiatan → kalender (bentrok) → panitia → dokumen (cetak/DOCX/XLSX) → evaluasi → laporan.
- [ ] Bucket Storage privat; bukti transaksi hanya terbuka untuk pengguna login.
- [ ] `migrate.html` **tidak** boleh terbuka publik setelah semua migrasi selesai — hapus file `public/migrate.html` sebelum deploy final, atau blokir dengan Cloudflare **WAF / Page Rule** untuk path `/migrate.html`.

## 6. Pembaruan & rollback

- **Update**: push ke `master` (metode A) atau jalankan Actions (metode B). Pages menyimpan riwayat deployment.
- **Rollback instan**: **Pages → Deployments → pilih deployment terakhir yang sehat → ⋯ → Rollback to this deployment** (atau *Promote to production* untuk deployment preview).
- `wrangler pages deployment list --project-name=siproks` menampilkan daftar deployment; `wrangler pages deployment rollback` tersedia pada versi Wrangler terbaru.
- Database **tidak** ikut berubah saat rollback frontend. Perubahan skema hanya lewat migrasi eksplisit di Supabase.

## 7. Ringkasan bahasa Inggris

- Static SPA on **Cloudflare Pages**, output `dist/`, build `npm run build`, framework preset Vite. Deploy by direct upload of the zipped `dist/` contents for an instant `https://siproks.pages.dev` subdomain, or connect Git for automatic deploys.
- `public/_redirects` provides the SPA rewrite (`/* /index.html 200`), so deep links survive refresh.
- The ready zip already has `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` baked into the bundle; upload it as-is with no env vars or retry. Only Git-based builds (methods A/B) need those two variables in Pages settings. Never add `sb_secret_...`.
- Add a custom subdomain under **Custom domains**; Cloudflare creates the CNAME automatically when the zone is in the same account, otherwise add `CNAME siproks → <project>.pages.dev` proxied.
- Set Supabase **Site URL** and **Redirect URL** to `https://siproks.pages.dev/**` (or the custom subdomain once active).
- Keep the three Storage buckets private, verify login/roles, then remove or WAF-block `/migrate.html` before going live.
- Roll back from **Deployments** history; frontend rollback never touches the database.
