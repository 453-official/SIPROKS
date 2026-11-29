import { useEffect, useState, type FormEvent } from 'react'
import { Plus, Save } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useSettings } from '@/contexts/SettingsContext'
import { Badge, Button, Card, CardBody, CardHeader, DataTable, Field, Input, PageHeader, Spinner, Tabs, TabsContent, TabsList, TabsTrigger, Textarea } from '@/components/ui'
import { t } from '@/lib/i18n'
import { formatDate } from '@/lib/utils'
import type { Goal, Mission, OrganizationMember, SchoolProfile, StaffMember } from '@/lib/types'

export default function SchoolProfile() {
  const { lang } = useSettings()
  const { hasRole } = useAuth()
  const canEdit = hasRole('administrator')
  const [profile, setProfile] = useState<SchoolProfile | null>(null)
  const [missions, setMissions] = useState<Mission[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [org, setOrg] = useState<OrganizationMember[]>([])
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [loading, setLoading] = useState(true)
  const [newOrg, setNewOrg] = useState({ position_code: '', position_name: '', person_name: '', staff_id: '', valid_from: new Date().toISOString().slice(0, 10) })

  const load = async () => {
    const [p, m, g, o, s] = await Promise.all([
      supabase.from('school_profiles').select('*').limit(1).maybeSingle(),
      supabase.from('school_missions').select('*').order('sequence'),
      supabase.from('school_goals').select('*').order('sequence'),
      supabase.from('organizational_structures').select('*').order('position_name'),
      supabase.from('staff').select('*').order('name'),
    ])
    setProfile((p.data ?? null) as SchoolProfile | null)
    setMissions((m.data ?? []) as Mission[])
    setGoals((g.data ?? []) as Goal[])
    setOrg((o.data ?? []) as OrganizationMember[])
    setStaff((s.data ?? []) as StaffMember[])
    setLoading(false)
  }
  useEffect(() => { void load() }, [])

  async function saveProfile(event: FormEvent) {
    event.preventDefault()
    if (!profile) return
    const { error } = await supabase.from('school_profiles').update({
      name: profile.name, name_en: profile.name_en, yayasan: profile.yayasan, address: profile.address,
      city: profile.city, province: profile.province, headmaster: profile.headmaster,
      level: profile.level, curriculum: profile.curriculum, effective_days: profile.effective_days,
      phone: profile.phone, email: profile.email,
    }).eq('id', profile.id)
    if (error) toast.error(error.message)
    else toast.success(t('common.success', lang))
  }

  async function saveText(table: 'school_missions' | 'school_goals', id: string, statement: string) {
    const { error } = await supabase.from(table).update({ statement }).eq('id', id)
    if (error) toast.error(error.message)
    else toast.success(t('common.success', lang))
  }

  async function addText(table: 'school_missions' | 'school_goals') {
    if (!profile) return
    const { error } = await supabase.from(table).insert({
      school_profile_id: profile.id, statement: table === 'school_missions' ? 'Misi baru' : 'Tujuan baru',
      sequence: (table === 'school_missions' ? missions.length : goals.length) + 1,
    })
    if (error) toast.error(error.message)
    else void load()
  }

  async function addOrg(event: FormEvent) {
    event.preventDefault()
    if (!profile || !newOrg.position_name.trim()) return
    const { error } = await supabase.from('organizational_structures').insert({
      school_profile_id: profile.id,
      staff_id: newOrg.staff_id || null,
      position_code: newOrg.position_code || newOrg.position_name.toLowerCase().replace(/\s+/g, '_'),
      position_name: newOrg.position_name,
      person_name: newOrg.person_name || staff.find((s) => s.id === newOrg.staff_id)?.name || null,
      valid_from: newOrg.valid_from,
      is_active: true,
    })
    if (error) toast.error(error.message)
    else { toast.success(t('common.success', lang)); setNewOrg({ ...newOrg, position_code: '', position_name: '', person_name: '', staff_id: '' }); void load() }
  }

  async function closePeriod(id: string) {
    const { error } = await supabase.from('organizational_structures').update({
      valid_to: new Date().toISOString().slice(0, 10), is_active: false,
    }).eq('id', id)
    if (error) toast.error(error.message)
    else { toast.success(t('common.success', lang)); void load() }
  }

  if (loading) return <Spinner />
  if (!profile) return <div className="text-sm text-slate-500">{t('common.noData', lang)}</div>

  return (
    <div>
      <PageHeader title={t('nav.profile', lang)} subtitle={lang === 'id' ? 'Data awal dapat diubah sepenuhnya oleh administrator' : 'Initial data is fully editable by the administrator'} actions={<Badge tone={canEdit ? 'success' : 'neutral'}>{canEdit ? (lang === 'id' ? 'Dapat diedit' : 'Editable') : (lang === 'id' ? 'Hanya lihat' : 'Read only')}</Badge>} />
      <Tabs defaultValue="identity">
        <TabsList>
          <TabsTrigger value="identity">{t('profile.identity', lang)}</TabsTrigger>
          <TabsTrigger value="vision">{t('profile.vision', lang)}</TabsTrigger>
          <TabsTrigger value="org">{t('profile.org', lang)}</TabsTrigger>
        </TabsList>

        <TabsContent value="identity">
          <Card>
            <CardHeader><h2 className="text-sm font-semibold text-slate-800">{t('profile.identity', lang)}</h2></CardHeader>
            <CardBody>
              <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
                <Field label={lang === 'id' ? 'Nama sekolah' : 'School name'}><Input disabled={!canEdit} value={profile.name ?? ''} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></Field>
                <Field label="English name"><Input disabled={!canEdit} value={profile.name_en ?? ''} onChange={(e) => setProfile({ ...profile, name_en: e.target.value })} /></Field>
                <Field label={t('profile.yayasan', lang)} className="sm:col-span-2"><Textarea disabled={!canEdit} value={profile.yayasan ?? ''} onChange={(e) => setProfile({ ...profile, yayasan: e.target.value })} /></Field>
                <Field label={lang === 'id' ? 'Alamat' : 'Address'} className="sm:col-span-2"><Input disabled={!canEdit} value={profile.address ?? ''} onChange={(e) => setProfile({ ...profile, address: e.target.value })} /></Field>
                <Field label={lang === 'id' ? 'Kota' : 'City'}><Input disabled={!canEdit} value={profile.city ?? ''} onChange={(e) => setProfile({ ...profile, city: e.target.value })} /></Field>
                <Field label={lang === 'id' ? 'Provinsi' : 'Province'}><Input disabled={!canEdit} value={profile.province ?? ''} onChange={(e) => setProfile({ ...profile, province: e.target.value })} /></Field>
                <Field label={t('profile.headmaster', lang)}><Input disabled={!canEdit} value={profile.headmaster ?? ''} onChange={(e) => setProfile({ ...profile, headmaster: e.target.value })} /></Field>
                <Field label={t('profile.curriculum', lang)}><Input disabled={!canEdit} value={profile.curriculum ?? ''} onChange={(e) => setProfile({ ...profile, curriculum: e.target.value })} /></Field>
                <Field label={t('profile.effectiveDays', lang)}><Input disabled={!canEdit} type="number" min={1} max={7} value={profile.effective_days ?? 6} onChange={(e) => setProfile({ ...profile, effective_days: Number(e.target.value) })} /></Field>
                <Field label={lang === 'id' ? 'Telepon' : 'Phone'}><Input disabled={!canEdit} value={profile.phone ?? ''} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Field>
                <Field label="Email"><Input disabled={!canEdit} value={profile.email ?? ''} onChange={(e) => setProfile({ ...profile, email: e.target.value })} /></Field>
                {canEdit && <div className="sm:col-span-2"><Button type="submit"><Save size={15} />{t('common.save', lang)}</Button></div>}
              </form>
            </CardBody>
          </Card>
        </TabsContent>

        <TabsContent value="vision" className="space-y-4">
          <Card>
            <CardHeader><h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'Visi' : 'Vision'}</h2></CardHeader>
            <CardBody className="text-sm leading-relaxed text-slate-700">{lang === 'id' ? 'Visi sekolah disimpan sebagai versi aktif dengan tahun berlaku.' : 'The school vision is stored as an active version with an effective year.'}</CardBody>
          </Card>
          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'Misi' : 'Mission'}</h2>
              {canEdit && <Button size="sm" variant="secondary" onClick={() => void addText('school_missions')}><Plus size={14} />{t('common.add', lang)}</Button>}
            </CardHeader>
            <CardBody className="space-y-3">
              {missions.map((m, i) => <div key={m.id} className="flex gap-3">
                <span className="mt-2 text-sm font-bold text-primary">{i + 1}.</span>
                <Textarea disabled={!canEdit} defaultValue={m.statement} onBlur={(e) => { if (e.target.value !== m.statement) void saveText('school_missions', m.id, e.target.value) }} />
              </div>)}
            </CardBody>
          </Card>
          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'Tujuan' : 'Goals'}</h2>
              {canEdit && <Button size="sm" variant="secondary" onClick={() => void addText('school_goals')}><Plus size={14} />{t('common.add', lang)}</Button>}
            </CardHeader>
            <CardBody className="space-y-3">
              {goals.map((g, i) => <div key={g.id} className="flex gap-3">
                <span className="mt-2 text-sm font-bold text-primary">{i + 1}.</span>
                <Textarea disabled={!canEdit} defaultValue={g.statement} onBlur={(e) => { if (e.target.value !== g.statement) void saveText('school_goals', g.id, e.target.value) }} />
              </div>)}
            </CardBody>
          </Card>
        </TabsContent>

        <TabsContent value="org" className="space-y-4">
          {canEdit && (
            <Card>
              <CardHeader><h2 className="text-sm font-semibold text-slate-800">{t('profile.addPosition', lang)}</h2></CardHeader>
              <CardBody>
                <form onSubmit={addOrg} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <Field label={lang === 'id' ? 'Kode jabatan' : 'Position code'}><Input value={newOrg.position_code} onChange={(e) => setNewOrg({ ...newOrg, position_code: e.target.value })} /></Field>
                  <Field label={lang === 'id' ? 'Nama jabatan' : 'Position name'}><Input required value={newOrg.position_name} onChange={(e) => setNewOrg({ ...newOrg, position_name: e.target.value })} /></Field>
                  <Field label={lang === 'id' ? 'Personel' : 'Staff'}>
                    <select className="h-10 w-full rounded-lg border border-slate-300 px-2 text-sm" value={newOrg.staff_id} onChange={(e) => setNewOrg({ ...newOrg, staff_id: e.target.value })}>
                      <option value="">— manual —</option>
                      {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </Field>
                  <Field label={lang === 'id' ? 'Nama orang' : 'Person name'}><Input value={newOrg.person_name} onChange={(e) => setNewOrg({ ...newOrg, person_name: e.target.value })} /></Field>
                  <Field label={lang === 'id' ? 'Mulai berlaku' : 'Valid from'}><Input type="date" value={newOrg.valid_from} onChange={(e) => setNewOrg({ ...newOrg, valid_from: e.target.value })} /></Field>
                  <div className="sm:col-span-2 lg:col-span-5"><Button type="submit"><Plus size={15} />{t('common.add', lang)}</Button></div>
                </form>
              </CardBody>
            </Card>
          )}
          <Card>
            <CardHeader><h2 className="text-sm font-semibold text-slate-800">{t('profile.history', lang)}</h2></CardHeader>
            <DataTable headers={[lang === 'id' ? 'Jabatan' : 'Position', lang === 'id' ? 'Nama' : 'Name', lang === 'id' ? 'Mulai' : 'From', lang === 'id' ? 'Sampai' : 'To', 'Status', '']}>
              {org.map((o) => <tr key={o.id}>
                <td className="px-4 py-3 font-medium text-slate-800">{o.position_name}</td>
                <td className="px-4 py-3 text-slate-600">{o.person_name ?? '—'}</td>
                <td className="px-4 py-3 text-slate-500">{formatDate(o.valid_from, lang)}</td>
                <td className="px-4 py-3 text-slate-500">{formatDate(o.valid_to, lang)}</td>
                <td className="px-4 py-3"><Badge tone={o.is_active ? 'success' : 'neutral'}>{o.is_active ? (lang === 'id' ? 'Aktif' : 'Active') : (lang === 'id' ? 'Selesai' : 'Closed')}</Badge></td>
                <td className="px-4 py-3">{canEdit && o.is_active && <Button size="sm" variant="ghost" onClick={() => void closePeriod(o.id)}>{t('profile.closePeriod', lang)}</Button>}</td>
              </tr>)}
            </DataTable>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
