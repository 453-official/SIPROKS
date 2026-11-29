import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Printer, Save } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useSettings } from '@/contexts/SettingsContext'
import { Button, Card, CardBody, DataTable, Dialog, DialogContent, DialogTrigger, Field, Input, PageHeader, Select, Textarea } from '@/components/ui'
import { t } from '@/lib/i18n'
import { formatDate, formatMoney, number, translateStatus } from '@/lib/utils'
import type { Activity } from '@/lib/types'

type ReportType =
  | 'laporan_kegiatan' | 'lpj' | 'semester' | 'bulanan' | 'bidang'
  | 'tahunan' | 'perbandingan' | 'evaluasi' | 'keuangan' | 'kepanitiaan' | 'dokumentasi' | 'prestasi'

const TYPES: { value: ReportType; id: string; en: string; saved?: boolean }[] = [
  { value: 'laporan_kegiatan', id: 'Laporan kegiatan', en: 'Activity report', saved: true },
  { value: 'lpj', id: 'LPJ', en: 'Accountability report', saved: true },
  { value: 'semester', id: 'Laporan semester', en: 'Semester report', saved: true },
  { value: 'bulanan', id: 'Laporan bulanan', en: 'Monthly report', saved: true },
  { value: 'bidang', id: 'Laporan bidang', en: 'Sector report', saved: true },
  { value: 'tahunan', id: 'Laporan tahunan', en: 'Annual report' },
  { value: 'perbandingan', id: 'Perbandingan antar-tahun', en: 'Year-on-year comparison' },
  { value: 'evaluasi', id: 'Laporan evaluasi', en: 'Evaluation report' },
  { value: 'keuangan', id: 'Laporan keuangan', en: 'Finance report' },
  { value: 'kepanitiaan', id: 'Laporan kepanitiaan', en: 'Committee report' },
  { value: 'dokumentasi', id: 'Laporan dokumentasi', en: 'Documentation report' },
  { value: 'prestasi', id: 'Laporan prestasi', en: 'Achievement report' },
]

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

interface SavedReport {
  id: string
  activity_id: string
  title: string
  report_type: string
  status: string
  content: unknown
  constraints: string | null
  recommendations: string | null
  created_at: string
}

const emptySummary: Summary = {
  programs: 0, activities: 0, activities_done: 0, planned_total: 0,
  realized_total: 0, evaluations: 0, avg_achievement: 0, reports: 0,
}

function Paper({ title, yearLabel, children }: { title: string; yearLabel: string; children: ReactNode }) {
  return (
    <div className="document-paper mx-auto max-w-[210mm] bg-white p-10 text-slate-900 shadow-lg">
      <div className="mb-6 border-b-2 border-slate-900 pb-4 text-center">
        <p className="text-xs uppercase tracking-widest">SMP EMPAT LIMA 3 KEDUNGPRING</p>
        <h2 className="mt-2 text-xl font-bold">{title}</h2>
        <p className="mt-1 text-sm text-slate-600">{yearLabel}</p>
      </div>
      {children}
      <div className="mt-10 grid grid-cols-2 gap-8 text-center text-sm">
        <div><p className="mb-12">Kepala Sekolah</p><p className="border-t border-slate-400 pt-2">(&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)</p></div>
        <div><p className="mb-12">Sekretaris</p><p className="border-t border-slate-400 pt-2">(&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)</p></div>
      </div>
    </div>
  )
}

function Lines({ rows }: { rows: (string | null | undefined)[] }) {
  return (
    <ul className="list-decimal space-y-1 pl-5 text-sm leading-relaxed">
      {rows.filter(Boolean).map((row, i) => <li key={i}>{row}</li>)}
    </ul>
  )
}

export default function Reports() {
  const { lang, academicYears, activeYearId, activeYear } = useSettings()
  const [yearId, setYearId] = useState(activeYearId ?? '')
  const [compareId, setCompareId] = useState('')
  const [type, setType] = useState<ReportType>('tahunan')
  const [summary, setSummary] = useState<Summary>(emptySummary)
  const [compareSummary, setCompareSummary] = useState<Summary>(emptySummary)
  const [activities, setActivities] = useState<Activity[]>([])
  const [saved, setSaved] = useState<SavedReport[]>([])
  const [selected, setSelected] = useState<SavedReport | null>(null)
  const [evaluations, setEvaluations] = useState<{ activity_id: string | null; name: string; achievement: number | null; target: string | null; realization: string | null }[]>([])
  const [committees, setCommittees] = useState<{ name: string; status: string }[]>([])
  const [docCounts, setDocCounts] = useState({ photos: 0, documents: 0 })
  const [achievements, setAchievements] = useState<{ name: string; level: string | null; rank: string | null; awarded_at: string | null }[]>([])
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ activity_id: '', title: '', content: '', status: 'Draft' })

  const yearLabel = (id: string) => academicYears.find((y) => y.id === id)?.label ?? '—'
  const currentLabel = yearLabel(yearId) || activeYear?.label || '—'

  useEffect(() => { setYearId(activeYearId ?? '') }, [activeYearId])
  useEffect(() => {
    if (!compareId && academicYears.length > 1) {
      const sorted = [...academicYears].sort((a, b) => b.start_year - a.start_year)
      setCompareId(sorted[1]?.id ?? academicYears[0].id)
    }
  }, [academicYears, compareId])

  useEffect(() => {
    let active = true
    async function load() {
      if (!yearId) return
      const [sumRes, actRes] = await Promise.all([
        supabase.rpc('siproks_stage8_summary', { p_academic_year: yearId }),
        supabase.from('activities').select('*').eq('academic_year_id', yearId).order('name'),
      ])
      if (sumRes.error) toast.error(sumRes.error.message)
      const acts = (actRes.data ?? []) as Activity[]
      const ids = acts.map((a) => a.id)
      const [reportsRes, evalsRes, committeesRes, photosRes, docsRes, achRes] = await Promise.all([
        ids.length ? supabase.from('activity_reports').select('*').in('activity_id', ids).order('created_at', { ascending: false }) : Promise.resolve({ data: [] }),
        ids.length ? supabase.from('evaluations').select('activity_id,name,achievement,target,realization').in('activity_id', ids) : Promise.resolve({ data: [] }),
        ids.length ? supabase.from('committees').select('name,status').in('activity_id', ids) : Promise.resolve({ data: [] }),
        ids.length ? supabase.from('activity_photos').select('id').in('activity_id', ids) : Promise.resolve({ data: [] }),
        ids.length ? supabase.from('activity_documents').select('id').in('activity_id', ids) : Promise.resolve({ data: [] }),
        ids.length ? supabase.from('achievements').select('name,level,rank,awarded_at').in('activity_id', ids) : Promise.resolve({ data: [] }),
      ])
      if (active) {
        setSummary((sumRes.data as unknown as Summary) ?? emptySummary)
        setActivities(acts)
        setSaved((reportsRes.data ?? []) as SavedReport[])
        setEvaluations((evalsRes.data ?? []) as typeof evaluations)
        setCommittees((committeesRes.data ?? []) as typeof committees)
        setDocCounts({ photos: photosRes.data?.length ?? 0, documents: docsRes.data?.length ?? 0 })
        setAchievements((achRes.data ?? []) as typeof achievements)
        setForm((f) => ({ ...f, activity_id: f.activity_id && ids.includes(f.activity_id) ? f.activity_id : ids[0] ?? '' }))
      }
    }
    void load()
    return () => { active = false }
  }, [yearId])

  useEffect(() => {
    let active = true
    async function load() {
      if (!compareId || compareId === yearId) { if (active) setCompareSummary(emptySummary); return }
      const { data, error } = await supabase.rpc('siproks_stage8_summary', { p_academic_year: compareId })
      if (error) toast.error(error.message)
      if (active) setCompareSummary((data as unknown as Summary) ?? emptySummary)
    }
    void load()
    return () => { active = false }
  }, [compareId, yearId])

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!form.activity_id || !form.title) return
    setBusy(true)
    const userId = (await supabase.auth.getUser()).data.user?.id ?? null
    const { error } = await supabase.from('activity_reports').insert({
      activity_id: form.activity_id,
      report_type: type,
      title: form.title,
      content: form.content.split('\n').map((line) => line.trim()).filter(Boolean),
      status: form.status,
      created_by: userId,
    })
    setBusy(false)
    if (error) { toast.error(error.message); return }
    toast.success(t('common.success', lang))
    setForm({ ...form, title: '', content: '' })
    setOpen(false)
    const { data } = await supabase.from('activity_reports').select('*').in('activity_id', activities.map((a) => a.id)).order('created_at', { ascending: false })
    setSaved((data ?? []) as SavedReport[])
  }

  const isSavedType = Boolean(TYPES.find((item) => item.value === type)?.saved)
  const typeLabel = TYPES.find((item) => item.value === type)!
  const paperTitle = lang === 'id' ? typeLabel.id : typeLabel.en

  const metricRows: [string, keyof Summary][] = [
    [lang === 'id' ? 'Program kerja' : 'Work programs', 'programs'],
    [lang === 'id' ? 'Kegiatan' : 'Activities', 'activities'],
    [t('mon.done', lang), 'activities_done'],
    [t('fin.planned', lang), 'planned_total'],
    [t('fin.realized', lang), 'realized_total'],
    [t('ev.achievement', lang), 'avg_achievement'],
    [t('ev.title', lang), 'evaluations'],
    [t('rep.saved', lang), 'reports'],
  ]

  return (
    <div>
      <PageHeader
        title={t('rep.title', lang)}
        subtitle={t('rep.subtitle', lang)}
        actions={
          <Button variant="secondary" onClick={() => window.print()}><Printer size={15} />{t('rep.print', lang)}</Button>
        }
      />

      <Card className="mb-5 no-print">
        <CardBody>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label={t('rep.type', lang)}>
              <Select value={type} onChange={(e) => { setType(e.target.value as ReportType); setSelected(null) }}>
                {TYPES.map((item) => <option key={item.value} value={item.value}>{lang === 'id' ? item.id : item.en}</option>)}
              </Select>
            </Field>
            <Field label={t('rep.year', lang)}>
              <Select value={yearId} onChange={(e) => setYearId(e.target.value)}>
                {academicYears.map((y) => <option key={y.id} value={y.id}>{y.label}</option>)}
              </Select>
            </Field>
            {type === 'perbandingan' && (
              <Field label={t('rep.secondYear', lang)}>
                <Select value={compareId} onChange={(e) => setCompareId(e.target.value)}>
                  {academicYears.map((y) => <option key={y.id} value={y.id}>{y.label}</option>)}
                </Select>
              </Field>
            )}
          </div>
        </CardBody>
      </Card>

      {type === 'perbandingan' ? (
        <Paper title={paperTitle} yearLabel={`${yearLabel(yearId)} vs ${yearLabel(compareId)}`}>
          <DataTable headers={[lang === 'id' ? 'Indikator' : 'Indicator', yearLabel(yearId), yearLabel(compareId), lang === 'id' ? 'Selisih' : 'Difference']}>
            {metricRows.map(([label, key]) => {
              const first = Number(summary[key] ?? 0)
              const second = Number(compareSummary[key] ?? 0)
              const diff = first - second
              const fmt = (v: number) => key === 'planned_total' || key === 'realized_total' ? formatMoney(v, lang) : number(v)
              return (
                <tr key={key}>
                  <td className="px-4 py-2 text-sm">{label}</td>
                  <td className="px-4 py-2 text-sm tabular-nums">{fmt(first)}</td>
                  <td className="px-4 py-2 text-sm tabular-nums">{fmt(second)}</td>
                  <td className="px-4 py-2 text-sm font-semibold tabular-nums">{diff > 0 ? `+${fmt(diff)}` : fmt(diff)}</td>
                </tr>
              )
            })}
          </DataTable>
          <p className="mt-5 text-xs leading-relaxed text-slate-500">
            {lang === 'id'
              ? 'Perbandingan dihitung dari data yang tersimpan di database pada saat laporan dicetak. Tahun dengan data kosong tetap ditampilkan sebagai nol.'
              : 'Comparison is computed from database records at the time of printing. Years without data are shown as zero.'}
          </p>
        </Paper>
      ) : type === 'tahunan' ? (
        <Paper title={paperTitle} yearLabel={currentLabel}>
          <h3 className="mb-2 text-base font-semibold">{lang === 'id' ? 'Ringkasan tahun pelajaran' : 'Academic year summary'}</h3>
          <Lines rows={metricRows.map(([label, key]) => {
            const value = summary[key]
            const display = key === 'planned_total' || key === 'realized_total' ? formatMoney(Number(value ?? 0), lang) : key === 'avg_achievement' ? `${value ?? 0}%` : number(Number(value ?? 0))
            return `${label}: ${display}`
          })} />
          <h3 className="mb-2 mt-6 text-base font-semibold">{lang === 'id' ? 'Kegiatan' : 'Activities'}</h3>
          <DataTable headers={[lang === 'id' ? 'Kegiatan' : 'Activity', t('common.status', lang), t('ev.achievement', lang)]}>
            {activities.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-2 text-sm">{a.name}</td>
                <td className="px-4 py-2 text-sm">{translateStatus(a.status, lang)}</td>
                <td className="px-4 py-2 text-sm tabular-nums">
                  {(() => {
                    const values = evaluations.filter((e) => e.activity_id === a.id && e.achievement != null).map((e) => Number(e.achievement))
                    return values.length ? `${Math.round(values.reduce((s, v) => s + v, 0) / values.length)}%` : '—'
                  })()}
                </td>
              </tr>
            ))}
          </DataTable>
        </Paper>
      ) : type === 'evaluasi' ? (
        <Paper title={paperTitle} yearLabel={currentLabel}>
          <h3 className="mb-2 text-base font-semibold">{lang === 'id' ? 'Hasil evaluasi kegiatan' : 'Activity evaluation results'}</h3>
          {evaluations.length === 0 ? <p className="text-sm text-slate-500">{t('common.noData', lang)}</p> : (
            <DataTable headers={[t('common.name', lang), t('ev.target', lang), t('ev.realization', lang), t('ev.achievement', lang)]}>
              {evaluations.map((e, i) => <tr key={i}><td className="px-4 py-2 text-sm">{e.name}</td><td className="px-4 py-2 text-sm">{e.target ?? '—'}</td><td className="px-4 py-2 text-sm">{e.realization ?? '—'}</td><td className="px-4 py-2 text-sm tabular-nums">{e.achievement == null ? '—' : `${e.achievement}%`}</td></tr>)}
            </DataTable>
          )}
          <p className="mt-5 text-sm">{lang === 'id' ? 'Rata-rata capaian' : 'Average achievement'}: <strong>{summary.avg_achievement}%</strong></p>
        </Paper>
      ) : type === 'keuangan' ? (
        <Paper title={paperTitle} yearLabel={currentLabel}>
          <DataTable headers={[lang === 'id' ? 'Keterangan' : 'Description', lang === 'id' ? 'Jumlah' : 'Amount']}>
            <tr><td className="px-4 py-2 text-sm">{t('fin.planned', lang)}</td><td className="px-4 py-2 text-sm tabular-nums">{formatMoney(summary.planned_total, lang)}</td></tr>
            <tr><td className="px-4 py-2 text-sm">{t('fin.realized', lang)}</td><td className="px-4 py-2 text-sm tabular-nums">{formatMoney(summary.realized_total, lang)}</td></tr>
            <tr><td className="px-4 py-2 text-sm font-semibold">{t('fin.difference', lang)}</td><td className="px-4 py-2 text-sm font-semibold tabular-nums">{formatMoney(Number(summary.realized_total ?? 0) - Number(summary.planned_total ?? 0), lang)}</td></tr>
          </DataTable>
          <h3 className="mb-2 mt-6 text-base font-semibold">{lang === 'id' ? 'Realisasi per kegiatan' : 'Realization per activity'}</h3>
          <DataTable headers={[lang === 'id' ? 'Kegiatan' : 'Activity', t('common.status', lang)]}>
            {activities.map((a) => <tr key={a.id}><td className="px-4 py-2 text-sm">{a.name}</td><td className="px-4 py-2 text-sm">{translateStatus(a.status, lang)}</td></tr>)}
          </DataTable>
        </Paper>
      ) : type === 'kepanitiaan' ? (
        <Paper title={paperTitle} yearLabel={currentLabel}>
          <DataTable headers={[lang === 'id' ? 'Panitia' : 'Committee', t('common.status', lang)]}>
            {committees.map((c, i) => <tr key={i}><td className="px-4 py-2 text-sm">{c.name}</td><td className="px-4 py-2 text-sm">{c.status}</td></tr>)}
            {committees.length === 0 && <tr><td colSpan={2} className="px-4 py-6 text-center text-sm text-slate-400">{t('common.noData', lang)}</td></tr>}
          </DataTable>
        </Paper>
      ) : type === 'dokumentasi' ? (
        <Paper title={paperTitle} yearLabel={currentLabel}>
          <Lines rows={[
            `${lang === 'id' ? 'Jumlah foto kegiatan' : 'Activity photos'}: ${docCounts.photos}`,
            `${lang === 'id' ? 'Jumlah lampiran dokumen' : 'Document attachments'}: ${docCounts.documents}`,
            `${lang === 'id' ? 'Jumlah kegiatan' : 'Activities'}: ${summary.activities}`,
          ]} />
        </Paper>
      ) : type === 'prestasi' ? (
        <Paper title={paperTitle} yearLabel={currentLabel}>
          <DataTable headers={[lang === 'id' ? 'Prestasi' : 'Achievement', lang === 'id' ? 'Tingkat' : 'Level', lang === 'id' ? 'Peringkat' : 'Rank', t('common.date', lang)]}>
            {achievements.map((a, i) => <tr key={i}><td className="px-4 py-2 text-sm">{a.name}</td><td className="px-4 py-2 text-sm">{a.level ?? '—'}</td><td className="px-4 py-2 text-sm">{a.rank ?? '—'}</td><td className="px-4 py-2 text-sm">{formatDate(a.awarded_at, lang)}</td></tr>)}
            {achievements.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-sm text-slate-400">{t('common.noData', lang)}</td></tr>}
          </DataTable>
        </Paper>
      ) : selected ? (
        <Paper title={selected.title} yearLabel={yearLabel(yearId)}>
          <p className="mb-4 text-xs text-slate-500">{translateStatus(selected.status, lang)} · {formatDate(selected.created_at, lang)}</p>
          <Lines rows={(Array.isArray(selected.content) ? selected.content : []).map((line) => String(line))} />
          {selected.constraints && <p className="mt-4 text-sm"><strong>{t('ev.constraints', lang)}:</strong> {selected.constraints}</p>}
          {selected.recommendations && <p className="mt-2 text-sm"><strong>{t('ev.recommendation', lang)}:</strong> {selected.recommendations}</p>}
        </Paper>
      ) : (
        <Paper title={paperTitle} yearLabel={currentLabel}>
          <p className="text-sm text-slate-500">{lang === 'id' ? 'Pilih laporan tersimpan di bawah untuk dicetak, atau simpan laporan baru.' : 'Select a saved report below to print, or save a new one.'}</p>
        </Paper>
      )}

      {isSavedType && (
        <Card className="mt-5 no-print">
          <CardBody>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-800">{t('rep.saved', lang)}</h3>
              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild><Button size="sm" disabled={!activities.length}><Save size={14} />{t('rep.add', lang)}</Button></DialogTrigger>
                <DialogContent title={t('rep.add', lang)} className="w-[min(96vw,680px)]">
                  <form onSubmit={save} className="space-y-3">
                    <Field label={lang === 'id' ? 'Kegiatan' : 'Activity'}>
                      <Select value={form.activity_id} onChange={(e) => setForm({ ...form, activity_id: e.target.value })}>
                        {activities.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                      </Select>
                    </Field>
                    <Field label={t('common.name', lang)}><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
                    <Field label={t('rep.content', lang)}><Textarea rows={6} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></Field>
                    <Field label={t('common.status', lang)}>
                      <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                        {['Draft', 'Diajukan', 'Disetujui', 'Diterbitkan', 'Diarsipkan'].map((s) => <option key={s} value={s}>{translateStatus(s, lang)}</option>)}
                      </Select>
                    </Field>
                    <Button type="submit" disabled={busy}>{busy ? '…' : t('common.save', lang)}</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            {saved.filter((r) => r.report_type === type).length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : (
              <DataTable headers={[t('common.name', lang), t('common.status', lang), t('common.date', lang), '']}>
                {saved.filter((r) => r.report_type === type).map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2 text-sm">{r.title}</td>
                    <td className="px-4 py-2 text-sm">{translateStatus(r.status, lang)}</td>
                    <td className="px-4 py-2 text-xs">{formatDate(r.created_at, lang)}</td>
                    <td className="px-4 py-2"><Button size="sm" variant="ghost" onClick={() => setSelected(r)}>{lang === 'id' ? 'Lihat' : 'View'}</Button></td>
                  </tr>
                ))}
              </DataTable>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  )
}
