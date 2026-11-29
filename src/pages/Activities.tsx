import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useSettings } from '@/contexts/SettingsContext'
import { Badge, Button, Card, CardHeader, DataTable, Dialog, DialogContent, DialogTrigger, EmptyState, Field, Input, PageHeader, Select, Textarea } from '@/components/ui'
import { t } from '@/lib/i18n'
import { formatDate, formatMoney, statusTone, translateStatus } from '@/lib/utils'
import type { Activity, WorkProgram } from '@/lib/types'

const STATUSES = ['Rencana', 'Disetujui', 'Dipersiapkan', 'Berlangsung', 'Selesai', 'Dilaporkan', 'Diarsipkan', 'Ditunda', 'Dibatalkan']

export default function Activities() {
  const { lang, activeYearId, semesters, academicYears } = useSettings()
  const { hasRole } = useAuth()
  const [params] = useSearchParams()
  const presetProgram = params.get('program') ?? ''
  const canEdit = hasRole('administrator') || hasRole('guru') || hasRole('ketua_panitia') || hasRole('wakil_kepala') || hasRole('pembina_ekskul')
  const [activities, setActivities] = useState<Activity[]>([])
  const [programs, setPrograms] = useState<WorkProgram[]>([])
  const [filters, setFilters] = useState({ search: '', status: '', program: presetProgram })
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<Record<string, string | number>>({
    name: '', program_id: presetProgram, academic_year_id: activeYearId ?? '', semester_id: '',
    day_date: '', time: '', place: '', organizer: '', responsible_person: '', chairman: '',
    target_audience: '', target_count: 0, background: '', purpose: '', legal_basis: '',
    estimated_budget: 0, funding_source: '', status: 'Rencana', notes: '', code: '', number: '',
  })

  const load = async () => {
    let query = supabase.from('activities').select('*').is('is_deleted', false)
    if (activeYearId) query = query.eq('academic_year_id', activeYearId)
    const [a, p] = await Promise.all([
      query.order('scheduled_at', { ascending: true }).limit(500),
      supabase.from('work_programs').select('*').is('is_deleted', false).order('name').limit(500),
    ])
    setActivities((a.data ?? []) as Activity[])
    setPrograms((p.data ?? []) as WorkProgram[])
  }
  useEffect(() => { void load() }, [activeYearId])

  const visible = useMemo(() => activities.filter((a) => {
    const q = filters.search.toLowerCase()
    return (!q || a.name.toLowerCase().includes(q))
      && (!filters.status || a.status === filters.status)
      && (!filters.program || a.program_id === filters.program)
  }), [activities, filters])

  function set(key: string, value: string | number) { setForm((f) => ({ ...f, [key]: value })) }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!form.name) return
    const { error } = await supabase.from('activities').insert({
      ...form,
      created_by: (await supabase.auth.getUser()).data.user?.id ?? null,
      scheduled_at: form.day_date ? new Date(String(form.day_date)).toISOString() : null,
    })
    if (error) toast.error(error.message)
    else { toast.success(t('common.success', lang)); setOpen(false); void load() }
  }

  async function updateStatus(id: string, status: string) {
    const { error } = await supabase.from('activities').update({ status }).eq('id', id)
    if (error) toast.error(error.message)
    else { toast.success(t('common.success', lang)); void load() }
  }

  return (
    <div>
      <PageHeader
        title={t('act.title', lang)}
        subtitle={lang === 'id' ? 'Setiap kegiatan terhubung dengan program kerja dan memiliki alur administrasi lengkap' : 'Every activity links to a work program and has a complete administration trail'}
        actions={canEdit && <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus size={15} />{t('act.new', lang)}</Button></DialogTrigger>
          <DialogContent title={t('act.new', lang)} className="w-[min(96vw,820px)]">
            <form onSubmit={save} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Field label={lang === 'id' ? 'Nama kegiatan' : 'Activity name'} className="lg:col-span-2"><Input required value={String(form.name)} onChange={(e) => set('name', e.target.value)} /></Field>
                <Field label={t('act.program', lang)}><Select value={String(form.program_id)} onChange={(e) => set('program_id', e.target.value)}><option value="">—</option>{programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
                <Field label={lang === 'id' ? 'Nomor kegiatan' : 'Activity number'}><Input value={String(form.number)} onChange={(e) => set('number', e.target.value)} /></Field>
                <Field label={t('program.code', lang)}><Input value={String(form.code)} onChange={(e) => set('code', e.target.value)} /></Field>
                <Field label={lang === 'id' ? 'Tahun pelajaran' : 'Academic year'}><Select value={String(form.academic_year_id)} onChange={(e) => set('academic_year_id', e.target.value)}>{academicYears.map((y) => <option key={y.id} value={y.id}>{y.label}</option>)}</Select></Field>
                <Field label={t('common.semester', lang)}><Select value={String(form.semester_id)} onChange={(e) => set('semester_id', e.target.value)}><option value="">—</option>{semesters.map((s) => <option key={s.id} value={s.id}>{s.label ?? s.name}</option>)}</Select></Field>
                <Field label={t('act.date', lang)}><Input type="date" value={String(form.day_date)} onChange={(e) => set('day_date', e.target.value)} /></Field>
                <Field label={t('act.time', lang)}><Input value={String(form.time)} onChange={(e) => set('time', e.target.value)} placeholder="08.00 - 12.00" /></Field>
                <Field label={t('act.place', lang)}><Input value={String(form.place)} onChange={(e) => set('place', e.target.value)} /></Field>
                <Field label={lang === 'id' ? 'Penyelenggara' : 'Organizer'}><Input value={String(form.organizer)} onChange={(e) => set('organizer', e.target.value)} /></Field>
                <Field label={t('program.responsible', lang)}><Input value={String(form.responsible_person)} onChange={(e) => set('responsible_person', e.target.value)} /></Field>
                <Field label={t('act.chair', lang)}><Input value={String(form.chairman)} onChange={(e) => set('chairman', e.target.value)} /></Field>
                <Field label={lang === 'id' ? 'Target peserta' : 'Target participants'}><Input type="number" min={0} value={Number(form.target_count)} onChange={(e) => set('target_count', Number(e.target.value))} /></Field>
                <Field label={t('program.budget', lang)}><Input type="number" min={0} value={Number(form.estimated_budget)} onChange={(e) => set('estimated_budget', Number(e.target.value))} /></Field>
                <Field label={t('program.funding', lang)}><Input value={String(form.funding_source)} onChange={(e) => set('funding_source', e.target.value)} /></Field>
              </div>
              {([['background', t('program.background', lang)], ['purpose', t('program.goals', lang)], ['legal_basis', t('program.legal', lang)], ['target_audience', lang === 'id' ? 'Sasaran peserta' : 'Target audience'], ['notes', t('common.notes', lang)]] as [string, string][]).map(([key, label]) => (
                <Field key={key} label={label}><Textarea value={String(form[key] ?? '')} onChange={(e) => set(key, e.target.value)} /></Field>
              ))}
              <Button type="submit">{t('common.save', lang)}</Button>
            </form>
          </DialogContent>
        </Dialog>}
      />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap gap-2">
            <Input className="h-9 w-56" placeholder={lang === 'id' ? 'Cari kegiatan…' : 'Search activities…'} value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
            <Select className="h-9 w-48" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
              <option value="">{t('common.status', lang)}: {t('common.all', lang)}</option>
              {STATUSES.map((s) => <option key={s} value={s}>{translateStatus(s, lang)}</option>)}
            </Select>
            <Select className="h-9 w-56" value={filters.program} onChange={(e) => setFilters({ ...filters, program: e.target.value })}>
              <option value="">{t('act.program', lang)}: {t('common.all', lang)}</option>
              {programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </div>
        </CardHeader>
        {visible.length === 0 ? <div className="p-5"><EmptyState title={t('common.noData', lang)} action={canEdit && <Button onClick={() => setOpen(true)}><Plus size={15} />{t('act.new', lang)}</Button>} /></div> : (
          <DataTable headers={[lang === 'id' ? 'Kegiatan' : 'Activity', t('act.date', lang), t('act.place', lang), t('act.program', lang), t('common.status', lang), '']}>
            {visible.map((a) => <tr key={a.id} className="hover:bg-slate-50">
              <td className="px-4 py-3"><Link to={`/kegiatan/${a.id}`} className="font-medium text-primary hover:underline">{a.name}</Link><p className="text-xs text-slate-400">{a.number ?? a.code ?? ''} · {formatMoney(a.estimated_budget, lang)}</p></td>
              <td className="px-4 py-3 text-xs text-slate-500">{formatDate(a.day_date ?? a.scheduled_at, lang)}</td>
              <td className="px-4 py-3 text-xs text-slate-500">{a.place ?? '—'}</td>
              <td className="px-4 py-3 text-xs text-slate-500">{programs.find((p) => p.id === a.program_id)?.name ?? '—'}</td>
              <td className="px-4 py-3"><Badge tone={statusTone(a.status)}>{translateStatus(a.status, lang)}</Badge></td>
              <td className="px-4 py-3">{canEdit && !['Selesai', 'Dilaporkan'].includes(a.status) && <Button size="sm" variant="ghost" onClick={() => void updateStatus(a.id, a.status === 'Rencana' ? 'Disetujui' : a.status === 'Disetujui' ? 'Dipersiapkan' : a.status === 'Dipersiapkan' ? 'Berlangsung' : 'Selesai')}>
                {a.status === 'Rencana' ? t('common.approve', lang) : a.status === 'Disetujui' ? (lang === 'id' ? 'Siapkan' : 'Prepare') : a.status === 'Dipersiapkan' ? (lang === 'id' ? 'Mulai' : 'Start') : (lang === 'id' ? 'Selesaikan' : 'Finish')}
              </Button>}</td>
            </tr>)}
          </DataTable>
        )}
      </Card>
    </div>
  )
}
