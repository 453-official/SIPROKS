import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useSettings } from '@/contexts/SettingsContext'
import { Badge, Card, CardBody, DataTable, EmptyState, PageHeader, Select, StatCard } from '@/components/ui'
import { t } from '@/lib/i18n'
import { formatMoney, statusTone, translateStatus } from '@/lib/utils'
import type { Activity, Budget, WorkProgram } from '@/lib/types'

export default function Budgets() {
  const { lang, academicYears, activeYearId } = useSettings()
  const [yearId, setYearId] = useState(activeYearId ?? '')
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [programs, setPrograms] = useState<WorkProgram[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => { setYearId(activeYearId ?? '') }, [activeYearId])

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      let query = supabase.from('budgets').select('*')
      if (yearId) query = query.eq('academic_year_id', yearId)
      const [b, a, p] = await Promise.all([
        query.order('created_at', { ascending: false }).limit(500),
        supabase.from('activities').select('id,name'),
        supabase.from('work_programs').select('id,name'),
      ])
      const list = (b.data ?? []) as Budget[]
      const ids = list.map((item) => item.id)
      let txCount: Record<string, number> = {}
      if (ids.length) {
        const { data: transactions } = await supabase.from('transactions').select('budget_id').in('budget_id', ids)
        for (const row of transactions ?? []) {
          const key = String((row as { budget_id: string }).budget_id)
          txCount[key] = (txCount[key] ?? 0) + 1
        }
      }
      if (active) {
        setBudgets(list)
        setActivities((a.data ?? []) as Activity[])
        setPrograms((p.data ?? []) as WorkProgram[])
        setCounts(txCount)
        setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [yearId])

  const totals = useMemo(() => budgets.reduce((acc, b) => {
    acc.planned += Number(b.planned_total ?? 0)
    acc.realized += Number(b.realized_total ?? 0)
    return acc
  }, { planned: 0, realized: 0 }), [budgets])

  const difference = totals.realized - totals.planned

  return (
    <div>
      <PageHeader
        title={t('fin.budgetList', lang)}
        subtitle={lang === 'id'
          ? 'RAB kegiatan, realisasi, dan selisih dihitung otomatis dari transaksi.'
          : 'Activity budgets, realization, and variance are calculated automatically from transactions.'}
        actions={
          <Select className="h-9 w-56" value={yearId} onChange={(e) => setYearId(e.target.value)} aria-label={t('common.year', lang)}>
            <option value="">{t('common.allYears', lang)}</option>
            {academicYears.map((y) => <option key={y.id} value={y.id}>{y.label}</option>)}
          </Select>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard label={t('fin.planned', lang)} value={formatMoney(totals.planned, lang)} />
        <StatCard label={t('fin.realized', lang)} value={formatMoney(totals.realized, lang)} tone="accent" />
        <StatCard label={t('fin.difference', lang)} value={formatMoney(difference, lang)} tone={difference > totals.planned ? 'accent' : 'muted'} />
      </div>

      <Card>
        <CardBody>
          {loading ? <p className="text-sm text-slate-400">{t('common.loading', lang)}</p> : budgets.length === 0 ? (
            <EmptyState
              title={t('common.noData', lang)}
              description={lang === 'id' ? 'RAB dibuat dari tab Anggaran pada detail kegiatan.' : 'Budgets are created from the Budget tab inside an activity.'}
            />
          ) : (
            <DataTable headers={[
              t('common.name', lang), t('fin.activity', lang), t('program.funding', lang),
              t('fin.planned', lang), t('fin.realized', lang), t('fin.difference', lang),
              t('fin.transactions', lang), t('common.status', lang), '',
            ]}>
              {budgets.map((b) => {
                const activity = activities.find((a) => a.id === b.activity_id)
                const program = programs.find((p) => p.id === b.program_id)
                const diff = Number(b.realized_total ?? 0) - Number(b.planned_total ?? 0)
                return (
                  <tr key={b.id}>
                    <td className="px-4 py-2 text-sm font-medium text-slate-800">{b.title}</td>
                    <td className="px-4 py-2 text-sm text-slate-600">{activity?.name ?? program?.name ?? '—'}</td>
                    <td className="px-4 py-2 text-xs text-slate-500">{b.funding_source ?? '—'}</td>
                    <td className="px-4 py-2 text-sm tabular-nums">{formatMoney(b.planned_total, lang)}</td>
                    <td className="px-4 py-2 text-sm tabular-nums text-accent">{formatMoney(b.realized_total, lang)}</td>
                    <td className={`px-4 py-2 text-sm font-semibold tabular-nums ${diff > 0 ? 'text-amber-600' : 'text-slate-600'}`}>{formatMoney(diff, lang)}</td>
                    <td className="px-4 py-2 text-xs text-slate-500">{counts[b.id] ?? 0}</td>
                    <td className="px-4 py-2"><Badge tone={statusTone(b.status)}>{translateStatus(b.status, lang)}</Badge></td>
                    <td className="px-4 py-2">
                      {activity ? (
                        <Link to={`/kegiatan/${activity.id}?tab=budget`} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                          {t('fin.openActivity', lang)} <ExternalLink size={12} />
                        </Link>
                      ) : program ? (
                        <Link to={`/program-kerja/${program.id}`} className="text-xs font-semibold text-primary hover:underline">{t('common.detail', lang)}</Link>
                      ) : '—'}
                    </td>
                  </tr>
                )
              })}
            </DataTable>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
