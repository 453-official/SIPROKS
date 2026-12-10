"use client";

import { useEffect, useState } from "react";
import { Award, BarChart3, Clock3, GraduationCap, Palette, QrCode, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { existingAppPath } from "@/lib/env";

interface Stats {
  students: number;
  teachers: number;
  cards: number;
  today: number;
}

interface RecentRow {
  id: string;
  studentName: string;
  sessionType: string;
  status: string;
  recordedAt: string;
}

function jakartaToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

function sessionLabel(value: string): string {
  return value === "check_out" ? "Pulang" : "Masuk";
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<RecentRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase belum dikonfigurasi.");
      setLoading(false);
      return;
    }
    void (async () => {
      try {
        const today = jakartaToday();
        const start = `${today}T00:00:00+07:00`;
        const [studentsRes, teachersRes, cardsRes, todayRes, recentRes, studentRows] = await Promise.all([
          supabase.from("students").select("id", { count: "exact", head: true }).eq("is_active", true),
          supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "teacher"),
          supabase.from("student_qr_codes").select("id", { count: "exact", head: true }).eq("is_active", true),
          supabase.from("attendance_records").select("id", { count: "exact", head: true }).gte("recorded_at", start),
          supabase.from("attendance_records").select("id,student_id,session_type,status,recorded_at").order("recorded_at", { ascending: false }).limit(5),
          supabase.from("students").select("id,full_name")
        ]);
        const firstError = studentsRes.error ?? teachersRes.error ?? cardsRes.error ?? todayRes.error ?? recentRes.error;
        if (firstError) throw new Error(firstError.message);
        if (!active) return;
        setStats({
          students: studentsRes.count ?? 0,
          teachers: teachersRes.count ?? 0,
          cards: cardsRes.count ?? 0,
          today: todayRes.count ?? 0
        });
        const nameById = new Map(
          ((studentRows.data ?? []) as Array<{ id: string; full_name: string }>).map((row) => [row.id, row.full_name])
        );
        setRecent(
          ((recentRes.data ?? []) as Array<{
            id: string;
            student_id: string;
            session_type: string;
            status: string;
            recorded_at: string;
          }>).map((row) => ({
            id: row.id,
            studentName: nameById.get(row.student_id) ?? "Siswa",
            sessionType: row.session_type,
            status: row.status,
            recordedAt: row.recorded_at
          }))
        );
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : "Gagal memuat dashboard.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const statCards = [
    { label: "Siswa Aktif", value: stats?.students, icon: Users },
    { label: "Guru", value: stats?.teachers, icon: GraduationCap },
    { label: "Kartu Aktif", value: stats?.cards, icon: QrCode },
    { label: "Presensi Hari Ini", value: stats?.today, icon: Clock3 }
  ];

  const quickActions = [
    {
      label: "Presensi Masuk",
      desc: "Buka pemindaian & pencatatan presensi",
      icon: Clock3,
      href: existingAppPath("admin/check-in")
    },
    {
      label: "Kartu QR Code",
      desc: "Editor visual, pas foto, dan cetak massal",
      icon: QrCode,
      href: existingAppPath("admin/qr-codes")
    },
    {
      label: "Sertifikat & Piagam",
      desc: "Brankas piagam, TTD QR, dan prestasi siswa",
      icon: Award,
      href: existingAppPath("admin/certificates")
    },
    {
      label: "Design Studio",
      desc: "58 template label, kartu, dan dokumen",
      icon: Palette,
      href: existingAppPath("admin/design-studio")
    }
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-navy-deep">Dashboard</h1>
        <span aria-hidden className="mt-2 block h-1 w-12 rounded-full bg-gradient-to-r from-royal via-cyan-soft to-gold" />
        <p className="mt-2 text-sm text-slate-500">Ringkasan presensi hari ini ({jakartaToday()}) — data langsung dari Supabase.</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="group relative overflow-hidden rounded-3xl border border-white/70 bg-white/85 p-4 shadow-card ring-1 ring-navy-deep/5 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:shadow-glow sm:p-5"
            >
              <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-royal via-cyan-soft to-gold" />
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">{card.label}</p>
                <Icon className="h-4 w-4 shrink-0 text-royal" aria-hidden />
              </div>
              <p className="mt-2 font-heading text-3xl font-extrabold text-navy-deep">{loading ? "…" : (card.value ?? 0)}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <a
              key={action.label}
              href={action.href}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 rounded-2xl border border-white/70 bg-white/85 p-4 shadow-card ring-1 ring-navy-deep/5 backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:shadow-glow"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-royal to-cyan-soft text-white shadow-lg shadow-royal/30">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-navy-deep">{action.label}</span>
                <span className="block truncate text-xs text-slate-500">{action.desc}</span>
              </span>
            </a>
          );
        })}
      </div>

      <section className="rounded-3xl border border-white/70 bg-white/85 p-4 shadow-card ring-1 ring-navy-deep/5 backdrop-blur-xl sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-navy-deep">
            <BarChart3 className="h-5 w-5 text-royal" aria-hidden /> Catatan Terakhir
          </h2>
          <a
            href={existingAppPath("admin/recap")}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-semibold text-royal hover:underline"
          >
            Lihat rekap
          </a>
        </div>
        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">Memuat catatan…</p>
        ) : recent.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-royal/30 bg-gradient-to-b from-white to-accent/50 px-4 py-10 text-center">
            <p className="font-heading font-semibold text-slate-700">Belum ada catatan presensi hari ini</p>
            <p className="mt-1 text-sm text-slate-500">Catatan akan muncul setelah perangkat/scanner mengirim presensi.</p>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {recent.map((row) => (
              <li key={row.id} className="flex items-center gap-3 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent font-heading text-sm font-bold text-royal">
                  {row.studentName.trim().charAt(0).toUpperCase() || "?"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-800">{row.studentName}</span>
                  <span className="block text-xs text-slate-500">
                    {sessionLabel(row.sessionType)} · {row.status}
                  </span>
                </span>
                <time className="shrink-0 text-xs text-slate-500">
                  {new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" }).format(
                    new Date(row.recordedAt)
                  )}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
