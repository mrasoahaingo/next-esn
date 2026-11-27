---
phase: quick
plan: 261127-ksq
type: execute
wave: 1
depends_on: []
autonomous: true
requirements: [QUICK-261127-ksq]
files_modified:
  - components/landing/hero/hero-stage.tsx
  - components/landing/hero/hero-stage.css
  - components/landing/hero/REHEARSAL.md
  - components/landing/bento/landing-bento.tsx
  - components/landing/bento/bento-tiles.tsx
  - components/landing/bento/bento.css
  - components/landing/bento/REHEARSAL.md
  - components/landing/landing.tsx
  - app/landing.css
  - .hallmark/log.json
must_haves:
  truths:
    - "Au bureau (≥ 64rem), le héros montre la fenêtre de relecture avec deux cartes satellites à cheval sur son bord bas : à gauche « Extraction 5/5 · Validé · CV_Camille_Durand.pdf » présente dès la première image, à droite « E-mail à Camille · brouillon » avec la question « Disponible au 6 janvier ? » qui arrive au temps « clarifier » (sa cause : la question ajoutée à l'e-mail)"
    - "Derrière la fenêtre, deux vues empilées dépassent par le haut (barres de titre « Mission · Tech lead Java, assureur » et « Fiche · Camille Durand »), plus petites et plus sombres à chaque rang ; elles ne portent aucun bouton"
    - "Le pied de la fenêtre et les satellites restent lisibles : le masque du plan ne fond plus que les 30 derniers % et le voile flou du bas est réduit ; sous 64rem rien de nouveau n'apparaît (poster inchangé)"
    - "Une section « eg-bento » est posée entre le héros et la visite : cinq tuiles (une héroïne 2/3 + une statistique 1/3, puis trois tuiles égales), chacune avec sa propre Stage à l'échelle 1:1 qui joue une fois à l'apparition, décalée de 100 ms en ordre de lecture, poster = état final ; sous 40rem les tuiles s'empilent"
    - "Les tuiles ne disent que des faits du code : paliers des points clés (indispensable / attendu / souhaité, lib/schema.ts jobPostingRequirementTierSchema), statut fort / partiel / manquant (relevance), confiance faible / moyenne / élevée (matchScoreConfidence), 4 niveaux (seniority bands), couleurs + logo du gabarit (templateConfigSchema), deux e-mails (client, candidat ou consultant), suivi par étapes (extraction, analyse, rédaction) ; aucun chiffre d'usage, aucune preuve sociale, aucun prix"
    - "Aucune chaîne réelle n'est répétée entre les tuiles ni avec la visite (profil fictif différent : Inès Moreau, Data engineer, 77/100) ; chrome de fenêtre au plus une fois dans la grille"
    - "Couleurs et polices uniquement par jetons (.eg et --ss-*), transform/opacity seuls en mouvement, prefers-reduced-motion respecté (poster), aucun hover-scale, aucune transition: all"
  artifacts:
    - path: "components/landing/bento/landing-bento.tsx"
      provides: "La section bento : titre, sous-titre, grille de cinq tuiles"
      exports: ["LandingBento"]
    - path: "components/landing/bento/bento-tiles.tsx"
      provides: "Cinq tuiles : ScoreTile (héroïne), LevelsTile (stat), BrandTile, MailsTile (diagramme), TrackTile (stepper)"
    - path: "components/landing/hero/hero-stage.tsx"
      provides: "Deux satellites et la pile derrière la fenêtre"
  key_links:
    - from: "components/landing/landing.tsx"
      to: "components/landing/bento/landing-bento.tsx"
      via: "<LandingBento /> entre la section héros et #fonctionnement"
    - from: "components/landing/hero/hero-stage.tsx"
      to: "components/landing/hero-review.tsx"
      via: "api.current?.decide('dispo','kept') déclenche s.mail=true (satellite droit)"
---

<objective>
Landing Esneo : (1) héros façon fivemetrics — deux satellites à cheval sur la fenêtre HeroReview et une pile de vues derrière ; (2) section bento animée sous le héros, une mini-scène DOM par fonctionnalité, qui joue à l'apparition.

Purpose: appliquer l'ADN relevé par `hallmark study` du 2026-11-27 (fivemetrics.io primaire ; stripe pour le bento) : de vrais éléments produit en DOM, animés à l'entrée, satellites à cheval sur la fenêtre, UI animée aussi sous le héros.
Output: héros recomposé, nouvelle section bento, REHEARSAL.md des deux, log Hallmark.
</objective>

<context>
@components/landing/landing.tsx
@components/landing/hero/hero-stage.tsx
@components/landing/hero/hero-stage.css
@components/landing/hero/REHEARSAL.md
@components/landing/stage/stage.css (jetons --ss-* mappés sur .eg)
@components/landing/stage/kit.ts (ré-exports du kit stageshow)
@app/landing.css (jetons .eg, .eg-hero, .eg-float, .eg-h2, .eg-sub, .eg-wrap)
@~/.claude/skills/stageshow/references/bento.md, framing.md, motion.md, craft.md
</context>

<tasks>

<task type="auto">
  <name>Task 1 : héros — pile derrière, deux satellites à cheval</name>
  <files>components/landing/hero/hero-stage.tsx, components/landing/hero/hero-stage.css, app/landing.css, components/landing/hero/REHEARSAL.md</files>
  <action>
  - État de scène : `{ sat: boolean; mail: boolean }`. Poster : les deux à true. Satellite gauche (`.eg-float--cv`) : affiché dès l'ouverture (data-in dès `live`), contenu inchangé. Satellite droit (`.eg-float--mail`) : `a.put({ mail: true })` juste après `api.current?.decide('dispo','kept')` (temps « clarifier »), contenu « E-mail à Camille · brouillon » / « Disponible au 6 janvier ? » / étiquette « À relire ». Le temps « satellite » final devient une tenue (wait) sans nouvel objet.
  - Pile : deux `div.eg-stack` (aria-hidden) rendus avant la fenêtre, chacune une barre de titre seule (texte + point), `position:absolute`, `top:-14px`/`-28px`, `scale(.94)`/`(.88)`, `opacity .55`/`.3`, z-index sous la fenêtre, matière `--glass-fill-solid`, filet `--glass-line-strong`, rayon fenêtre. Sous 64rem : `display:none`.
  - Satellites : `position:absolute` dans `.ss-stage` (`overflow: visible` sur `.eg-ss-hero .ss-stage`), gauche `left:-7rem; bottom:1.25rem`, droite `right:-6.5rem; bottom:3.5rem`, largeur ≈ 18.75rem / 17rem, `--ss-shadow-satellite`, transition opacity/transform (entrée depuis +18px), `will-change: transform`. Ils chevauchent la barre de pied (statut + « Générer »), jamais les lignes relues ni les boutons Valider/Écarter.
  - Lisibilité du pied : `.eg-hero__live` mask-image `#000 0 → #000 68% → transparent 100%`, `--tilt-move: -9%, 14%` ; `.eg-hero__haze` height 30 %, flous 3 px / 12 px.
  - Garder : plan incliné, mesure `data-ss-tilt`, arrêt au premier appui, lecture unique, poster SSR.
  - REHEARSAL.md du héros : r19, ce qui change, ce qui n'est pas vérifié.
  </action>
  <verify>`npx tsc --noEmit` propre ; film 1440 `--states` et `--gate` : satellites visibles, aucun chevauchement avec les boutons ; film 390 : poster inchangé.</verify>
  <done>Deux satellites et la pile en place au bureau, poster téléphone inchangé, gate sans ligne de `framing` nouvelle.</done>
</task>

<task type="auto">
  <name>Task 2 : section bento animée</name>
  <files>components/landing/bento/landing-bento.tsx, components/landing/bento/bento-tiles.tsx, components/landing/bento/bento.css, components/landing/landing.tsx, components/landing/bento/REHEARSAL.md</files>
  <action>
  - `LandingBento` : `<section id="produit" class="eg-bento">` avec `.eg-wrap`, `h2.eg-h2` « Le dossier entier, sans ressaisie. » (≤ 50 car.), `p.eg-sub` une phrase, grille `.eg-bento__grid` (layout « hero and strip » : 2/3 + 1/3, puis 3 égales ; 2 colonnes entre 40 et 64rem ; 1 colonne sous 40rem). Tuiles : une famille (rayon fenêtre, filet verre, fond paper-2, padding 1.5rem, copie en haut : lead gras + suite grise, 17–20 px), image en bas, débord autorisé sur le bord bas/droit.
  - Chaque tuile mesure sa fente (ResizeObserver) et monte une `Stage` à cette largeur, hauteur fixe, `play="once"`, `poster`, `theme="dark"`, classe `eg-ss` (jetons), script qui attend `LEAD + i*100ms` avant son premier temps.
  - Tuiles (une seule chose chacune, 3–7 chaînes) :
    1. ScoreTile (héroïne, 2 col., sans chrome de fenêtre) : « Points clés » — 3 lignes « Spark et Scala » [Indispensable], « Airflow » [Attendu], « Anglais courant » [Souhaité] ; par ligne 3 carrés de statut qui s'allument (fort/partiel/manquant via --ss-success/--ss-warning/--ss-danger) ; à droite grand `Count` « 77 » « /100 » qui roule après la dernière ligne, puis `Badge` « Confiance moyenne ». Copie : **Un score qui dit pourquoi.** Chaque point clé pèse selon son palier ; le CV est cité derrière.
    2. LevelsTile (stat) : lead « Le niveau attendu, sur », nombre `Count` 0→4 + « niveaux » sur une ligne (nowrap), label « junior, confirmé, senior, expert ou lead, lu dans la fiche et dans le CV. »
    3. BrandTile (objet) : feuille claire (`--color-sheet`) avec bandeau d'en-tête, tuile logo, barres ; rangée de 4 pastilles : la sélection glisse de l'azur à la couleur de l'organisation, le bandeau prend la couleur, le logo apparaît. Copie : **À votre charte.** Couleurs et logo de votre organisation sur chaque dossier.
    4. MailsTile (diagramme) : carte « CV adapté » à gauche, deux `Connector` (route step) qui se dessinent vers « Client » et « Consultant », chacun reçoit un `Badge` « Brouillon ». Copie : **Deux e-mails, rien d'envoyé.** Un pour le client, un pour la personne ; vous relisez.
    5. TrackTile (composant) : trois étapes `Check` « Extraction », « Analyse », « Rédaction » ; la 2e passe de pending à faite, la 3e démarre puis finit, `Badge` « Prêt à relire » roule à la fin. Copie : **Chaque traitement dit où il en est.** Et le bouton reste bloqué tant que ça tourne.
  - Insertion dans landing.tsx après `</section>` du héros, avant `#fonctionnement`.
  - Mettre à jour `.hallmark/log.json` (entrée en tête : macrostructure Workbench + Bento strip, theme studied-DNA fivemetrics, enrichment Tier A stageshow) et la bande de commentaires de `app/landing.css` (r19).
  </action>
  <verify>`npx tsc --noEmit` et `npx eslint components/landing` propres ; film `--gate` sur `.eg-bento` à 1440 et 390 ; chaque tuile lisible à 320–390 (type ≥ 10 px), aucune chaîne dupliquée.</verify>
  <done>Section visible sous le héros, cinq scènes qui jouent une fois à l'apparition, poster correct en mouvement réduit, gate passée.</done>
</task>

</tasks>

<verification>
- `npx tsc --noEmit`, `npx eslint components/landing app/landing.css`-adjacent, `npm test` inchangé.
- Films dans le scratchpad (states, gate à 1440 et 390) relus à l'œil ; faits de chaque tuile tracés vers lib/schema.ts.
</verification>

<success_criteria>
Les deux chantiers demandés (héros à satellites + pile ; bento animé) sont visibles sur / au bureau et au téléphone, sans régression du poster ni du CLS, et les REHEARSAL.md disent ce qui n'a pas été vérifié.
</success_criteria>
