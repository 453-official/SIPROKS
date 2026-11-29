import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useSettings } from '@/contexts/SettingsContext'
import { Badge, Button, Card, CardBody, CardHeader, Field, Input, PageHeader, Select, Tabs, TabsContent, TabsList, TabsTrigger, Textarea } from '@/components/ui'
import { t } from '@/lib/i18n'
import type { DocumentTemplate, TemplateField, TemplateSection } from '@/lib/types'

const SECTION_TYPES: TemplateSection['type'][] = ['cover', 'heading', 'paragraph', 'text', 'list', 'table', 'budget_table', 'signature']

export default function TemplateEditor() {
  const { id } = useParams<{ id: string }>()
  const { lang } = useSettings()
  const [tpl, setTpl] = useState<DocumentTemplate | null>(null)
  const [sectionsText, setSectionsText] = useState('[]')
  const [fieldsText, setFieldsText] = useState('[]')
  const [jsonError, setJsonError] = useState('')

  useEffect(() => {
    if (!id) return
    void supabase.from('document_templates').select('*').eq('id', id).maybeSingle().then(({ data }) => {
      const found = (data ?? null) as DocumentTemplate | null
      setTpl(found)
      if (found) {
        setSectionsText(JSON.stringify(found.sections, null, 2))
        setFieldsText(JSON.stringify(found.fields, null, 2))
      }
    })
  }, [id])

  function syncJson() {
    if (!tpl) return
    try {
      const sections = JSON.parse(sectionsText) as TemplateSection[]
      const fields = JSON.parse(fieldsText) as TemplateField[]
      setTpl({ ...tpl, sections, fields })
      setJsonError('')
      return true
    } catch {
      setJsonError(lang === 'id' ? 'JSON bagian/field tidak valid' : 'Invalid section/field JSON')
      return false
    }
  }

  function patch(key: keyof DocumentTemplate, value: unknown) {
    if (tpl) setTpl({ ...tpl, [key]: value })
  }

  function move(index: number, direction: -1 | 1) {
    if (!tpl) return
    const list = [...tpl.sections]
    const target = index + direction
    if (target < 0 || target >= list.length) return
    ;[list[index], list[target]] = [list[target], list[index]]
    setTpl({ ...tpl, sections: list })
    setSectionsText(JSON.stringify(list, null, 2))
  }

  function removeSection(index: number) {
    if (!tpl) return
    const list = tpl.sections.filter((_, i) => i !== index)
    setTpl({ ...tpl, sections: list })
    setSectionsText(JSON.stringify(list, null, 2))
  }

  function addSection() {
    if (!tpl) return
    const list: TemplateSection[] = [...tpl.sections, { key: `bagian_${tpl.sections.length + 1}`, type: 'paragraph', title: '', content: '' }]
    setTpl({ ...tpl, sections: list })
    setSectionsText(JSON.stringify(list, null, 2))
  }

  async function save(newVersion: boolean) {
    if (!tpl || !syncJson()) return
    const nextVersion = newVersion ? tpl.version + 1 : tpl.version
    const payload = {
      name: tpl.name, name_en: tpl.name_en, type: tpl.type, description: tpl.description,
      sections: tpl.sections, fields: tpl.fields, paper_size: tpl.paper_size,
      orientation: tpl.orientation, margins: tpl.margins, font_family: tpl.font_family,
      font_size: tpl.font_size, line_spacing: tpl.line_spacing, header: tpl.header,
      footer: tpl.footer, page_number: tpl.page_number, show_letterhead: tpl.show_letterhead,
      version: nextVersion,
    }
    const { error } = await supabase.from('document_templates').update(payload).eq('id', tpl.id)
    if (error) { toast.error(error.message); return }
    if (newVersion) {
      const { error: versionError } = await supabase.from('document_template_versions').insert({
        template_id: tpl.id, version: nextVersion, snapshot: payload,
        note: lang === 'id' ? 'Disimpan dari editor' : 'Saved from editor',
      })
      if (versionError) toast.error(versionError.message)
    }
    setTpl({ ...tpl, version: nextVersion })
    toast.success(t('common.success', lang))
  }

  if (!tpl) return <div className="py-12 text-center text-sm text-slate-500">{t('common.loading', lang)}</div>

  return (
    <div>
      <PageHeader
        title={`${t('tpl.editor', lang)} · ${tpl.name}`}
        subtitle={lang === 'id' ? 'Seluruh bagian, field, dan layout dapat disesuaikan dengan kebijakan sekolah' : 'Every section, field, and layout can be adapted to school policy'}
        badge={<Badge tone="info">v{tpl.version}</Badge>}
        actions={<>
          <Link to={`/dokumen?template=${tpl.id}`}><Button variant="secondary" size="sm">{t('common.preview', lang)}</Button></Link>
          <Button size="sm" onClick={() => void save(false)}>{t('common.save', lang)}</Button>
          <Button size="sm" variant="secondary" onClick={() => void save(true)}>{t('tpl.newVersion', lang)}</Button>
        </>}
      />
      {jsonError && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{jsonError}</div>}
      <Tabs defaultValue="sections">
        <TabsList>
          <TabsTrigger value="sections">{t('tpl.sections', lang)}</TabsTrigger>
          <TabsTrigger value="fields">{t('tpl.fields', lang)}</TabsTrigger>
          <TabsTrigger value="layout">{t('tpl.layout', lang)}</TabsTrigger>
        </TabsList>

        <TabsContent value="sections">
          <Card className="mb-4">
            <CardHeader><h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'Susunan bagian (urutan cetak)' : 'Section order (print order)'}</h2><Button size="sm" variant="secondary" onClick={addSection}><Plus size={14} />{t('tpl.addSection', lang)}</Button></CardHeader>
            <CardBody className="space-y-3">
              {tpl.sections.map((section, index) => (
                <div key={index} className="rounded-lg border border-slate-200 p-3">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-400">#{index + 1}</span>
                    <Input className="h-8 w-40" value={section.key} onChange={(e) => { const list = [...tpl.sections]; list[index] = { ...section, key: e.target.value }; patch('sections', list); setSectionsText(JSON.stringify(list, null, 2)) }} />
                    <Select className="h-8 w-40" value={section.type} onChange={(e) => { const list = [...tpl.sections]; list[index] = { ...section, type: e.target.value as TemplateSection['type'] }; patch('sections', list); setSectionsText(JSON.stringify(list, null, 2)) }}>
                      {SECTION_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                    </Select>
                    <Input className="h-8 w-48" placeholder={lang === 'id' ? 'Judul bagian' : 'Section title'} value={section.title ?? ''} onChange={(e) => { const list = [...tpl.sections]; list[index] = { ...section, title: e.target.value }; patch('sections', list); setSectionsText(JSON.stringify(list, null, 2)) }} />
                    <div className="ml-auto flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => move(index, -1)} aria-label="Naik"><ArrowUp size={14} /></Button>
                      <Button size="sm" variant="ghost" onClick={() => move(index, 1)} aria-label="Turun"><ArrowDown size={14} /></Button>
                      <Button size="sm" variant="ghost" onClick={() => removeSection(index)} aria-label="Hapus"><Trash2 size={14} /></Button>
                    </div>
                  </div>
                  <Textarea value={section.content ?? ''} onChange={(e) => { const list = [...tpl.sections]; list[index] = { ...section, content: e.target.value }; patch('sections', list); setSectionsText(JSON.stringify(list, null, 2)) }} />
                  {['table', 'budget_table'].includes(section.type) && <Input className="mt-2" placeholder="source, mis. daftar_panitia" value={section.source ?? ''} onChange={(e) => { const list = [...tpl.sections]; list[index] = { ...section, source: e.target.value }; patch('sections', list); setSectionsText(JSON.stringify(list, null, 2)) }} />}
                </div>
              ))}
              {tpl.sections.length === 0 && <p className="text-sm text-slate-400">{t('common.noData', lang)}</p>}
            </CardBody>
          </Card>
          <Card>
            <CardHeader><h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'JSON bagian (pengaturan lanjutan)' : 'Section JSON (advanced)'}</h2></CardHeader>
            <CardBody><Textarea className="min-h-64 font-mono text-xs" value={sectionsText} onChange={(e) => { setSectionsText(e.target.value); try { const parsed = JSON.parse(e.target.value) as TemplateSection[]; patch('sections', parsed); setJsonError('') } catch { /* use syncJson on save */ } }} /></CardBody>
          </Card>
        </TabsContent>

        <TabsContent value="fields">
          <Card className="mb-4">
            <CardHeader><h2 className="text-sm font-semibold text-slate-800">{t('tpl.fields', lang)}</h2><Button size="sm" variant="secondary" onClick={() => { const list = [...tpl.fields, { key: '', source: '' }]; patch('fields', list); setFieldsText(JSON.stringify(list, null, 2)) }}><Plus size={14} />{t('common.add', lang)}</Button></CardHeader>
            <CardBody className="space-y-3">
              {tpl.fields.map((f, i) => <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <Input placeholder="{{nama_sekolah}}" value={f.key} onChange={(e) => { const list = [...tpl.fields]; list[i] = { ...f, key: e.target.value }; patch('fields', list); setFieldsText(JSON.stringify(list, null, 2)) }} />
                <Input placeholder="school_profiles.name" value={f.source} onChange={(e) => { const list = [...tpl.fields]; list[i] = { ...f, source: e.target.value }; patch('fields', list); setFieldsText(JSON.stringify(list, null, 2)) }} />
                <Button size="sm" variant="ghost" onClick={() => { const list = tpl.fields.filter((_, j) => j !== i); patch('fields', list); setFieldsText(JSON.stringify(list, null, 2)) }}><Trash2 size={14} /></Button>
              </div>)}
              <p className="text-xs text-slate-400">{lang === 'id' ? 'Field diambil dari database saat dokumen dibuat. Contoh: {{nama_sekolah}}, {{nomor_sk}}, {{daftar_panitia}}.' : 'Fields are resolved from the database when a document is generated, e.g. {{nama_sekolah}}, {{nomor_sk}}, {{daftar_panitia}}.'}</p>
            </CardBody>
          </Card>
          <Card><CardHeader><h2 className="text-sm font-semibold text-slate-800">JSON field</h2></CardHeader><CardBody><Textarea className="min-h-48 font-mono text-xs" value={fieldsText} onChange={(e) => { setFieldsText(e.target.value); try { patch('fields', JSON.parse(e.target.value) as TemplateField[]) } catch { /* handled on save */ } }} /></CardBody></Card>
        </TabsContent>

        <TabsContent value="layout">
          <Card>
            <CardHeader><h2 className="text-sm font-semibold text-slate-800">{t('tpl.layout', lang)}</h2></CardHeader>
            <CardBody>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label={lang === 'id' ? 'Ukuran kertas' : 'Paper size'}><Select value={tpl.paper_size} onChange={(e) => patch('paper_size', e.target.value)}><option>A4</option><option>F4</option><option>Letter</option></Select></Field>
                <Field label={lang === 'id' ? 'Orientasi' : 'Orientation'}><Select value={tpl.orientation} onChange={(e) => patch('orientation', e.target.value)}><option value="portrait">Portrait</option><option value="landscape">Landscape</option></Select></Field>
                <Field label={lang === 'id' ? 'Font' : 'Font'}><Input value={tpl.font_family} onChange={(e) => patch('font_family', e.target.value)} /></Field>
                <Field label={lang === 'id' ? 'Ukuran font' : 'Font size'}><Input type="number" min={8} max={18} value={tpl.font_size} onChange={(e) => patch('font_size', Number(e.target.value))} /></Field>
                <Field label={lang === 'id' ? 'Spasi baris' : 'Line spacing'}><Input type="number" step={0.05} min={1} max={2} value={tpl.line_spacing} onChange={(e) => patch('line_spacing', Number(e.target.value))} /></Field>
                {(['top', 'right', 'bottom', 'left'] as const).map((side) => <Field key={side} label={`Margin ${side} (mm)`}><Input type="number" min={0} max={50} value={tpl.margins[side]} onChange={(e) => patch('margins', { ...tpl.margins, [side]: Number(e.target.value) })} /></Field>)}
                <Field label="Header"><Input value={tpl.header ?? ''} onChange={(e) => patch('header', e.target.value)} /></Field>
                <Field label="Footer"><Input value={tpl.footer ?? ''} onChange={(e) => patch('footer', e.target.value)} /></Field>
                <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={tpl.page_number} onChange={(e) => patch('page_number', e.target.checked)} />{lang === 'id' ? 'Nomor halaman' : 'Page number'}</label>
                <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={tpl.show_letterhead} onChange={(e) => patch('show_letterhead', e.target.checked)} />{lang === 'id' ? 'Tampilkan kop surat' : 'Show letterhead'}</label>
              </div>
            </CardBody>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
