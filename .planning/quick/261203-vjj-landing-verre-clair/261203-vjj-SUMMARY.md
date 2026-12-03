---
phase: quick
plan: 261203-vjj
status: complete
date: 2026-12-03
---

# Quick 261203-vjj — « Verre doux » : thème clair, azur primaire, foncé secondaire, UI glassy

Référence : page Dribbble « Retainable » donnée par l'utilisateur (page lavande claire, fuites pastel, panneaux translucides, pilules sombres brillantes, bento pastel, mot-symbole géant).

## Fait

- `app/landing.css` : jetons gris lavande + encres violacées ; `--panel-top`, `--panel-inner`, `--panel-shadow` (recette de panneau partagée : `.eg-glass`, `.eg-glass--azur`, `.eg-trust`, `.eg-frost`, tuiles) ; `--pill-azur*` et `--pill-dark*` (pilules brillantes ; `.eg-btn--light` et la pilule de nav en sombre) ; `.eg-btn--quiet` et la puce du héros en blanc givré ; nav en pilule dès le haut ; fuites pastel en `.eg-landing::before` (une couche absolue, pas de `background-attachment: fixed`) ; héros centré au bureau (colonne flex, fenêtre 58rem, `flex: none` sur le cadre) ; décor du héros, scope blanc et scope bleu nuit supprimés ; mot-symbole géant au pied.
- `components/landing/bento/bento.css` : tuiles teintées (`--tile-tint`), plus de tuile nuit.
- `components/landing/landing.tsx` : fond du héros retiré, bloc `.eg-foot__mark`.
- `components/auth/auth-screen.tsx` : palette Clerk accordée.
- `DESIGN.md` : direction, jetons, historique (7).

## Vérifié

- `tsc`, ESLint : OK.
- Chrome 1800 × 987 : héros (fenêtre large à 928 px, démo jouée : satellites, 2/3 relus), bento, fiabilité, bientôt, final, pied ; `/sign-in`.
- Contraste sur le papier : h1 12.2, lead / nav / puce 5.95, pilule azur ≥ 4.6, pilule sombre 14.5. Un seul `backdrop-filter` (nav).
- Non vérifié : téléphone.

## Correctif dans la foulée — défilement

Première version des fuites de lumière : une seule couche absolue de la hauteur de la page (≈ 9 000 px) avec cinq dégradés radiaux ; mesure : 100 frames sur 261 au-dessus de 33 ms (Chrome rastérise ces dégradés tuile par tuile au défilement). Remplacée par quatre couches bornées (haut de page, pied, droite de la visite, gauche de « Bientôt ») ; dernière ombre des panneaux ramenée de 80 px à 48 px de flou. Mesure après : 600 frames, p99 10 ms, 0 frame > 33 ms, sur deux passes.

## Suite r24 (2026-12-04) — `/hallmark` : « adoucis les bordures et les ombres, accentue l'effet glassy »

`--panel-shadow` refait : fil blanc en haut (0,85), petite bordure blanche intérieure (0,45), filet d'ombre 1 px (0,05), **sur-bordure** de 3–4 px en blanc translucide (0,38, `--panel-ring`), ombres longues abaissées (0,11). Même anneau sur la pilule azur, la pilule sombre, la puce givrée et le bouton discret ; `--glass-edge`, `--glass-line-strong` abaissés. Vérifié au zoom : nav, puce, pilules, fenêtre du héros et satellites, tuiles du bento.

## Suite r25 (2026-12-04) — « applique la même sur l'interface du héros ; améliore les couleurs dans les interfaces, le gris, c'est très fade »

Jetons d'interface teintés (paper-3 / paper-4 / bar-fill / glass-backing / inset / quiet), lavis de statut plus saturés, `--glass-line-strong` teinté ; `.eg-ctl` (Valider / Écarter) et `.eg-quote__full` en recette givrée (fil blanc, anneau `--panel-ring`) ; bouton principal inactif en teinte d'accent ; anneau de score en `--color-accent` sur piste azur pâle. Vérifié au zoom : fenêtre du héros (large), fenêtre de la visite, tuiles du bento. Les mêmes classes servant partout, la visite et le bento en profitent.

## Suite r26 (2026-12-04) — « l'after se trouve dans esx-cv par exemple »

Les `::after` / `::before` de levée des scènes (`.esx-cv`, `.esx-ghost`, `.esr-row`) et les jetons d'ombre du kit stageshow (`--ss-shadow-satellite|float|card|lift|hero`, noir translucide par défaut) passent sur deux nouveaux jetons de la page : `--panel-shadow-sm` (fil blanc, bordure blanche, filet, anneau 3 px, ombre courte) et `--panel-lift` (anneau + ombre lavande). Le filet inséré en double sur les satellites est retiré. `.ese-photo::after` : fondu au pied seulement. Vérifié au zoom : scène 1 (carte CV levée), scène e-mail.

## Suite r27 (2026-12-04) — « les 2 éléments flottants du héros aussi, et ils sont très mal placés »

`.eg-float` : fond blanc translucide en dégradé, rayon panneau, `--panel-shadow-sm` (plus de bordure grise ni d'ombre grise). Placement ≥ 84rem : carte CV à gauche (`top: 6.5rem`, `translate(calc(-100% + 1.25rem), 0)`), carte e-mail à droite (`top: 62%`, `translate(calc(100% - 1.25rem), 0)`), les deux dans la marge de la fenêtre ; vérification JS à 1800 px : aucune intersection avec un bouton, un texte ou le SVG du score. Sous 84rem : coins gauches comme avant (pas de place à côté de la fenêtre). Variables `--float-x` / `--float-y` pour l'état caché.
