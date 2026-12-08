# Roadmap: Next-ESN

## Milestones

- ✅ **v1.0 AI Workflow Reliability** — Phases 1–2 (shipped 2026-03-26)
- ⏸ **v1.1 Réactivité, flux & résilience** — Phases 3–5 (partial — Phase 3 complete, Phases 4–5 not started)
- ⏸ **v1.2 Multi-langue** — Phases 6–8 (parked 2026-07-03 — Phase 6 shipped, Phases 7–8 documented in `.planning/milestones/v1.2-ROADMAP.md`)
- ⏸ **v1.3 Prospection** — Phases 9–14 (parked 2026-11-24 — Phase 9 arrêtée avant 09-04 (3/4 plans), code retiré du produit ; détails dans `.planning/milestones/v1.3-ROADMAP.md`)
- 🚧 **v1.4 Positionnement prouvé** — Phases 15–18 (lot 1 du cadrage du 2026-12-08 : la fiabilité de l'analyse ; lot 2 : l'écran « Registre » ; lot 3 : la fiche client, puis la solidité du barème et le barème ajustable)

> **Note:** v1.2 is parked — Phase 6 (DB + Schema Foundation) was shipped; the bulk of language detection and label wiring was covered by quick tasks (see STATE.md). Phases 7–8 remain documented in `.planning/milestones/v1.2-ROADMAP.md` for future resumption.

> **Note :** v1.3 est parké — la prospection et le radar sont retirés du produit (quick `261124-lfg`) et seront retravaillés plus tard ; le produit se recentre sur la gestion des CV et le positionnement CV ↔ missions. Une migration `*_drop_radar.sql` existe dans le dépôt mais n'est **PAS** appliquée en prod (en attente d'accord explicite de l'utilisateur). Phases 9–14 documentées dans `.planning/milestones/v1.3-ROADMAP.md`.

## Phases

<details>
<summary>✅ v1.0 AI Workflow Reliability (Phases 1–2) — SHIPPED 2026-03-26</summary>

- [x] **Phase 1: Server Contract & Core UI Reliability** (2/2 plans) — completed 2026-03-26
- [x] **Phase 2: Sub-Step Progress & Step Error Attribution** (3/3 plans) — completed 2026-03-26

Archive: `.planning/milestones/v1.0-ROADMAP.md`

</details>

<details>
<summary>⏸ v1.1 Réactivité, flux & résilience (Phases 3–5) — PARTIAL</summary>

- [x] **Phase 3: Positioning Mission Upload & Inline Status** (2/2 plans) — FLOW-01, FLOW-02, FLOW-03 — completed 2026-03-26
- [ ] **Phase 4: Realtime & Generation Freshness** — LAT-01, LAT-02 — parked
- [ ] **Phase 5: Partial Failure & Targeted Retry** — RES-01, RES-02 — parked

</details>

<details>
<summary>⏸ v1.2 Multi-langue (Phases 6–8) — PARKED 2026-07-03</summary>

- [x] **Phase 6: DB + Schema Foundation** — LANG-05, PROMPT-02 (completed 2026-06-04)
- [ ] **Phase 7: Workflow Detection + Prompt Injection** — LANG-01, LANG-02, AI-01..06, PROMPT-01 — parked
- [ ] **Phase 8: PDF Wiring + Manual Override UI** — LANG-03, LANG-04, PDF-01, PDF-02 — parked

Archive: `.planning/milestones/v1.2-ROADMAP.md`

</details>

<details>
<summary>⏸ v1.3 Prospection (Phases 9–14) — PARKED 2026-11-24</summary>

- [ ] **Phase 9: DB + Schema Foundation + Proxycurl Audit** — SIG-04, CONT-04, CONT-05 — 3/4 plans — arrêtée avant 09-04 (migration prospection jamais appliquée ; code retiré du produit)
- [ ] **Phase 10: First Collector + Deterministic Scoring + Cron Infrastructure** — SIG-02, SCOR-01, SCOR-02, AUTO-05, AUTO-06 — parked
- [ ] **Phase 11: Additional Collectors + SIREN Reconciliation** — SIG-01, SIG-03, SIG-06 — parked
- [ ] **Phase 12: LLM Score Synthesis** — SCOR-03, SCOR-04, SIG-05 — parked
- [ ] **Phase 13: Contact Enrichment (Heat-Gated)** — CONT-01, CONT-02, CONT-03 — parked
- [ ] **Phase 14: Automation UI + Company List + Actions** — AUTO-01, AUTO-02, AUTO-03, AUTO-04, LIST-01, LIST-02, LIST-03 — parked

Archive: `.planning/milestones/v1.3-ROADMAP.md`

</details>

### 🚧 v1.4 Positionnement prouvé (Phase 15)

- [x] **Phase 15: Positionnement prouvé** — PROOF-01, PROOF-02, PROOF-03, PROOF-04 — 3/3 plans — completed 2026-12-08 (vérifiée sur une vraie analyse et une vraie génération)
- [x] **Phase 16: Registre du matching** — lot 2 : la lecture du matching par critère, corrigeable par le recruteur — 1/1 plan — completed 2026-12-08
- [x] **Phase 17: Fiche de synthèse client** — lot 3 : une fiche PDF, exigences face aux preuves, à joindre au CV — 1/1 plan — completed 2026-12-08
- [x] **Phase 18: Barème solide et corrigeable** — lot 3 : la solidité du barème, le message au client, le barème ajustable sans nouvelle analyse — 1/1 plan — completed 2026-12-08

## Phase Details

### Phase 3: Positioning Mission Upload & Inline Status

**Goal**: Depuis `/review/[id]/positioning`, ajout / upload d'une mission sans quitter la page ; état d'analyse visible sur place ; CTA positionnement uniquement quand l'analyse mission est OK côté serveur.

**Depends on**: v1.0 (contrats workflow + UI fiabilisés)

**Requirements**: FLOW-01, FLOW-02, FLOW-03

**Success criteria** (observables utilisateur):

1. Après upload / création de mission depuis cet écran, l'URL reste la page de positionnement du candidat (sauf action utilisateur explicite ailleurs).
2. La mission concernée montre un état « analyse en cours » puis « prête » ou « erreur » de façon lisible sans ouvrir une autre page.
3. Le bouton ou lien de positionnement pour cette mission est désactivé ou absent tant que l'analyse n'a pas réussi ; il s'active automatiquement quand le statut serveur le permet.

**Plans**: 2 plans

Plans:

- [x] `03-01-PLAN.md` — FLOW-01 : audit navigation hub positionnement (pas de redirection obligatoire vers `/positions/[id]`) + commentaire d'invariant
- [x] `03-02-PLAN.md` — FLOW-02 + FLOW-03 : `useMission` sélection, bloc inline analyse (`WorkflowStepList`), gating CTA « Analyser le matching » + `aria-describedby`

**UI hint**: yes

### Phase 15: Positionnement prouvé

**Goal:** Un positionnement ne dit que ce que le CV prouve. Le score se calcule sur le barème de la mission, chaque verdict porte une citation que le code a retrouvée dans le CV, une compétence seulement listée ne vaut pas une compétence pratiquée, et le CV retravaillé ne contient aucun mot absent du CV d'origine.
**Requirements**: PROOF-01 (score calculé sur le barème), PROOF-02 (citations vérifiées par le code), PROOF-03 (mentionné contre pratiqué), PROOF-04 (CV retravaillé contrôlé sans ajout)
**Depends on:** aucune phase ouverte (s'appuie sur le barème de mission et la branche « compétences » existants)
**Success Criteria** (what must be TRUE):

1. Quand la mission a un barème exploitable, `matchScore` est la somme pondérée des verdicts par critère, calculée par le code ; l'analyse dit quelle méthode a produit le score.
2. Aucune citation affichée ou comptée n'est absente du CV (ou des réponses du recruteur) : une citation introuvable est remplacée par le passage réel le plus proche, ou rejetée, et un verdict sans preuve ne rapporte aucun point.
3. Une preuve trouvée seulement dans la liste de compétences, le résumé ou la formation vaut « mentionné » et rapporte moitié moins qu'une preuve tirée d'une expérience, sauf pour les critères de contrainte.
4. Le CV retravaillé enregistré est identique au CV d'origine hors mise en gras ; l'écran indique le nombre de passages en gras et les écarts avec le CV d'origine.
5. Une analyse sans barème, ou dont le modèle n'a pas couvert le barème, garde le score du modèle et le dit : aucune régression sur les anciens positionnements.

**Plans:** 3 plans

Plans:

- [x] `15-01-PLAN.md` — Fonctions pures et tests : corpus du CV et vérification des citations, nature de la preuve, score sur barème, intégrité du CV retravaillé ; champs ajoutés au schéma d'analyse
- [x] `15-02-PLAN.md` — Branchement dans les workflows d'analyse et de génération
- [x] `15-03-PLAN.md` — Affichage minimal : méthode du score, état des citations, intégrité du CV retravaillé

### Phase 16: Registre du matching

**Goal:** À l'étape 1, un positionnement dont le score est calculé montre ce score comme une addition : chaque critère de la mission avec son exigence, sa preuve dans le CV, son verdict et ses points ; le recruteur corrige un verdict et le score suit.
**Depends on:** Phase 15
**Success Criteria** (what must be TRUE):

1. En méthode `rubric`, l'étape 1 affiche le tableau des critères en pleine largeur ; sinon l'écran d'avant est inchangé.
2. Corriger un verdict recalcule les points, le score et la décision, et l'enregistre dans l'analyse.
3. La ligne dépliée montre la citation, son origine, ce qu'elle vaut et ses lignes voisines dans l'expérience.
4. Le prototype `app/prototypes/` est supprimé et `lib/config/app-routes.test.ts` repasse.

**Plans:** 1 plan

Plans:

- [x] `16-01-PLAN.md` — Le Registre à l'étape 1

### Phase 17: Fiche de synthèse client

**Goal:** Un positionnement dont le score est calculé produit une fiche d'une page, en PDF, pour le client : chaque critère de la mission, ce que le CV montre avec sa citation, et ce qui reste à confirmer. Sans appel au modèle, sans score.
**Depends on:** Phases 15 et 16
**Success Criteria** (what must be TRUE):

1. La fiche liste tous les critères du barème avec un statut et, quand elle existe, la citation vérifiée du CV.
2. Elle suit les corrections du recruteur et ne contient ni score ni points.
3. Elle se télécharge depuis le Registre, aux couleurs de l'organisation.
4. Un positionnement sans barème calculé ne produit pas de fiche et le dit.

**Plans:** 1 plan

Plans:

- [x] `17-01-PLAN.md` — La fiche de synthèse client en PDF

### Phase 18: Barème solide et corrigeable

**Goal:** Le recruteur sait quand le barème d'une mission ne permet pas un score fiable, a sous la main le message à envoyer au client, et peut ajuster le niveau d'exigence et le poids des critères : les positionnements sont recalculés sans appel au modèle.
**Depends on:** Phases 15 et 16
**Success Criteria** (what must be TRUE):

1. Chaque mission analysée dit si son barème est solide, à consolider ou trop pauvre, avec la raison et ce qu'il y a à faire.
2. Les questions pour le client se copient en un message prêt à envoyer.
3. Le recruteur change le niveau d'exigence et les points d'un critère ; les scores des positionnements de la mission suivent, verdicts et corrections gardés.
4. Le positionnement rappelle la solidité du barème quand elle n'est pas « solide ».

**Plans:** 1 plan

Plans:

- [x] `18-01-PLAN.md` — Solidité du barème, questions au client, barème ajustable

---

## Progress

| Phase | Milestone | Plans complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1–2 | v1.0 | 5/5 | Complete | 2026-03-26 |
| 3 | v1.1 | 2/2 | Complete | 2026-03-26 |
| 4 | v1.1 | 0/TBD | Parked | — |
| 5 | v1.1 | 0/TBD | Parked | — |
| 6 | v1.2 | 3/3 | Complete | 2026-06-04 |
| 7 | v1.2 | 0/TBD | Parked | — |
| 8 | v1.2 | 0/TBD | Parked | — |
| 9 | v1.3 | 3/4 | Parked | — |
| 10 | v1.3 | 0/TBD | Parked | — |
| 11 | v1.3 | 0/TBD | Parked | — |
| 12 | v1.3 | 0/TBD | Parked | — |
| 13 | v1.3 | 0/TBD | Parked | — |
| 14 | v1.3 | 0/TBD | Parked | — |
| 15 | v1.4 | 3/3 | Complete | 2026-12-08 |
| 16 | v1.4 | 1/1 | Complete | 2026-12-08 |
| 17 | v1.4 | 1/1 | Complete | 2026-12-08 |
| 18 | v1.4 | 1/1 | Complete | 2026-12-08 |
