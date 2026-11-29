import { supabase } from './supabase'

export type DocContext = Record<string, string | number | unknown[] | Record<string, unknown> | null | undefined>

export async function buildDocumentContext(activityId?: string | null, programId?: string | null, regulationIds: string[] = []): Promise<DocContext> {
  const [
    schoolRes, yearsRes, activityRes, programRes, committeesRes, participantsRes,
    budgetsRes, evaluationsRes, regulationsRes, staffRes, teachersRes, positionsRes,
  ] = await Promise.all([
    supabase.from('school_profiles').select('*').limit(1).maybeSingle(),
    supabase.from('academic_years').select('*').order('start_year', { ascending: false }).limit(10),
    activityId ? supabase.from('activities').select('*').eq('id', activityId).maybeSingle() : Promise.resolve({ data: null }),
    (activityId || programId)
      ? supabase.from('work_programs').select('*').eq('id', programId ?? '').limit(1).maybeSingle()
      : Promise.resolve({ data: null }),
    activityId ? supabase.from('committees').select('*').eq('activity_id', activityId) : Promise.resolve({ data: [] }),
    activityId ? supabase.from('participants').select('*').eq('activity_id', activityId).order('name') : Promise.resolve({ data: [] }),
    activityId ? supabase.from('budgets').select('*').eq('activity_id', activityId) : Promise.resolve({ data: [] }),
    activityId ? supabase.from('evaluations').select('*').eq('activity_id', activityId) : Promise.resolve({ data: [] }),
    regulationIds.length ? supabase.from('regulations').select('*').in('id', regulationIds) : Promise.resolve({ data: [] }),
    supabase.from('staff').select('*'),
    supabase.from('teachers').select('*'),
    supabase.from('committee_positions').select('*'),
  ])

  const school = schoolRes.data as Record<string, string> | null
  const years = (yearsRes.data ?? []) as Record<string, string>[]
  const year = years.find((y) => y.is_current) ?? years.find((y) => y.status === 'active') ?? years[0] ?? null
  const activity = activityRes.data as Record<string, string | number | null> | null
  let program = programRes.data as Record<string, string | number | null> | null
  if (!program && activity?.program_id) {
    const { data } = await supabase.from('work_programs').select('*').eq('id', activity.program_id).maybeSingle()
    program = data as Record<string, string | number | null> | null
  }
  const committees = (committeesRes.data ?? []) as Record<string, string>[]
  const participants = (participantsRes.data ?? []) as Record<string, string>[]
  const budgets = (budgetsRes.data ?? []) as Record<string, string>[]
  const evaluations = (evaluationsRes.data ?? []) as Record<string, string>[]
  const regulations = (regulationsRes.data ?? []) as Record<string, string>[]
  const staff = (staffRes.data ?? []) as Record<string, string>[]
  const teachers = (teachersRes.data ?? []) as Record<string, string>[]
  const positions = (positionsRes.data ?? []) as Record<string, string>[]

  let members: Record<string, string>[] = []
  let items: Record<string, string | number>[] = []
  if (committees.length) {
    const { data } = await supabase.from('committee_members').select('*').in('committee_id', committees.map((c) => c.id))
    members = (data ?? []) as Record<string, string>[]
  }
  if (budgets.length) {
    const { data } = await supabase.from('budget_items').select('*').in('budget_id', budgets.map((b) => b.id))
    items = (data ?? []) as Record<string, string | number>[]
  }

  const memberRows = members.map((m, i) => {
    const position = positions.find((p) => p.id === m.position_id)
    const person = staff.find((s) => s.id === m.staff_id) ?? teachers.find((t) => t.id === m.teacher_id)
    return {
      no: i + 1,
      jabatan: m.position_name ?? position?.name ?? '—',
      nama: m.custom_name ?? person?.name ?? '—',
      tugas: m.duties ?? position?.duties ?? '—',
      keterangan: m.is_active ? 'Aktif' : '—',
    }
  })
  const participantRows = participants.map((p, i) => ({
    no: i + 1, nama: p.name, 'jabatan/kelas': p.role ?? p.class_name ?? '—',
    instansi: p.institution ?? '—', 'tanda tangan': '', keterangan: '',
  }))
  const budgetRows = items.map((b, i) => ({
    no: i + 1, uraian: b.description, volume: b.volume, satuan: b.unit,
    'harga satuan': b.unit_price, jumlah: b.amount,
  }))

  const achievement = evaluations.length
    ? Math.round(evaluations.reduce((sum, e) => sum + Number(e.achievement ?? 0), 0) / evaluations.length)
    : 0

  const ctx: DocContext = {
    nama_sekolah: school?.name ?? 'SMP EMPAT LIMA 3 KEDUNGPRING',
    alamat_sekolah: school?.address ?? '',
    nama_yayasan: school?.yayasan ?? '',
    kepala_sekolah: school?.headmaster ?? '',
    tahun_pelajaran: year?.label ?? '',
    semester: '',
    tanggal_dokumen: new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()),
    tanggal_kegiatan: activity?.day_date ?? '',
    waktu: activity?.time ?? '',
    tempat_kegiatan: activity?.place ?? '',
    nama_kegiatan: activity?.name ?? program?.name ?? '',
    latar_belakang: activity?.background ?? program?.background ?? '',
    tujuan: activity?.purpose ?? program?.goals ?? '',
    dasar_kegiatan: activity?.legal_basis ?? program?.legal_basis ?? '',
    dasar_hukum: program?.legal_basis ?? '',
    dasar_kebijakan: program?.policy_basis ?? '',
    tema: '',
    sasaran: activity?.target_audience ?? program?.targets ?? '',
    sumber_dana: activity?.funding_source ?? program?.funding_source ?? '',
    judul_keputusan: `Pembentukan Panitia ${activity?.name ?? program?.name ?? ''}`,
    nama_penanggung_jawab: activity?.responsible_person ?? program?.responsible_person ?? '',
    ketua_panitia: memberRows.find((m) => /ketua/i.test(m.jabatan))?.nama ?? '',
    sekretaris: memberRows.find((m) => /sekretaris/i.test(m.jabatan))?.nama ?? '',
    bendahara: memberRows.find((m) => /bendahara/i.test(m.jabatan))?.nama ?? '',
    nama_penandatangan: school?.headmaster ?? '',
    hasil_evaluasi: evaluations.map((e) => `${e.name}: ${e.realization ?? '—'} (${e.achievement ?? 0}%)`).join('\n') || '—',
    tingkat_capaian: `${achievement}%`,
    kendala: evaluations.map((e) => e.constraints).filter(Boolean).join('\n') || '—',
    rekomendasi: evaluations.map((e) => e.recommendation).filter(Boolean).join('\n') || '—',
    regulasi_terpilih: regulations.map((r) => `${r.type} No. ${r.number ?? '—'} Tahun ${r.year ?? '—'} tentang ${r.title}`).join('\n') || '—',
    total_anggaran: budgetRows.reduce((sum, b) => sum + Number(b.jumlah ?? 0), 0),
    daftar_panitia: memberRows,
    daftar_peserta: participantRows,
    daftar_hadir: participantRows,
    rencana_anggaran: budgetRows,
    realisasi_anggaran: budgetRows,
    daftar_kegiatan: [],
  }
  Object.assign(ctx, {
    hari: activity?.day_date
      ? new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(new Date(activity.day_date))
      : '',
    nama_program: program?.name ?? '',
    bidang: program?.field_name ?? '',
    penanggung_jawab: activity?.responsible_person ?? program?.responsible_person ?? '',
    pelaksanaan: activity?.notes ?? '',
    pokok_pembahasan: evaluations.map((e) => e.name).join('\n') || '—',
    tindak_lanjut: evaluations.map((e) => e.recommendation).filter(Boolean).join('\n') || '—',
    penutup: 'Demikian dokumen ini dibuat untuk digunakan sebagaimana mestinya.',
  })
  return ctx
}

export function resolvePlaceholders(text: string, ctx: DocContext): string {
  return text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key: string) => {
    const value = ctx[key]
    if (value === null || value === undefined) return ''
    if (Array.isArray(value)) return `${value.length} baris`
    if (typeof value === 'object') return JSON.stringify(value)
    return String(value)
  })
}
