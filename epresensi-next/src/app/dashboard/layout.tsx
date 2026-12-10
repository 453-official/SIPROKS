"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BarChart3,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock3,
  Home,
  LogOut,
  Menu,
  Palette,
  PanelLeft,
  QrCode,
  X
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { existingAppPath } from "@/lib/env";
import { SITE } from "@/lib/site";

type IconType = ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;

interface NavItem {
  label: string;
  icon: IconType;
  href?: string;
  external?: string;
  end?: boolean;
}

const NAV: NavItem[] = [
  { label: "Beranda", icon: Home, href: "/dashboard", end: true },
  { label: "Presensi Masuk", icon: Clock3, external: existingAppPath("admin/check-in") },
  { label: "Kartu QR Code", icon: QrCode, external: existingAppPath("admin/qr-codes") },
  { label: "Sertifikat", icon: Award, external: existingAppPath("admin/certificates") },
  { label: "Design Studio", icon: Palette, external: existingAppPath("admin/design-studio") },
  { label: "Rekap Kehadiran", icon: BarChart3, external: existingAppPath("admin/recap") }
];

interface Profile {
  full_name: string | null;
  email: string | null;
  role: string | null;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [checking, setChecking] = useState(true);
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem("epresensi-next-sidebar-collapsed") === "1";
    } catch {
      return false;
    }
  });
  const touchRef = useRef<{ x: number } | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    if (!supabase) {
      setChecking(false);
      return;
    }
    void supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const user = data.session?.user;
      if (!user) {
        router.replace("/login");
        return;
      }
      const { data: row } = await supabase
        .from("profiles")
        .select("full_name,email,role,is_active")
        .eq("id", user.id)
        .maybeSingle();
      if (!active) return;
      if (row && (row as { is_active?: boolean }).is_active === false) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }
      setProfile({
        full_name: (row as { full_name?: string | null } | null)?.full_name ?? user.email ?? null,
        email: (row as { email?: string | null } | null)?.email ?? user.email ?? null,
        role: (row as { role?: string | null } | null)?.role ?? null
      });
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, [router]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("epresensi-next-sidebar-collapsed", next ? "1" : "0");
      } catch {
        // abaikan
      }
      return next;
    });
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase?.auth.signOut();
    router.replace("/login");
    router.refresh();
  };

  const initials = (profile?.full_name ?? "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

  const sidebarLabelClass = collapsed ? "hidden" : "hidden md:hidden lg:block";

  const renderLinks = (variant: "drawer" | "sidebar") => (
    <nav
      className={variant === "drawer" ? "grid grid-cols-3 gap-2" : "flex flex-col gap-1"}
      aria-label={variant === "drawer" ? "Menu lengkap" : "Navigasi dashboard"}
    >
      {NAV.map((item) => {
        const Icon = item.icon;
        const active = item.href
          ? item.end
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`)
          : false;
        const tileClass = `flex flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-[10px] font-semibold transition-all duration-200 ${
          active
            ? "bg-gradient-to-r from-royal to-royal/80 text-white shadow-lg shadow-royal/40"
            : "bg-white/5 text-white/70 ring-1 ring-white/10 hover:bg-white/10 hover:text-white"
        }`;
        const railClass = `flex w-full flex-col items-center justify-center gap-1 rounded-2xl px-1 py-3 text-[11px] font-semibold transition-all duration-200 ${
          collapsed ? "" : "lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:py-0 lg:min-h-11 lg:text-sm"
        } ${
          active
            ? "bg-gradient-to-r from-royal to-royal/80 text-white shadow-lg shadow-royal/40"
            : "text-white/70 hover:bg-white/10 hover:text-white"
        }`;
        const className = variant === "drawer" ? tileClass : railClass;
        const content = (
          <>
            <Icon className="h-5 w-5 shrink-0" aria-hidden />
            <span className={variant === "drawer" ? "text-center leading-tight" : active ? `${sidebarLabelClass} leading-tight` : sidebarLabelClass}>
              {item.label}
            </span>
          </>
        );
        return item.external ? (
          <a
            key={item.label}
            href={item.external}
            target="_blank"
            rel="noreferrer"
            onClick={() => setOpen(false)}
            aria-label={item.label}
            title={item.label}
            className={className}
          >
            {content}
          </a>
        ) : (
          <Link
            key={item.label}
            href={item.href ?? "/dashboard"}
            onClick={() => setOpen(false)}
            aria-label={item.label}
            title={item.label}
            aria-current={active ? "page" : undefined}
            className={className}
          >
            {content}
          </Link>
        );
      })}
    </nav>
  );

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream">
        <p className="text-sm font-medium text-slate-500">Memuat sesi…</p>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen text-slate-900"
      onTouchStart={(event) => {
        touchRef.current = { x: event.touches[0].clientX };
      }}
      onTouchEnd={(event) => {
        const start = touchRef.current?.x;
        touchRef.current = null;
        if (start === undefined || start === null) return;
        const dx = event.changedTouches[0].clientX - start;
        if (!open && start <= 28 && dx > 60) setOpen(true);
        else if (open && dx < -60) setOpen(false);
      }}
    >
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-navy-deep/10 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-xl">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka menu"
          className="rounded-xl p-2 text-slate-600 transition hover:bg-accent hover:text-navy-deep md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex min-w-0 flex-1 items-center justify-center gap-2 md:hidden">
          <img src={SITE.logoPath} alt="Logo sekolah" className="h-8 w-8 shrink-0 rounded-lg bg-white object-contain p-1 ring-1 ring-navy-deep/10" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-navy-deep">{SITE.schoolName}</p>
            <p className="text-xs text-slate-500">Panel Pengguna</p>
          </div>
        </div>
        <div className="hidden min-w-0 flex-1 md:block">
          <p className="truncate font-heading text-sm font-bold text-navy-deep">Dashboard</p>
          <p className="hidden items-center gap-1 text-xs text-slate-500 lg:flex">
            <Link href="/dashboard" className="hover:text-royal">Beranda</Link>
            <ChevronRight className="h-3 w-3" aria-hidden />
            <span>Dashboard</span>
          </p>
        </div>
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Perluas sidebar" : "Perkecil sidebar"}
          title={collapsed ? "Perluas sidebar" : "Perkecil sidebar"}
          className="hidden rounded-xl p-2 text-slate-600 transition hover:bg-accent hover:text-navy-deep lg:block"
        >
          <PanelLeft className="h-5 w-5" />
        </button>
        <div className="hidden items-center gap-2 rounded-full bg-white/70 py-1 pr-3 pl-1 ring-1 ring-navy-deep/10 md:flex" title={profile?.full_name ?? "Pengguna"}>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-royal to-cyan-soft font-heading text-xs font-bold text-white">
            {initials}
          </span>
          <span className="hidden max-w-[150px] truncate text-sm font-semibold text-slate-700 lg:block">{profile?.full_name}</span>
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          aria-label="Keluar"
          title="Keluar"
          className="rounded-xl p-2 text-slate-600 transition hover:bg-accent hover:text-navy-deep md:hidden"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" aria-label="Tutup menu" className="absolute inset-0 bg-navy-deep/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[82vw] max-w-xs flex-col overflow-y-auto bg-gradient-to-b from-navy-deep via-navy to-navy-deep p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <img src={SITE.logoPath} alt="Logo sekolah" className="h-8 w-8 shrink-0 rounded-lg bg-white object-contain p-1 ring-1 ring-white/25" />
                <p className="truncate text-sm font-bold text-white">{SITE.schoolName}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Tutup menu" className="rounded-lg p-1.5 text-cyan-soft transition hover:bg-white/10 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks("drawer")}
            <div className="mt-auto border-t border-white/10 pt-4">
              <p className="mb-2 truncate text-sm font-medium text-white/80">{profile?.full_name}</p>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-white/5 px-3 text-sm font-medium text-white/90 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" /> Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-[1600px]">
        <aside
          className={`sticky top-[57px] hidden h-[calc(100vh-57px)] shrink-0 flex-col border-r border-white/10 bg-gradient-to-b from-navy-deep via-navy to-navy-deep p-3 transition-all duration-300 md:flex ${
            collapsed ? "w-20" : "lg:w-64 w-20"
          }`}
        >
          <div className={`mb-6 flex items-center ${collapsed ? "justify-center" : "justify-center lg:justify-start lg:gap-2"}`} title={SITE.schoolName}>
            <img src={SITE.logoPath} alt="Logo sekolah" className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain p-1 ring-1 ring-white/25" />
            <div className={`min-w-0 ${collapsed ? "hidden" : "hidden md:hidden lg:block"}`}>
              <p className="truncate text-sm font-bold leading-tight text-white">{SITE.schoolName}</p>
              <p className="mt-1 text-xs text-white/60">Panel Pengguna</p>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">{renderLinks("sidebar")}</div>
          <div className="mt-4 flex flex-col items-center gap-2 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Perluas sidebar" : "Perkecil sidebar"}
              title={collapsed ? "Perluas sidebar" : "Perkecil sidebar"}
              className="hidden w-full items-center justify-center rounded-xl p-2 text-cyan-soft transition hover:bg-white/10 hover:text-white lg:flex"
            >
              {collapsed ? <ChevronsRight className="h-5 w-5" /> : <ChevronsLeft className="h-5 w-5" />}
            </button>
            <div
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 font-heading text-sm font-bold text-white ring-1 ring-white/20"
              title={profile?.full_name ?? "Pengguna"}
              aria-hidden
            >
              {initials}
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              aria-label="Keluar"
              title="Keluar"
              className={`flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium text-white/90 transition hover:bg-white/10 hover:text-white ${
                collapsed ? "justify-center" : "justify-center lg:w-full lg:justify-start"
              }`}
            >
              <LogOut className="h-5 w-5 shrink-0" />
              <span className={collapsed ? "hidden" : "hidden md:hidden lg:inline"}>Keluar</span>
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-6 md:pb-6 lg:px-8">{children}</main>
      </div>

      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-navy-deep/10 bg-white/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_-12px_rgb(16_24_70/0.25)] backdrop-blur-xl md:hidden"
      >
        {NAV.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active = item.href ? pathname === item.href : false;
          const className = `flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[10px] transition-colors ${
            active ? "font-semibold text-royal" : "font-medium text-slate-500"
          }`;
          const content = (
            <>
              <span className={`rounded-full px-3 py-1 transition ${active ? "bg-gradient-to-r from-royal to-royal/80 text-white shadow-md shadow-royal/30" : "text-slate-500"}`}>
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="leading-none">{item.label === "Rekap Kehadiran" ? "Laporan" : item.label}</span>
            </>
          );
          return item.external ? (
            <a key={item.label} href={item.external} target="_blank" rel="noreferrer" aria-label={item.label} title={item.label} className={className}>
              {content}
            </a>
          ) : (
            <Link key={item.label} href={item.href ?? "/dashboard"} aria-label={item.label} title={item.label} aria-current={active ? "page" : undefined} className={className}>
              {content}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Menu lainnya"
          title="Menu lainnya"
          className="flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium text-slate-500 transition-colors"
        >
          <span className="rounded-full px-3 py-1 text-slate-500">
            <Menu className="h-5 w-5" aria-hidden />
          </span>
          <span className="leading-none">Lainnya</span>
        </button>
      </nav>
    </div>
  );
}
