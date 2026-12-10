"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LogIn, Mail, Lock, QrCode, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SITE } from "@/lib/site";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase belum dikonfigurasi. Periksa NEXT_PUBLIC_SUPABASE_URL dan ANON_KEY.");
      return;
    }
    setBusy(true);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });
      if (signInError) {
        setError(
          signInError.message.toLowerCase().includes("invalid login")
            ? "Email atau kata sandi salah."
            : signInError.message
        );
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("role,is_active")
        .eq("id", data.user.id)
        .maybeSingle();
      if (profile && (profile as { is_active?: boolean }).is_active === false) {
        await supabase.auth.signOut();
        setError("Akun ini sedang nonaktif. Hubungi administrator.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal masuk.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div aria-hidden className="absolute inset-x-0 top-0 h-56 bg-navy-deep bg-blueprint lg:hidden" />
      <div className="relative mx-auto grid min-h-screen w-full max-w-[1440px] lg:grid-cols-[1.08fr_1fr]">
        <section className="relative hidden overflow-hidden bg-navy-deep p-10 text-white lg:flex xl:p-14">
          <div aria-hidden className="bg-blueprint pointer-events-none absolute inset-0" />
          <div aria-hidden className="pointer-events-none absolute -top-24 right-[-6rem] h-80 w-80 rounded-full bg-royal/40 blur-3xl" />
          <div className="relative z-10 flex w-full flex-col justify-between">
            <div className="flex items-center gap-3.5">
              <img src={SITE.logoPath} alt="Logo sekolah" className="h-14 w-14 shrink-0 rounded-2xl bg-white object-contain p-1.5 ring-1 ring-white/25" />
              <div>
                <p className="text-[11px] font-semibold tracking-[0.3em] text-cyan-soft uppercase">Presensi Digital</p>
                <p className="mt-0.5 text-sm font-semibold">{SITE.schoolName}</p>
              </div>
            </div>
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.18em] uppercase">
                <QrCode className="h-3.5 w-3.5" aria-hidden /> Kehadiran tanpa antre
              </span>
              <h1 className="mt-6 font-heading text-4xl leading-[1.15] font-extrabold tracking-tight xl:text-5xl">
                Selamat datang kembali di{" "}
                <span className="bg-gradient-to-r from-cyan-soft to-gold bg-clip-text text-transparent">portal presensi.</span>
              </h1>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/75">
                Masuk untuk memantau kehadiran hari ini dan membuka seluruh fitur administrasi sekolah.
              </p>
            </div>
            <p className="flex items-center gap-2 text-xs text-white/60">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
              Data presensi tersimpan aman dan hanya dapat diakses akun sekolah.
            </p>
          </div>
        </section>

        <section className="flex min-h-screen flex-col justify-center px-5 pt-10 pb-10 sm:px-8 lg:px-10 lg:py-12 xl:px-16">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-7 flex items-center gap-3 lg:hidden">
              <img src={SITE.logoPath} alt="Logo sekolah" className="h-12 w-12 shrink-0 rounded-2xl bg-white object-contain p-1.5 ring-1 ring-navy-deep/10" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-[0.24em] text-royal/80 uppercase">Presensi Digital</p>
                <p className="truncate text-sm font-bold text-white">{SITE.schoolName}</p>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[28px] border border-white/70 bg-white/95 p-6 shadow-[0_24px_70px_-24px_rgba(30,79,214,0.45)] backdrop-blur sm:p-8">
              <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-royal via-cyan-soft to-gold" />
              <span className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-[11px] font-semibold tracking-[0.18em] text-royal uppercase">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Portal Sekolah
              </span>
              <h1 className="mt-4 font-heading text-2xl font-extrabold tracking-tight text-navy-deep sm:text-[28px]">
                Masuk Dashboard
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                Gunakan akun administrator atau guru yang dibuat administrator sekolah.
              </p>

              {error && (
                <div role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Email</span>
                  <span className="relative block">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                    <input
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="nama@sekolah.sch.id"
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-white/90 pr-3 pl-10 text-sm text-slate-900 shadow-inner shadow-slate-100 transition outline-none placeholder:text-slate-400 focus:border-royal focus:ring-4 focus:ring-royal/15"
                    />
                  </span>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Kata sandi</span>
                  <span className="relative block">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                    <input
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Kata sandi akun sekolah"
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-white/90 pr-11 pl-10 text-sm text-slate-900 shadow-inner shadow-slate-100 transition outline-none placeholder:text-slate-400 focus:border-royal focus:ring-4 focus:ring-royal/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                      className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </span>
                </label>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-royal to-royal/80 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-royal/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4" aria-hidden /> {busy ? "Memeriksa…" : "Masuk Dashboard"}
                </button>
              </form>

              <p className="mt-5 text-center text-sm text-slate-500">
                <Link href="/" className="font-semibold text-royal hover:underline">
                  ← Kembali ke beranda
                </Link>
              </p>
            </div>
            <p className="mt-5 text-center text-xs leading-relaxed text-slate-500">
              Pendaftaran publik dinonaktifkan. Akun dibuat oleh administrator.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
