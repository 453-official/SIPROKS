-- ============================================================================
-- SIPROKS — Tahap 9: Penguatan audit & verifikasi backup
-- Melengkapi trigger audit pada seluruh tabel data pengguna (kecuali audit_logs
-- sendiri) dan menyediakan manifest ringkas untuk memverifikasi backup.
-- Aman dijalankan ulang (idempoten).
-- ============================================================================

do $$
declare t text;
begin
  for t in select unnest(array[
    'achievements','activity_documents','activity_photos','activity_reports','activity_schedules',
    'approval_histories','approvals','archives','attendance','budget_items','committee_members',
    'committee_positions','document_numbering','document_numbering_settings',
    'document_template_versions','evaluations','extracurricular_attendance',
    'extracurricular_members','extracurriculars','meeting_attendees','meeting_minutes','notifications',
    'participants','permissions','program_categories','program_subcategories','proposals',
    'regulation_references','regulation_updates','role_permissions','roles','school_goals',
    'school_missions','school_visions','semesters','staff','task_assignments','teachers',
    'user_roles','users'
  ]) loop
    execute format('drop trigger if exists audit_stage9_%I on public.%I', t, t);
    execute format(
      'create trigger audit_stage9_%I after insert or update or delete on public.%I '
      'for each row execute function public.audit_trigger_fn()', t, t);
  end loop;
end $$;

-- Manifest backup: jumlah baris pada tabel inti. Simpan sebelum backup, lalu
-- bandingkan dengan hasil yang sama setelah restore pada lingkungan uji.
create or replace function public.siproks_stage9_backup_manifest()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'generated_at', now(),
    'school_profiles', (select count(*) from public.school_profiles),
    'academic_years', (select count(*) from public.academic_years),
    'work_programs', (select count(*) from public.work_programs),
    'activities', (select count(*) from public.activities),
    'committees', (select count(*) from public.committees),
    'budgets', (select count(*) from public.budgets),
    'budget_items', (select count(*) from public.budget_items),
    'transactions', (select count(*) from public.transactions),
    'generated_documents', (select count(*) from public.generated_documents),
    'regulations', (select count(*) from public.regulations),
    'evaluations', (select count(*) from public.evaluations),
    'activity_reports', (select count(*) from public.activity_reports),
    'archives', (select count(*) from public.archives),
    'users', (select count(*) from public.users),
    'user_roles', (select count(*) from public.user_roles)
  );
$$;

revoke all on function public.siproks_stage9_backup_manifest() from public, anon;
grant execute on function public.siproks_stage9_backup_manifest() to authenticated;

select 'SIPROKS tahap 9 (audit & backup) selesai' as status;
