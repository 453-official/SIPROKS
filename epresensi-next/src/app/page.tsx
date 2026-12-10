import Link from "next/link";
import { Award, BarChart3, LogIn, Palette, QrCode, ScanLine, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { BottomNav } from "@/components/layout/bottom-nav";
import { SITE } from "@/lib/site";
import { existingAppPath } from "@/lib/env";

const features = [
  {
    icon: ScanLine,
    title: "Presensi Sekali Pindai",
    desc: "Kamera HP membaca QR kartu siswa dengan cepat dan akurat, tersimpan aman dan tersinkron ke server.",
    href: existingAppPath("teacher/scanner")
  },
  {
    icon: BarChart3,
    title: "Rekap Otomatis",
    desc: "Kehadiran harian, keterlambatan, dan riwayat per siswa tersusun rapi dan siap dilihat kapan saja.",
    href: existingAppPath("admin/recap")
  },
  {
    icon: Award,
    title: "Kartu & Sertifikat",
    desc: "Kartu QR dua sisi, pas foto, editor visual, piagam dengan TTD QR, brankas, dan nomor dokumen resmi.",
    href: existingAppPath("admin/qr-codes")
  },
  {
    icon: Palette,
    title: "Design Studio",
    desc: "58 template CSS profesional untuk label, kartu, sertifikat, dan dokumen dengan ukuran fisik presisi milimeter.",
    href: existingAppPath("admin/design-studio")
  }
];

const steps = [
  { title: "Masuk dengan akun sekolah", desc: "Guru dan administrator masuk dengan akun yang dibuat administrator." },
  { title: "Pindai kartu siswa", desc: "Arahkan kamera ke QR pada kartu siswa saat presensi masuk dan pulang." },
  { title: "Pantau & rekap", desc: "Kehadiran tercatat real-time dan dapat direkap per hari, kelas, atau siswa." }
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="pb-20 md:pb-0">
        <section className="relative overflow-hidden bg-navy-deep text-white">
          <div aria-hidden className="bg-blueprint pointer-events-none absolute inset-0" />
          <div aria-hidden className="pointer-events-none absolute -top-24 right-[-6rem] h-80 w-80 rounded-full bg-royal/40 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute bottom-[-8rem] left-[-6rem] h-80 w-80 rounded-full bg-cyan-soft/25 blur-3xl" />
          <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-cyan-soft uppercase">
                <QrCode className="h-3.5 w-3.5" aria-hidden /> Presensi Digital Sekolah
              </span>
              <h1 className="mt-6 font-heading text-4xl leading-[1.12] font-extrabold tracking-tight sm:text-5xl">
                Kehadiran tercatat,
                <span className="bg-gradient-to-r from-cyan-soft to-gold bg-clip-text text-transparent"> administrasi makin rapi.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
                {SITE.name} membantu guru dan administrator SMP Empat Lima 3 Kedungpring mencatat kehadiran dengan
                pemindaian QR, mengelola data siswa, mencetak kartu dan piagam, hingga merancang label serta dokumen
                sekolah — semuanya terhubung ke data yang sama.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-royal to-royal/80 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-royal/40 transition hover:brightness-110"
                >
                  <LogIn className="h-4 w-4" aria-hidden /> Masuk Aplikasi
                </Link>
                <a
                  href={existingAppPath("admin/design-studio")}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
                >
                  <Palette className="h-4 w-4" aria-hidden /> Design Studio
                </a>
              </div>
              <div className="mt-8 flex flex-wrap gap-2 text-xs font-semibold text-white/75">
                {["QR token aman", "Offline-first", "Cetak presisi mm", "Sinkron Supabase"].map((chip) => (
                  <span key={chip} className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5">
                    {chip}
                  </span>
                ))}
              </div>
            </div>
            <div className="relative">
              <img
                src={SITE.heroImage}
                alt="Gedung dan lingkungan sekolah"
                className="aspect-[4/3] w-full rounded-[28px] object-cover shadow-2xl ring-1 ring-white/25"
              />
              <div className="absolute -bottom-5 left-4 flex max-w-[280px] items-center gap-3 rounded-2xl border border-white/60 bg-white/90 p-3 text-slate-800 shadow-xl backdrop-blur sm:left-8">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-royal to-cyan-soft text-white">
                  <QrCode className="h-6 w-6" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-bold">Sekali pindai, tercatat</span>
                  <span className="block text-xs text-slate-500">Masuk &amp; pulang dalam hitungan detik.</span>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section id="fitur" className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 lg:py-20">
          <p className="text-center text-xs font-bold tracking-[0.22em] text-royal uppercase">Fitur Utama</p>
          <h2 className="mt-3 text-center font-heading text-3xl font-extrabold tracking-tight text-navy-deep sm:text-4xl">
            Satu aplikasi untuk seluruh administrasi presensi
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <a
                  key={feature.title}
                  href={feature.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group rounded-3xl border border-white/70 bg-white/85 p-5 shadow-card ring-1 ring-navy-deep/5 backdrop-blur transition duration-300 hover:-translate-y-1 hover:shadow-glow"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-royal to-cyan-soft text-white shadow-lg shadow-royal/30 transition group-hover:scale-105">
                    <Icon className="h-6 w-6" aria-hidden />
                  </span>
                  <span className="mt-4 block font-heading text-lg font-bold text-navy-deep">{feature.title}</span>
                  <span className="mt-1.5 block text-sm leading-relaxed text-slate-600">{feature.desc}</span>
                </a>
              );
            })}
          </div>
        </section>

        <section className="bg-navy-deep text-white">
          <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
            <p className="text-center text-xs font-bold tracking-[0.22em] text-cyan-soft uppercase">Cara Kerja</p>
            <h2 className="mt-3 text-center font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
              Tiga langkah setiap pagi
            </h2>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => (
                <div key={step.title} className="rounded-3xl border border-white/12 bg-white/8 p-6 backdrop-blur">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-royal to-cyan-soft font-heading text-base font-extrabold shadow-lg shadow-royal/40">
                    {index + 1}
                  </span>
                  <p className="mt-4 font-heading text-lg font-bold">{step.title}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/70">{step.desc}</p>
                </div>
              ))}
            </div>
            <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-3xl border border-white/15 bg-white/8 px-6 py-6 backdrop-blur sm:flex-row">
              <p className="flex items-center gap-2 text-sm text-white/85">
                <ShieldCheck className="h-5 w-5 shrink-0 text-cyan-soft" aria-hidden />
                Akses dibatasi peran administrator dan guru lewat Supabase Auth + RLS.
              </p>
              <Link
                href="/login"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-gradient-to-r from-royal to-royal/80 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-royal/40 transition hover:brightness-110"
              >
                <LogIn className="h-4 w-4" aria-hidden /> Masuk Dashboard
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
      <BottomNav />
    </>
  );
}
