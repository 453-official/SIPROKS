import { useEffect, useState, type FormEvent } from 'react'
import { Copy, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useSettings } from '@/contexts/SettingsContext'
import { Badge, Button, Card, CardBody, CardHeader, DataTable as Table, Dialog, DialogContent, DialogTrigger, Field, Input, PageHeader } from '@/components/ui'
import { t } from '@/lib/i18n'
import { formatDate } from '@/lib/utils'
import type { AcademicYear, Activity, WorkProgram } from '@/lib/types'

type DupOption = 'all' | 'noBudget' | 'noPersonnel' | 'templateOnly' | 'withActivities' | 'schedule'

export default function AcademicYears() {
  const { lang, reloadYears, academicYears, activeYearId } = useSettings()
  const { hasRole } = useAuth()
  const canEdit = hasRole('administrator')
  const [newYear, setNewYear] = useState('')
  const [open, setOpen] = useState(false)
  const [source, setSource] = useState('')
  const [target, setTarget] = useState(activeYearId ?? '')
  const [option, setOption] = useState<DupOption>('all')
  const [busy, setBusy] = useState(false)

  const load = async () => { await reloadYears() }
  useEffect(() => { void load() }, [reloadYears])

  async function createYear(event: FormEvent) {
    event.preventDefault()
    const match = newYear.trim().match(/^(\d{4})\s*\/\s*(\d{4})$/)
    if (!match) { toast.error(lang === 'id' ? 'Format: 2028/2029' : 'Format: 2028/2029'); return }
    const start = Number(match[1]); const end = Number(match[2])
    const { error } = await supabase.from('academic_years').insert({
      label: `${start}/${end}`, start_year: start, end_year: end,
      status: 'planned', start_date: `${start}-07-01`, end_date: `${end}-06-30`,
    })
    if (error) toast.error(error.message)
    else { toast.success(t('common.success', lang)); setNewYear(''); void load() }
  }

  async function setStatus(id: string, status: AcademicYear['status']) {
    const { error } = await supabase.from('academic_years').update({
      status, is_current: status === 'active',
      archived_at: status === 'archived' ? new Date().toISOString() : null,
    }).eq('id', id)
    if (error) toast.error(error.message)
    else { toast.success(t('common.success', lang)); void load() }
  }

  async function duplicatePrograms() {
    if (!source || !target || source === target) { toast.error(lang === 'id' ? 'Pilih tahun asal dan tujuan yang berbeda' : 'Choose distinct source and target years'); return }
    setBusy(true)
    const { data: programs } = await supabase.from('work_programs').select('*').eq('academic_year_id', source).is('is_deleted', false)
    const list = (programs ?? []) as WorkProgram[]
    const selectedOption: DupOption[] = [option]
    let created = 0
    for (const p of list) {
      if (selectedOption[0] === 'templateOnly') break
      const payload: Record<string, unknown> = {
        name: p.name, code: p.code,
        academic_year_id: target, semester_id: p.semester_id,
        category_id: p.category_id, subcategory_id: p.subcategory_id,
        field_name: p.field_name, background: p.background,
        legal_basis: p.legal_basis, policy_basis: p.policy_basis,
        goals: p.goals, targets: p.targets, success_indicators: p.success_indicators,
        target_audience: p.target_audience, form_of_activity: p.form_of_activity,
        schedule: selectedOption[0] === 'schedule' ? `${p.schedule ?? ''} (${lang === 'id' ? 'jadwal perlu disesuaikan' : 'schedule to adjust'})`.trim() : p.schedule,
        location: p.location,
        estimated_budget: selectedOption[0] === 'noBudget' ? 0 : p.estimated_budget,
        funding_source: selectedOption[0] === 'noBudget' ? null : p.funding_source,
        responsible_person: selectedOption[0] === 'noPersonnel' ? null : p.responsible_person,
        implementers: selectedOption[0] === 'noPersonnel' ? null : p.implementers,
        priority: p.priority, status: 'Draft', notes: p.notes,
        attachments: p.attachments, duplicated_from: p.id,
      }
      const { data: inserted, error } = await supabase.from('work_programs').insert(payload).select('id').single()
      if (error) { toast.error(error.message); continue }
      created++
      if (selectedOption[0] === 'withActivities') {
        const { data: acts } = await supabase.from('activities').select('*').eq('program_id', p.id)
        for (const a of (acts ?? []) as Activity[]) {
          await supabase.from('activities').insert({
            name: a.name, code: a.code, program_id: inserted.id,
            category_id: a.category_id, academic_year_id: target, semester_id: a.semester_id,
            day_date: a.day_date, time: a.time, place: a.place, organizer: a.organizer,
            responsible_person: String(selectedOption[0]) === 'noPersonnel' ? null : a.responsible_person,
            chairman: String(selectedOption[0]) === 'noPersonnel' ? null : a.chairman,
            target_audience: a.target_audience, target_count: a.target_count,
            background: a.background, purpose: a.purpose, legal_basis: a.legal_basis,
            estimated_budget: String(selectedOption[0]) === 'noBudget' ? 0 : a.estimated_budget,
            funding_source: a.funding_source, status: 'Rencana', notes: a.notes,
            is_recurring: a.is_recurring, recurrence_rule: a.recurrence_rule,
          })
        }
      }
    }
    setBusy(false)
    setOpen(false)
    toast.success(lang === 'id' ? `${created} program disalin` : `${created} programs copied`)
  }

  const options: { value: DupOption; labelKey: string }[] = [
    { value: 'all', labelKey: 'program.dupAll' },
    { value: 'noBudget', labelKey: 'program.dupNoBudget' },
    { value: 'noPersonnel', labelKey: 'program.dupNoPersonnel' },
    { value: 'templateOnly', labelKey: 'program.dupTemplateOnly' },
    { value: 'withActivities', labelKey: 'program.dupWithActivities' },
    { value: 'schedule', labelKey: 'program.dupSchedule' },
  ]

  return (
    <div>
      <PageHeader
        title={t('years.title', lang)}
        subtitle={t('years.keepHistory', lang)}
        actions={canEdit && <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button variant="secondary"><Copy size={15} />{t('years.duplicate', lang)}</Button></DialogTrigger>
          <DialogContent title={t('years.duplicate', lang)}>
            <div className="space-y-4">
              <Field label={lang === 'id' ? 'Tahun asal' : 'Source year'}>
                <select className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" value={source} onChange={(e) => setSource(e.target.value)}>
                  <option value="">—</option>
                  {academicYears.map((y) => <option key={y.id} value={y.id}>{y.label}</option>)}
                </select>
              </Field>
              <Field label={lang === 'id' ? 'Tahun tujuan' : 'Target year'}>
                <select className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" value={target} onChange={(e) => setTarget(e.target.value)}>
                  <option value="">—</option>
                  {academicYears.map((y) => <option key={y.id} value={y.id}>{y.label}</option>)}
                </select>
              </Field>
              <Field label={t('program.duplicateOptions', lang)}>
                <div className="grid gap-2 sm:grid-cols-2">
                  {options.map((o) => <label key={o.value} className={`cursor-pointer rounded-lg border px-3 py-2 text-sm ${option === o.value ? 'border-primary bg-blue-50 text-primary' : 'border-slate-200 text-slate-600'}`}>
                    <input type="radio" name="dup" className="mr-2" checked={option === o.value} onChange={() => setOption(o.value)} />{t(o.labelKey, lang)}
                  </label>)}
                </div>
              </Field>
              <Button onClick={() => void duplicatePrograms()} disabled={busy}>{busy ? '…' : t('common.duplicate', lang)}</Button>
            </div>
          </DialogContent>
        </Dialog>}
      />

      {canEdit && <Card className="mb-5">
        <CardBody>
          <form onSubmit={createYear} className="flex flex-wrap items-end gap-3">
            <Field label={lang === 'id' ? 'Tahun pelajaran baru' : 'New academic year'} className="min-w-52 flex-1">
              <Input placeholder="2028/2029" value={newYear} onChange={(e) => setNewYear(e.target.value)} />
            </Field>
            <Button type="submit"><Plus size={15} />{t('years.create', lang)}</Button>
          </form>
        </CardBody>
      </Card>}

      <Card>
        <CardHeader><h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'Daftar tahun pelajaran' : 'Academic years'}</h2></CardHeader>
        <Table headers={[lang === 'id' ? 'Tahun' : 'Year', lang === 'id' ? 'Periode' : 'Period', t('common.status', lang), '']}>
          {academicYears.map((y) => <tr key={y.id}>
            <td className="px-4 py-3 font-semibold text-slate-900">{y.label}{y.is_current && <Badge tone="success" className="ml-2">{lang === 'id' ? 'Aktif' : 'Current'}</Badge>}</td>
            <td className="px-4 py-3 text-xs text-slate-500">{formatDate(y.start_date, lang)} — {formatDate(y.end_date, lang)}</td>
            <td className="px-4 py-3"><Badge tone={y.status === 'active' ? 'success' : y.status === 'archived' ? 'warning' : 'neutral'}>{y.status}</Badge></td>
            <td className="px-4 py-3 text-right">
              {canEdit && <>
                {y.status !== 'active' && <Button size="sm" variant="ghost" onClick={() => void setStatus(y.id, 'active')}>{t('years.activate', lang)}</Button>}
                {!['archived', 'closed'].includes(y.status) && <Button size="sm" variant="ghost" onClick={() => void setStatus(y.id, y.status === 'active' ? 'closed' : 'archived')}>{y.status === 'active' ? (lang === 'id' ? 'Tutup' : 'Close') : t('years.archive', lang)}</Button>}
              </>}
            </td>
          </tr>)}
          {academicYears.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-400">{t('common.noData', lang)}</td></tr>}
        </Table>
      </Card>
      <p className="mt-3 text-xs text-slate-400">{t('years.keepHistory', lang)} · {lang === 'id' ? 'Skema database memakai FK RESTRICT pada tahun pelajaran.' : 'Database schema uses RESTRICT foreign keys on academic years.'}</p>
    </div>
  )
}
