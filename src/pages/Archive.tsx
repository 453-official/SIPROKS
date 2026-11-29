import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useSettings } from '@/contexts/SettingsContext'
import { StorageLink } from '@/components/StorageFile'
import { Button, Card, CardBody, DataTable, EmptyState, Field, Input, PageHeader, Select, Textarea } from '@/components/ui'
import { t } from '@/lib/i18n'
import { formatDate } from '@/lib/utils'
import { makeObjectPath, uploadFile } from '@/lib/storage'

interface ArchiveRow {
  id: string
  academic_year_id: string
  archive_type: string
  title: string
  reference_id: string | null
  file_path: string | null
  metadata: Record<string, unknown>
  archived_at: string
}

const ARCHIVE_TYPES = ['Program', 'Kegiatan', 'Dokumen', 'Keuangan', 'Lainnya']

export default function Archive() {
  const { lang, academicYears, activeYearId } = useSettings()
  const [yearId, setYearId] = useState(activeYearId ?? '')
  const [rows, setRows] = useState<ArchiveRow[]>([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ title: '', archive_type: 'Dokumen', notes: '' })
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => { setYearId(activeYearId ?? '') }, [activeYearId])

  const load = useCallback(async () => {
    setLoading(true)
    let query = supabase.from('archives').select('*')
    if (yearId) query = query.eq('academic_year_id', yearId)
    const { data, error } = await query.order('archived_at', { ascending: false }).limit(300)
    if (error) toast.error(error.message)
    setRows((data ?? []) as ArchiveRow[])
    setLoading(false)
  }, [yearId])

  useEffect(() => { void load() }, [load])

  const yearLabel = (id: string) => academicYears.find((y) => y.id === id)?.label ?? '—'

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!form.title || !file || !yearId) return
    setBusy(true)
    const path = makeObjectPath(`archives/${yearId}`, file)
    const uploaded = await uploadFile('activity-documents', path, file)
    if (uploaded.error) {
      toast.error(uploaded.error)
      setBusy(false)
      return
    }
    const userId = (await supabase.auth.getUser()).data.user?.id ?? null
    const { error } = await supabase.from('archives').insert({
      academic_year_id: yearId,
      archive_type: form.archive_type,
      title: form.title,
      file_path: uploaded.path,
      metadata: { notes: form.notes, original_name: file.name, file_size: file.size, mime_type: file.type || null },
      archived_by: userId,
    })
    setBusy(false)
    if (error) toast.error(error.message)
    else {
      toast.success(t('common.success', lang))
      setForm({ title: '', archive_type: 'Dokumen', notes: '' })
      setFile(null)
      void load()
    }
  }

  return (
    <div>
      <PageHeader
        title={t('fin.archive', lang)}
        subtitle={t('fin.privateNote', lang)}
        actions={
          <Select className="h-9 w-56" value={yearId} onChange={(e) => setYearId(e.target.value)} aria-label={t('common.year', lang)}>
            <option value="">{t('common.allYears', lang)}</option>
            {academicYears.map((y) => <option key={y.id} value={y.id}>{y.label}</option>)}
          </Select>
        }
      />

      <Card className="mb-5">
        <CardBody>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Field label={t('common.name', lang)} className="lg:col-span-2">
              <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label={t('fin.archiveType', lang)}>
              <Select value={form.archive_type} onChange={(e) => setForm({ ...form, archive_type: e.target.value })}>
                {ARCHIVE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </Select>
            </Field>
            <Field label={t('fin.uploadDocument', lang)}>
              <Input type="file" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </Field>
            <div className="flex items-end"><Button type="submit" disabled={busy || !yearId}><Plus size={14} />{t('fin.addArchive', lang)}</Button></div>
            <Field label={t('common.notes', lang)} className="lg:col-span-5">
              <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          {loading ? <p className="text-sm text-slate-400">{t('common.loading', lang)}</p> : rows.length === 0 ? (
            <EmptyState title={t('common.noData', lang)} />
          ) : (
            <DataTable headers={[t('common.name', lang), t('fin.archiveType', lang), t('common.year', lang), t('common.date', lang), t('fin.proof', lang)]}>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-2 text-sm font-medium text-slate-800">
                    {row.title}
                    {typeof row.metadata?.notes === 'string' && <p className="text-xs text-slate-400">{row.metadata.notes}</p>}
                  </td>
                  <td className="px-4 py-2 text-xs text-slate-500">{row.archive_type}</td>
                  <td className="px-4 py-2 text-sm">{yearLabel(row.academic_year_id)}</td>
                  <td className="px-4 py-2 text-sm">{formatDate(row.archived_at, lang)}</td>
                  <td className="px-4 py-2"><StorageLink bucket="activity-documents" path={row.file_path} /></td>
                </tr>
              ))}
            </DataTable>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
