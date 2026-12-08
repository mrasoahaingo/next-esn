---
gsd_state_version: 1.0
milestone: v1.4
milestone_name: Positionnement prouvé
status: in_progress
stopped_at: Phases 15 et 16 terminées et vérifiées en vrai — lot 3 à cadrer
last_updated: "2026-12-08T00:00:00Z"
last_activity: 2026-12-08 -- niveau d'expertise attendu : critère jugé à part, plafond du score quand il n'est pas atteint
progress:
  total_phases: 7
  completed_phases: 0
  total_plans: 4
  completed_plans: 3
  percent: 0
---

# Project State

## Project Reference

See: `.planning/PROJECT.md` (aucun jalon actif — v1.3 parké)

**Core value:** L'utilisateur a toujours un feedback clair et fiable quand l'IA travaille
**Current focus:** aucun jalon actif — produit recentré sur la gestion des CV et le positionnement CV ↔ missions

## Current Position

Milestone: v1.4 Positionnement prouvé (lots 1, 2 et 3 du cadrage du 2026-12-08) ; v1.3 Prospection reste parké
Phase: 18 — Barème solide et corrigeable, 1/1 plan livré (phases 15 : 3/3, 16 : 1/1, 17 : 1/1)
Status: Phases 15 à 18 terminées ; 15 et 16 vérifiées sur une vraie analyse et une vraie génération (`15-VERIFICATION.md`), 17 et 18 dans la session de l'utilisateur sur le positionnement de démonstration ; rien n'est poussé
Last activity: 2026-12-09 -- Quick 261208-x5w : tableau de bord recentré sur la file de travail (« À reprendre »), contrôlé à l'écran sur les données réelles

## Performance Metrics

_To be updated after first plans complete._

## Accumulated Context

### Decisions

- **Phase 15 — le score de positionnement est calculé par le code** sur le barème de la mission quand il est pondéré (somme des verdicts par critère, pas de point sans citation retrouvée dans le CV, moitié des points pour une simple mention) ; sinon le score du modèle est gardé et l'analyse le dit. Détail : `.planning/phases/15-positionnement-prouve/15-CONTEXT.md` (D-01 à D-19)
- **Prospection from scratch sous `/prospection`** — le Radar existant (`lib/radar/`) reste de côté ; nouveau domaine propre
- **Proxycurl est mort** (juillet 2025, procès LinkedIn) — remplacé par ScrapIn (LinkedIn signals) + Dropcontact (email enrichment) ; audit obligatoire Phase 9 avant tout code collecteur
- **Enrichissement contact gated par seuil de chaleur** — coût API le plus élevé ; gate enforced en code, pas seulement documenté
- **Réconciliation entreprises par SIREN** — `UNIQUE(org_id, siren)` en DB dès la migration ; jamais merger sur le nom seul
- **Score 0–100 déterministe** — jamais par LLM ; LLM reçoit uniquement la liste structurée des signaux pour la synthèse
- **RGPD colonnes en DB dès la création** — `gdpr_retention_expires_at`, `contact_source`, `contact_sourced_at` non négociables ; CNIL active (900K€ amende 2025)
- **v1.2 parké au profit de la prospection** — Phases 7–8 documentées dans `.planning/milestones/v1.2-ROADMAP.md`
- **Retrait prospection/radar ; v1.3 parké** (2026-11-24, quick 261124-lfg) — code phase 9 retiré du produit, migration `20261124150326_prospection_domain.sql` (jamais appliquée) supprimée ; nouvelle migration `*_drop_radar.sql` idempotente (8 tables `radar_*`, 6 types, `match_consultants`) NON appliquée ; **pgvector conservé** (inerte, réutilisable par une future refonte). Phases 9–14 archivées dans `.planning/milestones/v1.3-ROADMAP.md`

### Pending todos

- Base de dev : les 22 tâches LLM sont sur `openai/gpt-6-luna` depuis le 2026-12-08 (données de la migration `20261124162405_llm_models_gpt6_luna.sql` appliquées à la main ; l'historique des migrations de cette base n'en garde pas trace).
- Phases 15 et 16 : vérifiées en vrai le 2026-12-08 sur le positionnement de démonstration `471d6980` (analyse, Registre, correction, génération du CV retravaillé). La remise d'origine d'un champ réécrit n'a pas été exercée en vrai : le modèle n'a rien réécrit.
- Barème des points traité le 2026-12-08 (15-CONTEXT D-20 à D-23) : « partiel » reste à la moitié, trois jugements moyennés par critère, preuve de repli. La variation entre deux analyses est réduite, pas supprimée. Niveau d'expertise attendu traité le même jour (D-24 à D-27) : critère à part en tête du Registre, plafond à 39 seulement s'il est dit non atteint à l'unanimité, garde-fou sur les années.
- Base de dev : la colonne `positionings.workflow_started_at` manque (`PGRST204` à la prise d'un run d'analyse).
- Appliquer `supabase/migrations/*_drop_radar.sql` en prod — UNIQUEMENT après accord explicite de l'utilisateur.
- Appliquer `supabase/migrations/20261208114908_cv_text_rewrite_task.sql` (tâche LLM `cv.text.rewrite`) en prod pour rendre le prompt éditable dans l'admin — déjà appliquée le 2026-12-08 sur `next-esn-local` (hors historique des migrations) ; sans elle, le prompt par défaut du code s'applique. Ne pas utiliser `supabase db push` (appliquerait aussi drop_radar).
- Crons radar encore présents dans `vercel.json` sur `main` (voir `09-PROXYCURL-AUDIT.md` §7).

### Blockers / concerns

- Les points ouverts propres à la prospection (rate limits ScrapIn, Dropcontact async, refresh du token France Travail, advisory lock `@workflow/next`) sont parkés avec v1.3 — voir `.planning/milestones/v1.3-ROADMAP.md`.

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 260921-j3g | Réconciliation des runs workflow zombies bloqués en analyzing/generating | 2026-09-21 | 566bfb2 | [260921-j3g-reconciliation-des-runs-workflow-zombies](./quick/260921-j3g-reconciliation-des-runs-workflow-zombies/) |
| 260921-jz1 | Payloads volumineux retirés des frontières de steps workflow + visibilité des échecs | 2026-09-21 | 2c96649 | [260921-jz1-ne-plus-faire-transiter-les-payloads-vol](./quick/260921-jz1-ne-plus-faire-transiter-les-payloads-vol/) |
| 260921-ksd | Assainissement des caractères interdits par Postgres avant tout écrit JSONB + plafond de retry | 2026-09-21 | 116fb14 | [260921-ksd-assainir-les-caracteres-interdits-par-po](./quick/260921-ksd-assainir-les-caracteres-interdits-par-po/) |
| 260921-seo | Écritures Supabase non contrôlées traitées (17 sites) + règle ESLint de prévention | 2026-09-21 | 2a1b793 | [260921-seo-traiter-les-11-ecritures-supabase-non-co](./quick/260921-seo-traiter-les-11-ecritures-supabase-non-co/) |
| 261111-q9p | Refonte visuelle des pages publiques (landing, auth, 404) : photos GPT Image 2.6, jury de 3 juges LLM — notes ramenées dans main, commits sur la branche refonte-landing-verre | 2026-11-12 | ea6fb48 | [261111-q9p-refonte-visuelle-des-pages-publiques-esn](./quick/261111-q9p-refonte-visuelle-des-pages-publiques-esn/) |
| 261112-27s | Agent designer + jury LLM, puis landing « Verre de nuit » (Hallmark), auth/404 alignées — notes ramenées dans main, commits sur la branche refonte-landing-verre | 2026-11-12 | 7a6a2cd | [261112-27s-agent-designer-propositions-maquettes-gp](./quick/261112-27s-agent-designer-propositions-maquettes-gp/) |
| 261124-lfg | Retrait prospection/radar (code phase 9 + migration drop_radar non appliquée), v1.3 parké | 2026-11-24 | c50f2bd | [261124-lfg-retrait-prospection-radar](./quick/261124-lfg-retrait-prospection-radar/) |
| 261124-mk0 | ZDR + inférence UE forcés sur tous les appels LLM (garde-fou lib/ai.ts + ESLint), passage à openai/gpt-6-luna (code, tarifs, migration llm) | 2026-11-24 | 68a65a9 | [261124-mk0-zdr-ue-luna](./quick/261124-mk0-zdr-ue-luna/) |
| 261124-nhq | Raisonnement low par défaut sur gpt-6-luna, CV adapté sans « null » ni markdown dans les compétences, années d’expérience au mois près (source unique), logo PDF rastérisé ; + débogage du flux d’analyse figé et des échecs silencieux (.planning/debug/flux-analyse-fige.md) | 2026-11-24 | e1abc6c | [261124-nhq-luna-low-et-defauts-cv-adapte](./quick/261124-nhq-luna-low-et-defauts-cv-adapte/) |
| 261124-oc9 | Écritures de flux espacées (≤ 1 / 300 ms + flush final) dans les 4 workflows de streaming : gpt-6-luna livre ~1 partiel par token, chaque partiel réécrivait tout l’état dans le flux persistant | 2026-11-24 | 5e137ca | [261124-oc9-flux-ecritures-espacees](./quick/261124-oc9-flux-ecritures-espacees/) |
| 261125-eye | Graphiques de l'analyse de positionnement réhabilités dans le système DESIGN.md (radar primary, expériences par statut) | 2026-11-25 | ee9a511 | [261125-eye-graphiques-analyse-positionnement](./quick/261125-eye-graphiques-analyse-positionnement/) |
| 261125-g9f | Lecture du matching v3 : pastilles de statut par catégorie, sommets du radar colorés, frise des expériences, jauge de score avec fiabilité | 2026-11-25 | b75b352 | [261125-g9f-lecture-du-matching-v3](./quick/261125-g9f-lecture-du-matching-v3/) |
| 261127-ksq | Landing : héros à satellites et pile façon fivemetrics + bento animé « Produit » sous le héros | 2026-11-27 | 34243f3 | [261127-ksq-landing-heros-satellites-bento](./quick/261127-ksq-landing-heros-satellites-bento/) |
| 261203-t14 | Landing : trois thèmes clairs commutables par ?theme= (lin, azur-nuit, azur-plein façon fivemetrics), animations gardées — à juger | 2026-12-03 | 5d8d064 | [261203-t14-landing-themes-clairs](./quick/261203-t14-landing-themes-clairs/) |
| 261203-uj1 | Landing : « azur plein » par défaut (page gris-beige, héros azur, bleu nuit en secondaire), commutateur retiré, Clerk / OG / DESIGN.md accordés | 2026-12-03 | bacfa72 | [261203-uj1-landing-azur-plein-defaut](./quick/261203-uj1-landing-azur-plein-defaut/) |
| 261203-vjj | Landing « Verre doux » : thème clair lavande, azur primaire, foncé secondaire, panneaux translucides, pilules brillantes, héros centré, bento pastel, mot-symbole au pied (référence Dribbble) | 2026-12-03 | 53de6ae | [261203-vjj-landing-verre-clair](./quick/261203-vjj-landing-verre-clair/) |
| 261204-93q | Landing r28 : quatre composants Aceternity (registre @aceternity via shadcn) réécrits sur les jetons « Verre doux » — lueur du bento, glint du CTA, wobble « Bientôt », cadre pointé du h2 ; clé du registre en variable d'environnement | 2026-12-04 | 30859b1 | [261204-93q-landing-aceternity-verre-doux](./quick/261204-93q-landing-aceternity-verre-doux/) |
| 261204-b7x | Landing r29 : 25 composants Aceternity de plus (29 au total), assemblés dans components/landing/ace sur les jetons « Verre doux » | 2026-12-04 | 4c383ad | [261204-b7x-landing-aceternity-max](./quick/261204-b7x-landing-aceternity-max/) |
| 261204-kq2 | Landing r30 : section finale sans effet ; mini-interfaces en stageshow (scènes « Bientôt », scènes existantes refilmées et corrigées) ; plan de report vers le tableau de bord CV et missions (DESIGN.md) | 2026-12-04 | f406695 | [261204-kq2-landing-stageshow-mini-ui](./quick/261204-kq2-landing-stageshow-mini-ui/) |
| 261204-m8t | Colonne d'état des CV : piste à trois étapes nommées (CvStepTrack), cause et « Réessayer » sur la ligne, dans /cvs et « À reprendre » ; première scène reportée de la landing vers l'établi | 2026-12-04 | 8c4039f | [261204-m8t-colonne-etat-cv](./quick/261204-m8t-colonne-etat-cv/) |
| 261204-p2v | Relecture point par point du positionnement : les compétences en points relus (pastille, citation du CV sur une ligne, ouverte avec fichier et note) ; deuxième scène reportée de la landing | 2026-12-04 | 9513ac5 | [261204-p2v-relecture-points-positionnement](./quick/261204-p2v-relecture-points-positionnement/) |
| 261204-r6c | Scores et reclassement : cellule ScoreValue commune (roulement, fiabilité), lignes de la table d'une mission qui glissent vers leur rang (useFlipRows) ; troisième scène reportée de la landing | 2026-12-04 | 305fa26 | [261204-r6c-scores-reclassement-missions](./quick/261204-r6c-scores-reclassement-missions/) |
| 261207-roq | Défilement de la landing : la fenêtre du héros ne capte plus le geste, puce à hauteur stable (plus de saut de page sur téléphone) et carte du verre liquide en cache, halo en transform, étincelles à 30 i/s, projecteur sans calque, lueur des tuiles et fil de la visite n'écoutent plus le défilement hors de vue | 2026-12-07 | 5acfa63 | [261207-roq-scroll-fluide-landing](./quick/261207-roq-scroll-fluide-landing/) |
| 261207-tc2 | Aperçu du héros visible dès l'hydratation (plus d'attente du départ de la démo ; 1280×720 : 3,6 s → 1,7 s en prod) ; landing en une seule version, connecté ou non, sauf le bouton et le menu du header | 2026-12-07 | c77ed8a | [261207-tc2-apercu-hero-sans-variantes](./quick/261207-tc2-apercu-hero-sans-variantes/) |
| 261207-tod | Cadre de l'aperçu du héros en place pendant le chargement : cadre blanc et pile peints d'emblée, seul le contenu attend l'hydratation | 2026-12-07 | 8f15ae4 | [261207-tod-cadre-hero-attente](./quick/261207-tod-cadre-hero-attente/) |
| 261207-uox | « Voir comment ça marche » prend le reflet de « Essayer sur vos CV » (HoverBorderGradient, teinté azur sur la pilule blanche) au lieu de suivre le pointeur | 2026-12-07 | c61cb56 | [261207-uox-glint-bouton-secondaire](./quick/261207-uox-glint-bouton-secondaire/) |
| 261208-gcl | Boutons spark sur la relecture du CV (titre, résumé, poste, missions, diplôme) : Corriger, Reformuler, Restaurer l'original ; route `rewrite-text`, tâche LLM `cv.text.rewrite` (migration à appliquer), originaux en mémoire de session | 2026-12-08 | 97def6d | [261208-gcl-spark-reformulation-cv](./quick/261208-gcl-spark-reformulation-cv/) |
| 261208-gy7 | Champ retouché par l'IA visible (field-ai, bande « Version IA / d'origine », bascule Original | IA sans perte, statuts au champ) ; formulaires du CV : en-tête d'expérience cliquable, « Poste actuel », focus à l'ajout, autoComplete off, a11y de l'éditeur, débordements mobiles | 2026-12-08 | 22f5c87 | [261208-gy7-champ-ia-formulaires-cv](./quick/261208-gy7-champ-ia-formulaires-cv/) |
| 261208-h9v | Section Questions du positionnement : une colonne, état par question, notes « Dans le score / Pas encore », retrait avec Annuler, saisie compacte Ctrl/⌘ + Entrée, relance avec sa raison | 2026-12-08 | 2ed3409 | [261208-h9v-questions-positionnement](./quick/261208-h9v-questions-positionnement/) |
| 261208-rk3 | Aperçu PDF sans clignotement : react-pdf à double tampon à la place des iframes (fiche CV, plein écran, comparaison, gabarit), version équivalente ignorée, plus de voile pendant la génération | 2026-12-08 | 45e65a9 | [261208-rk3-apercu-pdf-sans-clignotement](./quick/261208-rk3-apercu-pdf-sans-clignotement/) |
| 261208-q2s | Chargement des pages : groupes (site)/(app), session Clerk lue côté serveur dans l'app (landing statique), listes API allégées, positionnement sans attente ni PATCH à l'ouverture, Tiptap à la demande | 2026-12-08 | 13c4278 | [261208-q2s-chargement-pages](./quick/261208-q2s-chargement-pages/) |
| 261204-i5q | Zone de dépôt qui devient la ligne du fichier (jauge d'envoi réelle), squelette de la fiche à la géométrie du contenu, onglets au StepDot, compteurs qui roulent : visite 01 reportée dans l'établi (r34) | 2026-12-04 | f2c89ce | [261204-i5q-zone-depot-squelette-fiche](./quick/261204-i5q-zone-depot-squelette-fiche/) |
| 261204-inh | Analyse de mission : tableau des points clés à sa géométrie dès le départ, lignes qui montent en fondu par importance, pastille de palier différée, FLIP des groupes ; synthèse en sections squelettes (niveau, résumé, mots-clés, « ? » à clarifier) : visite 02 reportée dans l'établi (r35) | 2026-12-04 | bb925f4 | [261204-inh-analyse-mission-paliers](./quick/261204-inh-analyse-mission-paliers/) |
| 261204-iy0 | Brouillons d'e-mail qui s'écrivent mot à mot à la géométrie de l'éditeur (EmailDraftStream, draftParagraphs testé), squelette qui sort avant le premier mot, éditeur préchargé : visite 04 reportée dans l'établi (r36), les six scènes sont reportées | 2026-12-04 | 6d98e1b | [261204-iy0-streaming-brouillons](./quick/261204-iy0-streaming-brouillons/) |
| 261204-lof | L'établi rejoint « Verre doux » : jetons clair / sombre, panneau givré (glass-card), pilules (azur, sombre, givrée), toile à fuites pastel sous un volet et un en-tête translucides, thème clair par défaut, anciens utilitaires remappés (r37) | 2026-12-04 | fcbfcf9 | [261204-lof-dashboard-verre-doux](./quick/261204-lof-dashboard-verre-doux/) |
| 261204-mfq | Recette « Verre doux » sur CVs, missions et positionnement : toile visible, alertes et colonnes givrées, champs et éditeurs en bg-field, puces de filtre et onglets en pilules, restes violets et ambre retirés (r38) | 2026-12-04 | fc4dda2 | [261204-mfq-pages-verre-doux](./quick/261204-mfq-pages-verre-doux/) |
| 261204-mmk | Recette « Verre doux » sur réglages et administration : PageHeader et panneaux, chiffres clés de l'admin en KpiCard, couleurs héritées retirées, Button danger pour les confirmations de suppression (r39) | 2026-12-04 | b9f7905 | [261204-mmk-reglages-verre-doux](./quick/261204-mmk-reglages-verre-doux/) |
| 261204-p2s | Landing « Vos données » : en-têtes produit pour les cartes rôles et suppression (plus de vide sous le texte) | 2026-12-04 | d0d51ea | [261204-p2s-faits-cartes-vides](./quick/261204-p2s-faits-cartes-vides/) |
| 261204-p7d | Landing : retirer la carte flottante « Extraction 5/5 » du héros | 2026-12-04 | 8645286 | [261204-p7d-heros-sans-carte-extraction](./quick/261204-p7d-heros-sans-carte-extraction/) |
| 261204-p92 | Landing : retirer le bandeau « Bientôt » du héros | 2026-12-04 | 6a4ae67 | [261204-p92-heros-sans-bandeau-bientot](./quick/261204-p92-heros-sans-bandeau-bientot/) |
| 261204-pej | Landing : aperçus fidèles à l'app (héros, suivi, bento, visite, Bientôt, Vos données) avec les vrais composants | 2026-12-04 | 347ce4f | [261204-pej-apercus-fideles](./quick/261204-pej-apercus-fideles/) |
| 261204-qjc | Landing : tuile « Pondération du matching » à la place de la charte (bento) | 2026-12-04 | 40bfd84 | [261204-qjc-tuile-ponderation](./quick/261204-qjc-tuile-ponderation/) |
| 261204-qr0 | Landing : composants clairs forcés, héros élargi ; palette tonale des statuts (app et landing) | 2026-12-04 | c0e8e54 | [261204-qr0-clair-hero-palette](./quick/261204-qr0-clair-hero-palette/) |
| 261208-x5w | Tableau de bord : « À reprendre » avec les CV à relire en tête, pipeline en barre empilée lié à `/cvs?status=`, compétences lisibles, scores en CSS, « Temps passé » à part, une seule pilule azur, mesures en mono + unité en sans | 2026-12-09 | e510c04 | [261208-x5w-tableau-de-bord-utile-le-matin](./quick/261208-x5w-tableau-de-bord-utile-le-matin/) |

## Session continuity

**Last session:** 2026-11-24T14:34:58Z
**Stopped at:** Phase 9 arrêtée avant 09-04 — v1.3 parké (quick 261124-lfg)
**Resume file:** None

**Next step:** aucun jalon actif — définir le prochain jalon (`/gsd:new-milestone`) ou traiter des quick tasks sur le périmètre CV + positionnement. Ne plus lancer `/gsd:execute-phase 9`.
