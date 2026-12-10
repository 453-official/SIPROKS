"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, Home, LogIn, QrCode } from "lucide-react";
import { existingAppPath } from "@/lib/env";

const items = [
  { href: "/", label: "Beranda", icon: Home, external: false },
  { href: "/login", label: "Masuk", icon: LogIn, external: false },
  { href: existingAppPath("admin/qr-codes"), label: "Kartu QR", icon: QrCode, external: true },
  { href: existingAppPath("admin/certificates"), label: "Sertifikat", icon: Award, external: true }
];

/** Navigasi bawah mobile untuk halaman publik, meniru pola bottom-nav website sekolah. */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-navy-deep/10 bg-white/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_-12px_rgb(16_24_70/0.25)] backdrop-blur-xl md:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = !item.external && pathname === item.href;
        const className = `flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[10px] transition-colors ${
          active ? "font-semibold text-royal" : "font-medium text-slate-500"
        }`;
        const content = (
          <>
            <span
              className={`rounded-full px-3 py-1 transition ${
                active ? "bg-gradient-to-r from-royal to-royal/80 text-white shadow-md shadow-royal/30" : "text-slate-500"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="leading-none">{item.label}</span>
          </>
        );
        return item.external ? (
          <a key={item.label} href={item.href} target="_blank" rel="noreferrer" className={className} aria-label={item.label}>
            {content}
          </a>
        ) : (
          <Link key={item.label} href={item.href} className={className} aria-label={item.label} aria-current={active ? "page" : undefined}>
            {content}
          </Link>
        );
      })}
    </nav>
  );
}
