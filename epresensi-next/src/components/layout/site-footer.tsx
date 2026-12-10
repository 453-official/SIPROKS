import Link from "next/link";
import { SITE } from "@/lib/site";
import { existingAppPath } from "@/lib/env";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-navy-deep text-white">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <img src={SITE.logoPath} alt="Logo sekolah" className="h-12 w-12 rounded-2xl bg-white object-contain p-1.5" />
            <div>
              <p className="font-heading text-base font-bold tracking-tight">{SITE.schoolName}</p>
              <p className="text-sm text-white/70">{SITE.tagline}</p>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70">{SITE.description}</p>
        </div>
        <nav aria-label="Aplikasi">
          <p className="text-sm font-bold tracking-wide text-cyan-soft uppercase">Aplikasi</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/login" className="text-white/80 transition hover:text-white">Masuk aplikasi</Link>
            </li>
            <li>
              <Link href="/dashboard" className="text-white/80 transition hover:text-white">Dashboard</Link>
            </li>
            <li>
              <a href={existingAppPath("admin/design-studio")} target="_blank" rel="noreferrer" className="text-white/80 transition hover:text-white">
                Design Studio
              </a>
            </li>
          </ul>
        </nav>
        <nav aria-label="Fitur lengkap">
          <p className="text-sm font-bold tracking-wide text-cyan-soft uppercase">Fitur penuh</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a href={existingAppPath("teacher/scanner")} target="_blank" rel="noreferrer" className="text-white/80 transition hover:text-white">
                Pemindaian QR
              </a>
            </li>
            <li>
              <a href={existingAppPath("admin/qr-codes")} target="_blank" rel="noreferrer" className="text-white/80 transition hover:text-white">
                Kartu QR &amp; editor visual
              </a>
            </li>
            <li>
              <a href={existingAppPath("admin/recap")} target="_blank" rel="noreferrer" className="text-white/80 transition hover:text-white">
                Rekap kehadiran
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto w-full max-w-7xl px-4 py-4 text-xs text-white/60 sm:px-6">
          © {year} {SITE.schoolName}. {SITE.name} terhubung ke aplikasi E-PRESENSI yang sudah berjalan.
        </p>
      </div>
    </footer>
  );
}
