-- MUHURI — Seed de démonstration (1 institution + documents d'exemple)
-- À exécuter APRÈS 001_init.sql, dans le SQL Editor de Supabase.
--
-- NOTE : le compte émetteur (auth) se crée via l'app (page /login → sign up)
-- ou via Supabase Auth. Ensuite, reliez-le à l'institution avec le bloc
-- "RATTACHEMENT ÉMETTEUR" en bas de ce fichier.

-- ── Institution de démonstration ──────────────────────────────
insert into public.institution (id, name, slug, kyb_status, has_subunits)
values (
  '11111111-1111-1111-1111-111111111111',
  'Université Démo de Bukavu',
  'udb',
  'approved',
  false
)
on conflict (id) do nothing;

-- ── Documents d'exemple (registre) ────────────────────────────
-- 2 valides + 1 révoqué, pour la démo de la page publique (3 états).
insert into public.document
  (short_code, institution_id, holder_name, title, issue_date, status, issue_mode, signed)
values
  ('MUH-7K2P-9QX4', '11111111-1111-1111-1111-111111111111',
   'Aline Byamungu', 'Licence en Informatique de Gestion', '2025-07-15',
   'valid', 'native', true),
  ('MUH-4T8R-2HN6', '11111111-1111-1111-1111-111111111111',
   'Patient Mukendi', 'Diplôme d''État — Sciences Commerciales', '2024-06-30',
   'valid', 'a_posteriori', true),
  ('MUH-9F3W-6KP2', '11111111-1111-1111-1111-111111111111',
   'Sarah Nabintu', 'Attestation de Réussite', '2023-09-01',
   'revoked', 'native', false)
on conflict (short_code) do nothing;

-- ── RATTACHEMENT ÉMETTEUR (à lancer après création du compte auth) ──
-- 1. Créez un utilisateur via /login (sign up) ou Supabase → Authentication.
-- 2. Récupérez son UUID (Authentication → Users) et exécutez :
--
-- insert into public.app_user (id, institution_id, full_name, role)
-- values (
--   '<UUID_DU_COMPTE_AUTH>',
--   '11111111-1111-1111-1111-111111111111',
--   'Émetteur Démo',
--   'admin'
-- )
-- on conflict (id) do update set institution_id = excluded.institution_id;
