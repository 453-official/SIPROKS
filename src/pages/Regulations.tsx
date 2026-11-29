import { useEffect, useState, type FormEvent } from 'react'
import { ExternalLink, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useSettings } from '@/contexts/SettingsContext'
import { Badge, Button, Card, CardHeader, DataTable, Dialog, DialogContent, DialogTrigger, Field, Input, PageHeader, Select, Textarea } from '@/components/ui'
import { t } from '@/lib/i18n'
import { formatDate, translateStatus } from '@/lib/utils'
import type { Regulation } from '@/lib/types'

const TYPES = ['Undang-Undang', 'Peraturan Pemerintah', 'Peraturan Presiden', 'Peraturan Menteri', 'Peraturan Menteri Pendidikan', 'Peraturan Menteri Agama', 'Keputusan Menteri', 'Keputusan Kepala Badan', 'Surat Edaran', 'Pedoman', 'Petunjuk Teknis', 'Peraturan Daerah', 'Kebijakan yayasan', 'Kebijakan sekolah', 'Keputusan kepala sekolah']
const STATUSES = ['belum_diverifikasi', 'berlaku', 'tidak_berlaku', 'dicabut', 'diganti']

export default function Regulations() {
  const { lang } = useSettings()
  const { hasRole } = useAuth()
  const canEdit = hasRole('administrator') || hasRole('sekretaris') || hasRole('kepala_sekolah')
  const [regulations, setRegulations] = useState<Regulation[]>([])
  const [filter, setFilter] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<Record<string, string>>({ name: '', type: 'Peraturan Menteri', number: '', year: String(new Date().getFullYear()), title: '', issuer: '', source_url: '', summary: '' })

  const load = async () => {
    const { data } = await supabase.from('regulations').select('*').order('year', { ascending: false }).order('name')
    setRegulations((data ?? []) as Regulation[])
  }
  useEffect(() => { void load() }, [])

  async function create(event: FormEvent) {
    event.preventDefault()
    const { error } = await supabase.from('regulations').insert({
      name: form.name, type: form.type, number: form.number || null, year: form.year ? Number(form.year) : null,
      title: form.title, issuer: form.issuer || null, source_url: form.source_url || null,
      summary: form.summary || null, status: 'belum_diverifikasi',
      notes: t('common.unverified', lang),
    })
    if (error) toast.error(error.message)
    else { toast.success(t('common.success', lang)); setOpen(false); void load() }
  }

  async function setStatus(id: string, status: string) {
    // Riwayat status dicatat otomatis oleh trigger siproks_regulations_status_history
    // (migrasi 0003), termasuk old_status dan updated_by. Klien hanya mengubah status;
    // verified_at/verified_by dijaga agar konsisten dengan status.
    const { error } = await supabase.from('regulations').update({
      status,
      verified_at: status === 'belum_diverifikasi' ? null : new Date().toISOString(),
      verified_by: status === 'belum_diverifikasi' ? null : (await supabase.auth.getUser()).data.user?.id ?? null,
    }).eq('id', id)
    if (error) { toast.error(error.message); return }
    toast.success(t('common.success', lang))
    void load()
  }

  const visible = regulations.filter((r) => !filter || r.status === filter)

  return (
    <div>
      <PageHeader
        title={t('reg.title', lang)}
        subtitle={lang === 'id' ? 'Dasar hukum tidak otomatis dipakai; administrator memilih regulasi yang relevan dan terverifikasi' : 'Legal bases are not applied automatically; administrators select relevant, verified regulations'}
        actions={canEdit && <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus size={15} />{t('reg.add', lang)}</Button></DialogTrigger>
          <DialogContent title={t('reg.add', lang)} className="w-[min(96vw,760px)]">
            <form onSubmit={create} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t('common.name', lang)}><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
                <Field label="Jenis"><Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{TYPES.map((type) => <option key={type} value={type}>{type}</option>)}</Select></Field>
                <Field label={lang === 'id' ? 'Nomor' : 'Number'}><Input value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} /></Field>
                <Field label={lang === 'id' ? 'Tahun' : 'Year'}><Input value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} /></Field>
                <Field label="Judul" className="sm:col-span-2"><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
                <Field label={lang === 'id' ? 'Instansi penerbit' : 'Issuer'}><Input value={form.issuer} onChange={(e) => setForm({ ...form, issuer: e.target.value })} /></Field>
                <Field label={t('reg.source', lang)}><Input value={form.source_url} onChange={(e) => setForm({ ...form, source_url: e.target.value })} placeholder="https://…" /></Field>
                <Field label={lang === 'id' ? 'Ringkasan' : 'Summary'} className="sm:col-span-2"><Textarea value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></Field>
              </div>
              <p className="text-xs text-amber-700">{t('common.unverified', lang)}</p>
              <Button type="submit">{t('common.save', lang)}</Button>
            </form>
          </DialogContent>
        </Dialog>}
      />

      <Card>
        <CardHeader>
          <Select className="h-9 w-64" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">{t('common.status', lang)}: {t('common.all', lang)}</option>
            {STATUSES.map((s) => <option key={s} value={s}>{translateStatus(s, lang)}</option>)}
          </Select>
        </CardHeader>
        <DataTable headers={[lang === 'id' ? 'Regulasi' : 'Regulation', 'Jenis', 'Tahun', t('common.status', lang), t('reg.source', lang), '']}>
          {visible.map((r) => <tr key={r.id}>
            <td className="px-4 py-3 text-sm font-medium text-slate-800">{r.title}<p className="text-xs text-slate-400">{r.name} · No. {r.number ?? '—'}</p></td>
            <td className="px-4 py-3 text-xs text-slate-500">{r.type}</td>
            <td className="px-4 py-3 text-xs tabular-nums text-slate-500">{r.year ?? '—'}</td>
            <td className="px-4 py-3"><Badge tone={r.status === 'berlaku' ? 'success' : r.status === 'belum_diverifikasi' ? 'warning' : 'neutral'}>{translateStatus(r.status, lang)}</Badge>{r.verified_at && <p className="mt-1 text-[10px] text-slate-400">{formatDate(r.verified_at, lang)}</p>}</td>
            <td className="px-4 py-3">{r.source_url ? <a href={r.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline"><ExternalLink size={12} />JDIH / sumber</a> : <span className="text-xs text-slate-400">—</span>}</td>
            <td className="px-4 py-3">{canEdit && <Select className="h-8 w-40 text-xs" value={r.status} onChange={(e) => void setStatus(r.id, e.target.value)}>{STATUSES.map((s) => <option key={s} value={s}>{translateStatus(s, lang)}</option>)}</Select>}</td>
          </tr>)}
          {visible.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">{t('common.noData', lang)}</td></tr>}
        </DataTable>
      </Card>
      <p className="mt-3 text-xs text-slate-400">{t('common.unverified', lang)}</p>
    </div>
  )
}
