import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Copy, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useSettings } from '@/contexts/SettingsContext'
import { Badge, Button, Card, CardHeader, DataTable, Dialog, DialogContent, DialogTrigger, Field, Input, PageHeader, Select } from '@/components/ui'
import { t } from '@/lib/i18n'
import type { DocumentTemplate } from '@/lib/types'

const TYPES = ['SK', 'PROPOSAL', 'DAFTAR_HADIR', 'BERITA_ACARA', 'NOTULEN', 'RAB', 'SURAT_TUGAS', 'PROGRAM_KERJA', 'UNDANGAN', 'LAPORAN', 'LPJ', 'EVALUASI', 'LAINNYA']

export default function Templates() {
  const { lang } = useSettings()
  const [templates, setTemplates] = useState<DocumentTemplate[]>([])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', name_en: '', type: 'SK', description: '' })

  const load = async () => {
    const { data } = await supabase.from('document_templates').select('*').order('type').order('name')
    setTemplates((data ?? []) as DocumentTemplate[])
  }
  useEffect(() => { void load() }, [])

  async function create() {
    if (!form.name) return
    const { error } = await supabase.from('document_templates').insert({
      name: form.name, name_en: form.name_en || null, type: form.type, description: form.description || null,
      sections: [], fields: [], version: 1, is_active: true,
    })
    if (error) toast.error(error.message)
    else { toast.success(t('common.success', lang)); setOpen(false); void load() }
  }

  async function duplicate(tpl: DocumentTemplate) {
    const { error } = await supabase.from('document_templates').insert({
      name: `${tpl.name} (${lang === 'id' ? 'salinan' : 'copy'})`, name_en: tpl.name_en, type: tpl.type,
      description: tpl.description, sections: tpl.sections, fields: tpl.fields,
      paper_size: tpl.paper_size, orientation: tpl.orientation, margins: tpl.margins,
      font_family: tpl.font_family, font_size: tpl.font_size, line_spacing: tpl.line_spacing,
      header: tpl.header, footer: tpl.footer, page_number: tpl.page_number,
      show_letterhead: tpl.show_letterhead, signature_settings: tpl.signature_settings,
      version: 1, is_active: true,
    })
    if (error) toast.error(error.message)
    else { toast.success(t('common.success', lang)); void load() }
  }

  return (
    <div>
      <PageHeader title={t('tpl.title', lang)} subtitle={lang === 'id' ? 'Template tersimpan sebagai data, dapat digandakan, diubah, dan versinya dilacak' : 'Templates are stored as data, duplicable, editable, and versioned'} actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus size={15} />{lang === 'id' ? 'Template baru' : 'New template'}</Button></DialogTrigger>
          <DialogContent title={lang === 'id' ? 'Template baru' : 'New template'}>
            <div className="space-y-3">
              <Field label={t('common.name', lang)}><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
              <Field label="English name"><Input value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} /></Field>
              <Field label="Jenis"><Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{TYPES.map((type) => <option key={type} value={type}>{type}</option>)}</Select></Field>
              <Field label={t('common.notes', lang)}><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
              <Button onClick={() => void create()}>{t('common.save', lang)}</Button>
            </div>
          </DialogContent>
        </Dialog>
      } />
      <Card>
        <CardHeader><h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'Daftar template' : 'Template list'}</h2></CardHeader>
        <DataTable headers={[t('common.name', lang), 'Jenis', 'Versi', 'Bagian', t('common.status', lang), '']}>
          {templates.map((tpl) => <tr key={tpl.id}>
            <td className="px-4 py-3 text-sm font-medium text-slate-800">{lang === 'en' && tpl.name_en ? tpl.name_en : tpl.name}<p className="text-xs text-slate-400">{tpl.description ?? ''}</p></td>
            <td className="px-4 py-3 text-xs text-slate-500">{tpl.type}</td>
            <td className="px-4 py-3 text-xs">v{tpl.version}</td>
            <td className="px-4 py-3 text-xs">{Array.isArray(tpl.sections) ? tpl.sections.length : 0}</td>
            <td className="px-4 py-3"><Badge tone={tpl.is_active ? 'success' : 'neutral'}>{tpl.is_active ? (lang === 'id' ? 'Aktif' : 'Active') : (lang === 'id' ? 'Nonaktif' : 'Inactive')}</Badge></td>
            <td className="px-4 py-3"><div className="flex gap-2"><Link to={`/template/${tpl.id}/edit`} className="text-xs font-semibold text-primary hover:underline">{t('common.edit', lang)}</Link><button onClick={() => void duplicate(tpl)} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"><Copy size={12} />{t('common.duplicate', lang)}</button><Link to={`/dokumen?template=${tpl.id}`} className="text-xs font-semibold text-primary hover:underline">{t('common.preview', lang)}</Link></div></td>
          </tr>)}
          {templates.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">{t('common.noData', lang)}</td></tr>}
        </DataTable>
      </Card>
    </div>
  )
}
