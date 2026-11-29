import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, Card, Field, Input } from '@/components/ui'
import { useAuth } from '@/contexts/AuthContext'
import { useSettings } from '@/contexts/SettingsContext'
import { t } from '@/lib/i18n'

export default function Login() {
  const { lang } = useSettings()
  const { signIn, signUp, enterPreview, connectionError } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    if (mode === 'signup') {
      const { error, needsConfirmation } = await signUp(email, password, fullName.trim())
      setBusy(false)
      if (error) {
        toast.error(error)
        return
      }
      if (needsConfirmation) {
        toast.success(t('login.confirm', lang))
        setMode('signin')
        return
      }
      toast.success(lang === 'id' ? 'Akun berhasil dibuat' : 'Account created')
      navigate('/')
      return
    }
    const error = await signIn(email, password)
    setBusy(false)
    if (error) toast.error(error)
    else navigate('/')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-lg font-black text-white">S45</div>
          <h1 className="text-2xl font-bold text-slate-900">SIPROKS</h1>
          <p className="mt-1 text-sm text-slate-500">SMP Empat Lima 3 Kedungpring</p>
        </div>
        <Card className="p-6">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('signin')}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${mode === 'signin' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {t('login.button', lang)}
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${mode === 'signup' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {t('login.signup', lang)}
            </button>
          </div>
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            {mode === 'signin' ? t('login.title', lang) : t('login.signup', lang)}
          </h2>
          {connectionError && <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">{connectionError}</div>}
          <form onSubmit={onSubmit} className="space-y-4">
            {mode === 'signup' && (
              <Field label={t('login.name', lang)}>
                <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
              </Field>
            )}
            <Field label={t('login.email', lang)}>
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </Field>
            <Field label={t('login.password', lang)}>
              <Input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
            </Field>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? '…' : mode === 'signin' ? t('login.button', lang) : t('login.signup.button', lang)}
            </Button>
          </form>
          <p className="mt-4 text-xs leading-relaxed text-slate-400">
            {mode === 'signin' ? t('login.hint', lang) : t('login.signup.hint', lang)}
          </p>
          <button
            type="button"
            onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
            className="mt-3 text-xs font-medium text-primary hover:underline"
          >
            {mode === 'signin' ? t('login.switch.signup', lang) : t('login.switch.signin', lang)}
          </button>
          <div className="mt-4 border-t border-slate-100 pt-4">
            <Button variant="secondary" className="w-full" onClick={() => { enterPreview(); navigate('/') }}>
              {lang === 'id' ? 'Lihat antarmuka (mode pratinjau)' : 'Preview interface (read-only demo)'}
            </Button>
          </div>
        </Card>
        <p className="mt-5 text-center text-[11px] text-slate-400">Sistem Informasi Program Kerja, Kegiatan, dan Administrasi Sekolah</p>
      </div>
    </div>
  )
}
