import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Copy, FileText, Plus } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useSettings } from '@/contexts/SettingsContext'
import { Badge, Button, Card, CardBody, CardHeader } from '@/components/ui'
import { t } from '@/lib/i18n'
import { formatDate, formatMoney, statusTone, translateStatus } from '@/lib/utils'
import type { Activity, GeneratedDocument, ProgramCategory, WorkProgram } from '@/lib/types'

export default function ProgramDetail() {
  const { id } = useParams<{ id: string }>()
  const { lang } = useSettings()
  const navigate = useNavigate()
  const [program, setProgram] = useState<WorkProgram | null>(null)
  const [activities, setActivities] = useState<Activity[]>([])
  const [documents, setDocuments] = useState<GeneratedDocument[]>([])
  const [category, setCategory] = useState<ProgramCategory | null>(null)

  useEffect(() => {
    if (!id) return
    void (async () => {
      const [p, a, d] = await Promise.all([
        supabase.from('work_programs').select('*').eq('id', id).maybeSingle(),
        supabase.from('activities').select('*').eq('program_id', id).order('scheduled_at'),
        supabase.from('generated_documents').select('*').eq('program_id', id).order('created_at', { ascending: false }),
      ])
      const found = (p.data ?? null) as WorkProgram | null
      setProgram(found)
      setActivities((a.data ?? []) as Activity[])
      setDocuments((d.data ?? []) as GeneratedDocument[])
      if (found?.category_id) {
        const { data } = await supabase.from('program_categories').select('*').eq('id', found.category_id).maybeSingle()
        setCategory((data ?? null) as ProgramCategory | null)
      }
    })()
  }, [id])

  if (!program) return <div className="py-12 text-center text-sm text-slate-500">{t('common.loading', lang)}</div>

  const fields: [string, string | number | null | undefined][] = [
    [t('program.code', lang), program.code],
    [lang === 'id' ? 'Tahun pelajaran' : 'Academic year', program.academic_year_id],
    [t('common.semester', lang), program.semester_id],
    [t('program.field', lang), program.field_name],
    [t('program.category', lang), category ? (lang === 'en' && category.name_en ? category.name_en : category.name) : null],
    [t('program.background', lang), program.background],
    [t('program.legal', lang), program.legal_basis],
    [t('program.policy', lang), program.policy_basis],
    [t('program.goals', lang), program.goals],
    [t('program.targets', lang), program.targets],
    [t('program.indicators', lang), program.success_indicators],
    [lang === 'id' ? 'Sasaran peserta' : 'Target audience', program.target_audience],
    [lang === 'id' ? 'Bentuk kegiatan' : 'Activity form', program.form_of_activity],
    [t('program.responsible', lang), program.responsible_person],
    [lang === 'id' ? 'Pelaksana' : 'Implementers', program.implementers],
    [lang === 'id' ? 'Jadwal' : 'Schedule', program.schedule],
    [lang === 'id' ? 'Lokasi' : 'Location', program.location],
    [t('program.budget', lang), formatMoney(program.estimated_budget, lang)],
    [t('program.funding', lang), program.funding_source],
    [t('program.priority', lang), program.priority],
    [t('common.notes', lang), program.notes],
  ]

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/program-kerja" className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"><ArrowLeft size={14} />{t('common.back', lang)}</Link>
          <h1 className="text-2xl font-bold text-slate-900">{program.name}</h1>
          <p className="mt-1 text-xs text-slate-400">{formatDate(program.created_at, lang)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone={statusTone(program.status)}>{translateStatus(program.status, lang)}</Badge>
          <Button variant="secondary" size="sm" onClick={() => window.print()}><Copy size={14} />{lang === 'id' ? 'Cetak program' : 'Print program'}</Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'Detail program' : 'Program details'}</h2></CardHeader>
          <CardBody>
            <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {fields.map(([label, value]) => (
                <div key={label}>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{value || '—'}</p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader><h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'Kegiatan' : 'Activities'}</h2></CardHeader>
            <CardBody>
              {activities.length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : (
                <ul className="space-y-2">
                  {activities.map((a) => <li key={a.id}>
                    <Link to={`/kegiatan/${a.id}`} className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-sm hover:bg-slate-50">
                      <span className="truncate text-slate-700">{a.name}</span>
                      <Badge tone={statusTone(a.status)}>{translateStatus(a.status, lang)}</Badge>
                    </Link>
                  </li>)}
                </ul>
              )}
              <Button size="sm" className="mt-3" onClick={() => navigate(`/kegiatan?program=${program.id}`)}>
                <Plus size={14} />{lang === 'id' ? 'Tambah kegiatan' : 'Add activity'}
              </Button>
            </CardBody>
          </Card>
          <Card>
            <CardHeader><h2 className="text-sm font-semibold text-slate-800">{t('act.documents', lang)}</h2></CardHeader>
            <CardBody>
              {documents.length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : documents.map((d) => (
                <Link key={d.id} to="/dokumen" className="flex items-center gap-2 py-2 text-sm text-primary hover:underline"><FileText size={14} />{d.title}</Link>
              ))}
              <Link to="/dokumen" className="mt-2 inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline"><FileText size={14} />{t('doc.generate', lang)}</Link>
            </CardBody>
          </Card>
          <Card>
            <CardHeader><h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'Riwayat perubahan' : 'Change history'}</h2></CardHeader>
            <CardBody className="text-xs text-slate-500">
              {Array.isArray(program.change_history) && program.change_history.length > 0
                ? program.change_history.map((entry, i) => <p key={i} className="py-1">{JSON.stringify(entry)}</p>)
                : (lang === 'id' ? 'Belum ada perubahan tercatat.' : 'No changes recorded.')}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  )
}
