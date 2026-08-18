-- MUHURI — Migration 001 : socle multi-tenant + registre de documents
-- Postgres / Supabase. Isolation stricte par institution via RLS.

-- ─────────────────────────────────────────────────────────────
-- Extensions
-- ─────────────────────────────────────────────────────────────
create extension if not exists "pgcrypto";  -- gen_random_uuid()

-- ─────────────────────────────────────────────────────────────
-- Tables
-- ─────────────────────────────────────────────────────────────

-- Institution = tenant. Émet des documents. Validation KYB manuelle humaine.
create table if not exists public.institution (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  slug          text not null unique,
  logo_url      text,
  kyb_status    text not null default 'pending'
                  check (kyb_status in ('pending', 'approved', 'suspended')),
  has_subunits  boolean not null default false,
  created_at    timestamptz not null default now()
);

-- Unité (sous-unité) optionnelle : modèle 3 niveaux Institution → Unité → Documents.
create table if not exists public.unit (
  id             uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institution(id) on delete cascade,
  name           text not null,
  created_at     timestamptz not null default now()
);

-- app_user = profil applicatif rattaché à un compte auth Supabase + une institution.
-- id = auth.users.id (1-1). Rôle : admin | issuer | approver.
create table if not exists public.app_user (
  id             uuid primary key references auth.users(id) on delete cascade,
  institution_id uuid not null references public.institution(id) on delete cascade,
  full_name      text,
  role           text not null default 'issuer'
                   check (role in ('admin', 'issuer', 'approver')),
  created_at     timestamptz not null default now()
);
create index if not exists app_user_institution_idx on public.app_user(institution_id);

-- Document = cœur du registre. `id` imprévisible (dans l'URL du QR).
create table if not exists public.document (
  id               uuid primary key default gen_random_uuid(),
  short_code       text not null unique,               -- ex. MUH-7K2P-9QX4 (sans O/0/I/1/l)
  institution_id   uuid not null references public.institution(id) on delete restrict,
  unit_id          uuid references public.unit(id) on delete set null,

  -- Métadonnées canoniques du titulaire (minimisées côté public)
  holder_name      text not null,
  title            text not null,                       -- intitulé (diplôme/attestation)
  issue_date       date,
  holder_photo_url text,
  holder_metadata  jsonb not null default '{}'::jsonb,  -- champs additionnels canoniques

  -- Empreinte & archive du PDF final exact
  pdf_hash         text,                                -- SHA-256 du fichier final (hex)
  pdf_path         text,                                -- chemin Storage du PDF archivé
  signed           boolean not null default false,      -- signé numériquement via DWS ?
  signature_ref    text,                                -- réf/id de signature DWS

  issue_mode       text not null default 'native'
                     check (issue_mode in ('native', 'a_posteriori')),
  status           text not null default 'valid'
                     check (status in ('valid', 'revoked', 'expired')),
  expires_at       date,

  created_by       uuid references public.app_user(id) on delete set null,
  created_at       timestamptz not null default now()
);
create index if not exists document_institution_idx on public.document(institution_id);
create index if not exists document_status_idx on public.document(status);

-- Journal d'audit : chaque étape (extraction, revue humaine, signature, révocation).
-- Pilier "trust" du challenge Nutrient DWS : traçabilité complète.
create table if not exists public.audit_event (
  id           uuid primary key default gen_random_uuid(),
  document_id  uuid references public.document(id) on delete cascade,
  actor_id     uuid references public.app_user(id) on delete set null,
  action       text not null,                           -- ex. 'extracted','reviewed','signed','issued','revoked'
  detail       jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index if not exists audit_event_document_idx on public.audit_event(document_id);

-- ─────────────────────────────────────────────────────────────
-- Helper : institution de l'utilisateur courant (pour les policies)
-- ─────────────────────────────────────────────────────────────
create or replace function public.current_institution_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select institution_id from public.app_user where id = auth.uid()
$$;

-- ─────────────────────────────────────────────────────────────
-- Row-Level Security : isolation stricte par institution
-- ─────────────────────────────────────────────────────────────
alter table public.institution enable row level security;
alter table public.unit        enable row level security;
alter table public.app_user    enable row level security;
alter table public.document    enable row level security;
alter table public.audit_event enable row level security;

-- Institution : un membre voit uniquement SA propre institution.
create policy institution_select_own on public.institution
  for select using (id = public.current_institution_id());

-- Unit : membres de l'institution propriétaire.
create policy unit_all_own on public.unit
  for all using (institution_id = public.current_institution_id())
  with check (institution_id = public.current_institution_id());

-- app_user : un membre voit les profils de sa propre institution.
create policy app_user_select_own on public.app_user
  for select using (institution_id = public.current_institution_id());

-- Document : lecture/écriture réservées aux membres de l'institution émettrice.
create policy document_select_own on public.document
  for select using (institution_id = public.current_institution_id());
create policy document_insert_own on public.document
  for insert with check (institution_id = public.current_institution_id());
create policy document_update_own on public.document
  for update using (institution_id = public.current_institution_id())
  with check (institution_id = public.current_institution_id());

-- Audit : lecture/écriture liées aux documents de l'institution.
create policy audit_select_own on public.audit_event
  for select using (
    document_id in (select id from public.document
                    where institution_id = public.current_institution_id())
  );
create policy audit_insert_own on public.audit_event
  for insert with check (
    document_id in (select id from public.document
                    where institution_id = public.current_institution_id())
  );

-- ─────────────────────────────────────────────────────────────
-- Vérification publique : RPC SECURITY DEFINER qui n'expose QUE
-- les champs publics minimisés. La table `document` reste fermée
-- (anti-énumération). Accepte l'`id` (UUID) OU le code court.
-- ─────────────────────────────────────────────────────────────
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
    true,
    d.status,
    d.holder_name,
    d.title,
    d.issue_date,
    d.holder_photo_url,
    i.name,
    d.signed
  from public.document d
  join public.institution i on i.id = d.institution_id
  where d.short_code = upper(p_lookup)
     or d.id::text = lower(p_lookup)
  limit 1
$$;

grant execute on function public.verify_document(text) to anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- Storage : buckets PDF (privé) et photos (public non-indexable)
-- ─────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;
