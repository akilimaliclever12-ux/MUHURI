# MUHURI

Vérification d'authenticité de documents par QR code — République Démocratique du Congo.

Chaque document émis (diplôme, attestation, certificat) reçoit un identifiant
imprévisible + un code court lisible, un **hash SHA-256 du PDF final**, et une entrée
dans un registre central. La page publique de vérification affiche les données
canoniques + la photo du titulaire pour une **comparaison visuelle** — pas un simple ✅.

> Projet du hackathon **DevNetwork API + Cloud + AI 2026**, challenge **Nutrient DWS**.
> Voir [`HACKATHON_PLAN.md`](./HACKATHON_PLAN.md).

## Stack
- **Next.js 16** (App Router) + **Tailwind** — page de vérif SSR ultra-légère.
- **Supabase** — Postgres + RLS multi-tenant, Auth émetteurs, Storage (PDF/photos).
- **Nutrient DWS** — extraction, revue humaine (Viewer), signature numérique *(Phases 2–4)*.

## Démarrage

### 1. Dépendances
```bash
npm install
```

### 2. Base de données (Supabase)
Dans le **SQL Editor** de votre projet Supabase, exécutez dans l'ordre :
1. `supabase/migrations/001_init.sql` — schéma, RLS, RPC `verify_document`, buckets Storage.
2. `supabase/seed.sql` — institution + documents de démonstration.

### 3. Variables d'environnement
Copiez `.env.example` vers `.env.local` et renseignez :
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...      # serveur uniquement
NUTRIENT_DWS_API_KEY=...           # Phases 2–4
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 4. Compte émetteur
Lancez l'app, allez sur `/login`, créez un compte, puis reliez-le à l'institution
de démo via le bloc « RATTACHEMENT ÉMETTEUR » de `supabase/seed.sql`.

### 5. Lancer
```bash
npm run dev
```

## Parcours
- `/` — vérification publique (saisie du code court).
- `/verifier/[code]` — résultat : **valide / révoqué / introuvable** + données + photo.
  Essayez les codes seedés : `MUH-7K2P-9QX4` (valide), `MUH-9F3W-6KP2` (révoqué).
- `/login` — connexion émetteur.
- `/dashboard` — back-office : documents de l'institution (RLS-scopé).

## Modèle de confiance
La garantie de MUHURI n'est pas la cryptographie seule mais **le contrôle humain** :
onboarding KYB manuel des institutions + revue humaine des documents. Le QR ne prouve
rien par lui-même — le domaine officiel unique et l'affichage de l'institution vérifiée
sont des principes directeurs (anti-site-sosie).
