---
phase: quick
plan: 261207-uox
status: complete
date: 2026-12-07
commits: [c61cb56]
---

# Quick 261207-uox — Reflet sur « Voir comment ça marche » : résumé

« Voir comment ça marche » (héros) passe de `HeroQuiet` (MagneticButton : le bouton suivait le pointeur) à `HoverBorderGradient`, comme « Essayer sur vos CV » : un reflet fait le tour du liseré (6 s par tour), un halo azur se fond dessous au survol ou au focus. Sur la pilule blanche le reflet est teinté azur (`.eg-glint--quiet`, `app/landing.css`) : blanc, il ne s'y voyait pas. `HeroQuiet` et l'import de `MagneticButton` sont retirés d'`ace.tsx` (le composant reste dans components/ui).

Vérifié : type-check et lint (seuls restent deux avertissements préexistants de `landing.tsx`, `Image` et `PHOTOS` inutilisés) ; captures à 0, 1,5 et 3 s (le reflet azur fait le tour) et au survol (halo) ; page immobile, pas de hausse des recalculs de style par seconde au héros (les deux reflets tiennent dans le même recalcul par image).

Les deux reflets tournent en phase ; un décalage d'un demi-tour est possible si l'ensemble paraît trop mécanique.
