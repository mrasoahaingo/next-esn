# Rehearsal : bento « Produit » (r19)

**Golds** : `ruled-bento` (une Stage par tuile, copie hors scène, un temps par tuile décalé en ordre de lecture) et `bento` (héroïne et bande). ADN relevé par `hallmark study` le 2026-11-27 : stripe.com (UI produit animée dans chaque tuile, déclenchée à l'apparition), fivemetrics.io (sections qui rejouent le procédé du héros).

**Composition** (`references/bento.md`, « hero and strip ») : 2/3 + 1/3, puis trois tuiles égales ; 2 colonnes de 40 à 64rem (héroïne pleine largeur, puis 2 + 2) ; 1 colonne sous 40rem. Une famille : rayon fenêtre, filet de verre, papier 2, copie en haut (lead en encre, suite en encre 2, 17 px de page), image en bas calée sur la gouttière de la copie, qui file par le pied (fondu de 32 px) et par la droite. Genres voisins contrastés : UI | statistique ; objet | diagramme | composant. Chrome de fenêtre : aucun (l'héroïne est un panneau sans chrome).

**Scènes** (kit Esneo, `fluid` : largeur de la fente, hauteur fixe en CSS, 1:1, CLS 0 ; composition étroite par requête de conteneur `tile`) :
1. **Score** (héroïne, 212 px, 252 sous 480 px de fente) : trois points clés avec leur palier (`jobPostingRequirementTierSchema` : indispensable, attendu, souhaité) ; leur carré de statut s'allume tour à tour (fort, partiel, manquant : vert, ambre, rouge de `.eg`), puis le tiret sort et « 77 » roule (`Count`), puis « Confiance moyenne » (`matchScoreConfidence`). Une quatrième ligne de barres, fondue au pied.
2. **4 niveaux** (statistique, texte de page) : `Count` 0 → 4 quand la tuile est vue à 40 % ; junior, confirmé, senior, expert ou lead (seniority bands, fiche et CV).
3. **Charte** (objet, 200 px) : quatre pastilles, l'anneau glisse de l'azur à la troisième couleur, le bandeau du dossier la prend (`templateConfigSchema.colors`), le logo (une barre, jamais une lettre dans un carré) apparaît.
4. **Deux e-mails** (diagramme, 200 px) : « CV adapté » relié par deux `Connector` en marches à « Client » et « Consultante », qui reçoivent « Brouillon ».
5. **Suivi** (composant, 200 px) : Extraction, Analyse, Rédaction ; `Check` pending → fait, le libellé roule (`Roll`), la pastille de l'en-tête passe « En cours » → « Prêt à relire ».

Décalage : `LEAD` 450 ms + 100 ms par rang de lecture. Poster = état final de chaque tuile (mouvement réduit, sans script). Rechargement avec la grille à l'écran : retour au départ sous fondu (`data-rewind`).

**Mots réels** : aucun repris de la visite ni du héros (profil propre : Inès Moreau, data engineer, 77/100) ; « Brouillon » deux fois dans la tuile 4 (les deux objets ont le même état, c'est le point).

**Filmé** : `shot.mjs` à 1440, 1024 et 390 (scratchpad de la session), `--gate` à 1440 sur `.eg-bento` : le film ne photographie que l'écran du haut, la grille y est une bande ; ses mesures DOM, elles, tiennent.

**Gate** : `rehearsal failed: 12 never-intentional line(s)`, toutes expliquées :
- `kit override` `.ss-avatar` / `.ss-check__fill` : fausses alertes (Next regroupe le CSS du kit et de l'app), comme en r16 ;
- `settle snap` de 986 px / 198 px « sans transition » : le défilement du film jusqu'à `#produit` ;
- `jump` de `bt-kp__mark` et de l'anneau des pastilles à 1,9 s : le retour au départ d'une scène déjà à l'écran (`data-rewind`), désormais sous fondu ; à revérifier ;
- `steps in its box` (bandeau, ligne d'e-mail, étape) : l'élément bouge « par la mise en page » pendant ce même retour ; candidats, pas vus à l'image.

**Pas vérifié** : un navigateur réel à vitesse réelle ; Safari et Firefox ; la lecture à l'apparition tuile par tuile en défilant à la main (seule la première rangée a été vue jouer au film) ; le contraste mesuré des libellés mono à 11 px sur le papier 2 ; la grille à 768.
