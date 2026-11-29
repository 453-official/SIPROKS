import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, FileText, Printer, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useSettings } from '@/contexts/SettingsContext'
import { DocumentPaper } from '@/components/DocumentPaper'
import { Badge, Button, Card, CardBody, CardHeader, Field, PageHeader, Select } from '@/components/ui'
import { buildDocumentContext, type DocContext } from '@/lib/documentData'
import { exportDocx, exportXlsx } from '@/lib/exporters'
import { t } from '@/lib/i18n'
import { monthRoman, statusTone, translateStatus } from '@/lib/utils'
import type { Activity, DocumentTemplate, GeneratedDocument, Regulation, TemplateSection, WorkProgram } from '@/lib/types'

export default function Documents() {
  const { lang, activeYear } = useSettings()
  const [params] = useSearchParams()
  const [templates, setTemplates] = useState<DocumentTemplate[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [programs, setPrograms] = useState<WorkProgram[]>([])
  const [regulations, setRegulations] = useState<Regulation[]>([])
  const [documents, setDocuments] = useState<GeneratedDocument[]>([])
  const [selectedTemplate, setSelectedTemplate] = useState(params.get('template') ?? '')
  const [selectedActivity, setSelectedActivity] = useState(params.get('activity') ?? '')
  const [selectedProgram, setSelectedProgram] = useState('')
  const [selectedRegulations, setSelectedRegulations] = useState<string[]>([])
  const [ctx, setCtx] = useState<DocContext>({})
  const [sections, setSections] = useState<TemplateSection[]>([])
  const [number, setNumber] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const [tpl, act, prog, reg, docs] = await Promise.all([
      supabase.from('document_templates').select('*').eq('is_active', true).order('name'),
      supabase.from('activities').select('*').order('name').limit(300),
      supabase.from('work_programs').select('*').order('name').limit(300),
      supabase.from('regulations').select('*').order('year', { ascending: false }),
      supabase.from('generated_documents').select('*').order('created_at', { ascending: false }).limit(100),
    ])
    const templateList = (tpl.data ?? []) as DocumentTemplate[]
    setTemplates(templateList)
    const typeParam = params.get('type')
    if (!params.get('template') && typeParam) {
      const match = templateList.find((item) => item.type === typeParam)
      if (match) setSelectedTemplate(match.id)
    }
    setActivities((act.data ?? []) as Activity[])
    setPrograms((prog.data ?? []) as WorkProgram[])
    setRegulations((reg.data ?? []) as Regulation[])
    setDocuments((docs.data ?? []) as GeneratedDocument[])
  }
  useEffect(() => { void load() }, [])

  async function generate() {
    if (!selectedTemplate) { toast.error(lang === 'id' ? 'Pilih template' : 'Select a template'); return }
    setGenerating(true)
    const data = await buildDocumentContext(selectedActivity, selectedProgram, selectedRegulations)
    setCtx(data)
    const template = templates.find((t) => t.id === selectedTemplate)
    setSections((template?.sections ?? []).map((s) => ({ ...s })))
    setNumber(null)
    setGenerating(false)
  }

  useEffect(() => {
    if (params.get('template') || params.get('activity')) void generate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templates.length, activities.length])

  const template = useMemo(() => templates.find((t) => t.id === selectedTemplate) ?? null, [templates, selectedTemplate])

  async function requestNumber() {
    if (!template) return
    const year = activeYear?.start_year ?? new Date().getFullYear()
    let next: string | null = null
    const { data, error } = await supabase.rpc('next_document_number', { p_type: template.type, p_year: year })
    if (!error && data) next = String(data)
    if (!next) {
      const { data: setting } = await supabase.from('document_numbering_settings').select('*').eq('doc_type', template.type).maybeSingle()
      const { data: used } = await supabase.from('document_numbering').select('sequence').eq('doc_type', template.type).eq('year', year)
      const seq = (used?.length ?? 0) + 1
      const code = String(setting?.code ?? template.type)
      next = String(setting?.format ?? '{seq}/SMP.45.3/{code}/{month_roman}/{year}')
        .replace('{seq}', String(seq).padStart(3, '0'))
        .replace('{code}', code)
        .replace('{month_roman}', monthRoman[new Date().getMonth() + 1])
        .replace('{year}', String(year))
      const { error: insertError } = await supabase.from('document_numbering').insert({
        doc_type: template.type, number: next, sequence: seq, doc_code: code, year,
        month_roman: monthRoman[new Date().getMonth() + 1], entity_type: 'generated_document', entity_id: selectedActivity || selectedProgram || null,
      })
      if (insertError) { toast.error(insertError.message); return }
    }
    setNumber(next)
    setCtx((prev) => ({ ...prev, nomor_sk: next, nomor_surat: next }))
    toast.success(lang === 'id' ? `Nomor ${next} telah dicatat` : `Number ${next} recorded`)
  }

  async function saveDocument() {
    if (!template || sections.length === 0) return
    setSaving(true)
    const docType = template.type
    let numberingId: string | null = null
    if (number) {
      const { data } = await supabase.from('document_numbering').select('id').eq('number', number).maybeSingle()
      numberingId = data?.id ?? null
    }
    const { error } = await supabase.from('generated_documents').insert({
      template_id: template.id, template_version: template.version,
      activity_id: selectedActivity || null, program_id: selectedProgram || null,
      title: `${template.name} — ${String(ctx.nama_kegiatan ?? '')}`.trim(),
      doc_type: docType, document_number: number, numbering_id: numberingId,
      content: sections, data_snapshot: ctx, status: 'Draft',
    })
    setSaving(false)
    if (error) toast.error(error.message)
    else { toast.success(t('common.success', lang)); void load() }
  }

  const fileName = `${(template?.name ?? 'dokumen').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_')}_${number ?? 'draft'}`

  return (
    <div>
      <PageHeader title={t('doc.title', lang)} subtitle={lang === 'id' ? 'Dokumen resmi dihasilkan dari data database, dapat disunting, dicetak, dan diekspor' : 'Official documents are generated from database data, editable, printable, and exportable'} />

      <div className="grid gap-5 xl:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader><h2 className="text-sm font-semibold text-slate-800">{t('doc.generate', lang)}</h2></CardHeader>
            <CardBody className="space-y-3">
              <Field label={t('doc.template', lang)}>
                <Select value={selectedTemplate} onChange={(e) => setSelectedTemplate(e.target.value)}>
                  <option value="">—</option>
                  {templates.map((tpl) => <option key={tpl.id} value={tpl.id}>{lang === 'en' && tpl.name_en ? tpl.name_en : tpl.name} · {tpl.type}</option>)}
                </Select>
              </Field>
              <Field label={t('act.title', lang)}>
                <Select value={selectedActivity} onChange={(e) => { setSelectedActivity(e.target.value); const found = activities.find((a) => a.id === e.target.value); if (found?.program_id) setSelectedProgram(found.program_id) }}>
                  <option value="">—</option>
                  {activities.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </Select>
              </Field>
              <Field label={t('act.program', lang)}>
                <Select value={selectedProgram} onChange={(e) => setSelectedProgram(e.target.value)}>
                  <option value="">—</option>
                  {programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </Select>
              </Field>
              <Field label={t('doc.selectRegulations', lang)} hint={t('doc.unverifiedWarning', lang)}>
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2">
                  {regulations.map((r) => <label key={r.id} className="flex items-start gap-2 rounded p-1 text-xs hover:bg-slate-50">
                    <input type="checkbox" checked={selectedRegulations.includes(r.id)} onChange={(e) => setSelectedRegulations((prev) => e.target.checked ? [...prev, r.id] : prev.filter((id) => id !== r.id))} />
                    <span className="flex-1 leading-snug text-slate-600">{r.type} No. {r.number ?? '—'} ({r.year ?? '—'}) — {r.title}</span>
                    <Badge tone={r.status === 'berlaku' ? 'success' : 'warning'}>{translateStatus(r.status, lang)}</Badge>
                  </label>)}
                  {regulations.length === 0 && <p className="text-xs text-slate-400">{t('common.noData', lang)}</p>}
                </div>
              </Field>
              <Button className="w-full" onClick={() => void generate()} disabled={generating}><Sparkles size={15} />{generating ? '…' : t('common.preview', lang)}</Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader><h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'Nomor & pengesahan' : 'Number & approval'}</h2></CardHeader>
            <CardBody className="space-y-3">
              <p className="text-xs text-slate-500">{number ? `${t('doc.number', lang)}: ${number}` : (lang === 'id' ? 'Nomor belum diambil.' : 'No number requested yet.')}</p>
              <Button variant="secondary" className="w-full" onClick={() => void requestNumber()} disabled={!template}>{t('doc.requestNumber', lang)}</Button>
              <Button className="w-full" onClick={() => void saveDocument()} disabled={!sections.length || saving}>{saving ? '…' : t('common.save', lang)}</Button>
              <p className="text-xs leading-relaxed text-slate-400">{t('doc.editBeforePrint', lang)}</p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => window.print()}><Printer size={14} />{t('common.print', lang)}</Button>
                <Button variant="secondary" onClick={() => void exportDocx(fileName, template, sections, ctx, number)}><Download size={14} />{t('common.exportDocx', lang)}</Button>
                <Button variant="secondary" className="col-span-2" onClick={() => exportXlsx(fileName, sections, ctx)}><Download size={14} />{t('common.exportXlsx', lang)}</Button>
              </div>
            </CardBody>
          </Card>
        </div>

        <div>
          {sections.length === 0 ? (
            <Card><CardBody><div className="py-24 text-center text-sm text-slate-400">{lang === 'id' ? 'Pilih template lalu tekan Pratinjau untuk menghasilkan dokumen.' : 'Choose a template, then press Preview to generate the document.'}</div></CardBody></Card>
          ) : (
            <div className="overflow-x-auto rounded-xl bg-slate-200/60 p-4">
              <DocumentPaper template={template} sections={sections} ctx={ctx} documentNumber={number} onChange={setSections} />
            </div>
          )}
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader><h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'Dokumen tersimpan' : 'Saved documents'}</h2></CardHeader>
        <div className="divide-y divide-slate-100">
          {documents.map((d) => <div key={d.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
            <FileText size={16} className="text-slate-400" />
            <span className="min-w-0 flex-1 truncate text-slate-700">{d.title}</span>
            <span className="text-xs text-slate-400">{d.document_number ?? '—'}</span>
            <Badge tone={statusTone(d.status)}>{translateStatus(d.status, lang)}</Badge>
          </div>)}
          {documents.length === 0 && <p className="px-5 py-6 text-sm text-slate-400">{t('common.noData', lang)}</p>}
        </div>
      </Card>
    </div>
  )
}
