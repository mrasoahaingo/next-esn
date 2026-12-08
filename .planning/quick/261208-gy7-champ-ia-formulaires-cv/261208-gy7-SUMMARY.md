---
phase: quick
plan: 261208-gy7
status: complete
date: 2026-12-08
commits: [22f5c87, d36795c]
---

# Quick 261208-gy7 — Champ IA / original et formulaires du CV : résumé

- **Version IA visible** : le contrôle prend `field-ai` (utilitaire de `globals.css` : voile azur 8 % sur le blanc du champ, filet azur au repos ; le filet `ring` reprend au focus). Bande dessous : « ✦ Version IA · corrigée / reformulée (· retouchée) » ou « Version d'origine (· retouchée) », et la bascule « Original | IA » (`components/ui/toggle-group.tsx`, ajouté via shadcn ; la CLI importait `cn` depuis un paquet npm homonyme, corrigé et paquet retiré). Le store garde deux emplacements par champ : basculer range le texte courant dans le côté quitté.
- **Statuts au champ, plus de toasts** : « Correction en cours… » (spinner, `aria-busy`, bouton renommé), « Aucune faute trouvée. », « … impossible : <cause> · Réessayer », « Texte modifié entre-temps : proposition ignorée ». Causes lisibles (session expirée, erreur HTTP).
- **Formulaires** : en-tête d'expérience = bouton de dépliage (chevron qui tourne, 200 ms) ; « Poste actuel » (Switch) : l'activer vide la date de fin (le PDF affiche « Present »), Fin désactivée, alerte si une date de fin contredit le poste actuel ; curseur posé dans l'expérience, la mission ou la formation ajoutée ; `autoComplete="off"` (sinon le navigateur proposait les coordonnées du recruteur), `type="tel"` ; mises à jour de missions immuables (l'objet du store était muté) ; dépliant monté à l'ouverture (la piste du curseur de marge, mesurée masquée, était pleine).
- **Accessibilité / mobile** : barre de l'éditeur Markdown nommée + `aria-pressed` ; libellés masqués des compétences qui faisaient déborder la page de 40 px à 375 px ; curseur de marge qui débordait du panneau.
- DESIGN.md § L'état de l'IA : règle du champ retouché par l'IA.

Vérifié sur un aperçu temporaire (supprimé) : clair et « Nuit », 1450 et 375 px (plus de débordement), états IA, original, attente et échec réels (l'API refuse sans session). tsc, ESLint (un avertissement préexistant dans `lib/queries/templates.ts`), Vitest 405/405. **Non vérifié** : la vraie page `/review/[id]` connectée et un appel IA réussi. L'erreur d'hydratation de l'overlay Next en dev est celle déjà diagnostiquée (outillage dev de Next 16.1.6, 261207-tod).
