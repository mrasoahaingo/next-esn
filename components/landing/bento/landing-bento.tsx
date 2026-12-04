import { fr } from '@/components/site/fr';
import { LevelsTile, MailsTile, ScoreTile, TrackTile, WeightsTile } from '@/components/landing/bento/bento-tiles';
import './bento.css';

/**
 * Section « Produit » (r19, ADN stripe.com relevé par hallmark study, 2026-11-27) :
 * une grille de cinq tuiles, chacune une mini-scène DOM qui joue une fois à
 * l'apparition, décalée de 100 ms en ordre de lecture (stageshow,
 * references/bento.md). Disposition « héroïne et bande » : 2/3 + 1/3, puis
 * trois tuiles égales. Une seule tuile par genre à côté d'une autre : UI |
 * statistique ; objet | diagramme | composant. Chaque tuile ne dit qu'un fait
 * du code (voir bento-tiles.tsx) ; aucun chiffre d'usage, aucun prix.
 */
export function LandingBento(): React.JSX.Element {
  return (
    <section id="produit" className="eg-bento" aria-labelledby="eg-bento-h">
      <div className="eg-wrap">
        <div className="eg-bento__head">
          <h2 id="eg-bento-h" className="eg-h2">
            Le dossier entier, sans ressaisie.
          </h2>
          <p className="eg-sub">
            {fr('Du score au CV retravaillé, Esneo tient tout le dossier d’un positionnement. Profils et missions affichés : des exemples.')}
          </p>
        </div>
        <div className="eg-bento__grid">
          <ScoreTile />
          <LevelsTile />
          <WeightsTile />
          <MailsTile />
          <TrackTile />
        </div>
      </div>
    </section>
  );
}
