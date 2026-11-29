-- ============================================================================
-- SIPROKS — Tahap 7: Regulasi
-- Melengkapi hak tulis sekretaris/kepala sekolah dan mencatat setiap
-- perubahan status regulasi secara otomatis di regulation_updates.
-- Aman dijalankan ulang (idempoten).
-- ============================================================================

-- Administrator, sekretaris, dan kepala sekolah dapat mengelola regulasi.
drop policy if exists siproks_regulations_write_stage7 on public.regulations;
create policy siproks_regulations_write_stage7 on public.regulations
  for all to authenticated
  using (public.is_admin() or public.has_role('sekretaris') or public.has_role('kepala_sekolah'))
  with check (public.is_admin() or public.has_role('sekretaris') or public.has_role('kepala_sekolah'));

drop policy if exists siproks_regulation_updates_write_stage7 on public.regulation_updates;
create policy siproks_regulation_updates_write_stage7 on public.regulation_updates
  for all to authenticated
  using (public.is_admin() or public.has_role('sekretaris') or public.has_role('kepala_sekolah'))
  with check (public.is_admin() or public.has_role('sekretaris') or public.has_role('kepala_sekolah'));

-- Isi verified_at konsisten dengan status. Status belum diverifikasi selalu
-- memakai label resmi yang ditetapkan aplikasi.
create or replace function public.siproks_regulations_before_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    if new.status = 'belum_diverifikasi' then
      new.verified_at := null;
      new.notes := coalesce(new.notes, 'Referensi belum diverifikasi — perlu pemeriksaan administrator.');
    else
      new.verified_at := coalesce(new.verified_at, now());
    end if;
    new.updated_at := now();
  end if;
  return new;
end;
$$;

-- Setiap perubahan status terekam otomatis, bukan bergantung pada klien.
create or replace function public.siproks_regulations_status_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    insert into public.regulation_updates (
      regulation_id, old_status, new_status, note, source_url, updated_by
    ) values (
      new.id, old.status, new.status, new.notes, new.source_url, auth.uid()
    );
  end if;
  return new;
end;
$$;

drop trigger if exists siproks_regulations_before_update on public.regulations;
create trigger siproks_regulations_before_update
before update on public.regulations
for each row execute function public.siproks_regulations_before_update();

drop trigger if exists siproks_regulations_status_history on public.regulations;
create trigger siproks_regulations_status_history
after update on public.regulations
for each row execute function public.siproks_regulations_status_history();

grant execute on function public.siproks_regulations_before_update() to authenticated;
grant execute on function public.siproks_regulations_status_history() to authenticated;

select 'SIPROKS tahap 7 (regulasi) selesai' as status;
