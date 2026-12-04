# Rehearsal : bento « Produit » (r19)

**Golds** : `ruled-bento` (une Stage par tuile, copie hors scène, un temps par tuile décalé en ordre de lecture) et `bento` (héroïne et bande). ADN relevé par `hallmark study` le 2026-11-27 : stripe.com (UI produit animée dans chaque tuile, déclenchée à l'apparition), fivemetrics.io (sections qui rejouent le procédé du héros).

**Composition** (`references/bento.md`, « hero and strip ») : 2/3 + 1/3, puis trois tuiles égales ; 2 colonnes de 40 à 64rem (héroïne pleine largeur, puis 2 + 2) ; 1 colonne sous 40rem. Une famille : rayon fenêtre, filet de verre, papier 2, copie en haut (lead en encre, suite en encre 2, 17 px de page), image en bas calée sur la gouttière de la copie, qui file par le pied (fondu de 32 px) et par la droite. Genres voisins contrastés : UI | statistique ; objet | diagramme | composant. Chrome de fenêtre : aucun (l'héroïne est un panneau sans chrome).

**Scènes** (kit Esneo, `fluid` : largeur de la fente, hauteur fixe en CSS, 1:1, CLS 0 ; composition étroite par requête de conteneur `tile`). Depuis quick-261204-pej, les scènes montent **les composants de l'app** (`Panel`, `PanelHeader`, `StatusBadge`, `ScoreGauge`, `StepDot`, `InitialsAvatar`) avec les libellés de leurs sources ; plus de `Badge` ni de `Check` du kit. `bento.css` rend `--color-muted` à l'app dans les scènes (la landing le redéfinit en encre sous `.eg`, Tailwind le lit pour `bg-muted`).
1. **Score** (héroïne, 212 px, 312 sous 480 px de fente) : deux panneaux de l'app côte à côte, « Points clés et barème » (fiche de mission : palier `StatusBadge` Indispensable / Important / Souhaitable, `mission-format.ts`) et « Score » (positionnement). Les points s'éclairent tour à tour et reçoivent leur pastille Fort / Partiel / Manquant (`relevance-badge.ts`) ; puis `ScoreGauge` passe de « — » à « 77 / 100 » (l'arc se trace en CSS), puis l'arc et la pastille « Fiabilité moyenne ». Étroit : la jauge passe sous la liste, à côté de la pastille.
2. **4 niveaux** (statistique, texte de page) : `Count` 0 → 4 ; libellés `EXPERTISE_BAND_LABEL` (Junior, Confirmé, Senior, Expert / lead), « lu dans la fiche, puis comparé au CV ».
3. **Charte** (objet, 200 px) : inchangée, **à arbitrer** : l'utilisateur d'une ESN ne règle ni couleur ni logo du dossier. Le logo des réglages d'organisation est « affiché dans la barre latérale seulement » ; le gabarit PDF (couleurs, logo) est choisi par un super-admin (`/templates`, `/api/admin/org-templates/default`). Le texte reste vrai (le dossier porte le gabarit de l'organisation), mais la scène montre un choix de couleur que l'utilisateur ne fait pas. Pistes de remplacement : « Pondération du matching » ou « Contexte pour l'IA » (réglages d'organisation, réglables par l'admin de l'ESN).
4. **Deux e-mails** (diagramme, 200 px) : l'étape « Analyse » (`StatusBadge` « Analysé ») reliée par deux `Connector` aux panneaux « E-mail client » et « E-mail candidat » (« Proposition de la mission au candidat. »), qui portent « En cours » le temps de la rédaction, comme dans `EmailsGenerationStep`. Les e-mails viennent de l'analyse (étape 2 du positionnement), pas du CV retravaillé (étape 3).
5. **Suivi** (composant, 200 px) : la piste de `cvTrack` : statut `extracting` → `reviewing` → `ready` ; en tête, avatar, nom et indication (« Fiche à relire »), `StatusBadge` « En extraction » → « En relecture » → « Prêt » ; trois lignes `StepDot` Extraction / Relecture / Prêt et leur mot (`STEP_DOT_WORD` : à venir, en cours, faite).

Décalage : `LEAD` 450 ms + 100 ms par rang de lecture. Poster = état final de chaque tuile (mouvement réduit, sans script). Rechargement avec la grille à l'écran : retour au départ sous fondu (`data-rewind`).

**Mots réels** : ceux de l'app (sources citées ci-dessus) ; profil propre à la grille : Inès Moreau, data engineer, 77 / 100. Plus de « Brouillon » sur les e-mails (ce n'est pas un statut d'e-mail), plus de « Confiance », « Attendu », « Souhaité », « Prêt à relire », « CV adapté ».

**Filmé** : `shot.mjs` à 1440, 1024 et 390 (scratchpad de la session), `--gate` à 1440 sur `.eg-bento` : le film ne photographie que l'écran du haut, la grille y est une bande ; ses mesures DOM, elles, tiennent.

**Gate** : `rehearsal failed: 12 never-intentional line(s)`, toutes expliquées :
- `kit override` `.ss-avatar` / `.ss-check__fill` : fausses alertes (Next regroupe le CSS du kit et de l'app), comme en r16 ;
- `settle snap` de 986 px / 198 px « sans transition » : le défilement du film jusqu'à `#produit` ;
- `jump` de `bt-kp__mark` et de l'anneau des pastilles à 1,9 s : le retour au départ d'une scène déjà à l'écran (`data-rewind`), désormais sous fondu ; à revérifier ;
- `steps in its box` (bandeau, ligne d'e-mail, étape) : l'élément bouge « par la mise en page » pendant ce même retour ; candidats, pas vus à l'image.

**Pas vérifié** : un navigateur réel à vitesse réelle ; Safari et Firefox ; la lecture à l'apparition tuile par tuile en défilant à la main (seule la première rangée a été vue jouer au film) ; le contraste mesuré des libellés mono à 11 px sur le papier 2 ; la grille à 768.
