import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useSettings } from '@/contexts/SettingsContext'
import { Button, Card, CardBody, DataTable, Dialog, DialogContent, DialogTrigger, Field, Input, PageHeader, Select, Textarea } from '@/components/ui'
import { t } from '@/lib/i18n'
import type { Activity, Evaluation as EvaluationRow } from '@/lib/types'

type EvalForm = {
  activity_id: string
  name: string
  indicator: string
  target: string
  realization: string
  achievement: string
  constraints: string
  solution: string
  participant_feedback: string
  committee_feedback: string
  budget_feedback: string
  recommendation: string
}

const emptyForm: EvalForm = {
  activity_id: '', name: '', indicator: '', target: '', realization: '', achievement: '',
  constraints: '', solution: '', participant_feedback: '', committee_feedback: '', budget_feedback: '', recommendation: '',
}

export default function Evaluation() {
  const { lang, academicYears, activeYearId } = useSettings()
  const [yearId, setYearId] = useState(activeYearId ?? '')
  const [activities, setActivities] = useState<Activity[]>([])
  const [rows, setRows] = useState<EvaluationRow[]>([])
  const [form, setForm] = useState<EvalForm>(emptyForm)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => { setYearId(activeYearId ?? '') }, [activeYearId])

  useEffect(() => {
    let active = true
    async function load() {
      if (!yearId) { setActivities([]); setRows([]); return }
      const { data: acts, error } = await supabase.from('activities')
        .select('*').eq('academic_year_id', yearId).order('name')
      if (error) toast.error(error.message)
      const list = (acts ?? []) as Activity[]
      const ids = list.map((a) => a.id)
      const { data: evs } = ids.length
        ? await supabase.from('evaluations').select('*').in('activity_id', ids).order('name')
        : { data: [] }
      if (active) {
        setActivities(list)
        setRows((evs ?? []) as EvaluationRow[])
        setForm((f) => ({ ...f, activity_id: f.activity_id && ids.includes(f.activity_id) ? f.activity_id : ids[0] ?? '' }))
      }
    }
    void load()
    return () => { active = false }
  }, [yearId])

  const activityName = (id: string | null) => activities.find((a) => a.id === id)?.name ?? '—'

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!form.activity_id || !form.name) return
    setBusy(true)
    const userId = (await supabase.auth.getUser()).data.user?.id ?? null
    const { error } = await supabase.from('evaluations').insert({
      activity_id: form.activity_id,
      name: form.name,
      indicator: form.indicator || null,
      target: form.target || null,
      realization: form.realization || null,
      achievement: form.achievement ? Number(form.achievement) : null,
      constraints: form.constraints || null,
      solution: form.solution || null,
      participant_feedback: form.participant_feedback || null,
      committee_feedback: form.committee_feedback || null,
      budget_feedback: form.budget_feedback || null,
      recommendation: form.recommendation || null,
      evaluated_by: userId,
    })
    setBusy(false)
    if (error) { toast.error(error.message); return }
    toast.success(t('common.success', lang))
    setForm({ ...emptyForm, activity_id: form.activity_id })
    setOpen(false)
    // reload by toggling year dependency through a lightweight refetch
    const { data: evs } = await supabase.from('evaluations').select('*').in('activity_id', activities.map((a) => a.id)).order('name')
    setRows((evs ?? []) as EvaluationRow[])
  }

  const update = (key: keyof EvalForm, value: string) => setForm((f) => ({ ...f, [key]: value }))

  return (
    <div>
      <PageHeader
        title={t('ev.title', lang)}
        subtitle={t('ev.subtitle', lang)}
        actions={
          <div className="flex flex-wrap gap-2">
            <Select className="h-9 w-56" value={yearId} onChange={(e) => setYearId(e.target.value)} aria-label={t('common.year', lang)}>
              {academicYears.map((y) => <option key={y.id} value={y.id}>{y.label}</option>)}
            </Select>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild><Button disabled={!activities.length}><Plus size={15} />{t('ev.add', lang)}</Button></DialogTrigger>
              <DialogContent title={t('ev.add', lang)} className="w-[min(96vw,760px)]">
                <form onSubmit={save} className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label={lang === 'id' ? 'Kegiatan' : 'Activity'} className="sm:col-span-2">
                      <Select required value={form.activity_id} onChange={(e) => update('activity_id', e.target.value)}>
                        {activities.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                      </Select>
                    </Field>
                    <Field label={t('common.name', lang)}><Input required value={form.name} onChange={(e) => update('name', e.target.value)} /></Field>
                    <Field label={t('ev.indicator', lang)}><Input value={form.indicator} onChange={(e) => update('indicator', e.target.value)} /></Field>
                    <Field label={t('ev.target', lang)}><Input value={form.target} onChange={(e) => update('target', e.target.value)} /></Field>
                    <Field label={t('ev.realization', lang)}><Input value={form.realization} onChange={(e) => update('realization', e.target.value)} /></Field>
                    <Field label={t('ev.achievement', lang)}><Input type="number" min={0} max={100} value={form.achievement} onChange={(e) => update('achievement', e.target.value)} placeholder="%" /></Field>
                    <Field label={t('ev.constraints', lang)}><Input value={form.constraints} onChange={(e) => update('constraints', e.target.value)} /></Field>
                    <Field label={t('ev.solution', lang)}><Input value={form.solution} onChange={(e) => update('solution', e.target.value)} /></Field>
                    <Field label={t('ev.participantFeedback', lang)}><Textarea rows={2} value={form.participant_feedback} onChange={(e) => update('participant_feedback', e.target.value)} /></Field>
                    <Field label={t('ev.committeeFeedback', lang)}><Textarea rows={2} value={form.committee_feedback} onChange={(e) => update('committee_feedback', e.target.value)} /></Field>
                    <Field label={t('ev.budgetFeedback', lang)}><Textarea rows={2} value={form.budget_feedback} onChange={(e) => update('budget_feedback', e.target.value)} /></Field>
                    <Field label={t('ev.recommendation', lang)}><Textarea rows={2} value={form.recommendation} onChange={(e) => update('recommendation', e.target.value)} /></Field>
                  </div>
                  <Button type="submit" disabled={busy}>{busy ? '…' : t('common.save', lang)}</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      <Card>
        <CardBody>
          {rows.length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : (
            <DataTable headers={[t('common.name', lang), lang === 'id' ? 'Kegiatan' : 'Activity', t('ev.indicator', lang), t('ev.target', lang), t('ev.realization', lang), t('ev.achievement', lang), t('ev.recommendation', lang)]}>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-2 text-sm font-medium text-slate-800">
                    {row.name}
                    {(row.constraints || row.solution) && <p className="text-xs text-slate-400">{[row.constraints, row.solution].filter(Boolean).join(' · ')}</p>}
                    {(row.participant_feedback || row.committee_feedback || row.budget_feedback) && (
                      <p className="text-xs text-slate-400">{[row.participant_feedback, row.committee_feedback, row.budget_feedback].filter(Boolean).join(' · ')}</p>
                    )}
                  </td>
                  <td className="px-4 py-2 text-xs text-slate-500">
                    {row.activity_id ? <Link to={`/kegiatan/${row.activity_id}?tab=evaluation`} className="hover:underline">{activityName(row.activity_id)}</Link> : '—'}
                  </td>
                  <td className="px-4 py-2 text-xs text-slate-500">{row.indicator ?? '—'}</td>
                  <td className="px-4 py-2 text-sm">{row.target ?? '—'}</td>
                  <td className="px-4 py-2 text-sm">{row.realization ?? '—'}</td>
                  <td className="px-4 py-2 text-sm font-semibold tabular-nums">{row.achievement == null ? '—' : `${row.achievement}%`}</td>
                  <td className="px-4 py-2 text-xs text-slate-500">{row.recommendation ?? '—'}</td>
                </tr>
              ))}
            </DataTable>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
