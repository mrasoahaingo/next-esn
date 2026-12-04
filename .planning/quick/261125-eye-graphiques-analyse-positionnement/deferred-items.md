# Deferred items — quick 261125-eye

Découvert pendant l'exécution, hors périmètre du plan (règle de frontière de périmètre : on ne corrige que ce que la tâche a causé).

## `npm run lint` sort en erreur sur des fichiers d'outillage, pas sur l'app

- `npm run lint` renvoie 932 problèmes (426 erreurs, 506 avertissements), **tous préexistants** : les erreurs sont dans `.claude/get-shit-done/bin/*.cjs` (gsd-tools, init, verify…), `.cursor/get-shit-done/bin/*.cjs`, `.claude/hooks/*` et `.taste-skill/chrome-check/**/*.js` (code tiers compilé). ESLint flat config (`eslint.config.mjs`) ne les ignore pas.
- Côté app, seulement 4 avertissements préexistants : `components/template-list-sidebar.tsx:34` et `lib/queries/templates.ts:65` (`orgId` inutilisé), `workflows/extract-cv.ts:9` (`logAiUsage` inutilisé), `app/.well-known/workflow/v1/flow/route.js:2` (directive eslint-disable inutile, fichier généré et gitignoré).
- Les quatre fichiers touchés par ce plan passent `npx eslint` sans aucun problème (`ESLint: No issues found`).
- Piste : ajouter `.claude/**`, `.cursor/**`, `.taste-skill/**` aux `ignores` de `eslint.config.mjs` pour que `npm run lint` redevienne un signal fiable. À faire dans une quick task dédiée.
