import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useSettings } from '@/contexts/SettingsContext'
import { Badge, Card, CardBody, DataTable, PageHeader, Select, StatCard } from '@/components/ui'
import { t } from '@/lib/i18n'
import { formatMoney, number, statusTone, translateStatus } from '@/lib/utils'

interface Summary {
  programs: number
  activities: number
  activities_done: number
  planned_total: number
  realized_total: number
  evaluations: number
  avg_achievement: number
  reports: number
}

interface Row {
  id: string
  name: string
  status: string
  target_count: number | null
  achievement: number | null
}

const emptySummary: Summary = {
  programs: 0, activities: 0, activities_done: 0, planned_total: 0,
  realized_total: 0, evaluations: 0, avg_achievement: 0, reports: 0,
}

export default function Monitoring() {
  const { lang, academicYears, activeYearId } = useSettings()
  const [yearId, setYearId] = useState(activeYearId ?? '')
  const [summary, setSummary] = useState<Summary>(emptySummary)
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { setYearId(activeYearId ?? '') }, [activeYearId])

  useEffect(() => {
    let active = true
    async function load() {
      if (!yearId) { setLoading(false); return }
      setLoading(true)
      setError(null)
      const [summaryRes, activitiesRes, evaluationsRes] = await Promise.all([
        supabase.rpc('siproks_stage8_summary', { p_academic_year: yearId }),
        supabase.from('activities').select('id,name,status,target_count').eq('academic_year_id', yearId).order('name'),
        supabase.from('evaluations').select('activity_id,achievement'),
      ])
      if (summaryRes.error) {
        setError(summaryRes.error.message)
        toast.error(summaryRes.error.message)
      }
      const byActivity = new Map<string, number[]>()
      for (const e of (evaluationsRes.data ?? [])) {
        if (!e.activity_id || e.achievement == null) continue
        const list = byActivity.get(e.activity_id) ?? []
        list.push(Number(e.achievement))
        byActivity.set(e.activity_id, list)
      }
      const data: Row[] = (activitiesRes.data ?? []).map((a) => {
        const values = byActivity.get(a.id) ?? []
        return {
          id: a.id, name: a.name, status: a.status, target_count: a.target_count,
          achievement: values.length ? Math.round(values.reduce((s, v) => s + v, 0) / values.length) : null,
        }
      })
      if (active) {
        setSummary((summaryRes.data as unknown as Summary) ?? emptySummary)
        setRows(data)
        setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [yearId])

  const progress = summary.activities ? Math.round((summary.activities_done / summary.activities) * 100) : 0

  return (
    <div>
      <PageHeader
        title={t('mon.title', lang)}
        subtitle={t('mon.subtitle', lang)}
        actions={
          <Select className="h-9 w-56" value={yearId} onChange={(e) => setYearId(e.target.value)} aria-label={t('common.year', lang)}>
            {academicYears.map((y) => <option key={y.id} value={y.id}>{y.label}</option>)}
          </Select>
        }
      />

      {error && <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{t('mon.noSummary', lang)} — {error}</p>}

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={lang === 'id' ? 'Program kerja' : 'Work programs'} value={number(summary.programs)} />
        <StatCard label={lang === 'id' ? 'Kegiatan' : 'Activities'} value={number(summary.activities)} tone="accent" />
        <StatCard label={t('mon.done', lang)} value={`${number(summary.activities_done)} / ${number(summary.activities)}`} hint={`${progress}%`} />
        <StatCard label={t('mon.avg', lang)} value={`${Number(summary.avg_achievement ?? 0)}%`} />
      </div>

      <Card className="mb-5">
        <CardBody>
          <p className="text-xs font-semibold uppercase text-slate-500">{t('mon.progress', lang)}</p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <StatCard label={t('fin.planned', lang)} value={formatMoney(summary.planned_total, lang)} />
            <StatCard label={t('fin.realized', lang)} value={formatMoney(summary.realized_total, lang)} tone="accent" />
            <StatCard label={t('rep.saved', lang)} value={number(summary.reports)} />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          {loading ? <p className="text-sm text-slate-400">{t('common.loading', lang)}</p> : rows.length === 0 ? (
            <p className="text-sm text-slate-400">{t('common.noData', lang)}</p>
          ) : (
            <DataTable headers={[lang === 'id' ? 'Kegiatan' : 'Activity', t('common.status', lang), lang === 'id' ? 'Target peserta' : 'Target participants', t('ev.achievement', lang), '']}>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-2 text-sm font-medium text-slate-800">{row.name}</td>
                  <td className="px-4 py-2"><Badge tone={statusTone(row.status)}>{translateStatus(row.status, lang)}</Badge></td>
                  <td className="px-4 py-2 text-sm tabular-nums">{number(row.target_count ?? 0)}</td>
                  <td className="px-4 py-2 text-sm tabular-nums">{row.achievement == null ? '—' : `${row.achievement}%`}</td>
                  <td className="px-4 py-2"><Link to={`/kegiatan/${row.id}?tab=evaluation`} className="text-xs font-semibold text-primary hover:underline">{t('common.edit', lang)} →</Link></td>
                </tr>
              ))}
            </DataTable>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
