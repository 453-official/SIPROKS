-- ============================================================================
-- SIPROKS — Tahap 6: Keuangan & Dokumentasi
-- Migration ini melengkapi skema awal dengan:
--   * bucket Storage privat untuk foto, lampiran, dan bukti transaksi
--   * kebijakan Storage hanya untuk pengguna terautentikasi
--   * trigger sinkronisasi RAB, realisasi, dan selisih
-- Aman dijalankan ulang (idempoten).
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. BUCKET STORAGE PRIVAT
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('activity-photos', 'activity-photos', false, 10485760,
   array['image/jpeg', 'image/png', 'image/webp']::text[]),
  ('activity-documents', 'activity-documents', false, 10485760, null),
  ('transaction-proofs', 'transaction-proofs', false, 10485760, null)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Hanya pengguna yang sudah login yang dapat membuka/mengunggah berkas.
-- Tidak ada kebijakan untuk anon, sehingga tautan publik tidak pernah tersedia.
drop policy if exists siproks_stage6_read on storage.objects;
create policy siproks_stage6_read on storage.objects
  for select to authenticated
  using (bucket_id in ('activity-photos', 'activity-documents', 'transaction-proofs'));

drop policy if exists siproks_stage6_insert on storage.objects;
create policy siproks_stage6_insert on storage.objects
  for insert to authenticated
  with check (bucket_id in ('activity-photos', 'activity-documents', 'transaction-proofs'));

drop policy if exists siproks_stage6_update on storage.objects;
create policy siproks_stage6_update on storage.objects
  for update to authenticated
  using (bucket_id in ('activity-photos', 'activity-documents', 'transaction-proofs'))
  with check (bucket_id in ('activity-photos', 'activity-documents', 'transaction-proofs'));

drop policy if exists siproks_stage6_delete on storage.objects;
create policy siproks_stage6_delete on storage.objects
  for delete to authenticated
  using (bucket_id in ('activity-photos', 'activity-documents', 'transaction-proofs'));

-- ---------------------------------------------------------------------------
-- 2. SINKRONISASI RAB & REALISASI
-- ---------------------------------------------------------------------------

create or replace function public.siproks_sync_budget_totals(p_budget uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_budget is null then
    return;
  end if;

  update public.budgets b
     set planned_total = coalesce((
           select sum(bi.amount)
           from public.budget_items bi
           where bi.budget_id = p_budget
         ), 0),
         realized_total = coalesce((
           select sum(bi.realized)
           from public.budget_items bi
           where bi.budget_id = p_budget
         ), 0) + coalesce((
           select sum(tr.amount)
           from public.transactions tr
           where tr.budget_id = p_budget
             and tr.budget_item_id is null
             and tr.type = 'pengeluaran'
         ), 0),
         updated_at = now()
   where b.id = p_budget;
end;
$$;

create or replace function public.siproks_sync_budget_item(p_item uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_item is null then
    return;
  end if;

  update public.budget_items bi
     set realized = coalesce((
           select sum(tr.amount)
           from public.transactions tr
           where tr.budget_item_id = p_item
             and tr.type = 'pengeluaran'
         ), 0)
   where bi.id = p_item;
end;
$$;

create or replace function public.siproks_budget_items_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    perform public.siproks_sync_budget_totals(old.budget_id);
    return old;
  end if;

  perform public.siproks_sync_budget_totals(new.budget_id);
  if tg_op = 'UPDATE' and old.budget_id is distinct from new.budget_id then
    perform public.siproks_sync_budget_totals(old.budget_id);
  end if;
  return new;
end;
$$;

create or replace function public.siproks_transactions_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_budget uuid;
begin
  if tg_op = 'DELETE' then
    perform public.siproks_sync_budget_item(old.budget_item_id);
    perform public.siproks_sync_budget_totals(old.budget_id);
    return old;
  end if;

  if tg_op = 'UPDATE' then
    perform public.siproks_sync_budget_item(old.budget_item_id);
    perform public.siproks_sync_budget_totals(old.budget_id);
  end if;

  perform public.siproks_sync_budget_item(new.budget_item_id);
  perform public.siproks_sync_budget_totals(new.budget_id);
  return new;
end;
$$;

drop trigger if exists siproks_budget_items_sync on public.budget_items;
create trigger siproks_budget_items_sync
after insert or update or delete on public.budget_items
for each row execute function public.siproks_budget_items_changed();

drop trigger if exists siproks_transactions_sync on public.transactions;
create trigger siproks_transactions_sync
after insert or update or delete on public.transactions
for each row execute function public.siproks_transactions_changed();

grant execute on function public.siproks_sync_budget_totals(uuid) to authenticated;
grant execute on function public.siproks_sync_budget_item(uuid) to authenticated;

select 'SIPROKS tahap 6 (keuangan & dokumentasi) selesai' as status;
