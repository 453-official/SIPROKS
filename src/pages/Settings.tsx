import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useSettings } from '@/contexts/SettingsContext'
import { Badge, Button, Card, CardBody, CardHeader, DataTable, Field, Input, PageHeader, Select, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui'
import { t } from '@/lib/i18n'
import { formatDateTime } from '@/lib/utils'
import type { AuditEntry, Role } from '@/lib/types'

interface UserRow {
  id: string
  full_name: string | null
  email: string | null
  is_active: boolean
  role_names: string[] | null
}

interface NumberingSetting {
  id: string
  doc_type: string
  format: string
  code: string
  reset_yearly: boolean
  sequence_start: number
}

export default function Settings() {
  const { lang, setLang } = useSettings()
  const { hasRole } = useAuth()
  const canEdit = hasRole('administrator')
  const [users, setUsers] = useState<UserRow[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [numbering, setNumbering] = useState<NumberingSetting[]>([])
  const [audit, setAudit] = useState<AuditEntry[]>([])
  const [email, setEmail] = useState('')
  const [roleId, setRoleId] = useState('')

  const load = async () => {
    const [u, r, n, a] = await Promise.all([
      supabase.from('users').select('*').order('created_at', { ascending: false }),
      supabase.from('roles').select('*').order('name'),
      supabase.from('document_numbering_settings').select('*').order('doc_type'),
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(30),
    ])
    const userRows = (u.data ?? []) as Omit<UserRow, 'role_names'>[]
    const { data: assignments } = await supabase.from('user_roles').select('user_id, roles(name)')
    const names = new Map<string, string[]>()
    for (const row of (assignments ?? []) as unknown as { user_id: string; roles: { name: string } | null }[]) {
      const list = names.get(row.user_id) ?? []
      if (row.roles?.name) list.push(row.roles.name)
      names.set(row.user_id, list)
    }
    setUsers(userRows.map((row) => ({ ...row, role_names: names.get(row.id) ?? [] })))
    setRoles((r.data ?? []) as Role[])
    setNumbering((n.data ?? []) as NumberingSetting[])
    setAudit((a.data ?? []) as AuditEntry[])
  }
  useEffect(() => { void load() }, [])

  async function assignRole(event: FormEvent) {
    event.preventDefault()
    const { data: authUser } = await supabase.from('users').select('id').eq('email', email).maybeSingle()
    if (!authUser) { toast.error(lang === 'id' ? 'Pengguna belum terdaftar. Minta pengguna masuk sekali melalui Supabase Auth.' : 'User not found. Ask them to sign in once via Supabase Auth.'); return }
    const { error } = await supabase.from('user_roles').insert({ user_id: authUser.id, role_id: roleId })
    if (error) toast.error(error.message)
    else { toast.success(t('common.success', lang)); void load() }
  }

  async function saveNumbering(setting: NumberingSetting) {
    const { error } = await supabase.from('document_numbering_settings').update({
      format: setting.format, code: setting.code, reset_yearly: setting.reset_yearly,
      sequence_start: setting.sequence_start,
    }).eq('id', setting.id)
    if (error) toast.error(error.message)
    else { toast.success(t('common.success', lang)); void load() }
  }

  return (
    <div>
      <PageHeader title={t('set.title', lang)} subtitle={lang === 'id' ? 'Pengguna, peran, format penomoran, bahasa, dan jejak audit' : 'Users, roles, numbering formats, language, and audit trail'} badge={canEdit ? <Badge tone="success">Administrator</Badge> : <Badge tone="neutral">{lang === 'id' ? 'Lihat saja' : 'Read only'}</Badge>} />
      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">{t('set.users', lang)}</TabsTrigger>
          <TabsTrigger value="numbering">{t('set.numbering', lang)}</TabsTrigger>
          <TabsTrigger value="audit">Audit log</TabsTrigger>
          <TabsTrigger value="language">{t('common.language', lang)}</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-4">
          {canEdit && <Card><CardHeader><h2 className="text-sm font-semibold text-slate-800">{lang === 'id' ? 'Berikan peran' : 'Assign role'}</h2></CardHeader><CardBody>
            <form onSubmit={assignRole} className="flex flex-wrap items-end gap-3">
              <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
              <Field label={lang === 'id' ? 'Peran' : 'Role'}><Select className="w-56" value={roleId} onChange={(e) => setRoleId(e.target.value)}><option value="">—</option>{roles.map((r) => <option key={r.id} value={r.id}>{lang === 'en' ? r.name_en : r.name_id}</option>)}</Select></Field>
              <Button type="submit">{lang === 'id' ? 'Tambahkan' : 'Assign'}</Button>
            </form>
          </CardBody></Card>}
          <Card><DataTable headers={[t('common.name', lang), 'Email', lang === 'id' ? 'Peran' : 'Roles', t('common.status', lang)]}>
            {users.map((u) => <tr key={u.id}><td className="px-4 py-3 text-sm font-medium">{u.full_name ?? '—'}</td><td className="px-4 py-3 text-xs text-slate-500">{u.email ?? '—'}</td><td className="px-4 py-3">{u.role_names?.map((n) => <Badge key={n} tone="info" className="mr-1">{n}</Badge>)}</td><td className="px-4 py-3"><Badge tone={u.is_active ? 'success' : 'neutral'}>{u.is_active ? (lang === 'id' ? 'Aktif' : 'Active') : (lang === 'id' ? 'Nonaktif' : 'Inactive')}</Badge></td></tr>)}
            {users.length === 0 && <tr><td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-400">{t('common.noData', lang)}</td></tr>}
          </DataTable></Card>
        </TabsContent>

        <TabsContent value="numbering">
          <Card><CardBody className="space-y-4">
            {numbering.map((n) => <div key={n.id} className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-[120px_1fr_100px_100px_auto]">
              <div className="text-sm font-semibold text-slate-700">{n.doc_type}</div>
              <Input value={n.format} onChange={(e) => setNumbering((prev) => prev.map((x) => x.id === n.id ? { ...x, format: e.target.value } : x))} />
              <Input value={n.code} onChange={(e) => setNumbering((prev) => prev.map((x) => x.id === n.id ? { ...x, code: e.target.value } : x))} />
              <Input type="number" min={1} value={n.sequence_start} onChange={(e) => setNumbering((prev) => prev.map((x) => x.id === n.id ? { ...x, sequence_start: Number(e.target.value) } : x))} />
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 text-xs text-slate-500"><input type="checkbox" checked={n.reset_yearly} onChange={(e) => setNumbering((prev) => prev.map((x) => x.id === n.id ? { ...x, reset_yearly: e.target.checked } : x))} />{t('set.reset', lang)}</label>
                {canEdit && <Button size="sm" onClick={() => void saveNumbering(n)}>{t('common.save', lang)}</Button>}
              </div>
            </div>)}
            <p className="text-xs text-slate-400">{lang === 'id' ? 'Pattern: {seq}/SMP.45.3/{code}/{month_roman}/{year}. Nomor yang sudah terbit tidak dihapus.' : 'Pattern: {seq}/SMP.45.3/{code}/{month_roman}/{year}. Issued numbers are never deleted.'}</p>
          </CardBody></Card>
        </TabsContent>

        <TabsContent value="audit">
          <Card><DataTable headers={['Waktu', 'Aktor', 'Aksi', 'Entitas', 'ID']}>
            {audit.map((a) => <tr key={a.id}><td className="px-4 py-2 text-xs text-slate-500">{formatDateTime(a.created_at, lang)}</td><td className="px-4 py-2 text-xs">{a.actor_id?.slice(0, 8) ?? 'system'}</td><td className="px-4 py-2 text-xs font-semibold">{a.action}</td><td className="px-4 py-2 text-xs">{a.entity_type}</td><td className="px-4 py-2 font-mono text-[10px] text-slate-400">{a.entity_id ?? '—'}</td></tr>)}
            {audit.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-400">{t('common.noData', lang)}</td></tr>}
          </DataTable></Card>
        </TabsContent>

        <TabsContent value="language">
          <Card><CardBody><div className="flex gap-2"><Button variant={lang === 'id' ? 'primary' : 'secondary'} onClick={() => setLang('id')}>Bahasa Indonesia</Button><Button variant={lang === 'en' ? 'primary' : 'secondary'} onClick={() => setLang('en')}>English</Button></div></CardBody></Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
