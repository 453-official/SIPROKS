import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Archive, BarChart3, BookOpen, Building2, CalendarDays, ClipboardList, FileText,
  FolderOpen, GraduationCap, LayoutDashboard, LogOut, Menu, Search, Settings,
  ShieldCheck, Users, Wallet, X, ChevronDown, Languages, UserRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { t } from '@/lib/i18n'
import { useAuth } from '@/contexts/AuthContext'
import { useSettings } from '@/contexts/SettingsContext'
import { Badge, Button, Select, Spinner } from '@/components/ui'
import { cn, initials, translateStatus } from '@/lib/utils'

type NavItem = { to: string; labelKey: string; icon: typeof LayoutDashboard; roles?: string[]; phase?: string }
type NavGroup = { groupKey: string; items: NavItem[] }

const groups: NavGroup[] = [
  {
    groupKey: 'nav.group.main',
    items: [
      { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard },
      { to: '/profil-sekolah', labelKey: 'nav.profile', icon: Building2 },
      { to: '/tahun-pelajaran', labelKey: 'nav.years', icon: CalendarDays },
    ],
  },
  {
    groupKey: 'nav.group.plan',
    items: [
      { to: '/program-kerja', labelKey: 'nav.programs', icon: ClipboardList },
      { to: '/kegiatan', labelKey: 'nav.activities', icon: FolderOpen },
      { to: '/kalender', labelKey: 'nav.calendar', icon: CalendarDays },
      { to: '/kepanitiaan', labelKey: 'nav.committees', icon: Users },
      { to: '/akademik', labelKey: 'nav.academic', icon: GraduationCap },
      { to: '/kokurikuler', labelKey: 'nav.cocurricular', icon: BookOpen },
      { to: '/ekstrakurikuler', labelKey: 'nav.extracurricular', icon: UserRound },
      { to: '/kesiswaan', labelKey: 'nav.student', icon: ShieldCheck },
    ],
  },
  {
    groupKey: 'nav.group.docs',
    items: [
      { to: '/dokumen', labelKey: 'nav.documents', icon: FileText },
      { to: '/template', labelKey: 'nav.templates', icon: FileText },
      { to: '/regulasi', labelKey: 'nav.regulations', icon: ShieldCheck },
      { to: '/anggaran', labelKey: 'nav.budget', icon: Wallet },
    ],
  },
  {
    groupKey: 'nav.group.control',
    items: [
      { to: '/monitoring', labelKey: 'nav.monitoring', icon: BarChart3 },
      { to: '/evaluasi', labelKey: 'nav.evaluation', icon: BarChart3 },
      { to: '/laporan', labelKey: 'nav.reports', icon: FileText },
      { to: '/arsip', labelKey: 'nav.archive', icon: Archive },
    ],
  },
  {
    groupKey: 'nav.group.system',
    items: [{ to: '/pengaturan', labelKey: 'nav.settings', icon: Settings, roles: ['administrator'] }],
  },
]

interface SearchResult { label: string; sub: string; to: string; kind: string }

function GlobalSearch() {
  const { lang } = useSettings()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [open, setOpen] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current)
    if (query.trim().length < 2) { setResults([]); return }
    timer.current = window.setTimeout(async () => {
      const q = `%${query.trim()}%`
      const [programs, activities, documents, numbering, committees, years] = await Promise.all([
        supabase.from('work_programs').select('id, name, code').ilike('name', q).limit(6),
        supabase.from('activities').select('id, name, code, status').ilike('name', q).limit(6),
        supabase.from('generated_documents').select('id, title, document_number').ilike('title', q).limit(6),
        supabase.from('document_numbering').select('id, number, doc_type').ilike('number', q).limit(6),
        supabase.from('committees').select('id, name').ilike('name', q).limit(6),
        supabase.from('academic_years').select('id, label').ilike('label', q).limit(6),
      ])
      const out: SearchResult[] = []
      for (const row of programs.data ?? []) out.push({ kind: t('nav.programs', lang), label: String(row.name), sub: String(row.code ?? ''), to: `/program-kerja/${row.id}` })
      for (const row of activities.data ?? []) out.push({ kind: t('nav.activities', lang), label: String(row.name), sub: translateStatus(String(row.status), lang), to: `/kegiatan/${row.id}` })
      for (const row of documents.data ?? []) out.push({ kind: t('nav.documents', lang), label: String(row.title), sub: String(row.document_number ?? ''), to: '/dokumen' })
      for (const row of numbering.data ?? []) out.push({ kind: 'Nomor', label: String(row.number), sub: String(row.doc_type), to: '/dokumen' })
      for (const row of committees.data ?? []) out.push({ kind: t('nav.committees', lang), label: String(row.name), sub: '', to: '/kepanitiaan' })
      for (const row of years.data ?? []) out.push({ kind: t('nav.years', lang), label: String(row.label), sub: '', to: '/tahun-pelajaran' })
      setResults(out.slice(0, 16))
      setOpen(true)
    }, 300)
    return () => { if (timer.current) window.clearTimeout(timer.current) }
  }, [query, lang])

  return (
    <div className="relative w-full max-w-lg">
      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 180)}
        placeholder={t('common.search', lang)}
        className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm focus:border-primary focus:bg-white focus:outline-none"
      />
      {open && results.length > 0 && (
        <div className="absolute left-0 right-0 top-12 z-50 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
          {results.map((r, i) => (
            <button key={`${r.kind}-${i}`} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-50" onMouseDown={() => { navigate(r.to); setOpen(false); setQuery('') }}>
              <span className="truncate text-sm text-slate-800">{r.label}</span>
              <span className="shrink-0 text-xs text-slate-400">{r.kind}{r.sub ? ` · ${r.sub}` : ''}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { lang } = useSettings()
  const { profile, roles, signOut } = useAuth()
  return (
    <div className="flex h-full flex-col bg-primary text-white">
      <Link to="/" onClick={onNavigate} className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-sm font-black text-primary">S45</div>
        <div className="min-w-0">
          <p className="truncate text-lg font-bold leading-none tracking-wide">SIPROKS</p>
          <p className="mt-1 truncate text-[10px] uppercase tracking-wider text-blue-200">SMP 45.3 Kedungpring</p>
        </div>
      </Link>
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Navigasi utama">
        {groups.map((group) => {
          const visible = group.items.filter((item) => !item.roles || item.roles.some((r) => roles.includes(r)))
          if (!visible.length) return null
          return (
            <div key={group.groupKey} className="mb-4">
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-blue-300/70">{t(group.groupKey, lang)}</p>
              <div className="space-y-0.5">
                {visible.map(({ to, labelKey, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    onClick={onNavigate}
                    className={({ isActive }) => cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition-colors',
                      isActive ? 'bg-white/15 font-semibold text-white' : 'text-blue-100 hover:bg-white/10 hover:text-white',
                    )}
                  >
                    <Icon size={17} className="shrink-0" />
                    <span className="truncate">{t(labelKey, lang)}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          )
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="mb-2 flex items-center gap-3 rounded-lg px-2 py-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-bold">{initials(profile?.full_name)}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium">{profile?.full_name || 'Pengguna'}</p>
            <p className="truncate text-[10px] text-blue-200">{roles.map((r) => t(`role.${r}`, lang)).join(', ') || '—'}</p>
          </div>
          <button onClick={() => void signOut()} className="rounded-md p-1.5 text-blue-200 hover:bg-white/10 hover:text-white" title={t('common.signOut', lang)} aria-label={t('common.signOut', lang)}>
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}

export function AppShell() {
  const { lang, setLang, academicYears, activeYearId, setActiveYearId, semesters, semesterId, setSemesterId } = useSettings()
  const { connectionError } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] lg:block">
        <SidebarContent />
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-slate-950/50" onClick={() => setMobileOpen(false)} aria-label="Tutup menu" />
          <aside className="absolute inset-y-0 left-0 w-[270px] shadow-2xl">
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}
      <div className="lg:pl-[260px]">
        <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 lg:px-7">
            <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Buka menu">
              <Menu size={20} />
            </button>
            <div className="order-3 w-full sm:order-none sm:w-auto sm:flex-1"><GlobalSearch /></div>
            <div className="ml-auto flex items-center gap-2">
              <select value={activeYearId ?? ''} onChange={(e) => setActiveYearId(e.target.value || null)} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700" aria-label={t('common.year', lang)}>
                <option value="">{t('common.allYears', lang)}</option>
                {academicYears.map((y) => <option key={y.id} value={y.id}>{y.label}{y.is_current ? ' •' : ''}</option>)}
              </select>
              <select value={semesterId ?? ''} onChange={(e) => setSemesterId(e.target.value || null)} className="hidden h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 sm:block" aria-label={t('common.semester', lang)}>
                <option value="">{t('common.semester', lang)}</option>
                {semesters.map((s) => <option key={s.id} value={s.id}>{s.label ?? s.name}</option>)}
              </select>
              <button onClick={() => setLang(lang === 'id' ? 'en' : 'id')} className="flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-2 text-xs font-semibold text-slate-600 hover:bg-slate-50" title={t('common.language', lang)}>
                <Languages size={14} /> {lang.toUpperCase()}
              </button>
            </div>
          </div>
          {connectionError && (
            <div className="flex items-center gap-2 border-t border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-800 lg:px-7">
              <span className="font-semibold">Supabase:</span> {connectionError}
            </div>
          )}
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-7 lg:py-8">
          <Suspense fallback={<div className="flex min-h-[50vh] items-center justify-center"><Spinner /></div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}

export function ModulePlaceholder({ titleKey, phase, children }: { titleKey: string; phase: string; children?: ReactNode }) {
  const { lang } = useSettings()
  return (
    <div>
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-slate-900">{t(titleKey, lang)}</h1>
        <p className="mt-1 text-sm text-slate-500">{t('dash.subtitle', lang)}</p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-8">
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone="info">{t('module.phase', lang)} {phase}</Badge>
          <span className="text-sm text-slate-500">{t('module.ready', lang)}</span>
        </div>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </div>
  )
}

export { Select, Button, ChevronDown, X, toast }
