---
phase: quick
plan: 261127-ksq
status: complete
date: 2026-11-27
commits: [34243f3, ce8003d]
---

# Quick 261127-ksq : héros à satellites et pile, bento animé sous le héros

Exécuté dans la session principale (contexte Hallmark study + stageshow nécessaire), pas par un gsd-executor séparé ; commits atomiques et notes de répétition quand même.

## Fait

1. **Héros** (`components/landing/hero/`) : derrière la fenêtre de relecture, deux vues empilées dépassent par le haut (mission, fiche) ; devant, deux cartes à cheval sur ses coins : « Extraction 5/5 · Validé · CV_Camille_Durand.pdf » (haut-gauche, dès la première image) et « E‑mail à Camille · Brouillon · Disponible au 6 janvier ? » (bas-gauche, arrive au temps `clarifier`, quand la question est ajoutée). Feuille `.eg-hero__sheet` à la hauteur de la fenêtre pour ancrer les coins ; boîte du plan étendue pour que le masque ne rogne plus ce qui dépasse ; masque et voile flou allégés. Bureau (64rem) seulement, poster téléphone inchangé.
2. **Bento « Produit »** (`components/landing/bento/`, section `#produit` entre le héros et la visite) : cinq tuiles, une Stage fluide par tuile (hauteur fixe en CSS, CLS 0), jouées une fois à l'apparition avec 100 ms de décalage : score pondéré par palier (héroïne), « 4 niveaux » (statistique), charte (couleur et logo), deux e-mails (diagramme à connecteurs), suivi par étape. Faits tracés vers `lib/schema.ts` ; profil fictif propre (Inès Moreau, 77/100).
3. `.hallmark/log.json` et en-tête de `app/landing.css` : r19 ; REHEARSAL.md du héros (r19) et du bento.

## Suite (r20, même jour)

Après avoir vu le résultat, l'utilisateur a demandé d'abandonner le plan incliné en gardant du flou en dessous : fenêtre à plat, marges du héros d'origine, bande floue du bas à 24 % (3 px / 12 px). Pile et cartes inchangées.

## Vérifié

- `tsc --noEmit`, ESLint (landing), vitest 370/370.
- Captures à 1440, 1100, 1024, 390 et poster mouvement réduit (scratchpad de la session) ; `--gate` stageshow à 1440 sur le héros et le bento, lignes expliquées dans les REHEARSAL.md (défilement du film, retour au départ sous fondu, lignes anciennes de la fenêtre).

## Non vérifié / à suivre

- Navigateur réel à vitesse réelle, Safari, Firefox ; 768 px ; lecture tuile par tuile en défilant à la main.
- Côté produit (dashboard), la lecture « points clés par palier avec carré de statut » promise par la tuile Score existe dans la relecture du positionnement (matching readout, quick 261125-g9f) ; rien de nouveau à y porter pour cette tâche.
