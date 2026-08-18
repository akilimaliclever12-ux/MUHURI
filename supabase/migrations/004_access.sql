-- MUHURI — Migration 004 : demandes d'accès institution (onboarding KYB)
-- À exécuter APRÈS 003_hashcheck.sql dans le SQL Editor de Supabase.

-- Le public NE PEUT PAS s'auto-inscrire pour émettre (pilier anti-fraude).
-- Il soumet une DEMANDE ; un admin valide manuellement (KYB) hors-app / futur back-office.
create table if not exists public.access_request (
  id                uuid primary key default gen_random_uuid(),
  institution_name  text not null,
  institution_type  text,   -- université / ONG / église / entreprise / autre
  contact_name      text not null,
  contact_email     text not null,
  message           text,
  status            text not null default 'pending'
                      check (status in ('pending', 'approved', 'rejected')),
  created_at        timestamptz not null default now()
);

alter table public.access_request enable row level security;

-- N'importe qui peut SOUMETTRE une demande (status 'pending' imposé), mais
-- personne ne peut LIRE la table via l'API (les admins consultent en service-role).
create policy access_request_insert_public on public.access_request
  for insert to anon, authenticated
  with check (status = 'pending');
