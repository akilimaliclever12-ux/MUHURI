-- MUHURI — Migration 002 : Phase 3 (brouillons, extraction, revue humaine, Storage)
-- À exécuter APRÈS 001_init.sql dans le SQL Editor de Supabase.

-- ── 1. Statut 'draft' + colonnes de revue/extraction ─────────────
alter table public.document drop constraint if exists document_status_check;
alter table public.document
  add constraint document_status_check
  check (status in ('draft', 'valid', 'revoked', 'expired'));

alter table public.document add column if not exists extraction  jsonb;       -- champs DWS + confiances
alter table public.document add column if not exists reviewed_at timestamptz; -- date de revue humaine

-- ── 2. La vérification publique ignore les brouillons ────────────
create or replace function public.verify_document(p_lookup text)
returns table (
  found            boolean,
  status           text,
  holder_name      text,
  title            text,
  issue_date       date,
  holder_photo_url text,
  institution_name text,
  signed           boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    true, d.status, d.holder_name, d.title, d.issue_date,
    d.holder_photo_url, i.name, d.signed
  from public.document d
  join public.institution i on i.id = d.institution_id
  where (d.short_code = upper(p_lookup) or d.id::text = lower(p_lookup))
    and d.status <> 'draft'   -- un brouillon non émis = introuvable publiquement
  limit 1
$$;

-- ── 3. Policies Storage : bucket 'documents' scopé par institution ─
-- Chemin conventionnel : {institution_id}/{document_id}.pdf
create policy "documents_read_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = public.current_institution_id()::text
  );

create policy "documents_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = public.current_institution_id()::text
  );

create policy "documents_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = public.current_institution_id()::text
  );
