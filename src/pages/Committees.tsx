import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useSettings } from '@/contexts/SettingsContext'
import { Badge, Button, Card, CardBody, CardHeader, DataTable, Dialog, DialogContent, DialogTrigger, EmptyState, Field, Input, PageHeader, Select } from '@/components/ui'
import { t } from '@/lib/i18n'
import { formatDate } from '@/lib/utils'
import type { Activity, Committee, CommitteeMember, CommitteePosition, StaffMember } from '@/lib/types'

export default function Committees() {
  const { lang } = useSettings()
  const [committees, setCommittees] = useState<Committee[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [members, setMembers] = useState<CommitteeMember[]>([])
  const [positions, setPositions] = useState<CommitteePosition[]>([])
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ activity_id: '', name: '', staff_id: '', position_id: '', custom_name: '' })

  const load = async () => {
    const [c, a, p, s, st] = await Promise.all([
      supabase.from('committees').select('*').order('created_at', { ascending: false }),
      supabase.from('activities').select('*').order('name'),
      supabase.from('committee_positions').select('*').order('sequence'),
      supabase.from('committee_members').select('*'),
      supabase.from('staff').select('*').order('name'),
    ])
    setCommittees((c.data ?? []) as Committee[])
    setActivities((a.data ?? []) as Activity[])
    setPositions((p.data ?? []) as CommitteePosition[])
    setMembers((s.data ?? []) as CommitteeMember[])
    setStaff((st.data ?? []) as StaffMember[])
  }
  useEffect(() => { void load() }, [])

  async function createCommittee() {
    if (!form.activity_id || !form.name) return
    const { error } = await supabase.from('committees').insert({ activity_id: form.activity_id, name: form.name, status: 'Dibentuk' })
    notify(error?.message)
    if (!error) setOpen(false)
  }

  async function addMember() {
    const committee = committees[0]
    if (!committee || (!form.staff_id && !form.custom_name)) return
    const selected = staff.find((s) => s.id === form.staff_id)
    const { error } = await supabase.from('committee_members').insert({
      committee_id: committee.id,
      position_id: form.position_id || null,
      position_name: positions.find((p) => p.id === form.position_id)?.name ?? null,
      staff_id: form.staff_id || null,
      custom_name: selected ? undefined : (form.custom_name || null),
    })
    notify(error?.message)
  }

  function notify(error?: string | null) {
    if (error) toast.error(error)
    else { toast.success(t('common.success', lang)); void load() }
  }

  return (
    <div>
      <PageHeader title={t('nav.committees', lang)} subtitle={lang === 'id' ? 'Struktur jabatan fleksibel, anggota dari master data, dan SK langsung dari struktur' : 'Flexible positions, members from master data, and decrees generated from the structure'} actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus size={15} />{lang === 'id' ? 'Panitia baru' : 'New committee'}</Button></DialogTrigger>
          <DialogContent title={lang === 'id' ? 'Bentuk panitia' : 'Form committee'}>
            <div className="space-y-3">
              <Field label={t('act.program', lang)}><Select value={form.activity_id} onChange={(e) => setForm({ ...form, activity_id: e.target.value })}><option value="">—</option>{activities.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select></Field>
              <Field label={t('common.name', lang)}><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
              <Button onClick={() => void createCommittee()}>{t('common.save', lang)}</Button>
            </div>
          </DialogContent>
        </Dialog>
      } />

      <Card className="mb-5">
        <CardHeader><h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'Tambah anggota ke panitia terbaru' : 'Add member to latest committee'}</h2></CardHeader>
        <CardBody>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={lang === 'id' ? 'Jabatan' : 'Position'}><Select value={form.position_id} onChange={(e) => setForm({ ...form, position_id: e.target.value })}><option value="">—</option>{positions.map((p) => <option key={p.id} value={p.id}>{lang === 'en' && p.name_en ? p.name_en : p.name}</option>)}</Select></Field>
            <Field label={lang === 'id' ? 'Dari master data' : 'From master data'}><Select value={form.staff_id} onChange={(e) => setForm({ ...form, staff_id: e.target.value })}><option value="">— manual —</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
            <Field label={lang === 'id' ? 'Nama manual' : 'Manual name'}><Input value={form.custom_name} onChange={(e) => setForm({ ...form, custom_name: e.target.value })} /></Field>
            <div className="flex items-end"><Button variant="secondary" onClick={() => void addMember()}><Plus size={15} />{t('common.add', lang)}</Button></div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader><h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'Daftar panitia' : 'Committees'}</h2></CardHeader>
        {committees.length === 0 ? <div className="p-5"><EmptyState title={t('common.noData', lang)} /></div> : (
          <DataTable headers={[t('common.name', lang), t('act.program', lang), lang === 'id' ? 'Anggota' : 'Members', t('common.status', lang), '']}>
            {committees.map((c) => {
              const activity = activities.find((a) => a.id === c.activity_id)
              const count = members.filter((m) => m.committee_id === c.id).length
              return <tr key={c.id}>
                <td className="px-4 py-3 text-sm font-medium text-slate-800">{c.name}<p className="text-xs text-slate-400">{c.sk_number ?? ''}</p></td>
                <td className="px-4 py-3 text-xs text-slate-500">{activity?.name ?? '—'}</td>
                <td className="px-4 py-3 text-sm">{count} orang</td>
                <td className="px-4 py-3"><Badge tone={c.status === 'Aktif' ? 'success' : 'neutral'}>{c.status}</Badge></td>
                <td className="px-4 py-3">
                  {activity && <Link to={`/dokumen?activity=${activity.id}&type=SK`} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"><FileText size={13} />SK</Link>}
                  <span className="mx-2 text-slate-200">|</span>
                  <Link to={`/kegiatan/${c.activity_id}`} className="text-xs font-semibold text-primary hover:underline">{formatDate(c.established_at, lang)} {lang === 'id' ? 'detail' : 'detail'}</Link>
                </td>
              </tr>
            })}
          </DataTable>
        )}
      </Card>
    </div>
  )
}
