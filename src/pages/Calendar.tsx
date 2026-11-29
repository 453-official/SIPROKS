import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useSettings } from '@/contexts/SettingsContext'
import { Badge, Button, Card, CardBody, PageHeader, Select } from '@/components/ui'
import { t } from '@/lib/i18n'
import { formatDate, statusTone, translateStatus } from '@/lib/utils'
import type { Activity, ActivitySchedule } from '@/lib/types'

type View = 'month' | 'week' | 'day' | 'agenda' | 'year'

interface CalEvent {
  id: string
  activity_id: string
  activity_name: string
  title: string
  start: Date
  end: Date
  location: string | null
  kind: 'activity' | 'session'
  status: string | null
}

interface Conflict {
  a: CalEvent
  b: CalEvent
  reason: 'venue' | 'same-activity'
}

const VIEWS: View[] = ['month', 'week', 'day', 'agenda', 'year']
const WEEKDAYS_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
const WEEKDAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTHS_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function ymd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function parseYmd(value: string | null): Date | null {
  if (!value) return null
  const parts = value.slice(0, 10).split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null
  const d = new Date(parts[0], parts[1] - 1, parts[2])
  return Number.isNaN(d.getTime()) ? null : d
}

function atMinutes(base: Date, minutes: number): Date {
  const d = new Date(base)
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0)
  return d
}

/** Parses "08.00 - 12.00", "08:00–12:00", "08.00" into a minute range. */
function parseTimeRange(text: string | null): { start: number; end: number } | null {
  if (!text) return null
  const range = text.match(/(\d{1,2})[.:](\d{2})\s*(?:-|–|—|sd|s\.d\.|to)\s*(\d{1,2})[.:](\d{2})/i)
  if (range) {
    const start = Number(range[1]) * 60 + Number(range[2])
    const end = Number(range[3]) * 60 + Number(range[4])
    if (end > start && start < 24 * 60) return { start, end }
  }
  const single = text.match(/(\d{1,2})[.:](\d{2})/)
  if (single) {
    const start = Number(single[1]) * 60 + Number(single[2])
    if (start < 24 * 60) return { start, end: start + 60 }
  }
  return null
}

function overlap(a: CalEvent, b: CalEvent): boolean {
  return a.start < b.end && b.start < a.end
}

function venue(e: CalEvent): string {
  return (e.location ?? '').trim().toLocaleLowerCase()
}

function detectConflicts(events: CalEvent[]): Conflict[] {
  const conflicts: Conflict[] = []
  const dated = events.filter((e) => !Number.isNaN(e.start.getTime()) && !Number.isNaN(e.end.getTime()))
  for (let i = 0; i < dated.length; i++) {
    for (let j = i + 1; j < dated.length; j++) {
      const a = dated[i]
      const b = dated[j]
      if (!overlap(a, b)) continue
      if (a.activity_id === b.activity_id) {
        // Ringkasan kegiatan vs sesinya sendiri bukan bentrok; hanya dua sesi
        // dalam kegiatan yang sama yang bertabrakan yang dilaporkan.
        if (a.kind === 'session' && b.kind === 'session') {
          conflicts.push({ a, b, reason: 'same-activity' })
        }
      } else if (venue(a) && venue(a) === venue(b)) {
        conflicts.push({ a, b, reason: 'venue' })
      }
    }
  }
  return conflicts
}

function startOfWeek(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const day = (x.getDay() + 6) % 7 // Monday = 0
  x.setDate(x.getDate() - day)
  return x
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() + n)
  return x
}

function eventTime(e: CalEvent, lang: 'id' | 'en'): string {
  const formatter = new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', { hour: '2-digit', minute: '2-digit' })
  return `${formatter.format(e.start)}–${formatter.format(e.end)}`
}

function EventChip({ e, lang, compact = false, conflicted = false }: { e: CalEvent; lang: 'id' | 'en'; compact?: boolean; conflicted?: boolean }) {
  return (
    <Link
      to={`/kegiatan/${e.activity_id}?tab=schedule`}
      title={`${e.title} · ${eventTime(e, lang)}${e.location ? ` · ${e.location}` : ''}`}
      className={`block truncate rounded px-1.5 py-1 text-left text-[11px] leading-tight transition-colors ${
        conflicted
          ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
          : e.kind === 'session'
            ? 'bg-blue-50 text-blue-800 hover:bg-blue-100'
            : 'bg-primary/10 text-primary hover:bg-primary/20'
      }`}
    >
      <span className="font-semibold">{compact ? '' : eventTime(e, lang) + ' '}{e.title}</span>
    </Link>
  )
}

export default function Calendar() {
  const { lang, academicYears, activeYearId, semesters, semesterId, setSemesterId } = useSettings()
  const [yearId, setYearId] = useState(activeYearId ?? '')
  const [view, setView] = useState<View>('month')
  const [cursor, setCursor] = useState(() => new Date())
  const [events, setEvents] = useState<CalEvent[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { setYearId(activeYearId ?? '') }, [activeYearId])

  useEffect(() => {
    let active = true
    async function load() {
      if (!yearId) { setEvents([]); setLoading(false); return }
      setLoading(true)
      let activityQuery = supabase.from('activities').select('*').eq('academic_year_id', yearId)
      let scheduleQuery = supabase.from('activity_schedules').select('*, activities!inner(academic_year_id,semester_id,name,status,scheduled_at,day_date,time,place)').eq('activities.academic_year_id', yearId)
      if (semesterId) {
        activityQuery = activityQuery.eq('semester_id', semesterId)
        scheduleQuery = scheduleQuery.eq('activities.semester_id', semesterId)
      }
      const [actsRes, schedRes] = await Promise.all([activityQuery, scheduleQuery])
      if (actsRes.error) console.error('activities:', actsRes.error.message)
      if (schedRes.error) console.error('schedules:', schedRes.error.message)

      const built: CalEvent[] = []
      for (const a of (actsRes.data ?? []) as Activity[]) {
        const base = parseYmd(a.day_date) ?? parseYmd(a.scheduled_at?.slice(0, 10) ?? null)
        if (!base) continue
        const range = parseTimeRange(a.time)
        const start = range ? atMinutes(base, range.start) : atMinutes(base, 8 * 60)
        const end = range ? atMinutes(base, range.end) : new Date(start.getTime() + 60 * 60 * 1000)
        built.push({
          id: `act-${a.id}`, activity_id: a.id, activity_name: a.name, title: a.name,
          start, end, location: a.place, kind: 'activity', status: a.status,
        })
      }
      type ScheduleRow = ActivitySchedule & {
        activities: {
          academic_year_id: string
          semester_id: string | null
          name: string
          status: string
          scheduled_at: string | null
          day_date: string | null
          time: string | null
          place: string | null
        }
      }
      for (const s of (schedRes.data ?? []) as unknown as ScheduleRow[]) {
        const parent = s.activities
        const start = new Date(s.starts_at)
        if (Number.isNaN(start.getTime())) continue
        let end = s.ends_at ? new Date(s.ends_at) : null
        if (!end || Number.isNaN(end.getTime()) || end <= start) end = new Date(start.getTime() + 60 * 60 * 1000)
        built.push({
          id: `ses-${s.id}`, activity_id: s.activity_id, activity_name: parent?.name ?? '—',
          title: s.title || parent?.name || '—', start, end,
          location: s.location ?? parent?.place ?? null, kind: 'session', status: parent?.status ?? null,
        })
      }
      built.sort((a, b) => a.start.getTime() - b.start.getTime())
      if (active) { setEvents(built); setLoading(false) }
    }
    void load()
    return () => { active = false }
  }, [yearId, semesterId])

  const conflicts = useMemo(() => detectConflicts(events), [events])
  const conflictedIds = useMemo(() => new Set(conflicts.flatMap((c) => [c.a.id, c.b.id])), [conflicts])

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalEvent[]>()
    for (const e of events) {
      const key = ymd(e.start)
      const list = map.get(key) ?? []
      list.push(e)
      map.set(key, list)
    }
    return map
  }, [events])

  const months = lang === 'id' ? MONTHS_ID : MONTHS_EN
  const weekdays = lang === 'id' ? WEEKDAYS_ID : WEEKDAYS_EN
  const viewLabel = (() => {
    if (view === 'month' || view === 'year') return `${months[cursor.getMonth()]} ${cursor.getFullYear()}`
    if (view === 'week') {
      const s = startOfWeek(cursor)
      const e = addDays(s, 6)
      return `${formatDate(ymd(s), lang)} – ${formatDate(ymd(e), lang)}`
    }
    if (view === 'agenda') return `${formatDate(ymd(new Date(cursor.getFullYear(), cursor.getMonth(), 1)), lang)} – ${formatDate(ymd(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0)), lang)}`
    return formatDate(ymd(cursor), lang)
  })()

  function shift(direction: number) {
    setCursor((prev) => {
      if (view === 'month' || view === 'year') return new Date(prev.getFullYear(), prev.getMonth() + direction, 1)
      if (view === 'week') return addDays(prev, direction * 7)
      if (view === 'day') return addDays(prev, direction)
      return new Date(prev.getFullYear(), prev.getMonth() + direction, 1)
    })
  }

  function goToday() { setCursor(new Date()) }

  const agendaEvents = useMemo(() => {
    if (view !== 'agenda') return []
    const from = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const to = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
    return events.filter((e) => e.start >= from && e.start < to)
  }, [events, cursor, view])

  return (
    <div>
      <PageHeader
        title={t('cal.title', lang)}
        subtitle={t('cal.subtitle', lang)}
        actions={
          <>
            <Select className="h-9 w-48" value={yearId} onChange={(e) => setYearId(e.target.value)} aria-label={t('common.year', lang)}>
              {academicYears.map((y) => <option key={y.id} value={y.id}>{y.label}</option>)}
            </Select>
            <Select className="h-9 w-44" value={semesterId ?? ''} onChange={(e) => setSemesterId(e.target.value || null)} aria-label={t('common.semester', lang)}>
              <option value="">{t('cal.allSemesters', lang)}</option>
              {semesters.map((s) => <option key={s.id} value={s.id}>{s.label ?? s.name}</option>)}
            </Select>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="flex overflow-x-auto rounded-lg border border-slate-200 bg-white p-1">
          {VIEWS.map((v) => (
            <Button key={v} size="sm" variant={view === v ? 'primary' : 'ghost'} onClick={() => setView(v)}>
              {t(`cal.${v}`, lang)}
            </Button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <Button size="sm" variant="secondary" onClick={() => shift(-1)} aria-label={t('cal.prev', lang)}><ChevronLeft size={15} /></Button>
          <Button size="sm" variant="secondary" onClick={goToday}>{t('cal.today', lang)}</Button>
          <Button size="sm" variant="secondary" onClick={() => shift(1)} aria-label={t('cal.next', lang)}><ChevronRight size={15} /></Button>
          <span className="ml-2 min-w-[150px] text-sm font-semibold text-slate-700">{viewLabel}</span>
        </div>
      </div>

      {conflicts.length > 0 && (
        <Card className="mb-5 border-amber-200 bg-amber-50">
          <CardBody>
            <div className="flex items-center gap-2 text-amber-900">
              <AlertTriangle size={17} />
              <h3 className="text-sm font-semibold">{t('cal.conflicts', lang)} ({conflicts.length})</h3>
            </div>
            <p className="mt-1 text-xs text-amber-800">{t('cal.conflictHint', lang)}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {conflicts.map((c, i) => (
                <Link key={`${c.a.id}-${c.b.id}-${i}`} to={`/kegiatan/${c.a.activity_id}?tab=schedule`} className="rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs text-amber-900 hover:bg-amber-100">
                  <Badge tone="warning">{c.reason === 'venue' ? (lang === 'id' ? 'Tempat sama' : 'Same venue') : (lang === 'id' ? 'Sesi bertabrakan' : 'Sessions collide')}</Badge>
                  <p className="mt-1 font-medium">{c.a.title} ↔ {c.b.title}</p>
                  <p className="text-amber-700">{eventTime(c.a, lang)} · {(c.a.location || c.b.location) || '—'}</p>
                </Link>
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardBody>
          {loading ? (
            <p className="text-sm text-slate-400">{t('common.loading', lang)}</p>
          ) : events.length === 0 ? (
            <p className="text-sm text-slate-400">{t('common.noData', lang)} — {t('cal.unscheduled', lang)}</p>
          ) : view === 'month' ? (
            <MonthView cursor={cursor} eventsByDay={eventsByDay} conflictedIds={conflictedIds} lang={lang} weekdays={weekdays} onPickDay={(d) => { setCursor(d); setView('day') }} />
          ) : view === 'week' ? (
            <WeekView cursor={cursor} eventsByDay={eventsByDay} conflictedIds={conflictedIds} lang={lang} weekdays={weekdays} />
          ) : view === 'day' ? (
            <DayView cursor={cursor} events={eventsByDay.get(ymd(cursor)) ?? []} conflictedIds={conflictedIds} lang={lang} shift={shift} />
          ) : view === 'agenda' ? (
            <div className="space-y-2">
              <p className="mb-2 text-xs text-slate-500">{agendaEvents.length} {t('cal.eventCount', lang)}</p>
              {agendaEvents.map((e) => (
                <div key={e.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-100 px-3 py-2">
                  <span className="w-28 shrink-0 text-xs font-semibold tabular-nums text-slate-600">{formatDate(ymd(e.start), lang)} · {eventTime(e, lang)}</span>
                  <div className="min-w-0 flex-1">
                    <EventChip e={e} lang={lang} conflicted={conflictedIds.has(e.id)} />
                    <p className="mt-0.5 text-xs text-slate-400">{e.activity_name} · {e.kind === 'session' ? t('cal.session', lang) : t('cal.activity', lang)}{e.location ? ` · ${e.location}` : ''}</p>
                  </div>
                  <Badge tone={e.status ? statusTone(e.status) : 'neutral'}>{e.status ? translateStatus(e.status, lang) : '—'}</Badge>
                </div>
              ))}
              {agendaEvents.length === 0 && <p className="text-sm text-slate-400">{t('common.noData', lang)}</p>}
            </div>
          ) : (
            <YearView cursor={cursor} events={events} lang={lang} months={months} onPickMonth={(d) => { setCursor(d); setView('month') }} />
          )}
        </CardBody>
      </Card>

      {view !== 'year' && (
        <Card className="mt-5">
          <CardBody>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-primary/30" /> {t('cal.activity', lang)}</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-blue-200" /> {t('cal.session', lang)}</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-amber-300" /> {t('cal.conflicts', lang)}</span>
              <span className="ml-auto">{events.length} {t('cal.eventCount', lang)}</span>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  )
}

function MonthView({ cursor, eventsByDay, conflictedIds, lang, weekdays, onPickDay }: {
  cursor: Date
  eventsByDay: Map<string, CalEvent[]>
  conflictedIds: Set<string>
  lang: 'id' | 'en'
  weekdays: string[]
  onPickDay: (d: Date) => void
}) {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
  const gridStart = startOfWeek(first)
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
  const today = ymd(new Date())
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[760px] grid-cols-7 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
        {weekdays.map((w) => <div key={w} className="bg-slate-50 px-2 py-2 text-center text-xs font-semibold text-slate-500">{w}</div>)}
        {cells.map((d) => {
          const key = ymd(d)
          const dayEvents = eventsByDay.get(key) ?? []
          const outside = d.getMonth() !== cursor.getMonth()
          return (
            <button key={key} onClick={() => onPickDay(d)} className={`min-h-[92px] bg-white p-1.5 text-left align-top hover:bg-slate-50 ${outside ? 'opacity-40' : ''}`}>
              <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs ${key === today ? 'bg-primary font-bold text-white' : 'text-slate-500'}`}>{d.getDate()}</span>
              <div className="mt-1 space-y-0.5">
                {dayEvents.slice(0, 3).map((e) => <EventChip key={e.id} e={e} lang={lang} compact conflicted={conflictedIds.has(e.id)} />)}
                {dayEvents.length > 3 && <p className="px-1 text-[10px] text-slate-400">+{dayEvents.length - 3}…</p>}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function WeekView({ cursor, eventsByDay, conflictedIds, lang, weekdays }: {
  cursor: Date
  eventsByDay: Map<string, CalEvent[]>
  conflictedIds: Set<string>
  lang: 'id' | 'en'
  weekdays: string[]
}) {
  const start = startOfWeek(cursor)
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const today = ymd(new Date())
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[840px] grid-cols-7 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
        {days.map((d, i) => {
          const key = ymd(d)
          const dayEvents = eventsByDay.get(key) ?? []
          return (
            <div key={key} className="min-h-[260px] bg-white p-2">
              <p className={`mb-2 text-center text-xs font-semibold ${key === today ? 'text-primary' : 'text-slate-600'}`}>
                {weekdays[i]} {d.getDate()}
              </p>
              <div className="space-y-1">
                {dayEvents.map((e) => <EventChip key={e.id} e={e} lang={lang} conflicted={conflictedIds.has(e.id)} />)}
                {dayEvents.length === 0 && <p className="text-center text-[11px] text-slate-300">—</p>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function DayView({ cursor, events, conflictedIds, lang, shift }: {
  cursor: Date
  events: CalEvent[]
  conflictedIds: Set<string>
  lang: 'id' | 'en'
  shift: (n: number) => void
}) {
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-semibold text-slate-800">{formatDate(ymd(cursor), lang)}</h3>
        <div className="flex gap-1">
          <Button size="sm" variant="secondary" onClick={() => shift(-1)}><ChevronLeft size={14} /></Button>
          <Button size="sm" variant="secondary" onClick={() => shift(1)}><ChevronRight size={14} /></Button>
        </div>
      </div>
      {events.length === 0 ? <p className="text-sm text-slate-400">{t('common.noData', lang)}</p> : (
        <div className="space-y-2">
          {events.map((e) => (
            <div key={e.id} className="flex flex-wrap items-start gap-3 rounded-lg border border-slate-100 px-3 py-3">
              <span className="w-32 shrink-0 text-xs font-semibold tabular-nums text-slate-600">{eventTime(e, lang)}</span>
              <div className="min-w-0 flex-1">
                <Link to={`/kegiatan/${e.activity_id}?tab=schedule`} className="text-sm font-medium text-slate-800 hover:text-primary hover:underline">{e.title}</Link>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span><Clock size={12} className="mr-1 inline" />{e.kind === 'session' ? t('cal.session', lang) : t('cal.activity', lang)}</span>
                  {e.location && <span><MapPin size={12} className="mr-1 inline" />{e.location}</span>}
                  <Badge tone={e.status ? statusTone(e.status) : 'neutral'}>{e.status ? translateStatus(e.status, lang) : '—'}</Badge>
                  {conflictedIds.has(e.id) && <Badge tone="warning">{t('cal.conflicts', lang)}</Badge>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function YearView({ cursor, events, lang, months, onPickMonth }: {
  cursor: Date
  events: CalEvent[]
  lang: 'id' | 'en'
  months: string[]
  onPickMonth: (d: Date) => void
}) {
  const year = cursor.getFullYear()
  const counts = Array.from({ length: 12 }, (_, m) => events.filter((e) => e.start.getFullYear() === year && e.start.getMonth() === m).length)
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {months.map((name, m) => (
        <button key={name} onClick={() => onPickMonth(new Date(year, m, 1))} className="rounded-lg border border-slate-200 p-3 text-left hover:border-primary hover:bg-primary/5">
          <p className="text-sm font-semibold text-slate-700">{name}</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-primary">{counts[m]}</p>
          <p className="text-[11px] text-slate-400">{t('cal.eventCount', lang)}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {Array.from({ length: Math.min(counts[m], 12) }, (_, i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-primary/50" />)}
          </div>
        </button>
      ))}
    </div>
  )
}
