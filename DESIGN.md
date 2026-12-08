---
name: Esneo
description: IA de staffing pour ESN et cabinets — extraction de CV, analyse de mission, positionnement
direction: "Verre doux" (r23, 2026-12-03 ; « Azur plein » r20–r22, « Verre de nuit » jusqu'à r19)
colors:
  paper: "oklch(93.5% 0.009 295)"      # #ebeaf1 gris lavande clair, fuites pastel fixes (r23)
  paper-2: "oklch(98.5% 0.003 300)"    # #fbfbfd ; panneaux : blanc translucide en dégradé
  paper-3: "oklch(96% 0.005 300)"      # #f4f3f7
  paper-4: "oklch(90% 0.01 295)"       # #e0dfe8
  ink: "oklch(28% 0.05 290)"           # #332c4a gris profond violacé, jamais noir
  ink-2: "oklch(46% 0.03 290)"         # #5c5675
  muted: "oklch(57% 0.025 290)"        # #78728c
  rule-2: "oklch(80% 0.012 295)"       # #c5c2d0
  accent: "oklch(55% 0.2 264)"         # #3266e4 (azur de marque #3466e6)
  accent-hover: "oklch(50% 0.2 264)"   # #2456d3
  accent-text: "oklch(45% 0.19 264)"   # #2a55c8
  pill-azur: "oklch(60% 0.2 263) → oklch(50% 0.22 266)"  # pilule primaire brillante (blanc dessus ≥ 4,6:1)
  pill-dark: "oklch(36% 0.025 285) → oklch(19% 0.03 285)"  # pilule secondaire sombre brillante, halo azur
  focus: "oklch(55% 0.2 264)"          # #3266e4
  ok: "oklch(50% 0.14 158)"            # #1f8a57
  warn: "oklch(52% 0.13 70)"           # #9a6a12
  err: "oklch(52% 0.19 25)"            # #c3302a
typography:
  display:
    fontFamily: "Albert Sans"
    fontSize: "clamp(2rem, 10.3vw - 0.15rem, 4.75rem)"
    fontWeight: 600
    letterSpacing: "-0.03em"
  head:
    fontFamily: "Albert Sans"
    fontSize: "clamp(1.75rem, 1rem + 3.2vw, 3.5rem)"
    fontWeight: 600
  body:
    fontFamily: "Albert Sans"
    fontSize: "1rem – clamp(1.0625rem, 0.98rem + 0.35vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.6
  interface:
    fontFamily: "Geist"
    fontSize: "13–15px"
  data:
    fontFamily: "Geist Mono"
rounded:
  window: "22px"
  panel: "18px"
  control: "12px"
  sheet: "6px"
  pill: "999px"
---

# Design System: Esneo — pages publiques

Deux systèmes coexistent, **sur la même direction depuis r37** (2026-12-04). **L’UI produit** (tout ce qui est
derrière la connexion) a son propre système, « L’établi », décrit en seconde partie de ce document : jetons shadcn
de `app/globals.css`, qui portent depuis r37 la palette, la recette de panneau givré et les pilules de « Verre
doux » (les mêmes valeurs que `.eg`, sans partager une ligne de CSS). **Les pages publiques** (landing `/`,
`/sign-in`, `/sign-up`, 404) suivent la direction ci-dessous, entièrement sous la classe `.eg`
(`app/landing.css`). Rien n'en sort, sauf deux règles conditionnées par `:has(.eg)` (débordement horizontal coupé,
défilement doux sur la landing). Seul **le logo** est commun aux deux mondes (voir « Logo »).

## Historique

1. *Dossier* (papier, ruban rouge) : jugé trop administratif.
2. *Kinetic* (dégradé violet → magenta → ambre, capitales italiques) : générique.
3. *Deep Signal* (fond quasi noir, halo bleu, puces flottantes, illustration réseau) : non commité, copie locale
   dans `.media/wip-deep-signal/`. C'est le cliché « SaaS IA sombre » que la 5ᵉ direction évite.
4. *Le produit en action* (2026-11-11, commits `quick-261111-q9p`) : sur le modèle de la refonte
   `legal-advisor-juris-gps`. De vrais fragments de l'interface (`data-ui`) sur des photos éditoriales du monde
   des ESN ; le dossier de compétences comme forme de la page (onglets de dossier suspendu en `clip-path`) ;
   Hanken Grotesk ; graphite et blanc, azur seule couleur d'action. Jury 9.0 / 9.2 / 9.0. Remplacée le
   2026-11-12 ; ses fichiers ne sont plus importés (voir « Fichiers »).
5. **« Verre de nuit »** (2026-11-12, tâche GSD `261112-27s`, ce document) — direction jusqu'à r19.
6. **« Azur plein »** (2026-12-03, quick `261203-t14` puis `261203-uj1`) : l'utilisateur garde la structure et
   le mouvement de r19 (héros à satellites, bento, visite stageshow) mais juge le sombre « IA slop » (aurore
   violette, grille au sol). Trois thèmes clairs essayés en live (`lin`, `azur-nuit`, `azur-plein`) ; retenu
   **azur plein** : page gris-beige clair, héros dans l'azur (texte blanc, fenêtre claire posée dessus), **bleu
   nuit** en couleur secondaire par blocs (bande fiabilité arrondie en retrait, final, tuile « 4 niveaux »).
   Références : fivemetrics.io (héros coloré pleine largeur, page claire dessous) et une page Behance (Roomify :
   page claire, bloc noir arrondi, bleu vif). Le verre reste, en blanc ; les jetons `.eg` sont les seuls changés.
   **r21** (même jour, `/impeccable`, retour « ça ne rend pas bien, le scroll n'est pas fluide ») : au bureau le héros
   prend la hauteur de la fenêtre et de ses satellites (plus de vide de 100svh sous la fenêtre) ; le sol en
   perspective, l'aurore animée, le zoom d'entrée du fond et les deux bandes de flou pleine largeur du bas sont
   retirés (aplat azur, une lumière fixe, trame de points) ; les strips de la pile sont muets ; la fenêtre ne
   retient plus le défilement de la page.
   **r22** (même jour, `/design-taste-frontend` + `/impeccable`, retour « le scroll accroche encore sur le trackpad,
   la couleur est fade, les ombres dégueulasses, les bordures pas classe ») : plus aucun `backdrop-filter` sur les
   panneaux (la pilule de nav et le menu seulement), plus de reflet piloté par le défilement, plus d'ombre de 96 px :
   un filet d'un pixel, une ombre de contact et une ombre courte, azur profond sous la fenêtre du héros ; azur du
   héros plus riche en dégradé, sans grain blanc ; page en gris chaud plus propre, nuit plus bleue.
7. **« Verre doux »** (2026-12-03, quick `261203-vjj`, troisième retour du jour) : l'utilisateur veut « un thème
   clair avec le primary bleu azur et secondary foncé, et une UI glassy, skeumorphique, exactement comme »
   une page Dribbble (« Retainable » : page lavande claire, fuites de lumière pastel, panneaux blancs
   translucides à ombres douces, pilules sombres brillantes, bento pastel, mot-symbole géant au pied). Fait :
   page gris lavande avec cinq nappes pastel fixes en une couche absolue ; panneaux = blanc translucide en
   dégradé + liseré blanc intérieur + filet extérieur + ombres en couches (`--panel-shadow`) ; pilule azur
   brillante (primaire) et pilule sombre brillante à halo azur (secondaire : nav, final) ; héros centré, puce,
   titre, chapeau, pilules, puis la fenêtre produit centrée (58rem, mise en page large par container query) avec
   pile et satellites ; tuiles du bento teintées (azur, lilas, pêche, menthe, rose) ; fiabilité et final en
   panneaux givrés ; nav en pilule dès le haut ; mot-symbole géant fondu sous le pied. Toujours aucun
   `backdrop-filter` hors nav et menu.
   **r24** (2026-12-04, `/hallmark`, « adoucis les bordures et les ombres, accentue l'effet glassy avec une
   sur-bordure légère, une petite bordure blanche discrète ») : recette de panneau = fil blanc en haut, bordure
   blanche intérieure discrète (0,45), filet d'ombre d'un pixel (0,05), **sur-bordure** : anneau blanc translucide
   de 3–4 px (le bord givré), puis trois ombres longues et légères (0,11) ; même anneau sur les pilules et les
   puces ; filets et ombres partout abaissés.
   **r25** (2026-12-04, « applique la même sur l'interface du héros ; améliore les couleurs dans les interfaces,
   le gris, c'est très fade ») : les surfaces d'interface sont teintées azur-lavande (`paper-3` 96,5 % / 0.012 /
   275, `paper-4` 92,5 % / 0.022, barre, dos de la fenêtre, `inset`), jamais d'un gris neutre ; lavis de statut
   plus saturés (ok 0.075, warn 0.09, info 0.055, accent 0.06) ; les contrôles de la fenêtre (`.eg-ctl`) et la
   citation dépliée prennent la recette givrée (fil blanc, anneau de 2–3 px) ; bouton principal inactif en
   teinte d'accent plutôt qu'en gris ; anneau de score en azur plein sur une piste azur pâle.
   **r26** (même jour, « l'after se trouve dans esx-cv par exemple ») : les ombres des scènes stageshow venaient
   du kit (noir translucide, `--ss-shadow-*`) et des `::after` de levée (`.esx-cv`, `.esx-ghost`, `.esr-row`) ;
   mappées sur la recette givrée : `--panel-shadow-sm` (cartes et satellites) et `--panel-lift` (ombre qui
   s'allume quand une carte se soulève) ; voile laiteux de la photo de la scène e-mail ramené à un fondu au pied.
   **r27** (même jour, « les deux éléments flottants du héros aussi, et ils sont très mal placés ») : les satellites
   du héros prennent la recette givrée (`--panel-shadow-sm`, rayon panneau) et, à partir de 84rem, se placent un de
   chaque côté de la fenêtre, dans sa seule marge (1,25 rem dedans) : la carte du CV à gauche à la hauteur du
   nom, la carte de l'e-mail à droite à la hauteur du point « À clarifier » qui la cause ; aucun recouvrement
   d'un bouton ni d'un texte (vérifié par intersection des boîtes). Sous 84rem, à cheval sur les coins gauches
   comme avant.
   **r28** (2026-12-04, `/hallmark`, « j'ai installé le MCP de ui.aceternity.com, trouve des éléments à intégrer
   pour la rendre encore plus stylée ») : le registre `@aceternity` (shadcn, clé dans `ACETERNITY_API_KEY`) ;
   quatre composants installés puis réécrits sur les jetons, dans `components/ui/` : **glowing-effect** sur les
   cinq tuiles du bento (anneau de 2 px au bord intérieur, teinte de la tuile `--glow-*` avec un éclat blanc, ne
   s'allume qu'à l'approche du pointeur, angle animé par motion) ; **hover-border-gradient** sur la pilule primaire
   du héros (un glint blanc fait le tour du liseré de 3 px en 6 s, `@property --glint-angle`, masque content-box ⊕
   border-box ; halo azur au survol ou au focus) ; **wobble-card** sur les deux cartes « Bientôt » (la carte suit
   le pointeur, l'intérieur part en sens inverse et grandit de 3 %, motion values à ressort, `transform` seul) ;
   **pointer-highlight** sur « vous validez » du h2 fiabilité (cadre azur tracé une fois à l'apparition, curseur
   posé au coin : le geste du produit). Écartés : spotlight, fonds animés en continu, liquid-glass
   (backdrop-filter), text-generate / flip-words, témoignages et logos (pas de données). Rien en continu sur toute
   la page, aucun backdrop-filter ajouté, tout inerte en mouvement réduit. Dépendance `motion` 14.14.0.
   **r29** (même jour, « essaye d'utiliser le max de composants Aceternity ») : 25 composants `ui` de plus
   (29 au total), assemblés dans `components/landing/ace/ace.tsx` et habillés par `ace.css` sur les jetons.
   Carte : héros = sticky-banner (« Bientôt », s'efface au défilement ; retiré le 2026-12-04, il chargeait le
   haut du héros), liquid-glass + flip-words (puce : ESN /
   cabinets / chasseurs de têtes), hero-highlight (points suiveurs, « le dossier » surligné), text-generate-effect
   (chapeau), spotlight (une fois), magnetic-button (bouton secondaire) ; bande infinite-moving-cards des rubriques
   du schéma d'extraction (personalInfo, summary, experiences, education, skills, strengths) ; fiabilité =
   card-hover-effect (engagements), 3d-card (photo), background-gradient (fenêtre de suivi) ; données = tracing-beam
   + bento-grid + encrypted-text (titres), evervault-card « Privé », world-map (point sur Paris), tooltip-card
   (GPT-6 Luna) ; Bientôt = card-stack (prospects), typewriter-effect (question), meteors (carte Claude) ; final =
   aurora-background, cover (« vos propres CV »), moving-border (bouton) ; pied = floating-dock, sparkles.
   Écartés : grid (démo seule), compare (pas d'images), spotlight-new / dotted-glow / background-* / vortex /
   wavy (couches animées en continu sur de grandes surfaces), canvas-reveal, globe (three.js), liens externes
   (link-preview), formulaires sans backend, témoignages et logos (aucune donnée). Dérogations acceptées : des
   boucles continues bornées (glint, défilé, aurore sur la section finale, météores, étincelles du pied, halo de la
   fenêtre), un backdrop-filter sur la puce du héros (liquid-glass, Chromium ; verre simple ailleurs), quelques
   jumeaux hex des jetons là où un `var()` est impossible (SVG en data-URI, canvas, dotted-map). tsparticles en
   v3 (API attendue par sparkles/cover). Le héros sous 64rem grandit avec son contenu (un écran au moins).
   **r30** (même jour, « enlève tous les effets sur la section finale, et travaille les mini-interfaces animées
   avec stageshow ») : la section finale revient à r28 (aurora, cover, moving-border retirés) ; les deux cartes
   « Bientôt » deviennent des scènes stageshow (`components/landing/stage/prospect-stage.tsx`,
   `assistant-stage.tsx`, `soon.css`, note dans `stage/REHEARSAL.md`), à la place des pièces Aceternity
   card-stack, typewriter et meteors : la mini-interface d'une carte est une scène, pas un effet ; toutes les
   scènes de la page (héros, bento, visite, Bientôt) refilmées avec la gate de stageshow et corrigées (couches,
   filet plein du bouton inactif, hydratation d'EncryptedText). Prochaine étape demandée : **répercuter ces
   mini-interfaces dans le tableau de bord des CV et des missions** (voir « Des scènes à l'établi », plus bas).
   **r31** (même jour, « commence par la colonne d'état des CV ») : première scène reportée dans l'établi, la
   piste d'état des CV (`components/cvs/cv-step-track.tsx`, voir « Signes de vie » dans la seconde partie).
   **r32** (même jour, « continue avec la relecture point par point ») : deuxième scène reportée, les points de
   l'analyse du positionnement (`app/(app)/review/[id]/positioning/[positioningId]/components/SkillPoint.tsx`) : le
   tableau Compétence / Niveau / Commentaire devient une liste de points relus comme dans la fenêtre du héros :
   pastille, compétence, commentaire, **la citation du CV sur une ligne**, ouverte en entier sous le point avec
   le fichier d'origine et la note. Sans preuve (`NO_EVIDENCE`), le point le dit. Les décisions « Valider /
   Écarter » du héros ne sont pas reportées : elles seraient une fonctionnalité nouvelle (un modèle de décisions
   qui pèse sur la génération), hors du périmètre « fiabilisation » du projet ; à décider à part.
   **r33** (même jour, « continue avec les scores et le reclassement des missions ») : troisième scène reportée,
   la tuile « Score » et la scène 03 : une cellule de score commune (`components/app/score-value.tsx`, chiffre en
   mono coloré par `scoreTone()`, qui roule depuis 0 quand un score arrive et de l'ancien au nouveau quand il
   change, la fiabilité en un mot dessous quand on la connaît) dans la table des positionnements d'une mission, la
   liste des CV et le tableau de bord ; et dans la table d'une mission, les lignes glissent vers leur nouveau
   rang quand l'ordre change (`lib/hooks/useFlipRows.ts`, FLIP en `transform` seul, 220 ms). Rien en mouvement
   réduit ; pas de soulèvement ni d'ombre (l'établi n'en a pas).
   **r34** (même jour, « continue avec la zone de dépôt (visite 01) ») : quatrième scène reportée, la visite 01
   (golds `upload` et `loading`). La zone de dépôt (`components/dashboard/cv-dropzone.tsx`) a sa taille dès le
   départ : vide, c'est la carte pointillée « Déposez un CV, PDF ou Word » ; le fichier qui la survole l'allume ;
   déposé ou choisi, la même carte devient la ligne du fichier (icône, nom, taille) avec la jauge de l'envoi
   **réel** dessous (`useUploadCv` passe par `XMLHttpRequest` pour lire la progression : aucun chiffre inventé),
   puis « Création de la fiche… » jusqu'à l'ouverture de la fiche ; le bouton d'en-tête perd son spinner (le mot
   monte en fondu, une jauge fine en bas). Sur la fiche, une section en attente est un squelette à la géométrie
   de son contenu (`app/(app)/review/components/CvSectionSkeleton.tsx` : en-tête et libellés réels, barres à la
   hauteur du champ ou du texte qu'elles remplacent), la section résolue monte en fondu à sa place (220 ms), et
   les onglets portent le point d'état de la piste des CV (`components/app/step-dot.tsx`, partagé avec
   `CvStepTrack` : vide, anneau, coche) au lieu d'un point qui pulse ; leur compteur roule (`useRollingNumber`).
   Le vol du fichier depuis le CV papier n'est pas reporté : c'est une illustration, pas un geste du produit.
   **r35** (même jour, « continue avec l'analyse de mission (visite 02) ») : cinquième scène reportée, la visite
   02 (golds `choreography` et `loading`). Sur `/positions/[id]`, le tableau des points clés
   (`components/mission-job-analysis.tsx`) a sa géométrie dès le départ (en-tête réel, lignes en barres avec leur
   rang « #1 »… en mono, pastille vide à la place du palier) ; pendant le flux, chaque point qui arrive monte en
   fondu à sa place, sa pastille de palier (Bloquant / Indispensable / Important / Souhaitable, les mots de
   `mission-format.ts`) se pose un temps après son texte, et les lignes glissent vers leur rang quand les groupes
   se reclassent (`useFlipRows`, r33). La synthèse (`mission-synthesis-panel.tsx`) a ses sections dès le départ
   (niveau attendu, résumé, mots-clés, « À clarifier avec le client » marqué « ? » en mono) en squelettes à la
   géométrie de ce qui vient ; chacune se résout à sa place, et les listes obligatoires ne sont plus comblées
   pendant le flux (`use-mission-job-analysis.ts`). `RISE` et `Resolved` sont partagés
   (`components/app/resolved.tsx`). La demande du client annotée et sa ligne ne sont pas reportées : la fiche de
   poste est déjà à côté, en entier.
   **r36** (même jour, « continue avec le streaming des brouillons (visite 04) ») : sixième et dernière scène
   reportée, la visite 04 (gold `ai-chat`, `Stream`). Sur le positionnement, pendant la génération des e-mails,
   chaque brouillon en cours d'écriture (`EmailDraftStream`) a la géométrie de son éditeur : l'objet dans son
   champ, le corps dans sa boîte de 300 px ; « Rédaction du brouillon… » et trois lignes tiennent la boîte puis
   sortent entièrement (220 ms) avant le premier mot ; chaque mot entre en fondu à sa place (opacité, 350 ms,
   `draftParagraphs` ramène le HTML partiel à des paragraphes de mots clés par index : les mots déjà là ne
   bougent plus) ; la branche finie, l'éditeur TipTap reprend au même endroit, texte identique, préchargé pendant
   le flux. Jamais un fondu du texte complet. La photo du face-à-face et « Brouillon à relire » ne sont pas
   reportés : l'étape s'appelle déjà « E-mails à relire », et rien ne part seul.
   **r37** (même jour, quick `261204-lof`, « adapte le design du dashboard avec le design de la landing page ») :
   l'établi rejoint « Verre doux » par ses jetons, pas par ses compositions. `app/globals.css` : thème clair =
   page gris lavande (`paper` 93,5 % / 295), encres violacées, azur 55 % / 264, surfaces d'interface teintées
   (275), statuts de la landing, rayons 12 / 16 / 22 px ; thème sombre « Nuit » = la même recette sur la couleur
   secondaire (teinte 285, panneaux en blanc très translucide, pilule secondaire inversée en clair) ; **thème clair
   par défaut**. Trois briques : le panneau (`glass-card` = `--panel-shadow-sm` : fil blanc, bordure blanche
   intérieure, filet, sur-bordure de 3 px, ombres courtes ; `Panel`, `KpiCard`, squelette, zone de dépôt, alerte,
   et l'ancien `glass-panel` des pages réglages / admin remappé dessus), le bouton (`default` = pilule azur
   brillante, `secondary` = pilule sombre brillante, `outline` = puce givrée, rayon pilule, un pixel de levée au
   survol), la toile (`app-canvas` sur la coque : fond lavande et deux nappes pastel **bornées** qui ne défilent
   pas ; volet et en-tête translucides, les deux seuls `backdrop-filter` de l'app, comme la pilule de nav de la
   landing). Champs blancs translucides (`bg-field`), dialogues sur `popover` avec `--panel-shadow`, h1 de page en
   Albert Sans (`font-display`). Les compositions (établi, diptyques, tableaux, scènes r31–r36) ne changent pas.
   Contrôlé sur une page d'aperçu temporaire à 1440 et 390 px, clair et sombre.
   **r38** (même jour, quick `261204-mfq`, « applique la même recette aux pages CVs, missions et positionnement ») :
   les fonds de page opaques (`bg-shell`) des écrans CV, positionnement et mission sont retirés, la toile se voit ;
   alertes d'erreur sur `glass-card` ; recherche des barres d'outils en champ standard et puces de filtre givrées
   (`pill-quiet`, l'active en lavis azur) ; champs simulés, corps des éditeurs (e-mail, Markdown) et pastilles de
   compétences en `bg-field` (un `bg-background` y est désormais lavande : ne plus l'utiliser pour « blanc ») ;
   citation dépliée d'un point en puce givrée ; aperçu PDF dans un creux teinté (`bg-panel-soft`, coins du panneau
   respectés) ; dialogue de comparaison et historique des analyses sur la toile, colonnes en panneaux givrés ;
   restes violets et ambre (import de fiche de poste, info-bulle des modèles) passés à l'azur et à `warning`, plus
   aucun texte sous 0,75 rem dans ces pièces. Primitives : onglets en pilules (actif = puce givrée), interrupteur à
   pouce clair, info-bulle des graphiques, `Sheet` et volet mobile sur `popover`. Contrôlé sur une page d'aperçu
   temporaire (liste des CV, barres d'outils, points d'analyse, import de fiche), clair et sombre, à 1440 px.
   **r39** (même jour, quick `261204-mmk`, « applique la même recette aux pages réglages et administration ») :
   `/settings/profile`, `/settings/organization`, `/settings/team`, `/settings/team/skills` et `/admin` quittent
   l'ancien en-tête (carré d'icône lumineux, titre en dégradé) pour `PageHeader`, et leurs blocs faits main pour
   `Panel` (en-tête à icône, compteur, action à droite) : les sections du formulaire d'organisation, l'invitation,
   les membres et les invitations en attente, les deux tableaux des technos de l'équipe (membres en liste à
   initiales), l'organisation par organisation de l'admin. Les six tuiles colorées de l'admin deviennent des
   `KpiCard` en mono. Plus de neon, violet, ambre ni émeraude ; plus de texte sous 0,75 rem ; rôles en pastilles
   (support en azur, admin en surface teintée, membre neutre) ; modales des tâches LLM sur `popover` avec
   `--panel-shadow`. Nouveau : `Button` `danger`, pilule rouge pleine des confirmations de suppression (les six
   `AlertDialogAction` recolorées par `bg-destructive` gardaient le dégradé azur dessous), ombre en variable
   `--danger-shadow` : dans ce projet, `@variant dark (&.dark)` ne vise que l'élément porteur de `.dark`, donc
   **aucune classe `dark:` ne s'applique dans l'app** ; un réglage par thème passe par une variable de
   `globals.css`. Restent hors de cette passe : `/templates/[id]`, `/org-selection` et la modale d'accueil.

Entre 4 et 5, deux tours de maquettes GPT Image 2.6 (`docs/media/esneo/propositions/`, images dans
`.media/esneo/propositions/`), sans code :

- **Tour 1, rejeté par l'utilisateur avant le jury.**
  - *Le surligneur* : demande client et CV lus côte à côte, surligneur en main.
  - *Avant midi* : la page est la matinée où se gagne une demande client.
  - *Le vivier* : la planche-contact du vivier, réordonnée par chaque demande.
- **Tour 2, sur la consigne de l'utilisateur** : « verre façon iOS, backdrop, sombre d'abord, glow, sophistiqué,
  animé ; la paperasse à l'IA, le contact humain au chasseur de têtes ».
  - *Le flou se lève* : 8.6. Recommandée, la seule où le verre porte le message.
  - *La lampe* : 7.9. Hologrammes à liseré néon, risque de performance.
  - *La file de verre* : 7.6. *Deep Signal* passé au verre, sans humain.

  Aucune ne battait le site en ligne (9.1).

La 5ᵉ direction garde ce que le jury du tour 2 a retenu : le verre posé sur la paperasse et sur les gens, et la
carte de positionnement interactive de la 4ᵉ. Le titre de *flou* (« Moins de paperasse. Plus de face-à-face. »),
repris d'abord, a été remplacé en r10 à la demande de l'utilisateur par **« Vous choisissez le profil. Esneo fait
le dossier. »** : le partage des rôles en une phrase, que la démonstration du héros prouve aussitôt.

Construite avec Hallmark (macrostructure Workbench, registre atmosphérique « Lumen », nav N10, pied Ft1 jusqu’en r9), elle a été
itérée sur six tours de jury (r1 → r5 : 7.8 / 8.4 / 8.3 → 9.2 / 9.3 / 9.2). L'utilisateur l'a validée, puis elle a
remplacé `/` en r6, avec connexion, inscription et 404. En r10, le pied devient sobre. En r11, le héros est refait
avec tasteskill 2.5.1 (`design-taste-frontend`, tirage `hero: split`) : texte sur cinq colonnes, la fenêtre du
produit sur six, une carte plate dessous ; la photo du héros sort. En r12, la photo de La Défense revient en fond
plein cadre sous des voiles, la fenêtre redevient du verre. En r13, les quatre écrans de la visite deviennent des
scènes animées (skill stageshow), jouées une fois à l'entrée à l'écran.

## Thèse

**La page est une visite de l'outil.** Des fenêtres de verre posées sur la paperasse qu'elles remplacent (CV et
fiches de mission en feuilles éteintes) et sur les gens à qui elles rendent du temps (photos, personnes fictives).
Le verre n'est pas un décor : il est l'interface d'Esneo, et ce qu'on voit à travers est ce qu'elle libère.

**L'élément vivant.** Dans le héros, un positionnement tel que l'IA le propose (Camille Durand, tech lead Java,
84/100).

- Le visiteur valide ou écarte chaque point. Le score ne bouge pas, et une note dit pourquoi : il dépend des points
  clés de la fiche, pas des décisions de relecture.
- « Générer le CV adapté » reste inactif tant que tout n'est pas relu, puis pendant la génération.
- La fenêtre s'agrandit ensuite pour montrer le CV adapté et les deux e-mails.

C'est le contrat produit en un geste : l'IA propose, vous validez, pas de doublon, un statut toujours visible.

## Couleurs

> **r20 (2026-12-03) :** le tableau ci-dessous décrit « Verre de nuit » (r19). Les jetons en vigueur sont ceux du
> frontmatter : page gris-beige clair (`paper` 96 %), encres bleu-nuit, azur d'action inchangé, **héros en azur
> plein** (`--color-hero`, texte blanc, bouton principal inversé) et **bleu nuit** (`--color-night`) scopé sur
> `.eg-trust`, `.eg-glass--azur` et `.eg-tile--levels` avec un jeu complet de jetons sombres. Chaque bloc scopé
> redéclare `color: var(--color-ink)` : la couleur héritée est une valeur calculée. Pages connexion / inscription /
> 404 : même base, vitre blanche sur la photo, palette Clerk en sRGB clair (`components/auth/auth-screen.tsx`).
>
> **Palette tonale des statuts (2026-12-04, app et landing) :** jade (texte `47% 0.11 165`), ambre (texte
> `50% 0.12 55`), framboise (texte `50% 0.17 18`) ; l'azur reste l'info. Chaque couleur a quatre tons : texte (le
> jeton nu, ≥ 5,4:1 sur son fond), vif (`-vivid` / `-vivid` landing : point, jauge, barre ; jamais du texte), fond
> pastel (`-soft` / `-wash`) et filet (`-edge`). `StatusBadge` = texte + fond pastel + filet + point vif. L'ancien
> fond « /10 » du ton de texte tirait au gris-beige et l'orange (teinte 68, 50 %) au brun. Les pages `.eg`
> gardent les jetons clairs de l'app même sous `html.dark` (thème « Nuit » choisi dans l'app).


Graphite bleuté, élévation par la clarté (jamais par l'ombre seule). L'azur est à la fois la couleur d'action et
la couleur de la lumière (halos, verre teinté de l'action finale). Les jetons sont en OKLCH dans
`app/landing.css`.

| Jeton (`--color-*`) | Valeur | Rôle |
|---|---|---|
| `paper` → `paper-4` | 14 % → 27 % L, teinte 265 | fond, panneaux, surfaces surélevées |
| `ink` / `ink-2` / `muted` | 95,5 % / 83 % / 72 % L | texte, texte secondaire, mentions |
| `rule` / `rule-2` | 30 % / 38 % L | filets, bordures des champs |
| `accent` / `-hover` / `-press` | `oklch(55% 0.2 264)` / 50 % / 46 % | boutons pleins (texte blanc ≥ 4,8:1) |
| `accent-text`, `focus` | 79 % / 80 % L | liens azur sur fond sombre, anneau de focus |
| `ok` / `warn` / `err` / `info` (+ `-wash`, `-vivid`) | jade 165, ambre 55, framboise 18, bleu 262 (2026-12-04) | statuts Validé, À valider, Échec, À clarifier |
| `sheet`, `sheet-ink` | 62 % / 24 % L | papier sous le verre, éteint pour ne pas éblouir |
| `band`, `azur-1` / `azur-2` | 22 % L teinté ; 42 % → 27 % L | bande éclairée de la fiabilité ; verre azur de l'action finale |
| `halo-1` / `halo-2` | azur à 32 % / 22 % d'opacité | deux halos, ancrés au héros et à la bande éclairée |
| `veil`, `veil-mid`, `veil-soft` | paper à 92 / 62 / 22 % | voiles sous le texte posé sur photo |

Clerk ne lit pas l'OKLCH : `components/auth/auth-screen.tsx` en reprend les équivalents sRGB (même nom, même rôle).

## Typographie

- **Albert Sans** (`--font-albert`, `app/layout.tsx`) pour la voix de la page : titres en 600, romain, interlettrage
  −0,03 em, casse de phrase ; texte courant en 400. Titre du héros (tasteskill, `--ly-h1`) : 500, interligne 1,02, −0,03 em ; 40 px au
  téléphone, puis `clamp(2.5rem, 14.4cqi, 4.5rem)` réglé sur la largeur de sa colonne (environ 71 px à 1440 dans
  493 px), trois lignes au plus à toutes les largeurs. Échelle : `--text-h2`, `--text-step`, `--text-h3`, `--text-lg`, `--text-base`, `--text-sm`, `--text-xs`,
  `--text-2xs`.
- **Geist**, la police du produit, dans les fenêtres d'interface (`.eg-win`, `.eg-review`, `.eg-sheet`), à la
  vraie taille de l'app (13–15 px).
- **Geist Mono** pour les données seulement (compteur « 0/3 relus », durées).
- Pas d'italique dans les titres, pas de serif (choix de l'utilisateur), pas de capitales espacées en surtitre.

## Composition

Conteneur `--page-max` 76rem, marges `--gutter` `clamp(1rem, 4vw, 3rem)`, espacement sur une base de 4 pt
(`--space-3xs` → `--space-4xl`). Points de rupture : 40rem (tablette), 60rem (bureau, et seuil du flou).

| Section | Composition |
|---|---|
| Nav (N10) | barre transparente qui devient une pilule de verre flottante au défilement (classe `is-floating`) ; sur téléphone, « Créer un compte » et un bouton menu ouvrant une feuille de verre sur un voile |
| Héros | tasteskill 2.5.1, `hero: split` (tirage `deal.mjs --type software --has ui,photo`). Exactement le premier écran (`100svh`, 120 / 64 px de marge ; 96 / 24 au téléphone). Fond (r12, sans personne depuis le 2026-11-13) : la photo de La Défense à l'heure bleue, bureau vide (`hero-vide.webp`) bord à bord, `img.layer` sous le contenu (`next/image` `fill`, préchargée, `sizes` réglé sur le rapport d'aspect pour ne jamais l'agrandir), cadrée pour que la ville passe derrière le texte ; assombrie par les voiles de la direction : dense sous le texte (`--color-veil`, puis `--color-veil-mid`, `--color-veil-soft` vers la droite ; presque uniforme au téléphone), la lumière azur du haut, et un fondu vers `--color-paper` sur les 8 derniers rem. Texte du héros à 4,84:1 au moins sur le pire pixel, à toutes les largeurs. À partir de 64rem, grille de 12 colonnes (24 px) sur la ligne de la page : texte sur cinq (annonce de 14 px à y 120 « Logiciel de positionnement pour ESN et cabinets de recrutement », h1 16 px dessous, chapeau 20/30 sur trois lignes au plus et 42ch, « Essayer sur vos CV » et « Voir comment ça marche » à 44 px, « Sans carte bancaire. ») ; la fenêtre de positionnement, seule boîte, dans un cadre de six colonnes à partir de la colonne 7 (596 × 716 à x 732, y 120), sans fond ni filet, rayon sur les quatre coins, finissant sur la ligne de droite ; depuis r12, la fenêtre est du verre (remplissage 0,74, flou 20 px, arête spéculaire ; opaque sous 60rem et en transparence réduite) posé sur la photo de fond ; dessous, une seule carte plate et opaque de 300 px, 24 px en retrait du coin bas-gauche du cadre, « Extraction 5/5 · Validé · CV_Camille_Durand.pdf », son point respire toutes les 2,4 s ; elle ne couvre jamais la fenêtre. À 1440 × 900 la fenêtre tient entière en relecture ; quand elle dépasse (documents, 1280, 1024, tablette, téléphone), elle défile dans le cadre, barre d'action collée au bas à partir de 640 px. Sous 1024 px, le texte puis le cadre dans ce qui reste (240 px au moins), la carte retirée ; au téléphone, boutons empilés pleine largeur, la fenêtre recadrée se fond au bas du cadre. Aucune légende sur ni sous l'image (règle 1 du skill) : la mention IA reste dans la ligne du pied. Entrée une fois au chargement (`data-enter`, `html.m-enter`) |
| Visite (Workbench) | « Du CV reçu au positionnement prêt. » ; quatre écrans numérotés 01–04, reliés par un fil qui se remplit au défilement ; chaque écran est posé sur ce qu'il remplace (CV, fiche de mission, classement, photo du face-à-face). Depuis r13, chaque écran est une scène animée (`components/landing/stage/`, kit stageshow), « Rejouer » sur la ligne de la légende, à droite. Depuis r15, quatre compositions de `framing.md`, une par histoire : 01 fenêtres qui se chevauchent (le CV papier devant la fiche, sur sa barre latérale), 02 panneau sur le produit (la demande du client sur la marge de la fiche, une ligne neutre du passage au point), 03 gros plan (la fenêtre à 1,3 fois), 04 cartes empilées (le brouillon d'e-mail au-dessus de la photo du face-à-face) ; en compact, les papiers sont retirés. Hauteurs fixes : 496 / 424 / 440 / 500 px (352 / 352 / 344 / 500 en compact) |
| Fiabilité | bande éclairée : « L'IA propose, vous validez. », quatre engagements, et le tableau de suivi sur la photo du point staffing (« Réessayer » est cliquable) |
| Vos données | « Ce que deviennent vos CV. » : quatre faits vérifiés dans le code (espace par organisation, droits par rôle, chemin vers l'IA, suppression y compris le PDF d'origine), en quatre colonnes |
| Bientôt | deux vitres restées givrées sur une mini-interface éteinte : Prospection ; Claude branché sur Esneo via un connecteur (MCP) ; chacune marquée « Bientôt » |
| Questions | titre à gauche, accordéon à droite (empilés sur téléphone) |
| Action finale | verre teinté azur (opaque) : « Essayez Esneo sur vos propres CV. », la suite en clair, bouton clair, phrase sur l'usage des données |
| Pied | sobre : le logo à la taille de celui de la nav (lettres ≈ 120 px) et une ligne d'accroche ; les liens (Fonctionnement, Fiabilité, Vos données, Questions, Se connecter, Créer un compte) ; puis, sous un filet, la mention des photos IA et des exemples fictifs, et le copyright |
| Connexion / inscription | colonne du formulaire : titre « Se connecter » ou « Créer votre compte » (le seul h1 : 1,75rem au téléphone, 2rem au bureau), formulaire Clerk aligné à gauche jusqu'à « Secured by Clerk », sur un halo azur discret (hauteur réservée, CLS nul), puis la phrase sur les données. Téléphone : photo en bande de 9rem, marque en haut, la promesse réduite à une ligne discrète (`ink-2`, 400) sur le voile ; « Sans carte bancaire. » sous le titre de l'inscription ; légende IA sous le formulaire ; sur 375 × 667, le premier champ et « Continuer » sont visibles dès l'arrivée. Bureau ≥ 60rem : deux colonnes, photo pleine hauteur à gauche (marque en haut, légende en pastille à droite, vitre de 30rem en bas : promesse en 500, plus petite que le h1, et son chapeau), cadrée pour laisser voir le CV papier de la photo de connexion |
| 404 | page entière pour tout chemin inconnu (le middleware ne protège que les routes de l'app) ; téléphone : photo du couloir en tête, puis marque, « Cette page n'existe pas. », texte, « Retour à l'accueil » et « Se connecter » (« Ouvrir l'app » une fois connecté, même bascule que la landing) ; bureau : texte 5/12 à gauche, photo 7/12 à droite. Les voiles de la photo partent du papier plein (3rem) : aucune couture |

## Verre

Le verre a été demandé par l'utilisateur (dérogation explicite à l'interdit du genre). Ses règles :

- **Le flou seulement là où il réfracte quelque chose.** `.eg-glass` est par défaut un panneau opaque (arête
  spéculaire `inset`, reflet radial, ombre portée longue), sans `backdrop-filter`. Le flou n'existe qu'avec
  `.eg-glass--blur` (sur une feuille ou une photo : écrans 1, 2 et 4 de la visite, tableau de suivi) et
  `.eg-glass--photo` (fenêtre du héros sur sa photo de fond, vitre des pages d'authentification au bureau),
  **à partir de 60rem**. En dessous, les
  mêmes fenêtres sont opaques. L'écran 3 (classement) ne recouvre que le fond : il reste opaque partout.
- **Trois couches floutées au plus à l'écran**, rayon jamais animé : `--glass-blur` 24px, `--glass-blur-photo`
  20px, `--nav-blur` 22px, givre de « Bientôt » 4px. Saturation 165 %.
- **Où** : fenêtres produit, pilule de navigation et menu, vitres givrées de « Bientôt », vitre de la promesse
  (connexion, inscription, bureau seulement : au téléphone, la promesse se pose sur le voile de la bande photo).
  Ni cartes de contenu en verre, ni verre sur fond uni.
- **Reflet** : une bande claire masquée et inclinée (`skewX(-14deg)`) glisse sur la vitre pendant qu'elle traverse
  l'écran (`animation-timeline: view()`). Seulement à partir de 60rem, sans mouvement réduit, si le navigateur le
  permet, et toujours sous le contenu (il ne touche pas le contraste). Aucun reflet sur le verre azur.
- **Replis** : sans `backdrop-filter` (`@supports not`) ou avec `prefers-reduced-transparency: reduce`, tous les
  remplissages passent à leur version opaque (`--glass-fill-solid`, `--nav-fill-solid`, `--frost-fill-solid`) et
  le flou est retiré.
- **Contraste mesuré sur le pire pixel** derrière chaque texte posé sur du verre ou une photo (script Playwright :
  texte rendu transparent, capture, luminance maximale sous chaque ligne). Minimum r11 : 4,84:1 sur la landing
  (texte du héros 4,84:1, carte 11,7:1),
  9,3:1 sur la vitre des pages d'authentification, 7,7:1 pour leur légende, 9,9:1 pour la marque (flèche et
  logo, élément non textuel) sur la photo, grâce à un voile d'angle dédié.

## Mouvement

- **Signature** : la démonstration du héros. Les panneaux apparaissent en fondu ; la zone de travail glisse en
  hauteur (`transition: height`, dérogation acceptée, hauteur mesurée hors animation) quand les documents
  apparaissent.
- **Entrée du héros**, une fois au chargement (tasteskill, motion.md) : l'annonce et le h1 montent (700 ms), puis
  le chapeau, les boutons et la mention (12 px, 520 ms, en cascade de 60 ms) ; le cadre de la fenêtre se pose de
  0,98 à 1 en 900 ms sans jamais disparaître. Transform et opacité seulement ; sans script ou en mouvement réduit,
  le héros reste tel qu'écrit. Les boutons avancent d'un pixel au survol et s'enfoncent à l'appui (1 px, 0,985).
- Le fil de la visite se remplit au défilement (`animation-timeline: view()`, `scaleY`). Repli JavaScript qui écrit
  `--p` et n'écrit `data-state` que lorsqu'il change.
- Nav : morphose barre → pilule sur `transform` et `opacity` (520 ms, `--ease-out`). Menu : entrée 220 ms.
- **Scènes de la visite** (r13, `components/landing/stage/`, voir `REHEARSAL.md`) : chacune joue une fois quand
  elle entre à l'écran (IntersectionObserver du kit), garde son état final, se remet à son départ si on la quitte
  avant la fin, et se met en pause hors écran. Déjà à l'écran au chargement (lien direct, rechargement), son
  contenu sort en fondu, revient à l'ouverture et la scène joue ; sans réponse de l'observateur, le contenu
  reste visible. 01 : le PDF se pose dans la zone de dépôt, jauge d'envoi, rubriques
  résolues de haut en bas depuis un squelette, « Fiche prête à relire ». 02 : le niveau attendu change dans sa
  case, les points clés se résolvent par importance, leur niveau un temps après, puis « À clarifier ». 03 : les
  scores roulent un à un, puis les profils glissent à leur rang, « Confiance élevée ». 04 : l'e-mail vouvoyé
  s'écrit mot à mot, question de disponibilité, « Brouillon à relire ». r14 (relecture à froid) : en 01 le CV
  papier se soulève et son fichier descend se poser dans la zone de dépôt ; en 02 chaque passage de la demande
  du client se marque quand son point arrive ; en 03 le reclassement se fait une ligne à la fois, soulevée et
  passant devant (gold `reorder`) ; plus aucun fondu croisé de deux textes (Roll, ou sortie avant l'entrée) ;
  « Rejouer » et le lien direct font sortir le contenu en fondu puis rentrer l'ouverture, jamais de coupe. Opacité et transform seulement, rien ne se
  remet en page. Le poster (état final) est le rendu serveur, sans script et en mouvement réduit. « Rejouer »
  (44 px, nom accessible explicite) n'existe qu'après hydratation et disparaît en mouvement réduit. Rien n'est lié
  au défilement.
- **Aceternity sur les jetons** (r28, `components/ui/`) : lueur suiveuse sur le liseré des tuiles du bento
  (pointeur seulement, angle glissé en 1,4 s), glint de 6 s sur le liseré de la pilule primaire du héros (le seul
  mouvement continu, un élément de 200 px), parallaxe à ressort des cartes « Bientôt » (`transform` seul), cadre
  tracé une fois autour de « vous validez ». Tout inerte en mouvement réduit.
- **r29, le maximum Aceternity** (`components/landing/ace/`) : boucles continues bornées à leur élément (glint
  6 s, défilé des rubriques 80 s, aurore 60 s sur la section finale, météores 5–10 s dans une carte, étincelles du
  pied, halo de la fenêtre de suivi 5 s), effets au pointeur (points du héros, aimant, cartes à halo, photo 3D,
  dock, pastille « Privé », cache « vos propres CV ») et apparitions uniques (projecteur, chapeau mot à mot,
  surlignage du titre, titres déchiffrés, question tapée, fil lumineux au défilement de la section données).
  Toutes les boucles s'arrêtent en `prefers-reduced-motion: reduce` (ace.css).
- Durées : 120 / 220 / 420 / 520 / 900 ms ; courbes `--ease-out` `cubic-bezier(0.16, 1, 0.3, 1)`.
- `prefers-reduced-motion: reduce` : fondus de 150 ms au plus, pas de transformation, pas de
  reflet ni de fil animé, défilement instantané. Le contenu est intact.

## Logo

- **Le logo script d'origine d'Esneo**, inchangé : `components/esneo-full-logo.tsx` (tracé SVG, `viewBox` 2816 × 510,
  même géométrie que `public/esneo-full.svg`), en `currentColor`. Sur les pages publiques, il prend l'encre de la
  page (`--color-ink`, clair sur fond sombre) ; dans l'app, `text-foreground` (sombre en thème clair, clair en
  thème sombre).
- Sur les pages publiques, la classe `.eg-logo` (`app/landing.css`) le règle par sa hauteur (`--logo-h`) et rogne
  les marges latérales de la `viewBox` (le tracé occupe x 199,5 → 2606,7) pour que les lettres s'alignent sur la
  colonne : nav 1,5rem de haut (dans une pilule de 60 px) ; connexion et inscription 1,25rem au téléphone, 1,375rem
  au bureau, sur le voile d'angle de la photo (9,9:1 au moins sur le pixel le plus clair) ; 404 1,5rem ; pied
  1,625rem (lettres ≈ 120 px).
- Dans l'app, rien ne change : barre latérale 120 × 22 px, centré (`w-30`) ; sélection d'organisation 240 px.
- La carte de partage (`app/opengraph-image.tsx`) reprend le même tracé (`PATH_D`, exporté par le composant sans
  changer son rendu), rogné sur ses lettres.
- Historique : un mot-symbole typographique (Albert Sans 700 et pastille azur) a été essayé pendant cette
  direction, puis abandonné à la demande de l'utilisateur, qui garde son logo.

## Honnêteté

- Aucune preuve sociale, aucun logo client, aucun témoignage, aucun prix, aucun chiffre d'usage (`PRODUCT.md`).
- Candidats, consultants, missions et prospects affichés sont des exemples fictifs, et la page le dit (sous-titre
  de la visite, pied).
- Les photos sont générées par IA ; chacune porte sa légende (« Photographie générée par IA, personne(s)
  fictive(s) »).
- « Vos données » ne dit que ce que le code fait. Chaque fait est référencé en commentaire dans
  `components/landing/landing.tsx` : stockage privé, filtrage par organisation, rôles, GPT-6 Luna via la
  passerelle de Vercel (inférence UE, sans conservation), suppression de la fiche avec son PDF d'origine.
- Les fonctions à venir sont marquées « Bientôt », sous un givre, sans bouton. « Claude » est écrit en texte, sans
  logo.
- Une seule phrase sur les données, partout où l'on s'inscrit (sous le formulaire de connexion et d'inscription,
  et dans l'action finale) : « Vos CV ne sont confiés à des modèles d'IA tiers que pour l'extraction, l'analyse
  et la rédaction. »
- Les messages d'erreur de Clerk les plus vus sont réécrits en français courant (`components/root-providers.tsx`), par exemple :
  « Aucun compte n'utilise cette adresse. Vérifiez-la ou créez un compte. »

## Accessibilité

- **Rendu sans attendre Clerk** : la coque (`components/authenticated-shell.tsx`) rend les pages publiques
  (landing, connexion, inscription, 404) avant que Clerk soit chargé, côté serveur comme sans JavaScript. Sur la
  landing, la bascule déconnecté / connecté (`components/landing/auth-switch.tsx`) rend d'emblée la variante
  déconnectée et n'attend jamais `auth()` : la page reste statique. Le middleware ne protège que la liste explicite
  des routes de l'app (`lib/config/app-routes.ts`) et `/api` ; un chemin inconnu reçoit la vraie 404. Aucune
  frontière Suspense ne coiffe les pages publiques : le repli « Chargement… » vit dans le `loading.tsx` de chaque
  dossier de l'app (`components/route-loading.tsx`), plus à la racine.
- Un seul `h1` visible par page (sur les pages d'authentification, le titre de la colonne du formulaire ; celui de
  Clerk est masqué par `appearance.elements.header`). Lien d'évitement, régions nommées (« Connexion »,
  « Inscription », « Présentation d'Esneo »), une seule région `aria-live` dans la démonstration, `aria-pressed`
  sur Valider / Écarter, `aria-current` sur le profil ouvert du classement.
- Cibles de 44 px au moins : boutons, champs Clerk (`minHeight`), bouton œil, liens du pied de Clerk, liens de
  marque.
- Focus visible : anneau de 2 px `--color-focus`. Champs bordés sur leurs quatre côtés, rouge `--color-err` en
  erreur (l'anneau de focus passe aussi au rouge : un seul signal), message sous l'anneau. Après un envoi en erreur, le focus revient sur le champ fautif (son
  message est relié par `aria-describedby`) ; sinon, ou pour une alerte générale, le message passe par une région
  `polite` (`components/auth/auth-form-a11y.tsx`). Les libellés anglais du bouton œil sont traduits.
- Titres et descriptions propres à chaque page : « Se connecter · Esneo », « Créer votre compte · Esneo »,
  « Page introuvable · Esneo » (avec `noindex`) ; description par défaut alignée sur la landing (`app/layout.tsx`).
- Aucune règle CSS ne vise les classes de Clerk : tout passe par son apparence (sinon Clerk signale du « CSS
  structurel » fragile).
- Aucun débordement horizontal de 320 à 1280 px ; CLS hors interaction nul au téléphone comme au bureau, pages
  d'authentification comprises (hauteur du formulaire réservée). Les pages publiques défilent normalement (pas de
  défilement interne), pour que la barre d'adresse se replie au téléphone.

## Fichiers

| Rôle | Fichier |
|---|---|
| Styles et jetons (tampon Hallmark en tête) | `app/landing.css` |
| Landing | `components/landing/*` (`landing.tsx`, nav, héros interactif, fenêtres de la visite, FAQ) |
| Connexion, inscription | `components/auth/auth-screen.tsx` (coquille et apparence Clerk), `auth-brand-panel.tsx`, `auth-form-a11y.tsx` ; messages Clerk dans `components/root-providers.tsx` |
| Routes publiques et protégées | `lib/config/app-routes.ts` (middleware et coque), `middleware.ts`, `components/authenticated-shell.tsx` |
| 404 | `app/not-found.tsx` |
| Logo | `components/esneo-full-logo.tsx` (logo script d'origine), classe `.eg-logo` dans `app/landing.css` |
| Photos | `components/site/images.ts`, `public/media/esneo/` ; prompts dans `docs/media/esneo/` |
| Journal Hallmark | `.hallmark/log.json` |

L'ancien système des pages publiques (4ᵉ direction) a été supprimé : `components/marketing/landing.tsx`, les
composants de `components/site/` sauf `images.ts` et `fr.ts`, `app/esneo-site.css`, la police Hanken Grotesk et les
photos qui ne servaient plus (`bureau-hd`, `esplanade-hd`, `consultant-hd`, `dossier-anonyme`, `fin-ecran`,
`hero.webp`).


---

# Design System: Esneo — UI produit (« L'établi »)

Tout ce qui est derrière la connexion : tableau de bord, édition du CV, positionnement, puis, à leur tour, les
réglages, les modèles et l'administration. Ce système est **distinct** de « Verre de nuit » (pages publiques,
ci-dessus) : même logo, même azur d'action, mais ni verre, ni halo, ni photo. Il s'appuie sur les jetons shadcn de
`app/globals.css` (« Graphite Pro », thème clair et thème sombre, tous deux de premier rang).

Construit avec Hallmark, verbe `redesign`, flux multi-pages (2026-11-24) : **genre modern-minimal**, famille de
macrostructure **Workbench** pour les pages de l'app. Les trois premiers écrans refaits : `/dashboard`,
`/review/[id]`, `/review/[id]/positioning` et `/review/[id]/positioning/[positioningId]`. La règle de diversification
de Hallmark est **inversée** ici : les pages d'une même app partagent tout (thème, type, voix des boutons) et ne
varient que par la composition de leur établi.

## Des scènes à l'établi (r30, fait en r31–r36)

Décision utilisateur du 2026-12-04 : les mini-interfaces animées de la landing (scènes stageshow) sont
la référence visuelle que les écrans CV et missions du produit doivent rejoindre. Le passage se fait
composant par composant, sous le système de l'établi (jetons shadcn ; le verre n'est venu qu'en r37, par les jetons), en reprenant la
**composition, la hiérarchie et le mouvement** des scènes, pas leur décor :

| Scène (landing) | Ce qu'elle montre | Écran du produit | Composant à faire évoluer |
|---|---|---|---|
| Héros (`hero-review.tsx`) | la relecture point par point : puce de statut, citation du CV dépliable, Valider / Écarter, compteur « n/3 relus », bouton verrouillé tant que tout n'est pas relu | `/review/[id]/positioning/[positioningId]` | la liste des points du positionnement (`components/positioning/*`) : mêmes puces, même citation dépliée (`Collapse`), même pied avec compteur et bouton |
| Bento « Score » | points clés par palier (indispensable, attendu, souhaité), statut fort / partiel / manquant, score qui roule, confiance | tableau de bord `/dashboard` (ScoreDistributionChart, RecentPositionings) et `/positions/[id]` (MissionPositioningsTable) | une cellule « score + confiance » commune, le chiffre qui roule (`Count`) à l'arrivée des données |
| Bento « Suivi » et fenêtre de suivi (`status-window.tsx`) | Extraction, Analyse, Rédaction avec `Check` pending → fait, le libellé qui roule, « Réessayer » sur la ligne en échec | `/cvs` (CvsTable, CvPipeline) et `/dashboard` (ToReview) | la colonne d'état des CV : mêmes trois étapes nommées, même coche, le bouton Réessayer sur la ligne |
| Visite 01 (`extract-stage.tsx`) | le fichier déposé qui vole vers la zone, les rubriques qui se résolvent de haut en bas | `/cvs` (CvDropzone), `/review/[id]` | la zone de dépôt et le squelette de la fiche à la géométrie du contenu (gold `loading`) |
| Visite 02 (`mission-stage.tsx`) | niveau attendu dans sa case, points clés classés par importance, « À clarifier » | `/positions/[id]` (MissionJobAnalysis, JobDescriptionPanel) | l'analyse de la mission : paliers en pastilles, points qui se résolvent par importance |
| Visite 03 (`ranking-stage.tsx`) | profils reclassés une ligne à la fois, score roulant, citation sous la première place | `/positions/[id]` (MissionPositioningsTable) | le reclassement animé par transform au changement des scores |
| Visite 04 (`email-stage.tsx`) | l'e-mail qui s'écrit mot à mot, « Brouillon à relire » | `/review/[id]/positioning/[positioningId]` (e-mails) | le streaming des brouillons (`Stream`), jamais un fondu de texte complet |
| Bientôt « Prospection », « Assistant » | liste de prospects, fil d'assistant | hors périmètre (chantiers « Bientôt ») | aucun |

Fait : la colonne d'état des CV (r31, `CvStepTrack`) ; les points de l'analyse du positionnement (r32,
`SkillPoint`, sans les décisions Valider / Écarter : voir r31–r32 dans l'historique) ; les scores et le
reclassement (r33, `ScoreValue`, `useRollingNumber`, `useFlipRows`) ; la zone de dépôt et le squelette de la
fiche (r34, `CvDropzone`, `CvSectionSkeleton`, `StepDot`, `useUploadCv` avec progression) ; l'analyse de la
mission en paliers (r35, `KeyPointsSkeleton`, pastille de palier différée, `useFlipRows` sur les points,
sections de la synthèse à leur géométrie) ; le streaming des brouillons (r36, `EmailDraftStream`,
`draftParagraphs`). Les six scènes sont reportées ; restent les écarts notés scène par scène dans l'historique
(décisions Valider / Écarter, vol du fichier, demande annotée, photo du face-à-face).
Règles du report : les pièces du kit stageshow (`components/stageshow/kit`) ne vont **pas** dans l'app
(elles sont des illustrations) ; on reprend leurs recettes avec les composants shadcn de l'établi (`Collapse`
→ `Collapsible`, `Count`/`Roll` → une petite animation de texte maison en transform/opacity, `Check` →
l'icône d'état existante). Les mots, les paliers et les statuts viennent déjà du code (`lib/schema.ts`) :
rien à inventer. Ordre proposé : la colonne d'état des CV (le cœur de la valeur « feedback fiable »), puis
la relecture point par point, puis les scores et le reclassement des missions.

## Thèse

**L'écran est un établi.** Le document au centre (le CV, la fiche de mission, le positionnement), les outils autour,
et l'état du travail de l'IA toujours au même endroit : sous le titre. Une seule action principale par écran.
Rien ne brille, rien ne flotte : l'interface se tait pour que le dossier parle.

La valeur du produit (« l'utilisateur a toujours un feedback clair et fiable quand l'IA travaille ») se lit dans la
forme : la zone d'état est fixe, les étapes sont nommées, les doublons sont impossibles (bouton `disabled` avec
l'explication en info-bulle), l'erreur est un bandeau avec « Réessayer », jamais un spinner muet.

## Ce qui disparaît (la 3ᵉ direction des pages de l'app : « SaaS IA sombre »)

L'UI produit portait les tics du genre que la landing a déjà quittés. Dans les pages refaites, **interdits** :

- `title-gradient` (texte en dégradé), `glass-panel` (verre sur fond uni), `neon-ring` / `violet-ring` (halos),
  `grid-noise` (fond quadrillé des états vides), `animate-shimmer` (balayage), `animate-ping` (point qui pulse),
  `app-surface` (taches radiales du fond). Les utilitaires seront retirés de `globals.css` quand plus aucune page ne
  les importe.
- La pastille-surtitre (« CV Builder », « Positionnement ») au-dessus d'un titre qui répète le fil d'Ariane ;
  l'icône carrée lumineuse à gauche du titre ; le double titre (coque + page) : le fil d'Ariane de la coque dit où
  l'on est, le `h1` de la page dit quoi.
- Les rangées de tuiles identiques « icône colorée + libellé + chiffre » ; les cartes toutes pareilles empilées sur
  trois colonnes ; le pied de carte explicatif en 10 px ; les textes de 8 à 11 px.
- Les onglets segmentés imbriqués ; le « ! » comme icône de lacune ; la phrase d'aide centrée en bas de page ;
  l'anglais dans les titres de sections (« Personal Info », « Experiences ») ; le tutoiement.
- Les palettes à huit couleurs dans les graphiques ; les radars en grille ; les cartes candidat / mission teintées
  « neon » et « violet » reliées par une icône ronde.

## Couleurs

Les jetons shadcn de `app/globals.css`, et rien d'autre : `background`, `card`, `panel-soft`, `border`,
`foreground`, `muted-foreground`, `primary` (azur), `ring`, `destructive`, et les deux nouveaux `success` et
`warning` (clair et sombre). Jamais une couleur Tailwind nommée (`amber-400`, `emerald-500`) dans une page.

| Rôle | Jeton | Règle |
|---|---|---|
| Papier, panneau, surface relevée | `bg-background`, `glass-card`, `bg-panel-soft`, `bg-field` | r37 : la toile est gris lavande avec ses fuites pastel ; un panneau est blanc translucide sur la recette givrée (`glass-card` : le filet est dans l'ombre, la sur-bordure de 3 px et des ombres ≤ 24 px) ; un champ est blanc translucide (`bg-field`) ; les `Dialog` prennent `--panel-shadow` sur `popover` |
| Boutons | `default` / `secondary` / `outline` / `ghost` | r37 : pilule azur brillante (une par écran), pilule sombre brillante, puce givrée, rien au repos ; rayon pilule sauf dans un `ButtonGroup` |
| Action, sélection, focus, lien | `primary`, `ring` | l'azur est la seule couleur chromatique décorative ; ≤ 5 % de l'écran |
| Statut | `success` / `warning` / `destructive` / `muted-foreground` | Validé, À relire ou partiel, Échec, neutre ; un score passe par `scoreTone()` (`lib/utils/score-tone.ts`) : ≥ 70 solide, ≥ 40 partiel, sinon faible, mêmes seuils partout |
| Graphiques | `primary` + gris, et les trois statuts quand ils signifient quelque chose | une teinte par graphique ; les séries d'un même graphique se distinguent par la clarté (`primary`, `primary/60`, `primary/30`) |

`--neon` et `--violet` ne sont plus que des alias (azur, lilas) pour les pages pas encore refaites ; **aucune page
refaite ne les utilise**. Depuis r37, `glass-panel`, `app-surface`, `title-gradient`, `neon-ring`, `violet-ring`,
`grid-noise` et `animate-shimmer` sont remappés sur les recettes du jour (panneau givré, toile, titre en Albert
Sans, rien) : les pages réglages, modèles et administration suivent sans être touchées, à refaire quand leur tour vient.

## Typographie

- **Geist** partout dans l'app (`font-sans`), une seule famille. Albert Sans reste à la landing.
- **Geist Mono** (`font-mono`, `tabular-nums`) pour les données seulement : scores, pourcentages, durées,
  compteurs d'étapes, dates courtes, noms de fichiers.
- Échelle : `h1` de page 1.25 rem / 600 / `tracking-[-0.01em]` (`PageHeader`) ; `h2` de section 0.9375 rem / 600 ;
  corps 0.875 rem / 400 / interligne 1.5 ; mentions et méta 0.75 rem. **Rien sous 0.75 rem.** Un chiffre mis en
  avant (score en tête de positionnement) : 1.75 rem / 600 en mono.
- Casse de phrase partout. Pas d'italique, pas de capitales espacées, pas de dégradé.
- Un seul `h1` par page, rendu par `components/app/page-header.tsx`.

## Composition

- **En-tête de page** (`PageHeader`) : titre = le nom de l'objet quand il existe (« Camille Durand »,
  « Camille Durand × Tech lead Java, Acme ») ; une phrase de description ; une ligne de faits en mono ; les actions
  à droite (une seule `Button` `default`, les autres `outline` ou `ghost`, le destructif en `ghost` derrière un
  `AlertDialog`) ; la zone `status` dessous, pleine largeur, où vit l'état de l'IA.
- **Grille** : 4 pt via Tailwind. Tableau de bord dans `max-w-6xl` ; écrans de travail pleine largeur,
  `px-4 md:px-6`, `py-5`. Entre panneaux `gap-6`, dans un panneau `gap-3` ; entre sections d'une colonne
  `space-y-8`. Les écrans de travail sont des **diptyques asymétriques** à partir de `lg` (document 7/12 ou 8/12,
  aperçu 5/12 ou 4/12), une colonne en dessous ; l’aperçu PDF est `lg:sticky lg:top-6 lg:self-start`, hauteur
  maximale `lg:max-h-[calc(100svh-7rem)]`. Le conteneur de défilement est le `main` de la coque, sous
  l’en-tête : un élément collant se cale sur le padding haut de la page (`top-6` avec le `py-6` de la v2), jamais sur `top-16`.
- **Un seul niveau de carte.** Une liste vit sur le papier avec des filets (`divide-y divide-border`), pas en
  cartes empilées ; une section de formulaire est un `h2` sur un filet, pas une carte. La carte (`bg-card border
  rounded-xl`) est réservée à ce qui est vraiment un objet à part : l'aperçu PDF, un graphique, un panneau latéral.
- **Rayons** : `rounded-xl` pour les panneaux (`--radius` 0.625 rem), `rounded-md` pour les contrôles, `rounded-full`
  pour les pastilles de statut.
- **Asymétrie voulue** : les colonnes ne sont jamais égales, les rangées de chiffres ne sont jamais des tuiles ;
  une ligne de faits (`dl` horizontale, séparée par des filets verticaux) remplace la rangée de cinq tuiles.
- **États vides** : `components/ui/empty.tsx` (titre, une phrase, l'action), sur le papier, sans icône décorative
  ni fond quadrillé. Un tableau de bord sans donnée est **un seul** panneau d'invitation, pas six cartes vides.
- **Mobile** : 320 → 1440 px sans débordement horizontal ; les actions de l'en-tête passent à la ligne ;
  cibles ≥ 36 px (44 px pour les actions principales sur téléphone).

## L'état de l'IA (le cœur)

- Un workflow = **un** `WorkflowStepList` (`components/workflow/`, inchangé ce tour), placé dans la zone `status`
  de l'en-tête de page, ou en tête du panneau qu'il remplit. Jamais deux indicateurs pour le même travail.
- Pendant le travail, ce qui attend est un **squelette calme** (`Skeleton`, sans balayage) ; la section en cours
  porte un filet gauche `border-l-2 border-primary` et le mot « En cours » ; la section finie ne porte rien de
  plus (le contenu est là, c'est la preuve). Une seule région `aria-live="polite"` par workflow.
- Terminé : la zone d'état se replie en une ligne mono (« Extraction terminée en 42 s · 5 étapes ») avec le détail
  dans un `<details>`.
- Échec : `Alert` `destructive` avec le message d'étape et « Réessayer » ; l'action qui relancerait un doublon est
  `disabled` avec `Tooltip` (« Une analyse est déjà en cours »).
- **Un champ retouché par l'IA** (bouton spark de la relecture du CV, `app/(app)/review/components/AiTextAssist.tsx`,
  2026-12-08) : le spark vit dans la ligne du libellé (ou l'en-tête du panneau pour le résumé, la colonne d'actions
  pour une mission) et ouvre « Corriger l'orthographe » / « Reformuler ». Version IA affichée : le contrôle porte
  `field-ai` (filet azur et voile azur sur le blanc du champ) et une bande dessous dit « Version IA · corrigée »
  (« · retouchée » si on l'a modifiée), avec la bascule `ToggleGroup` « Original | IA » à droite ; version d'origine :
  champ nu, « Version d'origine ». La bascule range le texte courant dans le côté quitté, rien ne se perd. La même
  bande porte l'attente (« Correction en cours… »), le succès sans changement (« Aucune faute trouvée. »), l'échec
  avec « Réessayer » et la proposition ignorée parce que le texte a bougé : pas de toast, tout reste au champ.
- **Les notes du recruteur et le score** (panneau Questions du positionnement, `QuestionsPanel.tsx`, 2026-12-08) :
  chaque question porte son état (« ? » en mono dans un cercle pointillé : à traiter ; coche `success` : traitée) ;
  chaque note dit si elle compte déjà dans le score (« Dans le score ») ou non (« Pas encore dans le score », filet
  gauche et mot en `warning`), d'après l'instantané du dernier calcul ; l'en-tête compte ces notes et dit de
  relancer. Retirer une note : pas de dialogue, « Note retirée · Annuler » à sa place, le focus sur « Annuler ».
- Pas de confirmation pour ce qui est réversible ; `AlertDialog` seulement pour supprimer.

## Mouvement

- Durées 120 / 220 ms, courbe `--ease-out` (`cubic-bezier(0.16, 1, 0.3, 1)`) ; `transform` et `opacity`
  seulement. Pas de balayage, pas de pulsation, pas de fond animé, pas d'animation de largeur de barre au-delà de
  220 ms.
- `motion-reduce:` sur toute transition : fondu ≤ 150 ms, rien ne bouge.
- Succès silencieux (le contenu change, un `Badge` passe à « Validé ») ; un toast (`sonner`) seulement pour ce qui
  s'est passé hors de l'écran (export prêt, suppression).

## Composants partagés de l'UI produit

| Rôle | Fichier | Qui peut le modifier |
|---|---|---|
| En-tête de page | `components/app/page-header.tsx` | le tronc (`refonte-app-ui`) ; les écrans le consomment |
| Ton d'un score | `lib/utils/score-tone.ts` | le tronc |
| Étapes d'un workflow | `components/workflow/WorkflowStepList.tsx` | gelé ce tour ; propositions par message |
| Mention IA | `components/ai/ai-generation-info.tsx` | gelé ce tour |
| Coque | `components/unified-sidebar.tsx`, `components/app-header.tsx`, `components/authenticated-shell.tsx` | r37 : toile `app-canvas`, volet et en-tête translucides (`--sidebar`, `--bar`) avec flou de fond |
| Enveloppe de section (attente / en cours / fini) | `app/(app)/review/components/SectionShell.tsx` | l'écran CV ; le positionnement la consomme sans changer son API |
| Aperçu PDF | `app/(app)/review/components/PdfPreview.tsx` | l'écran CV ; le positionnement **réutilise** ce composant au lieu de sa copie locale |
| Primitives shadcn | `components/ui/*` | personne pendant la refonte |

## Honnêteté et copie

- Français partout, vouvoiement, phrases courtes, verbes d'action sur les boutons (« Valider le CV »,
  « Analyser le matching », « Exporter le PDF »).
- Aucun chiffre inventé : un indicateur sans donnée affiche « — » et sa raison, pas un zéro ni un exemple.
- Les durées estimées (« temps gagné ») gardent leur formule visible dans l'info-bulle.

## Journal

- `.hallmark/log.json` : une entrée `scope: "app"` pour cette refonte.
- Tampon en tête de chaque page refaite (commentaire TSX, première ligne non vide) :
  `/* Hallmark · genre: modern-minimal · macrostructure: Workbench · design-system: DESIGN.md · designed-as-app */`
- Briefs d'exécution par écran : `docs/refonte-app/`.


## Révision v2 — de « vide » à app moderne (2026-11-24, soir)

Première revue à l'écran par l'utilisateur, après la fusion des trois écrans v1 : « l'interface est vide, je veux
que ça ressemble à une app moderne », et le menu de gauche n'avait pas été refait. Vu à 1440 px : des blocs sans
contour posés sur un fond uni ; une liste à un seul élément dans une zone immense ; des titres de section qui
flottent ; une barre latérale d'origine (liste de CV, onglets segmentés, badges tous identiques). La v1 avait
poussé « sur le papier, sans cartes » jusqu'au document : une app n'est pas un document.

Les règles ci-dessous **remplacent** celles de « Composition » et « Un seul niveau de carte » plus haut. Tout le
reste (couleurs, typographie, état de l'IA, mouvement, interdits) tient toujours.

### Toile et panneaux

- La coque est une **toile** : `app-canvas` (r37 : gris lavande et deux nappes pastel bornées, le `main` défile
  dessus, transparent). Plus aucun bloc de contenu n'est posé nu dessus.
- Chaque bloc est un **panneau** : `components/app/panel.tsx` (`Panel`, `PanelHeader`, `PanelBody`,
  `PanelFooter`) = `glass-card rounded-xl` (r37 : la recette givrée de la landing, en clair comme en sombre). L'en-tête tient
  sur une ligne : icône lucide 16 px grise, titre 0.875 rem / 600, compteur en mono sur fond `muted`, action à
  droite (`Button` `ghost` ou `outline` `sm`, ou un lien). Corps `p-4`. Un seul niveau : pas de panneau dans un
  panneau. L'aperçu PDF et l'éditeur d'e-mail sont des panneaux comme les autres.
- Les chiffres clés sont des **cartes KPI** (`components/app/kpi-card.tsx`), quatre par rangée, pas une ligne
  de faits entre deux filets.
- Les listes de trois colonnes et plus sont des **tableaux** (`Table` shadcn : en-tête, lignes de 44–48 px,
  survol `bg-muted/50`, ligne entière cliquable) ; les listes courtes restent des listes `divide-y` **dans** un
  panneau.
- Les sections d'un formulaire (CV) sont des panneaux : en-tête (icône, titre, compteur « 24 compétences »),
  champs dans le corps.

### Densité et vide

- Corps 0.8125–0.875 rem ; méta 0.75 rem ; `gap-4` entre panneaux ; page `px-6 py-6` ; tableau de bord
  `max-w-7xl`.
- **Jamais de vide.** Un panneau prend la hauteur de son contenu (`items-start`, `auto-rows-min`) ; une liste
  d'un élément ne réserve pas d'espace ; les panneaux de la colonne voisine remontent. Un état vide est un `Empty`
  (icône 20 px dans un disque `bg-muted`, titre, une phrase, **toujours une action**) et tient en 160 px.
- **Signes de vie** : avatars à initiales (`components/app/initials-avatar.tsx`) devant chaque candidat ;
  pastilles de statut à point coloré (`components/app/status-badge.tsx` : `ok` / `warn` / `err` / `info` /
  `neutral`, `pulse` pour un travail en cours) ; compteurs à côté des titres et dans le menu ; dates relatives
  courtes (« il y a 2 h », « hier », « 21 mars »).
- **Score dans une liste** (r33, `components/app/score-value.tsx`, la tuile « Score » de la landing) : le chiffre
  en mono coloré par `scoreTone()`, « — » sans score ; il roule depuis 0 quand un score arrive après le montage et
  de l'ancien au nouveau quand il change (`useRollingNumber`, 500 ms, courbe de l'établi, saut en mouvement
  réduit) ; sous le chiffre, la fiabilité en un mot (`scoreConfidenceLabel`) quand elle est connue et demandée.
  Même cellule dans la table d'une mission, la liste des CV et le tableau de bord. Dans la table d'une mission,
  les lignes classées par score glissent vers leur rang quand l'ordre change (`useFlipRows`, scène 03).
- **Piste d'état d'un CV** (r31, `components/cvs/cv-step-track.tsx`, première scène reportée de la landing :
  la tuile « Suivi » et la fenêtre de suivi) : trois points pour trois étapes nommées, Extraction → Relecture →
  Prêt (à venir : vide ; en cours : anneau `primary` et point ; faite : coche `success` ; en échec : croix
  `destructive`), le mot de l'étape à côté (`cvTrack()` dans `cv-status.ts`), qui monte en fondu en 220 ms quand
  il change ; en échec, l'étape fautive (`getFrenchStepShortLabel`) et la cause sur la ligne du dessous, et
  « Réessayer » sur la ligne (`useRetryExtraction`, le même `/api/extract` que la fiche). Elle remplace la
  pastille pour les CV dans la liste `/cvs` (tableau et cartes) et dans « À reprendre » (compacte, sans bouton :
  la ligne est un lien) ; la pastille reste pour les positionnements et le pipeline. Pas de pulsation.
- **Zone de dépôt d'un CV** (r34, `components/dashboard/cv-dropzone.tsx`, la visite 01 de la landing) : une carte
  qui a sa taille dès le départ et dont les deux contenus partagent la même cellule. Vide : contour pointillé,
  icône `Upload` dans une tuile `muted`, « Déposez un CV, PDF ou Word », « Parcourir » ; survolée par un fichier :
  fond `primary/5` et contour `primary` ; fichier choisi : tuile `FileText` `primary/10`, nom en 500, taille en
  mono (`formatFileSize`, Ko / Mo), « Envoi… » puis « Création de la fiche… » (le mot monte en fondu), et une
  jauge de 2 px sous la ligne qui suit la progression réelle de l'envoi (`scaleX`, 220 ms) et s'éteint une fois
  le fichier parti. Le bouton d'en-tête (« Importer un CV ») suit la même logique : plus de spinner, le mot change
  et une jauge fine court au bas du bouton.
- **Squelette d'une section de la fiche** (r34, `app/(app)/review/components/CvSectionSkeleton.tsx`, gold `loading`) :
  à la géométrie du contenu qui vient, avec le vrai en-tête et les vrais libellés (Prénom, Nom, Titre… ;
  Technologies, Savoir-être, Expertises) et des barres à la hauteur de ce qu'elles remplacent (un champ de 32 px,
  une ligne de texte, une pastille de 24 px, une entrée en deux lignes avec sa date). La section résolue monte en
  fondu à sa place (220 ms, transform et opacité ; rien en mouvement réduit). Les onglets portent le `StepDot`
  (`components/app/step-dot.tsx`, le même que la piste d'état des CV : à venir, en cours, extraite) tant que
  l'extraction court, et leur compteur roule à l'arrivée des éléments.
- **Analyse d'une mission pendant le flux** (r35, `components/mission-job-analysis.tsx`,
  `components/missions/mission-synthesis-panel.tsx`, la visite 02 de la landing) : le tableau des points clés
  garde son en-tête et montre quatre lignes à sa géométrie (rang en mono, barres, pastille vide) avant le premier
  point ; chaque point arrivé entre en fondu montant (`Resolved`), sa pastille de palier reste vide tant que le
  palier n'est pas là, puis le badge se pose ; les lignes et leurs en-têtes de catégorie portent `data-flip-key`
  et glissent quand l'ordre change. Dans la synthèse, les sections sont là dès le départ, en squelettes à la
  géométrie du contenu (pastille et ligne du niveau, lignes du résumé, puces des mots-clés, lignes « ? » des
  questions) ; une section résolue monte en fondu à sa place. Jamais de repli de texte pendant le flux.
- **Brouillon d'e-mail qui s'écrit** (r36, `app/(app)/review/[id]/positioning/[positioningId]/components/EmailDraftStream.tsx`,
  la visite 04 de la landing) : à la place de l'éditeur, la même géométrie (objet, boîte du corps) ; le squelette
  « Rédaction du brouillon… » posé sur la boîte sort en 220 ms au premier mot ; chaque mot entre en fondu seul
  (350 ms, opacité) à sa place, les paragraphes et les listes de l'e-mail respectés (`draftParagraphs`, pur et
  testé) ; l'éditeur reprend la place à la fin de la branche. Rien en mouvement réduit.
- Les icônes **guident** : en-têtes de panneau, entrées du menu, actions. Jamais en fond, jamais dans un carré
  coloré lumineux (interdit v1 maintenu).

### Menu de gauche (coque)

La barre latérale devient une **navigation**, plus une liste de CV. Logo en haut, un bouton d'action principale
(« Importer un CV », avec « Nouvelle mission » dans un menu `+`), une recherche qui ouvre une palette ⌘K (CV,
missions, pages), puis les entrées avec icône et compteur : Tableau de bord · CVs · Missions · Modèles ; un groupe
« Réglages » (Mes technos, Organisation, Équipe, Compétences équipe, Administration si super-admin) ; en bas,
l'utilisateur (avatar Clerk, nom, organisation) et le bascule de thème. Entrée active : `bg-primary/10
text-primary` sur `rounded-md`. Repliable en rail d'icônes (`collapsible="icon"`), hors-écran sur mobile. La
liste des CV, avec ses positionnements, ses scores et ses annulations, vit désormais sur la page **`/cvs`**.

### Pages

- `/cvs` (nouvelle) : tableau des candidats (avatar, nom, titre, statut, positionnements et meilleur score, mis à
  jour, actions), recherche, filtres par statut, import ; c'est l'ancienne liste de la barre latérale, à sa place.
- Tableau de bord : cartes KPI, panneau « Derniers positionnements » en tableau, panneaux « Pipeline des CV »,
  « À reprendre », « Distribution des scores », « Compétences demandées », sans zone creuse.
- **Tableau de bord, r40** (2026-12-09, quick `261208-x5w`, « améliore le dashboard ») : l'écran dit quoi faire
  avant de dire ce qui s'est passé. Sous les KPI, à gauche (8/12) : **« À reprendre »** en tête, la file de
  travail (échecs, extraction en cours, import non lancé, puis les fiches de CV à relire, la dernière modifiée
  d'abord), cinq lignes, le compteur dit toute la file et le pied mène à `/cvs?status=reviewing` ; puis
  « Derniers positionnements » et « Compétences demandées ». À droite (4/12) : « Pipeline des CV », « Distribution
  des scores », « Temps passé ». Règles nées de ce tour, valables pour tout écran de l'app :
  - **Une seule pilule azur visible** : quand le volet montre « Importer un CV », l'en-tête de page ne le répète
    pas ; il le montre sur téléphone (volet hors écran) et quand le volet est replié en rail
    (`md:hidden md:group-has-data-[collapsible=icon]/sidebar-wrapper:inline-flex`).
  - **Une mesure et son unité** (`components/app/measure.tsx`, `Measure`) : le nombre en Geist Mono, l'unité et les
    mots en Geist, l'espace du sans (« 61 % », « 1,9 j », « 28 min 48 s », « il y a 2 h »). À côté d'un grand
    chiffre, l'unité est plus petite et grise. Jamais une phrase entière en mono.
  - **Une répartition = une barre empilée** (pipeline, compétences) : segments en `flex-grow` à la part de chaque
    valeur, séparés de 2 px, sans animation ; le pipeline prend les tons des pastilles (ambre « En relecture »,
    jade « Prêt »), les compétences une seule teinte en trois clartés. Les lignes dessous donnent le compte et
    sont des liens vers la liste filtrée ; une étape vide reste à sa place, en retrait.
  - **Un libellé qu'on lit ne se tronque pas à côté de sa barre** : le nom et le taux sur une ligne, la barre
    dessous (compétences) ; sur téléphone, la piste d'état d'un CV garde ses trois points et cède son mot au nom.
  - **Pas de bibliothèque de graphiques pour quatre barres** : la distribution des scores est en CSS, la meilleure
    tranche en haut, le compte au bout de chaque barre (lisible sans survol). recharts reste aux graphiques du
    positionnement.
  - Une colonne de grille qui contient du texte tronqué porte `min-w-0`, sinon elle déborde sous 400 px.
- Édition du CV, positionnement : les mêmes compositions qu'en v1, chaque bloc devenu panneau.
