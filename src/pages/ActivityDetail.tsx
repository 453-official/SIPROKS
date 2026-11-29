import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, FileText, Plus, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useSettings } from '@/contexts/SettingsContext'
import { StorageImage, StorageLink } from '@/components/StorageFile'
import { Badge, Button, Card, CardBody, CardHeader, DataTable, EmptyState, Input, Select, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui'
import { t } from '@/lib/i18n'
import { formatDate, formatMoney, number, safeJsonArray, statusTone, translateStatus } from '@/lib/utils'
import { makeObjectPath, removeFile, uploadFile } from '@/lib/storage'
import type {
  Activity, ActivityReport, ActivitySchedule, AuditEntry, Budget, BudgetItem, Committee,
  CommitteeMember, CommitteePosition, Evaluation, GeneratedDocument, MeetingMinute, Participant,
  Attendance, ActivityPhoto, ActivityDocument, Transaction,
} from '@/lib/types'

interface Related {
  committees: Committee[]
  positions: CommitteePosition[]
  members: CommitteeMember[]
  schedules: ActivitySchedule[]
  participants: Participant[]
  attendance: Attendance[]
  budgets: Budget[]
  items: BudgetItem[]
  transactions: Transaction[]
  documents: ActivityDocument[]
  generated: GeneratedDocument[]
  photos: ActivityPhoto[]
  minutes: MeetingMinute[]
  evaluations: Evaluation[]
  reports: ActivityReport[]
  audit: AuditEntry[]
}

const emptyRelated: Related = {
  committees: [], positions: [], members: [], schedules: [], participants: [], attendance: [],
  budgets: [], items: [], transactions: [], documents: [], generated: [], photos: [], minutes: [],
  evaluations: [], reports: [], audit: [],
}

function Section({ title, children, actions, description }: { title: string; children: ReactNode; actions?: ReactNode; description?: string }) {
  return (
    <Card className="mb-4">
      <CardHeader>
        <div>
          <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
          {description && <p className="mt-1 text-xs text-slate-400">{description}</p>}
        </div>
        {actions}
      </CardHeader>
      <CardBody>{children}</CardBody>
    </Card>
  )
}

export default function ActivityDetail() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const { lang } = useSettings()
  const [activity, setActivity] = useState<Activity | null>(null)
  const [rel, setRel] = useState<Related>(emptyRelated)
  const [committeeName, setCommitteeName] = useState('')
  const [schedule, setSchedule] = useState({ title: '', starts_at: '', location: '' })
  const [participant, setParticipant] = useState({ name: '', role: '', class_name: '' })
  const [item, setItem] = useState({ description: '', volume: 1, unit: 'unit', unit_price: 0 })
  const [transaction, setTransaction] = useState({
    description: '', amount: 0, transaction_date: new Date().toISOString().slice(0, 10),
    type: 'pengeluaran' as 'pemasukan' | 'pengeluaran', budget_item_id: '',
  })
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoCaption, setPhotoCaption] = useState('')
  const [documentTitle, setDocumentTitle] = useState('')
  const [documentType, setDocumentType] = useState('lampiran')
  const [documentFile, setDocumentFile] = useState<File | null>(null)
  const [minuteTitle, setMinuteTitle] = useState('')
  const [evaluation, setEvaluation] = useState({ name: '', target: '', realization: '', achievement: 0, constraints: '', recommendation: '' })
  const [reportTitle, setReportTitle] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    if (!id) return
    const [
      a, committees, positions, schedules, participants, budgets,
      documents, generated, photos, minutes, evaluations, reports, audit,
    ] = await Promise.all([
      supabase.from('activities').select('*').eq('id', id).maybeSingle(),
      supabase.from('committees').select('*').eq('activity_id', id),
      supabase.from('committee_positions').select('*').order('sequence'),
      supabase.from('activity_schedules').select('*').eq('activity_id', id).order('starts_at'),
      supabase.from('participants').select('*').eq('activity_id', id).order('name'),
      supabase.from('budgets').select('*').eq('activity_id', id),
      supabase.from('activity_documents').select('*').eq('activity_id', id).order('created_at', { ascending: false }),
      supabase.from('generated_documents').select('*').eq('activity_id', id),
      supabase.from('activity_photos').select('*').eq('activity_id', id).order('created_at', { ascending: false }),
      supabase.from('meeting_minutes').select('*').eq('activity_id', id),
      supabase.from('evaluations').select('*').eq('activity_id', id),
      supabase.from('activity_reports').select('*').eq('activity_id', id),
      supabase.from('audit_logs').select('*').eq('entity_id', id).order('created_at', { ascending: false }).limit(30),
    ])
    setActivity((a.data ?? null) as Activity | null)
    const committeeIds = ((committees.data ?? []) as Committee[]).map((c) => c.id)
    const participantIds = ((participants.data ?? []) as Participant[]).map((p) => p.id)
    const budgetIds = ((budgets.data ?? []) as Budget[]).map((b) => b.id)
    const [allMembers, allAttendance, allItems, allTransactions] = await Promise.all([
      supabase.from('committee_members').select('*').in('committee_id', committeeIds.length ? committeeIds : ['00000000-0000-0000-0000-000000000000']),
      supabase.from('attendance').select('*').in('participant_id', participantIds.length ? participantIds : ['00000000-0000-0000-0000-000000000000']),
      supabase.from('budget_items').select('*').in('budget_id', budgetIds.length ? budgetIds : ['00000000-0000-0000-0000-000000000000']).order('sequence'),
      supabase.from('transactions').select('*').in('budget_id', budgetIds.length ? budgetIds : ['00000000-0000-0000-0000-000000000000']).order('transaction_date', { ascending: false }),
    ])
    setRel({
      committees: (committees.data ?? []) as Committee[],
      positions: (positions.data ?? []) as CommitteePosition[],
      members: (allMembers.data ?? []) as CommitteeMember[],
      schedules: (schedules.data ?? []) as ActivitySchedule[],
      participants: (participants.data ?? []) as Participant[],
      attendance: (allAttendance.data ?? []) as Attendance[],
      budgets: (budgets.data ?? []) as Budget[],
      items: (allItems.data ?? []) as BudgetItem[],
      transactions: (allTransactions.data ?? []) as Transaction[],
      documents: (documents.data ?? []) as ActivityDocument[],
      generated: (generated.data ?? []) as GeneratedDocument[],
      photos: (photos.data ?? []) as ActivityPhoto[],
      minutes: (minutes.data ?? []) as MeetingMinute[],
      evaluations: (evaluations.data ?? []) as Evaluation[],
      reports: (reports.data ?? []) as ActivityReport[],
      audit: (audit.data ?? []) as AuditEntry[],
    })
  }
  useEffect(() => { void load() }, [id])

  function notify(error: string | null | undefined) {
    if (error) toast.error(error)
    else { toast.success(t('common.success', lang)); void load() }
  }

  async function createCommittee(event: FormEvent) {
    event.preventDefault()
    if (!id || !committeeName) return
    const { data, error } = await supabase.from('committees').insert({ activity_id: id, name: committeeName, status: 'Dibentuk' }).select('id').single()
    if (data && rel.positions.length) {
      await supabase.from('committee_members').insert(rel.positions.slice(0, 10).map((p) => ({ committee_id: data.id, position_id: p.id, position_name: p.name })))
    }
    setCommitteeName('')
    notify(error?.message)
  }

  async function createSchedule(event: FormEvent) {
    event.preventDefault()
    if (!id || !schedule.starts_at) return
    const { error } = await supabase.from('activity_schedules').insert({
      activity_id: id, title: schedule.title || null, starts_at: schedule.starts_at, location: schedule.location || null,
    })
    setSchedule({ title: '', starts_at: '', location: '' })
    notify(error?.message)
  }

  async function createParticipant(event: FormEvent) {
    event.preventDefault()
    if (!id || !participant.name) return
    const { error } = await supabase.from('participants').insert({
      activity_id: id, name: participant.name, role: participant.role || null, class_name: participant.class_name || null,
    })
    setParticipant({ name: '', role: '', class_name: '' })
    notify(error?.message)
  }

  async function toggleAttendance(participantId: string, scheduleId: string | null, current: Attendance | undefined) {
    const next = current?.status === 'Hadir' ? 'Tidak hadir' : 'Hadir'
    if (current) {
      const { error } = await supabase.from('attendance').update({ status: next }).eq('id', current.id)
      notify(error?.message)
    } else {
      const { error } = await supabase.from('attendance').insert({ participant_id: participantId, schedule_id: scheduleId, status: next })
      notify(error?.message)
    }
  }

  async function createBudget(event: FormEvent) {
    event.preventDefault()
    if (!id || !item.description) return
    let budget = rel.budgets[0]
    if (!budget) {
      const { data, error } = await supabase.from('budgets').insert({
        activity_id: id, academic_year_id: activity?.academic_year_id,
        title: `RAB ${activity?.name ?? ''}`,
        funding_source: activity?.funding_source ?? null,
        planned_total: Number(activity?.estimated_budget ?? 0),
      }).select('*').single()
      if (error) { notify(error.message); return }
      budget = data as Budget
    }
    const { error } = await supabase.from('budget_items').insert({
      budget_id: budget.id, description: item.description, volume: Number(item.volume),
      unit: item.unit, unit_price: Number(item.unit_price), amount: Number(item.volume) * Number(item.unit_price),
      sequence: rel.items.length + 1,
    })
    setItem({ description: '', volume: 1, unit: 'unit', unit_price: 0 })
    notify(error?.message)
  }

  async function createTransaction(event: FormEvent) {
    event.preventDefault()
    const budget = rel.budgets[0]
    if (!budget || !transaction.description || Number(transaction.amount) <= 0) {
      toast.error(lang === 'id' ? 'Uraian dan jumlah transaksi wajib' : 'Description and amount are required')
      return
    }
    setBusy(true)
    let proofPath: string | null = null
    if (proofFile) {
      const uploaded = await uploadFile('transaction-proofs', makeObjectPath(`${activity?.academic_year_id ?? 'all'}/${id}`, proofFile), proofFile)
      if (uploaded.error) { toast.error(uploaded.error); setBusy(false); return }
      proofPath = uploaded.path
    }
    const userId = (await supabase.auth.getUser()).data.user?.id ?? null
    const { error } = await supabase.from('transactions').insert({
      budget_id: budget.id,
      budget_item_id: transaction.budget_item_id || null,
      transaction_date: transaction.transaction_date,
      description: transaction.description,
      amount: Number(transaction.amount),
      type: transaction.type,
      proof_path: proofPath,
      reference: null,
      recorded_by: userId,
    })
    if (error && proofPath) await removeFile('transaction-proofs', proofPath)
    setBusy(false)
    if (error) toast.error(error.message)
    else {
      toast.success(t('common.success', lang))
      setTransaction({ ...transaction, description: '', amount: 0, budget_item_id: '' })
      setProofFile(null)
      void load()
    }
  }

  async function deleteTransaction(row: Transaction) {
    const message = lang === 'id' ? 'Hapus transaksi ini?' : 'Delete this transaction?'
    if (!window.confirm(message)) return
    const { error } = await supabase.from('transactions').delete().eq('id', row.id)
    if (error) { toast.error(error.message); return }
    if (row.proof_path) await removeFile('transaction-proofs', row.proof_path)
    notify(null)
  }

  async function createPhoto(event: FormEvent) {
    event.preventDefault()
    if (!id || !photoFile) return
    setBusy(true)
    const uploaded = await uploadFile('activity-photos', makeObjectPath(`${activity?.academic_year_id ?? 'all'}/${id}`, photoFile), photoFile)
    if (uploaded.error) { toast.error(uploaded.error); setBusy(false); return }
    const userId = (await supabase.auth.getUser()).data.user?.id ?? null
    const { error } = await supabase.from('activity_photos').insert({
      activity_id: id, file_path: uploaded.path, caption: photoCaption || null, uploaded_by: userId,
    })
    if (error) await removeFile('activity-photos', uploaded.path)
    setBusy(false)
    if (error) toast.error(error.message)
    else {
      setPhotoFile(null); setPhotoCaption(''); toast.success(t('common.success', lang)); void load()
    }
  }

  async function createDocument(event: FormEvent) {
    event.preventDefault()
    if (!id || !documentTitle || !documentFile) return
    setBusy(true)
    const uploaded = await uploadFile('activity-documents', makeObjectPath(`${activity?.academic_year_id ?? 'all'}/${id}`, documentFile), documentFile)
    if (uploaded.error) { toast.error(uploaded.error); setBusy(false); return }
    const userId = (await supabase.auth.getUser()).data.user?.id ?? null
    const { error } = await supabase.from('activity_documents').insert({
      activity_id: id, title: documentTitle, doc_type: documentType, file_path: uploaded.path,
      file_size: documentFile.size, mime_type: documentFile.type || null, uploaded_by: userId,
    })
    if (error) await removeFile('activity-documents', uploaded.path)
    setBusy(false)
    if (error) toast.error(error.message)
    else {
      setDocumentTitle(''); setDocumentFile(null); toast.success(t('common.success', lang)); void load()
    }
  }

  async function createMinute(event: FormEvent) {
    event.preventDefault()
    if (!id || !minuteTitle) return
    const { error } = await supabase.from('meeting_minutes').insert({ activity_id: id, title: minuteTitle, document_type: 'berita_acara' })
    setMinuteTitle('')
    notify(error?.message)
  }

  async function createEvaluation(event: FormEvent) {
    event.preventDefault()
    if (!id || !evaluation.name) return
    const { error } = await supabase.from('evaluations').insert({
      activity_id: id, name: evaluation.name, target: evaluation.target || null,
      realization: evaluation.realization || null, achievement: Number(evaluation.achievement),
      constraints: evaluation.constraints || null, recommendation: evaluation.recommendation || null,
    })
    setEvaluation({ name: '', target: '', realization: '', achievement: 0, constraints: '', recommendation: '' })
    notify(error?.message)
  }

  async function createReport(event: FormEvent) {
    event.preventDefault()
    if (!id || !reportTitle) return
    const { error } = await supabase.from('activity_reports').insert({ activity_id: id, title: reportTitle, report_type: 'laporan_kegiatan' })
    setReportTitle('')
    notify(error?.message)
  }

  const tabs = [
    ['summary', t('act.summary', lang)], ['planning', t('act.planning', lang)], ['committee', t('act.committee', lang)],
    ['schedule', t('act.schedule', lang)], ['participants', t('act.participants', lang)], ['presence', t('act.presence', lang)],
    ['budget', t('nav.budget', lang)], ['documents', t('act.documents', lang)], ['photos', t('act.photos', lang)],
    ['minutes', t('act.minutes', lang)], ['evaluation', t('act.evaluation', lang)], ['report', t('act.report', lang)],
    ['history', t('act.history', lang)],
  ]
  const requestedTab = searchParams.get('tab')
  const defaultTab = tabs.some(([value]) => value === requestedTab) ? requestedTab! : 'summary'

  if (!activity) return <div className="py-12 text-center text-sm text-slate-500">{t('common.loading', lang)}</div>

  const plannedTotal = rel.items.reduce((sum, row) => sum + Number(row.amount ?? 0), 0)
  const realizedTotal = rel.budgets.reduce((sum, row) => sum + Number(row.realized_total ?? 0), 0)
  const difference = realizedTotal - plannedTotal
  const budget = rel.budgets[0]

  return (
    <div>
      <div className="mb-5">
        <Link to="/kegiatan" className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"><ArrowLeft size={14} />{t('common.back', lang)}</Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{activity.name}</h1>
            <p className="mt-1 text-sm text-slate-500">{formatDate(activity.day_date, lang)} · {activity.place ?? '—'} · {activity.responsible_person ?? '—'}</p>
          </div>
          <div className="flex gap-2">
            <Badge tone={statusTone(activity.status)}>{translateStatus(activity.status, lang)}</Badge>
            <Link to={`/dokumen?activity=${activity.id}`}><Button size="sm" variant="secondary"><FileText size={14} />{t('doc.generate', lang)}</Button></Link>
          </div>
        </div>
      </div>

      <Tabs defaultValue={defaultTab}>
        <TabsList>{tabs.map(([value, label]) => <TabsTrigger key={value} value={value}>{label}</TabsTrigger>)}</TabsList>

        <TabsContent value="summary">
          <Section title={t('act.summary', lang)}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {([
                [t('act.program', lang), activity.program_id ?? '—'],
                [lang === 'id' ? 'Nomor kegiatan' : 'Activity number', activity.number ?? '—'],
                [t('act.date', lang), formatDate(activity.day_date, lang)],
                [t('act.time', lang), activity.time ?? '—'],
                [t('act.place', lang), activity.place ?? '—'],
                [lang === 'id' ? 'Penyelenggara' : 'Organizer', activity.organizer ?? '—'],
                [t('program.responsible', lang), activity.responsible_person ?? '—'],
                [t('act.chair', lang), activity.chairman ?? '—'],
                [lang === 'id' ? 'Target peserta' : 'Target participants', number(activity.target_count ?? 0)],
                [t('program.budget', lang), formatMoney(activity.estimated_budget, lang)],
                [t('program.funding', lang), activity.funding_source ?? '—'],
                [t('common.notes', lang), activity.notes ?? '—'],
              ] as [string, string][]).map(([label, value]) => <div key={label}><p className="text-[10px] font-semibold uppercase text-slate-400">{label}</p><p className="mt-1 text-sm text-slate-700">{value}</p></div>)}
            </div>
          </Section>
        </TabsContent>

        <TabsContent value="planning">
          <Section title={t('program.background', lang)}><p className="whitespace-pre-wrap text-sm text-slate-600">{activity.background ?? '—'}</p></Section>
          <Section title={t('program.goals', lang)}><p className="whitespace-pre-wrap text-sm text-slate-600">{activity.purpose ?? '—'}</p></Section>
          <Section title={t('program.legal', lang)}><p className="whitespace-pre-wrap text-sm text-slate-600">{activity.legal_basis ?? '—'}</p></Section>
          <Section title={lang === 'id' ? 'Susunan acara' : 'Run of show'}>
            {safeJsonArray(activity.run_of_show).length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : (
              <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-600">{safeJsonArray(activity.run_of_show).map((v, i) => <li key={i}>{String(v)}</li>)}</ol>
            )}
          </Section>
          <Section title={lang === 'id' ? 'Kebutuhan perlengkapan' : 'Equipment'}>
            {safeJsonArray(activity.equipment).length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : (
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">{safeJsonArray(activity.equipment).map((v, i) => <li key={i}>{String(v)}</li>)}</ul>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="committee">
          <Section title={lang === 'id' ? 'Panitia kegiatan' : 'Activity committee'} actions={<form onSubmit={createCommittee} className="flex gap-2"><Input className="h-9 w-48" placeholder={lang === 'id' ? 'Nama panitia' : 'Committee name'} value={committeeName} onChange={(e) => setCommitteeName(e.target.value)} /><Button size="sm" type="submit"><Plus size={14} />{t('common.add', lang)}</Button></form>}>
            {rel.committees.length === 0 ? <EmptyState title={t('common.noData', lang)} /> : rel.committees.map((c) => (
              <div key={c.id} className="mb-4 rounded-lg border border-slate-200">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2 text-sm font-medium">{c.name}<Badge tone={statusTone(c.status)}>{c.status}</Badge></div>
                <DataTable headers={[lang === 'id' ? 'Jabatan' : 'Position', lang === 'id' ? 'Nama' : 'Name', t('common.notes', lang)]}>
                  {rel.members.filter((m) => m.committee_id === c.id).map((m) => <tr key={m.id}><td className="px-4 py-2 text-sm">{m.position_name ?? rel.positions.find((p) => p.id === m.position_id)?.name ?? '—'}</td><td className="px-4 py-2 text-sm text-slate-600">{m.custom_name ?? '—'}</td><td className="px-4 py-2 text-xs text-slate-400">{m.duties ?? '—'}</td></tr>)}
                </DataTable>
                <div className="p-3"><Link to={`/dokumen?activity=${activity.id}&type=SK`} className="text-xs font-semibold text-primary hover:underline">{lang === 'id' ? 'Buat SK panitia' : 'Generate committee decree'} →</Link></div>
              </div>
            ))}
          </Section>
        </TabsContent>

        <TabsContent value="schedule">
          <Section title={t('act.schedule', lang)} actions={<form onSubmit={createSchedule} className="flex flex-wrap gap-2"><Input className="h-9 w-36" placeholder={lang === 'id' ? 'Judul sesi' : 'Session'} value={schedule.title} onChange={(e) => setSchedule({ ...schedule, title: e.target.value })} /><Input className="h-9 w-48" type="datetime-local" value={schedule.starts_at} onChange={(e) => setSchedule({ ...schedule, starts_at: e.target.value })} /><Input className="h-9 w-36" placeholder={t('common.location', lang)} value={schedule.location} onChange={(e) => setSchedule({ ...schedule, location: e.target.value })} /><Button size="sm" type="submit"><Plus size={14} /></Button></form>}>
            {rel.schedules.length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : <DataTable headers={[lang === 'id' ? 'Sesi' : 'Session', lang === 'id' ? 'Mulai' : 'Starts', t('common.location', lang)]}>{rel.schedules.map((s) => <tr key={s.id}><td className="px-4 py-2 text-sm">{s.title ?? '—'}</td><td className="px-4 py-2 text-sm">{formatDate(s.starts_at, lang)}</td><td className="px-4 py-2 text-sm">{s.location ?? '—'}</td></tr>)}</DataTable>}
          </Section>
        </TabsContent>

        <TabsContent value="participants">
          <Section title={t('act.participants', lang)} actions={<form onSubmit={createParticipant} className="flex flex-wrap gap-2"><Input className="h-9 w-48" placeholder={t('common.name', lang)} value={participant.name} onChange={(e) => setParticipant({ ...participant, name: e.target.value })} /><Input className="h-9 w-32" placeholder={lang === 'id' ? 'Jabatan/Kelas' : 'Role/Class'} value={participant.role} onChange={(e) => setParticipant({ ...participant, role: e.target.value })} /><Button size="sm" type="submit"><Plus size={14} /></Button></form>}>
            {rel.participants.length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : <DataTable headers={['No', t('common.name', lang), lang === 'id' ? 'Jabatan/Kelas' : 'Role/Class', lang === 'id' ? 'Instansi' : 'Institution']}>{rel.participants.map((p, i) => <tr key={p.id}><td className="px-4 py-2 text-xs">{i + 1}</td><td className="px-4 py-2 text-sm">{p.name}</td><td className="px-4 py-2 text-sm">{p.role ?? p.class_name ?? '—'}</td><td className="px-4 py-2 text-sm">{p.institution ?? '—'}</td></tr>)}</DataTable>}
          </Section>
        </TabsContent>

        <TabsContent value="presence">
          <Section title={t('act.presence', lang)}>
            {rel.participants.length === 0 ? <p className="text-sm text-slate-400">{lang === 'id' ? 'Tambahkan peserta terlebih dahulu.' : 'Add participants first.'}</p> : (
              <div className="space-y-3">
                {rel.schedules.length === 0 && <p className="text-xs text-slate-400">{lang === 'id' ? 'Presensi umum (tanpa sesi).' : 'General attendance (no sessions).'}</p>}
                {[...rel.schedules, { id: '', title: '' } as ActivitySchedule].map((s) => (
                  <div key={s.id || 'all'}>
                    <p className="mb-2 text-xs font-semibold text-slate-500">{s.title || (lang === 'id' ? 'Semua sesi' : 'All sessions')}</p>
                    <DataTable headers={[t('common.name', lang), t('common.status', lang), '']}>{rel.participants.map((p) => {
                      const record = rel.attendance.find((at) => at.participant_id === p.id && (s.id ? at.schedule_id === s.id : !at.schedule_id))
                      return <tr key={p.id}><td className="px-4 py-2 text-sm">{p.name}</td><td className="px-4 py-2"><Badge tone={record?.status === 'Hadir' ? 'success' : 'neutral'}>{record?.status ?? '—'}</Badge></td><td className="px-4 py-2"><Button size="sm" variant="ghost" onClick={() => void toggleAttendance(p.id, s.id || null, record)}>{record?.status === 'Hadir' ? (lang === 'id' ? 'Tandai alpa' : 'Mark absent') : (lang === 'id' ? 'Tandai hadir' : 'Mark present')}</Button></td></tr>
                    })}</DataTable>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="budget">
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <Card className="p-4"><p className="text-xs font-medium uppercase text-slate-500">{t('fin.planned', lang)}</p><p className="mt-1 text-xl font-bold tabular-nums">{formatMoney(plannedTotal, lang)}</p></Card>
            <Card className="p-4"><p className="text-xs font-medium uppercase text-slate-500">{t('fin.realized', lang)}</p><p className="mt-1 text-xl font-bold tabular-nums text-accent">{formatMoney(realizedTotal, lang)}</p></Card>
            <Card className="p-4"><p className="text-xs font-medium uppercase text-slate-500">{t('fin.difference', lang)}</p><p className={`mt-1 text-xl font-bold tabular-nums ${difference > 0 ? 'text-amber-600' : ''}`}>{formatMoney(difference, lang)}</p></Card>
          </div>

          <Section title="RAB" actions={<form onSubmit={createBudget} className="flex flex-wrap gap-2"><Input className="h-9 w-56" placeholder={lang === 'id' ? 'Uraian' : 'Description'} value={item.description} onChange={(e) => setItem({ ...item, description: e.target.value })} /><Input className="h-9 w-20" type="number" min={1} value={item.volume} onChange={(e) => setItem({ ...item, volume: Number(e.target.value) })} /><Input className="h-9 w-24" value={item.unit} onChange={(e) => setItem({ ...item, unit: e.target.value })} /><Input className="h-9 w-28" type="number" min={0} value={item.unit_price} onChange={(e) => setItem({ ...item, unit_price: Number(e.target.value) })} /><Button size="sm" type="submit"><Plus size={14} /></Button></form>}>
            {rel.items.length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : (
              <DataTable headers={['No', lang === 'id' ? 'Uraian' : 'Description', 'Volume', 'Satuan', lang === 'id' ? 'Harga satuan' : 'Unit price', t('fin.planned', lang), t('fin.realized', lang), t('fin.difference', lang)]}>
                {rel.items.map((b, i) => {
                  const diff = Number(b.realized ?? 0) - Number(b.amount ?? 0)
                  return (
                    <tr key={b.id}>
                      <td className="px-4 py-2 text-xs">{i + 1}</td>
                      <td className="px-4 py-2 text-sm">{b.description}</td>
                      <td className="px-4 py-2 text-sm">{b.volume}</td>
                      <td className="px-4 py-2 text-sm">{b.unit}</td>
                      <td className="px-4 py-2 text-sm">{formatMoney(b.unit_price, lang)}</td>
                      <td className="px-4 py-2 text-sm tabular-nums">{formatMoney(b.amount, lang)}</td>
                      <td className="px-4 py-2 text-sm tabular-nums text-accent">{formatMoney(b.realized, lang)}</td>
                      <td className={`px-4 py-2 text-sm font-semibold tabular-nums ${diff > 0 ? 'text-amber-600' : ''}`}>{formatMoney(diff, lang)}</td>
                    </tr>
                  )
                })}
              </DataTable>
            )}
          </Section>

          <Section title={t('fin.transactions', lang)} description={t('fin.privateNote', lang)} actions={
            <form onSubmit={createTransaction} className="flex flex-wrap gap-2">
              <Input className="h-9 w-40" type="date" value={transaction.transaction_date} onChange={(e) => setTransaction({ ...transaction, transaction_date: e.target.value })} />
              <Select className="h-9 w-44" value={transaction.budget_item_id} onChange={(e) => setTransaction({ ...transaction, budget_item_id: e.target.value })}>
                <option value="">{t('fin.budgetItem', lang)}</option>
                {rel.items.map((b) => <option key={b.id} value={b.id}>{b.description}</option>)}
              </Select>
              <Input className="h-9 w-48" placeholder={lang === 'id' ? 'Uraian transaksi' : 'Description'} value={transaction.description} onChange={(e) => setTransaction({ ...transaction, description: e.target.value })} />
              <Select className="h-9 w-32" value={transaction.type} onChange={(e) => setTransaction({ ...transaction, type: e.target.value as 'pemasukan' | 'pengeluaran' })}>
                <option value="pengeluaran">{lang === 'id' ? 'Pengeluaran' : 'Expense'}</option>
                <option value="pemasukan">{lang === 'id' ? 'Pemasukan' : 'Income'}</option>
              </Select>
              <Input className="h-9 w-32" type="number" min={0} value={transaction.amount || ''} placeholder={lang === 'id' ? 'Jumlah' : 'Amount'} onChange={(e) => setTransaction({ ...transaction, amount: Number(e.target.value) })} />
              <Input className="h-9 w-52" type="file" onChange={(e) => setProofFile(e.target.files?.[0] ?? null)} />
              <Button size="sm" type="submit" disabled={busy || !budget}>{busy ? '…' : t('common.add', lang)}</Button>
            </form>
          }>
            {!budget ? <p className="text-sm text-slate-400">{t('fin.budgetNotReady', lang)}</p> : rel.transactions.length === 0 ? (
              <p className="text-sm text-slate-400">{t('fin.noTransactions', lang)}</p>
            ) : (
              <DataTable headers={[t('common.date', lang), lang === 'id' ? 'Uraian' : 'Description', t('fin.budgetItem', lang), t('common.status', lang), lang === 'id' ? 'Jumlah' : 'Amount', t('fin.proof', lang), '']}>
                {rel.transactions.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-2 text-sm">{formatDate(row.transaction_date, lang)}</td>
                    <td className="px-4 py-2 text-sm">{row.description}</td>
                    <td className="px-4 py-2 text-xs text-slate-500">{rel.items.find((b) => b.id === row.budget_item_id)?.description ?? '—'}</td>
                    <td className="px-4 py-2"><Badge tone={row.type === 'pemasukan' ? 'success' : 'neutral'}>{row.type === 'pemasukan' ? (lang === 'id' ? 'Pemasukan' : 'Income') : (lang === 'id' ? 'Pengeluaran' : 'Expense')}</Badge></td>
                    <td className="px-4 py-2 text-sm tabular-nums">{formatMoney(row.amount, lang)}</td>
                    <td className="px-4 py-2"><StorageLink bucket="transaction-proofs" path={row.proof_path} /></td>
                    <td className="px-4 py-2"><Button size="sm" variant="ghost" onClick={() => void deleteTransaction(row)} aria-label={t('common.delete', lang)}><Trash2 size={14} /></Button></td>
                  </tr>
                ))}
              </DataTable>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="documents">
          <Section title={t('act.documents', lang)} description={t('fin.privateNote', lang)} actions={
            <form onSubmit={createDocument} className="flex flex-wrap gap-2">
              <Input className="h-9 w-48" placeholder={t('fin.docTitle', lang)} value={documentTitle} onChange={(e) => setDocumentTitle(e.target.value)} />
              <Input className="h-9 w-36" placeholder={t('fin.docType', lang)} value={documentType} onChange={(e) => setDocumentType(e.target.value)} />
              <Input className="h-9 w-56" type="file" onChange={(e) => setDocumentFile(e.target.files?.[0] ?? null)} />
              <Button size="sm" type="submit" disabled={busy}>{busy ? '…' : <><Upload size={14} />{t('fin.uploadDocument', lang)}</>}</Button>
            </form>
          }>
            <Link to={`/dokumen?activity=${activity.id}`} className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"><FileText size={15} />{t('doc.generate', lang)}</Link>
            {[...rel.generated, ...rel.documents].length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : (
              <ul className="space-y-2">
                {rel.generated.map((d) => <li key={d.id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm"><span>{d.title}</span><Badge tone={statusTone(d.status)}>{translateStatus(d.status, lang)}</Badge></li>)}
                {rel.documents.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-sm">
                    <span>{d.title}<span className="ml-2 text-xs text-slate-400">{d.doc_type ?? '—'}</span></span>
                    <StorageLink bucket="activity-documents" path={d.file_path} />
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="photos">
          <Section title={t('act.photos', lang)} description={t('fin.privateNote', lang)} actions={
            <form onSubmit={createPhoto} className="flex flex-wrap gap-2">
              <Input className="h-9 w-56" placeholder={t('fin.caption', lang)} value={photoCaption} onChange={(e) => setPhotoCaption(e.target.value)} />
              <Input className="h-9 w-64" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)} />
              <Button size="sm" type="submit" disabled={busy}>{busy ? '…' : <><Upload size={14} />{t('fin.uploadPhoto', lang)}</>}</Button>
            </form>
          }>
            {rel.photos.length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : (
              <div className="grid gap-3 sm:grid-cols-3">
                {rel.photos.map((p) => (
                  <figure key={p.id} className="rounded-lg border border-slate-200 p-2">
                    <StorageImage bucket="activity-photos" path={p.file_path} alt={p.caption ?? 'Foto kegiatan'} />
                    <figcaption className="mt-2 text-xs text-slate-500">{p.caption ?? '—'}</figcaption>
                  </figure>
                ))}
              </div>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="minutes">
          <Section title={t('act.minutes', lang)} actions={<form onSubmit={createMinute} className="flex gap-2"><Input className="h-9 w-56" placeholder={lang === 'id' ? 'Judul berita acara' : 'Minutes title'} value={minuteTitle} onChange={(e) => setMinuteTitle(e.target.value)} /><Button size="sm" type="submit"><Plus size={14} /></Button></form>}>
            {rel.minutes.length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : <DataTable headers={[t('common.name', lang), t('common.date', lang), 'Jenis']}>{rel.minutes.map((m) => <tr key={m.id}><td className="px-4 py-2 text-sm">{m.title}</td><td className="px-4 py-2 text-sm">{formatDate(m.day_date, lang)}</td><td className="px-4 py-2 text-xs">{m.document_type}</td></tr>)}</DataTable>}
          </Section>
        </TabsContent>

        <TabsContent value="evaluation">
          <Section title={t('act.evaluation', lang)} actions={<form onSubmit={createEvaluation} className="flex flex-wrap gap-2"><Input className="h-9 w-48" placeholder={lang === 'id' ? 'Indikator' : 'Indicator'} value={evaluation.name} onChange={(e) => setEvaluation({ ...evaluation, name: e.target.value })} /><Input className="h-9 w-28" type="number" placeholder="%" min={0} max={100} value={evaluation.achievement} onChange={(e) => setEvaluation({ ...evaluation, achievement: Number(e.target.value) })} /><Button size="sm" type="submit"><Plus size={14} /></Button></form>}>
            {rel.evaluations.length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : <DataTable headers={[lang === 'id' ? 'Indikator' : 'Indicator', 'Target', 'Realisasi', lang === 'id' ? 'Capaian' : 'Achievement', lang === 'id' ? 'Rekomendasi' : 'Recommendation']}>{rel.evaluations.map((e) => <tr key={e.id}><td className="px-4 py-2 text-sm">{e.name}</td><td className="px-4 py-2 text-sm">{e.target ?? '—'}</td><td className="px-4 py-2 text-sm">{e.realization ?? '—'}</td><td className="px-4 py-2 text-sm font-semibold">{e.achievement ?? 0}%</td><td className="px-4 py-2 text-xs">{e.recommendation ?? '—'}</td></tr>)}</DataTable>}
          </Section>
        </TabsContent>

        <TabsContent value="report">
          <Section title={t('act.report', lang)} actions={<form onSubmit={createReport} className="flex gap-2"><Input className="h-9 w-56" placeholder={lang === 'id' ? 'Judul laporan' : 'Report title'} value={reportTitle} onChange={(e) => setReportTitle(e.target.value)} /><Button size="sm" type="submit"><Plus size={14} /></Button></form>}>
            {rel.reports.length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : <DataTable headers={[t('common.name', lang), 'Jenis', t('common.status', lang)]}>{rel.reports.map((r) => <tr key={r.id}><td className="px-4 py-2 text-sm">{r.title}</td><td className="px-4 py-2 text-xs">{r.report_type}</td><td className="px-4 py-2"><Badge tone={statusTone(r.status)}>{r.status}</Badge></td></tr>)}</DataTable>}
          </Section>
        </TabsContent>

        <TabsContent value="history">
          <Section title={t('act.history', lang)}>
            {rel.audit.length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : <ul className="space-y-2">{rel.audit.map((a) => <li key={a.id} className="flex items-center justify-between border-b border-slate-100 py-2 text-sm"><span className="text-slate-600">{a.action} · {a.entity_type}</span><span className="text-xs text-slate-400">{formatDate(a.created_at, lang)}</span></li>)}</ul>}
          </Section>
        </TabsContent>
      </Tabs>
    </div>
  )
}
