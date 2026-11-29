import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import type { AcademicYear, Lang, Semester } from '@/lib/types'

interface SettingsContextValue {
  lang: Lang
  setLang: (lang: Lang) => void
  academicYears: AcademicYear[]
  activeYearId: string | null
  setActiveYearId: (id: string | null) => void
  semesters: Semester[]
  semesterId: string | null
  setSemesterId: (id: string | null) => void
  activeYear: AcademicYear | null
  reloadYears: () => Promise<void>
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('siproks.lang') as Lang) || 'id')
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [activeYearId, setActiveYearIdState] = useState<string | null>(() => localStorage.getItem('siproks.year'))
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [semesterId, setSemesterIdState] = useState<string | null>(null)

  const reloadYears = async () => {
    const { data } = await supabase.from('academic_years').select('*').order('start_year', { ascending: false })
    const years = (data ?? []) as AcademicYear[]
    setAcademicYears(years)
    const current = years.find((y) => y.is_current) ?? years.find((y) => y.status === 'active')
    if (!activeYearId || !years.some((y) => y.id === activeYearId)) {
      const next = current?.id ?? years[0]?.id ?? null
      setActiveYearIdState(next)
      if (next) localStorage.setItem('siproks.year', next)
    }
  }

  useEffect(() => { void reloadYears() }, [])

  useEffect(() => {
    if (!activeYearId) { setSemesters([]); return }
    void supabase.from('semesters').select('*').eq('academic_year_id', activeYearId).order('name').then(({ data }) => {
      const list = (data ?? []) as Semester[]
      setSemesters(list)
      setSemesterIdState((prev) => list.some((s) => s.id === prev) ? prev : (list.find((s) => s.is_active)?.id ?? null))
    })
  }, [activeYearId])

  const setLang = (next: Lang) => {
    setLangState(next)
    localStorage.setItem('siproks.lang', next)
    document.documentElement.lang = next
  }
  const setActiveYearId = (id: string | null) => {
    setActiveYearIdState(id)
    if (id) localStorage.setItem('siproks.year', id)
  }

  const value = useMemo<SettingsContextValue>(() => ({
    lang, setLang, academicYears, activeYearId, setActiveYearId, semesters,
    semesterId, setSemesterId: setSemesterIdState,
    activeYear: academicYears.find((y) => y.id === activeYearId) ?? null,
    reloadYears,
  }), [lang, academicYears, activeYearId, semesters, semesterId])

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings harus dipakai di dalam SettingsProvider')
  return ctx
}
