-- ============================================================================
-- SIPROKS — Tahap 8: Monitoring, Evaluasi & Laporan
-- Melengkapi hak tulis guru/sekretaris/kepsek pada evaluasi & laporan dan
-- menyediakan ringkasan tahun untuk monitoring serta perbandingan antar-tahun.
-- Aman dijalankan ulang (idempoten).
-- ============================================================================

-- Guru, sekretaris, wakil kepala, dan kepala sekolah ikut mengisi evaluasi,
-- laporan kegiatan, dan prestasi. Administrator tetap memiliki akses penuh.
do $$
declare t text;
begin
  for t in select unnest(array['evaluations','activity_reports','achievements']) loop
    execute format('drop policy if exists siproks_stage8_write_%I on public.%I', t, t);
    execute format(
      'create policy siproks_stage8_write_%I on public.%I for all to authenticated '
      'using (public.is_admin() or public.has_role(''kepala_sekolah'') '
      'or public.has_role(''wakil_kepala'') or public.has_role(''sekretaris'') '
      'or public.has_role(''guru'')) '
      'with check (public.is_admin() or public.has_role(''kepala_sekolah'') '
      'or public.has_role(''wakil_kepala'') or public.has_role(''sekretaris'') '
      'or public.has_role(''guru''))', t, t);
  end loop;
end $$;

-- Ringkasan satu tahun pelajaran: dipakai halaman Monitoring, Laporan tahunan,
-- dan perbandingan antar-tahun. Fungsi hanya membaca, aman dipanggil klien.
create or replace function public.siproks_stage8_summary(p_academic_year uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'academic_year_id', p_academic_year,
    'programs', (
      select count(*) from public.work_programs wp
      where wp.academic_year_id = p_academic_year and coalesce(wp.is_deleted, false) = false
    ),
    'activities', (
      select count(*) from public.activities a
      where a.academic_year_id = p_academic_year and coalesce(a.is_deleted, false) = false
    ),
    'activities_done', (
      select count(*) from public.activities a
      where a.academic_year_id = p_academic_year and coalesce(a.is_deleted, false) = false
        and a.status in ('Selesai', 'Dilaporkan', 'Diarsipkan')
    ),
    'planned_total', coalesce((
      select sum(b.planned_total) from public.budgets b
      where b.academic_year_id = p_academic_year
    ), 0),
    'realized_total', coalesce((
      select sum(b.realized_total) from public.budgets b
      where b.academic_year_id = p_academic_year
    ), 0),
    'evaluations', (
      select count(*) from public.evaluations e
      join public.activities a on a.id = e.activity_id
      where a.academic_year_id = p_academic_year
    ),
    'avg_achievement', coalesce((
      select round(avg(e.achievement), 2) from public.evaluations e
      join public.activities a on a.id = e.activity_id
      where a.academic_year_id = p_academic_year
    ), 0),
    'reports', (
      select count(*) from public.activity_reports r
      join public.activities a on a.id = r.activity_id
      where a.academic_year_id = p_academic_year
    )
  );
$$;

-- Fungsi ini memakai SECURITY DEFINER, sehingga izin eksekusi PUBLIC bawaan
-- harus dicabut agar ringkasan keuangan tidak terbaca tanpa login.
revoke all on function public.siproks_stage8_summary(uuid) from public, anon;
grant execute on function public.siproks_stage8_summary(uuid) to authenticated;

select 'SIPROKS tahap 8 (monitoring, evaluasi, laporan) selesai' as status;
