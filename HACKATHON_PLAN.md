# MUHURI — Plan hackathon (DevNetwork API + Cloud + AI 2026)

**Challenge visé :** Nutrient DWS — *« Turn Documents Into Something People Actually Trust »*
**Fenêtre :** 17 août → 3 sept 2026. **Soumission :** jeu. 3 sept, 10:00 AM PT (≈ 19:00 Bukavu).
**Prix :** 1er = 750 $ Visa + 250 $ crédits DWS · 2e = 250 $ Visa + 250 $ crédits.

## La règle unique du challenge
Le projet doit utiliser **Nutrient DWS** (API, SDK ou Viewer) pour **au moins une
opération documentaire cœur, de façon significative** (pas un appel jetable).
Bonus : pipeline déterministe + auditable + **humain dans la boucle** là où deviner
n'est pas acceptable.

## Le flux héros (démo 2–4 min)
Enregistrement **a posteriori** propulsé par DWS :
1. Une institution téléverse un PDF de diplôme existant.
2. **DWS Data Extraction** extrait les champs (nom, intitulé, date) **avec scores de confiance**.
3. Les champs douteux → revue humaine dans le **DWS Viewer**.
4. À l'approbation → MUHURI estampille QR + code court → **DWS signe numériquement** →
   SHA-256 du fichier final → archivage.
5. Le téléphone scanne le QR → page publique → **VALIDE** + données canoniques + photo + badge signé.
6. Démo altération : modifier un octet → re-vérif par hash → **MISMATCH détecté**.

## Décision d'architecture clé
Ordre imposé (le hash porte sur le fichier **final**) :
`extraction → revue humaine → estampille QR+code → signature DWS → SHA-256 → archivage`.
Le **hash** = contrôle anti-altération source de vérité. La **signature DWS** = badge de
confiance visible. Les deux sont complémentaires.

## Plan jour par jour
- **Pré-lancement (fait/en cours)** — comptes Devpost + DWS (mail à douglas@nutrient.io) + Supabase.
- **Phase 1 — Fondation (17–19 août)** ✅ *scaffoldée* : Next.js + Supabase, schéma
  `institution/unit/app_user/document/audit_event` + RLS multi-tenant, seed 1 institution,
  auth émetteur, page publique de vérif (3 états), RPC `verify_document`.
- **Phase 2 — Extraction DWS (20–22 août)** : upload PDF → DWS Data Extraction → champs +
  scores de confiance → brouillon de document.
- **Phase 3 — Humain dans la boucle (23–25 août)** : DWS Viewer intégré, correction des
  champs douteux, journal d'audit (qui/quoi/quand).
- **Phase 4 — Estampille + signature + archive (26–28 août)** : QR + code court → signature
  DWS → SHA-256 → Storage → statut `valid`.
- **Phase 5 — Page publique (28–30 août, chevauche)** : re-check par hash (détection d'altération).
- **Phase 6 — Polish + déploiement (31 août–1 sept)** : données de démo, Vercel + Supabase,
  rate-limit du endpoint de vérif, QA sur téléphone réel.
- **Phase 7 — Livrables (2 sept)** : vidéo 2–4 min, page projet, README + phrase
  « où DWS fait le gros du travail ».
- **Phase 8 — Buffer + soumission (3 sept matin)** : soumettre avant 19:00 Bukavu.

## Risques & parades
- Extraction imparfaite sur PDF scannés FR → **c'est un atout** : ça met en scène le flux
  confiance-score → correction humaine (cœur du challenge).
- Courbe DWS Viewer → l'attaquer en Phase 3 ; repli = formulaire de revue simple + DWS pour
  extraction/signature (la règle est satisfaite par une op significative).
- Solo + autres projets → Phases 1–5 = cœur indispensable ; génération native depuis template
  = objectif bonus seulement.
- Anti-scope-creep : KYB & admin multi-tenant restent **mockés/seedés** pour la démo.

## État de la fondation (ce qui tourne déjà)
Voir `README.md` pour lancer. Schéma dans `supabase/migrations/001_init.sql`, seed dans
`supabase/seed.sql`. Il reste à brancher les clés Supabase + DWS dans `.env.local`.
