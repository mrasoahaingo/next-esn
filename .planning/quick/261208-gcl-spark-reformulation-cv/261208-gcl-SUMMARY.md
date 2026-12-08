---
phase: quick
plan: 261208-gcl
status: complete
date: 2026-12-08
commits: [971fe9b, 97def6d, 346f326]
---

# Quick 261208-gcl — Spark « Corriger / Reformuler » sur le CV extrait : résumé

Sur `/review/[id]`, le titre du consultant, le résumé, le poste et chaque mission des expériences, et l'intitulé de chaque diplôme portent un bouton spark (`AiTextAssist`). Son menu propose **Corriger l'orthographe**, **Reformuler** et, une fois le champ retravaillé, **Restaurer l'original** ; un bouton « restaurer » (flèche retour) apparaît aussi à côté du spark tant que le texte diffère de l'original.

- **Backend** : `POST /api/candidates/[id]/rewrite-text` (org vérifiée, zod, `generateObject` `{ text }`, sortie nettoyée des guillemets / délimiteurs), tâche `cv.text.rewrite` via `resolveLlmTask`, journal `logAiUsage` (`generation`, branche `mode:kind`). Rien n'est écrit sur le candidat : le texte remplace la valeur du formulaire, l'utilisateur sauvegarde comme d'habitude.
- **Original** : store zustand de session (`lib/stores/cv-text-originals.store.ts`), clé = chemin du champ, première valeur gardée (plusieurs reformulations ramènent toujours au texte d'avant l'IA). Hors de `extracted_data`, qui part dans les prompts de positionnement. Remis à zéro au changement de CV et à la ré-extraction ; une insertion ou suppression d'expérience, de formation ou de mission efface les originaux de la section (index décalés).
- **Fiabilité** : bouton désactivé avec spinner pendant l'appel (pas de doublon) ; si le texte a bougé pendant l'appel, la proposition est ignorée (toast) ; erreur → toast avec le message. La réponse s'applique avec le `onChange` le plus récent (pas d'état périmé).
- **Portée** : `CvTextAssistProvider` n'enveloppe que le formulaire de relecture ; le CV adapté du positionnement, qui réutilise les mêmes sections, n'a pas les sparks.
- **Migration** `20261208114908_cv_text_rewrite_task.sql` (ON CONFLICT DO NOTHING, modèle gpt-6-luna) : à appliquer pour rendre le prompt éditable dans l'admin. En attendant, `resolveLlmTask` retombe sur `CV_TEXT_REWRITE_DEFAULT_SYSTEM_PROMPT` (gpt-6-luna par défaut) ; un test garde les deux textes alignés. Le test de la migration gpt-6-luna exige désormais qu'aucune migration postérieure ne cite un autre modèle (au lieu d'exiger qu'elle soit la dernière).

Vérifié : `tsc --noEmit`, ESLint sur les fichiers touchés, Vitest 399/399 (nouveaux tests : schéma d'entrée, message utilisateur, nettoyage de sortie, store). **Non vérifié** : rendu et appel réel dans le navigateur (pas de session Clerk ni de clé gateway en dev).
