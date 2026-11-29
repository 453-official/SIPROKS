import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useSettings } from '@/contexts/SettingsContext'
import { Badge, Button, Card, CardHeader, DataTable, Dialog, DialogContent, DialogTrigger, EmptyState, Field, Input, PageHeader, Select, Textarea } from '@/components/ui'
import { t } from '@/lib/i18n'
import { formatDate, formatMoney, statusTone, translateStatus } from '@/lib/utils'
import type { ProgramCategory, ProgramSubcategory, WorkProgram } from '@/lib/types'

const STATUSES = ['Draft', 'Diajukan', 'Revisi', 'Menunggu persetujuan', 'Disetujui', 'Aktif', 'Sedang dilaksanakan', 'Selesai', 'Ditunda', 'Dibatalkan', 'Diarsipkan']

type FormState = Record<string, string | number>

const emptyForm = (yearId: string): FormState => ({
  name: '', code: '', academic_year_id: yearId, semester_id: '', category_id: '', subcategory_id: '',
  field_name: '', background: '', legal_basis: '', policy_basis: '', goals: '', targets: '',
  success_indicators: '', target_audience: '', form_of_activity: '', responsible_person: '',
  implementers: '', schedule: '', location: '', estimated_budget: 0, funding_source: '',
  priority: 'normal', status: 'Draft', notes: '',
})

export default function Programs() {
  const { lang, activeYearId, semesters, academicYears } = useSettings()
  const { hasRole } = useAuth()
  const canEdit = hasRole('administrator') || hasRole('guru') || hasRole('wakil_kepala') || hasRole('pembina_ekskul')
  const [programs, setPrograms] = useState<WorkProgram[]>([])
  const [categories, setCategories] = useState<ProgramCategory[]>([])
  const [subcategories, setSubcategories] = useState<ProgramSubcategory[]>([])
  const [filters, setFilters] = useState({ search: '', status: '', category: '' })
  const [form, setForm] = useState<FormState>(emptyForm(activeYearId ?? ''))
  const [dialogOpen, setDialogOpen] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    let query = supabase.from('work_programs').select('*').is('is_deleted', false)
    if (activeYearId) query = query.eq('academic_year_id', activeYearId)
    const [p, c, s] = await Promise.all([
      query.order('created_at', { ascending: false }).limit(500),
      supabase.from('program_categories').select('*').order('sequence'),
      supabase.from('program_subcategories').select('*').order('sequence'),
    ])
    setPrograms((p.data ?? []) as WorkProgram[])
    setCategories((c.data ?? []) as ProgramCategory[])
    setSubcategories((s.data ?? []) as ProgramSubcategory[])
    setLoading(false)
  }
  useEffect(() => { setForm((f) => ({ ...f, academic_year_id: activeYearId ?? '' })); void load() }, [activeYearId])

  const visible = useMemo(() => programs.filter((p) => {
    const q = filters.search.toLowerCase()
    return (!q || p.name.toLowerCase().includes(q) || (p.code ?? '').toLowerCase().includes(q))
      && (!filters.status || p.status === filters.status)
      && (!filters.category || p.category_id === filters.category)
  }), [programs, filters])

  function set(key: string, value: string | number) { setForm((f) => ({ ...f, [key]: value })) }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!form.name || !form.academic_year_id) { toast.error(lang === 'id' ? 'Nama dan tahun pelajaran wajib' : 'Name and academic year are required'); return }
    const payload = { ...form, created_by: (await supabase.auth.getUser()).data.user?.id ?? null }
    const { error } = await supabase.from('work_programs').insert(payload)
    if (error) toast.error(error.message)
    else {
      toast.success(t('common.success', lang)); setDialogOpen(false)
      setForm(emptyForm(activeYearId ?? '')); void load()
    }
  }

  async function updateStatus(id: string, status: string) {
    const { error } = await supabase.from('work_programs').update({ status, updated_by: (await supabase.auth.getUser()).data.user?.id ?? null }).eq('id', id)
    if (error) toast.error(error.message)
    else { toast.success(t('common.success', lang)); void load() }
  }

  return (
    <div>
      <PageHeader
        title={t('program.title', lang)}
        subtitle={lang === 'id' ? 'Rencana, klasifikasi, persetujuan, dan duplikasi program' : 'Planning, classification, approval, and duplication'}
        actions={canEdit && <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild><Button><Plus size={15} />{t('program.new', lang)}</Button></DialogTrigger>
          <DialogContent title={t('program.new', lang)} className="w-[min(96vw,860px)]">
            <form onSubmit={save} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Field label={lang === 'id' ? 'Nama program' : 'Program name'} className="lg:col-span-2"><Input required value={String(form.name)} onChange={(e) => set('name', e.target.value)} /></Field>
                <Field label={t('program.code', lang)}><Input value={String(form.code)} onChange={(e) => set('code', e.target.value)} /></Field>
                <Field label={lang === 'id' ? 'Tahun pelajaran' : 'Academic year'}>
                  <Select value={String(form.academic_year_id)} onChange={(e) => set('academic_year_id', e.target.value)}>
                    <option value="">—</option>
                    {academicYears.map((y) => <option key={y.id} value={y.id}>{y.label}</option>)}
                  </Select>
                </Field>
                <Field label={t('common.semester', lang)}><Select value={String(form.semester_id)} onChange={(e) => set('semester_id', e.target.value)}><option value="">—</option>{semesters.map((s) => <option key={s.id} value={s.id}>{s.label ?? s.name}</option>)}</Select></Field>
                <Field label={t('program.category', lang)}><Select value={String(form.category_id)} onChange={(e) => set('category_id', e.target.value)}><option value="">—</option>{categories.map((c) => <option key={c.id} value={c.id}>{lang === 'en' && c.name_en ? c.name_en : c.name}</option>)}</Select></Field>
                <Field label={lang === 'id' ? 'Subkategori' : 'Sub-category'}><Select value={String(form.subcategory_id)} onChange={(e) => set('subcategory_id', e.target.value)}><option value="">—</option>{subcategories.filter((s) => !form.category_id || s.category_id === form.category_id).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
                <Field label={t('program.field', lang)}><Input value={String(form.field_name)} onChange={(e) => set('field_name', e.target.value)} /></Field>
                <Field label={t('program.subfield', lang)}><Input value={String(form.subfield_name ?? '')} onChange={(e) => set('subfield_name', e.target.value)} /></Field>
                <Field label={t('program.budget', lang)}><Input type="number" min={0} value={Number(form.estimated_budget)} onChange={(e) => set('estimated_budget', Number(e.target.value))} /></Field>
                <Field label={t('program.funding', lang)}><Input value={String(form.funding_source)} onChange={(e) => set('funding_source', e.target.value)} /></Field>
                <Field label={t('program.priority', lang)}><Select value={String(form.priority)} onChange={(e) => set('priority', e.target.value)}><option value="rendah">{lang === 'id' ? 'Rendah' : 'Low'}</option><option value="normal">Normal</option><option value="tinggi">{lang === 'id' ? 'Tinggi' : 'High'}</option><option value="kritis">{lang === 'id' ? 'Kritis' : 'Critical'}</option></Select></Field>
              </div>
              {([
                ['background', t('program.background', lang)], ['legal_basis', t('program.legal', lang)], ['policy_basis', t('program.policy', lang)],
                ['goals', t('program.goals', lang)], ['targets', t('program.targets', lang)], ['success_indicators', t('program.indicators', lang)],
                ['target_audience', lang === 'id' ? 'Sasaran peserta' : 'Target audience'], ['form_of_activity', lang === 'id' ? 'Bentuk kegiatan' : 'Activity form'],
                ['responsible_person', t('program.responsible', lang)], ['implementers', lang === 'id' ? 'Pelaksana' : 'Implementers'],
                ['schedule', lang === 'id' ? 'Jadwal' : 'Schedule'], ['location', lang === 'id' ? 'Lokasi' : 'Location'], ['notes', t('common.notes', lang)],
              ] as [string, string][]).map(([key, label]) => (
                <Field key={key} label={label}><Textarea value={String(form[key] ?? '')} onChange={(e) => set(key, e.target.value)} /></Field>
              ))}
              <Button type="submit">{t('common.save', lang)}</Button>
            </form>
          </DialogContent>
        </Dialog>}
      />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Input className="h-9 w-56" placeholder={lang === 'id' ? 'Cari program…' : 'Search programs…'} value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
            <Select className="h-9 w-48" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
              <option value="">{t('common.status', lang)}: {t('common.all', lang)}</option>
              {STATUSES.map((s) => <option key={s} value={s}>{translateStatus(s, lang)}</option>)}
            </Select>
            <Select className="h-9 w-48" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
              <option value="">{t('program.category', lang)}: {t('common.all', lang)}</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{lang === 'en' && c.name_en ? c.name_en : c.name}</option>)}
            </Select>
          </div>
        </CardHeader>
        {loading ? null : visible.length === 0 ? (
          <div className="p-5"><EmptyState title={t('common.noData', lang)} description={lang === 'id' ? 'Buat program kerja baru untuk tahun pelajaran ini.' : 'Create a work program for this academic year.'} action={canEdit && <Button onClick={() => setDialogOpen(true)}><Plus size={15} />{t('program.new', lang)}</Button>} /></div>
        ) : (
          <DataTable headers={['Kode', lang === 'id' ? 'Nama program' : 'Program', t('program.category', lang), t('program.budget', lang), t('common.status', lang), '']}>
            {visible.map((p) => <tr key={p.id} className="hover:bg-slate-50">
              <td className="px-4 py-3 text-xs font-mono text-slate-400">{p.code ?? '—'}</td>
              <td className="px-4 py-3"><Link to={`/program-kerja/${p.id}`} className="font-medium text-primary hover:underline">{p.name}</Link><p className="mt-0.5 text-xs text-slate-400">{p.field_name ?? ''} · {formatDate(p.created_at, lang)}</p></td>
              <td className="px-4 py-3 text-xs text-slate-500">{categories.find((c) => c.id === p.category_id)?.name ?? '—'}</td>
              <td className="px-4 py-3 text-xs tabular-nums text-slate-600">{formatMoney(p.estimated_budget, lang)}</td>
              <td className="px-4 py-3"><Badge tone={statusTone(p.status)}>{translateStatus(p.status, lang)}</Badge></td>
              <td className="px-4 py-3">
                {canEdit && p.status === 'Draft' && <Button size="sm" variant="ghost" onClick={() => void updateStatus(p.id, 'Diajukan')}>{t('common.submit', lang)}</Button>}
                {canEdit && hasRole('kepala_sekolah') && ['Diajukan', 'Menunggu persetujuan'].includes(p.status) && <Button size="sm" variant="ghost" onClick={() => void updateStatus(p.id, 'Disetujui')}>{t('common.approve', lang)}</Button>}
              </td>
            </tr>)}
          </DataTable>
        )}
      </Card>
    </div>
  )
}
