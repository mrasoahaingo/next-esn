---
phase: quick
plan: 261204-p7d
status: complete
commit: 8645286
---

# Quick 261204-p7d — Résumé

- La carte « Extraction 5/5 · Validé · CV_Camille_Durand.pdf » ne s'affiche plus à côté de la fenêtre du héros. Le script de la scène n'a plus d'état `sat` ; la carte « E‑mail à Camille · Brouillon » arrive toujours au temps « À clarifier ».
- Styles morts retirés (`.eg-float--cv`, `.eg-float__live`, `.eg-float__ok`, `@keyframes eg-live`) ; commentaires mis à jour (hero-stage.tsx, hero-stage.css, journal de landing.css).
- Contrôle : iframe 1440 px sur :3100, aucune `.eg-float--cv`, une `.eg-float--mail`, pas de défilement horizontal. ESLint et tsc propres.
- Non mis à jour : `components/landing/hero/REHEARSAL.md` décrit encore l'ancienne chorégraphie avec la carte du CV.
