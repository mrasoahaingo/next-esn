# Rehearsal : héros, fenêtre de positionnement

## État actuel (2026-12-04, quick-261204-pej : aperçus fidèles à l'app)

**La fenêtre** (`hero-review.tsx`) est la page réelle d'un positionnement (`app/review/[id]/positioning/[positioningId]/page.tsx`), recomposée avec les composants de l'app : fil d'Ariane de la coque (« Accueil › CVs › CV › Positionnement », `buildBreadcrumbs`), `PageHeader` (« Camille Durand × Tech lead Java — Assureur IARD », description d'étape, méta mono « 84 / 100 · fiabilité élevée · 2 compétences fortes sur 4 · Ouvrir le CV · Fiche mission · Enregistrement automatique », une seule primaire), `PositioningStepper`, panneaux « Score » (`ScoreGauge`, `StatusBadge` « Fiabilité élevée », « Relancer l'analyse ») et « Compétences » (`SkillPoint` : Fort / Partiel / Manquant, « Citation du CV »), puis à l'étape 2 `WorkflowStatusPanel` (Génération, 4 étapes), « E-mail client » (onglets Complet / Premier contact / Points clés) et « E-mail candidat » avec `EmailDraftStream`. Plus de « Valider / Écarter », de compteur « relus », de « Vos décisions, appliquées » ni de « Score pondéré ». `.eg-appui` (app/landing.css) rend leurs éléments aux couches Tailwind (sinon la garde `all: revert` du kit et les règles d'éléments de la landing les déshabillent).

**Temps** (lecture unique, environ 11 s après l'apparition de la fenêtre) :
1. `citation` : le curseur ouvre la citation du CV de Kafka (Partiel) ; la carte `CV_Camille_Durand.pdf` s'ouvre sous le point (`SkillPoint` contrôlé par `open` / `onOpenChange`, cible `data-target` posée par `lineData`).
2. `referme` : un second clic sur la même ligne la referme.
3. `emails` : il clique la primaire « Rédiger les e-mails » ; l'étape « 2 E-mails » du stepper s'allume, la primaire devient « Générer les e-mails ».
4. `generer` : il la clique ; la génération démarre (panneau « Génération » en tête, « En cours » sur les deux e-mails, primaire « Générer » désactivée, « Annuler »), le brouillon s'écrit mot à mot ; la fenêtre défile jusqu'à « E-mail candidat », et la carte « E-mail candidat · En cours » (objet du brouillon) monte au bord de la fenêtre : sa cause est à l'écran.
5. `sortie`, puis `fin` : tenue.

**Fin et poster** : étape 2, génération en cours, brouillons écrits, carte de l'e-mail en place (`POSTER` dans `hero-review.tsx`). Même état au rendu serveur, sans JS, en mouvement réduit et sous 60rem.

**La main au visiteur** : inchangé (un appui ou une touche arrête tout net, `freeze` arrête aussi le flux du brouillon ; jamais de relecture). Ensuite la fenêtre se pilote comme l'app : citations, stepper (étapes 1 et 2 ; l'étape 3 n'est pas montrée et son clic ne mène nulle part), « Annuler » puis « Générer les e-mails » à nouveau.

**Hauteur** : à partir de 64rem, la fenêtre est plafonnée à 44rem et défile dedans (la page réelle est plus haute qu'un héros) ; le script la fait défiler vers ses cibles (`reveal`).

**Contrôlé** (navigateur Orca, iframe à 1440 et 375, 2026-12-04) : séquence complète, état final, poster à 375. **Pas vérifié** : film stageshow (`film.mjs`), CLS, Safari et Firefox, lecteur d'écran.

**Écarts restants avec l'app** : pas de barre latérale ni de sélecteur d'organisation dans la coque (largeur) ; pas de panneau « Fiche de poste » (`JobInput`) ni de `MatchingReadout` à l'étape 1 ; pas d'info-bulles de modèles IA ni de bouton de suppression ; à l'étape 2 avant génération, un éditeur vide à la géométrie d'`EmailEditor` (TipTap n'est pas chargé sur la landing).

## Historique (r16 à r20)

**Gold** : `hero-demo`, un still pour la comparaison (`.media/esneo/apercu/r16/gold-hero-demo.png`). Gardé : temps nommés (`a.mark`), cibles `data-target`, un satellite qui vient devant à la fin. Changé : la scène pilote la vraie fenêtre (`HeroReview`, avec son API `restart` / `decide` / `quote`) au lieu d'une maquette. Pas de bulles d'annotation.

**Temps** (lecture unique, environ 12 s après l'apparition de la fenêtre) :
1. `fort` : le curseur valide le point fort. La conséquence s'écrit, et le compteur passe à 1/3 relus.
2. `citation` : il ouvre la citation du CV du point faible. Une carte s'ouvre sous le point avec le fichier, l'endroit dans le CV et la citation entière. Le curseur se range dans l'allée le temps de la lecture.
3. `clarifier` : il referme la citation puis valide « À clarifier ». La question est ajoutée à l'e-mail, et le compteur passe à 2/3.
4. `sortie` : le curseur sort par la droite.
5. `satellite` : « Extraction 5/5 · Validé » monte au bord de la fenêtre, devant elle (64rem et plus).

**Fin et poster** : point faible à relire, « Générer » verrouillé à 2/3, satellite en place. Le même état sert au rendu serveur, sans JS, en mouvement réduit et sous 60rem.

**La main au visiteur** : un appui ou une touche, n'importe où sur la page, arrête la scène net (`halt`). Le curseur disparaît et la fenêtre garde l'état du moment. La scène ne rejoue jamais : si elle sort du champ (défilement, onglet caché), elle s'arrête, et au retour la fenêtre est là où elle était, satellite en place. Les vrais boutons restent ceux de `HeroReview` (conséquences, verrou, un seul `aria-live`).

**Citation** : une ligne tronquée. Le clic ouvre une carte positionnée en absolu (opacité et transform), donc rien ne bouge autour. Échap ou un appui ailleurs la referme.

**Téléphone (moins de 60rem)** : le poster seul, sans curseur. La fenêtre y est recadrée et défile dans un cadre fixe. Une version compacte à 358 doublerait la vraie fenêtre, que le visiteur pilote déjà.

**Filmé** : `--gate` à 1440 (`gate-1440.png`, 20 images toutes les 0,8 s) et à 390 (`gate-390.png`), `--states` à 1440 (`states-1440.png`). Tout est dans `.media/esneo/apercu/r16/`.

**Gate** : `rehearsal failed: 3 never-intentional line(s) above` aux deux largeurs. Les 3 lignes sont des `kit override` (`.ss-avatar`, `.ss-check__fill`), de fausses alertes : Next regroupe le CSS du kit et celui de l'app. Corrigé en chemin : `loose stack` (type, texte, citation), puis `framing` et `uneven gutters` (carte de citation calée sur les gouttières du point).

**Contrôlé par script** (Playwright, Chrome) : CLS 0 sur la lecture complète. Un clic sur le h1 pendant `citation` gèle l'état, qui n'a pas bougé 9 s plus tard, et les boutons restent pilotables. Une tabulation pendant `fort` gèle aussi la scène. Après un défilement aller-retour, l'état est gardé, sans relecture. Mouvement réduit et sans JS : le poster (2/3, satellite) ; le h1 et « Générer » sont dans le HTML serveur.

**Pas vérifié** :
- un vrai navigateur à vitesse réelle, en dehors de Chrome headless ;
- Safari et Firefox ;
- le passage de 60 à 64rem (scène sans satellite visible) ;
- la `settle snap` de 28 px que film signale parfois au chargement (jamais vue sur une image, pas une ligne du gate) ;
- le lecteur d'écran sur la carte de citation ;
- LCP mesuré : la photo n'a pas été touchée.

**Plan incliné (r18)** : à partir de 60rem, la fenêtre, la carte de citation, le satellite et le curseur sont posés ensemble sur un plan incliné (sur `.eg-hero__live` : `perspective(1296px) translate(-21%, 23%) scale(1.116) rotateX(33deg) rotateY(-21deg) rotateZ(13deg) skewX(1deg)` : couché en arrière et tourné, bas le plus large, bord gauche penché vers la gauche, la fenêtre descend sous le pli, décalée à gauche pour que son bord droit projeté reste dans le conteneur ; 18 / -8 / 4deg de 60 à 64rem). Il ne bouge jamais : ni survol, ni focus. À partir de 64rem, le héros est remonté de 100 px. Flou progressif : deux couches `backdrop-filter` (3 px et 10 px) masquées en dégradé, hors du plan, une bande à plat au bas du héros sur toute sa largeur (`.eg-hero__haze`, enfant de la section, 38 % de la hauteur), plus forte vers le bas ; rien en transparence réduite ni sous 60rem. La scène mesure ses cibles dans la mise en page (`data-ss-tilt`, `kit/measure.ts`), donc le curseur vise juste. Le `--gate` mesure à l'écran, sur les boîtes projetées : ses constats de géométrie (échelle 1,25, gouttières, `framing`) viennent de la 3D. Captures dans `.media/esneo/apercu/r18/`.

## r19 : pile et satellites (ADN fivemetrics.io, hallmark study du 2026-11-27)

**Composition** (bureau, 64rem et plus) : la fenêtre garde son plan incliné ; derrière elle, **deux vues empilées** dépassent par le haut (« Mission · Tech lead Java, assureur », « Fiche · Camille Durand »), chacune plus petite et plus sombre que la précédente (translateY −1,05rem × rang, scale 1 − 0,05 × rang, opacité 0,7 puis 0,4), sans bouton : des vues, pas des commandes. Devant elle, **deux cartes à cheval sur ses coins** (framing.md, règle 7) : la carte « Extraction 5/5 · Validé · CV_Camille_Durand.pdf » sur le coin haut-gauche (barre de titre), présente dès la première image (ce qui est entré) ; la carte « E‑mail à Camille · Brouillon · Disponible au 6 janvier ? » sur le coin bas-gauche, sur le texte de statut du pied, jamais sur « Générer » à droite, sans recevoir de clic. Elle arrive au temps `clarifier`, 350 ms après « Question ajoutée à l'e-mail au consultant » : sa cause est à l'écran. Le temps 5 est une tenue (`fin`).

**Mécanique** : les cartes et la pile sont posées en absolu sur une **feuille** (`.eg-hero__sheet`) qui a la hauteur de la fenêtre (au plus celle de la scène, la fenêtre défile dedans), donc le coin bas est bien celui de la fenêtre. Le masque du plan ne peint que dans sa boîte : `.eg-hero__live` déborde du cadre (marges négatives rendues en padding, 9rem de côté, 3rem en haut, 7rem en bas) pour que ce qui dépasse reste dans le masque ; le masque ne fond plus que les 16 derniers % et le voile flou du bas est ramené à 16 % de hauteur (2 px / 8 px). Plan : translate(−7 %, 9 %), scale 1,16.

**Téléphone et tablette** (moins de 64rem) : rien de nouveau, le poster d'avant ; la pile est `display: none` (sans cela son texte fuyait au-dessus de la fenêtre).

**Filmé** : `--states` et `--gate` à 1440 (22 images toutes les 0,8 s), stills de fin à 1440 et 1100, poster mouvement réduit à 1440, 390 ; tout dans le scratchpad de la session.

**Gate** (1440) : lignes nouvelles et expliquées : `unclipped` (la carte du CV dépasse le haut de la scène : voulu, la page est le fond) ; `framing` « cut by the crop » sur la carte de l'e-mail (sous le bord bas de la scène : le film prend la scène pour le cadrage, la page ne la coupe pas, vérifié au still) ; `jump` de la pile avec la fenêtre à 1,7 s (le même saut que la fenêtre, à son apparition). Lignes anciennes (fenêtre `HeroReview`, mesurées sur les boîtes projetées en 3D) : `tight control`, `near aligned`, `uneven padding`, `uneven gutters`, `layout` de la citation : inchangées depuis r18.

**Pas vérifié** : le saut de 1,7 s à l'apparition (présent avant r19 ?) ; Safari et Firefox ; 60 à 64rem (plan sans cartes) ; la carte de l'e-mail quand la fenêtre est plus haute que le cadre (1100 : la feuille prend la hauteur du cadre, la carte tombe dans le voile) ; le lecteur d'écran (les deux cartes sont `aria-hidden`, la carte du CV l'était déjà de fait : pas de nouveau texte annoncé).

## r20 : fenêtre à plat, flou en dessous

Sur demande de l'utilisateur (2026-11-27, après avoir vu r19), le plan incliné de r18 est abandonné : plus de `perspective` ni de rotation sur `.eg-hero__live`, plus de `data-ss-tilt` (la scène mesure ses cibles à l'écran). Le héros reprend ses marges d'origine à 64rem (le décalage de 100 px vers le haut servait au plan). Gardé : la pile derrière, les deux cartes sur les coins, le masque qui fond les derniers 16 % de la boîte, et le **flou en dessous** : la bande `.eg-hero__haze` ramenée à 24 % de la hauteur du héros, 3 px puis 12 px, plus forte vers le bas, qui adoucit le sol et le pied de la scène. Stills de fin à 1440 et 1100 : à 1440 la fenêtre (675 px) tient dans le cadre, cartes nettes ; à 1100 elle défile dans le cadre et la carte de l'e-mail tombe dans le voile (lisible, adoucie). Gate non relancé après r20.
