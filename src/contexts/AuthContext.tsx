import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, supabaseConfig } from '@/lib/supabase'
import type { Role, UserProfile } from '@/lib/types'

interface AuthContextValue {
  session: Session | null
  profile: UserProfile | null
  roles: string[]
  loading: boolean
  connectionError: string | null
  preview: boolean
  enterPreview: () => void
  signIn: (email: string, password: string) => Promise<string | null>
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null; needsConfirmation: boolean }>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  hasRole: (role: string) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [roles, setRoles] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [connectionError, setConnectionError] = useState<string | null>(null)
  const [preview, setPreview] = useState(false)

  const loadUserData = useCallback(async (currentSession: Session | null) => {
    if (!currentSession?.user) {
      setProfile(null)
      setRoles([])
      return
    }
    const [{ data: userData, error: userError }, { data: roleData, error: roleError }] = await Promise.all([
      supabase.from('users').select('id, full_name, email, staff_id').eq('id', currentSession.user.id).maybeSingle(),
      supabase
        .from('user_roles')
        .select('roles(name)')
        .eq('user_id', currentSession.user.id),
    ])
    if (userError) setConnectionError(userError.message)
    if (roleError) setConnectionError(roleError.message)
    setProfile((userData as UserProfile | null) ?? {
      id: currentSession.user.id,
      full_name: currentSession.user.user_metadata?.full_name ?? null,
      email: currentSession.user.email ?? null,
      staff_id: null,
    })
    const names = ((roleData ?? []) as unknown as { roles: Role | null }[])
      .map((row) => row.roles?.name)
      .filter((name): name is string => Boolean(name))
    setRoles(names)
  }, [])

  useEffect(() => {
    let mounted = true
    async function checkConnection() {
      if (!supabaseConfig.configured) {
        setConnectionError('Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY dengan API key versi baru (sb_publishable_...).')
        return
      }
      try {
        const response = await fetch(`${supabaseConfig.url}/auth/v1/settings`, {
          headers: { apikey: supabaseConfig.key },
        })
        if (!response.ok) {
          const body = await response.json().catch(() => ({}))
          setConnectionError(`Koneksi Supabase ditolak (${response.status}): ${body.message ?? 'periksa URL dan publishable key Anda'}`)
        }
      } catch {
        setConnectionError('Supabase tidak dapat dijangkau dari browser ini.')
      }
    }
    void checkConnection()

    void supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      setSession(data.session)
      await loadUserData(data.session)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession)
      void loadUserData(nextSession)
      setLoading(false)
    })
    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [loadUserData])

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error?.message ?? null
  }, [])

  const signUp = useCallback(async (email: string, password: string, fullName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
    if (error) return { error: error.message, needsConfirmation: false }
    if (data.session) {
      setSession(data.session)
      await loadUserData(data.session)
    }
    return { error: null, needsConfirmation: !data.session }
  }, [loadUserData])

  const enterPreview = useCallback(() => {
    setPreview(true)
    setProfile({ id: 'preview', full_name: 'Mode Pratinjau', email: null, staff_id: null })
    setRoles(['administrator'])
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setSession(null)
    setProfile(null)
    setRoles([])
    setPreview(false)
  }, [])

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    setSession(data.session)
    await loadUserData(data.session)
  }, [loadUserData])

  const value = useMemo<AuthContextValue>(() => ({
    session, profile, roles, loading, connectionError, preview, enterPreview, signIn, signUp, signOut, refresh,
    hasRole: (role: string) => roles.includes('administrator') || roles.includes(role),
  }), [session, profile, roles, loading, connectionError, preview, enterPreview, signIn, signUp, signOut, refresh])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider')
  return ctx
}
