import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, ClipboardList, FileText, Wallet } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useSettings } from '@/contexts/SettingsContext'
import { useAuth } from '@/contexts/AuthContext'
import { Badge, Card, CardBody, CardHeader, EmptyState, PageHeader, StatCard } from '@/components/ui'
import { t } from '@/lib/i18n'
import { cn, formatDate, formatMoney, number, statusTone, translateStatus } from '@/lib/utils'
import type { Activity, AuditEntry, Budget, Committee, GeneratedDocument, WorkProgram } from '@/lib/types'

interface Stats {
  programs: WorkProgram[]
  activities: Activity[]
  committees: Committee[]
  documents: GeneratedDocument[]
  budgets: Budget[]
  audit: AuditEntry[]
}

export default function Dashboard() {
  const { lang, activeYearId, semesterId } = useSettings()
  const { connectionError, preview } = useAuth()
  const [stats, setStats] = useState<Stats>({ programs: [], activities: [], committees: [], documents: [], budgets: [], audit: [] })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    async function load() {
      let programsQuery = supabase.from('work_programs').select('*').is('is_deleted', false)
      let activitiesQuery = supabase.from('activities').select('*').is('is_deleted', false)
      let budgetsQuery = supabase.from('budgets').select('*')
      if (activeYearId) {
        programsQuery = programsQuery.eq('academic_year_id', activeYearId)
        activitiesQuery = activitiesQuery.eq('academic_year_id', activeYearId)
        budgetsQuery = budgetsQuery.eq('academic_year_id', activeYearId)
      }
      if (semesterId) {
        programsQuery = programsQuery.eq('semester_id', semesterId)
        activitiesQuery = activitiesQuery.eq('semester_id', semesterId)
      }
      const [programs, activities, committees, documents, budgets, audit] = await Promise.all([
        programsQuery.order('created_at', { ascending: false }).limit(500),
        activitiesQuery.order('scheduled_at', { ascending: true }).limit(500),
        supabase.from('committees').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('generated_documents').select('*').order('created_at', { ascending: false }).limit(100),
        budgetsQuery.limit(300),
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(8),
      ])
      if (!alive) return
      setStats({
        programs: (programs.data ?? []) as WorkProgram[],
        activities: (activities.data ?? []) as Activity[],
        committees: (committees.data ?? []) as Committee[],
        documents: (documents.data ?? []) as GeneratedDocument[],
        budgets: (budgets.data ?? []) as Budget[],
        audit: (audit.data ?? []) as AuditEntry[],
      })
      setLoading(false)
    }
    void load()
    return () => { alive = false }
  }, [activeYearId, semesterId])

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  const inMonth = stats.activities.filter((a) => {
    if (!a.day_date && !a.scheduled_at) return false
    const d = new Date(a.day_date ?? a.scheduled_at ?? '')
    return d >= startOfMonth && d <= endOfMonth
  })
  const upcoming = stats.activities.filter((a) => {
    const d = new Date(a.day_date ?? a.scheduled_at ?? '')
    return d >= now && !['Selesai', 'Dilaporkan', 'Diarsipkan', 'Dibatalkan'].includes(a.status)
  }).slice(0, 6)
  const plannedTotal = stats.budgets.reduce((sum, b) => sum + Number(b.planned_total ?? 0), 0)
  const realizedTotal = stats.budgets.reduce((sum, b) => sum + Number(b.realized_total ?? 0), 0)
  const statusCounts = stats.programs.reduce<Record<string, number>>((acc, p) => {
    acc[p.status] = (acc[p.status] ?? 0) + 1
    return acc
  }, {})
  const statusEntries = Object.entries(statusCounts).sort((a, b) => b[1] - a[1])

  return (
    <div>
      <PageHeader
        title={t('dash.title', lang)}
        subtitle={t('dash.subtitle', lang)}
        badge={preview ? <Badge tone="warning">{lang === 'id' ? 'Mode pratinjau' : 'Preview mode'}</Badge> : undefined}
        actions={<Link to="/program-kerja" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">{t('nav.programs', lang)} <ArrowRight size={15} /></Link>}
      />
      {connectionError && <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{connectionError}</div>}
      {loading ? (
        <div className="py-16 text-center text-sm text-slate-400">{t('common.loading', lang)}</div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={t('dash.totalPrograms', lang)} value={number(stats.programs.length)} />
            <StatCard label={t('dash.activePrograms', lang)} value={number(stats.programs.filter((p) => ['Aktif', 'Sedang dilaksanakan'].includes(p.status)).length)} tone="accent" />
            <StatCard label={t('dash.donePrograms', lang)} value={number(stats.programs.filter((p) => ['Selesai', 'Diarsipkan'].includes(p.status)).length)} />
            <StatCard label={t('dash.pendingPrograms', lang)} value={number(stats.programs.filter((p) => ['Diajukan', 'Menunggu persetujuan', 'Ditunda'].includes(p.status)).length)} />
            <StatCard label={t('dash.activitiesMonth', lang)} value={number(inMonth.length)} />
            <StatCard label={t('dash.activeCommittees', lang)} value={number(stats.committees.filter((c) => ['Aktif', 'Dibentuk'].includes(c.status)).length)} />
            <StatCard label={t('dash.pendingDocs', lang)} value={number(stats.documents.filter((d) => ['Draft', 'Menunggu tanda tangan'].includes(d.status)).length)} />
            <StatCard label={t('dash.realization', lang)} value={formatMoney(realizedTotal, lang)} tone="accent" />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><CalendarDays size={16} className="text-primary" />{t('dash.upcoming', lang)}</h2>
                <Link to="/kegiatan" className="text-xs font-semibold text-primary hover:underline">{t('common.detail', lang)}</Link>
              </CardHeader>
              <CardBody className="p-0">
                {upcoming.length === 0 ? (
                  <div className="p-5"><EmptyState title={t('common.noData', lang)} description={lang === 'id' ? 'Jadwalkan kegiatan melalui modul Kegiatan.' : 'Schedule activities in the Activities module.'} /></div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {upcoming.map((a) => (
                      <Link key={a.id} to={`/kegiatan/${a.id}`} className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-slate-50">
                        <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg bg-blue-50 text-primary">
                          <span className="text-sm font-bold leading-none">{a.day_date ? new Date(a.day_date).getDate() : '—'}</span>
                          <span className="text-[9px] uppercase">{a.day_date ? new Date(a.day_date).toLocaleString(lang === 'id' ? 'id-ID' : 'en-GB', { month: 'short' }) : ''}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-800">{a.name}</p>
                          <p className="truncate text-xs text-slate-400">{a.place ?? '—'} · {a.responsible_person ?? '—'}</p>
                        </div>
                        <Badge tone={statusTone(a.status)}>{translateStatus(a.status, lang)}</Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader><h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><ClipboardList size={16} className="text-primary" />{t('dash.statusChart', lang)}</h2></CardHeader>
              <CardBody className="space-y-3">
                {statusEntries.length === 0 && <p className="text-sm text-slate-400">{t('common.noData', lang)}</p>}
                {statusEntries.map(([status, count]) => (
                  <div key={status}>
                    <div className="mb-1 flex justify-between text-xs"><span className="text-slate-600">{translateStatus(status, lang)}</span><span className="font-semibold tabular-nums text-slate-800">{count}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={cn('h-full rounded-full', statusTone(status) === 'success' ? 'bg-emerald-500' : statusTone(status) === 'warning' ? 'bg-amber-500' : statusTone(status) === 'error' ? 'bg-red-500' : 'bg-blue-500')} style={{ width: `${Math.round(count / Math.max(stats.programs.length, 1) * 100)}%` }} /></div>
                  </div>
                ))}
              </CardBody>
            </Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader><h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><FileText size={16} className="text-primary" />{lang === 'id' ? 'Dokumen terbaru' : 'Recent documents'}</h2></CardHeader>
              <CardBody className="p-0">
                {stats.documents.length === 0 ? <div className="p-5"><EmptyState title={t('common.noData', lang)} /></div> : (
                  <div className="divide-y divide-slate-100">
                    {stats.documents.slice(0, 5).map((d) => (
                      <Link key={d.id} to="/dokumen" className="flex items-center gap-3 px-5 py-3 text-sm hover:bg-slate-50">
                        <FileText size={16} className="text-slate-400" />
                        <span className="min-w-0 flex-1 truncate text-slate-700">{d.title}</span>
                        <span className="hidden text-xs text-slate-400 sm:block">{d.document_number ?? '—'}</span>
                        <Badge tone={statusTone(d.status)}>{translateStatus(d.status, lang)}</Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
            <Card>
              <CardHeader><h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Wallet size={16} className="text-primary" />{t('dash.budget', lang)}</h2></CardHeader>
              <CardBody>
                <p className="text-2xl font-bold tabular-nums text-slate-900">{formatMoney(plannedTotal, lang)}</p>
                <p className="mt-1 text-xs text-slate-400">{t('dash.realization', lang)}: {formatMoney(realizedTotal, lang)}</p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, plannedTotal ? realizedTotal / plannedTotal * 100 : 0)}%` }} /></div>
                <p className="mt-4 text-xs text-slate-400">{lang === 'id' ? 'Riwayat perubahan terakhir' : 'Latest audit entries'}</p>
                <div className="mt-2 space-y-1.5">
                  {stats.audit.slice(0, 3).map((a) => <p key={a.id} className="truncate text-[11px] text-slate-500">{a.action} · {a.entity_type} · {formatDate(a.created_at, lang)}</p>)}
                  {stats.audit.length === 0 && <p className="text-xs text-slate-400">—</p>}
                </div>
              </CardBody>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
