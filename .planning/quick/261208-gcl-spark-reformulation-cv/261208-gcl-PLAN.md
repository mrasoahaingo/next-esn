---
quick_id: 261208-gcl
mode: quick
description: Boutons spark dans le formulaire du CV extrait pour corriger ou reformuler un texte, avec restauration de l'original
---

# Quick 261208-gcl : spark « Corriger / Reformuler » sur les textes du CV extrait

## Objectif

Sur la page de relecture du CV (`/review/[id]`), chaque texte rédigé extrait du CV porte un bouton spark (icône `Sparkles`) qui ouvre un menu :
- **Corriger** : orthographe, grammaire, ponctuation, sans changer le sens ni la longueur ;
- **Reformuler** : formulation plus claire et professionnelle, sans ajouter ni retirer d'information ;
- **Restaurer l'original** : remet le texte tel qu'il était avant la première intervention de l'IA sur ce champ.

Champs couverts (textes rédigés ; les noms propres, contacts, dates et domaines ne le sont pas) :
titre du consultant, résumé (Markdown), poste de chaque expérience, chaque mission, intitulé de chaque diplôme.

## Décisions

- **Original** : mémorisé côté client dans un store zustand (`lib/stores/cv-text-originals.store.ts`), clé = chemin du champ (`summary`, `personalInfo.title`, `experiences.2.description.1`…). On garde la PREMIÈRE valeur (le texte extrait), même après plusieurs reformulations. Pas d'écriture dans `extracted_data` : ce JSON part dans les prompts de positionnement. Le store est remis à zéro au changement de CV et à la ré-extraction ; supprimer ou ajouter une expérience / formation / mission efface les originaux de la section (les index décalent).
- **Bouton restaurer** visible à côté du spark tant que l'original diffère du texte courant ; aussi dans le menu.
- **Pas de doublon** : bouton désactivé + spinner pendant l'appel. **Pas d'écrasement** : si le texte a changé pendant l'appel, la proposition est ignorée avec un toast. Erreur → toast.
- **Backend** : `POST /api/candidates/[id]/rewrite-text` (org vérifiée), `generateObject` `{ text }`, tâche LLM `cv.text.rewrite` résolue via `resolveLlmTask` (prompt système en base, consigne et type de champ dans le message utilisateur), journal `logAiUsage` (operation `generation`). Migration idempotente qui seed la tâche sur `openai/gpt-6-luna`.

## Tâches

### 1. Service, route API, tâche LLM
- files: `lib/llm/task-keys.ts`, `lib/services/cv-text-rewrite.service.ts` (+ test), `app/api/candidates/[id]/rewrite-text/route.ts`, `supabase/migrations/<ts>_cv_text_rewrite_task.sql`
- action: schéma d'entrée zod (mode, kind, text ≤ 8000), builder du message utilisateur, nettoyage de la sortie (trim, guillemets englobants) ; route ; seed.
- verify: `npx vitest run lib/services/cv-text-rewrite.service.test.ts`, `npx tsc --noEmit`
- done: la route renvoie `{ text }` pour un candidat de l'org.

### 2. Store des originaux + composant `AiTextAssist` + hook
- files: `lib/stores/cv-text-originals.store.ts` (+ test), `lib/queries/candidates.ts` (`useRewriteCvText`), `app/review/components/AiTextAssist.tsx`
- verify: test du store (garde le premier original, clear, clearPrefix, reset).

### 3. Branchement dans le formulaire
- files: `PersonalInfo.tsx`, `Summary.tsx`, `Experiences.tsx`, `Education.tsx`, `app/review/[id]/page.tsx`
- action: spark dans la ligne du libellé (champs à libellé), à côté de la croix pour les missions ; reset du store au changement de CV / ré-extraction ; clearPrefix aux ajouts/suppressions.
- verify: `npx tsc --noEmit`, `npx eslint` sur les fichiers touchés, `npx vitest run`.
