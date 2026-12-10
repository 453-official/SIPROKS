import Link from "next/link";
import { Award, LogIn, QrCode } from "lucide-react";
import { SITE } from "@/lib/site";
import { existingAppPath } from "@/lib/env";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-navy-deep/10 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex min-w-0 flex-1 items-center gap-2.5 md:flex-none">
          <img
            src={SITE.logoPath}
            alt="Logo sekolah"
            className="h-10 w-10 shrink-0 rounded-xl bg-white object-contain p-1 ring-1 ring-navy-deep/10"
          />
          <span className="min-w-0">
            <span className="block truncate font-heading text-sm font-bold tracking-tight text-navy-deep">
              {SITE.schoolName}
            </span>
            <span className="block text-xs text-muted-foreground">{SITE.tagline}</span>
          </span>
        </Link>
        <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Navigasi situs">
          <Link href="/" className="rounded-full px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-accent hover:text-navy-deep">
            Beranda
          </Link>
          <Link href="/#fitur" className="rounded-full px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-accent hover:text-navy-deep">
            Fitur
          </Link>
          <a
            href={existingAppPath("admin/qr-codes")}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-accent hover:text-navy-deep"
          >
            <QrCode className="h-4 w-4" aria-hidden /> Kartu QR
          </a>
          <a
            href={existingAppPath("admin/certificates")}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-accent hover:text-navy-deep"
          >
            <Award className="h-4 w-4" aria-hidden /> Sertifikat
          </a>
        </nav>
        <Link
          href="/login"
          className="ml-auto inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-royal to-royal/80 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-royal/25 transition hover:brightness-110 md:ml-2"
        >
          <LogIn className="h-4 w-4" aria-hidden /> Masuk
        </Link>
      </div>
    </header>
  );
}
